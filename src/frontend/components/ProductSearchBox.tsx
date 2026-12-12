import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { searchService, type SearchHit } from "@/api/searchService";

const DEBOUNCE_MS = 180;
const MAX_SUGGESTIONS = 8;

/** Render a Typesense snippet: only <mark> becomes markup, everything else stays text. */
function Highlighted({ hit }: { hit: SearchHit }) {
  if (!hit.highlight) return <>{hit.name}</>;
  const parts = hit.highlight.split(/(<mark>.*?<\/mark>)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("<mark>") ? (
          <mark key={i} className="bg-primary/15 text-foreground rounded-sm px-0.5">
            {part.slice(6, -7)}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

interface ProductSearchBoxProps {
  /** "header": dropdown under the field. "panel": results listed in place (mobile full-screen search). */
  variant?: "header" | "panel";
  autoFocus?: boolean;
  placeholder?: string;
  className?: string;
  /** Called after the user picks a result or submits, e.g. to close the mobile panel */
  onDone?: () => void;
}

export const ProductSearchBox = ({
  variant = "header",
  autoFocus = false,
  placeholder = "Search products, models, brands…",
  className = "",
  onDone,
}: ProductSearchBoxProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const initialQuery = location.pathname === "/search" ? new URLSearchParams(location.search).get("q") || "" : "";
  const [query, setQuery] = useState(initialQuery);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [found, setFound] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // Keep the field in step with the /search?q= page
  useEffect(() => {
    if (location.pathname === "/search") setQuery(new URLSearchParams(location.search).get("q") || "");
  }, [location.pathname, location.search]);

  // Debounced live search; older requests are cancelled
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setHits([]);
      setFound(0);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const data = await searchService.search(q, { limit: MAX_SUGGESTIONS, signal: controller.signal });
        setHits(data.results);
        setFound(data.found);
        setActive(-1);
      } catch {
        if (!controller.signal.aborted) {
          setHits([]);
          setFound(0);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  // Close the header dropdown on outside click
  useEffect(() => {
    if (variant !== "header" || !open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, variant]);

  const finish = () => {
    setOpen(false);
    inputRef.current?.blur();
    onDone?.();
  };

  const goToProduct = (hit: SearchHit) => {
    navigate(`/product/${hit.slug || hit.id}`);
    finish();
  };

  const goToResults = () => {
    const q = query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    finish();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && hits[active]) goToProduct(hits[active]);
      else goToResults();
    } else if (e.key === "Escape") {
      if (query) setQuery("");
      else finish();
    }
  };

  const q = query.trim();
  const showResults = variant === "panel" || (open && q.length > 0);

  const results = (
    <div
      id={listId}
      role="listbox"
      className={
        variant === "header"
          ? "absolute left-0 top-full mt-2 z-[60] w-full min-w-[min(30rem,calc(100vw-2rem))] bg-white border border-border rounded-xl shadow-xl overflow-hidden"
          : "mt-3"
      }
    >
      {q && hits.length === 0 && !loading && (
        <p className="px-4 py-6 text-sm text-muted-foreground text-center">
          No product matches “{q}”. Check the model number or try fewer words.
        </p>
      )}
      {hits.length > 0 && (
        <ul className={variant === "header" ? "max-h-[60vh] overflow-y-auto py-1" : "divide-y divide-border"}>
          {hits.map((hit, i) => (
            <li key={hit.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => goToProduct(hit)}
                onMouseEnter={() => setActive(i)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                  i === active ? "bg-muted" : "hover:bg-muted/60"
                }`}
              >
                <span className="w-11 h-11 shrink-0 rounded-lg bg-muted/60 border border-border overflow-hidden flex items-center justify-center">
                  {hit.image ? (
                    <img src={hit.image} alt="" loading="lazy" className="w-full h-full object-contain" />
                  ) : (
                    <Search size={16} className="text-muted-foreground" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground truncate">
                    <Highlighted hit={hit} />
                  </span>
                  <span className="block text-xs text-muted-foreground truncate">
                    {[hit.brand, hit.category].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {!hit.in_stock && (
                  <span className="shrink-0 text-[10px] text-muted-foreground">Out of stock</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {q && found > 0 && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={goToResults}
          className="w-full flex items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-primary border-t border-border hover:bg-muted/60"
        >
          <span>See all {found} result{found === 1 ? "" : "s"} for “{q}”</span>
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          goToResults();
        }}
        className="relative"
      >
        <Search
          size={18}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showResults}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Search products"
          autoComplete="off"
          enterKeyHint="search"
          autoFocus={autoFocus}
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="w-full h-11 pl-10 pr-10 rounded-full border border-border bg-muted/40 text-sm text-foreground placeholder:text-muted-foreground focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/15 outline-none transition-all"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
          {loading ? (
            <Loader2 size={16} className="animate-spin text-muted-foreground" />
          ) : query ? (
            <button
              type="button"
              aria-label="Clear search"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <X size={14} />
            </button>
          ) : null}
        </span>
      </form>
      {showResults && results}
    </div>
  );
};
