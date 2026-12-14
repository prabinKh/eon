/**
 * Page fonts and content-card colors (Admin → Services & Corporate Content).
 *
 * Stored on the company as site_style and written into CSS variables on <html>:
 *   --site-font-heading, --site-font-body       fonts for page headings and text
 *   --site-heading-color, --site-text-color,     content card heading, text and
 *   --site-frame-color, --site-text-size         image-frame colors, card text size
 * index.css and tailwind.config.ts read these with the built-in values as fallbacks,
 * so an empty style is the stock look. The admin panel keeps its own UI font.
 */

export interface SiteStyle {
  heading_font?: string;
  body_font?: string;
  heading_color?: string;
  text_color?: string;
  frame_color?: string;
  text_size?: number;
}

export interface FontOption {
  name: string;
  /** Google Fonts css2 family spec */
  spec: string;
  category: "Sans" | "Display" | "Serif";
}

/** Kept in step with THEME_FONT_CHOICES in backend/company/theme.py */
export const FONT_OPTIONS: FontOption[] = [
  { name: "Roboto", spec: "Roboto:wdth,wght@75..100,100..900", category: "Sans" },
  { name: "Inter", spec: "Inter:wght@300;400;500;600;700;800;900", category: "Sans" },
  { name: "Manrope", spec: "Manrope:wght@400;500;600;700;800", category: "Sans" },
  { name: "Sora", spec: "Sora:wght@400;500;600;700;800", category: "Sans" },
  { name: "Poppins", spec: "Poppins:wght@400;500;600;700;800", category: "Sans" },
  { name: "Montserrat", spec: "Montserrat:wght@400;500;600;700;800", category: "Sans" },
  { name: "Open Sans", spec: "Open+Sans:wght@400;500;600;700;800", category: "Sans" },
  { name: "Lato", spec: "Lato:wght@400;700;900", category: "Sans" },
  { name: "Nunito", spec: "Nunito:wght@400;500;600;700;800", category: "Sans" },
  { name: "DM Sans", spec: "DM+Sans:wght@400;500;600;700;800", category: "Sans" },
  { name: "Plus Jakarta Sans", spec: "Plus+Jakarta+Sans:wght@400;500;600;700;800", category: "Sans" },
  { name: "Outfit", spec: "Outfit:wght@400;500;600;700;800", category: "Display" },
  { name: "Space Grotesk", spec: "Space+Grotesk:wght@400;500;600;700", category: "Display" },
  { name: "Archivo Black", spec: "Archivo+Black", category: "Display" },
  { name: "Playfair Display", spec: "Playfair+Display:wght@400;500;600;700;800", category: "Serif" },
  { name: "Merriweather", spec: "Merriweather:wght@400;700;900", category: "Serif" },
];

/** Built-in look (what the site uses when nothing is set) */
export const STYLE_DEFAULTS = {
  heading_font: "Roboto",
  body_font: "Inter",
  heading_color: "#C87A24",
  text_color: "#475569",
  frame_color: "#CB792C",
  text_size: 15,
} as const;

export const TEXT_SIZE_RANGE = { min: 13, max: 20 } as const;

const FONT_BY_NAME = Object.fromEntries(FONT_OPTIONS.map((f) => [f.name, f]));
const PRELOADED = new Set(["Roboto", "Inter", "Manrope"]); // already in index.html
const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

export function fontStack(name: string, fallback: string): string {
  return `"${name}", ${fallback}, system-ui, sans-serif`;
}

/** Add the Google Fonts stylesheet for these fonts (once each) */
export function loadFonts(names: Array<string | undefined>) {
  if (typeof document === "undefined") return;
  for (const name of names) {
    const font = name ? FONT_BY_NAME[name] : undefined;
    if (!font || PRELOADED.has(font.name)) continue;
    const id = `site-font-${font.name.replace(/\s+/g, "-").toLowerCase()}`;
    if (document.getElementById(id)) continue;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${font.spec}&display=swap`;
    document.head.appendChild(link);
  }
}

/** Only known fonts, hex colors and an in-range size survive */
export function cleanSiteStyle(style?: SiteStyle | null): SiteStyle {
  const s = style || {};
  const out: SiteStyle = {};
  if (s.heading_font && FONT_BY_NAME[s.heading_font]) out.heading_font = s.heading_font;
  if (s.body_font && FONT_BY_NAME[s.body_font]) out.body_font = s.body_font;
  for (const key of ["heading_color", "text_color", "frame_color"] as const) {
    if (isHex(s[key])) out[key] = s[key]!.toUpperCase();
  }
  if (typeof s.text_size === "number" && s.text_size >= TEXT_SIZE_RANGE.min && s.text_size <= TEXT_SIZE_RANGE.max) {
    out.text_size = Math.round(s.text_size);
  }
  return out;
}

/** CSS variables for a style; unset keys are left out so the CSS fallbacks apply */
export function styleVariables(style?: SiteStyle | null): Record<string, string> {
  const s = cleanSiteStyle(style);
  const vars: Record<string, string> = {};
  if (s.heading_font) vars["--site-font-heading"] = `"${s.heading_font}"`;
  if (s.body_font) vars["--site-font-body"] = `"${s.body_font}"`;
  if (s.heading_color) vars["--site-heading-color"] = s.heading_color;
  if (s.text_color) vars["--site-text-color"] = s.text_color;
  if (s.frame_color) vars["--site-frame-color"] = s.frame_color;
  if (s.text_size) vars["--site-text-size"] = `${s.text_size}px`;
  return vars;
}

const ALL_VARS = [
  "--site-font-heading", "--site-font-body", "--site-heading-color",
  "--site-text-color", "--site-frame-color", "--site-text-size",
];

/** Write the style into <html> (removing anything no longer set) */
export function applySiteStyle(style?: SiteStyle | null) {
  if (typeof document === "undefined") return;
  const s = cleanSiteStyle(style);
  loadFonts([s.heading_font, s.body_font]);
  const root = document.documentElement.style;
  const vars = styleVariables(s);
  for (const name of ALL_VARS) {
    if (vars[name]) root.setProperty(name, vars[name]);
    else root.removeProperty(name);
  }
}

const CACHE_KEY = "site-style";

export function cacheSiteStyle(style?: SiteStyle | null) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cleanSiteStyle(style)));
  } catch {
    /* storage may be blocked */
  }
}

/** Paint the last known style before the company data arrives */
export function applyCachedSiteStyle() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) applySiteStyle(JSON.parse(raw) as SiteStyle);
  } catch {
    /* ignore */
  }
}
