import { useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import {
  AlignLeft, ArrowDown, ArrowUp, Eye, FileDown, FileText, GripVertical, Link2, ListChecks, Loader2, Pencil,
  Plus, Settings, Sparkles, Star, Trash2, Upload, X,
} from "lucide-react";
import { toast } from "sonner";
import { uploadService } from "@/api/uploadService";

export type SpecRow = { key: string; value: string };
export type ProductDocument = { name: string; title?: string; url: string; type: string };

export type ProductContent = {
  description: string;
  details: string;
  features: string[];
  keySpecifications: string[];
  specs: SpecRow[];
  downloads: ProductDocument[];
};

const DOC_TYPES = ["Datasheet", "User Manual", "Quick Start Guide", "Brochure", "Certificate", "Dimension Drawing", "Firmware", "Other"];
const MAX_PDF_MB = 50;

type Tab = "overview" | "specs" | "docs";

/**
 * "Specs & Extras" for the product form, in the same three tabs the product page shows:
 * Overview (summary, key features, description), Specifications (key highlights, technical table)
 * and Downloads & Documentation (datasheet + any number of PDFs).
 */
export function ProductContentTabs({ value, onChange }: { value: ProductContent; onChange: (patch: Partial<ProductContent>) => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const filled = (list: string[]) => list.filter((s) => s.trim()).length;
  const tabs: { id: Tab; label: string; icon: typeof Eye; count: number }[] = [
    { id: "overview", label: "Overview", icon: AlignLeft, count: filled(value.features) },
    { id: "specs", label: "Specifications", icon: Settings, count: filled(value.keySpecifications) + value.specs.filter((r) => r.key.trim()).length },
    { id: "docs", label: "Downloads & Documentation", icon: FileDown, count: value.downloads.length },
  ];

  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
      <div role="tablist" className="flex overflow-x-auto border-b border-border bg-accent/20">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 sm:px-6 py-3.5 text-sm font-semibold transition-colors ${
              tab === id ? "border-primary text-primary bg-card" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon size={16} />
            {label}
            {count > 0 && <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{count}</span>}
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-6 space-y-8">
        {tab === "overview" && (
          <>
            <Section icon={<FileText size={16} />} title="Summary" hint="Shown at the top of the product page as “About this product”. Press Enter twice to start a new paragraph.">
              <ParagraphEditor
                value={value.description}
                onChange={(description) => onChange({ description })}
                placeholder={"A short introduction to the product: what it is and who it is for.\n\nStart a new paragraph with an empty line."}
                minRows={4}
              />
            </Section>
            <Section icon={<Star size={16} />} title="Key Features" hint="One feature per line. Press Enter to add the next one; paste a list to add many at once.">
              <ListEditor
                items={value.features}
                onChange={(features) => onChange({ features })}
                placeholder="e.g. Smart Dual Light with 30 m night vision"
                addLabel="Add feature"
              />
            </Section>
            <Section icon={<AlignLeft size={16} />} title="Description" hint="The full product description (shown under “More details”). Paragraphs and line breaks are kept.">
              <ParagraphEditor
                value={value.details}
                onChange={(details) => onChange({ details })}
                placeholder="Describe the product in detail: features, use cases, what is in the box…"
                minRows={8}
              />
            </Section>
          </>
        )}

        {tab === "specs" && (
          <>
            <Section icon={<Sparkles size={16} />} title="Key Highlights" hint="Short bullet points shown at the top of the Specifications tab.">
              <ListEditor
                items={value.keySpecifications}
                onChange={(keySpecifications) => onChange({ keySpecifications })}
                placeholder="e.g. 4MP resolution, H.265+ compression"
                addLabel="Add highlight"
                columns
              />
            </Section>
            <Section icon={<ListChecks size={16} />} title="Technical Specifications" hint="Property and value, e.g. Resolution → 2688 × 1520. Paste “Property: Value” lines to fill many rows.">
              <SpecsEditor rows={value.specs} onChange={(specs) => onChange({ specs })} />
            </Section>
          </>
        )}

        {tab === "docs" && <DocumentsEditor docs={value.downloads} onChange={(downloads) => onChange({ downloads })} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ pieces */

function Section({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-foreground">
          <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">{icon}</span>
          {title}
        </h3>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

const fieldClass = "w-full bg-accent/30 border border-border rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 outline-none";

/** Multi-paragraph text: Enter = new line, empty line = new paragraph, with a live preview */
function ParagraphEditor({ value, onChange, placeholder, minRows }: { value: string; onChange: (v: string) => void; placeholder: string; minRows: number }) {
  const [preview, setPreview] = useState(false);
  const paragraphs = value.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-accent/20 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span>{paragraphs.length} paragraph{paragraphs.length === 1 ? "" : "s"} · {words} words</span>
        <button type="button" onClick={() => setPreview((p) => !p)} className="flex items-center gap-1 font-semibold text-primary hover:underline">
          {preview ? <><Pencil size={12} /> Write</> : <><Eye size={12} /> Preview</>}
        </button>
      </div>
      {preview ? (
        <div className="min-h-[120px] space-y-3 bg-white px-4 py-3 text-sm leading-7 text-foreground/80">
          {paragraphs.length ? paragraphs.map((p, i) => <p key={i} className="whitespace-pre-wrap">{p}</p>) : <p className="text-muted-foreground">Nothing written yet.</p>}
        </div>
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={minRows}
          className="block w-full resize-y border-0 bg-accent/10 px-4 py-3 text-sm leading-6 outline-none focus:bg-white"
        />
      )}
    </div>
  );
}

/** A list of one-line items. Enter adds the next item, Backspace on an empty item removes it. */
function ListEditor({ items, onChange, placeholder, addLabel, columns = false }: {
  items: string[]; onChange: (items: string[]) => void; placeholder: string; addLabel: string; columns?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // Move focus right after React renders the new row, so fast typing never lands in the old box
  const [focusAt, setFocusAt] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (focusAt === null) return;
    refs.current[focusAt]?.focus();
    setFocusAt(null);
  }, [focusAt, items]);
  const focus = (i: number) => setFocusAt(i);
  const rows = items.length ? items : [];

  const insertAfter = (i: number, values: string[] = [""]) => {
    const next = [...rows];
    next.splice(i + 1, 0, ...values);
    onChange(next);
    focus(i + values.length);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (e.key === "Enter") {
      e.preventDefault();
      insertAfter(i);
    } else if (e.key === "Backspace" && !rows[i] && rows.length > 0) {
      e.preventDefault();
      onChange(rows.filter((_, idx) => idx !== i));
      focus(Math.max(0, i - 1));
    } else if (e.key === "ArrowDown" && i < rows.length - 1) {
      focus(i + 1);
    } else if (e.key === "ArrowUp" && i > 0) {
      focus(i - 1);
    }
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>, i: number) => {
    const lines = e.clipboardData.getData("text").split(/\r?\n/).map((l) => l.replace(/^\s*(?:[•\-*]|\d+[.)])\s*/, "").trim()).filter(Boolean);
    if (lines.length < 2) return;
    e.preventDefault();
    const next = [...rows];
    const [first, ...rest] = lines;
    next[i] = (next[i] ? `${next[i]} ` : "") + first;
    next.splice(i + 1, 0, ...rest);
    onChange(next);
    focus(i + rest.length);
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {rows.length === 0 ? (
        <button type="button" onClick={() => { onChange([""]); focus(0); }}
          className="w-full rounded-xl border-2 border-dashed border-border py-6 text-sm text-muted-foreground hover:border-primary/40 hover:text-primary">
          <Plus size={14} className="inline -mt-0.5 mr-1" /> {addLabel}
        </button>
      ) : (
        <div className={`grid gap-2 ${columns ? "md:grid-cols-2" : "grid-cols-1"}`}>
          {rows.map((item, i) => (
            <div key={i} className="group flex items-center gap-1.5">
              <span className="w-6 shrink-0 text-right text-[11px] font-semibold text-muted-foreground">{i + 1}.</span>
              <input
                ref={(el) => { refs.current[i] = el; }}
                value={item}
                onChange={(e) => { const next = [...rows]; next[i] = e.target.value; onChange(next); }}
                onKeyDown={(e) => onKeyDown(e, i)}
                onPaste={(e) => onPaste(e, i)}
                placeholder={placeholder}
                className={fieldClass}
              />
              <div className="flex shrink-0 flex-col opacity-50 group-hover:opacity-100">
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="p-0.5 hover:text-primary"><ArrowUp size={12} /></button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="p-0.5 hover:text-primary"><ArrowDown size={12} /></button>
              </div>
              <button type="button" aria-label="Remove" onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
                className="p-2 shrink-0 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/5 rounded-lg"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      )}
      {rows.length > 0 && (
        <button type="button" onClick={() => insertAfter(rows.length - 1)}
          className="flex items-center gap-1.5 rounded-xl bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary/20">
          <Plus size={14} /> {addLabel}
        </button>
      )}
    </div>
  );
}

/** Property / value table. Enter moves from property to value, then to a new row. */
function SpecsEditor({ rows, onChange }: { rows: SpecRow[]; onChange: (rows: SpecRow[]) => void }) {
  const refs = useRef<Record<string, HTMLInputElement | null>>({});
  const [focusAt, setFocusAt] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (focusAt === null) return;
    refs.current[focusAt]?.focus();
    setFocusAt(null);
  }, [focusAt, rows]);
  const focus = (key: string) => setFocusAt(key);
  const list = rows.length ? rows : [];

  const set = (i: number, patch: Partial<SpecRow>) => onChange(list.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const addAfter = (i: number, values: SpecRow[] = [{ key: "", value: "" }]) => {
    const next = [...list];
    next.splice(i + 1, 0, ...values);
    onChange(next);
    focus(`k${i + values.length}`);
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>, i: number) => {
    const lines = e.clipboardData.getData("text").split(/\r?\n/).filter((l) => l.trim());
    const parsed = lines.map((l) => {
      const m = l.match(/^\s*([^:\t]+?)\s*(?::|\t)\s*(.*)$/);
      return m ? { key: m[1].trim(), value: m[2].trim() } : null;
    });
    if (lines.length < 2 && !parsed[0]) return;
    if (parsed.some((p) => !p)) return;
    e.preventDefault();
    const next = [...list];
    next.splice(i, list[i]?.key || list[i]?.value ? 0 : 1, ...(parsed as SpecRow[]));
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {list.length > 0 && (
        <div className="hidden sm:grid grid-cols-[1fr_1fr_40px] gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <span>Property</span><span>Value</span><span />
        </div>
      )}
      {list.map((row, i) => (
        <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_40px] gap-2 items-center">
          <input
            ref={(el) => { refs.current[`k${i}`] = el; }}
            value={row.key}
            onChange={(e) => set(i, { key: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); focus(`v${i}`); } }}
            onPaste={(e) => onPaste(e, i)}
            placeholder="Property (e.g. Resolution)"
            className={fieldClass}
          />
          <input
            ref={(el) => { refs.current[`v${i}`] = el; }}
            value={row.value}
            onChange={(e) => set(i, { value: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addAfter(i); } }}
            placeholder="Value (e.g. 2688 × 1520)"
            className={fieldClass}
          />
          <button type="button" aria-label="Remove row" onClick={() => onChange(list.filter((_, idx) => idx !== i))}
            className="justify-self-end p-2 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/5 rounded-lg"><Trash2 size={16} /></button>
        </div>
      ))}
      {list.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-border py-6 text-center text-sm text-muted-foreground">No specifications yet.</div>
      )}
      <button type="button" onClick={() => addAfter(list.length - 1)}
        className="flex items-center gap-1.5 rounded-xl bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary/20">
        <Plus size={14} /> Add specification
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ documents */

const isPdf = (file: File) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);
const prettyName = (fileName: string) => fileName.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();

function DocumentsEditor({ docs, onChange }: { docs: ProductDocument[]; onChange: (docs: ProductDocument[]) => void }) {
  const datasheetInput = useRef<HTMLInputElement>(null);
  const manyInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string[]>([]);
  const [linkUrl, setLinkUrl] = useState("");
  const datasheet = docs.find((d) => d.type === "Datasheet");
  const others = docs.filter((d) => d.type !== "Datasheet");

  const upload = async (files: File[], type: string): Promise<ProductDocument[]> => {
    const ok = files.filter((f) => {
      if (!isPdf(f)) { toast.error(`"${f.name}" is not a PDF.`); return false; }
      if (f.size > MAX_PDF_MB * 1024 * 1024) { toast.error(`"${f.name}" is larger than ${MAX_PDF_MB} MB.`); return false; }
      return true;
    });
    if (!ok.length) return [];
    setUploading((u) => [...u, ...ok.map((f) => f.name)]);
    const done: ProductDocument[] = [];
    for (const f of ok) {
      try {
        const url = await uploadService.uploadImage(f, "products/docs");
        done.push({ name: prettyName(f.name), url, type });
      } catch {
        toast.error(`"${f.name}" could not be uploaded.`);
      } finally {
        setUploading((u) => u.filter((n) => n !== f.name));
      }
    }
    if (done.length) toast.success(`${done.length} PDF${done.length > 1 ? "s" : ""} uploaded`);
    return done;
  };

  const setDatasheet = async (files: FileList | null) => {
    if (!files?.length) return;
    const [doc] = await upload([files[0]], "Datasheet");
    if (doc) onChange([doc, ...docs.filter((d) => d.type !== "Datasheet")]);
    if (datasheetInput.current) datasheetInput.current.value = "";
  };
  const addMany = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    const added = await upload(Array.from(files), "User Manual");
    if (added.length) onChange([...docs, ...added]);
    if (manyInput.current) manyInput.current.value = "";
  };
  const update = (doc: ProductDocument, patch: Partial<ProductDocument>) => {
    let next = docs.map((d) => (d === doc ? { ...d, ...patch } : d));
    // Only one datasheet: the previous one becomes "Other"
    if (patch.type === "Datasheet") next = next.map((d) => (d.type === "Datasheet" && d.url !== doc.url ? { ...d, type: "Other" } : d));
    onChange(next);
  };
  const remove = (doc: ProductDocument) => onChange(docs.filter((d) => d !== doc));
  const move = (doc: ProductDocument, dir: -1 | 1) => {
    const list = [...others];
    const i = list.indexOf(doc);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    onChange(datasheet ? [datasheet, ...list] : list);
  };
  const addLink = () => {
    const url = linkUrl.trim();
    if (!/^(https?:\/\/|\/media\/)\S+$/i.test(url)) { toast.error("Enter a full link starting with https://"); return; }
    onChange([...docs, { name: prettyName(decodeURIComponent(url.split("/").pop() || "Document")), url, type: "Other" }]);
    setLinkUrl("");
  };

  return (
    <div className="space-y-8">
      {/* Datasheet */}
      <Section icon={<FileText size={16} />} title="Datasheet (PDF)" hint="The main technical datasheet. The product page shows a “Datasheet” button for it.">
        <input ref={datasheetInput} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => setDatasheet(e.target.files)} />
        {datasheet ? (
          <DocRow doc={datasheet} onChange={(p) => update(datasheet, p)} onRemove={() => remove(datasheet)}
            extra={<button type="button" onClick={() => datasheetInput.current?.click()} className="text-xs font-semibold text-primary hover:underline">Replace</button>} />
        ) : (
          <DropZone
            busy={uploading.length > 0}
            label="Upload datasheet PDF"
            sub={`Click or drop one PDF · up to ${MAX_PDF_MB} MB`}
            onClick={() => datasheetInput.current?.click()}
            onDropFiles={(files) => setDatasheet(files as unknown as FileList)}
          />
        )}
      </Section>

      {/* Other documents */}
      <Section icon={<FileDown size={16} />} title="Manuals & Other Documents" hint="Upload as many PDFs as you need: user manuals, quick start guides, brochures, certificates, drawings, firmware notes.">
        <input ref={manyInput} type="file" accept="application/pdf,.pdf" multiple className="hidden" onChange={(e) => addMany(e.target.files)} />
        <DropZone
          busy={uploading.length > 0}
          label="Upload PDFs"
          sub={`Select several files at once or drop them here · up to ${MAX_PDF_MB} MB each`}
          onClick={() => manyInput.current?.click()}
          onDropFiles={(files) => addMany(files)}
        />
        {uploading.length > 0 && (
          <ul className="space-y-1">
            {uploading.map((n) => (
              <li key={n} className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 size={12} className="animate-spin" /> Uploading {n}…</li>
            ))}
          </ul>
        )}
        {others.length > 0 && (
          <div className="space-y-2">
            {others.map((doc, i) => (
              <DocRow key={`${doc.url}-${i}`} doc={doc} onChange={(p) => update(doc, p)} onRemove={() => remove(doc)}
                onMoveUp={i > 0 ? () => move(doc, -1) : undefined}
                onMoveDown={i < others.length - 1 ? () => move(doc, 1) : undefined} />
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Link2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }}
              placeholder="Or paste a link to a PDF on the manufacturer’s website"
              className={`${fieldClass} pl-9`}
            />
          </div>
          <button type="button" onClick={addLink} className="shrink-0 rounded-xl border border-border px-4 text-xs font-bold hover:bg-accent">Add link</button>
        </div>
      </Section>
    </div>
  );
}

function DropZone({ busy, label, sub, onClick, onDropFiles }: { busy: boolean; label: string; sub: string; onClick: () => void; onDropFiles: (files: File[]) => void }) {
  const [over, setOver] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onDropFiles(Array.from(e.dataTransfer.files)); }}
      className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
        over ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-accent/30"
      }`}
    >
      {busy ? <Loader2 size={22} className="animate-spin text-primary" /> : <Upload size={22} className="text-primary" />}
      <span className="text-sm font-semibold">{label}</span>
      <span className="text-xs text-muted-foreground">{sub}</span>
    </button>
  );
}

function DocRow({ doc, onChange, onRemove, onMoveUp, onMoveDown, extra }: {
  doc: ProductDocument; onChange: (p: Partial<ProductDocument>) => void; onRemove: () => void;
  onMoveUp?: () => void; onMoveDown?: () => void; extra?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-accent/10 p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {(onMoveUp || onMoveDown) ? (
          <div className="flex flex-col text-muted-foreground">
            <button type="button" aria-label="Move up" disabled={!onMoveUp} onClick={onMoveUp} className="p-0.5 hover:text-primary disabled:opacity-30"><ArrowUp size={12} /></button>
            <button type="button" aria-label="Move down" disabled={!onMoveDown} onClick={onMoveDown} className="p-0.5 hover:text-primary disabled:opacity-30"><ArrowDown size={12} /></button>
          </div>
        ) : <GripVertical size={14} className="text-transparent" />}
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-[10px] font-black text-rose-600">PDF</span>
        <input
          value={doc.name}
          onChange={(e) => onChange({ name: e.target.value, title: e.target.value })}
          onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
          aria-label="Document name"
          className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm font-medium hover:border-border focus:border-primary focus:bg-white outline-none"
        />
      </div>
      <div className="flex items-center gap-2 pl-16 sm:pl-0">
        <select
          value={doc.type}
          onChange={(e) => onChange({ type: e.target.value })}
          aria-label="Document type"
          className="h-9 rounded-lg border border-border bg-white px-2 text-xs"
        >
          {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <a href={doc.url} target="_blank" rel="noopener noreferrer" className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-primary" aria-label="Open PDF">
          <Eye size={15} />
        </a>
        {extra}
        <button type="button" aria-label="Remove document" onClick={onRemove} className="rounded-lg p-2 text-muted-foreground hover:bg-rose-500/5 hover:text-rose-500">
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
