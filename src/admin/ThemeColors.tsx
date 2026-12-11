import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, Palette, RotateCcw, Save, ShoppingCart, Star } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/frontend/context/StoreContext";
import { companyService } from "@/api/companyService";
import { isAdminUser } from "@/lib/roles";
import type { Company } from "@/lib/types";
import {
  DEFAULT_PRIMARY,
  DEFAULT_SECONDARY,
  THEME_GROUPS,
  THEME_PRESETS,
  THEME_TOKENS,
  applyPalette,
  cachePalette,
  contrastRatio,
  isAutoColor,
  isHex,
  resolvePalette,
  type ThemeKey,
  type ThemePalette,
} from "@/lib/theme";
import { ColorPicker } from "./components/ColorPicker";

/** The palette as saved, with primary/secondary filled from the company's brand colors */
const startingPalette = (company?: Company | null): ThemePalette => {
  const saved = { ...(company?.theme_palette || {}) };
  if (!isHex(saved.primary)) saved.primary = isHex(company?.theme_color) ? company!.theme_color!.toUpperCase() : DEFAULT_PRIMARY;
  if (!isHex(saved.secondary))
    saved.secondary = isHex(company?.theme_color_secondary) ? company!.theme_color_secondary!.toUpperCase() : DEFAULT_SECONDARY;
  return saved;
};

const samePalette = (a: ThemePalette, b: ThemePalette) =>
  THEME_TOKENS.every((t) => (a[t.key] || "").toUpperCase() === (b[t.key] || "").toUpperCase());

/** Text/background pairs worth checking for readability (WCAG AA: 4.5 for text) */
const CONTRAST_PAIRS: Array<{ label: string; fg: ThemeKey; bg: ThemeKey; min: number }> = [
  { label: "Page text on page background", fg: "foreground", bg: "background", min: 4.5 },
  { label: "Card text on cards", fg: "card-foreground", bg: "card", min: 4.5 },
  { label: "Soft text on page background", fg: "muted-foreground", bg: "background", min: 4.5 },
  { label: "Button text on primary", fg: "primary-foreground", bg: "primary", min: 4.5 },
  { label: "Text on secondary", fg: "secondary-foreground", bg: "secondary", min: 4.5 },
];

