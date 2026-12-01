import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Layers } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { solutionService, type CompanySolution, type SolutionDetailBlock } from "@/api/solutionService";
import { homeContentService, type ProductItem } from "@/api/homeContentService";
import { buildDefaultDetailPage, toSolutionSlug } from "@/lib/solutionPageDefaults";

interface NormalizedDetailView {
  title: string;
  heroImage: string;
  breadcrumbParent: string;
  overviewHeading: string;
  overviewIntro: string;
  overviewContinuation: string;
  detailSections: SolutionDetailBlock[];
}

export default function SolutionDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [pageData, setPageData] = useState<NormalizedDetailView | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadData() {
      if (!slug) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const [solResult, homeResult] = await Promise.allSettled([
          solutionService.getBySlug(slug),
          homeContentService.get(),
        ]);

        if (!active) return;

        const homeContent = homeResult.status === "fulfilled" ? homeResult.value : null;
        const productCards: ProductItem[] = Array.isArray(homeContent?.products_items)
          ? homeContent.products_items
          : [];

        const normalizedSlug = toSolutionSlug(slug);
        const matchedCard = productCards.find((card) => {
          const idSlug = card.id ? toSolutionSlug(card.id) : "";
          const titleSlug = toSolutionSlug(card.title);
          const linkSlug = card.link?.startsWith("/solutions/")
            ? toSolutionSlug(card.link.replace("/solutions/", ""))
            : "";
          return (
            idSlug === normalizedSlug ||
            titleSlug === normalizedSlug ||
            linkSlug === normalizedSlug
          );
        });

        const sol: CompanySolution | null =
          solResult.status === "fulfilled" ? solResult.value : null;

        if (matchedCard) {
          const defaults = buildDefaultDetailPage(
            matchedCard.title,
            matchedCard.desc,
            matchedCard.image
          );
          const dp = matchedCard.detail_page || {};
          const sections =
            Array.isArray(dp.detail_sections) && dp.detail_sections.length > 0
              ? dp.detail_sections
              : defaults.detail_sections;

          setPageData({
            title: matchedCard.title,
            heroImage: dp.hero_image || defaults.hero_image,
            breadcrumbParent: dp.breadcrumb_parent || defaults.breadcrumb_parent,
            overviewHeading: dp.overview_heading || defaults.overview_heading,
            overviewIntro: dp.overview_intro || defaults.overview_intro,
            overviewContinuation:
              dp.overview_continuation || defaults.overview_continuation,
            detailSections: sections,
          });
        } else if (sol) {
          const defaults = buildDefaultDetailPage(
            sol.title,
            sol.summary || sol.description,
            sol.image
          );
          const sections =
            Array.isArray(sol.detail_sections) && sol.detail_sections.length > 0
              ? sol.detail_sections
              : defaults.detail_sections;

          setPageData({
            title: sol.title,
            heroImage: sol.hero_image || defaults.hero_image,
            breadcrumbParent:
              sol.breadcrumb_parent || sol.category || defaults.breadcrumb_parent,
            overviewHeading: sol.overview_heading || defaults.overview_heading,
            overviewIntro:
              sol.overview_intro || sol.summary || defaults.overview_intro,
            overviewContinuation:
              sol.overview_continuation ||
              sol.description ||
              defaults.overview_continuation,
            detailSections: sections,
          });
        } else {
          // Graceful fallback if slug matches known home card names when API items are sparse
          const prettyTitle = slug
            .split("-")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          const defaults = buildDefaultDetailPage(prettyTitle);
          setPageData({
            title: prettyTitle,
            heroImage: defaults.hero_image,
            breadcrumbParent: defaults.breadcrumb_parent,
            overviewHeading: defaults.overview_heading,
            overviewIntro: defaults.overview_intro,
            overviewContinuation: defaults.overview_continuation,
            detailSections: defaults.detail_sections,
          });
        }
      } catch (err) {
        console.error("Error loading solution detail:", err);
        setPageData(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    window.scrollTo(0, 0);

    const handleRefresh = () => loadData();
    window.addEventListener("home-content-updated", handleRefresh);
    window.addEventListener("solutions-updated", handleRefresh);
    return () => {
      active = false;
      window.removeEventListener("home-content-updated", handleRefresh);
      window.removeEventListener("solutions-updated", handleRefresh);
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 animate-pulse">
          <div className="w-full h-72 sm:h-96 bg-slate-200" />
          <div className="h-11 bg-emerald-100" />
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14 space-y-6">
            <div className="h-7 w-40 bg-slate-200 rounded mx-auto" />
            <div className="h-24 w-full bg-slate-100 rounded" />
            <div className="h-20 w-full bg-slate-100 rounded" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!pageData) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-24 text-center">
          <Layers size={64} className="mx-auto text-slate-300 mb-4" />
          <h1 className="text-2xl font-bold text-slate-900">
            Solution Architecture Not Found
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            The solution you are looking for might have been moved or updated.
          </p>
          <Link
            to="/solutions"
            className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 bg-[#1B8A1B] text-white font-bold rounded-xl text-xs"
          >
            <ArrowLeft size={14} />
            <span>Back to All Solutions</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col">
      <Helmet>
        <title>{`${pageData.title} | Eon Technology Solutions`}</title>
        <meta name="description" content={pageData.overviewIntro} />
      </Helmet>

      <Header />

      <main className="flex-1 bg-white">
        {/* 1. Full-Width Hero Banner */}
        <section className="w-full h-[240px] sm:h-[330px] lg:h-[400px] relative overflow-hidden bg-[#04160e]">
          <img
            src={pageData.heroImage}
            alt={pageData.title}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/60 via-emerald-950/20 to-black/30" />
        </section>

        {/* 2. Green Chevron Breadcrumb Bar */}
        <div className="w-full bg-white border-b border-slate-200 overflow-x-auto no-scrollbar">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
            <nav
              aria-label="Breadcrumb"
              className="inline-flex items-center text-xs sm:text-[13px] font-semibold whitespace-nowrap"
            >
              <Link
                to="/"
                className="relative z-40 inline-flex items-center bg-[#187A18] hover:bg-[#146814] text-white pl-4 pr-7 py-2 transition-colors"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)",
                }}
              >
                Home
              </Link>

              <Link
                to="/solutions"
                className="relative z-30 -ml-3 inline-flex items-center bg-[#219221] hover:bg-[#1C7F1C] text-white pl-7 pr-7 py-2 transition-colors"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)",
                }}
              >
                Our Solutions
              </Link>

              <span
                className="relative z-20 -ml-3 inline-flex items-center bg-[#29AC29] text-white pl-7 pr-7 py-2"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)",
                }}
              >
                {pageData.breadcrumbParent}
              </span>

              <span
                className="relative z-10 -ml-3 inline-flex items-center bg-[#9ED89E] text-[#14532D] font-bold pl-7 pr-7 py-2"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)",
                }}
              >
                {pageData.title}
              </span>
            </nav>
          </div>
        </div>

        {/* 3. Centered Overview Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-8 sm:pb-12">
          <h1 className="font-['Montserrat',sans-serif] font-semibold text-2xl sm:text-[28px] text-[#1B8A1B] text-center tracking-tight">
            {pageData.overviewHeading}
          </h1>

          {pageData.overviewIntro && (
            <p className="mt-8 text-slate-700 text-sm sm:text-[15px] leading-[1.85] font-normal">
              {pageData.overviewIntro}
            </p>
          )}

          {pageData.overviewContinuation && (
            <p className="mt-5 text-slate-700 text-sm sm:text-[15px] leading-[1.85] font-normal">
              {pageData.overviewContinuation}
            </p>
          )}

          <div className="mt-8 flex justify-center">
            <Link
              to={`/category/${toSolutionSlug(slug || pageData.title)}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B8A1B] hover:bg-[#157015] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-colors"
            >
              <span>Browse {pageData.title} Products</span>
            </Link>
          </div>
        </section>

        {/* 4. Alternating Text & Framed Image Rows */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24 space-y-14 sm:space-y-20">
          {pageData.detailSections.map((sec, idx) => {
            const isImageLeft = idx % 2 === 1;
            return (
              <div
                key={idx}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
              >
                {/* Text Column */}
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
                </div>

                {/* Elevated White Image Frame */}
                <div
                  className={`lg:col-span-6 ${
                    isImageLeft ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <div className="bg-white rounded-xl p-5 sm:p-8 shadow-[0_6px_28px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center justify-center overflow-hidden">
                    <img
                      src={sec.image}
                      alt={sec.heading}
                      className="w-full max-h-[260px] object-contain mx-auto transition-transform duration-500 hover:scale-[1.03]"
                      loading="lazy"
                    />
                  </div>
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
