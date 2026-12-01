import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  LogOut,
  LayoutDashboard,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useBrands } from "@/hooks/useBrands";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useStore } from "@/frontend/context/StoreContext";
import { DEFAULT_SERVICE_NAV_PAGES, toSolutionSlug } from "@/lib/solutionPageDefaults";
import { DEFAULT_CORPORATE_NAV_PAGES } from "@/lib/corporatePageDefaults";

interface MegaColumn {
  heading: string;
  items: { label: string; href: string }[];
}

const PRODUCTS_MEGA_COLUMNS: MegaColumn[] = [
  {
    heading: "Computer, Accessories and Peripherals",
    items: [
      { label: "Laptop Coolers & Stands", href: "/category/laptop-coolers-stands" },
      { label: "Keyboards & Mice", href: "/category/keyboards-mice" },
      { label: "Motherboards", href: "/category/motherboards" },
      { label: "USB Hubs & Cables", href: "/category/usb-hubs-cables" },
      { label: "Speakers & Audio", href: "/category/speakers-audio" },
      { label: "Writing Tablets & Stands", href: "/category/writing-tablets-stands" },
    ],
  },
  {
    heading: "Enterprise, IT Solutions",
    items: [
      { label: "All Storage Products", href: "/category/storage" },
      { label: "NVMe & M.2 SSDs", href: "/category/nvme-m2-ssds" },
      { label: "SATA & Portable SSDs", href: "/category/sata-portable-ssds" },
      { label: "Desktop & Laptop RAM", href: "/category/desktop-laptop-ram" },
      { label: "Memory Cards & Enclosures", href: "/category/memory-cards-enclosures" },
    ],
  },
  {
    heading: "Telecom and Broadband",
    items: [
      { label: "All Network Products", href: "/category/network" },
      { label: "PoE & Ethernet Switches", href: "/category/poe-ethernet-switches" },
      { label: "Wi-Fi Routers & Adapters", href: "/category/wifi-routers-adapters" },
      { label: "LAN & Fiber Cables", href: "/category/lan-fiber-cables" },
      { label: "Service & Support", href: "/service-center" },
    ],
  },
  {
    heading: "Monitors, Gaming & Power",
    items: [
      { label: "All Monitors", href: "/category/monitor" },
      { label: "Frameless & Curved Monitors", href: "/category/frameless-curved-monitors" },
      { label: "Gaming Keyboards & Mice", href: "/category/gaming-keyboards" },
      { label: "Gaming Cabinets & Coolers", href: "/category/gaming-cabinets" },
      { label: "Power Supply Units (PSU)", href: "/category/power-supply-units" },
    ],
  },
  {
    heading: "Surveillance & Security Systems",
    items: [
      { label: "All Surveillance Products", href: "/category/surveillance" },
      { label: "Network IP Cameras", href: "/category/network-ip-cameras" },
      { label: "HDCVI & Analog Cameras", href: "/category/hdcvi-analog-cameras" },
      { label: "PTZ & Wi-Fi Cameras", href: "/category/ptz-wifi-cameras" },
      { label: "NVRs, XVRs & DVRs", href: "/category/nvrs-xvrs-dvrs" },
      { label: "SMPS, Racks & Cables", href: "/category/cctv-smps-racks-cables" },
    ],
  },
  {
    heading: "POS Systems & Mobile",
    items: [
      { label: "All POS & Commercial Systems", href: "/category/pos-systems" },
      { label: "Touch POS Terminals", href: "/category/touch-pos-terminals" },
      { label: "Barcode Scanners & Printers", href: "/category/barcode-scanners-printers" },
      { label: "POS Keyboards & Cash Drawers", href: "/category/pos-keyboards-drawers" },
      { label: "Feature Phones", href: "/category/feature-phones" },
    ],
  },
];

type DropdownKey = "products" | "services" | "corporate" | "login" | null;

