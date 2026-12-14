import { Seo } from "@/components/Seo";
import { ArrowLeft, ArrowRight, Clock, Layers, Wrench } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { ChevronBreadcrumb } from "./components/ChevronBreadcrumb";
import { useHomeContent } from "@/hooks/useHomeContent";
import type { ServiceItem } from "@/api/homeContentService";
import {
  buildDefaultServiceCenterCardPage,
  toSolutionSlug,
} from "@/lib/solutionPageDefaults";

const FALLBACK_SERVICE_CARDS: ServiceItem[] = [
  {
    id: "component-level-micro-repair",
    slug: "component-level-micro-repair",
    title: "Component-Level Micro Repair",
    desc: "Precision BGA chip rework, motherboard capacitor diagnostics, and power rail restoration.",
    turnaround: "24-48h Priority",
    icon: "Wrench",
  },
  {
    id: "enterprise-surveillance-sla",
    slug: "enterprise-surveillance-sla",
    title: "Enterprise Surveillance SLA",
    desc: "On-site NVR/XVR maintenance, camera calibration, optical cleaning, and firmware compliance.",
    turnaround: "Same-Day Dispatch",
    icon: "ShieldCheck",
  },
  {
    id: "structured-cabling-fiber-splicing",
    slug: "structured-cabling-fiber-splicing",
    title: "Structured Cabling & Fiber Splicing",
    desc: "OTDR testing, core-alignment fusion splicing, and structured rack cabling certification.",
    turnaround: "Scheduled Deployment",
    icon: "Network",
  },
  {
    id: "official-warranty-rma-processing",
    slug: "official-warranty-rma-processing",
    title: "Official Warranty & RMA Processing",
    desc: "Direct manufacturer RMA claim fulfillment, instant DOA replacements, and status tracking.",
    turnaround: "Rapid Exchange",
    icon: "CheckCircle2",
  },
];

export default function ServiceCenterDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { content, loading } = useHomeContent();

  const cards: ServiceItem[] =
    Array.isArray(content?.services_items) && content.services_items.length > 0
      ? content.services_items
      : FALLBACK_SERVICE_CARDS;

  const normalizedSlug = toSolutionSlug(slug || "");
  const matchedCard =
    cards.find((card) => {
      const idSlug = card.id ? toSolutionSlug(card.id) : "";
      const explicitSlug = card.slug ? toSolutionSlug(card.slug) : "";
      const titleSlug = toSolutionSlug(card.title);
      const linkSlug = card.link?.startsWith("/service-center/")
        ? toSolutionSlug(card.link.replace("/service-center/", ""))
        : "";
      return (
        idSlug === normalizedSlug ||
        explicitSlug === normalizedSlug ||
        titleSlug === normalizedSlug ||
        linkSlug === normalizedSlug
      );
    }) ||
    FALLBACK_SERVICE_CARDS.find(
      (c) => toSolutionSlug(c.slug || c.title) === normalizedSlug
    );

  if (loading && !matchedCard) {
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

  if (!matchedCard) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-24 text-center">
          <Layers size={64} className="mx-auto text-slate-300 mb-4" />
          <h1 className="text-2xl font-bold text-slate-900">
            Service Offering Not Found
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            This service center page may have been removed or renamed in Admin.
          </p>
          <Link
            to="/service-center"
            className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 bg-[#C87A24] text-white font-bold rounded-xl text-xs"
          >
            <ArrowLeft size={14} />
            <span>Back to Service Center</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const defaults = buildDefaultServiceCenterCardPage(
    matchedCard.title,
    matchedCard.desc
  );
  const dp = matchedCard.detail_page || {};
  const heroImage = dp.hero_image || defaults.hero_image;
  const breadcrumbParent = dp.breadcrumb_parent || "Service Center";
  const overviewHeading = dp.overview_heading || defaults.overview_heading;
  const overviewIntro = dp.overview_intro || defaults.overview_intro;
  const overviewContinuation =
    dp.overview_continuation || defaults.overview_continuation;
  const detailSections =
    Array.isArray(dp.detail_sections) && dp.detail_sections.length > 0
      ? dp.detail_sections
      : defaults.detail_sections;

  return (
    <div className="min-h-screen bg-white text-slate-800 pb-16 lg:pb-0 flex flex-col">
      <Seo title={`${matchedCard.title} | Authorized Service Center`} description={overviewIntro} />

      <Header />

      <main className="flex-1 bg-white">
        {/* 1. Full-Width Hero Banner */}
        <section className="w-full h-[220px] sm:h-[300px] lg:h-[360px] relative overflow-hidden bg-[#04160e] flex items-center">
          <img loading="lazy" decoding="async"
            src={heroImage}
            alt={matchedCard.title}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#02120a]/90 via-[#042412]/75 to-black/40" />
          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 space-y-3">
            {matchedCard.turnaround && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold uppercase tracking-wider">
                <Clock size={12} />
                <span>{matchedCard.turnaround}</span>
              </span>
            )}
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[40px] font-bold text-white max-w-2xl leading-tight">
              {matchedCard.title}
            </h1>
            <div className="pt-1">
              <Link
                to="/service-center#repair-directory"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C87A24] hover:bg-[#b56d1f] text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all"
              >
                <Wrench size={14} />
                <span>Book Repair / Service Ticket</span>
              </Link>
            </div>
          </div>
        </section>

        <ChevronBreadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: breadcrumbParent, to: "/service-center" },
            { label: matchedCard.title },
          ]}
        />

        {/* 3. Centered Overview */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-6">
          <h2 className="font-display font-semibold text-2xl sm:text-[28px] text-[color:var(--site-heading-color)] text-center tracking-tight">
            {overviewHeading}
          </h2>
          {overviewIntro && (
            <p className="mt-6 text-slate-700 text-sm sm:text-[15px] leading-[1.85] text-center max-w-4xl mx-auto">
              {overviewIntro}
            </p>
          )}
          {overviewContinuation && (
            <p className="mt-4 text-slate-600 text-sm sm:text-[15px] leading-[1.85] text-center max-w-4xl mx-auto">
              {overviewContinuation}
            </p>
          )}
        </section>

        {/* 4. Alternating Detail Sections */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-14 sm:space-y-20">
          {detailSections.map((sec, idx) => {
            const isImageLeft = idx % 2 === 1;
            const targetLink = sec.cta_link?.trim() || "/service-center#repair-directory";
            const buttonLabel = sec.cta_text?.trim() || "Book Service Request";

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
                  <h2 className="font-display font-semibold text-xl sm:text-[26px] leading-snug text-[color:var(--site-heading-color)]">
                    {sec.heading}
                  </h2>
                  <span aria-hidden="true" className="block h-[3px] w-14 rounded-full bg-gradient-to-r from-[color:var(--site-heading-color)] to-[#F4D9A0]" />
                  <p className="pt-1 text-[color:var(--site-text-color)] text-[length:var(--site-text-size)] leading-[1.8] tracking-[0.005em] whitespace-pre-wrap">
                    {sec.description}
                  </p>
                  <div className="pt-2">
                    <Link
                      to={targetLink}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C87A24] hover:bg-[#b56d1f] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-all"
                    >
                      <span>{buttonLabel}</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>

                <div
                  className={`lg:col-span-6 ${
                    isImageLeft ? "lg:order-1" : "lg:order-2"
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
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
