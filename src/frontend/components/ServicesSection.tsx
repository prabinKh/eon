import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  Truck,
  Wrench,
  ShieldCheck,
  Network,
  CheckCircle2,
  Store,
  Cpu,
  Settings,
  Clock,
} from "lucide-react";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useSplitTextReveal } from "@/hooks/useGSAP";
import { toSolutionSlug } from "@/lib/solutionPageDefaults";

const ICON_MAP: Record<string, React.ElementType> = {
  Truck,
  Wrench,
  ShieldCheck,
  Network,
  CheckCircle2,
  Store,
  Cpu,
  Settings,
  Clock,
};

const HEADER_OFFSET = 110;
const TRACK_TOP_PAD = 8;
const TRACK_BOTTOM_PAD = 24;
const GRID_GAP = 24;

export const ServicesSection = () => {
  const { content } = useHomeContent();

  const sectionRef = useRef<HTMLElement>(null);
  const leftCardRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const rightViewportRef = useRef<HTMLDivElement>(null);
  const rightTrackRef = useRef<HTMLDivElement>(null);

  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= 1024
  );
  const [cardRowHeight, setCardRowHeight] = useState<number | null>(null);
  const [maxScroll, setMaxScroll] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [cardsVisible, setCardsVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    if (typeof IntersectionObserver === "undefined") return true;
    return !window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  });

  const badge = content?.services_badge ?? "AUTHORIZED TECHNICAL SERVICES";
  const title =
    content?.services_title ?? "Component Maintenance & Technical Support";
  const description =
    content?.services_description ??
    "Certified component-level diagnosis, hardware warranty RMA processing, enterprise surveillance SLAs, and rapid turnaround.";
  const ctaText = content?.services_cta_text || "Book A Service Request";
  const ctaLink = content?.services_cta_link || "/service-center";

  const leftVisible = useSplitTextReveal({
    containerRef: leftCardRef,
    titleRef,
    descRef,
    badgeRef,
    ctaRef,
    threshold: 0.22,
    deps: [badge, title, description],
  });

  const items = Array.isArray(content?.services_items)
    ? content.services_items
    : [
        {
          title: "Component-Level Micro Repair",
          desc: "Precision BGA chip rework, motherboard capacitor diagnostics, and power rail restoration.",
          turnaround: "24-48h Priority",
          icon: "Wrench",
          cta_text: "View Service Center",
          link: "/service-center",
        },
        {
          title: "Enterprise Surveillance SLA",
          desc: "On-site NVR/XVR maintenance, camera calibration, optical cleaning, and firmware compliance.",
          turnaround: "Same-Day Dispatch",
          icon: "ShieldCheck",
          cta_text: "View Service Center",
          link: "/service-center",
        },
        {
          title: "Structured Cabling & Fiber Splicing",
          desc: "OTDR testing, core-alignment fusion splicing, and structured rack cabling certification.",
          turnaround: "Scheduled Deployment",
          icon: "Network",
          cta_text: "View Service Center",
          link: "/service-center",
        },
        {
          title: "Official Warranty & RMA Processing",
          desc: "Direct manufacturer RMA claim fulfillment, instant DOA replacements, and status tracking.",
          turnaround: "Rapid Exchange",
          icon: "CheckCircle2",
          cta_text: "View Service Center",
          link: "/service-center",
        },
      ];

  // Measure right-side card grid height vs full-screen sticky viewport height
  useEffect(() => {
    const updateMeasurements = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);

      if (!desktop || !rightViewportRef.current) {
        setCardRowHeight(null);
        setMaxScroll(0);
        setScrollOffset(0);
        return;
      }

      const vpHeight = rightViewportRef.current.clientHeight;
      if (vpHeight > 0) {
        const trackPadding = TRACK_TOP_PAD + TRACK_BOTTOM_PAD;
        const singleRowHeight = Math.max(
          260,
          Math.floor((vpHeight - trackPadding - GRID_GAP) / 2)
        );
        setCardRowHeight(singleRowHeight);

        const totalRows = Math.max(1, Math.ceil(items.length / 2));
        const fullTrackHeight =
          trackPadding +
          totalRows * singleRowHeight +
          Math.max(0, totalRows - 1) * GRID_GAP;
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
  }, [items.length]);

  // Pin left card while scrolling through all right-side service cards before moving to the next section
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

  // Trigger corner fly-in entrance once when the service cards viewport enters view
  useEffect(() => {
    if (cardsVisible) return;
    const target = rightViewportRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setCardsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCardsVisible(true);
          observer.unobserve(target);
        }
      },
      { threshold: isDesktop ? 0.22 : 0.12 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [cardsVisible, isDesktop]);

  return (
    <section
      ref={sectionRef}
      className="w-full min-h-screen bg-white overflow-x-clip"
      style={
        isDesktop && maxScroll > 0
          ? { height: `calc(100vh - ${HEADER_OFFSET}px + ${maxScroll + 60}px)` }
          : undefined
      }
    >
      <div
        className={`w-full px-4 sm:px-8 lg:px-14 xl:px-16 ${
          isDesktop
            ? "sticky top-[110px] h-[calc(100vh-110px)] py-6 lg:py-8"
            : "min-h-screen py-12 sm:py-16 flex flex-col justify-center"
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 lg:h-full items-stretch w-full">
          {/* Left Sticky Feature Column */}
          <div
            ref={leftCardRef}
            className={`lg:col-span-4 relative rounded-2xl overflow-hidden px-6 py-8 sm:px-8 sm:py-10 xl:px-10 xl:py-12 flex flex-col items-center justify-between text-center bg-[#EAE6DF] text-[#111827] shadow-[0_12px_32px_rgba(15,23,42,0.08)] min-h-[340px] sm:min-h-[380px] lg:h-full ${
              !leftVisible ? "split-reveal-pending" : ""
            }`}
          >
            {/* Top Badge & Title */}
            <div className="relative z-10 flex flex-col items-center w-full">
              {badge && (
                <div
                  ref={badgeRef}
                  className="split-reveal-item inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-[#F7EFE4] border border-[#E7CFA8] shadow-2xs max-w-full"
                >
                  <span className="w-2 h-2 rounded-full bg-[#C87A24] shrink-0" />
                  <span className="text-[9.5px] sm:text-[10px] font-extrabold uppercase tracking-[0.16em] sm:tracking-[0.18em] text-[#B86E1D]">
                    {badge}
                  </span>
                </div>
              )}

              <h3
                ref={titleRef}
                className="split-reveal-item mt-5 sm:mt-7 xl:mt-8 text-2xl sm:text-3xl xl:text-[34px] font-extrabold text-[#111827] leading-[1.18] tracking-tight"
              >
                {title}
              </h3>
            </div>

            {/* Middle Description */}
            <p
              ref={descRef}
              style={{ perspective: "500px" }}
              className="split-reveal-item relative z-10 text-[#646B73] text-[13.5px] sm:text-[14.5px] xl:text-[15px] leading-relaxed font-normal max-w-[290px] mx-auto my-auto py-5 sm:py-6 xl:py-8"
            >
              {description}
            </p>

            {/* Bottom CTA Button */}
            <div ref={ctaRef} className="split-reveal-item relative z-10 pt-2 shrink-0">
              <Link
                to={ctaLink}
                className="inline-flex items-center gap-2.5 px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-[#C87A24] hover:bg-[#B46B1B] text-white font-bold text-[11px] uppercase tracking-[0.06em] transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5"
              >
                <span>{ctaText}</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Right Cards Grid (Scrolls through all cards while left side stays stopped) */}
          <div
            ref={rightViewportRef}
            className={`lg:col-span-8 relative lg:h-full ${
              maxScroll > 0 ? "lg:overflow-hidden" : ""
            }`}
          >
            <div
              ref={rightTrackRef}
              className={`grid grid-cols-1 sm:grid-cols-2 w-full will-change-transform ${
                cardsVisible ? "services-cards-visible" : ""
              }`}
              style={{
                paddingTop: `${TRACK_TOP_PAD}px`,
                paddingBottom: `${TRACK_BOTTOM_PAD}px`,
                gap: `${GRID_GAP}px`,
                ...(isDesktop && cardRowHeight
                  ? { gridAutoRows: `${cardRowHeight}px` }
                  : {}),
                ...(isDesktop && maxScroll > 0
                  ? { transform: `translate3d(0, -${scrollOffset}px, 0)` }
                  : {}),
              }}
            >
              {items.map((svc, idx) => {
                const IconComponent =
                  svc.icon && ICON_MAP[svc.icon] ? ICON_MAP[svc.icon] : Wrench;
                const cardSlug = toSolutionSlug(svc.slug || svc.id || svc.title);
                const cardCtaText = svc.cta_text || "View Service Details";
                const cardLink =
                  svc.link && svc.link.trim() && svc.link.trim() !== "/service-center"
                    ? svc.link
                    : `/service-center/${cardSlug}`;
                const cornerX = idx % 2 === 0 ? "-150px" : "150px";
                const cornerY = idx < 2 ? "-120px" : "120px";
                const cornerDelay = `${(0.05 + idx * 0.13).toFixed(2)}s`;

                return (
                  <div
                    key={idx}
                    className="service-corner-card h-full"
                    style={
                      {
                        "--corner-x": cornerX,
                        "--corner-y": cornerY,
                        "--corner-delay": cornerDelay,
                      } as React.CSSProperties
                    }
                  >
                    <div className="group relative bg-[#E3EFEA] hover:bg-[#D9EAE3] rounded-2xl px-6 py-7 sm:px-8 sm:py-8 min-h-[250px] sm:min-h-[270px] lg:min-h-0 h-full shadow-[0_4px_14px_rgba(15,23,42,0.04)] hover:shadow-md transition-all duration-300 hover:-translate-y-1 flex flex-col items-center justify-between text-center">
                      <div className="flex flex-col items-center w-full">
                        {/* Centered Top Icon */}
                        <div className="w-14 h-14 rounded-2xl bg-white border border-[#EAD4B2] text-[#EC7626] group-hover:bg-[#EC7626] group-hover:text-white group-hover:border-[#EC7626] flex items-center justify-center transition-all group-hover:scale-105 duration-300 shadow-xs shrink-0">
                          <IconComponent size={22} strokeWidth={1.9} />
                        </div>

                        {/* Title */}
                        <h4 className="mt-4 sm:mt-5 text-[16px] sm:text-[17px] xl:text-[18px] font-extrabold text-[#111827] leading-snug">
                          {svc.title}
                        </h4>

                        {/* Description */}
                        <p className="mt-3 sm:mt-4 text-[12.5px] sm:text-[13px] xl:text-[14px] text-[#6B7280] leading-relaxed font-normal max-w-[300px]">
                          {svc.desc}
                        </p>
                      </div>

                      {/* Bottom Action Link */}
                      <div className="pt-5 sm:pt-6 shrink-0">
                        <Link
                          to={cardLink}
                          className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#C87A24] hover:text-[#9E5B13] group-hover:translate-x-0.5 transition-all uppercase tracking-[0.06em]"
                        >
                          <span>{cardCtaText}</span>
                          <ChevronRight size={12} strokeWidth={2.5} />
                        </Link>
                      </div>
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
