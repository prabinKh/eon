
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  ShieldCheck,
  ArrowRight,
  Clock,
  Target,
  Settings,
  Globe2,
  Cpu,
  Wrench,
  Users,
  CheckCircle2,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useStore } from "@/frontend/context/StoreContext";
import { useSplitTextReveal } from "@/hooks/useGSAP";

const ICON_MAP: Record<string, React.ElementType> = {
  Clock,
  Target,
  Settings,
  Globe2,
  Cpu,
  Wrench,
  Users,
  ShieldCheck,
  CheckCircle2,
};

const renderAnimatedWords = (text: string, wordClassName: string) => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.map((word, wordIdx) => (
    <span key={wordIdx}>
      <span className={`${wordClassName} inline-block will-change-transform`}>
        {word}
      </span>
      {wordIdx < words.length - 1 ? " " : ""}
    </span>
  ));
};

export const WhyChooseUsSection = () => {
  const { company } = useStore();
  const { content } = useHomeContent();

  const companyName = company?.name || "Eon Technology Pvt. Ltd.";

  const title =
    content?.why_title ?? "Why Nepal’s Technology Channel Chooses";

  const subtitle =
    content?.why_subtitle !== undefined
      ? content.why_subtitle
      : "EON Technology Pvt. Ltd.";

  const description =
    content?.why_description ??
    "Engineered for uncompromising reliability, official distribution warranties, fast RMA processing, and certified engineer support.";

  const items = Array.isArray(content?.why_items)
    ? content.why_items
    : [
        {
          title: "Official Brand Warranties",
          desc: "100% genuine hardware with verified manufacturer backing and direct RMA pathways.",
          tag: "Authorized",
          icon: "ShieldCheck",
        },
        {
          title: "Scalable Infrastructure",
          desc: "Turnkey enterprise servers, SAN storage, optical networking, and 4K surveillance.",
          tag: "Enterprise",
          icon: "Cpu",
        },
        {
          title: "Certified Component RMA Center",
          desc: "Official in-house component maintenance facility ensuring minimum downtime.",
          tag: "Service Hub",
          icon: "Wrench",
        },
        {
          title: "Dedicated B2B Channel Support",
          desc: "Pre-sales engineering consultations, solution architecture, and prompt quotation.",
          tag: "Partner First",
          icon: "Users",
        },
      ];

  const assuranceText =
    content?.why_assurance_text ||
    `Every system distributed by ${companyName} carries manufacturer serial traceability and verified warranty.`;

  const ctaText = content?.why_cta_text || "Learn About Authorized Warranty";
  const ctaLink = content?.why_cta_link || "/service-center";

  const headerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion =
    typeof window === "undefined" ||
    typeof IntersectionObserver === "undefined" ||
    !window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

  const [cardsVisible, setCardsVisible] = useState(() => prefersReducedMotion);

  useEffect(() => {
    if (cardsVisible || !gridRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setCardsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.16 }
    );
    observer.observe(gridRef.current);
    return () => observer.disconnect();
  }, [cardsVisible]);

  const itemsSignature = items
    .map((i) => `${i.tag || ""}|${i.title || ""}|${i.desc || ""}`)
    .join("~");

  useLayoutEffect(() => {
    if (!cardsVisible || prefersReducedMotion || !gridRef.current) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".why-vertical-card", gridRef.current);
      cards.forEach((card, idx) => {
        const icon = card.querySelector(".why-card-icon");
        const headWords = card.querySelectorAll(".why-card-head-word");
        const bodyWords = card.querySelectorAll(".why-card-body-word");
        const bar = card.querySelector(".why-card-bar");
        const corners = card.querySelectorAll(".why-card-corner");

        const tl = gsap.timeline({ delay: idx * 0.18 });

        // 1. Open the vertical card frame & corner reticle first
        tl.fromTo(
          card,
          {
            opacity: 0,
            y: 36,
            scaleY: 0.24,
            clipPath: "inset(46% 0% 46% 0% round 16px)",
            transformOrigin: "center center",
          },
          {
            opacity: 1,
            y: 0,
            scaleY: 1,
            clipPath: "inset(0% 0% 0% 0% round 16px)",
            duration: 0.54,
            ease: "power3.out",
            clearProps: "transform,clipPath",
          }
        );

        if (corners.length) {
          tl.fromTo(
            corners,
            { opacity: 0, scale: 0.6, immediateRender: true },
            {
              opacity: 1,
              scale: 1,
              duration: 0.34,
              ease: "power2.out",
              clearProps: "transform",
            },
            0.06
          );
        }

        if (icon) {
          tl.fromTo(
            icon,
            { opacity: 0, y: -12, scale: 0.72, immediateRender: true },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.36,
              ease: "back.out(1.6)",
              clearProps: "transform",
            },
            0.22
          );
        }

        // 2. Only after the card finishes opening, animate the card text word by word
        tl.addLabel("cardOpened", 0.58);

        if (headWords.length) {
          tl.fromTo(
            headWords,
            { opacity: 0, y: 12, filter: "blur(2px)", immediateRender: true },
            {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              duration: 0.36,
              stagger: 0.06,
              ease: "power2.out",
              clearProps: "transform,filter",
            },
            "cardOpened"
          );
        }

        if (bodyWords.length) {
          tl.fromTo(
            bodyWords,
            { opacity: 0, y: 10, filter: "blur(2px)", immediateRender: true },
            {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              duration: 0.34,
              stagger: 0.036,
              ease: "power2.out",
              clearProps: "transform,filter",
            },
            ">-0.08"
          );
        }

        if (bar) {
          tl.fromTo(
            bar,
            { opacity: 0, scaleX: 0, immediateRender: true },
            {
              opacity: 1,
              scaleX: 1,
              duration: 0.36,
              ease: "power2.out",
              clearProps: "transform",
            },
            ">-0.1"
          );
        }
      });
    }, gridRef);

    return () => ctx.revert();
  }, [cardsVisible, prefersReducedMotion, itemsSignature]);

  // Keep Line 1 on one line and Line 2 directly underneath for every screen size
  const headingLines: [string, string] =
    subtitle && subtitle.trim().length > 0
      ? [title, subtitle]
      : title.includes("EON Technology Pvt. Ltd.")
      ? [
          title.replace("EON Technology Pvt. Ltd.", "").trim(),
          "EON Technology Pvt. Ltd.",
        ]
      : [title, ""];

  const headerVisible = useSplitTextReveal({
    containerRef: headerRef,
    titleRef: headingRef,
    descRef,
    threshold: 0.22,
    deps: [headingLines[0], headingLines[1], description],
  });

  return (
    <section className="relative w-full min-h-screen bg-white text-slate-900 overflow-hidden flex flex-col justify-center py-12 sm:py-16 lg:py-20">
      <div className="relative z-10 w-full flex-1 flex flex-col justify-between px-4 sm:px-8 lg:px-14 xl:px-20">

        {/* Header */}
        <div
          ref={headerRef}
          className={`text-center space-y-4 mb-10 sm:mb-12 lg:mb-14 ${
            !headerVisible ? "split-reveal-pending" : ""
          }`}
        >

          <h2
            ref={headingRef}
            className="split-reveal-item w-full text-[clamp(18px,4.5vw,44px)] font-extrabold tracking-tight text-[#C87A24] leading-[1.15]"
          >
            <span className="block whitespace-nowrap">
              {headingLines[0]}
            </span>

            {headingLines[1] && (
              <span className="block whitespace-nowrap mt-1.5 sm:mt-2">
                {headingLines[1]}
              </span>
            )}
          </h2>

          <p
            ref={descRef}
            style={{ perspective: "500px" }}
            className="split-reveal-item text-slate-700 text-sm sm:text-base lg:text-lg max-w-3xl mx-auto font-normal leading-relaxed pt-3 sm:pt-5"
          >
            {description}
          </p>
        </div>

        {/* Pillars Grid */}
        {items.length > 0 && (
          <div
            ref={gridRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 w-full my-auto"
          >
            {items.map((item, idx) => {
              const IconComponent =
                item.icon && ICON_MAP[item.icon]
                  ? ICON_MAP[item.icon]
                  : ShieldCheck;
              const fallbackImages = [
                "https://i.pinimg.com/1200x/ed/7f/a1/ed7fa1d053f84901c9965dcaf6c093f3.jpg",
                "https://i.pinimg.com/736x/d2/f5/33/d2f533d07aac2d995ab0e3ea0de8a8b6.jpg",
                "https://i.pinimg.com/736x/76/3d/f0/763df09caab13945b53da6030c3cf60e.jpg",
                "https://i.pinimg.com/736x/63/49/d8/6349d8e4d4231d84433c50fac4df046a.jpg",
              ];
              const bgImage = (item as { image?: string }).image || fallbackImages[idx % fallbackImages.length];

              return (
                <div
                  key={idx}
                  style={cardsVisible ? undefined : { opacity: 0 }}
                  className="why-vertical-card group relative rounded-2xl h-[430px] hover:h-[440px] transition-all duration-300 flex flex-col justify-end text-left shadow-[0_20px_45px_rgba(15,23,42,0.22)] hover:shadow-[0_28px_60px_rgba(15,23,42,0.32)] overflow-hidden"
                >
                  {/* Background Image */}
                  <img
                    src={bgImage}
                    alt={item.title}
                    className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />

                  {/* Orange Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#F2791B]/85 via-[#F2791B]/30 via-20% to-transparent group-hover:from-[#E96A12] group-hover:via-[#E96A12]/50 group-hover:via-30% transition-all duration-300" />

                  {/* Content (Centered Icon above Single-Line Title; description revealed on hover) */}
                  <div className="relative z-7 p-7 flex flex-col items-center text-center w-full">
                    <div className="why-card-icon w-16 h-16 rounded-2xl bg-white text-[#EC7626] group-hover:bg-[#EC7626] group-hover:text-white flex items-center justify-center shrink-0 mb-4 shadow-md transition-colors duration-300">
                      <IconComponent size={28} strokeWidth={1.9} />
                    </div>
                    <h3 className="text-lg sm:text-[20px] font-extrabold text-white leading-snug whitespace-nowrap">
                      {renderAnimatedWords(item.title, "why-card-head-word")}
                    </h3>

                    <div className="max-h-0 opacity-0 group-hover:max-h-40 group-hover:opacity-100 group-hover:mt-3 overflow-hidden transition-all duration-300 ease-out w-full">
                      {item.tag && (
                        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-100 block mb-1">
                          {renderAnimatedWords(item.tag, "why-card-head-word")}
                        </span>
                      )}
                      <p className="why-card-body text-sm sm:text-base text-white/95 leading-relaxed font-normal text-center">
                        {renderAnimatedWords(item.desc, "why-card-body-word")}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Assurance Bar */}
        <div className="mt-10 sm:mt-12 lg:mt-14 pt-6 sm:pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left w-full">

          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-lg bg-[#FDF6EC] border border-[#F2D9B3] flex items-center justify-center text-[#C87A24] shrink-0">
              <ShieldCheck size={18} />
            </div>

            <p className="text-xs sm:text-[13px] text-slate-700 font-medium leading-relaxed">
              {assuranceText}
            </p>
          </div>

          <Link
            to={ctaLink}
            className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 bg-[#D8852A] hover:bg-[#C87A24] px-5 py-3.5 rounded-xl shadow-sm transition-colors shrink-0"
          >
            <span>{ctaText}</span>
            <ArrowRight size={15} className="text-slate-900" />
          </Link>

        </div>
      </div>
    </section>
  );
};
