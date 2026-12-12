import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Home, Info, Search } from "lucide-react";
import { ProductSearchBox } from "./ProductSearchBox";

export const MobileBottomNav = () => {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  const isHome = location.pathname === "/";
  const isAbout = location.pathname === "/about" || location.pathname.startsWith("/corporate/about");
  const currentQuery = location.pathname === "/search" ? new URLSearchParams(location.search).get("q") || "" : "";

  // Close the search panel on navigation; lock page scroll while it is open
  useEffect(() => setSearchOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    if (!searchOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [searchOpen]);

  const sideItem = (to: string, label: string, Icon: typeof Home, active: boolean) => (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={`relative flex flex-col items-center justify-center gap-1 w-14 shrink-0 py-1 transition-colors ${
        active ? "text-primary" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      <Icon size={21} strokeWidth={active ? 2.5 : 1.75} />
      <span className={`text-[10px] tracking-tight ${active ? "font-bold" : "font-medium"}`}>{label}</span>
    </Link>
  );

  return (
    <>
      <nav className="fixed bottom-4 left-4 right-4 z-[100] bg-card/90 backdrop-blur-xl border border-border/50 shadow-[0_8px_32px_rgba(0,0,0,0.12)] lg:hidden rounded-2xl overflow-hidden">
        <div className="flex items-center gap-2 h-16 px-2">
          {sideItem("/", "Home", Home, isHome)}

          {/* Center search bar: opens the full-screen search */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search products"
            className="flex-1 min-w-0 h-11 flex items-center gap-2 px-4 rounded-full bg-muted/70 border border-border text-left text-sm text-muted-foreground hover:border-primary/50 active:scale-[0.99] transition"
          >
            <Search size={18} className="shrink-0 text-primary" />
            <span className={`truncate ${currentQuery ? "text-foreground font-medium" : ""}`}>
              {currentQuery || "Search products…"}
            </span>
          </button>

          {sideItem("/about", "About Us", Info, isAbout)}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search products"
          className="fixed inset-0 z-[120] bg-background lg:hidden flex flex-col"
        >
          <div className="flex items-center gap-2 px-3 pt-3 pb-2 border-b border-border">
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-2 -ml-1 rounded-full text-foreground hover:bg-muted"
            >
              <ArrowLeft size={20} />
            </button>
            <span className="text-sm font-semibold text-foreground">Search products</span>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-3">
            <ProductSearchBox variant="panel" autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
};