export const Header = () => {
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<DropdownKey>(null);
  const [openBrandDropdown, setOpenBrandDropdown] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const { user, logout } = useAuth();
  const { brands } = useBrands();
  const { content: homeContent } = useHomeContent();
  const { company } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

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
    return pages.map((cp) => ({
      label: cp.title,
      href: `/corporate/${cp.slug || toSolutionSlug(cp.title)}`,
    }));
  }, [homeContent]);

  // Brand Sub-Nav Row
  const brandNavItems = useMemo(() => {
    if (brands && brands.length > 0) {
      return brands.map((b) => ({
        label: b.name,
        href: `/brand/${b.slug || b.name.toLowerCase().replace(/\s+/g, "-")}`,
      }));
    }
    return [
      { label: "Acer", href: "/brand/acer" },
      { label: "Ant Esports", href: "/brand/ant-esports" },
      { label: "Bestor", href: "/brand/bestor" },
      { label: "CP Plus", href: "/brand/cp-plus" },
      { label: "Dahua", href: "/brand/dahua" },
      { label: "Hexa", href: "/brand/hexa" },
      { label: "Intex", href: "/brand/intex" },
      { label: "Lenovo", href: "/brand/lenovo" },
    ];
  }, [brands]);

  useEffect(() => {
    if (user) {
      const adminEmail = "algoflownono1264@gmail.com";
      const isUserAdmin =
        user.is_staff || user.is_superuser || user.email === adminEmail;
      setIsAdmin(!!isUserAdmin);
    } else {
      setIsAdmin(false);
    }
  }, [user]);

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
  const isProductsActive =
    location.pathname.startsWith("/solutions") ||
    location.pathname.startsWith("/category");
  const isServicesActive =
    location.pathname.startsWith("/services") ||
    location.pathname.startsWith("/service-center");
  const isCorporateActive =
    location.pathname.startsWith("/corporate") ||
    location.pathname.startsWith("/about") ||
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
                className="lg:hidden p-2 text-slate-700 hover:text-[#1B8A1B] rounded-lg hover:bg-slate-100 transition-colors"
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

            {/* Desktop Neoteric-Style Navigation Links */}
            <nav className="hidden lg:flex items-center justify-end gap-7 xl:gap-9 h-full">
              {/* Home */}
              <Link
                to="/"
                className={`h-full inline-flex items-center text-[13.5px] xl:text-[14px] font-semibold transition-colors whitespace-nowrap ${
                  isHomeActive
                    ? "text-[#1B8A1B]"
                    : "text-slate-800 hover:text-[#1B8A1B]"
                }`}
              >
                Home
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
                  className={`h-full inline-flex items-center gap-1 text-[13.5px] xl:text-[14px] font-semibold transition-colors whitespace-nowrap ${
                    openMenu === "products" || isProductsActive
                      ? "text-[#1B8A1B]"
                      : "text-slate-800 hover:text-[#1B8A1B]"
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
                    <div className="grid grid-cols-6 divide-x divide-slate-200">
                      {PRODUCTS_MEGA_COLUMNS.map((col, idx) => (
                        <div key={idx} className="px-4 first:pl-1 last:pr-1 space-y-3">
                          <h4 className="text-[13.5px] font-bold text-[#1B8A1B] leading-snug">
                            {col.heading}
                          </h4>
                          <ul className="space-y-2.5">
                            {col.items.map((item, itemIdx) => (
                              <li key={itemIdx}>
                                <Link
                                  to={item.href}
                                  onClick={() => setOpenMenu(null)}
                                  className="block text-[13px] text-slate-600 hover:text-[#1B8A1B] leading-snug transition-colors"
                                >
                                  {item.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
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
                  className={`h-full inline-flex items-center gap-1 text-[13.5px] xl:text-[14px] font-semibold transition-colors whitespace-nowrap ${
                    openMenu === "services" || isServicesActive
                      ? "text-[#1B8A1B]"
                      : "text-slate-800 hover:text-[#1B8A1B]"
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
                  <div className="absolute left-0 top-full w-72 bg-white border border-slate-200 shadow-[0_18px_40px_rgba(15,23,42,0.12)] z-50 py-3 px-2">
                    {servicesMenu.map((item, idx) => (
                      <Link
                        key={`${item.href}-${idx}`}
                        to={item.href}
                        onClick={() => setOpenMenu(null)}
                        className="block px-4 py-2.5 text-[13.5px] text-slate-600 hover:text-[#1B8A1B] hover:bg-emerald-50/50 rounded-md transition-colors"
                      >
                        {item.label}
                      </Link>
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
                  className={`h-full inline-flex items-center gap-1 text-[13.5px] xl:text-[14px] font-semibold transition-colors whitespace-nowrap ${
                    openMenu === "corporate" || isCorporateActive
                      ? "text-[#1B8A1B]"
                      : "text-slate-800 hover:text-[#1B8A1B]"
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
                  <div className="absolute right-0 top-full w-72 bg-white border border-slate-200 shadow-[0_18px_40px_rgba(15,23,42,0.12)] z-50 py-3 px-2 max-h-[75vh] overflow-y-auto">
                    {corporateMenu.map((item, idx) => (
                      <Link
                        key={`${item.href}-${idx}`}
                        to={item.href}
                        onClick={() => setOpenMenu(null)}
                        className="block px-4 py-2.5 text-[13.5px] text-slate-600 hover:text-[#1B8A1B] hover:bg-emerald-50/50 rounded-md transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Contact Us */}
              <Link
                to="/contact"
                className={`h-full inline-flex items-center text-[13.5px] xl:text-[14px] font-semibold transition-colors whitespace-nowrap ${
                  isContactActive
                    ? "text-[#1B8A1B]"
                    : "text-slate-800 hover:text-[#1B8A1B]"
                }`}
              >
                Contact Us
              </Link>

              {/* Distributor Login Dropdown */}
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
                  className={`h-full inline-flex items-center gap-1 text-[13.5px] xl:text-[14px] font-semibold transition-colors whitespace-nowrap ${
                    openMenu === "login"
                      ? "text-[#1B8A1B]"
                      : "text-slate-800 hover:text-[#1B8A1B]"
                  }`}
                >
                  <span>
                    {user ? user.name || "Partner Account" : "Distributor Login"}
                  </span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${
                      openMenu === "login" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openMenu === "login" && (
                  <div className="absolute right-0 top-full w-60 bg-white border border-slate-200 shadow-[0_18px_40px_rgba(15,23,42,0.12)] z-50 py-2.5 px-2">
                    {user ? (
                      <>
                        <div className="px-3.5 py-2 border-b border-slate-100 mb-1">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {user.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {user.email}
                          </p>
                        </div>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setOpenMenu(null)}
                            className="flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold text-[#1B8A1B] hover:bg-emerald-50/50 rounded-md"
                          >
                            <LayoutDashboard size={14} />
                            <span>Admin Dashboard</span>
                          </Link>
                        )}
                        <Link
                          to="/customer/history"
                          onClick={() => setOpenMenu(null)}
                          className="block px-3.5 py-2 text-[13px] text-slate-600 hover:text-[#1B8A1B] hover:bg-emerald-50/50 rounded-md"
                        >
                          Order History
                        </Link>
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="w-full flex items-center gap-2 px-3.5 py-2 text-[13px] text-rose-600 hover:bg-rose-50 rounded-md text-left"
                        >
                          <LogOut size={14} />
                          <span>Sign Out</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/signin"
                          onClick={() => setOpenMenu(null)}
                          className="block px-3.5 py-2 text-[13.5px] text-slate-700 hover:text-[#1B8A1B] hover:bg-emerald-50/50 rounded-md font-medium"
                        >
                          Partner Sign In
                        </Link>
                        <Link
                          to="/company-register"
                          onClick={() => setOpenMenu(null)}
                          className="block px-3.5 py-2 text-[13.5px] text-slate-700 hover:text-[#1B8A1B] hover:bg-emerald-50/50 rounded-md font-medium"
                        >
                          Dealer Registration
                        </Link>
                        <Link
                          to="/track-orders"
                          onClick={() => setOpenMenu(null)}
                          className="block px-3.5 py-2 text-[13.5px] text-slate-700 hover:text-[#1B8A1B] hover:bg-emerald-50/50 rounded-md font-medium"
                        >
                          Track Orders
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>
            </nav>

            {/* Mobile right shortcut */}
            <div className="flex lg:hidden items-center">
              <Link
                to={user ? (isAdmin ? "/admin" : "/customer/history") : "/signin"}
                className="text-xs font-bold text-[#1B8A1B] hover:underline whitespace-nowrap"
              >
                {user ? (isAdmin ? "Admin" : user.name || "Account") : "Login"}
              </Link>
            </div>
          </div>
        </div>

        {/* Secondary Brands Bar */}
        <div className="hidden lg:block border-t border-border bg-white relative z-40">
          <div className="neo-container">
            <nav className="flex items-center gap-1 h-11 relative overflow-visible">
              <div className="nav-dropdown-wrapper">
                <Link
                  to="/"
                  className={`flex items-center gap-1.5 px-4 h-full text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap border-b-2 bg-transparent ${
                    isHomeActive
                      ? "text-primary border-primary font-extrabold"
                      : "text-muted-foreground border-transparent hover:text-primary hover:border-primary"
                  }`}
                >
                  <span>Home</span>
                </Link>
              </div>
              {brandNavItems.map((item) => {
                const isOpen = openBrandDropdown === item.label;
                const isActive = location.pathname.startsWith(item.href);

                return (
                  <div
                    key={item.label}
                    className={`nav-dropdown-wrapper ${isOpen ? "is-open" : ""}`}
                    onMouseEnter={() => setOpenBrandDropdown(item.label)}
                    onMouseLeave={() => setOpenBrandDropdown(null)}
                  >
                    <Link
                      to={item.href}
                      onClick={() => setOpenBrandDropdown(null)}
                      className={`flex items-center gap-1.5 px-4 h-full text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap border-b-2 bg-transparent ${
                        isActive || isOpen
                          ? "text-primary border-primary font-extrabold"
                          : "text-muted-foreground border-transparent hover:text-primary hover:border-primary"
                      }`}
                    >
                      <span>{item.label}</span>
                    </Link>
                  </div>
                );
              })}
            </nav>
          </div>
        </div>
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
                className="block px-3 py-2.5 rounded-lg hover:bg-emerald-50 text-[#1B8A1B]"
              >
                Home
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
                      mobileSection === "products" ? "rotate-90 text-[#1B8A1B]" : ""
                    }`}
                  />
                </button>
                {mobileSection === "products" && (
                  <div className="pl-4 py-2 space-y-3 border-l-2 border-emerald-200 ml-3">
                    {PRODUCTS_MEGA_COLUMNS.map((col, idx) => (
                      <div key={idx} className="space-y-1">
                        <p className="text-xs font-bold text-[#1B8A1B]">
                          {col.heading}
                        </p>
                        {col.items.map((item) => (
                          <Link
                            key={item.label}
                            to={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block py-1 text-xs text-slate-600 hover:text-[#1B8A1B]"
                          >
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    ))}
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
                      mobileSection === "services" ? "rotate-90 text-[#1B8A1B]" : ""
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
                        className="block py-1 text-xs text-slate-600 hover:text-[#1B8A1B]"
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
                      mobileSection === "corporate" ? "rotate-90 text-[#1B8A1B]" : ""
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
                        className="block py-1 text-xs text-slate-600 hover:text-[#1B8A1B]"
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
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block w-full py-2.5 text-center rounded-xl bg-[#1B8A1B] text-white text-xs font-bold"
                    >
                      Admin Dashboard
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
                  className="block w-full py-2.5 text-center rounded-xl bg-[#1B8A1B] text-white text-xs font-bold"
                >
                  Distributor Login
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
