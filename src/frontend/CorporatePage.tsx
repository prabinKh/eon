import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LocationMap } from "@/frontend/components/LocationMap";
import { Seo } from "@/components/Seo";
import { ArrowLeft, Calendar, Layers, User, X, ShieldCheck, Wrench } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import gsap from "gsap";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { ChevronBreadcrumb, type ChevronBreadcrumbItem } from "./components/ChevronBreadcrumb";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useBrands } from "@/hooks/useBrands";
import { useStore } from "@/frontend/context/StoreContext";
import type { CorporateNavPage, CorporatePostItem } from "@/api/homeContentService";
import {
  DEFAULT_CORPORATE_HERO_IMAGE,
  DEFAULT_CORPORATE_NAV_PAGES,
} from "@/lib/corporatePageDefaults";
import { toSolutionSlug } from "@/lib/solutionPageDefaults";

interface CorporatePageProps {
  defaultSlug?: string;
}

/** Admin-set image link, used only if it is an uploaded file or an http(s) URL */
const safeImage = (value?: string) => {
  const v = (value || "").trim();
  return v && (v.startsWith("/") || /^https?:\/\//i.test(v)) ? v : "";
};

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

const renderAnimatedWords = (text: string, wordClassName: string) => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.map((word, wIdx) => (
    <span key={wIdx}>
      <span className={`${wordClassName} inline-block will-change-transform`}>
        {word}
      </span>
      {wIdx < words.length - 1 ? " " : ""}
    </span>
  ));
};

