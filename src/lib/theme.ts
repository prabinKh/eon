/**
 * Site color palette (Admin → Theme & Colors).
 *
 * Every page and card is styled with CSS color variables (--primary, --card, --background, ...)
 * that Tailwind reads as hsl(var(--x)). Setting those variables on <html> recolors the whole
 * site at once. The palette the admin saves is stored on the company (theme_palette).
 */

export type ThemeKey =
  | "primary" | "primary-foreground"
  | "secondary" | "secondary-foreground"
  | "background" | "foreground"
  | "muted" | "muted-foreground"
  | "accent" | "accent-foreground"
  | "card" | "card-foreground"
  | "border"
  | "success" | "warning" | "destructive";

export type ThemePalette = Partial<Record<ThemeKey, string>>;

export interface ThemeToken {
  key: ThemeKey;
  label: string;
  hint: string;
  /** Built-in color (from index.css) */
  fallback: string;
  /** Text color that picks black or white automatically for its background unless set */
  autoOn?: ThemeKey;
}

export interface ThemeGroup {
  title: string;
  description: string;
  tokens: ThemeToken[];
}

export const DEFAULT_PRIMARY = "#C87A24";
export const DEFAULT_SECONDARY = "#C2410C";

export const THEME_GROUPS: ThemeGroup[] = [
  {
    title: "Brand & Buttons",
    description: "Main buttons, links, highlights, active menu items and prices.",
    tokens: [
      { key: "primary", label: "Primary", hint: "Buttons, links, highlights", fallback: DEFAULT_PRIMARY },
      { key: "primary-foreground", label: "Text on primary", hint: "Text and icons on primary buttons", fallback: "#FFFFFF", autoOn: "primary" },
      { key: "secondary", label: "Secondary", hint: "Secondary buttons and badges", fallback: DEFAULT_SECONDARY },
      { key: "secondary-foreground", label: "Text on secondary", hint: "Text on secondary buttons", fallback: "#FFFFFF", autoOn: "secondary" },
    ],
  },
  {
    title: "Page",
    description: "The page background and its text.",
    tokens: [
      { key: "background", label: "Page background", hint: "Behind every page", fallback: "#FFFFFF" },
      { key: "foreground", label: "Page text", hint: "Headings and body text", fallback: "#1A1A1A" },
      { key: "muted", label: "Soft background", hint: "Subtle panels, table headers, skeletons", fallback: "#F7F7F7" },
      { key: "muted-foreground", label: "Soft text", hint: "Captions, hints, secondary text", fallback: "#6B6B6B" },
      { key: "accent", label: "Hover background", hint: "Menu and list hover, light chips", fallback: "#FAFAFA" },
      { key: "accent-foreground", label: "Hover text", hint: "Text on hover backgrounds", fallback: "#262626" },
    ],
  },
  {
    title: "Cards",
    description: "Product cards, panels, dialogs and dropdowns.",
    tokens: [
      { key: "card", label: "Card background", hint: "Cards, panels, popups", fallback: "#FFFFFF" },
      { key: "card-foreground", label: "Card text", hint: "Text inside cards", fallback: "#1A1A1A" },
      { key: "border", label: "Borders & inputs", hint: "Card edges, dividers, form fields", fallback: "#E6E6E6" },
    ],
  },
  {
    title: "Status",
    description: "Messages and labels for success, warnings and errors.",
    tokens: [
      { key: "success", label: "Success", hint: "In stock, saved, delivered", fallback: "#22C55E" },
      { key: "warning", label: "Warning", hint: "Low stock, pending", fallback: "#F59E0B" },
      { key: "destructive", label: "Error / delete", hint: "Errors, delete buttons, out of stock", fallback: "#EF4444" },
    ],
  },
];

export const THEME_TOKENS: ThemeToken[] = THEME_GROUPS.flatMap((g) => g.tokens);
const TOKEN_BY_KEY = Object.fromEntries(THEME_TOKENS.map((t) => [t.key, t])) as Record<ThemeKey, ThemeToken>;

/* ---------- color math ---------- */

export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v.trim());

export function normalizeHex(v: string): string | null {
  let s = v.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split("").map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/i.test(s) ? `#${s.toUpperCase()}` : null;
}

