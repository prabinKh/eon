import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronRight, Folder, FolderOpen, Loader2, Plus, Search, X } from "lucide-react";
import { categoryService } from "@/api/categoryService";
import type { Category } from "@/lib/types";

type AddSubcategory = (parent: Category, name: string) => Promise<void>;

/** Slugs of the categories leading to `slug`, so the selected category opens already visible */
function ancestorsOf(nodes: Category[], slug: string, trail: string[] = []): string[] | null {
  for (const node of nodes) {
    if (node.slug === slug) return trail;
    const found = ancestorsOf(node.children || [], slug, [...trail, node.slug]);
    if (found) return found;
  }
  return null;
}

function filterTree(nodes: Category[], q: string): Category[] {
  return nodes.reduce<Category[]>((acc, node) => {
    const children = filterTree(node.children || [], q);
    if (node.name.toLowerCase().includes(q) || children.length) acc.push({ ...node, children });
    return acc;
  }, []);
}

/**
 * Searchable category tree used by Add / Edit Product.
 * Selection is by slug, so categories that share a name (e.g. "Accessories") never get mixed up.
 */
export function CategoryPicker({
  selectedSlug, onSelect, onAddSubcategory, maxHeight = 420,
}: {
  selectedSlug: string;
  onSelect: (cat: Category) => void;
  onAddSubcategory?: AddSubcategory;
  maxHeight?: number;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const { data: tree = [], isLoading } = useQuery({ queryKey: ["category-tree"], queryFn: () => categoryService.getTree() });

  const q = search.trim().toLowerCase();
  const visible = useMemo(() => (q ? filterTree(tree, q) : tree), [tree, q]);
  const selectedAncestors = useMemo(() => new Set(ancestorsOf(tree, selectedSlug) || []), [tree, selectedSlug]);

  // The path to the selected category starts open
  useEffect(() => {
    if (selectedAncestors.size) setOpen((prev) => new Set([...prev, ...selectedAncestors]));
  }, [selectedAncestors]);

  const toggleNode = (slug: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      return next;
    });
  // While searching, every match is shown expanded
  const isOpen = (slug: string) => !!q || open.has(slug);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative border-b border-border">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search categories…"
          className="w-full bg-transparent py-2.5 pl-9 pr-9 text-sm outline-none"
        />
        {search && (
          <button type="button" aria-label="Clear search" onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="overflow-y-auto p-1.5" style={{ maxHeight }}>
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{q ? "No categories match your search." : "No categories yet."}</p>
        ) : (
          visible.map((cat) => (
            <Node key={cat.slug} cat={cat} depth={0} selectedSlug={selectedSlug} onSelect={onSelect}
              isOpen={isOpen} onToggle={toggleNode} onAddSubcategory={onAddSubcategory} />
          ))
        )}
      </div>
    </div>
  );
}

function Node({ cat, depth, selectedSlug, onSelect, isOpen, onToggle, onAddSubcategory }: {
  cat: Category; depth: number; selectedSlug: string; onSelect: (cat: Category) => void;
  isOpen: (slug: string) => boolean; onToggle: (slug: string) => void; onAddSubcategory?: AddSubcategory;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const children = cat.children || [];
  const expanded = children.length > 0 && isOpen(cat.slug);
  const selected = cat.slug === selectedSlug;
  const FolderIcon = expanded ? FolderOpen : Folder;

  const addChild = async () => {
    if (!name.trim() || !onAddSubcategory) return;
    setSaving(true);
    try {
      await onAddSubcategory(cat, name.trim());
      setName("");
      setAdding(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div
        className={`group flex items-center gap-1.5 rounded-lg py-1.5 pr-2 text-sm transition-colors ${
          selected ? "bg-primary/10 font-semibold text-primary" : "text-foreground hover:bg-muted"
        }`}
        style={{ paddingLeft: 6 + depth * 18 }}
      >
        <button
          type="button"
          aria-label={expanded ? `Collapse ${cat.name}` : `Expand ${cat.name}`}
          onClick={() => onToggle(cat.slug)}
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground ${children.length ? "" : "invisible"}`}
        >
          <ChevronRight className={`h-4 w-4 transition-transform ${expanded ? "rotate-90" : ""}`} />
        </button>
        <button type="button" onClick={() => onSelect(cat)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <FolderIcon className={`h-4 w-4 shrink-0 ${selected ? "text-primary" : "text-muted-foreground"}`} />
          <span className="truncate">{cat.name}</span>
          {!!cat.product_count && <span className="shrink-0 text-xs font-normal text-muted-foreground">{cat.product_count}</span>}
        </button>
        {selected && <Check className="h-4 w-4 shrink-0 text-primary" />}
        {onAddSubcategory && (
          <button
            type="button"
            title={`Add a subcategory under ${cat.name}`}
            aria-label={`Add a subcategory under ${cat.name}`}
            onClick={() => setAdding((a) => !a)}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground opacity-0 transition-opacity hover:text-primary focus:opacity-100 group-hover:opacity-100"
          >
            <Plus className={`h-4 w-4 transition-transform ${adding ? "rotate-45" : ""}`} />
          </button>
        )}
      </div>

      {adding && (
        <div className="flex items-center gap-2 py-1.5 pr-2" style={{ paddingLeft: 36 + depth * 18 }}>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); addChild(); }
              if (e.key === "Escape") setAdding(false);
            }}
            placeholder={`New subcategory in ${cat.name}`}
            className="min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
          />
          <button type="button" onClick={addChild} disabled={!name.trim() || saving}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Add"}
          </button>
        </div>
      )}

      {expanded && children.map((child) => (
        <Node key={child.slug} cat={child} depth={depth + 1} selectedSlug={selectedSlug} onSelect={onSelect}
          isOpen={isOpen} onToggle={onToggle} onAddSubcategory={onAddSubcategory} />
      ))}
    </div>
  );
}
