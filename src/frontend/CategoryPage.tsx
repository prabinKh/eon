import { useParams, Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useGSAPReveal } from "@/hooks/useGSAP";
import { Header } from "@/frontend/components/Header";
import { Footer } from "@/frontend/components/Footer";
import { MobileBottomNav } from "@/frontend/components/MobileBottomNav";
import { ChevronBreadcrumb } from "@/frontend/components/ChevronBreadcrumb";
import { ProductCard } from "@/frontend/components/ProductCard";
import { useCategories } from "@/hooks/useCategories";
import { type Product } from "@/lib/types";
import { useProducts } from "@/hooks/useProducts";
import { getModelCode } from "@/lib/productModel";
import { useStore } from "@/frontend/context/StoreContext";
import { ChevronRight, SlidersHorizontal, X, ChevronDown } from "lucide-react";

const SORT_OPTIONS = [
  { value: "latest", label: "Sort by latest" },
  { value: "popularity", label: "Popularity" },
  { value: "rating", label: "Rating" },
];

const BOOLEAN_FILTERS = [
  { key: "inStock", label: "In Stock" },
  { key: "isNew", label: "New Arrival" },
  { key: "isBestSeller", label: "Best Seller" },
  { key: "isPopular", label: "Popular" },
  { key: "isOffer", label: "Special Offer" },
  { key: "freeShipping", label: "Free Shipping" },
] as const;