export function hexToRgb(hex: string): [number, number, number] {
  const s = hex.replace(/^#/, "");
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** "#C87A24" → "31 69% 46%" (the format the CSS variables use) */
export function hexToHslTriplet(hex: string): string {
  const [r, g, b] = hexToRgb(hex).map((n) => n / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 1000) / 10}% ${Math.round(l * 1000) / 10}%`;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((n) => {
    const c = n / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colors (1 to 21) */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Black or white, whichever reads better on the given color */
export function readableOn(hex: string): string {
  return contrastRatio(hex, "#FFFFFF") >= contrastRatio(hex, "#111111") ? "#FFFFFF" : "#111111";
}

/* ---------- palette ---------- */

interface CompanyTheme {
  theme_color?: string | null;
  theme_color_secondary?: string | null;
  theme_palette?: ThemePalette | null;
}

/** Every color the site uses: saved palette, then the company's brand colors, then the built-in defaults */
export function resolvePalette(company?: CompanyTheme | null): Record<ThemeKey, string> {
  const saved = company?.theme_palette || {};
  const out = {} as Record<ThemeKey, string>;
  for (const t of THEME_TOKENS) {
    if (t.autoOn) continue;
    let value = saved[t.key];
    if (!isHex(value)) {
      if (t.key === "primary" && isHex(company?.theme_color)) value = company!.theme_color!;
      else if (t.key === "secondary" && isHex(company?.theme_color_secondary)) value = company!.theme_color_secondary!;
      else value = t.fallback;
    }
    out[t.key] = value.toUpperCase();
  }
  for (const t of THEME_TOKENS) {
    if (!t.autoOn) continue;
    out[t.key] = isHex(saved[t.key]) ? saved[t.key]!.toUpperCase() : readableOn(out[t.autoOn]);
  }
  return out;
}

/** True when the color is chosen automatically (not set in the palette) */
export function isAutoColor(key: ThemeKey, palette: ThemePalette): boolean {
  return Boolean(TOKEN_BY_KEY[key]?.autoOn) && !isHex(palette[key]);
}

const DERIVED: Array<[string, (c: Record<ThemeKey, string>) => string]> = [
  ["ring", (c) => c.primary],
  ["popover", (c) => c.card],
  ["popover-foreground", (c) => c["card-foreground"]],
  ["input", (c) => c.border],
  ["success-foreground", (c) => readableOn(c.success)],
  ["warning-foreground", (c) => readableOn(c.warning)],
  ["destructive-foreground", (c) => readableOn(c.destructive)],
  ["brand-copper", (c) => c.primary],
];

/** Write the colors into the CSS variables on <html>: every page and card picks them up */
export function applyPalette(colors: Record<ThemeKey, string>) {
  if (typeof document === "undefined") return;
  const style = document.documentElement.style;
  for (const [key, hex] of Object.entries(colors)) style.setProperty(`--${key}`, hexToHslTriplet(hex));
  for (const [key, fn] of DERIVED) style.setProperty(`--${key}`, hexToHslTriplet(fn(colors)));
  style.setProperty("--shadow-glow", `0 0 24px -4px hsl(${hexToHslTriplet(colors.primary)} / 0.38)`);
}

const CACHE_KEY = "site-theme-colors";

/** Remember the colors so the next visit paints them before the company data arrives */
export function cachePalette(colors: Record<ThemeKey, string>) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(colors));
  } catch {
    /* storage may be blocked */
  }
}

export function applyCachedPalette() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const colors = {} as Record<ThemeKey, string>;
    for (const t of THEME_TOKENS) {
      const v = parsed[t.key];
      if (!isHex(v)) return; // incomplete or tampered cache: ignore it
      colors[t.key] = v;
    }
    applyPalette(colors);
  } catch {
    /* ignore */
  }
}

export interface ThemePreset {
  name: string;
  palette: ThemePalette;
}

/** Ready-made palettes (light themes: much of the site still has fixed dark text) */
export const THEME_PRESETS: ThemePreset[] = [
  { name: "EON Copper (original)", palette: { primary: DEFAULT_PRIMARY, secondary: DEFAULT_SECONDARY } },
  { name: "Ocean Blue", palette: { primary: "#1D4ED8", secondary: "#0F172A", accent: "#EFF6FF", muted: "#F1F5F9", border: "#E2E8F0" } },
  { name: "Emerald", palette: { primary: "#059669", secondary: "#064E3B", accent: "#ECFDF5", muted: "#F0FDF4", border: "#D1FAE5" } },
  { name: "Royal Purple", palette: { primary: "#7C3AED", secondary: "#3B0764", accent: "#F5F3FF", muted: "#FAF5FF", border: "#E9D5FF" } },
  { name: "Crimson", palette: { primary: "#DC2626", secondary: "#450A0A", accent: "#FEF2F2", muted: "#FFF7F7", border: "#FECACA" } },
  { name: "Warm Sand", palette: { primary: "#B45309", secondary: "#5B4632", background: "#FFFDF8", card: "#FFFFFF", muted: "#F7F5F2", accent: "#FBF3E4", border: "#EADFCF" } },
];
