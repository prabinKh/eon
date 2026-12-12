import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  LogOut,
  LayoutDashboard,
  Search,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useBrands } from "@/hooks/useBrands";
import { useCategoryTree } from "@/hooks/useCategories";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useStore } from "@/frontend/context/StoreContext";
import { type Category } from "@/lib/types";
import { DEFAULT_SERVICE_NAV_PAGES, toSolutionSlug } from "@/lib/solutionPageDefaults";
import { workspaceLinkFor } from "@/lib/roles";
import { DEFAULT_CORPORATE_NAV_PAGES } from "@/lib/corporatePageDefaults";
import { ProductSearchBox } from "./ProductSearchBox";

interface MegaColumn {
  heading: string;
  items: { label: string; href: string }[];
}

type DropdownKey = "products" | "services" | "corporate" | "login" | null;

export const Header = () => {
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchRowOpen, setSearchRowOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<DropdownKey>(null);

  const { user, logout } = useAuth();
  const { brands } = useBrands();
  const { treeCategories, loading: treeLoading } = useCategoryTree();
  const { content: homeContent } = useHomeContent();
  const { company } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const productMegaColumns = useMemo<MegaColumn[]>(() => {
    if (!Array.isArray(treeCategories) || treeCategories.length === 0) return [];

    const hasProducts = (cat: Category): boolean => {
      if (typeof cat.product_count === "number") return cat.product_count > 0;
      return Array.isArray(cat.children) && cat.children.some(hasProducts);
    };

    return treeCategories
      .filter((root) => root.is_active !== false && hasProducts(root))
      .map((root) => {
        const activeChildren = (root.children || []).filter(
          (ch) => ch.is_active !== false && hasProducts(ch)
        );
        return {
          heading: root.name,
          items: [
            { label: `All ${root.name}`, href: `/category/${root.slug}` },
            ...activeChildren.map((ch) => ({
              label: ch.name,
              href: `/category/${ch.slug}`,
            })),
          ],
        };
      });
  }, [treeCategories]);

  const allBrands = useMemo(() => {
    if (!Array.isArray(brands) || brands.length === 0) return [];
    return brands
      .filter(
        (b) =>
          b.is_active !== false &&
          (typeof b.product_count !== "number" || b.product_count > 0)
      )
      .map((b) => ({
        name: b.name,
        slug: b.slug || toSolutionSlug(b.name),
        logo: b.logo,
      }));
  }, [brands]);

  const servicesMenu = useMemo(() => {
    const pages =
      Array.isArray(homeContent?.services_nav_pages) &&
      homeContent.services_nav_pages.length > 0
        ? homeContent.services_nav_pages
        : DEFAULT_SERVICE_NAV_PAGES;
    return pages.map((svc) => ({
      label: svc.title,
      href: `/services/${svc.slug || toSolutionSlug(svc.title)}`,
    }));
  }, [homeContent]);

  const corporateMenu = useMemo(() => {
    const pages =
      Array.isArray(homeContent?.corporate_nav_pages) &&
      homeContent.corporate_nav_pages.length > 0
        ? homeContent.corporate_nav_pages
        : DEFAULT_CORPORATE_NAV_PAGES;
    return pages
      .filter((cp) => {
        const slugNorm = toSolutionSlug(cp.slug || cp.title);
        return cp.template !== "about" && slugNorm !== "about-us" && slugNorm !== "about";
      })
      .map((cp) => ({
        label: cp.title,
        href: `/corporate/${cp.slug || toSolutionSlug(cp.title)}`,
      }));
  }, [homeContent]);

  // Admin panel, sales portal or customer-service desk, depending on who is signed in
  const workspace = workspaceLinkFor(user);

  useEffect(() => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".top-nav-wrapper")) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    try {
      await logout();
      toast.success("Signed out successfully");
      navigate("/");
    } catch {
      toast.error("Failed to sign out");
    }
  };

  const isHomeActive = location.pathname === "/";
  const isAboutActive =
    location.pathname === "/about" ||
    location.pathname === "/corporate/about-us" ||
    location.pathname === "/corporate/about";
  const isProductsActive =
    location.pathname.startsWith("/solutions") ||
    location.pathname.startsWith("/category") ||
    location.pathname.startsWith("/brand");
  const isServicesActive =
    location.pathname.startsWith("/services") ||
    location.pathname.startsWith("/service-center");
  const isCorporateActive =
    (location.pathname.startsWith("/corporate") &&
      !location.pathname.startsWith("/corporate/about")) ||
    location.pathname.startsWith("/store-locations");
  const isContactActive = location.pathname.startsWith("/contact");

  return (
    <>
      <header className="sticky top-0 z-50 bg-white border-b border-border shadow-[var(--shadow-sm)]">
        <div className="neo-container relative top-nav-wrapper">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-3 sm:gap-4">
            {/* Logo (Unchanged) */}
            <div className="flex items-center gap-2 sm:gap-4 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle navigation menu"
                className="lg:hidden p-2 text-slate-700 hover:text-[#C87A24] rounded-lg hover:bg-slate-100 transition-colors"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>

              <Link to="/" className="flex items-center group py-1">
                <img
                  src={company?.logo || "/eontechnology-logo.png"}
                  alt={company?.name || "Eon Technology"}
                  className="min-w-[140px] w-[140px] sm:w-[165px] h-auto max-h-12 object-contain transition-transform group-hover:scale-105"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (
                      target.src !==
                      `${window.location.origin}/eontechnology-logo.png`
                    ) {
                      target.src = "/eontechnology-logo.png";
                    }
                  }}
                />
              </Link>
            </div>

            {/* Desktop product search (mobile search lives in the bottom bar) */}
            <ProductSearchBox className="hidden xl:block flex-1 min-w-[200px] max-w-[460px]" />

            {/* Desktop Neoteric-Style Navigation Links */}
            <nav className="hidden lg:flex items-center justify-end gap-2 xl:gap-4 h-full">
              {/* Home */}
              <Link
                to="/"
                className={`nav-liquid-glass text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap ${
                  isHomeActive ? "text-[#C87A24]" : "text-slate-800"
                }`}
              >
                Home
              </Link>

              {/* About (Main Nav) */}
              <Link
                to="/about"
                className={`nav-liquid-glass text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap ${
                  isAboutActive ? "text-[#C87A24]" : "text-slate-800"
                }`}
              >
                About
              </Link>

              {/* Products (6-Column Mega Menu) */}
              <div
                className="h-full flex items-center"
                onMouseEnter={() => setOpenMenu("products")}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "products" ? null : "products")
                  }
                  className={`nav-liquid-glass gap-1 text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap ${
                    openMenu === "products" ? "is-hovered text-[#C87A24]" : ""
                  } ${
                    isProductsActive ? "text-[#C87A24]" : "text-slate-800"
                  }`}
                >
                  <span>Products</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${
                      openMenu === "products" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openMenu === "products" && (
                  <div className="absolute left-0 right-0 top-full bg-white border border-slate-200 shadow-[0_20px_50px_rgba(15,23,42,0.12)] z-50 px-6 py-7">
                    {productMegaColumns.length > 0 ? (
                      <div
                        className="grid gap-y-6 divide-x divide-slate-200"
                        style={{
                          gridTemplateColumns: `repeat(${Math.min(Math.max(productMegaColumns.length, 1), 7)}, minmax(0, 1fr))`,
                        }}
                      >
                        {productMegaColumns.map((col, idx) => (
                          <div key={col.heading + idx} className="px-4 first:pl-1 last:pr-1 space-y-3">
                            <h4 className="text-[13.5px] font-bold text-[#C87A24] leading-snug">
                              {col.heading}
                            </h4>
                            <ul className="space-y-1">
                              {col.items.map((item, itemIdx) => (
                                <li key={item.href + itemIdx}>
                                  <Link
                                    to={item.href}
                                    onClick={() => setOpenMenu(null)}
                                    className="nav-liquid-glass nav-liquid-glass-sm -ml-2 text-[13px] text-slate-600 leading-snug"
                                  >
                                    {item.label}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    ) : treeLoading ? (
                      <p className="text-sm text-slate-500">
                        Loading product categories...
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No populated product categories available yet.
                      </p>
                    )}

                    {/* Brands Bar inside Products Dropdown */}
                    <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center gap-3">
                      {allBrands.length > 0 && (
                        <>
                          <span className="text-[13px] font-bold text-[#C87A24] mr-2 shrink-0">
                            Brands:
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {allBrands.map((brand) => (
                              <Link
                                key={brand.slug}
                                to={`/brand/${brand.slug}`}
                                onClick={() => setOpenMenu(null)}
                                className="nav-liquid-glass nav-liquid-glass-sm gap-1.5 border border-slate-200 bg-slate-50/70 text-[12.5px] font-semibold text-slate-700"
                              >
                                {brand.logo && (
                                  <img
                                    src={brand.logo}
                                    alt=""
                                    className="h-3.5 w-auto max-w-[36px] object-contain"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).style.display = "none";
                                    }}
                                  />
                                )}
                                <span>{brand.name}</span>
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      <Link
                        to="/category/all"
                        onClick={() => setOpenMenu(null)}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#C87A24] hover:bg-[#b56d1f] text-white text-[12px] font-bold transition-colors"
                      >
                        View All Products
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Services Dropdown */}
              <div
                className="relative h-full flex items-center"
                onMouseEnter={() => setOpenMenu("services")}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "services" ? null : "services")
                  }
                  className={`nav-liquid-glass gap-1 text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap ${
                    openMenu === "services" ? "is-hovered text-[#C87A24]" : ""
                  } ${
                    isServicesActive ? "text-[#C87A24]" : "text-slate-800"
                  }`}
                >
                  <span>Services</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${
                      openMenu === "services" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openMenu === "services" && (
                  <div className="absolute left-0 top-full w-80 bg-white border border-slate-200 shadow-[0_18px_40px_rgba(15,23,42,0.12)] z-50 py-3 px-3 space-y-1">
                    {servicesMenu.map((item, idx) => (
                      <div key={`${item.href}-${idx}`}>
                        <Link
                          to={item.href}
                          onClick={() => setOpenMenu(null)}
                          className="nav-liquid-glass nav-liquid-glass-sm text-[13.5px] text-slate-600"
                        >
                          {item.label}
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Corporate Dropdown */}
              <div
                className="relative h-full flex items-center"
                onMouseEnter={() => setOpenMenu("corporate")}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "corporate" ? null : "corporate")
                  }
                  className={`nav-liquid-glass gap-1 text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap ${
                    openMenu === "corporate" ? "is-hovered text-[#C87A24]" : ""
                  } ${
                    isCorporateActive ? "text-[#C87A24]" : "text-slate-800"
                  }`}
                >
                  <span>Corporate</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${
                      openMenu === "corporate" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openMenu === "corporate" && (
                  <div className="absolute right-0 top-full w-80 bg-white border border-slate-200 shadow-[0_18px_40px_rgba(15,23,42,0.12)] z-50 py-3 px-3 space-y-1 max-h-[75vh] overflow-y-auto overflow-x-visible">
                    {corporateMenu.map((item, idx) => (
                      <div key={`${item.href}-${idx}`}>
                        <Link
                          to={item.href}
                          onClick={() => setOpenMenu(null)}
                          className="nav-liquid-glass nav-liquid-glass-sm text-[13.5px] text-slate-600"
                        >
                          {item.label}
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Contact Us */}
              <Link
                to="/contact"
                className={`nav-liquid-glass text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap ${
                  isContactActive ? "text-[#C87A24]" : "text-slate-800"
                }`}
              >
                Contact Us
              </Link>

              {/* Login: a plain link for visitors, an account menu once signed in */}
              {!user ? (
                <Link
                  to="/signin"
                  className={`nav-liquid-glass text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap ${
                    location.pathname === "/signin" ? "text-[#C87A24]" : "text-slate-800"
                  }`}
                >
                  Login
                </Link>
              ) : (
              <div
                className="relative h-full flex items-center"
                onMouseEnter={() => setOpenMenu("login")}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "login" ? null : "login")
                  }
                  className={`nav-liquid-glass gap-1 text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap ${
                    openMenu === "login"
                      ? "is-hovered text-[#C87A24]"
                      : "text-slate-800"
                  }`}
                >
                  <span>{user.name || "Account"}</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${
                      openMenu === "login" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openMenu === "login" && (
                  <div className="absolute right-0 top-full w-64 bg-white border border-slate-200 shadow-[0_18px_40px_rgba(15,23,42,0.12)] z-50 py-3 px-3 space-y-1">
                    {user ? (
                      <>
                        <div className="px-3 py-2 border-b border-slate-100 mb-1">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {user.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {user.email}
                          </p>
                        </div>
                        {workspace && (
                          <div>
                            <Link
                              to={workspace.href}
                              onClick={() => setOpenMenu(null)}
                              className="nav-liquid-glass nav-liquid-glass-sm gap-2 text-[13px] font-semibold text-[#C87A24]"
                            >
                              <LayoutDashboard size={14} />
                              <span>{workspace.label}</span>
                            </Link>
                          </div>
                        )}
                        <div>
                          <Link
                            to="/customer/history"
                            onClick={() => setOpenMenu(null)}
                            className="nav-liquid-glass nav-liquid-glass-sm text-[13px] text-slate-600"
                          >
                            Order History
                          </Link>
                        </div>
                        <div>
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="nav-liquid-glass nav-liquid-glass-sm gap-2 text-[13px] text-rose-600 text-left"
                          >
                            <LogOut size={14} />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </>
                    ) : null}
                  </div>
                )}
              </div>
              )}

              {/* Laptop widths (1024-1279px): icon that opens a full-width search row */}
              <button
                type="button"
                onClick={() => setSearchRowOpen((v) => !v)}
                aria-label={searchRowOpen ? "Close search" : "Search products"}
                aria-expanded={searchRowOpen}
                className="xl:hidden -ml-1 p-1.5 rounded-full text-slate-700 hover:text-[#C87A24] hover:bg-slate-100 transition-colors"
              >
                {searchRowOpen ? <X size={18} /> : <Search size={18} />}
              </button>
            </nav>

            {/* Mobile right shortcut */}
            <div className="flex lg:hidden items-center">
              <Link
                to={user ? (workspace?.href || "/customer/history") : "/signin"}
                aria-label={user ? (workspace?.label || "My account") : "Login"}
                title={user ? (workspace?.label || user.name || "Account") : "Login"}
                className={`p-2 rounded-full transition-colors hover:bg-slate-100 ${
                  location.pathname === "/signin" || (user && location.pathname === (workspace?.href || "/customer/history"))
                    ? "text-[#C87A24]"
                    : "text-slate-700 hover:text-[#C87A24]"
                }`}
              >
                <UserRound size={22} strokeWidth={1.9} />
              </Link>
            </div>
          </div>
        </div>
        {searchRowOpen && (
          <div className="hidden lg:block xl:hidden border-t border-border bg-white">
            <div className="neo-container py-2.5">
              <ProductSearchBox autoFocus onDone={() => setSearchRowOpen(false)} />
            </div>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <nav
            className="absolute left-0 top-0 bottom-0 w-[85vw] max-w-sm bg-white shadow-2xl flex flex-col border-r border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <Link
                to="/"
                className="flex items-center py-1"
                onClick={() => setMobileMenuOpen(false)}
              >
                <img
                  src={company?.logo || "/eontechnology-logo.png"}
                  alt={company?.name || "Eon Technology"}
                  className="h-9 w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-700"
              >
                <X size={22} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2 text-sm font-semibold text-slate-800">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-lg hover:bg-emerald-50 ${
                  isHomeActive ? "text-[#C87A24]" : "text-slate-800"
                }`}
              >
                Home
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-lg hover:bg-emerald-50 ${
                  isAboutActive ? "text-[#C87A24]" : "text-slate-800"
                }`}
              >
                About
              </Link>

              {/* Mobile Products Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection(mobileSection === "products" ? null : "products")
                  }
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-50"
                >
                  <span>Products</span>
                  <ChevronRight
                    size={16}
                    className={`transition-transform ${
                      mobileSection === "products" ? "rotate-90 text-[#C87A24]" : ""
                    }`}
                  />
                </button>
                {mobileSection === "products" && (
                  <div className="pl-4 py-2 space-y-3 border-l-2 border-emerald-200 ml-3">
                    {productMegaColumns.map((col, idx) => (
                      <div key={col.heading + idx} className="space-y-1">
                        <p className="text-xs font-bold text-[#C87A24]">
                          {col.heading}
                        </p>
                        {col.items.map((item) => (
                          <Link
                            key={item.href + item.label}
                            to={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block py-1 text-xs text-slate-600 hover:text-[#C87A24]"
                          >
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    ))}
                    {allBrands.length > 0 && (
                      <div className="space-y-1 pt-2 border-t border-slate-200">
                        <p className="text-xs font-bold text-[#C87A24]">Brands</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {allBrands.map((brand) => (
                            <Link
                              key={brand.slug}
                              to={`/brand/${brand.slug}`}
                              onClick={() => setMobileMenuOpen(false)}
                              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-emerald-50 text-[11px] font-semibold text-slate-700 hover:text-[#C87A24]"
                            >
                              {brand.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Mobile Services Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection(mobileSection === "services" ? null : "services")
                  }
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-50"
                >
                  <span>Services</span>
                  <ChevronRight
                    size={16}
                    className={`transition-transform ${
                      mobileSection === "services" ? "rotate-90 text-[#C87A24]" : ""
                    }`}
                  />
                </button>
                {mobileSection === "services" && (
                  <div className="pl-4 py-2 space-y-1.5 border-l-2 border-emerald-200 ml-3">
                    {servicesMenu.map((item, idx) => (
                      <Link
                        key={`${item.href}-${idx}`}
                        to={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block py-1 text-xs text-slate-600 hover:text-[#C87A24]"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Mobile Corporate Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection(mobileSection === "corporate" ? null : "corporate")
                  }
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-50"
                >
                  <span>Corporate</span>
                  <ChevronRight
                    size={16}
                    className={`transition-transform ${
                      mobileSection === "corporate" ? "rotate-90 text-[#C87A24]" : ""
                    }`}
                  />
                </button>
                {mobileSection === "corporate" && (
                  <div className="pl-4 py-2 space-y-1.5 border-l-2 border-emerald-200 ml-3">
                    {corporateMenu.map((item, idx) => (
                      <Link
                        key={`${item.href}-${idx}`}
                        to={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block py-1 text-xs text-slate-600 hover:text-[#C87A24]"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-lg hover:bg-slate-50"
              >
                Contact Us
              </Link>
            </div>

            <div className="p-5 border-t border-slate-200 space-y-2">
              {user ? (
                <>
                  {workspace && (
                    <Link
                      to={workspace.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block w-full py-2.5 text-center rounded-xl bg-[#C87A24] text-white text-xs font-bold"
                    >
                      {workspace.label}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      handleSignOut();
                      setMobileMenuOpen(false);
                    }}
                    className="block w-full py-2.5 text-center rounded-xl bg-rose-50 text-rose-600 text-xs font-bold"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  to="/signin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full py-2.5 text-center rounded-xl bg-[#C87A24] text-white text-xs font-bold"
                >
                  Login
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
