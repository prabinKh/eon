import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ArrowRight, Brain, Cpu, Database, Network, ShieldCheck } from "lucide-react";
import { solutionService, type CompanySolution } from "@/api/solutionService";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useStore } from "@/frontend/context/StoreContext";
import { toSolutionSlug } from "@/lib/solutionPageDefaults";

interface DisplaySolutionItem {
  id?: string;
  title: string;
  summary: string;
  image: string;
  link: string;
}

interface CardTheme {
  cardBg: string;
  border: string;
  hoverBorder: string;
  hoverShadow: string;
  topBar: string;
  badgeText: string;
  divider: string;
  titleHover: string;
  btnBg: string;
  btnHover: string;
}

const CARD_THEMES: CardTheme[] = [
  {
    cardBg: "bg-gradient-to-b from-indigo-50/90 via-white to-indigo-50/40",
    border: "border-indigo-200/80",
    hoverBorder: "hover:border-indigo-500",
    hoverShadow: "hover:shadow-[0_20px_40px_-12px_rgba(79,70,229,0.24)]",
    topBar: "from-indigo-500 via-blue-400 to-indigo-600",
    badgeText: "text-indigo-600",
    divider: "bg-indigo-300/70 group-hover:bg-indigo-600",
    titleHover: "group-hover:text-indigo-600",
    btnBg: "bg-indigo-50 border-indigo-200 text-indigo-700",
    btnHover: "group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600",
  },
  {
    cardBg: "bg-gradient-to-b from-orange-50/90 via-white to-amber-50/40",
    border: "border-orange-200/80",
    hoverBorder: "hover:border-[#CB792C]",
    hoverShadow: "hover:shadow-[0_20px_40px_-12px_rgba(203,121,44,0.26)]",
    topBar: "from-[#CB792C] via-[#F4D9A0] to-[#CB792C]",
    badgeText: "text-[#CB792C]",
    divider: "bg-orange-300/70 group-hover:bg-[#CB792C]",
    titleHover: "group-hover:text-[#CB792C]",
    btnBg: "bg-orange-50 border-orange-200 text-[#CB792C]",
    btnHover: "group-hover:bg-[#CB792C] group-hover:text-white group-hover:border-[#CB792C]",
  },
  {
    cardBg: "bg-gradient-to-b from-sky-50/90 via-white to-cyan-50/40",
    border: "border-sky-200/80",
    hoverBorder: "hover:border-sky-500",
    hoverShadow: "hover:shadow-[0_20px_40px_-12px_rgba(2,132,199,0.24)]",
    topBar: "from-sky-500 via-cyan-400 to-sky-600",
    badgeText: "text-sky-600",
    divider: "bg-sky-300/70 group-hover:bg-sky-600",
    titleHover: "group-hover:text-sky-600",
    btnBg: "bg-sky-50 border-sky-200 text-sky-700",
    btnHover: "group-hover:bg-sky-600 group-hover:text-white group-hover:border-sky-600",
  },
  {
    cardBg: "bg-gradient-to-b from-violet-50/90 via-white to-purple-50/40",
    border: "border-violet-200/80",
    hoverBorder: "hover:border-violet-500",
    hoverShadow: "hover:shadow-[0_20px_40px_-12px_rgba(124,58,237,0.24)]",
    topBar: "from-violet-500 via-purple-400 to-violet-600",
    badgeText: "text-violet-600",
    divider: "bg-violet-300/70 group-hover:bg-violet-600",
    titleHover: "group-hover:text-violet-600",
    btnBg: "bg-violet-50 border-violet-200 text-violet-700",
    btnHover: "group-hover:bg-violet-600 group-hover:text-white group-hover:border-violet-600",
  },
  {
    cardBg: "bg-gradient-to-b from-emerald-50/90 via-white to-teal-50/40",
    border: "border-emerald-200/80",
    hoverBorder: "hover:border-emerald-500",
    hoverShadow: "hover:shadow-[0_20px_40px_-12px_rgba(5,150,105,0.24)]",
    topBar: "from-emerald-500 via-teal-400 to-emerald-600",
    badgeText: "text-emerald-600",
    divider: "bg-emerald-300/70 group-hover:bg-emerald-600",
    titleHover: "group-hover:text-emerald-600",
    btnBg: "bg-emerald-50 border-emerald-200 text-emerald-700",
    btnHover: "group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600",
  },
  {
    cardBg: "bg-gradient-to-b from-amber-50/90 via-white to-yellow-50/40",
    border: "border-amber-200/80",
    hoverBorder: "hover:border-amber-500",
    hoverShadow: "hover:shadow-[0_20px_40px_-12px_rgba(217,119,6,0.24)]",
    topBar: "from-amber-500 via-yellow-400 to-amber-600",
    badgeText: "text-amber-600",
    divider: "bg-amber-300/70 group-hover:bg-amber-600",
    titleHover: "group-hover:text-amber-600",
    btnBg: "bg-amber-50 border-amber-200 text-amber-700",
    btnHover: "group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600",
  },
];

