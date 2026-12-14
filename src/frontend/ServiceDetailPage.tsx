import { Seo } from "@/components/Seo";
import { ArrowLeft, Layers } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { ChevronBreadcrumb } from "./components/ChevronBreadcrumb";
import { useHomeContent } from "@/hooks/useHomeContent";
import type { ServiceNavPage } from "@/api/homeContentService";
import {
  DEFAULT_SERVICE_HERO_IMAGE,
  DEFAULT_SERVICE_NAV_PAGES,
  toSolutionSlug,
} from "@/lib/solutionPageDefaults";

export default function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { content, loading } = useHomeContent();

  const navPages: ServiceNavPage[] =
    Array.isArray(content?.services_nav_pages) &&
    content.services_nav_pages.length > 0
      ? content.services_nav_pages
      : DEFAULT_SERVICE_NAV_PAGES;

  const normalizedSlug = toSolutionSlug(slug || "");
  const matchedPage =
    navPages.find(
      (page) =>
        toSolutionSlug(page.slug || page.title || page.id) === normalizedSlug ||
        toSolutionSlug(page.title) === normalizedSlug
    ) ||
    DEFAULT_SERVICE_NAV_PAGES.find(
      (page) => toSolutionSlug(page.slug) === normalizedSlug
    );

  if (loading && !matchedPage) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 animate-pulse">
          <div className="h-[260px] sm:h-[340px] w-full bg-slate-200" />
          <div className="max-w-6xl mx-auto px-4 py-14 space-y-6">
            <div className="h-7 w-56 bg-slate-200 rounded mx-auto" />
            <div className="h-24 w-full bg-slate-100 rounded" />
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
            Service Page Not Found
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            The requested service page could not be found or has been moved.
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

  const heroImage = matchedPage.hero_image || DEFAULT_SERVICE_HERO_IMAGE;
  const breadcrumbParent = matchedPage.breadcrumb_parent || "Our Expertise";
  const overviewHeading = (matchedPage.overview_heading || "").trim();
  const overviewIntro = (matchedPage.overview_intro || "").trim();
  const overviewContinuation = (matchedPage.overview_continuation || "").trim();
  const hasOverview = Boolean(overviewHeading || overviewIntro || overviewContinuation);
  const detailSections = Array.isArray(matchedPage.detail_sections)
    ? matchedPage.detail_sections
    : [];

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col">
      <Seo
        title={`${matchedPage.title} Services`}
        description={
          overviewIntro ||
          detailSections[0]?.description ||
          `${matchedPage.title} - EON Technology authorized distribution and enterprise services.`
        }
      />

      <Header />

      <main className="flex-1 bg-white">
        {/* 1. Full-Width Hero Banner with bold left-aligned title */}
        <section className="w-full h-[220px] sm:h-[300px] lg:h-[360px] relative overflow-hidden bg-[#04160e] flex items-center">
          <img loading="lazy" decoding="async"
            src={heroImage}
            alt={matchedPage.title}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#02120a]/90 via-[#042412]/70 to-black/35" />
          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-bold uppercase tracking-wide text-white max-w-2xl leading-tight drop-shadow-sm">
              {matchedPage.title}
            </h1>
          </div>
        </section>

        <ChevronBreadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: breadcrumbParent },
            { label: matchedPage.title },
          ]}
        />

        {/* 3. Optional Centered Overview Section */}
        {hasOverview && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 pb-4">
            {overviewHeading && (
              <h2 className="font-display font-semibold text-2xl sm:text-[28px] text-[color:var(--site-heading-color)] text-center tracking-tight">
                {overviewHeading}
              </h2>
            )}
            {overviewIntro && (
              <p className="mt-6 text-slate-700 text-sm sm:text-[15px] leading-[1.85] font-normal">
                {overviewIntro}
              </p>
            )}
            {overviewContinuation && (
              <p className="mt-4 text-slate-700 text-sm sm:text-[15px] leading-[1.85] font-normal">
                {overviewContinuation}
              </p>
            )}
          </section>
        )}

        {/* 4. Alternating Image & Text Sections (starts Image Left / Text Right like Value Added Distribution) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14 sm:space-y-20">
          {detailSections.map((sec, idx) => {
            const isImageLeft = idx % 2 === 0;
            const hasCta = Boolean(sec.cta_text?.trim() && sec.cta_link?.trim());
            const isExternalCta =
              sec.cta_link?.startsWith("http://") ||
              sec.cta_link?.startsWith("https://");

            return (
              <div
                key={idx}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
              >
                {/* Elevated White Image Frame */}
                <div
                  className={`lg:col-span-6 ${
                    isImageLeft ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <div className="bg-white rounded-xl p-4 sm:p-6 shadow-[0_6px_28px_rgba(15,23,42,0.08)] border border-[color:var(--site-frame-color)] flex items-center justify-center overflow-hidden">
                    <img
                      src={sec.image}
                      alt={sec.heading}
                      className="w-full max-h-[280px] object-contain mx-auto transition-transform duration-500 hover:scale-[1.02]"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* Text Column */}
                <div
                  className={`lg:col-span-6 space-y-4 ${
                    isImageLeft ? "lg:order-2" : "lg:order-1"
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
                      {isExternalCta ? (
                        <a
                          href={sec.cta_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center rounded-full bg-[#C87A24] hover:bg-[#b56d1f] text-white px-7 py-2 text-xs font-bold shadow-sm transition-colors"
                        >
                          {sec.cta_text}
                        </a>
                      ) : (
                        <Link
                          to={sec.cta_link!}
                          className="inline-flex items-center justify-center rounded-full bg-[#C87A24] hover:bg-[#b56d1f] text-white px-7 py-2 text-xs font-bold shadow-sm transition-colors"
                        >
                          {sec.cta_text}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </main>

      <Footer />
    </div>
  );
}
