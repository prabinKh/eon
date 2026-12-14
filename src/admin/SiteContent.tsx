import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileJson,
  FolderUp,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  Type,
  Upload,
  XCircle,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/frontend/context/StoreContext";
import { companyService } from "@/api/companyService";
import {
  CONTENT_FILES,
  siteContentService,
  type ContentPageSummary,
  type SiteContentImportResult,
  type SiteContentSummary,
} from "@/api/siteContentService";
import { isAdminUser } from "@/lib/roles";
import {
  FONT_OPTIONS,
  STYLE_DEFAULTS,
  TEXT_SIZE_RANGE,
  applySiteStyle,
  cacheSiteStyle,
  cleanSiteStyle,
  fontStack,
  loadFonts,
  type SiteStyle,
} from "@/lib/siteStyle";

const errorText = (err: unknown) => {
  const data = (err as { response?: { data?: { detail?: string } } })?.response?.data;
  return data?.detail || (err instanceof Error ? err.message : "Something went wrong");
};

const baseName = (f: File) => (f.webkitRelativePath || f.name).split("/").pop() || f.name;

/* ------------------------------------------------------------------ upload */

function PageList({ title, pages }: { title: string; pages?: ContentPageSummary[] }) {
  if (!pages?.length) return null;
  return (
    <div>
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{title}</h4>
      <ul className="space-y-1">
        {pages.map((p) => (
          <li key={p.url} className="flex items-center justify-between gap-3 text-sm">
            <a href={p.url} target="_blank" rel="noreferrer" className="text-slate-800 hover:text-primary inline-flex items-center gap-1.5 truncate">
              {p.title}
              <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
            </a>
            {p.cards > 0 && <span className="text-xs text-slate-500 shrink-0">{p.cards} card{p.cards === 1 ? "" : "s"}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContentSummary({ summary }: { summary: SiteContentSummary }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <PageList title="Corporate pages" pages={summary.corporate} />
      <PageList title="Services pages" pages={summary.services} />
      <PageList title="Solutions" pages={summary.solutions} />
      <PageList title="Service center" pages={summary.service_center} />
      {!!summary.counters?.length && (
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Home counters</h4>
          <ul className="text-sm text-slate-700 space-y-1">{summary.counters.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      )}
      {!!summary.store_locations?.length && (
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Store locations</h4>
          <ul className="text-sm text-slate-700 space-y-1">{summary.store_locations.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

function UploadSection() {
  const queryClient = useQueryClient();
  const folderInput = useRef<HTMLInputElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<File[]>([]);
  const [scanned, setScanned] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<SiteContentImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<SiteContentSummary | null>(null);

  useEffect(() => {
    siteContentService.summary().then(setSummary).catch(() => setSummary(null));
  }, []);

  // folder inputs need the non-standard attributes set directly
  useEffect(() => {
    folderInput.current?.setAttribute("webkitdirectory", "");
    folderInput.current?.setAttribute("directory", "");
  }, []);

  const pick = (list: FileList | null) => {
    const all = Array.from(list || []);
    const wanted = new Set<string>(CONTENT_FILES.map((f) => f.name));
    // one file per name; prefer the copy inside db_backup/
    const byName = new Map<string, File>();
    for (const f of all) {
      const name = baseName(f);
      if (!wanted.has(name)) continue;
      const current = byName.get(name);
      if (!current || (f.webkitRelativePath.includes("db_backup/") && !current.webkitRelativePath.includes("db_backup/"))) {
        byName.set(name, f);
      }
    }
    setScanned(all.length);
    setSelected([...byName.values()]);
    setResult(null);
    setError(null);
    setConfirming(false);
  };

  const found = new Set(selected.map(baseName));
  const ready = found.has("12_homepage_content.json");

  const upload = async () => {
    setUploading(true);
    setError(null);
    try {
      const res = await siteContentService.upload(selected);
      setResult(res);
      setSummary(res);
      setSelected([]);
      setScanned(0);
      setConfirming(false);
      // the storefront and the other admin pages read this content
      queryClient.invalidateQueries({ queryKey: ["home-content"] });
      toast.success("Page content replaced: the site now shows the new content");
    } catch (err) {
      setError(errorText(err));
      setConfirming(false);
      toast.error("Upload failed: nothing was changed");
    } finally {
      setUploading(false);
      if (folderInput.current) folderInput.current.value = "";
      if (filesInput.current) filesInput.current.value = "";
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <FolderUp className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">Upload page content</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Choose the <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">all_page_data_json</code> folder (or its{" "}
            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">db_backup</code> folder). The current page content is deleted and the
            content from the folder is inserted. A backup of the current content is saved first.
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => folderInput.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90"
          >
            <FolderUp className="w-4 h-4" /> Choose folder
          </button>
          <button
            type="button"
            onClick={() => filesInput.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            <FileJson className="w-4 h-4" /> Choose JSON files
          </button>
          <input ref={folderInput} type="file" multiple className="hidden" onChange={(e) => pick(e.target.files)} />
          <input ref={filesInput} type="file" multiple accept=".json,application/json" className="hidden" onChange={(e) => pick(e.target.files)} />
        </div>

        {scanned > 0 && (
          <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
            <div className="px-4 py-2.5 text-xs text-slate-500 bg-slate-50 rounded-t-lg">
              {scanned} file{scanned === 1 ? "" : "s"} chosen, {selected.length} used
            </div>
            {CONTENT_FILES.map((f) => {
              const ok = found.has(f.name);
              return (
                <div key={f.name} className="px-4 py-2.5 flex items-center gap-3 text-sm">
                  {ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : f.required ? (
                    <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-medium text-slate-800">
                      {f.label} <span className="text-xs font-normal text-slate-400">{f.name}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {ok ? f.hint : f.required ? "Required: not found in what you chose" : "Not included: left as it is"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {ready && !confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
          >
            <Upload className="w-4 h-4" /> Upload and replace content
          </button>
        )}

        {confirming && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-3">
            <div className="flex gap-2 text-sm text-amber-900">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <p>
                This deletes the current page content{found.has("09_store_locations.json") ? ", store locations" : ""}
                {found.has("03_footer_settings.json") ? " and footer settings" : ""} and inserts the uploaded content. Edits made in the admin
                since this folder was exported will be lost. Products, orders and users are not touched.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={upload}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? "Replacing..." : "Yes, delete and replace"}
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setConfirming(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-white"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex gap-2 text-sm text-red-800">
            <XCircle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-semibold">Upload failed. Nothing was changed.</p>
              <p className="mt-1 break-words">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex gap-2 text-sm text-emerald-900">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-semibold">Uploaded successfully. The new content is live.</p>
              <p className="mt-1">
                Used {result.files_used.length} file{result.files_used.length === 1 ? "" : "s"}
                {result.brands_updated ? `, updated ${result.brands_updated} brand logos` : ""}. Previous content saved as{" "}
                <code className="text-xs bg-white/70 px-1 rounded">{result.backup}</code>.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="p-5 sm:p-6 border-t border-slate-100">
        <div className="flex items-baseline justify-between gap-3 mb-4">
          <h3 className="text-base font-bold text-slate-900">{result ? "New content now live" : "Content now live"}</h3>
          {summary?.updated_at && (
            <span className="text-xs text-slate-500">Last changed {new Date(summary.updated_at).toLocaleString()}</span>
          )}
        </div>
        {summary?.has_content ? (
          <ContentSummary summary={summary} />
        ) : (
          <p className="text-sm text-slate-500">{summary ? "No page content yet." : "Loading..."}</p>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ style */

function ColorField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <span className="block text-xs text-slate-500 mb-1.5">{hint}</span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-10 h-10 rounded-md border border-slate-300 cursor-pointer bg-white p-0.5"
        />
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const v = e.target.value.trim();
            if (/^#?[0-9a-f]{6}$/i.test(v)) onChange((v.startsWith("#") ? v : `#${v}`).toUpperCase());
          }}
          className="w-28 h-10 px-3 rounded-md border border-slate-300 text-sm font-mono uppercase"
        />
      </span>
    </label>
  );
}

function FontSelect({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <span className="block text-xs text-slate-500 mb-1.5">{hint}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-10 px-3 rounded-md border border-slate-300 bg-white text-sm"
        style={{ fontFamily: fontStack(value, "Inter") }}
      >
        {(["Sans", "Display", "Serif"] as const).map((cat) => (
          <optgroup key={cat} label={cat}>
            {FONT_OPTIONS.filter((f) => f.category === cat).map((f) => (
              <option key={f.name} value={f.name} style={{ fontFamily: fontStack(f.name, "Inter") }}>
                {f.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

const resolved = (s: SiteStyle) => ({ ...STYLE_DEFAULTS, ...cleanSiteStyle(s) });

/** Keep only what differs from the built-in look, so defaults can change later */
const toSaved = (s: ReturnType<typeof resolved>): SiteStyle => {
  const out: SiteStyle = {};
  for (const key of Object.keys(STYLE_DEFAULTS) as Array<keyof typeof STYLE_DEFAULTS>) {
    if (String(s[key]).toUpperCase() !== String(STYLE_DEFAULTS[key]).toUpperCase()) {
      (out as Record<string, unknown>)[key] = s[key];
    }
  }
  return out;
};

function StyleSection() {
  const { company, setCompany } = useStore();
  const [style, setStyle] = useState(() => resolved(company?.site_style || {}));
  const [saving, setSaving] = useState(false);
  const savedKey = JSON.stringify(company?.site_style || {});

  useEffect(() => {
    setStyle(resolved(company?.site_style || {}));
  }, [savedKey]);

  useEffect(() => loadFonts(FONT_OPTIONS.map((f) => f.name)), []);

  const dirty = JSON.stringify(toSaved(style)) !== JSON.stringify(cleanSiteStyle(company?.site_style || {}));
  const set = <K extends keyof typeof style>(key: K, value: (typeof style)[K]) => setStyle((s) => ({ ...s, [key]: value }));

  const preview = useMemo(
    () =>
      ({
        "--p-heading-font": fontStack(style.heading_font, "Roboto"),
        "--p-body-font": fontStack(style.body_font, "Inter"),
      }) as CSSProperties,
    [style.heading_font, style.body_font],
  );

  const save = async () => {
    if (!company?.slug) {
      toast.error("Company settings are not loaded yet");
      return;
    }
    setSaving(true);
    try {
      const site_style = toSaved(style);
      const updated = await companyService.update(company.slug, { site_style });
      setCompany?.({ ...company, ...updated });
      applySiteStyle(updated.site_style ?? site_style);
      cacheSiteStyle(updated.site_style ?? site_style);
      toast.success("Fonts and colors saved: the site now uses them");
    } catch (err) {
      toast.error(`Could not save: ${errorText(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Type className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">Fonts &amp; colors</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Page fonts for the whole storefront, and the colors of the content cards on the corporate, services, solutions and service-center
            pages. Button and brand colors are in{" "}
            <Link to="/admin/theme" className="text-primary font-medium hover:underline">
              Theme &amp; Colors
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" /> Fonts
            </h3>
            <FontSelect label="Heading font" hint="Page titles and card headings" value={style.heading_font} onChange={(v) => set("heading_font", v)} />
            <FontSelect label="Text font" hint="Paragraphs, menus and buttons" value={style.body_font} onChange={(v) => set("body_font", v)} />
            <label className="block">
              <span className="text-sm font-medium text-slate-800">Card text size: {style.text_size}px</span>
              <input
                type="range"
                min={TEXT_SIZE_RANGE.min}
                max={TEXT_SIZE_RANGE.max}
                value={style.text_size}
                onChange={(e) => set("text_size", Number(e.target.value))}
                className="w-full accent-[hsl(var(--primary))]"
              />
            </label>
          </div>
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" /> Content card colors
            </h3>
            <ColorField label="Heading color" hint="Card headings and the line under them" value={style.heading_color} onChange={(v) => set("heading_color", v)} />
            <ColorField label="Text color" hint="Card paragraphs" value={style.text_color} onChange={(v) => set("text_color", v)} />
            <ColorField label="Image frame" hint="Border around card images" value={style.frame_color} onChange={(v) => set("frame_color", v)} />
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Preview</h3>
          <div style={preview} className="rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6 space-y-5">
            <div className="space-y-4">
              <h2
                className="text-2xl leading-snug"
                style={{ fontFamily: "var(--p-heading-font)", fontWeight: 700, color: style.heading_color }}
              >
                Value-Added Distribution
              </h2>
              <span
                aria-hidden="true"
                className="block h-[3px] w-14 rounded-full"
                style={{ background: `linear-gradient(to right, ${style.heading_color}, #F4D9A0)` }}
              />
              <p style={{ fontFamily: "var(--p-body-font)", fontSize: style.text_size, color: style.text_color, lineHeight: 1.8 }}>
                EON Technology brings global brands to Nepal through a dealer network built on genuine stock, fair pricing and dependable
                after-sales service. Every product is backed by local warranty support from our Kathmandu service desk.
              </p>
            </div>
            <div
              className="bg-white rounded-xl p-4 border flex items-center justify-center h-32"
              style={{ borderColor: style.frame_color }}
            >
              <span className="text-xs text-slate-400" style={{ fontFamily: "var(--p-body-font)" }}>
                Card image
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 sm:px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setStyle({ ...STYLE_DEFAULTS })}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="w-4 h-4" /> Reset to default
        </button>
        <button
          type="button"
          disabled={saving || !dirty}
          onClick={save}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : dirty ? "Save fonts & colors" : "Saved"}
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ page */

export default function SiteContent() {
  const { user } = useAuth();
  if (!isAdminUser(user)) {
    return (
      <div className="flex items-center justify-center h-[60vh] text-center">
        <div>
          <h2 className="text-2xl font-bold text-destructive">Access Denied</h2>
          <p className="text-muted-foreground">You need admin privileges to replace the site content</p>
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Services &amp; Corporate Content</h1>
        <p className="text-sm text-slate-500 mt-1">Replace all page content from a JSON folder, and set the fonts and colors the pages use.</p>
      </div>
      <UploadSection />
      <StyleSection />
    </div>
  );
}
