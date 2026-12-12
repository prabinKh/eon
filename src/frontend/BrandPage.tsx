import { useParams, Link, useSearchParams } from "react-router-dom";
import { useMemo, useCallback, useRef, useState, useEffect } from "react";
import { useGSAPReveal } from "@/hooks/useGSAP";
import { Header } from "@/frontend/components/Header";
import { Seo } from "@/components/Seo";
import { Footer } from "@/frontend/components/Footer";
import { MobileBottomNav } from "@/frontend/components/MobileBottomNav";
import { ChevronBreadcrumb } from "@/frontend/components/ChevronBreadcrumb";
import { BrandHero } from "@/frontend/components/BrandHero";
import { ProductCard } from "@/frontend/components/ProductCard";
import { HierarchicalCategorySidebar } from "@/frontend/components/HierarchicalCategorySidebar";
import { useProducts } from "@/hooks/useProducts";
import { useCategoryTree, useCategories } from "@/hooks/useCategories";
import { useStore } from "@/frontend/context/StoreContext";
import { useQuery } from "@tanstack/react-query";
import { X, ChevronDown, Layers, Sparkles, Package } from "lucide-react";
import { brandService } from "@/api/brandService";
import type { Category, Product } from "@/lib/types";

/** Brown palette for brand pages */
const BROWN = { deep: "#4A2C14", mid: "#7A4A21", warm: "#9A5B2A", soft: "#F6ECE2" };

/** Every category slug a product belongs to (own category + all its parents) */
const categorySlugsOf = (p: Product): string[] => {
  const out = new Set<string>();
  if (p.categorySlug) out.add(p.categorySlug.toLowerCase());
  p.category_path?.toLowerCase().split("/").filter(Boolean).forEach((s) => out.add(s));
  (p.category_hierarchy as unknown[] | undefined)?.forEach((h) => {
    if (h && typeof h === "object" && "slug" in h && typeof (h as { slug?: unknown }).slug === "string") {
      out.add(((h as { slug: string }).slug).toLowerCase());
    }
  });
  return [...out];
};

/** Keep only the branches of the tree that contain at least one of the given slugs */
const pruneTree = (nodes: Category[], keep: Set<string>): Category[] =>
  nodes.flatMap((node) => {
    const children = pruneTree(node.children || [], keep);
    return keep.has(node.slug.toLowerCase()) || children.length ? [{ ...node, children }] : [];
  });

const SORT_OPTIONS = [
  { value: "latest", label: "Sort by latest" },
  { value: "name", label: "Name: A to Z" },
  { value: "popularity", label: "Popularity" },
  { value: "rating", label: "Rating" },
];

