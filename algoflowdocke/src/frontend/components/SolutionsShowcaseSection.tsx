import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ArrowRight, Brain, Cpu, Database, Network, ShieldCheck } from "lucide-react";
import { solutionService, type CompanySolution } from "@/api/solutionService";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useStore } from "@/frontend/context/StoreContext";

interface DisplaySolutionItem {
  id?: string;
  title: string;
  summary: string;
  image: string;
  link: string;
}

const FALLBACK_SOLUTIONS: DisplaySolutionItem[] = [
  {
    id: "enterprise-it",
    title: "Enterprise IT Solutions",
    summary: "We assist businesses of all sizes in achieving digital transformation.",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80",
    link: "/solutions/enterprise-it-datacenter-solutions"
  },
  {
    id: "surveillance",
    title: "Surveillance Security and Virtual Collaboration",
    summary: "We offer comprehensive security solutions that ensure enhanced protection for your property.",
    image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=600&q=80",
    link: "/solutions/surveillance-ai-security-collaboration"
  },
  {
    id: "telecom",
    title: "Telecom and Broadband",
    summary: "We provide the widest broadband coverage in Nepal, delivering the highest traffic and unmatched connectivity.",
    image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80",
    link: "/solutions/telecom-optical-broadband-networks"
  },
  {
    id: "computing",
    title: "Computer, Accessories and Peripherals",
    summary: "We deliver essential, cutting-edge computer solutions that seamlessly support modern lifestyles.",
    image: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=600&q=80",
    link: "/solutions/computer-gaming-hardware-peripherals"
  },
  {
    id: "appliances",
    title: "Domestic and Commercial Appliances",
    summary: "We offer a diverse range of household and commercial appliances, providing modern and efficient solutions for everyday living.",
    image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=600&q=80",
    link: "/solutions/commercial-interactive-smart-displays"
  },
  {
    id: "specializations",
    title: "Specializations and Software Solutions",
    summary: "We bring together a team of dedicated experts, committed to delivering exceptional ICT services and solutions.",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80",
    link: "/solutions/specializations-turnkey-solutions"
  }
];

const HEADER_OFFSET = 110; // Sticky desktop header height (top bar + nav bar)
const GRID_GAP = 24; // Matches Tailwind gap-6

