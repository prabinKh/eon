import { Seo } from "@/components/Seo";
import { Header } from "@/frontend/components/Header";
import { Footer } from "@/frontend/components/Footer";
import { MobileBottomNav } from "@/frontend/components/MobileBottomNav";
import { HeroSection } from "@/frontend/components/HeroSection";
import { HeroQuickCards } from "@/frontend/components/HeroQuickCards";
import { AboutSection } from "@/frontend/components/AboutSection";
import { LegacySection } from "@/frontend/components/LegacySection";
import { WhyChooseUsSection } from "@/frontend/components/WhyChooseUsSection";
import { SolutionsShowcaseSection } from "@/frontend/components/SolutionsShowcaseSection";
import { ServicesSection } from "@/frontend/components/ServicesSection";
import { ImpactCountersSection } from "@/frontend/components/ImpactCountersSection";
import { BrandStrip } from "@/frontend/components/BrandStrip";
import OfferBanner from "@/frontend/components/OfferBanner";
import { useStore } from "@/frontend/context/StoreContext";

const Index = () => {
  const { company } = useStore();
  const companyName = company?.name || "Eon Technology";

  return (
    <div className="min-h-screen bg-background pb-16 lg:pb-0 flex flex-col">
      <Seo
        title={`${companyName} | Nepal’s Leading ICT & Consumer Electronic Distributor`}
        description={`Genuine technology for Nepal. ${companyName}, a Golchha Organization company and authorized Dahua distributor, supplies surveillance, networking, storage, laptops and POS systems with local warranty and service.`}
        image={company?.logo || "/eontechnology-logo.png"}
        path="/"
        jsonLd={[
          {
            "@type": "Organization",
            name: companyName,
            url: `${window.location.origin}/`,
            logo: company?.logo || `${window.location.origin}/eontechnology-logo.png`,
            description: "Nepal’s Leading ICT & Consumer Electronic Distributor and Infrastructure Provider.",
          },
          {
            "@type": "WebSite",
            name: companyName,
            url: `${window.location.origin}/`,
            potentialAction: {
              "@type": "SearchAction",
              target: { "@type": "EntryPoint", urlTemplate: `${window.location.origin}/search?q={search_term_string}` },
              "query-input": "required name=search_term_string",
            },
          },
        ]}
      />

      {/* Main Header / Navigation */}
      <Header />

      <main className="flex-1 relative">
        {/* 1. Hero Banner (Pinned background that stays behind as page scrolls up) */}
        <div className="sticky top-14 sm:top-16 z-0">
          <HeroSection />
        </div>

        {/* Lower Home Sections Scroll Up Over Hero Background */}
        <div className="relative z-10 bg-background rounded-t-[24px] sm:rounded-t-[32px] border-t border-border/40 shadow-[0_-20px_50px_-12px_rgba(15,23,42,0.16)]">
          {/* 2. Floating Quick Cards */}
          <HeroQuickCards />

          {/* 3. Special Offer Banner (if configured) */}
          <OfferBanner />

          {/* 4. Products & Solutions Showcase (Neoteric Split Layout) */}
          <SolutionsShowcaseSection />

          {/* 5. Corporate About Us / Brand Foundation */}
          <AboutSection />

          {/* 5b. Golchha Organization / Century Legacy Banner */}
          <LegacySection />

          {/* 6. Why Choose Us? (Engineering & Distribution Excellence) */}
          <WhyChooseUsSection />

          {/* 7. Authorized Technical Services */}
          <ServicesSection />

          {/* 8. Live Numbers & Impact Counters */}
          <ImpactCountersSection />

          {/* 9. Authorized Global Brand Ecosystem */}
          <BrandStrip />
        </div>
      </main>

      {/* Footer & Mobile Bottom Bar */}
      <Footer />
      <MobileBottomNav />
    </div>
  );
};

export default Index;