const CategoryPage = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { company } = useStore();
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products: allProducts } = useProducts();

  // Reveal animations for products and sidebar
  useGSAPReveal(containerRef, ".gsap-reveal", { opacity: 0, y: 30, duration: 0.8, stagger: 0.1 });
  useGSAPReveal(containerRef, ".gsap-reveal-sidebar", { opacity: 0, x: -30, duration: 1 });

  // Read filters from URL (Brand-only filtration)
  const sortBy = searchParams.get("sort") || "latest";
  const selectedBrands = searchParams.getAll("brand");
  
  // Dynamic filters state
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expandedBrandModels, setExpandedBrandModels] = useState<Record<string, boolean>>({});

  const { categories } = useCategories();
  const category = categories.find(c => c.slug === slug);
  const isLaptopCategory = slug === "laptops-computers" || slug?.includes("laptop");
  const isMonitorCategory = slug === "monitors";
  const isMobileCategory = slug === "mobiles-tablets" || slug?.includes("mobile") || slug === "tablets";
  
  const title = category?.name || slug?.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()) || "Products";

  // Base products for this category (including nested child subcategories)
  const baseProducts = useMemo(() => {
    if (slug === "all") return allProducts;
    if (slug === "new-arrivals") return allProducts.filter(p => p.isNew);
    if (slug === "best-price") return allProducts.filter(p => p.discount && p.discount > 0);
    if (slug === "popular") return [...allProducts].sort((a, b) => b.reviews - a.reviews);

    const matchingSlugs = new Set<string>();
    if (slug) matchingSlugs.add(slug);

    const collectChildSlugs = (nodes?: typeof categories) => {
      if (!Array.isArray(nodes)) return;
      nodes.forEach((n) => {
        if (n.slug) matchingSlugs.add(n.slug);
        if (Array.isArray(n.children)) collectChildSlugs(n.children);
      });
    };

    if (category) {
      collectChildSlugs(category.children);
      category.subcategories?.forEach((s) => s.slug && matchingSlugs.add(s.slug));
    }

    return allProducts.filter((p) => {
      if (p.categorySlug && matchingSlugs.has(p.categorySlug)) return true;
      if (slug && p.category_path && p.category_path.split("/").includes(slug)) return true;
      if (slug && p.categorySlug && p.categorySlug.includes(slug)) return true;
      return false;
    });
  }, [slug, category, allProducts]);

  // Determine which dynamic filters to show automatically
  const activeFilterKeys = useMemo(() => {
    const keys = new Set<string>();
    
    // Check top-level properties that are common for filtering
    const commonKeys = [
      "laptopSeries", "displaySize", "processor", "ram", "storage", "graphicCard", "generation",
      "screenSize", "refreshRate", "panelType",
      "mobileProcessor", "mobileRam", "mobileStorage",
      "type", "brand", "category", "subCategory", "material", "style", "fit", "gender", "ageGroup",
      "connectivity", "batteryLife", "waterResistance", "warranty"
    ];
    
    commonKeys.forEach(key => {
      if (baseProducts.some(p => p[key as keyof Product])) {
        keys.add(key);
      }
    });

    // Also check detailedSpecs keys
    baseProducts.forEach(p => {
      if (p.detailedSpecs) {
        Object.keys(p.detailedSpecs).forEach(k => keys.add(`spec_${k}`));
      }
    });

    return Array.from(keys)
      .filter(k => k !== "brand") // Brand is handled separately
      .map(k => ({
        key: k,
        label: (k && typeof k === 'string' && k.startsWith("spec_"))
          ? k.replace("spec_", "").replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())
          : String(k || '').replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())
      }));
  }, [baseProducts]);

  const availableBrands = useMemo(() => {
    const productBrands = [...new Set(baseProducts.map(p => p.brand))];
    const architectureBrands = category?.brands || [];
    return [...new Set([...productBrands, ...architectureBrands])].filter(Boolean).sort();
  }, [baseProducts, category]);

  // Group related product models by their brand for sidebar dropdown navigation
  const brandModelGroups = useMemo(() => {
    const map = new Map<string, { brand: string; models: { code: string; name: string; slug: string }[] }>();
    baseProducts.forEach((p) => {
      const brandName = (p.brand || p.brand_name || "EON").trim();
      const modelCode = getModelCode(p);
      if (!brandName || !modelCode) return;
      if (!map.has(brandName)) {
        map.set(brandName, { brand: brandName, models: [] });
      }
      const entry = map.get(brandName)!;
      if (!entry.models.some((m) => m.code === modelCode && m.slug === p.slug)) {
        entry.models.push({ code: modelCode, name: p.name, slug: p.slug || String(p.id) });
      }
    });
    return Array.from(map.values())
      .map((g) => ({
        ...g,
        models: g.models.sort((a, b) => a.code.localeCompare(b.code)),
      }))
      .sort((a, b) => a.brand.localeCompare(b.brand));
  }, [baseProducts]);

  // Related sibling / child categories for sidebar navigation
  const relatedCategories = useMemo(() => {
    if (!category || !Array.isArray(categories) || categories.length === 0) return [];
    if (Array.isArray(category.children) && category.children.length > 0) {
      return category.children;
    }
    if (category.subcategories && category.subcategories.length > 0) {
      return category.subcategories;
    }
    const parentCat = categories.find(
      (c) =>
        (category.parent && c.id === category.parent) ||
        c.children?.some((ch) => ch.slug === category.slug) ||
        c.subcategories?.some((sub) => sub.slug === category.slug)
    );
    if (parentCat) {
      return parentCat.children && parentCat.children.length > 0
        ? parentCat.children
        : parentCat.subcategories || [];
    }
    return [];
  }, [category, categories]);
  
  const availableColors = useMemo(() => {
    const colorsMap = new Map<string, string>();
    baseProducts.forEach(p => {
      if (p.color && p.colorHex) {
        colorsMap.set(p.color, p.colorHex);
      }
      if (p.colors) {
        p.colors.forEach(c => {
          if (c.name && c.hex) {
            colorsMap.set(c.name, c.hex);
          }
        });
      }
    });
    return Array.from(colorsMap.entries()).map(([name, hex]) => ({ name, hex })).sort((a, b) => a.name.localeCompare(b.name));
  }, [baseProducts]);

  // Available options for dynamic filters
  const dynamicFilterOptions = useMemo(() => {
    const options: Record<string, string[]> = {};
    activeFilterKeys.forEach(({ key }) => {
      let vals: string[] = [];
      if (key && typeof key === 'string' && key.startsWith("spec_")) {
        const specKey = key.replace("spec_", "");
        vals = baseProducts
          .map(p => p.detailedSpecs?.[specKey])
          .filter(Boolean) as string[];
      } else {
        vals = baseProducts
          .map(p => p[key as keyof Product] as string)
          .filter(Boolean);
      }
      options[key] = [...new Set(vals)].sort();
    });
    return options;
  }, [baseProducts, activeFilterKeys]);

  // Update URL params
  const updateParams = useCallback((key: string, value: string | string[] | null) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (Array.isArray(value)) {
        next.delete(key);
        value.forEach(v => next.append(key, v));
      } else if (value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, value as string);
      }
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const toggleFilter = (key: string, value: string) => {
    const current = searchParams.getAll(key);
    const next = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    updateParams(key, next);
  };

  const clearAllFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = useMemo(() => {
    return selectedBrands.length > 0;
  }, [selectedBrands]);

  // Apply Brand-only filter + sorting
  const filtered = useMemo(() => {
    let result = [...baseProducts];

    if (selectedBrands.length > 0) {
      result = result.filter(p => selectedBrands.includes(p.brand));
    }

    switch (sortBy) {
      case "popularity": result.sort((a, b) => b.reviews - a.reviews); break;
      case "rating": result.sort((a, b) => b.rating - a.rating); break;
      case "name": result.sort((a, b) => a.name.localeCompare(b.name)); break;
    }

    return result;
  }, [baseProducts, selectedBrands, sortBy]);

  const displayBrands = showAllBrands ? availableBrands : availableBrands.slice(0, 5);

  const FilterGroup = ({ title, options, filterKey, limit = 5 }: { title: string, options: string[], filterKey: string, limit?: number }) => {
    const isExpanded = expandedGroups[filterKey];
    const displayOptions = isExpanded ? options : options.slice(0, limit);
    const selected = searchParams.getAll(filterKey);

    if (options.length === 0) return null;

    return (
      <div className="border-b border-border/50 pb-6 last:border-0 transition-all duration-500">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-4">{title}</h3>
        <div className="space-y-2.5 transition-all duration-500">
          {displayOptions.map(opt => (
            <label key={opt} className="flex items-center gap-3 group cursor-pointer transition-all duration-300 hover:py-1.5 px-1 rounded-md hover:bg-accent/30">
              <div className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  checked={selected.includes(opt)}
                  onChange={() => toggleFilter(filterKey, opt)}
                  className="peer appearance-none w-4 h-4 rounded border border-border checked:bg-primary checked:border-primary transition-all duration-200"
                />
                <div className="absolute opacity-0 peer-checked:opacity-100 pointer-events-none text-white transition-opacity">
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 4L4 7L9 1" />
                  </svg>
                </div>
              </div>
              <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">{opt}</span>
              <span className="ml-auto text-[10px] font-mono text-muted-foreground/50">
                ({baseProducts.filter(p => {
                  if (filterKey && typeof filterKey === 'string' && filterKey.startsWith("spec_")) {
                    const specKey = filterKey.replace("spec_", "");
                    return p.detailedSpecs?.[specKey] === opt;
                  }
                  return p[filterKey as keyof Product] === opt;
                }).length})
              </span>
            </label>
          ))}
          {options.length > limit && (
            <button
              onClick={() => setExpandedGroups(prev => ({ ...prev, [filterKey]: !isExpanded }))}
              className="text-[10px] font-bold text-primary hover:text-primary/80 uppercase tracking-widest pt-1 flex items-center gap-1"
            >
              {isExpanded ? "Show Less" : `Show More (${options.length - limit})`}
              <ChevronDown size={12} className={`transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`} />
            </button>
          )}
        </div>
      </div>
    );
  };

  const BooleanFilterGroup = () => {
    return (
      <div className="border-b border-border/50 pb-6 last:border-0 transition-all duration-500">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-4">Availability & Status</h3>
        <div className="space-y-2.5">
          {BOOLEAN_FILTERS.map(({ key, label }) => {
            const isActive = searchParams.get(key) === "true";
            const count = baseProducts.filter(p => p[key as keyof Product]).length;
            if (count === 0) return null;
            
            return (
              <label key={key} className="flex items-center gap-3 group cursor-pointer transition-all duration-300 hover:py-1.5 px-1 rounded-md hover:bg-accent/30">
                <div className="relative flex items-center justify-center">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={() => updateParams(key, isActive ? null : "true")}
                    className="peer appearance-none w-4 h-4 rounded border border-border checked:bg-primary checked:border-primary transition-all duration-200"
                  />
                  <div className="absolute opacity-0 peer-checked:opacity-100 pointer-events-none text-white transition-opacity">
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 4L4 7L9 1" />
                    </svg>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">{label}</span>
                <span className="ml-auto text-[10px] font-mono text-muted-foreground/50">
                  ({count})
                </span>
              </label>
            );
          })}
        </div>
      </div>
    );
  };

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Clear brand filters */}
      {hasActiveFilters && (
        <button 
          onClick={clearAllFilters} 
          className="w-full py-2 bg-destructive/5 text-destructive hover:bg-destructive/10 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-colors border border-destructive/10"
        >
          Reset Brand Filter
        </button>
      )}

      {/* Brand Filter */}
      <FilterGroup 
        title="Brand" 
        options={availableBrands} 
        filterKey="brand" 
      />

      {/* Related Product Models Dropdown by Brand */}
      {brandModelGroups.length > 0 && (
        <div className="border-b border-border/50 pb-6 space-y-2.5">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Related Models by Brand
          </h3>
          <div className="space-y-2">
            {brandModelGroups.map(({ brand, models }) => {
              const isBrandSelected = selectedBrands.includes(brand);
              const isOpen =
                expandedBrandModels[brand] !== undefined
                  ? expandedBrandModels[brand]
                  : brandModelGroups.length <= 3 || isBrandSelected;

              return (
                <div key={brand} className="rounded-xl border border-border/60 bg-accent/20 overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedBrandModels((prev) => ({ ...prev, [brand]: !isOpen }))
                    }
                    className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-extrabold text-foreground truncate">
                        {brand}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">
                        {models.length}
                      </span>
                    </div>
                    <ChevronDown
                      size={14}
                      className={`text-muted-foreground transition-transform duration-200 shrink-0 ${
                        isOpen ? "rotate-180 text-primary" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-2 pb-2 pt-1 border-t border-border/40 space-y-1 max-h-56 overflow-y-auto">
                      {models.map((m) => (
                        <Link
                          key={`${m.slug}-${m.code}`}
                          to={`/product/${m.slug}`}
                          title={m.name}
                          className="group/model flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-accent/60 transition-colors"
                        >
                          <span className="min-w-0 flex flex-col">
                            <span className="truncate text-xs font-semibold text-foreground group-hover/model:text-primary">
                              {m.code}
                            </span>
                            {m.code !== m.name && (
                              <span className="truncate text-[10px] text-muted-foreground">{m.name}</span>
                            )}
                          </span>
                          <ChevronRight size={12} className="shrink-0 opacity-60" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Related Categories & Subcategories */}
      {relatedCategories.length > 0 && (
        <div className="pt-2">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Related Categories
          </h3>
          <div className="grid grid-cols-1 gap-1.5">
            {relatedCategories.map((sub: any) => {
              const isCurrent = sub.slug === slug;
              return (
                <Link
                  key={sub.slug}
                  to={`/category/${sub.slug}`}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-all group ${
                    isCurrent
                      ? "bg-primary/10 border-primary/30 text-primary font-bold"
                      : "bg-accent/30 hover:bg-primary/5 hover:text-primary border-transparent hover:border-primary/20"
                  }`}
                >
                  <span className="text-xs truncate">{sub.name}</span>
                  <ChevronRight size={14} className={`${isCurrent ? "opacity-100" : "opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0"} transition-all shrink-0`} />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div ref={containerRef} className="min-h-screen bg-background pb-16 lg:pb-0">
      <Helmet>
        <title>{`${category?.name || "Products"} | ${company?.name || "Eon Technology"}`}</title>
        <meta name="description" content={`Browse our collection of ${category?.name || "products"}. High-quality electronics, surveillance, and IT hardware at ${company?.name || "Eon Technology"}.`} />
        <meta name="keywords" content={`${category?.name}, electronics, surveillance, ${selectedBrands.join(", ")}, ${company?.name || "Eon Technology"}`} />
        <link rel="canonical" href={`${window.location.origin}${window.location.pathname}`} />
        
        {/* Open Graph / Facebook */}
        <meta property="og:title" content={`${category?.name || "Products"} | ${company?.name || "Eon Technology"}`} />
        <meta property="og:description" content={`Shop the best ${category?.name || "electronics"} at ${company?.name || "Eon Technology"}.`} />
        <meta property="og:url" content={window.location.href} />
        <meta property="og:type" content="website" />
        
        {/* Twitter */}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={`${category?.name || "Products"} | ${company?.name || "Eon Technology"}`} />
        <meta name="twitter:description" content={`Shop the best ${category?.name || "electronics"} at ${company?.name || "Eon Technology"}.`} />

        {/* Structured Data (JSON-LD) */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": `${category?.name || "Products"} Category`,
            "description": `A collection of ${category?.name || "products"} available at ${company?.name || "Eon Technology"}.`,
            "url": window.location.href,
            "mainEntity": {
              "@type": "ItemList",
              "itemListElement": filtered.slice(0, 10).map((p, i) => ({
                "@type": "ListItem",
                "position": i + 1,
                "url": `${window.location.origin}/product/${p.slug}`,
                "name": p.name
              }))
            }
          })}
        </script>
      </Helmet>
      <Header />
      <ChevronBreadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: title },
        ]}
      />
      <main className="neo-container py-4 sm:py-6">

        {/* Active Filters (Brand-only) */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 mb-4 gsap-reveal">
            <span className="text-xs text-muted-foreground">Active filters:</span>
            {selectedBrands.map(brand => (
              <button
                key={brand}
                onClick={() => toggleFilter("brand", brand)}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium hover:bg-primary/20 transition-colors"
              >
                {brand} <X size={12} />
              </button>
            ))}

            <button onClick={clearAllFilters} className="text-xs text-destructive hover:underline ml-2 font-medium">
              Clear all
            </button>
          </div>
        )}

        <div className="flex gap-6 sm:gap-8">
          {/* Filters Sidebar - Desktop */}
          <aside className="hidden lg:block lg:w-64 xl:w-72 lg:shrink-0 group/sidebar gsap-reveal-sidebar">
            <div className="bg-card border border-border rounded-[var(--radius-outer)] p-4 shadow-[var(--shadow-sm)] lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">
              <h2 className="font-display font-semibold text-sm mb-4">Models & Filters</h2>
              <FilterContent />
            </div>
          </aside>

          {/* Mobile Filter Drawer */}
          {filtersOpen && (
            <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setFiltersOpen(false)}>
              <div className="absolute inset-0 bg-foreground/30 backdrop-blur-sm" />
              <div
                className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-card shadow-[var(--shadow-xl)] p-6 overflow-auto animate-slide-in-left"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display font-semibold text-lg">Filters</h2>
                  <button onClick={() => setFiltersOpen(false)} className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-accent">
                    <X size={20} />
                  </button>
                </div>
                <FilterContent />
              </div>
            </div>
          )}

          {/* Product Grid */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4 gsap-reveal">
              <div className="flex flex-col">
                <h1 className="text-xl sm:text-2xl font-display font-black tracking-tight text-foreground truncate">{title}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground/60">{filtered.length} products found</p>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  onClick={() => setFiltersOpen(true)}
                  className="lg:hidden flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground border border-border px-4 py-2.5 rounded-xl hover:bg-accent transition-all active:scale-95 shadow-sm bg-card"
                >
                  <SlidersHorizontal size={16} className="text-primary" />
                  <span>Filters</span>
                  {hasActiveFilters && (
                    <div className="w-5 h-5 flex items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-black">
                      {selectedBrands.length}
                    </div>
                  )}
                </button>
                <div className="relative flex-1 sm:flex-none">
                  <select
                    value={sortBy}
                    onChange={e => updateParams("sort", e.target.value === "latest" ? null : e.target.value)}
                    className="w-full sm:w-auto text-xs font-bold uppercase tracking-wider bg-card border border-border rounded-xl px-4 py-2.5 text-foreground focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none pr-10 shadow-sm"
                  >
                    {SORT_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                    <ChevronDown size={14} />
                  </div>
                </div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="text-center py-16 sm:py-24 text-muted-foreground gsap-reveal">
                <p className="text-base sm:text-lg mb-2">No products found</p>
                <p className="text-xs sm:text-sm">Try adjusting your filters</p>
                {hasActiveFilters && (
                  <button onClick={clearAllFilters} className="mt-4 btn-outline text-xs">Clear all filters</button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 gsap-reveal">
                {filtered.map((product, i) => (
                  <ProductCard key={product.id} product={product} index={i} />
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

export default CategoryPage;
