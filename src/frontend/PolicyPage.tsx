import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import {
  FileText,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Header } from "@/frontend/components/Header";
import { Footer } from "@/frontend/components/Footer";
import { MobileBottomNav } from "@/frontend/components/MobileBottomNav";
import { ChevronBreadcrumb } from "@/frontend/components/ChevronBreadcrumb";
import { useStore } from "@/frontend/context/StoreContext";

export type PolicyType = "privacy" | "return-policy" | "terms";

interface PolicySectionBlock {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface PolicyMeta {
  title: string;
  subtitle: string;
  badge: string;
  heroDescription: string;
  icon: typeof ShieldCheck;
  sections: PolicySectionBlock[];
}

const getPolicyConfig = (
  type: PolicyType,
  companyName: string,
  email: string,
  phone: string,
  address: string
): PolicyMeta => {
  if (type === "privacy") {
    return {
      title: "Privacy Policy",
      subtitle: "How We Collect, Protect & Use Customer and Partner Information",
      badge: "DATA PROTECTION & PRIVACY",
      heroDescription: `${companyName} respects the privacy of every retail buyer, channel dealer, system integrator, and service-center visitor across Nepal.`,
      icon: ShieldCheck,
      sections: [
        {
          heading: "1. Information We Collect",
          paragraphs: [
            `When you place an order, register for a channel partner inquiry, submit a service center RMA request, or contact ${companyName}, we collect only the details necessary to fulfill your request and provide warranty support.`,
          ],
          bullets: [
            "Contact details: full name, business/dealer name, email address, phone number, and delivery/billing address.",
            "Order & product details: purchased items, serial numbers, invoice references, and payment confirmation status.",
            "Service & RMA records: diagnostic notes, device serial numbers, uploaded issue media, and repair status updates.",
          ],
        },
        {
          heading: "2. How We Use Your Information",
          paragraphs: [
            "Your information is used strictly to process hardware orders, verify manufacturer warranties, communicate dispatch or service center status, and respond to B2B or retail support inquiries.",
          ],
        },
        {
          heading: "3. Warranty Verification & Third-Party Sharing",
          paragraphs: [
            `${companyName} does not sell or rent personal customer data. Information is shared only with authorized logistics couriers for delivery and official brand warranty principals (such as Dahua, CP Plus, Acer, Lenovo, Ant Esports, Intex, and Bestor) when required for serial-number RMA validation.`,
          ],
        },
        {
          heading: "4. Data Security & Cookies",
          paragraphs: [
            "We apply industry-standard transport security and role-based administrative controls. Essential browser storage is used strictly for shopping cart state, authentication sessions, and order tracking preferences.",
          ],
        },
        {
          heading: "5. Privacy Requests & Contact",
          paragraphs: [
            `To update, export, or request deletion of your stored contact or order records, contact our support desk at ${email} or ${phone} (${address}).`,
          ],
        },
      ],
    };
  }

  if (type === "return-policy") {
    return {
      title: "Return Policy",
      subtitle: "Returns, DOA Replacements & Authorized Manufacturer RMA Guidelines",
      badge: "RETURNS & WARRANTY RMA",
      heroDescription: `${companyName} backs all distributed IT, networking, security surveillance, and computer hardware with official manufacturer warranty and transparent return handling.`,
      icon: RotateCcw,
      sections: [
        {
          heading: "1. Return & Dead-on-Arrival (DOA) Eligibility",
          paragraphs: [
            "Products supplied by us may be returned or exchanged within 7 calendar days of delivery if found Dead on Arrival (DOA), damaged in transit, or materially different from the confirmed order specification.",
          ],
          bullets: [
            "Item must include original retail packaging, inner inserts, manuals, cables, and accessories.",
            "Manufacturer serial number, hologram seal, and barcode stickers must remain intact and legible.",
            "Original purchase invoice or dispatch reference number is required for all return & RMA claims.",
          ],
        },
        {
          heading: "2. Non-Returnable & Warranty-Excluded Conditions",
          paragraphs: [
            "To maintain official brand compliance across Nepal's channel network, items cannot be accepted for return under the following conditions:",
          ],
          bullets: [
            "Physical damage, burnt components, liquid spills, cracked panels, or unauthorized third-party repair attempts.",
            "Missing or tampered warranty/serial stickers, or accessories separated from bundled kits.",
            "Software licenses, opened consumables, or custom-cut networking/fiber cables unless defective upon inspection.",
          ],
        },
        {
          heading: "3. Authorized Service Center & RMA Replacement",
          paragraphs: [
            "Items showing hardware faults beyond the initial 7-day DOA window are covered under their respective manufacturer warranty period and serviced through our Authorized Service Center with original spare parts.",
          ],
        },
        {
          heading: "4. Inspection & Refund / Replacement Timeline",
          paragraphs: [
            "Once received at our Kathmandu facility, technical verification typically completes within 2–3 business days. Approved replacements are dispatched promptly, or refunds are processed back to the original payment method within 5–7 business days.",
          ],
        },
        {
          heading: "5. Need to Start a Return or Service Request?",
          paragraphs: [
            `Submit your request online through our Authorized Service Center portal or contact us directly at ${email} | ${phone} (${address}).`,
          ],
        },
      ],
    };
  }

  return {
    title: "Terms & Conditions",
    subtitle: "Terms of Sale, Channel Distribution & Website Usage",
    badge: "LEGAL & TERMS",
    heroDescription: `By browsing, ordering, or partnering with ${companyName}, you agree to the following terms governing product sales, official warranties, and service engagements.`,
    icon: FileText,
    sections: [
      {
        heading: "1. Scope & Eligibility",
        paragraphs: [
          `These Terms & Conditions apply to all visitors, retail customers, corporate buyers, and channel dealers transacting with ${companyName} through our storefront or authorized sales representatives.`,
        ],
      },
      {
        heading: "2. Genuine Hardware & Official Warranties",
        paragraphs: [
          "All IT hardware, laptops, storage devices, networking gear, gaming components, and surveillance equipment sold through our official portal are 100% genuine and carry manufacturer-backed warranty coverage subject to brand terms.",
        ],
      },
      {
        heading: "3. Pricing, Taxes & Order Confirmation",
        paragraphs: [
          "Listed prices are stated in Nepalese Rupees (NPR) unless otherwise noted and remain subject to VAT/regulatory adjustments or stock availability. An order is confirmed once verified by our sales desk or payment confirmation is recorded.",
        ],
      },
      {
        heading: "4. Delivery, Inspection & Risk of Loss",
        paragraphs: [
          "Dispatch timelines vary by Kathmandu Valley and nationwide provincial courier schedules. Customers and dealers should inspect outer seals and quantities upon delivery and report transit discrepancies within 24 hours.",
        ],
      },
      {
        heading: "5. Intellectual Property & Acceptable Use",
        paragraphs: [
          "Brand logos, product imagery, datasheets, and trademarks remain the property of their respective manufacturers and owners. Automated scraping, unauthorized resale misrepresentation, or misuse of portal endpoints is prohibited.",
        ],
      },
      {
        heading: "6. Governing Law & Contact",
        paragraphs: [
          `These terms are governed by the applicable laws of Nepal under Kathmandu jurisdiction. Questions may be directed to ${email} or ${phone} (${address}).`,
        ],
      },
    ],
  };
};

export default function PolicyPage({ policyType }: { policyType: PolicyType }) {
  const { company } = useStore();
  const footer = company?.footer_settings;

  const companyName = footer?.company_name || company?.name || "Eon Technology Pvt. Ltd.";
  const email = footer?.email || company?.email || "info@eontechnology.com";
  const phone = footer?.phone || company?.phone || "9841911857 | 9801492210";
  const address = company?.address || "Ganabahal, Kathmandu, Nepal";

  const config = getPolicyConfig(policyType, companyName, email, phone, address);
  const Icon = config.icon;

  const customOverride =
    policyType === "privacy"
      ? footer?.privacy_policy_content
      : policyType === "return-policy"
      ? footer?.return_policy_content
      : footer?.terms_content;

  const policyLinks: { type: PolicyType; label: string; to: string }[] = [
    { type: "privacy", label: "Privacy Policy", to: "/privacy" },
    { type: "return-policy", label: "Return Policy", to: "/return-policy" },
    { type: "terms", label: "Terms & Conditions", to: "/terms" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-16 lg:pb-0">
      <Helmet>
        <title>{`${config.title} | ${companyName}`}</title>
        <meta name="description" content={config.heroDescription} />
      </Helmet>

      <Header />

      <main className="flex-1">
        <ChevronBreadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Policies" },
            { label: config.title },
          ]}
        />

        {/* Hero Header */}
        <section className="bg-gradient-to-br from-slate-900 via-[#0d2418] to-slate-900 text-white py-12 sm:py-16 border-b border-border/40">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-bold uppercase tracking-widest">
              <Icon size={14} />
              <span>{config.badge}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight">
              {config.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
              {config.heroDescription}
            </p>

            {/* Quick Policy Switcher */}
            <div className="flex flex-wrap gap-2 pt-2">
              {policyLinks.map((p) => (
                <Link
                  key={p.type}
                  to={p.to}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                    policyType === p.type
                      ? "bg-[#C87A24] border-[#C87A24] text-white shadow-md"
                      : "bg-white/10 border-white/15 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  {p.label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Policy Body */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
          {customOverride && customOverride.trim() ? (
            <div className="bg-card border border-border rounded-2xl p-6 sm:p-10 shadow-sm space-y-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                {config.subtitle}
              </h2>
              <div className="text-sm sm:text-[15px] text-muted-foreground leading-relaxed whitespace-pre-line">
                {customOverride}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {config.sections.map((sec, idx) => (
                <article
                  key={idx}
                  className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xs space-y-3.5"
                >
                  <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">
                    {sec.heading}
                  </h2>
                  {sec.paragraphs.map((para, pIdx) => (
                    <p
                      key={pIdx}
                      className="text-sm sm:text-[15px] text-muted-foreground leading-relaxed"
                    >
                      {para}
                    </p>
                  ))}
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground pt-1">
                      {sec.bullets.map((b, bIdx) => (
                        <li key={bIdx} className="leading-relaxed">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}

          {/* Support / Quick Links Card */}
          <div className="rounded-2xl bg-accent/40 border border-border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h3 className="font-display text-base sm:text-lg font-bold text-foreground">
                Questions or Warranty Support?
              </h3>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} className="text-primary" />
                  {address}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={14} className="text-primary" />
                  {phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={14} className="text-primary" />
                  {email}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/service-center"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors"
              >
                <span>Service Center</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-card border border-border text-foreground text-xs font-bold hover:bg-accent transition-colors"
              >
                <span>About Us</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
