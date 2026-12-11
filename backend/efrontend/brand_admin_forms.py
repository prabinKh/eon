"""Django admin form for brands: manage the brand page hero slideshow images."""
import uuid

from django import forms
from django.core.files.storage import default_storage
from django.utils.html import format_html, format_html_join

from .models import Brand

MAX_BANNER_IMAGES = 10
MAX_BANNER_BYTES = 15 * 1024 * 1024
BANNER_UPLOAD_FOLDER = 'brands/banners'
BANNER_EXTENSIONS = {'jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'}


def _is_image_link(value):
    return value.startswith('/') or value.lower().startswith(('http://', 'https://'))


class ImageListWidget(forms.Textarea):
    """One image link per line, with thumbnails of the current images underneath."""

    def __init__(self, attrs=None):
        super().__init__(attrs={'rows': 5, 'cols': 90, 'style': 'font-family:monospace;font-size:12px;', **(attrs or {})})

    def format_value(self, value):
        if isinstance(value, (list, tuple)):
            return '\n'.join(str(v) for v in value)
        return value or ''

    def render(self, name, value, attrs=None, renderer=None):
        textarea = super().render(name, value, attrs, renderer)
        urls = value if isinstance(value, (list, tuple)) else [u for u in str(value or '').splitlines() if u.strip()]
        if not urls:
            return textarea
        thumbs = format_html_join(
            '',
            '<figure style="margin:0;position:relative;width:180px;">'
            '<img src="{}" alt="" style="width:180px;height:60px;object-fit:cover;border-radius:8px;border:1px solid #ccc;display:block;">'
            '<figcaption style="position:absolute;top:4px;left:4px;background:rgba(0,0,0,.65);color:#fff;'
            'font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;">{}</figcaption></figure>',
            ((u, f'{i}' + (' · first' if i == 1 else '')) for i, u in enumerate(urls, start=1)),
        )
        return format_html('{}<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;">{}</div>', textarea, thumbs)


class ImageListField(forms.Field):
    widget = ImageListWidget

    def to_python(self, value):
        if isinstance(value, (list, tuple)):
            lines = [str(v) for v in value]
        else:
            lines = str(value or '').splitlines()
        return [line.strip() for line in lines if line.strip()]

    def validate(self, value):
        super().validate(value)
        bad = [v for v in value if not _is_image_link(v)]
        if bad:
            raise forms.ValidationError('Each line must be an uploaded image (/media/...) or an http(s) link: %(bad)s',
                                        params={'bad': ', '.join(bad[:3])})


class MultipleFileInput(forms.ClearableFileInput):
    allow_multiple_selected = True


class MultipleImageField(forms.ImageField):
    """Accepts several image files from one <input type=file multiple>."""

    def __init__(self, *args, **kwargs):
        kwargs.setdefault('widget', MultipleFileInput(attrs={'accept': 'image/*'}))
        super().__init__(*args, **kwargs)

    def clean(self, data, initial=None):
        single = super().clean
        files = data if isinstance(data, (list, tuple)) else ([data] if data else [])
        return [single(f, initial) for f in files]


class BrandAdminForm(forms.ModelForm):
    banner_images = ImageListField(
        required=False,
        label='Hero images',
        help_text='Full-width slideshow at the top of the brand page, shown in this order. '
                  'One image link per line: move a line to reorder, delete a line to remove the image.',
    )
    upload_banner_images = MultipleImageField(
        required=False,
        label='Upload hero images',
        help_text=f'Pick one or more wide photos (3:1, about 1920 × 640 px, subject on the right). '
                  f'They are added after the images above. Max {MAX_BANNER_IMAGES} images in total.',
    )

    class Meta:
        model = Brand
        fields = '__all__'
        labels = {
            'hero_title': 'Hero title',
            'hero_subtitle': 'Hero tagline',
        }
        help_texts = {
            'hero_title': 'Big heading over the hero images. Leave empty to show no heading.',
            'hero_subtitle': 'Short line under the heading, e.g. "Innovative Technology | Reliable Quality | End-to-End Service". '
                             'Leave empty to show no tagline.',
        }
        widgets = {
            'hero_title': forms.TextInput(attrs={'size': 60}),
            'hero_subtitle': forms.TextInput(attrs={'size': 90}),
        }

    def clean_upload_banner_images(self):
        files = self.cleaned_data.get('upload_banner_images') or []
        for f in files:
            ext = f.name.rsplit('.', 1)[-1].lower() if '.' in f.name else ''
            if ext not in BANNER_EXTENSIONS:
                raise forms.ValidationError(f'"{f.name}": use a JPG, PNG, WebP, GIF or AVIF image.')
            if f.size > MAX_BANNER_BYTES:
                raise forms.ValidationError(f'"{f.name}" is larger than {MAX_BANNER_BYTES // (1024 * 1024)} MB.')
        return files

    def clean(self):
        cleaned = super().clean()
        total = len(cleaned.get('banner_images') or []) + len(cleaned.get('upload_banner_images') or [])
        if total > MAX_BANNER_IMAGES:
            raise forms.ValidationError(f'A brand can have at most {MAX_BANNER_IMAGES} hero images (this would make {total}).')
        return cleaned

    def save(self, commit=True):
        brand = super().save(commit=False)
        images = list(self.cleaned_data.get('banner_images') or [])
        for f in self.cleaned_data.get('upload_banner_images') or []:
            ext = f.name.rsplit('.', 1)[-1].lower()
            saved = default_storage.save(f'{BANNER_UPLOAD_FOLDER}/{uuid.uuid4().hex}.{ext}', f)
            images.append(f'/media/{saved}')
        brand.banner_images = images
        # The model keeps banner_image equal to the first slide; clear it when the list is emptied
        brand.banner_image = images[0] if images else ''
        if commit:
            brand.save()
            self.save_m2m()
        return brand