const BrandPage = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { company } = useStore();
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products: allProducts, loading } = useProducts();
  const { treeCategories } = useCategoryTree();
  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: () => brandService.getAll(), staleTime: 5 * 60_000 });
  const brand = brands.find((b) => b.slug.toLowerCase() === slug?.toLowerCase());
  const { categories: flatCategories } = useCategories();

  useGSAPReveal(containerRef, ".gsap-reveal", { opacity: 0, y: 30, duration: 0.8, stagger: 0.1 });
  useGSAPReveal(containerRef, ".gsap-reveal-sidebar", { opacity: 0, x: -30, duration: 1 });

  const sortBy = searchParams.get("sort") || "latest";
  const selectedCategorySlug = searchParams.get("category");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Hero banner (33vh, background image); once it scrolls away a compact nav bar slides in under the site header
  const heroRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(64);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const measure = () => setHeaderHeight(header.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const io = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting), {
      rootMargin: `-${Math.round(headerHeight)}px 0px 0px 0px`,
    });
    io.observe(hero);
    return () => io.disconnect();
  }, [headerHeight]);

  const title = brand?.name || slug?.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()) || "Brand";

  // Only this brand's products
  const baseProducts = useMemo(() => {
    const targetSlug = slug?.toLowerCase() || "";
    const targetName = (brand?.name || slug?.replace(/-/g, " ") || "").toLowerCase();
    return allProducts.filter((p) => {
      const bSlug = (p.brand_slug || "").toLowerCase();
      const bName = (p.brand_name || (typeof p.brand === "string" ? p.brand : "") || "").toLowerCase();
      return bSlug === targetSlug || bName === targetName || bName === targetSlug;
    });
  }, [slug, brand?.name, allProducts]);

  // Sidebar: only the categories (and their models) that this brand actually has.
  // The store-wide top level (Enterprise Solutions, Monitors & Gaming, Networking…) is skipped:
  // a brand page starts at the product categories themselves (Smart Board, Monitors, NVR…).
  const brandTree = useMemo(() => {
    const keep = new Set(baseProducts.flatMap(categorySlugsOf));
    return pruneTree(treeCategories, keep)
      .flatMap((root) => (root.children?.length ? root.children : [root]))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [baseProducts, treeCategories]);

  // Find active category object if selected
  const activeCategoryObj = useMemo(() => {
    if (!selectedCategorySlug) return null;
    return flatCategories.find(
      (c) => c.slug.toLowerCase() === selectedCategorySlug.toLowerCase()
    ) || null;
  }, [selectedCategorySlug, flatCategories]);

  // Filter products by selected category if user clicked a category in the sidebar
  const categoryFilteredProducts = useMemo(() => {
    if (!selectedCategorySlug) return baseProducts;
    const catLower = selectedCategorySlug.toLowerCase();
    return baseProducts.filter((p) => categorySlugsOf(p).includes(catLower));
  }, [baseProducts, selectedCategorySlug]);

  const updateParams = useCallback((key: string, value: string | string[] | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (Array.isArray(value)) {
        next.delete(key);
        value.forEach((v) => next.append(key, v));
      } else if (value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, value as string);
      }
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const filtered = useMemo(() => {
    const result = [...categoryFilteredProducts];

    switch (sortBy) {
      case "name":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "popularity":
        result.sort((a, b) => b.reviews - a.reviews);
        break;
      case "rating":
        result.sort((a, b) => b.rating - a.rating);
        break;
    }

    return result;
  }, [categoryFilteredProducts, sortBy]);

  const sidebarProps = {
    categories: brandTree,
    products: baseProducts,
    activeSlug: selectedCategorySlug || undefined,
    onSelectCategory: (c: Category) => updateParams("category", c.slug),
    onSelectAll: () => updateParams("category", null),
    title: `${title} Catalog`,
    subtitle: "Categories & models",
  };
  const logo = brand?.logo || "";
  const heroImages = brand?.banner_images?.length ? brand.banner_images : brand?.banner_image ? [brand.banner_image] : [];

  return (
    <div ref={containerRef} className="min-h-screen bg-background pb-16 lg:pb-0">
      <Seo title={`${title} Products`} description={`Shop genuine ${title} products at ${company?.name || "Eon Technology"} – authorized distributor with warranty, installation and service support.`} />
      <Header />
      {/* Full-width hero (33.34vw tall) with parallax scroll; several images play as a slideshow */}
      <BrandHero
        ref={heroRef}
        brandName={title}
        title={brand?.hero_title?.trim() || ""}
        tagline={brand?.hero_subtitle?.trim() || ""}
        images={heroImages}
        fallbackBackground={`linear-gradient(120deg, ${BROWN.deep} 0%, ${BROWN.mid} 55%, ${BROWN.warm} 100%)`}
      />
      <ChevronBreadcrumb
        items={[
          { label: "Home", to: "/" },
          {
            label: title,
            to: selectedCategorySlug ? `/brand/${slug}` : undefined,
            onClick: selectedCategorySlug ? () => updateParams("category", null) : undefined,
          },
          ...(selectedCategorySlug
            ? [
                {
                  label:
                    activeCategoryObj?.name ||
                    selectedCategorySlug
                      .replace(/-/g, " ")
                      .replace(/\b\w/g, (l) => l.toUpperCase()),
                },
              ]
            : []),
        ]}
      />
      <main className="neo-container py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* Compact brand nav: slides in under the site header once the hero has scrolled away */}
        <div
          className={`fixed inset-x-0 z-30 transition-all duration-300 ${showBar ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0 pointer-events-none"}`}
          style={{ top: headerHeight }}
          aria-hidden={!showBar}
        >
          <div className="text-white shadow-md" style={{ background: `linear-gradient(120deg, ${BROWN.deep} 0%, ${BROWN.mid} 70%, ${BROWN.warm} 100%)` }}>
            <div className="neo-container flex items-center gap-3 sm:gap-4 h-14">
              {logo && (
                <div className="w-9 h-9 p-1 rounded-lg bg-white flex items-center justify-center shrink-0">
                  <img src={logo} alt="" className="max-w-full max-h-full object-contain" />
                </div>
              )}
              <span className="font-extrabold text-base sm:text-lg tracking-tight truncate shrink-0 max-w-[40vw] sm:max-w-none">{title}</span>
              <nav className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => updateParams("category", null)}
                  tabIndex={showBar ? 0 : -1}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${!selectedCategorySlug ? "bg-white text-[#4A2C14]" : "text-white/80 hover:text-white hover:bg-white/10"}`}
                >
                  All
                </button>
                {brandTree.map((c) => (
                  <button
                    key={c.slug}
                    onClick={() => updateParams("category", c.slug)}
                    tabIndex={showBar ? 0 : -1}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${selectedCategorySlug?.toLowerCase() === c.slug.toLowerCase() ? "bg-white text-[#4A2C14]" : "text-white/80 hover:text-white hover:bg-white/10"}`}
                  >
                    {c.name}
                  </button>
                ))}
              </nav>
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0">
                <Package size={14} /> {baseProducts.length} models
              </span>
            </div>
          </div>
        </div>

        {/* Main Grid: Sidebar + Products Content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Column: Hierarchical Category Sidebar (exact same as /products) */}
          <div className="hidden lg:block lg:col-span-1 h-fit lg:sticky" style={{ top: headerHeight + 56 + 16 }}>
            <HierarchicalCategorySidebar {...sidebarProps} />
          </div>

          {/* Mobile Drawer for Category Side Nav */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setMobileMenuOpen(false)}>
              <div className="absolute inset-0 bg-foreground/30 backdrop-blur-sm" />
              <div
                className="absolute left-0 top-0 bottom-0 w-84 max-w-[88vw] bg-card shadow-[var(--shadow-xl)] p-5 overflow-auto animate-slide-in-left space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                      <Layers size={15} />
                    </div>
                    <h2 className="font-display font-bold text-sm text-foreground">
                      Product Catalog
                    </h2>
                  </div>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-accent"
                  >
                    <X size={18} />
                  </button>
                </div>

                <HierarchicalCategorySidebar {...sidebarProps} onSelectCategory={(c) => { updateParams("category", c.slug); setMobileMenuOpen(false); }} />
              </div>
            </div>
          )}

          {/* Right Column: Catalog Products Grid */}
          <div className="lg:col-span-3 space-y-6 min-w-0">
            {/* Header controls bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border p-4 sm:p-5 rounded-2xl shadow-sm">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                    {selectedCategorySlug && activeCategoryObj
                      ? activeCategoryObj.name
                      : `All ${title} models`}
                  </h2>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Showing <strong className="text-foreground">{filtered.length}</strong>{" "}
                    {title} products
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground border border-border px-4 py-2.5 rounded-xl hover:bg-accent transition-all active:scale-95 shadow-sm bg-card"
                >
                  <Layers size={15} style={{ color: BROWN.mid }} />
                  <span>Browse Categories</span>
                </button>

                <div className="relative flex-1 sm:flex-none">
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      updateParams("sort", e.target.value === "latest" ? null : e.target.value)
                    }
                    className="w-full sm:w-auto text-xs font-bold uppercase tracking-wider bg-card border border-border rounded-xl px-4 py-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none pr-9 shadow-sm"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                    <ChevronDown size={14} />
                  </div>
                </div>
              </div>
            </div>

            {/* Active Category Filter Chip */}
            {selectedCategorySlug && (
              <div className="flex items-center gap-2 border px-4 py-2.5 rounded-xl text-xs font-medium" style={{ background: BROWN.soft, borderColor: `${BROWN.warm}33`, color: BROWN.mid }}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: BROWN.mid }} />
                <span>
                  Category: <strong>{activeCategoryObj?.name || selectedCategorySlug}</strong> (
                  {filtered.length} products)
                </span>
                <button
                  onClick={() => updateParams("category", null)}
                  className="ml-auto flex items-center gap-1 hover:bg-black/5 px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors"
                  title="Clear category filter"
                >
                  <span>Show All</span>
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Products Grid */}
            {loading && filtered.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-72 rounded-2xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 sm:py-24 bg-card border border-border rounded-2xl p-8">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
                  <Sparkles size={22} />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-foreground mb-1">
                  No {title} products found
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                  {selectedCategorySlug ? "Try another category, or show every model from this brand." : "New models from this brand are on the way. Contact us for availability."}
                </p>
                <button
                  onClick={() => updateParams("category", null)}
                  className="px-4 py-2 text-white text-xs font-bold rounded-xl hover:opacity-90 transition-opacity shadow-sm"
                  style={{ background: BROWN.mid }}
                >
                  Show All {title} Products
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6">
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

export default BrandPage;