const FALLBACK_SOLUTIONS: DisplaySolutionItem[] = [
  {
    id: "storage",
    title: "Storage",
    summary: "High-speed NVMe SSDs, enterprise HDDs, NAS storage, and external backup drives.",
    image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&w=800&q=80",
    link: "/solutions/storage"
  },
  {
    id: "computer-accessories",
    title: "Computer Accessories",
    summary: "Keyboards, mice, USB-C hubs, docking stations, cables, and workstation peripherals.",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
    link: "/solutions/computer-accessories"
  },
  {
    id: "laptop",
    title: "Laptop",
    summary: "Business ultrabooks, creator workstations, and high-performance portable laptops.",
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80",
    link: "/solutions/laptop"
  },
  {
    id: "gaming",
    title: "Gaming",
    summary: "Esports gaming rigs, RGB chassis, mechanical keyboards, headsets, and liquid cooling.",
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80",
    link: "/solutions/gaming"
  },
  {
    id: "network",
    title: "Network",
    summary: "Enterprise switches, PoE backbones, Wi-Fi routers, fiber optics, and structured cabling.",
    image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=800&q=80",
    link: "/solutions/network"
  },
  {
    id: "surveillance",
    title: "Surveillance",
    summary: "AI 4K CCTV cameras, NVR/XVR recorders, perimeter security, and smart monitoring.",
    image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=800&q=80",
    link: "/solutions/surveillance"
  },
  {
    id: "monitor",
    title: "Monitor",
    summary: "4K UHD, high-refresh gaming, and commercial display monitors for every workspace.",
    image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80",
    link: "/solutions/monitor"
  }
];

const HEADER_OFFSET = 110; // Sticky desktop header height (top bar + nav bar)
const GRID_GAP = 24; // Matches Tailwind gap-6
const TRACK_TOP_PAD = 14; // Keeps hovered top card border/shadow visible
const TRACK_BOTTOM_PAD = 24; // Keeps hovered bottom card shadow visible

