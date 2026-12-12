import { useSearchParams, Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { useState, useMemo, useRef, useEffect } from "react";
import { searchService } from "@/api/searchService";
import { useGSAPReveal } from "@/hooks/useGSAP";
import { Header } from "@/frontend/components/Header";
import { Footer } from "@/frontend/components/Footer";
import { MobileBottomNav } from "@/frontend/components/MobileBottomNav";
import { ChevronBreadcrumb } from "@/frontend/components/ChevronBreadcrumb";
import { ProductCard } from "@/frontend/components/ProductCard";
import { type Product } from "@/lib/types";
import { useProducts } from "@/hooks/useProducts";
import { useStore } from "@/frontend/context/StoreContext";
import { ChevronRight, SlidersHorizontal, X } from "lucide-react";

const SORT_OPTIONS = [
  { value: "relevance", label: "Most Relevant" },
  { value: "rating", label: "Top Rated" },
  { value: "popularity", label: "Popularity" },
];

const SearchPage = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { company } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products: allProducts } = useProducts();
  const query = searchParams.get("q") || "";
  const sortBy = searchParams.get("sort") || "relevance";
  const selectedBrands = searchParams.getAll("brand");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useGSAPReveal(containerRef, ".gsap-reveal", { opacity: 0, y: 20, duration: 0.6, stagger: 0.1 });
  useGSAPReveal(containerRef, ".gsap-reveal-sidebar", { opacity: 0, x: -20, duration: 0.8 });

  // Ranked product ids from the search API (Typesense, or the database when it is off)
  const [rankedIds, setRankedIds] = useState<string[] | null>(null);
  useEffect(() => {
    const q = query.trim();
    setRankedIds(null);
    if (!q) return;
    const controller = new AbortController();
    searchService
      .search(q, { limit: 50, signal: controller.signal })
      .then((data) => setRankedIds(data.results.map((r) => String(r.id))))
      .catch(() => {
        if (!controller.signal.aborted) setRankedIds(null);
      });
    return () => controller.abort();
  }, [query]);

  const baseResults = useMemo(() => {
    if (!query) return [];
    if (rankedIds) {
      const byId = new Map(allProducts.map((p) => [String(p.id), p]));
      return rankedIds.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
    }
    const q = query.toLowerCase();
    return allProducts.filter(p =>
      (p.name?.toLowerCase() || "").includes(q) ||
      (p.brand?.toLowerCase() || "").includes(q) ||
      (p.category?.toString().toLowerCase() || "").includes(q) ||
      (Array.isArray(p.specs) ? p.specs.some(s => s?.toLowerCase().includes(q)) : false)
    );
  }, [query, allProducts, rankedIds]);

  const availableBrands = useMemo(() => [...new Set(baseResults.map(p => p.brand))].sort(), [baseResults]);

  const availableColors = useMemo(() => {
    const colorsMap = new Map<string, string>();
    baseResults.forEach(p => {
      if (p.color && p.colorHex) {
        colorsMap.set(p.color, p.colorHex);
      }
    });
    return Array.from(colorsMap.entries()).map(([name, hex]) => ({ name, hex })).sort((a, b) => a.name.localeCompare(b.name));
  }, [baseResults]);

  const filtered = useMemo(() => {
    let result = [...baseResults];
    if (selectedBrands.length > 0) result = result.filter(p => selectedBrands.includes(p.brand));
    
    const selectedColors = searchParams.getAll("color");
    if (selectedColors.length > 0) {
      result = result.filter(p => p.color && selectedColors.includes(p.color));
    }

    switch (sortBy) {
      case "rating": result.sort((a, b) => b.rating - a.rating); break;
      case "popularity": result.sort((a, b) => b.reviews - a.reviews); break;
    }
    return result;
  }, [baseResults, selectedBrands, sortBy, searchParams]);

  const toggleBrand = (brand: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete("brand");
      const brands = selectedBrands.includes(brand)
        ? selectedBrands.filter(b => b !== brand)
        : [...selectedBrands, brand];
      brands.forEach(b => next.append("brand", b));
      return next;
    }, { replace: true });
  };

  const toggleColor = (color: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      const current = searchParams.getAll("color");
      const nextColors = current.includes(color)
        ? current.filter(c => c !== color)
        : [...current, color];
      next.delete("color");
      nextColors.forEach(c => next.append("color", c));
      return next;
    }, { replace: true });
  };

  const hasActiveFilters = selectedBrands.length > 0 || searchParams.getAll("color").length > 0;

  return (
    <div className="min-h-screen bg-background pb-16 lg:pb-0" ref={containerRef}>
      <Seo
        title={query ? `Search results for "${query}"` : "Search Products"}
        description={`Find CCTV, networking and IT hardware${query ? ` matching "${query}"` : ""} at ${company?.name || "Eon Technology"}.`}
        noindex
        follow
        path="/search"
      />
      <Header />
      <ChevronBreadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: query ? `Search: "${query}"` : "Search" },
        ]}
      />
      <main className="neo-container py-4 sm:py-6">

        <div className="flex gap-6 sm:gap-8">
          {/* Sidebar Filters */}
          <aside className="hidden lg:block lg:w-56 lg:shrink-0 gsap-reveal-sidebar">
            <div className="bg-card border border-border rounded-[var(--radius-outer)] p-4 shadow-[var(--shadow-sm)] sticky top-32 space-y-6">
              <h2 className="font-display font-semibold text-sm">Filters</h2>

              {/* Brands */}
              {availableBrands.length > 1 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Brand</h3>
                  <div className="space-y-2">
                    {availableBrands.map(brand => (
                      <label key={brand} className="filter-checkbox">
                        <input
                          type="checkbox"
                          checked={selectedBrands.includes(brand)}
                          onChange={() => toggleBrand(brand)}
                          className="w-3.5 h-3.5 rounded-sm border-border text-primary focus:ring-primary accent-primary"
                        />
                        <span className="text-xs">{brand}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Colors */}
              {availableColors.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Color</h3>
                  <div className="flex flex-wrap gap-2">
                    {availableColors.map(({ name, hex }) => {
                      const isSelected = searchParams.getAll("color").includes(name);
                      return (
                        <button
                          key={name}
                          onClick={() => toggleColor(name)}
                          className={`w-6 h-6 rounded-full border-2 transition-all duration-300 flex items-center justify-center
                            ${isSelected ? 'border-primary scale-110 shadow-md' : 'border-transparent hover:border-border hover:scale-105'}`}
                          style={{ backgroundColor: hex }}
                          title={name}
                        >
                          {isSelected && (
                            <div className={`w-1 h-1 rounded-full ${hex.toLowerCase() === '#ffffff' ? 'bg-black' : 'bg-card'}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {hasActiveFilters && (
                <button
                  onClick={() => {
                    setSearchParams(prev => {
                      const next = new URLSearchParams();
                      next.set("q", query);
                      return next;
                    }, { replace: true });
                  }}
                  className="text-xs text-destructive hover:underline font-medium"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-4 sm:mb-6 gap-3 gsap-reveal">
              <div>
                <h1 className="text-lg sm:text-xl font-display font-bold">Results for "{query}"</h1>
                <p className="text-xs text-muted-foreground mt-0.5">{filtered.length} products found</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setFiltersOpen(!filtersOpen)}
                  className="lg:hidden flex items-center gap-1.5 text-xs border border-border px-3 py-1.5 rounded-lg hover:bg-accent transition-colors"
                >
                  <SlidersHorizontal size={14} /> Filters
                </button>
                <select
                  value={sortBy}
                  onChange={e => {
                    setSearchParams(prev => {
                      const next = new URLSearchParams(prev);
                      if (e.target.value === "relevance") next.delete("sort");
                      else next.set("sort", e.target.value);
                      return next;
                    }, { replace: true });
                  }}
                  className="text-xs sm:text-sm bg-accent border border-border rounded-lg px-2 sm:px-3 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {SORT_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="text-center py-16 sm:py-24 text-muted-foreground gsap-reveal">
                <p className="text-base sm:text-lg mb-2">No products found</p>
                <p className="text-xs sm:text-sm">Try different keywords or adjust filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
};

export default SearchPage;