export default function ThemeColors() {
  const { user } = useAuth();
  const { company, setCompany } = useStore();
  const [palette, setPalette] = useState<ThemePalette>(() => startingPalette(company));
  const [openKey, setOpenKey] = useState<ThemeKey | null>(null);
  const [saving, setSaving] = useState(false);
  const savedCompanyRef = useRef(company);
  savedCompanyRef.current = company;

  // Load the saved palette once the company arrives
  const companyKey = JSON.stringify([company?.theme_palette, company?.theme_color, company?.theme_color_secondary]);
  useEffect(() => {
    if (company) setPalette(startingPalette(company));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyKey]);

  const colors = useMemo(() => resolvePalette({ theme_palette: palette }), [palette]);
  const saved = useMemo(() => startingPalette(company), [company]);
  const dirty = !samePalette(palette, saved);

  // Live preview: the whole admin (and the preview below) shows the colors being edited
  useEffect(() => {
    applyPalette(colors);
  }, [colors]);

  // Leaving without saving puts the saved colors back
  useEffect(
    () => () => {
      applyPalette(resolvePalette(savedCompanyRef.current));
    },
    []
  );

  // Warn before closing the tab with unsaved colors
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setColor = (key: ThemeKey, hex: string | undefined) =>
    setPalette((prev) => {
      const next = { ...prev };
      if (hex) next[key] = hex.toUpperCase();
      else delete next[key];
      return next;
    });

  const resetColor = (key: ThemeKey) => {
    if (key === "primary") setColor(key, DEFAULT_PRIMARY);
    else if (key === "secondary") setColor(key, DEFAULT_SECONDARY);
    else setColor(key, undefined);
  };

  const applyPreset = (preset: ThemePalette) => setPalette({ ...preset });

  const handleSave = async () => {
    if (!company?.slug) {
      toast.error("Company settings are not loaded yet");
      return;
    }
    setSaving(true);
    try {
      const updated = await companyService.update(company.slug, { theme_palette: palette });
      setCompany?.({ ...company, ...updated });
      cachePalette(colors);
      toast.success("Theme colors saved: the whole site now uses them");
    } catch (err) {
      console.error("Theme save error:", err);
      toast.error("Failed to save theme colors");
    } finally {
      setSaving(false);
    }
  };

  const swatchGroups = useMemo(
    () => [
      { label: "In this theme", colors: [...new Set(Object.values(colors))] },
      {
        label: "Presets",
        colors: [
          "#FFFFFF", "#F8FAFC", "#F7F5F2", "#E6E6E6", "#6B6B6B", "#1A1A1A", "#111827", "#000000", "#5B4632",
          "#C87A24", "#CB792C", "#F4D9A0", "#C2410C", "#DC2626", "#F59E0B", "#22C55E", "#059669", "#0EA5E9",
          "#1D4ED8", "#4F46E5", "#7C3AED", "#DB2777", "#0F172A", "#064E3B", "#FFF7ED", "#EFF6FF", "#ECFDF5",
        ],
      },
    ],
    [colors]
  );

  if (!isAdminUser(user)) {
    return (
      <div className="flex items-center justify-center h-[60vh] text-center">
        <div>
          <h2 className="text-2xl font-bold text-destructive">Access Denied</h2>
          <p className="text-muted-foreground">You need admin privileges to change the site colors</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
            <Palette className="text-primary" /> Theme & Colors
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Pick the colors for every page and card. Changes preview live here; click Save to apply them to the whole website.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dirty && <span className="text-xs font-semibold text-warning">Unsaved changes</span>}
          <button
            type="button"
            onClick={() => setPalette(saved)}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-bold hover:bg-accent disabled:opacity-40"
          >
            <RotateCcw size={14} /> Undo changes
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md hover:opacity-90 disabled:opacity-40"
          >
            <Save size={14} /> {saving ? "Saving..." : "Save colors"}
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-sm font-bold text-foreground">Quick palettes</h2>
          <button
            type="button"
            onClick={() => applyPreset({ primary: DEFAULT_PRIMARY, secondary: DEFAULT_SECONDARY })}
            className="text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            <RotateCcw size={12} /> Reset everything to the original colors
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {THEME_PRESETS.map((p) => {
            const c = resolvePalette({ theme_palette: p.palette });
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => applyPreset(p.palette)}
                className="group inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary transition-colors"
              >
                <span className="flex -space-x-1.5">
                  {[c.primary, c.secondary, c.background, c.card, c.accent].map((hex, i) => (
                    <span key={i} className="h-5 w-5 rounded-full border-2 border-white shadow-sm" style={{ background: hex }} />
                  ))}
                </span>
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Color groups */}
        <div className="xl:col-span-7 space-y-5">
          {THEME_GROUPS.map((group) => (
            <section key={group.title} className="bg-card border border-border rounded-2xl p-4 sm:p-5">
              <h2 className="text-sm font-bold text-foreground">{group.title}</h2>
              <p className="text-xs text-muted-foreground mb-3">{group.description}</p>
              <div className="divide-y divide-border">
                {group.tokens.map((token) => {
                  const hex = colors[token.key];
                  const auto = isAutoColor(token.key, palette);
                  const custom = !auto && isHex(palette[token.key]) && palette[token.key]!.toUpperCase() !== token.fallback;
                  const open = openKey === token.key;
                  return (
                    <div key={token.key} className="relative flex items-center gap-3 py-2.5">
                      <button
                        type="button"
                        data-picker-trigger
                        onClick={() => setOpenKey(open ? null : token.key)}
                        className={`h-10 w-10 shrink-0 rounded-xl border-2 shadow-sm transition-transform hover:scale-105 ${
                          open ? "border-primary ring-2 ring-primary/30" : "border-black/10"
                        }`}
                        style={{ background: hex }}
                        aria-label={`Change ${token.label} color`}
                        aria-expanded={open}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{token.label}</p>
                        <p className="text-xs text-muted-foreground truncate">{token.hint}</p>
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">{hex}</span>
                      {auto ? (
                        <span className="text-[10px] font-bold uppercase rounded-full bg-muted px-2 py-0.5 text-muted-foreground" title="Black or white, picked for readability">
                          Auto
                        </span>
                      ) : custom ? (
                        <button
                          type="button"
                          onClick={() => resetColor(token.key)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                          title={token.autoOn ? "Back to automatic" : "Back to the original color"}
                          aria-label={`Reset ${token.label}`}
                        >
                          <RotateCcw size={14} />
                        </button>
                      ) : (
                        <span className="w-[26px]" />
                      )}

                      {open && (
                        <PickerPopover onClose={() => setOpenKey(null)}>
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-bold text-foreground">{token.label}</p>
                            {token.autoOn && !auto && (
                              <button
                                type="button"
                                onClick={() => setColor(token.key, undefined)}
                                className="text-[11px] font-semibold text-primary hover:underline"
                              >
                                Use automatic
                              </button>
                            )}
                          </div>
                          <ColorPicker value={hex} onChange={(h) => setColor(token.key, h)} swatchGroups={swatchGroups} />
                        </PickerPopover>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Live preview + readability */}
        <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-6">
          <section className="bg-card border border-border rounded-2xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-foreground">Live preview</h2>
            <div className="rounded-xl border border-border overflow-hidden" style={{ background: colors.background, color: colors.foreground }}>
              <div className="flex items-center justify-between px-4 py-2.5 border-b" style={{ borderColor: colors.border, background: colors.card }}>
                <span className="font-extrabold tracking-tight" style={{ color: colors.primary }}>EON</span>
                <div className="flex gap-3 text-xs font-semibold">
                  <span style={{ color: colors.primary }}>Products</span>
                  <span style={{ color: colors["muted-foreground"] }}>Services</span>
                  <span style={{ color: colors["muted-foreground"] }}>Contact</span>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-base font-bold">Network Cameras</p>
                  <p className="text-xs" style={{ color: colors["muted-foreground"] }}>Genuine products with official warranty</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {["4MP Dome Camera", "8-Channel NVR"].map((name, i) => (
                    <div key={name} className="rounded-xl border p-3 space-y-2" style={{ background: colors.card, color: colors["card-foreground"], borderColor: colors.border }}>
                      <div className="h-14 rounded-lg" style={{ background: colors.muted }} />
                      <p className="text-[10px] font-bold uppercase" style={{ color: colors.primary }}>Dahua</p>
                      <p className="text-xs font-semibold leading-tight">{name}</p>
                      <div className="flex items-center gap-1 text-[10px]" style={{ color: colors["muted-foreground"] }}>
                        <Star size={10} fill="currentColor" /> 4.{8 - i} · {i === 0 ? "In stock" : "Low stock"}
                      </div>
                      <button
                        type="button"
                        className="w-full rounded-lg py-1.5 text-[11px] font-bold inline-flex items-center justify-center gap-1"
                        style={{ background: colors.primary, color: colors["primary-foreground"] }}
                      >
                        <ShoppingCart size={11} /> Add to cart
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full px-2.5 py-1 text-[10px] font-bold" style={{ background: colors.secondary, color: colors["secondary-foreground"] }}>
                    Secondary badge
                  </span>
                  <span className="rounded-full px-2.5 py-1 text-[10px] font-bold" style={{ background: colors.accent, color: colors["accent-foreground"] }}>
                    Hover chip
                  </span>
                  {(["success", "warning", "destructive"] as const).map((k) => (
                    <span key={k} className="rounded-full px-2.5 py-1 text-[10px] font-bold text-white" style={{ background: colors[k] }}>
                      {k === "destructive" ? "Out of stock" : k === "success" ? "Delivered" : "Pending"}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-2xl p-4 sm:p-5 space-y-2">
            <h2 className="text-sm font-bold text-foreground">Readability check</h2>
            <p className="text-xs text-muted-foreground">Text should have a contrast of at least 4.5 to be easy to read.</p>
            <ul className="space-y-1.5 pt-1">
              {CONTRAST_PAIRS.map((pair) => {
                const ratio = contrastRatio(colors[pair.fg], colors[pair.bg]);
                const ok = ratio >= pair.min;
                return (
                  <li key={pair.label} className="flex items-center gap-2 text-xs">
                    <span
                      className="inline-flex h-6 w-9 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold"
                      style={{ background: colors[pair.bg], color: colors[pair.fg], borderColor: colors.border }}
                    >
                      Aa
                    </span>
                    <span className="flex-1 text-foreground">{pair.label}</span>
                    <span className={`font-mono font-semibold ${ok ? "text-success" : "text-destructive"}`}>{ratio.toFixed(1)}</span>
                    {ok ? <Check size={14} className="text-success" /> : <AlertTriangle size={14} className="text-destructive" />}
                  </li>
                );
              })}
            </ul>
          </section>

          <p className="text-[11px] text-muted-foreground leading-relaxed">
            These colors drive the site's shared styles (buttons, cards, text, borders, backgrounds). A few sections with
            their own fixed artwork colors, such as photo banners, keep their look.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Floating panel under a color swatch; closes on outside click or Esc */
function PickerPopover({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element;
      // the swatch buttons toggle the picker themselves
      if (target.closest?.("[data-picker-trigger]")) return;
      if (ref.current && !ref.current.contains(target)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    // defer so the click that opened it does not close it
    const t = window.setTimeout(() => window.addEventListener("pointerdown", onDown), 0);
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <div
      ref={ref}
      className="absolute left-0 top-full z-50 mt-1 rounded-2xl border border-border bg-popover p-3 shadow-[var(--shadow-xl)]"
      role="dialog"
      aria-label="Color picker"
    >
      {children}
    </div>
  );
}
