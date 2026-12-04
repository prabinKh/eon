import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Landmark } from "lucide-react";
import gsap from "gsap";
import { DEFAULT_LEGACY_SECTION } from "@/api/homeContentService";
import { MediaAsset } from "@/components/MediaAsset";
import { useHomeContent } from "@/hooks/useHomeContent";

const renderWordSafeChars = (text: string, charClassName: string) => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.map((word, wIdx) => (
    <span key={wIdx}>
      <span className="inline-block whitespace-nowrap">
        {Array.from(word).map((ch, cIdx) => (
          <span
            key={cIdx}
            className={`${charClassName} inline-block will-change-transform`}
          >
            {ch}
          </span>
        ))}
      </span>
      {wIdx < words.length - 1 ? " " : ""}
    </span>
  ));
};

export const LegacySection = () => {
  const { content } = useHomeContent();
  const raw = content?.legacy_section;

  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion =
    typeof window === "undefined" ||
    typeof IntersectionObserver === "undefined" ||
    !window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

  const [visible, setVisible] = useState(() => prefersReducedMotion);

  const badge = raw?.badge ?? DEFAULT_LEGACY_SECTION.badge;
  const title = raw?.title ?? DEFAULT_LEGACY_SECTION.title;
  const subtitle = raw?.subtitle ?? DEFAULT_LEGACY_SECTION.subtitle;
  const description = raw?.description ?? DEFAULT_LEGACY_SECTION.description;
  const ctaText = raw?.cta_text ?? DEFAULT_LEGACY_SECTION.cta_text;
  const ctaLink = raw?.cta_link || DEFAULT_LEGACY_SECTION.cta_link;
  const backgroundMedia = raw?.background_image || DEFAULT_LEGACY_SECTION.background_image;
  const isDisabled = Boolean(raw && raw.enabled === false);

  useEffect(() => {
    if (isDisabled || visible || !sectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [isDisabled, visible]);

  useLayoutEffect(() => {
    if (isDisabled || !visible || prefersReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const titleChars = gsap.utils.toArray<HTMLElement>(".legacy-title-char", sectionRef.current);
      const subChars = gsap.utils.toArray<HTMLElement>(".legacy-sub-char", sectionRef.current);
      const descChars = gsap.utils.toArray<HTMLElement>(".legacy-desc-char", sectionRef.current);

      const tl = gsap.timeline();

      if (bgRef.current) {
        tl.fromTo(
          bgRef.current,
          { scale: 1.07 },
          { scale: 1, duration: 1.4, ease: "power2.out", clearProps: "transform" },
          0
        );
      }

      if (badgeRef.current) {
        tl.fromTo(
          badgeRef.current,
          { opacity: 0, x: -46, scale: 0.94, immediateRender: true },
          {
            opacity: 1,
            x: 0,
            scale: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform",
          },
          0.05
        );
      }

      if (titleChars.length) {
        tl.fromTo(
          titleChars,
          {
            opacity: 0,
            x: (i: number) => (i % 2 === 0 ? -24 : 24),
            y: 10,
            scale: 0.72,
            filter: "blur(4px)",
            immediateRender: true,
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            filter: "blur(0px)",
            duration: 0.52,
            stagger: 0.026,
            ease: "back.out(1.4)",
            clearProps: "transform,filter",
          },
          0.16
        );
      }

      if (subChars.length) {
        tl.fromTo(
          subChars,
          {
            opacity: 0,
            x: 20,
            scale: 0.84,
            filter: "blur(2px)",
            immediateRender: true,
          },
          {
            opacity: 1,
            x: 0,
            scale: 1,
            filter: "blur(0px)",
            duration: 0.4,
            stagger: 0.022,
            ease: "power2.out",
            clearProps: "transform,filter",
          },
          0.52
        );
      }

      if (descChars.length) {
        tl.fromTo(
          descChars,
          {
            opacity: 0,
            x: (i: number) => (i % 2 === 0 ? -10 : 10),
            y: 6,
            scale: 0.65,
            immediateRender: true,
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.3,
            stagger: 0.0055,
            ease: "power2.out",
            clearProps: "transform",
          },
          0.74
        );
      }

      if (ctaRef.current) {
        tl.fromTo(
          ctaRef.current,
          { opacity: 0, x: -24, y: 14, scale: 0.92, immediateRender: true },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.52,
            ease: "back.out(1.5)",
            clearProps: "transform",
          },
          1.22
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [isDisabled, visible, prefersReducedMotion, badge, title, subtitle, description, ctaText]);

  if (isDisabled) {
    return null;
  }

  const isExternal = /^https?:\/\//i.test(ctaLink);

  return (
    <section
      ref={sectionRef}
      className="relative w-full overflow-hidden min-h-[460px] sm:min-h-[540px] lg:min-h-[600px] flex items-center bg-slate-950"
    >
      {/* Full-bleed background photo or video */}
      <div ref={bgRef} className="absolute inset-0 z-0 will-change-transform">
        <MediaAsset
          src={backgroundMedia}
          fallbackSrc={DEFAULT_LEGACY_SECTION.background_image}
          alt={title || "Golchha Organization Legacy"}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/25 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30 pointer-events-none" />
      </div>

      {/* Left-aligned content with left/right & letter-by-letter animation */}
      <div
        className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-14 py-14 sm:py-20"
        style={visible ? undefined : { opacity: 0 }}
      >
        <div className="max-w-3xl space-y-5">
          {badge && (
            <div
              ref={badgeRef}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#B69B5C]/70 bg-[#3B3522]/75 backdrop-blur-sm text-[#E5B85C] text-xs sm:text-sm font-semibold shadow-sm will-change-transform"
            >
              <Landmark size={15} className="shrink-0" />
              <span>{badge}</span>
            </div>
          )}

          {title && (
            <h2
              aria-label={title}
              className="font-serif text-3xl sm:text-5xl lg:text-[54px] font-bold text-white leading-[1.1] tracking-tight drop-shadow-sm"
            >
              {renderWordSafeChars(title, "legacy-title-char")}
            </h2>
          )}

          {subtitle && (
            <p
              aria-label={subtitle}
              className="text-base sm:text-lg font-bold text-white/95 tracking-wide"
            >
              {renderWordSafeChars(subtitle, "legacy-sub-char")}
            </p>
          )}

          {description && (
            <p
              aria-label={description}
              className="text-sm sm:text-[15.5px] text-white/90 leading-[1.75] max-w-2xl"
            >
              {renderWordSafeChars(description, "legacy-desc-char")}
            </p>
          )}

          {ctaText && (
            <div ref={ctaRef} className="pt-2 will-change-transform">
              {isExternal ? (
                <a
                  href={ctaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-7 py-3 rounded-full bg-[#D96D27] hover:bg-[#c05d1e] text-white text-sm font-semibold shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                >
                  {ctaText}
                </a>
              ) : (
                <Link
                  to={ctaLink}
                  className="inline-flex items-center justify-center px-7 py-3 rounded-full bg-[#D96D27] hover:bg-[#c05d1e] text-white text-sm font-semibold shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                >
                  {ctaText}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