export const SolutionsShowcaseSection = () => {
  const { content } = useHomeContent();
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
    solutionService.getAll()
      .then((data) => {
        if (mounted && Array.isArray(data) && data.length > 0) {
          setSolutions(data);
        }
      })
      .catch(() => {
        // Fallback gracefully to default items
      });

    return () => { mounted = false; };
  }, []);

  const displayList: DisplaySolutionItem[] = (() => {
    if (content?.products_items && Array.isArray(content.products_items) && content.products_items.length > 0) {
      return content.products_items.map((item, idx) => ({
        id: item.id || `admin-item-${idx}`,
        title: item.title,
        summary: item.desc,
        image: item.image || FALLBACK_SOLUTIONS[idx % FALLBACK_SOLUTIONS.length].image,
        link: item.link || "/solutions"
      }));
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

  // Measure viewport & track height so exactly 4 cards (2 top, 2 bottom) fit cleanly on desktop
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
        const singleRowCardHeight = Math.max(460, vpHeight);
        setCardRowHeight(singleRowCardHeight);
        const totalRows = Math.ceil(displayList.length / 3);
        const fullTrackHeight = totalRows * singleRowCardHeight + Math.max(0, totalRows - 1) * GRID_GAP;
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
      className="w-full bg-white"
      style={
        isDesktop && maxScroll > 0
          ? { height: `calc(100vh - ${HEADER_OFFSET}px + ${maxScroll}px)` }
          : undefined
      }
    >
      <div
        className={`w-full px-4 sm:px-6 lg:px-8 py-2 sm:py-3 ${isDesktop
            ? "sticky top-[110px] h-[calc(100vh-110px)]"
            : ""
          }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">

          {/* ── LEFT COLUMN: Narrower, Taller Featured Banner ──────────────────────────── */}
          <div className="lg:col-span-3 xl:col-span-3 rounded-3xl relative overflow-hidden bg-white text-slate-900 p-6 sm:p-7 flex flex-col justify-between shadow-lg border border-border min-h-[540px] lg:h-full group">

            {/* Cybernetic Tech Circles & Concentric Circuit Rings */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden -z-0">
              <svg
                className="absolute -right-20 top-1/2 -translate-y-1/2 w-[460px] h-[460px] opacity-20 group-hover:opacity-35 transition-opacity duration-700 pointer-events-none"
                viewBox="0 0 400 400"
                fill="none"
                stroke="currentColor"
              >
                <circle cx="200" cy="200" r="190" stroke="#CB792C" strokeWidth="1" strokeDasharray="6 6" className="opacity-30 animate-[spin_60s_linear_infinite]" />
                <circle cx="200" cy="200" r="150" stroke="#CB792C" strokeWidth="1.5" className="opacity-40" />
                <circle cx="200" cy="200" r="110" stroke="#CB792C" strokeWidth="2" strokeDasharray="14 10" className="opacity-50 animate-[spin_40s_linear_infinite_reverse]" />
                <circle cx="200" cy="200" r="70" stroke="#CB792C" strokeWidth="1.5" className="opacity-60" />
                <line x1="200" y1="10" x2="200" y2="390" stroke="#CB792C" strokeWidth="1" strokeDasharray="4 4" className="opacity-20" />
                <line x1="10" y1="200" x2="390" y2="200" stroke="#CB792C" strokeWidth="1" strokeDasharray="4 4" className="opacity-20" />
              </svg>

              {/* Orbiting Tech Icons */}
              <div className="absolute top-10 right-10 p-2.5 rounded-full bg-white/90 border border-border text-[#CB792C] backdrop-blur-sm shadow-sm">
                <Brain size={18} />
              </div>
              <div className="absolute top-28 right-4 p-2.5 rounded-full bg-white/90 border border-border text-[#CB792C] backdrop-blur-sm shadow-sm">
                <Database size={16} />
              </div>
              <div className="absolute bottom-24 right-10 p-2.5 rounded-full bg-white/90 border border-border text-[#CB792C] backdrop-blur-sm shadow-sm">
                <Network size={18} />
              </div>
              <div className="absolute bottom-36 left-6 p-2 rounded-full bg-white/90 border border-border text-[#CB792C] backdrop-blur-sm shadow-sm">
                <Cpu size={15} />
              </div>
            </div>

            {/* Main Left Content */}
            <div className="relative z-10 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#CB792C]/10 border border-[#CB792C]/30 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#CB792C] animate-pulse" />
                <span className="text-[#CB792C] font-extrabold text-xs uppercase tracking-[0.25em]">
                  {badge}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-slate-900 leading-[1.2] tracking-tight">
                {title}
              </h2>

              <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                {description}
              </p>
            </div>

            {/* Bottom Branding & Scroll Indicator */}
            <div className="relative z-10 pt-6 mt-6 border-t border-border space-y-4">
              {isDesktop && maxScroll > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <span>
                      {progressPct < 100
                        ? `Scroll to reveal all ${displayList.length} cards`
                        : `All ${displayList.length} cards shown`}
                    </span>
                    <span className="text-[#CB792C]">{progressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#CB792C] transition-all duration-150 rounded-full"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-border flex items-center justify-center shadow-sm">
                    <ShieldCheck size={22} className="text-[#CB792C]" />
                  </div>
                  <div>
                    <span className="block text-slate-900 font-bold text-sm tracking-wide">
                      {companyName}
                    </span>
                    <span className="block text-[11px] text-slate-500">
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

          {/* ── RIGHT COLUMN: 3 Tall Cards Per Row, Scroll Reveals Remaining ── */}
          <div
            ref={rightViewportRef}
            className="lg:col-span-9 xl:col-span-9 relative lg:h-full lg:overflow-hidden"
          >
            <div
              ref={rightTrackRef}
              className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full will-change-transform"
              style={{
                ...(isDesktop && cardRowHeight
                  ? { gridAutoRows: `${cardRowHeight}px` }
                  : {}),
                ...(isDesktop
                  ? { transform: `translate3d(0, -${scrollOffset}px, 0)` }
                  : {}),
              }}
            >
              {displayList.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="relative w-full min-h-[460px] bg-white rounded-2xl p-5 border border-border hover:border-[#CB792C] shadow-sm hover:shadow-[0_20px_40px_-12px_rgba(203,121,44,0.22)] hover:-translate-y-1.5 transition-all duration-300 ease-out flex flex-col justify-between group overflow-hidden"
                >
                  {/* Top Hover Accent Bar */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#CB792C] via-[#F4D9A0] to-[#CB792C] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                  {/* 1. Image Section (Compact, Clean Aspect) */}
                  <div className="w-full h-44 sm:h-48 rounded-xl overflow-hidden bg-slate-100 border border-border/60 relative shrink-0">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity duration-300 pointer-events-none" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#CB792C] font-mono text-[10px] font-black tracking-wider shadow-sm border border-border/50">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>

                  {/* 2. Content Section (Separated Title + Divider + Summary) */}
                  <div className="flex-1 flex flex-col justify-center items-center text-center py-5 border-b border-border/70">
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-[#CB792C] transition-colors duration-300 leading-snug line-clamp-2">
                      <Link to={item.link}>
                        {item.title}
                      </Link>
                    </h3>

                    <div className="w-10 h-0.5 bg-[#CB792C]/30 group-hover:w-16 group-hover:bg-[#CB792C] my-3 transition-all duration-300 rounded-full" />

                    <p className="font-body text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-4">
                      {item.summary}
                    </p>
                  </div>

                  {/* 3. Footer Action Section */}
                  <div className="pt-4 flex items-center justify-center shrink-0">
                    <Link
                      to={item.link}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-50 border border-border text-xs font-bold uppercase tracking-wider text-slate-800 group-hover:bg-[#CB792C] group-hover:text-white group-hover:border-[#CB792C] transition-all duration-300 shadow-xs"
                    >
                      <span>View More</span>
                      <ChevronRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};