export const SolutionsShowcaseSection = () => {
  const { content, refetch: refetchHomeContent } = useHomeContent();
  const { company } = useStore();
  const [solutions, setSolutions] = useState<CompanySolution[]>([]);
  const companyName = company?.name || "Eon Technology";

  const sectionRef = useRef<HTMLElement>(null);
  const rightViewportRef = useRef<HTMLDivElement>(null);
  const rightTrackRef = useRef<HTMLDivElement>(null);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [cardRowHeight, setCardRowHeight] = useState<number | null>(null);
  const [maxScroll, setMaxScroll] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);

  const badge = content?.products_badge || "PRODUCTS";
  const title = content?.products_title || "Powering Possibilities With Complete IT Solutions";
  const description =
    content?.products_description ||
    `${companyName} offers a wide range of products from mobile to computing products, servers, storage, networking, security, surveillance, GIS, databases, video conferencing etc.`;

  useEffect(() => {
    let mounted = true;
    const loadSolutions = () => {
      solutionService.getAll()
        .then((data) => {
          if (mounted && Array.isArray(data)) {
            setSolutions(data);
          }
        })
        .catch(() => {
          // Fallback gracefully to default items
        });
    };

    loadSolutions();
    const handleHomeUpdate = () => refetchHomeContent();
    const handleSolutionsUpdate = () => loadSolutions();
    window.addEventListener("home-content-updated", handleHomeUpdate);
    window.addEventListener("solutions-updated", handleSolutionsUpdate);

    return () => {
      mounted = false;
      window.removeEventListener("home-content-updated", handleHomeUpdate);
      window.removeEventListener("solutions-updated", handleSolutionsUpdate);
    };
  }, [refetchHomeContent]);

  const displayList: DisplaySolutionItem[] = (() => {
    if (content?.products_items && Array.isArray(content.products_items) && content.products_items.length > 0) {
      return content.products_items.map((item, idx) => {
        const slug = toSolutionSlug(item.id || item.title);
        const resolvedLink =
          item.link && item.link.startsWith("/solutions/")
            ? item.link
            : `/solutions/${slug}`;
        return {
          id: item.id || `admin-item-${idx}`,
          title: item.title,
          summary: item.desc,
          image: item.image || FALLBACK_SOLUTIONS[idx % FALLBACK_SOLUTIONS.length].image,
          link: resolvedLink,
        };
      });
    }

    if (solutions && solutions.length > 0) {
      return solutions.map((sol, idx) => ({
        id: sol.id,
        title: sol.title,
        summary: sol.summary || (sol as { description?: string }).description || FALLBACK_SOLUTIONS[idx % FALLBACK_SOLUTIONS.length].summary,
        image: sol.image || FALLBACK_SOLUTIONS[idx % FALLBACK_SOLUTIONS.length].image,
        link: sol.slug ? `/solutions/${sol.slug}` : "/solutions"
      }));
    }

    if (content && Array.isArray(content.products_items) && content.products_items.length === 0) {
      return [];
    }

    return FALLBACK_SOLUTIONS;
  })();

  // Measure viewport & track height so 3 tall cards fit per row with clean hover clearance
  useEffect(() => {
    const updateMeasurements = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);

      if (!desktop || !rightViewportRef.current || !rightTrackRef.current) {
        setCardRowHeight(null);
        setMaxScroll(0);
        setScrollOffset(0);
        return;
      }

      const vpHeight = rightViewportRef.current.clientHeight;
      if (vpHeight > 0) {
        const trackPadding = TRACK_TOP_PAD + TRACK_BOTTOM_PAD;
        const singleRowCardHeight = Math.max(360, Math.min(480, vpHeight - trackPadding));
        setCardRowHeight(singleRowCardHeight);
        const totalRows = Math.ceil(displayList.length / 3);
        const fullTrackHeight =
          trackPadding + totalRows * singleRowCardHeight + Math.max(0, totalRows - 1) * GRID_GAP;
        setMaxScroll(Math.max(0, fullTrackHeight - vpHeight));
      }
    };

    updateMeasurements();
    const ro = new ResizeObserver(updateMeasurements);
    if (rightViewportRef.current) ro.observe(rightViewportRef.current);
    window.addEventListener("resize", updateMeasurements);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateMeasurements);
    };
  }, [displayList.length]);

  // Pin section and scroll through hidden right-side cards as user scrolls down
  useEffect(() => {
    if (!isDesktop || maxScroll <= 0) {
      setScrollOffset(0);
      return;
    }

    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!sectionRef.current) return;
        const rect = sectionRef.current.getBoundingClientRect();
        const raw = HEADER_OFFSET - rect.top;
        const clamped = Math.max(0, Math.min(maxScroll, raw));
        setScrollOffset(clamped);
      });
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isDesktop, maxScroll]);

  const progressPct = maxScroll > 0 ? Math.round((scrollOffset / maxScroll) * 100) : 100;

  return (
    <section
      ref={sectionRef}
      className="w-full bg-white my-6 sm:my-8"
      style={
        isDesktop && maxScroll > 0
          ? { height: `calc(100vh - ${HEADER_OFFSET}px + ${maxScroll + 60}px)` }
          : undefined
      }
    >
      <div
        className={`w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-5 ${
          isDesktop ? "sticky top-[110px] h-[calc(100vh-110px)]" : ""
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">

          {/* ── LEFT COLUMN: Distinct Dark-Slate & Indigo/Copper Featured Banner ── */}
          <div className="lg:col-span-3 xl:col-span-3 rounded-3xl relative overflow-hidden bg-gradient-to-br from-slate-900 via-[#131d36] to-[#1e293b] text-white p-6 sm:p-8 flex flex-col justify-between shadow-xl border border-slate-700/80 min-h-[540px] lg:h-full group">

            {/* Ambient Tech Glows & Concentric Circuit Rings */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden -z-0">
              <div className="absolute -top-20 -left-20 w-72 h-72 bg-indigo-500/20 rounded-full blur-[90px]" />
              <div className="absolute bottom-0 right-0 w-72 h-72 bg-[#CB792C]/20 rounded-full blur-[100px]" />

              <svg
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] opacity-25 group-hover:opacity-40 transition-opacity duration-700 pointer-events-none"
                viewBox="0 0 400 400"
                fill="none"
                stroke="currentColor"
              >
                <circle cx="200" cy="200" r="185" stroke="#818CF8" strokeWidth="1" className="opacity-35" />
                <circle cx="200" cy="200" r="125" stroke="#CB792C" strokeWidth="1.2" className="opacity-45" />
                <circle cx="200" cy="200" r="65" stroke="#38BDF8" strokeWidth="1.2" className="opacity-40" />
              </svg>

              {/* Top-Right Orbiting Tech Icons */}
              <div className="absolute top-7 right-6 p-2.5 rounded-full bg-slate-800/90 border border-indigo-400/30 text-indigo-300 backdrop-blur-sm shadow-md">
                <Brain size={17} />
              </div>
              <div className="absolute top-[86px] right-6 p-2.5 rounded-full bg-slate-800/90 border border-sky-400/30 text-sky-300 backdrop-blur-sm shadow-md">
                <Database size={16} />
              </div>
            </div>

            {/* Top Header */}
            <div className="relative z-10 pr-14 pt-1 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#CB792C]/20 border border-[#CB792C]/50 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#CB792C] animate-pulse" />
                <span className="text-orange-200 font-extrabold text-[10px] uppercase tracking-[0.22em]">
                  {badge}
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-[27px] lg:text-[29px] font-black text-white leading-[1.15] tracking-[-0.02em]">
                {title}
              </h2>
            </div>

            {/* Center Paragraph with Generous Spacing & Letter Spacing */}
            <div className="relative z-10 flex-1 flex flex-col justify-center py-6">
              <p className="font-body text-[13.5px] sm:text-[14px] text-slate-300 leading-[2.15] tracking-[0.02em]">
                {description}
              </p>
            </div>

            {/* Bottom Icons Row + Divider + Branding */}
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between pb-1">
                <div className="p-2.5 rounded-full bg-slate-800/90 border border-emerald-400/30 text-emerald-300 backdrop-blur-sm shadow-md">
                  <Cpu size={16} />
                </div>
                <div className="p-2.5 rounded-full bg-slate-800/90 border border-[#CB792C]/40 text-orange-300 backdrop-blur-sm shadow-md">
                  <Network size={17} />
                </div>
              </div>

              <div className="pt-5 border-t border-slate-700/70 space-y-4">
              {isDesktop && maxScroll > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    <span>
                      {progressPct < 100
                        ? `Scroll to reveal all ${displayList.length} cards`
                        : `All ${displayList.length} cards shown`}
                    </span>
                    <span className="text-orange-300">{progressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#CB792C] to-amber-300 transition-all duration-150 rounded-full"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shadow-sm">
                    <ShieldCheck size={22} className="text-[#CB792C]" />
                  </div>
                  <div>
                    <span className="block text-white font-bold text-sm tracking-wide">
                      {companyName}
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      Authorized National Distributor
                    </span>
                  </div>
                </div>

                <Link
                  to="/solutions"
                  aria-label="View all enterprise IT solutions"
                  className="p-2.5 rounded-full bg-[#CB792C] hover:bg-[#b86922] text-white transition-all hover:scale-110 shadow-md"
                >
                  <ArrowRight size={16} />
                </Link>
              </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN: 3 Colored Cards Per Row With Hover Clearance ── */}
          <div
            ref={rightViewportRef}
            className="lg:col-span-9 xl:col-span-9 relative lg:h-full lg:overflow-hidden"
          >
            <div
              ref={rightTrackRef}
              className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full px-2 pt-[14px] pb-6 will-change-transform"
              style={{
                ...(isDesktop && cardRowHeight
                  ? { gridAutoRows: `${cardRowHeight}px` }
                  : {}),
                ...(isDesktop
                  ? { transform: `translate3d(0, -${scrollOffset}px, 0)` }
                  : {}),
              }}
            >
              {displayList.map((item, idx) => {
                const theme = CARD_THEMES[idx % CARD_THEMES.length];

                return (
                  <div
                    key={item.id || idx}
                    className={`relative w-full min-h-[360px] ${theme.cardBg} rounded-2xl p-4 sm:p-5 border-2 ${theme.border} ${theme.hoverBorder} shadow-md ${theme.hoverShadow} hover:-translate-y-1.5 transition-all duration-300 ease-out flex flex-col justify-between group overflow-hidden`}
                  >
                    {/* Top Colored Accent Bar */}
                    <div
                      className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${theme.topBar} opacity-80 group-hover:opacity-100 transition-opacity duration-300`}
                    />

                    {/* 1. Image Section (Compact, Clean Aspect) */}
                    <div className="w-full h-36 sm:h-40 rounded-xl overflow-hidden bg-white border border-slate-200/80 relative shrink-0 mt-1 shadow-sm">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/25 via-transparent to-transparent opacity-50 group-hover:opacity-20 transition-opacity duration-300 pointer-events-none" />
                      <span
                        className={`absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 ${theme.badgeText} font-mono text-[10px] font-black tracking-wider shadow-sm border border-slate-200/70`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>

                    {/* 2. Content Section (Separated Title + Divider + Summary) */}
                    <div className="flex-1 flex flex-col justify-center items-center text-center py-4 border-b border-slate-200/80">
                      <h3
                        className={`font-display text-base sm:text-lg font-extrabold text-slate-900 ${theme.titleHover} transition-colors duration-300 leading-snug line-clamp-2`}
                      >
                        <Link to={item.link}>
                          {item.title}
                        </Link>
                      </h3>

                      <div
                        className={`w-10 h-0.5 ${theme.divider} group-hover:w-16 my-3 transition-all duration-300 rounded-full`}
                      />

                      <p className="font-body text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-4">
                        {item.summary}
                      </p>
                    </div>

                    {/* 3. Footer Action Section */}
                    <div className="pt-4 flex items-center justify-center shrink-0">
                      <Link
                        to={item.link}
                        className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider ${theme.btnBg} ${theme.btnHover} transition-all duration-300 shadow-xs`}
                      >
                        <span>View More</span>
                        <ChevronRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
