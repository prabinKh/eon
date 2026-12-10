/**
 * Turns the free-form spec lines products are imported with into clean, displayable data.
 *
 * Imported lines look like:
 *   "General - Processor: MTK Genio G700"
 *   "Specifications - Print: Printing method | Direct thermal printing"
 *   "1) Jacket type : Double Jacket"
 *   "Ergonomic design for all-day comfort"        ← a feature sentence, not a key/value pair
 */
export type SpecRow = { group: string; label: string; value: string };
export type ParsedSpecs = { groups: { name: string; rows: SpecRow[] }[]; rows: SpecRow[]; highlights: string[] };

const GENERIC_GROUPS = new Set(["specifications", "specification", "specs", "general", "details", "features"]);
// "1) ", "(2) ", "3. " or a bullet; a dot needs a space after it so "0.50mm" is left alone
const NUMBERING = /^\s*(?:\(?\d{1,2}\)\s*|\d{1,2}\.\s+|[-•*–]\s+)/;

const clean = (text: string) => text.replace(NUMBERING, "").replace(/\s+/g, " ").trim();
const titleCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function parseLine(raw: string): SpecRow | string | null {
  let line = clean(raw);
  if (!line) return null;

  // "Group - rest"
  let group = "General";
  const grouped = line.match(/^([A-Za-z][A-Za-z0-9 &/()]{1,40}?)\s+[-–]\s+(.+)$/);
  if (grouped && grouped[2].includes(":")) {
    group = GENERIC_GROUPS.has(grouped[1].trim().toLowerCase()) ? "General" : titleCase(grouped[1].trim());
    line = clean(grouped[2]);
  }

  // "Label: value" (label must look like a label, not a sentence)
  const pair = line.match(/^([^:]{1,60}?)\s*:\s*(.+)$/);
  if (!pair || pair[1].split(" ").length > 8) return line;

  let label = clean(pair[1]);
  let value = clean(pair[2]);
  // "Print: Printing method | Direct thermal printing" → "Printing method: Direct thermal printing"
  const piped = value.match(/^([^|]{1,50})\|\s*(.+)$/);
  if (piped) {
    label = piped[1].trim();
    value = piped[2].trim();
  }
  if (!label || !value) return line;
  return { group, label: titleCase(label.replace(/[-_]/g, " ")), value };
}

export function parseProductSpecs(specs: unknown, detailedSpecs?: unknown, productName = ""): ParsedSpecs {
  const rows: SpecRow[] = [];
  const highlights: string[] = [];
  const seen = new Set<string>();
  const add = (row: SpecRow) => {
    const key = `${row.label}|${row.value}`.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    rows.push(row);
  };

  // Structured specs first: { "Display": { "Size": "15.6\"" }, "Weight": "1.7 kg" }
  if (detailedSpecs && typeof detailedSpecs === "object" && !Array.isArray(detailedSpecs)) {
    for (const [key, value] of Object.entries(detailedSpecs as Record<string, unknown>)) {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const [label, inner] of Object.entries(value as Record<string, unknown>)) {
          if (inner !== null && inner !== "") add({ group: titleCase(key), label, value: Array.isArray(inner) ? inner.join(", ") : String(inner) });
        }
      } else if (value !== null && value !== "") {
        add({ group: "General", label: key, value: Array.isArray(value) ? value.join(", ") : String(value) });
      }
    }
  }

  const lines = Array.isArray(specs) ? specs : [];
  for (const item of lines) {
    const text = typeof item === "string"
      ? item
      : item && typeof item === "object" && "value" in item
        ? `${(item as { key?: string }).key ? `${(item as { key?: string }).key}: ` : ""}${(item as { value: string }).value}`
        : "";
    const parsed = parseLine(text);
    if (!parsed) continue;
    if (typeof parsed === "string") {
      if (parsed.toLowerCase() !== productName.toLowerCase() && !highlights.includes(parsed)) highlights.push(parsed);
    } else {
      add(parsed);
    }
  }

  const groups: ParsedSpecs["groups"] = [];
  for (const row of rows) {
    const existing = groups.find((g) => g.name === row.group);
    if (existing) existing.rows.push(row);
    else groups.push({ name: row.group, rows: [row] });
  }
  return { groups, rows, highlights };
}

const BORING_LABELS = /^(model|item ?#?|sku|part (no|number)|system[- ]configuration|item)$/i;

/** A few short, useful facts for the "At a glance" cards */
export const keyFacts = (rows: SpecRow[], max = 6) =>
  rows.filter((r) => !BORING_LABELS.test(r.label) && r.value.length <= 60 && r.label.length <= 32).slice(0, max);
