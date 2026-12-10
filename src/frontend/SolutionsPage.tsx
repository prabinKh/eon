import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ShieldCheck,
  Network,
  Gamepad2,
  Monitor,
  Laptop,
  Server,
  ArrowRight,
  CheckCircle2,
  Building2,
  Search,
  Layers,
  Send,
  Handshake,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { ChevronBreadcrumb } from "./components/ChevronBreadcrumb";
import { solutionService, type CompanySolution } from "@/api/solutionService";
import { useHomeContent } from "@/hooks/useHomeContent";
import axiosInstance from "@/api/axiosConfig";
import {
  DEFAULT_CHANNEL_PARTNER_CONFIG,
  DEFAULT_SOLUTION_HERO_IMAGE,
  toSolutionSlug,
} from "@/lib/solutionPageDefaults";

const ICON_MAP: Record<string, React.ElementType> = {
  ShieldCheck,
  Network,
  Gamepad2,
  Monitor,
  Laptop,
  Server,
  Layers,
  Building2,
};

interface UnifiedSolutionCard {
  key: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  tagline?: string;
  image: string;
  icon?: string;
  features?: string[];
  target_industries?: string[];
  href: string;
}

export default function SolutionsPage() {
  const { content: homeContent, loading: homeLoading } = useHomeContent();
  const [companySolutions, setCompanySolutions] = useState<CompanySolution[]>([]);
  const [loadingSolutions, setLoadingSolutions] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Partner onboarding form
  const [partnerForm, setPartnerForm] = useState({
    companyName: "",
    contactName: "",
    phone: "",
    email: "",
    city: "",
    focusArea: "IT, Storage & Peripherals",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSolutions() {
      setLoadingSolutions(true);
      try {
        const data = await solutionService.getAll();
        if (active) setCompanySolutions(data);
      } catch (err) {
        console.error("Failed to load solutions:", err);
      } finally {
        if (active) setLoadingSolutions(false);
      }
    }
    loadSolutions();
    return () => {
      active = false;
    };
  }, []);

  const cfg = useMemo(() => {
    const raw = homeContent?.channel_partner_page || {};
    return {
      hero_badge: raw.hero_badge || DEFAULT_CHANNEL_PARTNER_CONFIG.hero_badge,
      hero_title: raw.hero_title || DEFAULT_CHANNEL_PARTNER_CONFIG.hero_title,
      hero_description:
        raw.hero_description || DEFAULT_CHANNEL_PARTNER_CONFIG.hero_description,
      hero_cta_text:
        raw.hero_cta_text || DEFAULT_CHANNEL_PARTNER_CONFIG.hero_cta_text,
      solutions_heading:
        raw.solutions_heading || DEFAULT_CHANNEL_PARTNER_CONFIG.solutions_heading,
      solutions_subheading:
        raw.solutions_subheading ||
        DEFAULT_CHANNEL_PARTNER_CONFIG.solutions_subheading,
      benefits:
        Array.isArray(raw.benefits) && raw.benefits.length > 0
          ? raw.benefits
          : DEFAULT_CHANNEL_PARTNER_CONFIG.benefits,
      form_badge: raw.form_badge || DEFAULT_CHANNEL_PARTNER_CONFIG.form_badge,
      form_heading:
        raw.form_heading || DEFAULT_CHANNEL_PARTNER_CONFIG.form_heading,
      form_description:
        raw.form_description || DEFAULT_CHANNEL_PARTNER_CONFIG.form_description,
    };
  }, [homeContent]);

  // Combine Company Solutions + Enterprise IT Solutions (Home products_items) without duplicate slugs
  const unifiedSolutions = useMemo<UnifiedSolutionCard[]>(() => {
    const map = new Map<string, UnifiedSolutionCard>();

    // 1. Add Enterprise IT Solutions from HomePageContent
    const homeItems = Array.isArray(homeContent?.products_items)
      ? homeContent.products_items
      : [];
    homeItems.forEach((item, idx) => {
      const slug = toSolutionSlug(item.id || item.title);
      map.set(slug, {
        key: `home-${slug}-${idx}`,
        title: item.title,
        slug,
        category: item.detail_page?.breadcrumb_parent || "Enterprise IT Solutions",
        summary: item.desc,
        image:
          item.image ||
          item.detail_page?.hero_image ||
          DEFAULT_SOLUTION_HERO_IMAGE,
        icon: "Server",
        href: `/solutions/${slug}`,
      });
    });

    // 2. Add/merge Company Solutions from /store/solutions/
    companySolutions.forEach((sol) => {
      const slug = toSolutionSlug(sol.slug || sol.title);
      map.set(slug, {
        key: `sol-${sol.id}`,
        title: sol.title,
        slug,
        category: sol.category || "Company Solutions",
        summary: sol.summary || sol.description || "",
        tagline: sol.tagline,
        image:
          sol.image ||
          sol.hero_image ||
          "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=900&q=80",
        icon: sol.icon,
        features: sol.features,
        target_industries: sol.target_industries,
        href: `/solutions/${sol.slug || slug}`,
      });
    });

    return Array.from(map.values());
  }, [homeContent, companySolutions]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    unifiedSolutions.forEach((s) => {
      if (s.category) cats.add(s.category);
    });
    return ["all", ...Array.from(cats)];
  }, [unifiedSolutions]);

  const filteredSolutions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return unifiedSolutions.filter((sol) => {
      const matchesCat =
        selectedCategory === "all" ||
        sol.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesQuery =
        !q ||
        sol.title.toLowerCase().includes(q) ||
        sol.summary.toLowerCase().includes(q) ||
        (sol.tagline && sol.tagline.toLowerCase().includes(q)) ||
        (sol.target_industries &&
          sol.target_industries.some((ind) => ind.toLowerCase().includes(q)));
      return matchesCat && matchesQuery;
    });
  }, [unifiedSolutions, selectedCategory, searchQuery]);

  const handlePartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !partnerForm.companyName.trim() ||
      !partnerForm.contactName.trim() ||
      !partnerForm.phone.trim() ||
      !partnerForm.email.trim()
    ) {
      toast.error("Please fill in Company Name, Contact Name, Phone, and Email.");
      return;
    }

    setSubmitting(true);
    try {
      await axiosInstance.post("/admin/messages/", {
        name: `${partnerForm.contactName} (${partnerForm.companyName})`,
        email: partnerForm.email,
        phone: partnerForm.phone,
        subject: `[Channel Partner Application] ${partnerForm.companyName} - ${partnerForm.focusArea}`,
        message: [
          `Business / Dealership: ${partnerForm.companyName}`,
          `Contact Person: ${partnerForm.contactName}`,
          `Phone: ${partnerForm.phone}`,
          `City / Region: ${partnerForm.city || "Nepal"}`,
          `Primary Product Focus: ${partnerForm.focusArea}`,
          `Additional Details: ${partnerForm.message || "Interested in becoming an authorized EON Channel Partner."}`,
        ].join("\n"),
      });
      toast.success("Channel Partner application submitted! Our onboarding team will contact you shortly.");
      setSubmitted(true);
      setPartnerForm({
        companyName: "",
        contactName: "",
        phone: "",
        email: "",
        city: "",
        focusArea: "IT, Storage & Peripherals",
        message: "",
      });
    } catch (err) {
      console.error("Partner submit failed:", err);
      toast.error("Could not submit application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToForm = () => {
    const el = document.getElementById("channel-partner-form");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const isLoading = homeLoading && loadingSolutions && unifiedSolutions.length === 0;

  return (
    <div className="min-h-screen bg-white text-slate-900 pb-16 lg:pb-0 flex flex-col">
      <Helmet>
        <title>{`${cfg.hero_title} | EON Technology Pvt. Ltd.`}</title>
        <meta name="description" content={cfg.hero_description} />
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* 1. Channel Partner Hero Banner */}
        <section className="relative overflow-hidden bg-[#041D0D] text-white py-14 sm:py-20">
          <img loading="lazy" decoding="async"
            src={DEFAULT_SOLUTION_HERO_IMAGE}
            alt={cfg.hero_title}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#021409]/95 via-[#052916]/85 to-[#06381A]/75" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="max-w-3xl space-y-5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold uppercase tracking-[0.18em]">
                <Handshake size={14} />
                <span>{cfg.hero_badge}</span>
              </span>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white">
                {cfg.hero_title}
              </h1>

              <p className="text-sm sm:text-base text-emerald-50/90 leading-relaxed max-w-2xl">
                {cfg.hero_description}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C87A24] hover:bg-[#b56d1f] text-white text-xs sm:text-sm font-bold uppercase tracking-wider shadow-lg transition-all"
                >
                  <span>{cfg.hero_cta_text}</span>
                  <ArrowRight size={15} />
                </button>
                <Link
                  to="/category/all"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-all"
                >
                  <span>Browse Full Catalog</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <ChevronBreadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Channel Partner & Solutions" },
          ]}
        />

        {/* 3. Channel Partner Benefits Grid */}
        <section className="bg-slate-50/70 border-b border-slate-200 py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {cfg.benefits.map((b, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-100 border border-slate-300 shadow-xs space-y-2"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#C87A24] flex items-center justify-center font-bold">
                    <CheckCircle2 size={18} />
                  </div>
                  <h2 className="text-sm font-bold text-slate-900">{b.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{b.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Best Enterprise IT & Hardware Solutions Showcase */}
        <section className="py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  {cfg.solutions_heading}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {cfg.solutions_subheading}
                </p>
              </div>

              <div className="relative w-full lg:w-80">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search solutions (e.g. Storage, NVMe)..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#C87A24] focus:bg-white text-xs sm:text-sm outline-none transition-all"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shrink-0 transition-all ${
                      isSelected
                        ? "bg-[#C87A24] text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200"
                    }`}
                  >
                    {cat === "all" ? `All Solutions (${unifiedSolutions.length})` : cat}
                  </button>
                );
              })}
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="h-80 rounded-2xl bg-slate-100 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredSolutions.length === 0 ? (
              <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-8">
                <Layers size={44} className="mx-auto text-slate-300 mb-3" />
                <h3 className="text-base font-bold text-slate-800">
                  No Matching Solutions Found
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try clearing your search or selecting All Solutions.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="mt-4 px-4 py-2 bg-[#C87A24] text-white rounded-xl text-xs font-bold"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredSolutions.map((solution) => {
                  const IconComponent =
                    (solution.icon && ICON_MAP[solution.icon]) || ShieldCheck;
                  return (
                    <article
                      key={solution.key}
                      className="group flex flex-col bg-white border border-slate-200 hover:border-[#C87A24]/50 rounded-2xl overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300"
                    >
                      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                        <img
                          src={solution.image}
                          alt={solution.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                        <div className="absolute top-3.5 left-3.5">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#C87A24] text-white">
                            {solution.category}
                          </span>
                        </div>
                        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-white/95 text-[#C87A24] flex items-center justify-center shrink-0 shadow-sm">
                            <IconComponent size={18} />
                          </div>
                          <h3 className="text-base font-bold text-white leading-snug drop-shadow-xs">
                            {solution.title}
                          </h3>
                        </div>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-2.5">
                          {solution.tagline && (
                            <p className="text-xs font-semibold text-[#C87A24] line-clamp-1">
                              {solution.tagline}
                            </p>
                          )}
                          <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed line-clamp-3">
                            {solution.summary}
                          </p>
                          {solution.features && solution.features.length > 0 && (
                            <div className="pt-1 space-y-1">
                              {solution.features.slice(0, 2).map((feat, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-start gap-1.5 text-[11.5px] text-slate-700"
                                >
                                  <CheckCircle2
                                    size={13}
                                    className="text-[#C87A24] mt-0.5 shrink-0"
                                  />
                                  <span className="line-clamp-1">{feat}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                          <Link
                            to={solution.href}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C87A24] hover:gap-2 transition-all"
                          >
                            <span>View Solution &amp; Products</span>
                            <ArrowRight size={14} />
                          </Link>
                          <button
                            type="button"
                            onClick={scrollToForm}
                            className="text-[11px] font-semibold text-slate-500 hover:text-[#C87A24]"
                          >
                            Partner Inquiry
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 5. Interactive "Become an EON Channel Partner" Application Section */}
        <section
          id="channel-partner-form"
          className="py-14 sm:py-20 bg-slate-50 border-t border-slate-200"
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-6 sm:p-10 space-y-8">
              <div className="text-center max-w-2xl mx-auto space-y-2.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87A24]">
                  {cfg.form_badge}
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  {cfg.form_heading}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {cfg.form_description}
                </p>
              </div>

              {submitted ? (
                <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                  <CheckCircle2 size={42} className="mx-auto text-[#C87A24]" />
                  <h3 className="text-lg font-bold text-slate-900">
                    Channel Partner Request Received!
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                    Thank you for applying to join EON Technology Pvt. Ltd.&apos;s authorized partner network. Our B2B desk will contact you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-5 py-2 rounded-xl bg-[#C87A24] text-white text-xs font-bold"
                  >
                    Submit Another Application
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePartnerSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Company / Dealership Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={partnerForm.companyName}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, companyName: e.target.value })
                        }
                        placeholder="e.g. Everest IT Solutions Pvt. Ltd."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:border-[#C87A24] outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Contact Person Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={partnerForm.contactName}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, contactName: e.target.value })
                        }
                        placeholder="Full name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:border-[#C87A24] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={partnerForm.phone}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, phone: e.target.value })
                        }
                        placeholder="+977 98..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:border-[#C87A24] outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Business Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={partnerForm.email}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, email: e.target.value })
                        }
                        placeholder="sales@company.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:border-[#C87A24] outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        City / Province
                      </label>
                      <input
                        type="text"
                        value={partnerForm.city}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, city: e.target.value })
                        }
                        placeholder="e.g. Kathmandu, Pokhara, Biratnagar"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:border-[#C87A24] outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Primary Product Interest
                    </label>
                    <select
                      value={partnerForm.focusArea}
                      onChange={(e) =>
                        setPartnerForm({ ...partnerForm, focusArea: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium focus:border-[#C87A24] outline-none"
                    >
                      <option value="IT, Storage & Peripherals">IT, Storage &amp; Peripherals</option>
                      <option value="Surveillance & CCTV Security">Surveillance &amp; CCTV Security</option>
                      <option value="Enterprise Networking & PoE">Enterprise Networking &amp; PoE</option>
                      <option value="Gaming, Monitors & Workstations">Gaming, Monitors &amp; Workstations</option>
                      <option value="POS & Commercial Systems">POS &amp; Commercial Systems</option>
                      <option value="Full Multi-Brand Dealership">Full Multi-Brand Dealership</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Business Profile / Requirements
                    </label>
                    <textarea
                      rows={3}
                      value={partnerForm.message}
                      onChange={(e) =>
                        setPartnerForm({ ...partnerForm, message: e.target.value })
                      }
                      placeholder="Tell us about your retail outlet, enterprise integration projects, or monthly volume requirements..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:border-[#C87A24] outline-none"
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-[11px] text-slate-500">
                      Direct channel support: +977 9841911857 / 9801492210
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#C87A24] hover:bg-[#b56d1f] text-white text-xs sm:text-sm font-bold shadow-md disabled:opacity-50 transition-all"
                    >
                      <Send size={15} />
                      <span>
                        {submitting ? "Submitting..." : "Submit Partner Application"}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
