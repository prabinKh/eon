import { Link, useLocation } from "react-router-dom";
import { useEffect, useRef } from "react";
import { useGSAPReveal } from "@/hooks/useGSAP";
import { Header } from "@/frontend/components/Header";
import { Seo } from "@/components/Seo";
import { Footer } from "@/frontend/components/Footer";
import { MobileBottomNav } from "@/frontend/components/MobileBottomNav";

const NotFound = () => {
  const location = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  useGSAPReveal(containerRef, ".gsap-reveal", { opacity: 0, scale: 0.9, duration: 0.8, stagger: 0.1 });

  return (
    <div className="min-h-screen flex flex-col bg-muted pb-16 lg:pb-0" ref={containerRef}>
      <Seo title="Page Not Found" noindex />
      <Header />
      <main className="flex-1 flex items-center justify-center py-20 px-4">
        <div className="text-center gsap-reveal">
          <h1 className="mb-4 text-6xl font-display font-bold text-primary">404</h1>
          <p className="mb-6 text-xl text-muted-foreground font-display">Oops! Page not found</p>
          <Link to="/" className="btn-primary inline-flex">
            Return to Home
          </Link>
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
};

export default NotFound;
