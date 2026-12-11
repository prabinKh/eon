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