export default function CorporatePage({ defaultSlug }: CorporatePageProps) {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = paramSlug || defaultSlug || "about-us";
  const { content, loading } = useHomeContent();
  const { brands } = useBrands();
  const { company } = useStore();
  const [activePost, setActivePost] = useState<CorporatePostItem | null>(null);
  const aboutIntroRef = useRef<HTMLDivElement>(null);
  const coreValuesRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion =
    typeof window === "undefined" ||
    typeof IntersectionObserver === "undefined" ||
    !window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

  const [introVisible, setIntroVisible] = useState(() => prefersReducedMotion);
  const [coreValuesVisible, setCoreValuesVisible] = useState(() => prefersReducedMotion);

  const navPages: CorporateNavPage[] =
    Array.isArray(content?.corporate_nav_pages) &&
      content.corporate_nav_pages.length > 0
      ? content.corporate_nav_pages
      : DEFAULT_CORPORATE_NAV_PAGES;

  const normalizedSlug = toSolutionSlug(slug);
  const matchedPage =
    navPages.find(
      (p) =>
        toSolutionSlug(p.slug || p.title || p.id) === normalizedSlug ||
        toSolutionSlug(p.title) === normalizedSlug
    ) ||
    // /about and /who-we-are ask for "about-us": use the admin's About page even after it was renamed
    (normalizedSlug === "about-us" ? navPages.find((p) => p.template === "about") : undefined) ||
    DEFAULT_CORPORATE_NAV_PAGES.find(
      (p) => toSolutionSlug(p.slug) === normalizedSlug
    );

  // Meta description for search results, taken from the page's own copy
  const corporateDescription =
    matchedPage?.highlight_band?.description ||
    matchedPage?.partner_description ||
    matchedPage?.overview_intro ||
    matchedPage?.about_data?.intro_paragraphs?.[0] ||
    matchedPage?.grid_heading ||
    undefined;

  const isAboutTemplate = matchedPage?.template === "about";

  useEffect(() => {
    if (!isAboutTemplate || introVisible || !aboutIntroRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIntroVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(aboutIntroRef.current);
    return () => observer.disconnect();
  }, [isAboutTemplate, introVisible]);

  useLayoutEffect(() => {
    if (!isAboutTemplate || !introVisible || prefersReducedMotion || !aboutIntroRef.current) return;

    const ctx = gsap.context(() => {
      const boxes = gsap.utils.toArray<HTMLElement>(".about-intro-box", aboutIntroRef.current);
      const titleChars = gsap.utils.toArray<HTMLElement>(".about-intro-title-char", aboutIntroRef.current);
      const tagChars = gsap.utils.toArray<HTMLElement>(".about-intro-tag-char", aboutIntroRef.current);
      const subChars = gsap.utils.toArray<HTMLElement>(".about-intro-sub-char", aboutIntroRef.current);
      const paraChars = gsap.utils.toArray<HTMLElement>(".about-intro-para-char", aboutIntroRef.current);

      const tl = gsap.timeline();

      if (titleChars.length) {
        tl.fromTo(
          titleChars,
          {
            opacity: 0,
            x: (i: number) => (i % 2 === 0 ? -18 : 18),
            y: 8,
            scale: 0.72,
            filter: "blur(3px)",
            immediateRender: true,
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            filter: "blur(0px)",
            duration: 0.48,
            stagger: 0.032,
            ease: "back.out(1.4)",
            clearProps: "transform,filter",
          },
          0
        );
      }

      if (tagChars.length) {
        tl.fromTo(
          tagChars,
          {
            opacity: 0,
            x: (i: number) => (i % 2 === 0 ? -10 : 10),
            scale: 0.82,
            immediateRender: true,
          },
          {
            opacity: 1,
            x: 0,
            scale: 1,
            duration: 0.34,
            stagger: 0.015,
            ease: "power2.out",
            clearProps: "transform",
          },
          0.18
        );
      }

      if (boxes.length) {
        tl.fromTo(
          boxes,
          { opacity: 0, y: 18, immediateRender: true },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.16,
            ease: "power2.out",
            clearProps: "transform",
          },
          0.1
        );
      }

      if (subChars.length) {
        tl.fromTo(
          subChars,
          {
            opacity: 0,
            x: (i: number) => (i % 2 === 0 ? -10 : 10),
            scale: 0.82,
            immediateRender: true,
          },
          {
            opacity: 1,
            x: 0,
            scale: 1,
            duration: 0.34,
            stagger: 0.015,
            ease: "power2.out",
            clearProps: "transform",
          },
          0.42
        );
      }

      if (paraChars.length) {
        tl.fromTo(
          paraChars,
          {
            opacity: 0,
            y: 5,
            scale: 0.72,
            immediateRender: true,
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.25,
            stagger: 0.0036,
            ease: "power2.out",
            clearProps: "transform",
          },
          0.32
        );
      }
    }, aboutIntroRef);

    return () => ctx.revert();
  }, [isAboutTemplate, introVisible, prefersReducedMotion, matchedPage]);

  useEffect(() => {
    if (!isAboutTemplate || coreValuesVisible || !coreValuesRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setCoreValuesVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.16 }
    );
    observer.observe(coreValuesRef.current);
    return () => observer.disconnect();
  }, [isAboutTemplate, coreValuesVisible]);

  useLayoutEffect(() => {
    if (!isAboutTemplate || !coreValuesVisible || prefersReducedMotion || !coreValuesRef.current) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".core-corner-card", coreValuesRef.current);
      cards.forEach((card, idx) => {
        const cornerIdx = idx % 4;
        const fromX = cornerIdx % 2 === 0 ? -90 : 90;
        const fromY = cornerIdx < 2 ? -70 : 70;

        const corners = card.querySelectorAll(".core-card-corner");
        const titleChars = card.querySelectorAll(".core-title-char");
        const descWords = card.querySelectorAll(".core-desc-word");

        const tl = gsap.timeline({ delay: idx * 0.13 });

        // 1. Card glides in from its corner of the 2x2 grid
        tl.fromTo(
          card,
          {
            opacity: 0,
            x: fromX,
            y: fromY,
            scale: 0.82,
            immediateRender: true,
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.58,
            ease: "power3.out",
            clearProps: "transform",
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
            0.16
          );
        }

        // 2. Inside-card text animates after the card lands
        tl.addLabel("cardLanded", 0.44);

        if (titleChars.length) {
          tl.fromTo(
            titleChars,
            {
              opacity: 0,
              x: (i: number) => (i % 2 === 0 ? -12 : 12),
              scale: 0.72,
              filter: "blur(3px)",
              immediateRender: true,
            },
            {
              opacity: 1,
              x: 0,
              scale: 1,
              filter: "blur(0px)",
              duration: 0.36,
              stagger: 0.025,
              ease: "back.out(1.4)",
              clearProps: "transform,filter",
            },
            "cardLanded"
          );
        }

        if (descWords.length) {
          tl.fromTo(
            descWords,
            {
              opacity: 0,
              y: 10,
              filter: "blur(2px)",
              immediateRender: true,
            },
            {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              duration: 0.34,
              stagger: 0.032,
              ease: "power2.out",
              clearProps: "transform,filter",
            },
            ">-0.08"
          );
        }
      });
    }, coreValuesRef);

    return () => ctx.revert();
  }, [isAboutTemplate, coreValuesVisible, prefersReducedMotion, matchedPage]);

  if (loading && !matchedPage) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 animate-pulse">
          <div className="h-[240px] sm:h-[320px] w-full bg-slate-200" />
          <div className="max-w-6xl mx-auto px-4 py-14 space-y-6">
            <div className="h-7 w-56 bg-slate-200 rounded mx-auto" />
            <div className="h-24 w-full bg-slate-100 rounded" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!matchedPage) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-24 text-center">
          <Layers size={64} className="mx-auto text-slate-300 mb-4" />
          <h1 className="text-2xl font-bold text-slate-900">
            Corporate Page Not Found
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            The requested corporate page could not be found or has been removed.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 bg-[#C87A24] text-white font-bold rounded-xl text-xs"
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const brandLogoMap = new Map<string, string>();
  if (Array.isArray(brands)) {
    brands.forEach((b) => {
      if (b.name && b.logo) {
        brandLogoMap.set(b.name.toLowerCase().trim(), b.logo);
      }
    });
  }

  const renderBreadcrumb = () => {
    const parentLabel = (matchedPage.breadcrumb_parent || "").trim();
    const items: ChevronBreadcrumbItem[] = [{ label: "Home", to: "/" }];
    if (parentLabel) {
      items.push({ label: parentLabel });
    }
    items.push({ label: matchedPage.title });
    return <ChevronBreadcrumb items={items} />;
  };

  // TEMPLATE 1: ABOUT US (Clean Hero Banner + Light Editorial Sections matching exact reference image)
  if (matchedPage.template === "about") {
    const about = matchedPage.about_data || {};
    const introParagraphs = Array.isArray(about.intro_paragraphs)
      ? about.intro_paragraphs
      : [];
    const coreValues = Array.isArray(about.core_values) ? about.core_values : [];
    const historyParagraphs = Array.isArray(about.history_paragraphs)
      ? about.history_paragraphs
      : [];
    const timelineItems = Array.isArray(about.timeline_items)
      ? about.timeline_items
      : [];

    return (
      <div className="min-h-screen w-full bg-white text-slate-900 flex flex-col relative">
        <Seo title={matchedPage.title} description={corporateDescription} />

        {/* Fixed Transparent Teamwork Background — stays fixed while lower sections scroll up over it */}
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        >
          <img loading="lazy" decoding="async"
            src="https://media.istockphoto.com/id/1459826001/photo/teamwork-hands-together-and-team-building-of-business-people-with-support-collaboration-or.jpg?s=612x612&w=0&k=20&c=Yy-o-XLd7wr5dSuEi9cOrAh3u7B_4Dwtgp75YBJrKhY="
            alt=""
            className="w-full h-full object-cover object-center opacity-35 select-none"
          />
        </div>

        <Header />

        <main className="flex-1 w-full relative z-10">
          {/* Breadcrumb sits above the hero image */}
          <div className="relative z-20">{renderBreadcrumb()}</div>

          {/* 1. Top Hero Banner */}
          <section className="w-full min-h-[380px] sm:min-h-[500px] lg:min-h-[580px] relative overflow-hidden bg-[#121212] z-20 flex items-center">
            <img loading="eager" fetchPriority="high" decoding="async"
              src={matchedPage.hero_image || DEFAULT_CORPORATE_HERO_IMAGE}
              alt={matchedPage.title}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/20" />
            <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-8 lg:px-14 py-12 space-y-4">
              <h1 className="font-display text-[2rem] sm:text-5xl lg:text-6xl font-extrabold text-white max-w-3xl leading-[1.1] tracking-tight">
                {about.intro_title || "Powering a Smarter, More Connected Nepal"}
              </h1>
              <p className="text-base sm:text-lg text-white/90 max-w-2xl leading-relaxed">
                {about.intro_tagline ||
                  "EON Technology Pvt. Ltd. is a dedicated B2B technology distribution partner connecting global hardware brands with Nepal’s dealers, system integrators, and enterprise customers."}
              </p>
            </div>
          </section>

          {/* 2. About Us Overlapping Collage + 2-Feature Grid (soft grey geometric background, edge to edge) */}
          <section
            className="relative z-10 w-full bg-white/70 bg-cover bg-center bg-no-repeat py-16 sm:py-24"
            style={{ backgroundImage: "url('/backgrounds/about-intro-bg.jpg')" }}
          >
            <div
              ref={aboutIntroRef}
              style={introVisible ? undefined : { opacity: 0 }}
              className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-14"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
                {/* Left Column: Overlapping Twin Photos with Orange Accent Shapes */}
                <div className="lg:col-span-6 relative flex items-center justify-center">
                  <div className="relative w-full max-w-[540px] h-[340px] sm:h-[460px] lg:h-[500px]">
                    {/* Orange Accent Shapes */}
                    <div className="absolute top-8 left-6 sm:top-10 sm:left-12 w-16 h-16 sm:w-24 sm:h-24 rounded-tl-3xl bg-[#FF6B00] z-0" />
                    <div className="absolute bottom-6 right-6 sm:bottom-8 sm:right-12 w-16 h-16 sm:w-24 sm:h-24 rounded-br-3xl bg-[#FF6B00] z-0" />

                    {/* Back / Bottom-Left Photo */}
                    <div className="absolute bottom-0 left-0 w-[62%] h-[68%] rounded-3xl border-4 border-white shadow-xl overflow-hidden z-10 bg-slate-100">
                      <img loading="lazy" decoding="async"
                        src={
                          safeImage(about.intro_secondary_image) ||
                          content?.about_secondary_image ||
                          "https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=800&q=80"
                        }
                        alt="EON Technology Team"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Front / Top-Right Photo */}
                    <div className="absolute top-0 right-0 w-[64%] h-[70%] rounded-3xl border-4 border-white shadow-2xl overflow-hidden z-20 bg-slate-100">
                      <img loading="lazy" decoding="async"
                        src={
                          safeImage(about.intro_image) ||
                          content?.about_image ||
                          "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80"
                        }
                        alt="EON Technology Leadership"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column: Eyebrow, Heading, Description & 2 Orange-Circle Features */}
                <div className="lg:col-span-6 space-y-5">
                  <span className="inline-block text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[#FF6B00]">
                    About Us
                  </span>
                  <h2 className="font-display text-[1.75rem] sm:text-4xl lg:text-[2.6rem] font-extrabold text-slate-900 leading-[1.15] tracking-tight">
                    {about.intro_subtitle || "Pioneering the Future of Smart Living"}
                  </h2>
                  {introParagraphs.slice(0, 2).map((para, i) => (
                    <p key={i} className="text-[15px] sm:text-base text-slate-600 leading-[1.8]">
                      {para}
                    </p>
                  ))}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-100 mt-2">
                    {(Array.isArray(content?.about_features) && content.about_features.length > 0
                      ? content.about_features.slice(0, 2)
                      : [
                        {
                          title: "100% Genuine Guaranteed",
                          desc: "Official manufacturer warranties and direct distribution across Nepal.",
                        },
                        {
                          title: "Authorized Service Center",
                          desc: "Certified technicians, original spare parts, and fast turnaround.",
                        },
                      ]
                    ).map((feat, fIdx) => (
                      <div key={fIdx} className="flex gap-4 pt-4">
                        <div className="w-11 h-11 rounded-full bg-[#FF6B00] text-white flex items-center justify-center shrink-0 shadow-sm">
                          {fIdx === 0 ? <ShieldCheck size={20} /> : <Wrench size={20} />}
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                          <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Vision & Mission + 2x2 Burnt Orange Core Values */}
          <section className="relative z-10 w-full bg-[#F4F2F0]">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-14 py-16 sm:py-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                <div className="lg:col-span-5 text-center flex flex-col justify-center py-4 lg:py-8">
                  <div className="space-y-3.5">
                    <h2 className="font-display text-2xl sm:text-[28px] font-bold text-slate-900">
                      {about.vision_heading || "Our Vision"}
                    </h2>
                    <p className="text-[15px] sm:text-base leading-[1.8] text-slate-900 max-w-md mx-auto">
                      {about.vision_text}
                    </p>
                  </div>

                  <div className="w-32 h-[1.5px] bg-[#529428] mx-auto my-8" />

                  <div className="space-y-3.5">
                    <h2 className="font-display text-2xl sm:text-[28px] font-bold text-slate-900">
                      {about.mission_heading || "Our Mission"}
                    </h2>
                    <p className="text-[15px] sm:text-base leading-[1.8] text-slate-900 max-w-md mx-auto">
                      {about.mission_text}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-6">
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold text-slate-900 text-center">
                    {about.core_values_heading || "Core Values"}
                  </h2>
                  <div
                    ref={coreValuesRef}
                    style={coreValuesVisible ? undefined : { opacity: 0 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5"
                  >
                    {coreValues.map((cv, idx) => (
                      <div
                        key={idx}
                        className="core-corner-card group relative rounded-md bg-[#D35412] text-white p-6 sm:p-7 min-h-[170px] sm:min-h-[190px] flex flex-col justify-start space-y-2.5 shadow-sm overflow-hidden transition-shadow duration-300 hover:shadow-lg"
                      >
                        <span aria-hidden="true" className="core-card-corner pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-amber-200/40 group-hover:border-amber-100 transition-colors" />
                        <span aria-hidden="true" className="core-card-corner pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-amber-200/40 group-hover:border-amber-100 transition-colors" />
                        <span aria-hidden="true" className="core-card-corner pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-amber-200/40 group-hover:border-amber-100 transition-colors" />
                        <span aria-hidden="true" className="core-card-corner pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-amber-200/40 group-hover:border-amber-100 transition-colors" />

                        <h3
                          aria-label={cv.title}
                          className="font-display font-bold text-lg text-white"
                        >
                          {renderWordSafeChars(cv.title, "core-title-char")}
                        </h3>
                        <p
                          aria-label={cv.desc}
                          className="text-sm leading-[1.75] text-orange-50/95"
                        >
                          {renderAnimatedWords(cv.desc, "core-desc-word")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4. History Band (Warm Brown: Framed Image Left, White Heading + Dark Text Right on desktop;
                 on phones the heading and text come first, then the image) */}
          {(about.history_heading || historyParagraphs.length > 0) && (
            <section className="relative z-10 w-full bg-[#CDCDCD]">
              <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-14 py-16 sm:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                  <div className="lg:col-span-6 lg:order-2 space-y-5">
                    <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white">
                      {about.history_heading || "History"}
                    </h2>
                    {historyParagraphs.map((p, idx) => (
                      <p
                        key={idx}
                        className="text-[15px] sm:text-base leading-[1.8] text-slate-900"
                      >
                        {p}
                      </p>
                    ))}
                  </div>

                  <div className="lg:col-span-6 lg:order-1">
                    <div className="rounded-xl bg-[#EAF3EA] border border-emerald-100 p-4 sm:p-5 shadow-sm">
                      <img
                        src={
                          about.history_image ||
                          "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80"
                        }
                        alt={about.history_heading || "Company History"}
                        className="w-full max-h-[300px] object-cover rounded-lg shadow-xs"
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 5. Our Story And Journey Vertical Timeline Band */}
          {timelineItems.length > 0 && (
            <section className="relative z-10 w-full bg-[#E3DADA] py-16 sm:py-24">
              <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12">
                <h2 className="font-display text-2xl sm:text-[30px] font-bold text-slate-900 text-center mb-10 sm:mb-14">
                  {about.timeline_heading || "Our Story And Journey"}
                </h2>

                <div className="relative">
                  <div className="hidden md:block absolute left-1/2 top-2 bottom-2 w-[1.5px] -translate-x-1/2 bg-white/60" />

                  <div className="space-y-7">
                    {timelineItems.map((item, idx) => {
                      const pillOnLeft = idx % 2 === 0;
                      return (
                        <div
                          key={idx}
                          className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-3 md:gap-0"
                        >
                          {/* Left Side */}
                          <div className="md:col-span-6 md:pr-8 flex items-center md:justify-end">
                            {pillOnLeft ? (
                              <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-[#D35412] text-white text-sm font-bold shadow-xs">
                                {item.year}
                              </span>
                            ) : (
                              <div className="whitespace-pre-wrap w-full md:max-w-[440px] bg-white rounded-md px-5 py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.06)] border-r-2 border-[#C87A24] text-sm sm:text-[15px] leading-relaxed text-slate-800 md:text-right">
                                {item.text}
                              </div>
                            )}
                          </div>

                          {/* Center Dot on Spine */}
                          <span className="hidden md:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#D35412] z-10" />

                          {/* Right Side */}
                          <div className="md:col-span-6 md:pl-8 flex items-center md:justify-start">
                            {pillOnLeft ? (
                              <div className="whitespace-pre-wrap w-full md:max-w-[440px] bg-white rounded-md px-5 py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.06)] border-l-2 border-[#C87A24] text-sm sm:text-[15px] leading-relaxed text-slate-800">
                                {item.text}
                              </div>
                            ) : (
                              <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-[#D35412] text-white text-sm font-bold shadow-xs">
                                {item.year}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 6. Bottom "Who We Are" Band (Dusty Mauve #DBBFC2 + Dark Green Framed Team Photo) */}
          {(() => {
            const whoParagraphs =
              Array.isArray(about.who_we_are_paragraphs) &&
                about.who_we_are_paragraphs.length > 0
                ? about.who_we_are_paragraphs
                : [
                  "EON Technology Pvt. Ltd. is a technology distribution company in Nepal and a member of the Golchha Organization, bringing trusted global technology brands and innovative solutions closer to businesses and consumers. We specialize in IT products, security and surveillance systems, networking solutions, computing devices, storage, and consumer electronics.",
                  "Backed by the legacy of the Golchha Organization, we strive to make advanced technology accessible, empower businesses, and contribute to Nepal's digital transformation.",
                ];
            const whoImage = about.who_we_are_image || "/eon-team-who-we-are.jpg";

            return (
              <section className="relative z-10 w-full bg-[#E7E7E7]/80 border-t border-slate-200/60">
                <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-14 py-14 sm:py-20">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                    <div className="lg:col-span-6 space-y-5">
                      <h2 className="font-display text-2xl sm:text-[32px] font-extrabold text-slate-950 tracking-tight">
                        {about.who_we_are_heading || "Who We Are"}
                      </h2>
                      <div className="space-y-5">
                        {whoParagraphs.map((p, idx) => (
                          <p
                            key={idx}
                            className="text-[15px] sm:text-base leading-[1.8] text-slate-900"
                          >
                            {p}
                          </p>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-6">
                      <div className="rounded-xl bg-[#043912] py-6 sm:py-12 lg:py-16 shadow-lg overflow-hidden">
                        <img
                          src={whoImage}
                          alt={about.who_we_are_heading || "Who We Are - EON Technology Team"}
                          className="w-full h-auto max-h-[360px] object-cover"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })()}

          <LocationMap />
        </main>

        <div className="relative z-20 bg-white">
          <Footer />
        </div>
      </div>
    );
  }

  // TEMPLATE 2: CARDS GRID (News and Events & Blogs)
  if (matchedPage.template === "cards_grid") {
    const posts = Array.isArray(matchedPage.posts) ? matchedPage.posts : [];
    const hasHero = Boolean(matchedPage.hero_image?.trim());

    return (
      <div className="min-h-screen bg-white text-slate-800 flex flex-col">
        <Seo title={matchedPage.title} description={corporateDescription} />
        <Header />

        <main className="flex-1">
          {hasHero && (
            <section className="w-full h-[180px] sm:h-[250px] lg:h-[300px] relative overflow-hidden bg-slate-900">
              <img loading="lazy" decoding="async"
                src={matchedPage.hero_image}
                alt={matchedPage.title}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/15 to-black/30" />
            </section>
          )}

          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            {/* Centered Header matching Neoteric News / Blogs */}
            <div className="text-center mb-10 space-y-1.5">
              <div className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87A24]">
                <span className="w-8 h-px bg-slate-300" />
                <span>{matchedPage.grid_kicker || matchedPage.title.toUpperCase()}</span>
                <span className="w-8 h-px bg-slate-300" />
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {matchedPage.grid_heading || matchedPage.title}
              </h1>
            </div>

            {posts.length === 0 ? (
              <div className="py-16 text-center rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500">
                No articles added yet. Manage cards from Admin &rarr; Corporate Pages.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {posts.map((post, idx) => (
                  <article
                    key={post.id || idx}
                    className="bg-white rounded-xl border border-slate-200/90 shadow-[0_6px_24px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_30px_rgba(15,23,42,0.1)] transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-44 sm:h-48 w-full overflow-hidden bg-slate-100">
                        <img
                          src={post.image}
                          alt={post.title}
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                          loading="lazy"
                        />
                      </div>
                      <div className="p-5 space-y-2.5">
                        <h2 className="font-semibold text-[15px] leading-snug text-slate-900 line-clamp-2">
                          {post.title}
                        </h2>
                        {post.excerpt && (
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                            {post.excerpt}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-1 space-y-3">
                      <button
                        type="button"
                        onClick={() => setActivePost(post)}
                        className="text-xs font-bold text-[#C87A24] hover:underline"
                      >
                        Read More
                      </button>
                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-[#C87A24] inline-flex items-center justify-center">
                            <User size={11} />
                          </span>
                          <span>{post.author || "EON Admin"}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={11} />
                          <span>{post.date}</span>
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>

        {/* Article Reader Modal */}
        {activePost && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setActivePost(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl my-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative h-56 sm:h-72 bg-slate-100">
                <img loading="lazy" decoding="async"
                  src={activePost.image}
                  alt={activePost.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setActivePost(null)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="p-6 sm:p-8 space-y-4">
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="font-semibold text-[#C87A24]">
                    {activePost.author || "EON Admin"}
                  </span>
                  <span>{activePost.date}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                  {activePost.title}
                </h2>
                {activePost.excerpt && (
                  <p className="text-sm font-medium text-slate-700 leading-relaxed">
                    {activePost.excerpt}
                  </p>
                )}
                <p className="text-sm text-slate-600 leading-[1.85] whitespace-pre-wrap">
                  {activePost.content || activePost.excerpt}
                </p>
              </div>
            </div>
          </div>
        )}

        <Footer />
      </div>
    );
  }

  // TEMPLATE 3: DETAIL / RELATIONS / GENERIC CORPORATE PAGE
  const heroImage = matchedPage.hero_image || DEFAULT_CORPORATE_HERO_IMAGE;
  const overviewHeading = (matchedPage.overview_heading || "").trim();
  const overviewIntro = (matchedPage.overview_intro || "").trim();
  const overviewContinuation = (matchedPage.overview_continuation || "").trim();
  const detailSections = Array.isArray(matchedPage.detail_sections)
    ? matchedPage.detail_sections
    : [];
  const highlight = matchedPage.highlight_band;
  const partnerGroups = Array.isArray(matchedPage.partner_groups)
    ? matchedPage.partner_groups
    : [];

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col">
      <Seo title={matchedPage.title} description={corporateDescription} />

      <Header />

      <main className="flex-1 bg-white">
        {/* 1. Hero Banner */}
        <section className="w-full h-[210px] sm:h-[280px] lg:h-[340px] relative overflow-hidden bg-[#04160e] flex items-center">
          <img loading="lazy" decoding="async"
            src={heroImage}
            alt={matchedPage.title}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#02120a]/85 via-[#042412]/65 to-black/30" />
          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
            <h1 className="font-display text-2xl sm:text-4xl font-bold uppercase tracking-wide text-white max-w-2xl drop-shadow-sm">
              {matchedPage.title}
            </h1>
          </div>
        </section>

        {renderBreadcrumb()}

        {/* 2. Optional Centered Overview */}
        {(overviewHeading || overviewIntro || overviewContinuation) && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-4">
            {overviewHeading && (
              <h2 className="font-display font-semibold text-2xl sm:text-[28px] text-[color:var(--site-heading-color)] text-center">
                {overviewHeading}
              </h2>
            )}
            {overviewIntro && (
              <p className="mt-5 text-slate-700 text-sm sm:text-[15px] leading-[1.85] text-center max-w-3xl mx-auto">
                {overviewIntro}
              </p>
            )}
            {overviewContinuation && (
              <p className="mt-4 text-slate-700 text-sm sm:text-[15px] leading-[1.85] text-center max-w-3xl mx-auto">
                {overviewContinuation}
              </p>
            )}
          </section>
        )}

        {/* 3. Alternating Text / Image Showcase Rows */}
        {detailSections.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14 sm:space-y-16">
            {detailSections.map((sec, idx) => {
              const isImageLeft = idx % 2 === 1;
              const hasCta = Boolean(sec.cta_text?.trim() && sec.cta_link?.trim());
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
                >
                  <div
                    className={`lg:col-span-6 space-y-4 ${isImageLeft ? "lg:order-2" : "lg:order-1"
                      }`}
                  >
                    <h2 className="font-display font-semibold text-xl sm:text-[26px] leading-snug text-[color:var(--site-heading-color)]">
                      {sec.heading}
                    </h2>
                    <span aria-hidden="true" className="block h-[3px] w-14 rounded-full bg-gradient-to-r from-[color:var(--site-heading-color)] to-[#F4D9A0]" />
                    <p className="pt-1 text-[color:var(--site-text-color)] text-[length:var(--site-text-size)] leading-[1.8] tracking-[0.005em] whitespace-pre-wrap">
                      {sec.description}
                    </p>
                    {hasCta && (
                      <div className="pt-2">
                        <Link
                          to={sec.cta_link!}
                          className="inline-flex items-center justify-center rounded-full bg-[#C87A24] hover:bg-[#b56d1f] text-white px-6 py-2 text-xs font-bold shadow-sm transition-colors"
                        >
                          {sec.cta_text}
                        </Link>
                      </div>
                    )}
                  </div>

                  <div
                    className={`lg:col-span-6 ${isImageLeft ? "lg:order-1" : "lg:order-2"
                      }`}
                  >
                    <div className="bg-white rounded-xl p-4 sm:p-6 shadow-[0_6px_28px_rgba(15,23,42,0.08)] border border-[color:var(--site-frame-color)] flex items-center justify-center overflow-hidden">
                      <img
                        src={sec.image}
                        alt={sec.heading}
                        className="w-full max-h-[260px] object-contain mx-auto"
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* 4. Optional Green Highlight Band (e.g., Verticals on Relations Page) */}
        {highlight && (highlight.heading || highlight.description) && (
          <section className="w-full bg-[#189A18] text-white py-14 sm:py-16">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              {highlight.heading && (
                <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-center text-white">
                  {highlight.heading}
                </h2>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {highlight.image && (
                  <div className="lg:col-span-5">
                    <div className="bg-white rounded-xl p-4 shadow-lg">
                      <img
                        src={highlight.image}
                        alt={highlight.heading}
                        className="w-full max-h-[240px] object-cover rounded-lg"
                        loading="lazy"
                      />
                    </div>
                  </div>
                )}
                <div
                  className={
                    highlight.image ? "lg:col-span-7" : "lg:col-span-12"
                  }
                >
                  <p className="text-xs sm:text-[14px] leading-[1.9] text-emerald-50 whitespace-pre-wrap">
                    {highlight.description}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5. Optional Strategic Partnerships Grouped Brand Strip */}
        {partnerGroups.length > 0 && (
          <section className="bg-slate-50/80 border-t border-slate-200 py-14 sm:py-16">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="max-w-3xl mx-auto text-center space-y-3">
                <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-slate-900">
                  {matchedPage.partner_heading || "Strategic Partnerships"}
                </h2>
                {matchedPage.partner_description && (
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {matchedPage.partner_description}
                  </p>
                )}
              </div>

              <div className="space-y-8">
                {partnerGroups.map((grp, gIdx) => (
                  <div key={gIdx} className="space-y-4 text-center">
                    <h3 className="text-sm font-bold text-[#C87A24]">
                      {grp.group_title}
                    </h3>
                    <div className="flex flex-wrap items-center justify-center gap-4">
                      {(grp.brands || []).map((b, bIdx) => {
                        const matchedLogo =
                          b.logo || brandLogoMap.get(b.name.toLowerCase().trim());
                        return (
                          <Link
                            key={bIdx}
                            to={`/brand/${toSolutionSlug(b.name)}`}
                            className="w-36 h-20 rounded-xl bg-white border border-slate-200 shadow-xs hover:border-[#C87A24] hover:shadow-md transition-all flex items-center justify-center p-3"
                          >
                            {matchedLogo ? (
                              <img
                                src={matchedLogo}
                                alt={b.name}
                                className="max-h-12 max-w-full object-contain"
                                loading="lazy"
                              />
                            ) : (
                              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                                {b.name}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
