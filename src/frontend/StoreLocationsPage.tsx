import { useRef } from "react";
import { Link } from "react-router-dom";
import { useGSAPReveal } from "@/hooks/useGSAP";
import { Header } from "@/frontend/components/Header";
import { Seo } from "@/components/Seo";
import { Footer } from "@/frontend/components/Footer";
import { MobileBottomNav } from "@/frontend/components/MobileBottomNav";
import { ChevronBreadcrumb } from "@/frontend/components/ChevronBreadcrumb";
import { MapPin, Phone, Clock, Mail, ArrowRight } from "lucide-react";
import { useStore } from "@/frontend/context/StoreContext";

const StoreLocationsPage = () => {
  const { company } = useStore();
  const containerRef = useRef<HTMLDivElement>(null);
  useGSAPReveal(containerRef, ".gsap-reveal", { opacity: 0, y: 30, duration: 0.8, stagger: 0.1 });

  const footer = company?.footer_settings;
  const companyName = footer?.company_name || company?.name || "Eon Technology Pvt. Ltd.";
  const email = footer?.email || company?.email || "info@eontechnology.com";
  const dbLocations = company?.store_locations?.filter((l) => l.is_active) || [];
  const locations =
    dbLocations.length > 0
      ? dbLocations
      : [
          {
            id: "default-head-office",
            name: `${companyName} — Head Office & Showroom`,
            address: company?.address || "Ganabahal, Kathmandu, Nepal",
            phone: footer?.phone || company?.phone || "9841911857 | 9801492210",
            is_active: true,
            order: 1,
          },
        ];

  const hours = footer
    ? `${footer.opening_hours_weekday} | ${footer.opening_hours_weekend}`
    : "Sun-Fri: 10AM-7:30PM";

  return (
    <div className="min-h-screen bg-background flex flex-col pb-16 lg:pb-0" ref={containerRef}>
      <Seo title={footer?.location_title || "Our Store Locations"} description={`Find ${companyName} showrooms and service points – addresses, opening hours and directions.`} />

      <Header />

      <main className="flex-1">
        <ChevronBreadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Customer Service" },
            { label: "Store Locations" },
          ]}
        />

        <div className="neo-container py-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 gsap-reveal">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-primary block mb-1.5">
                Customer Service
              </span>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-foreground">
                {footer?.location_title || "Our Store Locations"}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/service-center"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent/80 border border-border text-xs font-bold"
              >
                <span>Authorized Service Center</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold"
              >
                <span>About Us</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {locations.map((loc, i) => (
              <div
                key={loc.id || i}
                className="p-6 bg-card border border-border rounded-2xl space-y-4 gsap-reveal hover:border-primary/50 transition-colors shadow-sm"
              >
                <h2 className="font-display font-semibold text-lg text-foreground">{loc.name}</h2>
                <div className="space-y-2.5 text-sm text-muted-foreground">
                  <div className="flex items-start gap-2.5">
                    <MapPin size={18} className="mt-0.5 shrink-0 text-primary" />
                    <span className="leading-relaxed">{loc.address}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone size={18} className="shrink-0 text-primary" />
                    <span className="font-mono">{loc.phone}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail size={18} className="shrink-0 text-primary" />
                    <span>{email}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock size={18} className="shrink-0 text-primary" />
                    <span>{hours}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
};

export default StoreLocationsPage;
