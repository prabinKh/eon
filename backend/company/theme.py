"""Site color palette chosen in the admin (Theme & Colors).

Keys are the site's CSS color variables (without the leading "--"). A missing key
means "use the built-in default from index.css", so an empty palette is the stock theme.
"""
import re

THEME_PALETTE_KEYS = (
    # Brand / buttons / links
    'primary', 'primary-foreground',
    'secondary', 'secondary-foreground',
    # Page
    'background', 'foreground',
    'muted', 'muted-foreground',
    'accent', 'accent-foreground',
    # Cards
    'card', 'card-foreground',
    'border',
    # Status
    'success', 'warning', 'destructive',
)

_HEX = re.compile(r'^#[0-9a-fA-F]{6}$')


def clean_theme_palette(value):
    """Return a normalised palette dict, or raise ValueError with a readable message."""
    if value in (None, ''):
        return {}
    if not isinstance(value, dict):
        raise ValueError('Send the palette as an object of color name → #RRGGBB.')
    unknown = sorted(set(value) - set(THEME_PALETTE_KEYS))
    if unknown:
        raise ValueError(f'Unknown color name(s): {", ".join(unknown)}.')
    cleaned = {}
    for key, color in value.items():
        if color in (None, ''):
            continue  # cleared = back to default
        if not isinstance(color, str) or not _HEX.match(color.strip()):
            raise ValueError(f'"{key}" must be a color like #C87A24.')
        cleaned[key] = color.strip().upper()
    return cleaned


# Page fonts the admin can pick (Google Fonts). Kept in step with FONT_OPTIONS in src/lib/siteStyle.ts.
THEME_FONT_CHOICES = (
    'Roboto', 'Inter', 'Manrope', 'Sora', 'Poppins', 'Montserrat', 'Open Sans', 'Lato',
    'Nunito', 'DM Sans', 'Plus Jakarta Sans', 'Outfit', 'Space Grotesk', 'Playfair Display',
    'Merriweather', 'Archivo Black',
)
SITE_STYLE_FONT_KEYS = ('heading_font', 'body_font')
SITE_STYLE_COLOR_KEYS = ('heading_color', 'text_color', 'frame_color')
SITE_STYLE_TEXT_SIZE = (13, 20)  # content card text, px


def clean_site_style(value):
    """Return a cleaned site_style dict, or raise ValueError with a readable message.
    A missing or empty key means "use the built-in default"."""
    if value in (None, ''):
        return {}
    if not isinstance(value, dict):
        raise ValueError('Send the style as an object, e.g. {"heading_font": "Roboto"}.')
    allowed = SITE_STYLE_FONT_KEYS + SITE_STYLE_COLOR_KEYS + ('text_size',)
    unknown = sorted(set(value) - set(allowed))
    if unknown:
        raise ValueError(f'Unknown style setting(s): {", ".join(unknown)}.')
    cleaned = {}
    for key, item in value.items():
        if item in (None, ''):
            continue
        if key in SITE_STYLE_FONT_KEYS:
            if item not in THEME_FONT_CHOICES:
                raise ValueError(f'"{item}" is not one of the available fonts.')
            cleaned[key] = item
        elif key in SITE_STYLE_COLOR_KEYS:
            if not isinstance(item, str) or not _HEX.match(item.strip()):
                raise ValueError(f'"{key}" must be a color like #C87A24.')
            cleaned[key] = item.strip().upper()
        else:
            low, high = SITE_STYLE_TEXT_SIZE
            if not isinstance(item, int) or isinstance(item, bool) or not low <= item <= high:
                raise ValueError(f'Text size must be a whole number from {low} to {high}.')
            cleaned[key] = item
    return cleaned
