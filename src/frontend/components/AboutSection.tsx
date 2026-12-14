import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, ArrowRight, Wrench } from "lucide-react";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useStore } from "@/frontend/context/StoreContext";
import { MediaAsset } from "@/components/MediaAsset";

interface AboutSectionProps {
  className?: string;
  showExtraImages?: boolean;
}

const HEADER_OFFSET = 110; // Sticky desktop header height

export const AboutSection = ({ className = "", showExtraImages = true }: AboutSectionProps) => {
  const { content } = useHomeContent();
  const { company } = useStore();

  const sectionRef = useRef<HTMLElement>(null);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [revealed, setRevealed] = useState(false);

  const badge = content?.about_badge || "BRAND FOUNDATION";
  const title = content?.about_title || "EON technology pvt. ltd.";
  const description =
    content?.about_description ||
    "EON Technology is a dedicated B2B technology distribution partner connecting world-class global technology brands with Nepal’s dealers, system integrators, and business customers. We make hardware access, technical specifications, and channel support easier through one trusted partner across IT • Security • Networking • Audio.";
  const image =
    content?.about_image ||
    "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80";
  const secondaryImage =
    content?.about_secondary_image ||
    "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80";
  const features =
    Array.isArray(content?.about_features) && content.about_features.length > 0
      ? content.about_features
      : [
          {
            title: "100% Genuine Guaranteed",
            desc: "Official manufacturer warranties and direct distribution",
          },
          {
            title: "Authorized Service Center",
            desc: "Certified technicians, original spare parts, and fast turnaround",
          },
        ];
  const ctaText = content?.about_cta_text || "Become an EON Channel Partner";
  const ctaLink = content?.about_cta_link || "/solutions";
  const secondaryCtaText = content?.about_secondary_cta_text || "Contact EON Technology";
  const secondaryCtaLink = content?.about_secondary_cta_link || "/contact";

  // Track responsive breakpoint
  useEffect(() => {
    const updateBreakpoint = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    updateBreakpoint();
    window.addEventListener("resize", updateBreakpoint);
    return () => window.removeEventListener("resize", updateBreakpoint);
  }, []);

  // Automatically trigger staggered letter, text & picture animations when section enters view
  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const titleChars = Array.from(title);
  const descWords = description.split(" ");

  return (
    <section
      ref={sectionRef}
      className={`w-full bg-white my-6 sm:my-8 ${className}`}
    >
      <div
        className={`relative w-full px-4 sm:px-8 lg:px-14 py-6 sm:py-8 flex flex-col overflow-hidden ${
          isDesktop
            ? "sticky top-[110px] h-[calc(100vh-110px)]"
            : "min-h-screen justify-center"
        }`}
      >
        {/* Subtle fixed transparent EON watermark inside pinned frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center"
        >
          <img loading="lazy" decoding="async"
            src={company?.logo || "/eontechnology-logo.png"}
            alt=""
            className="w-[260px] sm:w-[400px] lg:w-[500px] max-w-[80vw] h-auto object-contain opacity-[0.07] select-none"
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src !== `${window.location.origin}/eontechnology-logo.png`) {
                target.src = "/eontechnology-logo.png";
              }
            }}
          />
        </div>

        <div className="relative z-10 w-full max-w-[1600px] mx-auto flex flex-col flex-1 min-h-0">
          {/* Top Centered Pre-Title */}
          <div
            className="text-center mb-4 sm:mb-6 shrink-0 will-change-transform"
            style={{
              opacity: revealed ? 1 : 0,
              transform: revealed ? "translate3d(0, 0, 0)" : "translate3d(0, 14px, 0)",
              letterSpacing: revealed ? "0.22em" : "0.12em",
              transition: "all 600ms cubic-bezier(0.22, 1, 0.36, 1) 40ms",
            }}
          >
            <span className="section-pre-title text-[#E44511] font-black tracking-[0.22em]">
              {badge}
            </span>
          </div>

          {/* Main 2-Column Row: Auto-Animated Content | Synchronized Media */}
          {/* On desktop both columns share one height: text starts at the image's top edge and the buttons end at its bottom edge */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 flex-1 min-h-0 items-center lg:items-stretch">
            {/* Left Column: Staggered Letter, Word, Card & Button Animations */}
            <div className="lg:col-span-6 relative flex">
              <div className="w-full flex flex-col gap-5 sm:gap-6 lg:h-full lg:justify-between">
                {/* Stage 1: Automatic Letter-by-letter Kinetic Heading */}
                <h2
                  aria-label={title}
                  className="font-display text-3xl sm:text-4xl lg:text-[42px] xl:text-[46px] font-extrabold tracking-tight text-[#C87A24] leading-[1.12] flex flex-wrap"
                >
                  {titleChars.map((ch, i) => (
                    <span
                      key={i}
                      className="inline-block will-change-transform"
                      style={{
                        opacity: revealed ? 1 : 0,
                        transform: revealed
                          ? "translate3d(0, 0, 0) scale(1)"
                          : "translate3d(0, 16px, 0) scale(0.9)",
                        filter: revealed ? "blur(0px)" : "blur(3px)",
                        transition: `all 460ms cubic-bezier(0.22, 1, 0.36, 1) ${120 + i * 24}ms`,
                      }}
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  ))}
                </h2>

                {/* Stage 2: Automatic Word-by-word Narrative Reveal */}
                <p className="font-body text-sm sm:text-[15px] text-slate-700 leading-[1.85] tracking-[0.01em] max-w-2xl">
                  {descWords.map((word, i) => (
                    <span
                      key={i}
                      className="inline-block mr-[0.28em] will-change-transform"
                      style={{
                        opacity: revealed ? 1 : 0,
                        transform: revealed ? "translate3d(0, 0, 0)" : "translate3d(0, 10px, 0)",
                        transition: `all 400ms cubic-bezier(0.22, 1, 0.36, 1) ${420 + i * 18}ms`,
                      }}
                    >
                      {word}
                    </span>
                  ))}
                </p>

                {/* Stage 3: Feature Cards Appearing One by One */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-1">
                  {features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3.5 p-4 rounded-xl bg-white border border-orange-100 hover:border-[#C87A24] shadow-xs hover:shadow-md will-change-transform"
                      style={{
                        opacity: revealed ? 1 : 0,
                        transform: revealed
                          ? "translate3d(0, 0, 0) scale(1)"
                          : "translate3d(0, 24px, 0) scale(0.95)",
                        transition: `all 520ms cubic-bezier(0.22, 1, 0.36, 1) ${1150 + idx * 140}ms`,
                      }}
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

                {/* Stage 4: Action Buttons Appearing One by One */}
                <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-4">
                  {[
                    {
                      to: ctaLink,
                      label: ctaText,
                      textColor: "text-white",
                      withArrow: true,
                    },
                    {
                      to: secondaryCtaLink,
                      label: secondaryCtaText,
                      textColor: "text-slate-900",
                      withArrow: false,
                    },
                  ].map((btn, bIdx) => (
                    <Link
                      key={bIdx}
                      to={btn.to}
                      className="group relative overflow-hidden inline-flex items-center justify-center gap-1.5 sm:gap-2 px-5 sm:px-7 py-3 sm:py-3.5 rounded-full bg-[#C87A24] text-white font-bold text-[10px] sm:text-xs uppercase tracking-wider text-center shadow-md hover:shadow-lg transition-shadow duration-300 will-change-transform"
                      style={{
                        opacity: revealed ? 1 : 0,
                        transform: revealed
                          ? "translate3d(0, 0, 0) scale(1)"
                          : "translate3d(0, 20px, 0) scale(0.96)",
                        transition: `all 500ms cubic-bezier(0.22, 1, 0.36, 1) ${1420 + bIdx * 130}ms`,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-[#6B7280] translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out rounded-full"
                      />
                      <span className="relative z-10">{btn.label}</span>
                      {btn.withArrow && <ArrowRight size={14} className="relative z-10 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5" />}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Auto-Animated Overlapping Media & Legacy Badge */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-xl lg:max-w-none pl-4 sm:pl-6 lg:h-full lg:flex lg:flex-col">
                {/* Media 1: Primary Background Image or Video */}
                <div
                  className="relative rounded-2xl overflow-hidden shadow-xl border border-border/60 aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-[300px] z-10 will-change-transform"
                  style={{
                    opacity: revealed ? 1 : 0,
                    transform: revealed
                      ? "translate3d(0, 0, 0) scale(1)"
                      : "translate3d(0, 28px, 0) scale(1.05)",
                    transition: "all 700ms cubic-bezier(0.22, 1, 0.36, 1) 240ms",
                  }}
                >
                  <MediaAsset src={image} alt={title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Media 2: Overlapping Foreground Image or Video + Floating Legacy Badge */}
                {showExtraImages && (
                  <>
                    <div
                      className="relative -mt-16 sm:-mt-20 ml-auto w-[78%] rounded-2xl overflow-hidden shadow-2xl border-4 border-white z-20 aspect-[16/10] will-change-transform"
                      style={{
                        opacity: revealed ? 1 : 0,
                        transform: revealed
                          ? "translate3d(0, 0, 0) scale(1)"
                          : "translate3d(0, 40px, 0) scale(0.93)",
                        transition: "all 720ms cubic-bezier(0.22, 1, 0.36, 1) 680ms",
                      }}
                    >
                      <MediaAsset
                        src={secondaryImage}
                        alt="Authorized Engineering Services"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />
                    </div>

                    {/* Floating Achievement Badge */}
                    <div
                      className="absolute top-5 left-0 z-30 bg-white border border-slate-100 px-4 py-3.5 rounded-xl shadow-xl flex items-center gap-3.5 will-change-transform"
                      style={{
                        opacity: revealed ? 1 : 0,
                        transform: revealed
                          ? "translate3d(0, 0, 0) scale(1)"
                          : "translate3d(-18px, 0, 0) scale(0.86)",
                        transition: "all 560ms cubic-bezier(0.22, 1, 0.36, 1) 1080ms",
                      }}
                    >
                      <div className="w-11 h-11 rounded-lg bg-[#E44511] text-white flex items-center justify-center font-black text-base shrink-0">
                        90+
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">Years of Legacy</div>
                        <div className="text-[11px] text-slate-500">Golchha Organization</div>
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
