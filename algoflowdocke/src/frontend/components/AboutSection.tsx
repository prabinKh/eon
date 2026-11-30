import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, ArrowRight, Wrench } from "lucide-react";
import { useHomeContent } from "@/hooks/useHomeContent";

interface AboutSectionProps {
  className?: string;
  showExtraImages?: boolean;
}

const HEADER_OFFSET = 110; // Sticky desktop header height

export const AboutSection = ({ className = "", showExtraImages = true }: AboutSectionProps) => {
  const { content } = useHomeContent();

  const sectionRef = useRef<HTMLElement>(null);
  const leftViewportRef = useRef<HTMLDivElement>(null);
  const leftTrackRef = useRef<HTMLDivElement>(null);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [maxScroll, setMaxScroll] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);

  const badge = "BRAND FOUNDATION";
  const title = "EON technology pvt. ltd.";
  const description =
    "EON Technology is a dedicated B2B technology distribution partner connecting world-class global technology brands with Nepal’s dealers, system integrators, and business customers. We make hardware access, technical specifications, and channel support easier through one trusted partner across IT • Security • Networking • Audio.";
  const image =
    content?.about_image ||
    "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80";
  const secondaryImage =
    content?.about_secondary_image ||
    "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80";
  const features = [
    {
      title: "100% Genuine Guaranteed",
      desc: "Official manufacturer warranties and direct distribution",
    },
    {
      title: "Authorized Service Center",
      desc: "Certified technicians, original spare parts, and fast turnaround",
    },
  ];
  const ctaText = "Become an EON Channel Partner";
  const ctaLink = content?.about_cta_link || "/solutions";
  const secondaryCtaText = "Contact EON Technology";
  const secondaryCtaLink = "/contact";

  // Measure left content height vs sticky viewport height
  useEffect(() => {
    const updateMeasurements = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);

      if (!desktop || !leftViewportRef.current || !leftTrackRef.current) {
        setMaxScroll(0);
        setScrollOffset(0);
        return;
      }

      const vpHeight = leftViewportRef.current.clientHeight;
      const trackHeight = leftTrackRef.current.scrollHeight;
      setMaxScroll(Math.max(0, trackHeight - vpHeight));
    };

    updateMeasurements();
    const ro = new ResizeObserver(updateMeasurements);
    if (leftViewportRef.current) ro.observe(leftViewportRef.current);
    if (leftTrackRef.current) ro.observe(leftTrackRef.current);
    window.addEventListener("resize", updateMeasurements);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateMeasurements);
    };
  }, []);

  // Pin section (and right-side images) while scrolling left-side content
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
      })
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isDesktop, maxScroll]);

  return (
    <section
      ref={sectionRef}
      className={`w-full bg-white my-6 sm:my-8 ${className}`}
      style={
        isDesktop && maxScroll > 0
          ? { height: `calc(100vh - ${HEADER_OFFSET}px + ${maxScroll + 60}px)` }
          : undefined
      }
    >
      <div
        className={`w-full px-4 sm:px-8 lg:px-14 py-6 sm:py-8 flex flex-col ${
          isDesktop
            ? "sticky top-[110px] h-[calc(100vh-110px)]"
            : "min-h-screen justify-center"
        }`}
      >
        <div className="w-full max-w-[1600px] mx-auto flex flex-col flex-1 min-h-0">
          {/* Top Centered Pre-Title */}
          <div className="text-center mb-6 sm:mb-8 shrink-0">
            <span className="section-pre-title text-[#4338CA] font-black tracking-[0.22em]">
              {badge}
            </span>
          </div>

          {/* Main 2-Column Row: Left Scrolling Content | Right Sticky Images */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 flex-1 min-h-0 items-start">
            {/* Left Column: All Content Scrolls on Mouse Scroll */}
            <div
              ref={leftViewportRef}
              className="lg:col-span-6 lg:h-full lg:overflow-hidden relative"
            >
              <div
                ref={leftTrackRef}
                className="space-y-8 pt-2 pb-10 will-change-transform"
                style={
                  isDesktop
                    ? { transform: `translate3d(0, -${scrollOffset}px, 0)` }
                    : undefined
                }
              >
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-[#C87A24] leading-[1.12]">
                  {title}
                </h2>

                <p className="font-body text-sm sm:text-[15px] text-slate-600 leading-[2.1] tracking-[0.01em] whitespace-pre-line pt-[40px] max-w-2xl">
                  {description}
                </p>

                {/* Feature Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 pt-[40px] ">
                  {features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3.5 p-4 rounded-xl bg-white border border-orange-100 hover:border-[#C87A24] shadow-xs hover:shadow-md transition-all"
                    >
                      <div className="w-10 h-10 rounded-lg bg-orange-50 text-[#C87A24] border border-orange-100 flex items-center justify-center shrink-0 mt-0.5">
                        {idx === 0 ? <ShieldCheck size={18} /> : <Wrench size={18} />}
                      </div>
                      <div>
                        <span className="text-xs sm:text-[13px] font-bold text-slate-900 block">
                          {feat.title}
                        </span>
                        <span className="text-[11px] text-slate-500 leading-snug block mt-1">
                          {feat.desc}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-4 pt-14">
                  <Link
                    to={ctaLink}
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-[#C87A24] hover:bg-[#b56b1b] text-white font-bold text-[10px] sm:text-xs uppercase tracking-wider text-center transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                  >
                    <span>{ctaText}</span>
                    <ArrowRight size={14} className="shrink-0" />
                  </Link>

                  <Link
                    to={secondaryCtaLink}
                    className="inline-flex items-center justify-center px-3 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-[#C87A24] hover:bg-[#b56b1b] text-slate-900 font-bold text-[10px] sm:text-xs uppercase tracking-wider text-center transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                  >
                    <span>{secondaryCtaText}</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column: Stuck / Pinned Two Admin-Configurable Overlapping Images & 18+ Badge */}
            <div className="lg:col-span-6 relative lg:self-center">
              <div className="relative mx-auto max-w-xl lg:max-w-none pl-4 sm:pl-6">
                {/* Image 1: Primary Background Image */}
                <div className="relative rounded-2xl overflow-hidden shadow-xl border border-border/60 aspect-[16/10] z-10">
                  <img src={image} alt={title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                </div>

                {/* Image 2: Overlapping Foreground Image + Floating 18+ Badge */}
                {showExtraImages && (
                  <>
                    <div className="relative -mt-16 sm:-mt-20 ml-auto w-[78%] rounded-2xl overflow-hidden shadow-2xl border-4 border-white z-20 aspect-[16/10]">
                      <img
                        src={secondaryImage}
                        alt="Authorized Engineering Services"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                    </div>

                    {/* Floating Achievement Badge */}
                    <div className="absolute top-5 left-0 z-30 bg-white border border-slate-100 px-4 py-3.5 rounded-xl shadow-xl flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-lg bg-[#6366F1] text-white flex items-center justify-center font-black text-base shrink-0">
                        18+
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">Years in Nepal</div>
                        <div className="text-[11px] text-slate-500">Premier IT & Security</div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
