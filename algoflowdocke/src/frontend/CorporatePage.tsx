import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Calendar, Layers, User, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { useHomeContent } from "@/hooks/useHomeContent";
import { useBrands } from "@/hooks/useBrands";
import type { CorporateNavPage, CorporatePostItem } from "@/api/homeContentService";
import {
  DEFAULT_CORPORATE_HERO_IMAGE,
  DEFAULT_CORPORATE_NAV_PAGES,
} from "@/lib/corporatePageDefaults";
import { toSolutionSlug } from "@/lib/solutionPageDefaults";

interface CorporatePageProps {
  defaultSlug?: string;
}

export default function CorporatePage({ defaultSlug }: CorporatePageProps) {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = paramSlug || defaultSlug || "about-us";
  const { content, loading } = useHomeContent();
  const { brands } = useBrands();
  const [activePost, setActivePost] = useState<CorporatePostItem | null>(null);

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
    DEFAULT_CORPORATE_NAV_PAGES.find(
      (p) => toSolutionSlug(p.slug) === normalizedSlug
    );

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
            className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 bg-[#1B8A1B] text-white font-bold rounded-xl text-xs"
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
    return (
      <div className="w-full bg-white border-b border-slate-200 overflow-x-auto no-scrollbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <nav
            aria-label="Breadcrumb"
            className="inline-flex items-center text-xs sm:text-[13px] font-semibold whitespace-nowrap"
          >
            <Link
              to="/"
              className="relative z-30 inline-flex items-center bg-[#187A18] hover:bg-[#146814] text-white pl-4 pr-7 py-2 transition-colors"
              style={{
                clipPath:
                  "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)",
              }}
            >
              Home
            </Link>

            {parentLabel && (
              <span
                className="relative z-20 -ml-3 inline-flex items-center bg-[#219221] text-white pl-7 pr-7 py-2"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)",
                }}
              >
                {parentLabel}
              </span>
            )}

            <span
              className="relative z-10 -ml-3 inline-flex items-center bg-[#9ED89E] text-[#14532D] font-bold pl-7 pr-7 py-2"
              style={{
                clipPath:
                  "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)",
              }}
            >
              {matchedPage.title}
            </span>
          </nav>
        </div>
      </div>
    );
  };

  // TEMPLATE 1: ABOUT US (Hero + Split Banner + Vision/Mission & Core Values + History + Journey Timeline)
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
      <div className="min-h-screen bg-white text-slate-800 flex flex-col">
        <Helmet>
          <title>{`${matchedPage.title} | EON Technology Pvt. Ltd.`}</title>
        </Helmet>
        <Header />

        <main className="flex-1">
          {/* 1. Hero Circuit Banner */}
          <section className="w-full h-[200px] sm:h-[260px] lg:h-[300px] relative overflow-hidden bg-[#04160e]">
            <img
              src={matchedPage.hero_image || DEFAULT_CORPORATE_HERO_IMAGE}
              alt={matchedPage.title}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#02140a]/85 via-[#052916]/60 to-black/30" />
          </section>

          {renderBreadcrumb()}

          {/* 2. Green / White Split Intro Section */}
          <section className="w-full bg-gradient-to-r from-[#189A18] via-[#2FB32F] to-[#E8F5E9] border-b border-slate-200">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4 text-white space-y-2">
                  <h1 className="font-['Montserrat',sans-serif] text-2xl sm:text-3xl font-bold">
                    {about.intro_title || matchedPage.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-emerald-50 font-medium">
                    {about.intro_tagline || "Empowering the Pioneers of IT Revolution"}
                  </p>
                </div>

                <div className="lg:col-span-8 bg-white/95 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
                  {about.intro_subtitle && (
                    <h2 className="text-base sm:text-lg font-bold text-[#14532D]">
                      {about.intro_subtitle}
                    </h2>
                  )}
                  {introParagraphs.map((para, i) => (
                    <p
                      key={i}
                      className="text-xs sm:text-[13.5px] leading-[1.85] text-slate-700"
                    >
                      {para}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Our Vision & Mission (Left) + 2x2 Dark Green Core Values (Right) */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-10 text-center pt-2">
                <div className="space-y-3">
                  <h3 className="font-['Montserrat',sans-serif] text-xl font-semibold text-slate-800">
                    {about.vision_heading || "Our Vision"}
                  </h3>
                  <div className="w-12 h-0.5 bg-[#1B8A1B] mx-auto" />
                  <p className="text-xs sm:text-[13px] leading-[1.8] text-slate-600 max-w-sm mx-auto">
                    {about.vision_text}
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="font-['Montserrat',sans-serif] text-xl font-semibold text-slate-800">
                    {about.mission_heading || "Our Mission"}
                  </h3>
                  <div className="w-12 h-0.5 bg-[#1B8A1B] mx-auto" />
                  <p className="text-xs sm:text-[13px] leading-[1.8] text-slate-600 max-w-sm mx-auto">
                    {about.mission_text}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <h3 className="font-['Montserrat',sans-serif] text-xl font-semibold text-slate-800 text-center">
                  {about.core_values_heading || "Core Values"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {coreValues.map((cv, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-[#0B3B1E] text-white p-5 sm:p-6 shadow-md space-y-2 border border-emerald-900"
                    >
                      <h4 className="font-bold text-sm sm:text-base text-white">
                        {cv.title}
                      </h4>
                      <p className="text-xs leading-relaxed text-emerald-100/90">
                        {cv.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 4. History Section (Text Left + Framed Image Right) */}
          {(about.history_heading || historyParagraphs.length > 0) && (
            <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <h3 className="font-['Montserrat',sans-serif] text-xl sm:text-2xl font-semibold text-slate-800">
                    {about.history_heading || "History"}
                  </h3>
                  {historyParagraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="text-xs sm:text-[13.5px] leading-[1.85] text-slate-600"
                    >
                      {p}
                    </p>
                  ))}
                </div>
                <div className="lg:col-span-6">
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-4 shadow-sm">
                    <img
                      src={
                        about.history_image ||
                        "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80"
                      }
                      alt={about.history_heading || "Company History"}
                      className="w-full max-h-[280px] object-cover rounded-lg"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 5. Our Story And Journey Vertical Timeline */}
          {timelineItems.length > 0 && (
            <section className="bg-slate-50/70 border-t border-slate-200 py-16">
              <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="font-['Montserrat',sans-serif] text-2xl sm:text-[26px] font-semibold text-slate-800 text-center mb-12">
                  {about.timeline_heading || "Our Story And Journey"}
                </h2>

                <div className="relative">
                  <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-slate-300" />

                  <div className="space-y-8">
                    {timelineItems.map((item, idx) => {
                      const isRight = idx % 2 === 0;
                      return (
                        <div
                          key={idx}
                          className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-4"
                        >
                          <div
                            className={`md:col-span-5 ${
                              isRight
                                ? "md:text-right md:pr-6 md:order-1"
                                : "md:order-3 md:pl-6"
                            }`}
                          >
                            {!isRight && (
                              <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs text-xs leading-relaxed text-slate-700">
                                {item.text}
                              </div>
                            )}
                          </div>

                          <div className="md:col-span-2 flex justify-center md:order-2 relative z-10">
                            <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-[#1B8A1B] text-white text-xs font-bold shadow-xs">
                              {item.year}
                            </span>
                          </div>

                          <div
                            className={`md:col-span-5 ${
                              isRight ? "md:order-3 md:pl-6" : "md:order-1 md:pr-6"
                            }`}
                          >
                            {isRight && (
                              <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs text-xs leading-relaxed text-slate-700">
                                {item.text}
                              </div>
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
        </main>

        <Footer />
      </div>
    );
  }

  // TEMPLATE 2: CARDS GRID (News and Events & Blogs)
  if (matchedPage.template === "cards_grid") {
    const posts = Array.isArray(matchedPage.posts) ? matchedPage.posts : [];
    const hasHero = Boolean(matchedPage.hero_image?.trim());

    return (
      <div className="min-h-screen bg-white text-slate-800 flex flex-col">
        <Helmet>
          <title>{`${matchedPage.title} | EON Technology`}</title>
        </Helmet>
        <Header />

        <main className="flex-1">
          {hasHero && (
            <section className="w-full h-[180px] sm:h-[250px] lg:h-[300px] relative overflow-hidden bg-slate-900">
              <img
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
              <div className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#1B8A1B]">
                <span className="w-8 h-px bg-slate-300" />
                <span>{matchedPage.grid_kicker || matchedPage.title.toUpperCase()}</span>
                <span className="w-8 h-px bg-slate-300" />
              </div>
              <h1 className="font-['Montserrat',sans-serif] text-xl sm:text-2xl font-bold text-slate-900">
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
                        className="text-xs font-bold text-[#1B8A1B] hover:underline"
                      >
                        Read More
                      </button>
                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-[#1B8A1B] inline-flex items-center justify-center">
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
                <img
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
                  <span className="font-semibold text-[#1B8A1B]">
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
                <p className="text-sm text-slate-600 leading-[1.85] whitespace-pre-line">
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
      <Helmet>
        <title>{`${matchedPage.title} | EON Technology Corporate`}</title>
      </Helmet>

      <Header />

      <main className="flex-1 bg-white">
        {/* 1. Hero Banner */}
        <section className="w-full h-[210px] sm:h-[280px] lg:h-[340px] relative overflow-hidden bg-[#04160e] flex items-center">
          <img
            src={heroImage}
            alt={matchedPage.title}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#02120a]/85 via-[#042412]/65 to-black/30" />
          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
            <h1 className="font-['Montserrat',sans-serif] text-2xl sm:text-4xl font-bold uppercase tracking-wide text-white max-w-2xl drop-shadow-sm">
              {matchedPage.title}
            </h1>
          </div>
        </section>

        {renderBreadcrumb()}

        {/* 2. Optional Centered Overview */}
        {(overviewHeading || overviewIntro || overviewContinuation) && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-4">
            {overviewHeading && (
              <h2 className="font-['Montserrat',sans-serif] font-semibold text-2xl sm:text-[28px] text-[#1B8A1B] text-center">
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
                    className={`lg:col-span-6 space-y-4 ${
                      isImageLeft ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    <h2 className="font-['Montserrat',sans-serif] font-semibold text-xl sm:text-[26px] leading-snug text-[#1B8A1B]">
                      {sec.heading}
                    </h2>
                    <p className="text-slate-600 text-xs sm:text-[14px] leading-[1.85] whitespace-pre-line">
                      {sec.description}
                    </p>
                    {hasCta && (
                      <div className="pt-2">
                        <Link
                          to={sec.cta_link!}
                          className="inline-flex items-center justify-center rounded-full bg-[#1B8A1B] hover:bg-[#157015] text-white px-6 py-2 text-xs font-bold shadow-sm transition-colors"
                        >
                          {sec.cta_text}
                        </Link>
                      </div>
                    )}
                  </div>

                  <div
                    className={`lg:col-span-6 ${
                      isImageLeft ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    <div className="bg-white rounded-xl p-4 sm:p-6 shadow-[0_6px_28px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center justify-center overflow-hidden">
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
                <h2 className="font-['Montserrat',sans-serif] text-2xl sm:text-[28px] font-semibold text-center text-white">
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
                  <p className="text-xs sm:text-[14px] leading-[1.9] text-emerald-50 whitespace-pre-line">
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
                <h2 className="font-['Montserrat',sans-serif] text-2xl sm:text-[26px] font-semibold text-slate-900">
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
                    <h3 className="text-sm font-bold text-[#1B8A1B]">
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
                            className="w-36 h-20 rounded-xl bg-white border border-slate-200 shadow-xs hover:border-[#1B8A1B] hover:shadow-md transition-all flex items-center justify-center p-3"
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
