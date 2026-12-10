import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ArrowRight, Brain, Cpu, Database, Network, ShieldCheck } from "lucide-react";
import { solutionService, type CompanySolution } from "@/api/solutionService";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useStore } from "@/frontend/context/StoreContext";
import { toSolutionSlug } from "@/lib/solutionPageDefaults";
import { MediaAsset } from "@/components/MediaAsset";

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
    if (content && Array.isArray(content.products_items)) {
      if (content.products_items.length === 0) {
        return [];
      }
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

          {/* ── LEFT COLUMN: Warm Cream-to-Bronze Featured Banner (Black Text, Responsive Fit) ── */}
          <div className="lg:col-span-3 xl:col-span-3 relative overflow-hidden bg-gradient-to-br from-[#FFF7EE] via-[#F8D9B6] to-[#E99034] text-black p-5 sm:p-6 lg:p-5 xl:p-7 flex flex-col justify-between gap-3 sm:gap-4 shadow-xl border border-white/80 rounded-3xl min-h-[440px] lg:min-h-0 lg:h-full group">
            {/* Ambient Warm Glows & Concentric Circuit Rings */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden -z-0">
              <div className="absolute -top-20 -left-20 w-72 h-72 bg-white/35 rounded-full blur-[90px]" />
              <div className="absolute bottom-0 right-0 w-72 h-72 bg-[#C87A24]/25 rounded-full blur-[100px]" />

              <svg
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] xl:w-[380px] xl:h-[380px] opacity-25 group-hover:opacity-40 transition-opacity duration-700 pointer-events-none"
                viewBox="0 0 400 400"
                fill="none"
                stroke="currentColor"
              >
                <circle cx="200" cy="200" r="185" stroke="#7c3e1d" strokeWidth="1" className="opacity-35" />
                <circle cx="200" cy="200" r="125" stroke="#9A542E" strokeWidth="1.2" className="opacity-45" />
                <circle cx="200" cy="200" r="65" stroke="#ffffff" strokeWidth="1.2" className="opacity-45" />
              </svg>

              {/* Top-Right Orbiting Tech Icons */}
              <div className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-full bg-white/60 border border-black/15 text-black backdrop-blur-sm shadow-sm">
                <Brain size={15} />
              </div>
              <div className="absolute top-[60px] right-4 sm:top-[68px] sm:right-5 p-2 rounded-full bg-white/60 border border-black/15 text-black backdrop-blur-sm shadow-sm">
                <Database size={14} />
              </div>
            </div>

            {/* Top Header */}
            <div className="relative z-10 pr-12 pt-0.5 space-y-2.5 shrink-0">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/65 border border-[#9A542E]/35 shadow-xs max-w-full">
                <span className="w-1.5 h-1.5 rounded-full bg-[#9A542E] animate-pulse shrink-0" />
                <span className="text-black font-extrabold text-[9.5px] sm:text-[10px] uppercase tracking-[0.18em] truncate">
                  {badge}
                </span>
              </div>

              <h2 className="font-display text-xl sm:text-2xl lg:text-[22px] xl:text-[27px] font-black text-black leading-[1.15] tracking-[-0.02em] break-words">
                {title}
              </h2>
            </div>

            {/* Center Paragraph (Responsive & Scroll-Safe on Short Viewports) */}
            <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-center py-1 sm:py-2 overflow-y-auto no-scrollbar">
              <p className="font-body text-xs sm:text-[13px] xl:text-[14px] text-black/85 font-medium leading-[1.7] xl:leading-[1.9] tracking-[0.015em]">
                {description}
              </p>
            </div>

            {/* Bottom Icons Row + Divider + Branding */}
            <div className="relative z-10 space-y-2.5 sm:space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-full bg-white/60 border border-black/15 text-black backdrop-blur-sm shadow-sm">
                  <Cpu size={15} />
                </div>
                <div className="p-2 rounded-full bg-white/60 border border-black/15 text-black backdrop-blur-sm shadow-sm">
                  <Network size={15} />
                </div>
              </div>

              <div className="pt-3 sm:pt-4 border-t border-black/15 space-y-3">
                {isDesktop && maxScroll > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px] xl:text-[11px] font-bold uppercase tracking-wider text-black/80">
                      
                      <span className="text-black font-black shrink-0">{progressPct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/15 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#9A542E] to-black transition-all duration-150 rounded-full"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 xl:w-10 xl:h-10 rounded-xl bg-white/75 border border-black/15 flex items-center justify-center shadow-xs shrink-0">
                      <ShieldCheck size={20} className="text-black" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-black font-extrabold text-xs sm:text-sm tracking-wide truncate">
                        {companyName}
                      </span>
                      <span className="block text-[10.5px] sm:text-[11px] text-black/75 font-medium truncate">
                        Authorized National Distributor
                      </span>
                    </div>
                  </div>

                  <Link
                    to="/solutions"
                    aria-label="View all enterprise IT solutions"
                    className="p-2 sm:p-2.5 rounded-full bg-black hover:bg-black/85 text-white transition-all hover:scale-105 shadow-md shrink-0"
                  >
                    <ArrowRight size={15} />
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

                    {/* 1. Image or Video Section (Compact, Clean Aspect) */}
                    <div className="w-full h-36 sm:h-40 rounded-xl overflow-hidden bg-white border border-slate-200/80 relative shrink-0 mt-1 shadow-sm">
                      <MediaAsset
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
