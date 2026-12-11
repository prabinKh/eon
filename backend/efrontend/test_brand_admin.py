import io
import shutil
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils.datastructures import MultiValueDict
from PIL import Image

from .brand_admin_forms import BrandAdminForm, MAX_BANNER_IMAGES
from .models import Brand

TEMP_MEDIA = tempfile.mkdtemp()


def _png(name='hero.png'):
    buf = io.BytesIO()
    Image.new('RGB', (30, 10), 'blue').save(buf, format='PNG')
    return SimpleUploadedFile(name, buf.getvalue(), content_type='image/png')


@override_settings(MEDIA_ROOT=TEMP_MEDIA)
class BrandAdminFormTests(TestCase):
    """Django admin brand form: hero image list plus multi-file upload."""

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TEMP_MEDIA, ignore_errors=True)

    def setUp(self):
        self.brand = Brand.objects.create(name='Dahua', slug='dahua', banner_images=['/media/a.jpg', '/media/b.jpg'])

    def _form(self, images_text, files=()):
        data = {'name': 'Dahua', 'slug': 'dahua', 'description': '', 'logo': '', 'is_active': 'on',
                'banner_images': images_text}
        return BrandAdminForm(data=data, files=MultiValueDict({'upload_banner_images': list(files)}), instance=self.brand)

    def test_reorder_and_remove_by_editing_lines(self):
        form = self._form('/media/b.jpg\n\n  https://cdn.example.com/c.jpg  \n')
        self.assertTrue(form.is_valid(), form.errors)
        form.save()
        self.brand.refresh_from_db()
        self.assertEqual(self.brand.banner_images, ['/media/b.jpg', 'https://cdn.example.com/c.jpg'])
        self.assertEqual(self.brand.banner_image, '/media/b.jpg')

    def test_uploaded_files_are_appended_in_order(self):
        form = self._form('/media/a.jpg', files=[_png('one.png'), _png('two.png')])
        self.assertTrue(form.is_valid(), form.errors)
        form.save()
        self.brand.refresh_from_db()
        self.assertEqual(len(self.brand.banner_images), 3)
        self.assertEqual(self.brand.banner_images[0], '/media/a.jpg')
        for url in self.brand.banner_images[1:]:
            self.assertTrue(url.startswith('/media/brands/banners/') and url.endswith('.png'), url)

    def test_clearing_list_clears_banner(self):
        form = self._form('')
        self.assertTrue(form.is_valid(), form.errors)
        form.save()
        self.brand.refresh_from_db()
        self.assertEqual(self.brand.banner_images, [])
        self.assertEqual(self.brand.banner_image, '')

    def test_rejects_script_links_non_images_and_too_many(self):
        self.assertFalse(self._form('javascript:alert(1)').is_valid())
        fake = SimpleUploadedFile('x.png', b'not an image', content_type='image/png')
        self.assertFalse(self._form('', files=[fake]).is_valid())
        lines = '\n'.join(f'/media/{i}.jpg' for i in range(MAX_BANNER_IMAGES))
        self.assertFalse(self._form(lines, files=[_png()]).is_valid())

    def test_hero_text_is_saved_and_exposed_publicly(self):
        data = {'name': 'Dahua', 'slug': 'dahua', 'description': '', 'logo': '', 'is_active': 'on',
                'banner_images': '', 'hero_title': 'Products', 'hero_subtitle': 'Innovative Technology | Reliable Quality'}
        form = BrandAdminForm(data=data, instance=self.brand)
        self.assertTrue(form.is_valid(), form.errors)
        form.save()
        from .serializers import BrandSerializer
        out = BrandSerializer(Brand.objects.get(pk=self.brand.pk)).data
        self.assertEqual(out['hero_title'], 'Products')
        self.assertEqual(out['hero_subtitle'], 'Innovative Technology | Reliable Quality')

    def test_admin_change_page_renders(self):
        from account.models import User
        admin = User.objects.create_superuser(email='root@example.com', name='Root', password='pw-123456!')
        self.client.force_login(admin)
        from django.urls import reverse
        from fixitall_backend.admin_site import fixitall_admin
        url = reverse(f'{fixitall_admin.name}:efrontend_brand_change', args=[self.brand.pk])
        resp = self.client.get(url)
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'upload_banner_images')
        self.assertContains(resp, 'name="hero_title"')
        self.assertContains(resp, 'name="hero_subtitle"')
        self.assertContains(resp, 'multiple')
        self.assertContains(resp, '/media/b.jpg')
