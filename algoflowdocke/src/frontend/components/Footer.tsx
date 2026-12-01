import { Link } from "react-router-dom";
import { Mail, MapPin, Phone, Facebook, Twitter, Instagram, Youtube, Linkedin } from "lucide-react";
import { useRef } from "react";
import { useGSAPReveal } from "@/hooks/useGSAP";
import { useStore } from "@/frontend/context/StoreContext";

export const Footer = () => {
  const { company } = useStore();
  const footerRef = useRef<HTMLElement>(null);
  
  useGSAPReveal(footerRef, ".gsap-reveal", { opacity: 0, y: 30, duration: 0.8, stagger: 0.1 });

  const footer = company?.footer_settings;

  const displayEmail = footer?.email || company?.email || 'info@eontechnology.com';
  const showInformation = footer?.show_information ?? true;
  const showPolicies = footer?.show_policies ?? true;
  const showCustomerService = footer?.show_customer_service ?? true;

  const socialLinks = [
    { icon: Facebook, url: footer?.facebook_url, brand: 'facebook' },
    { icon: Twitter, url: footer?.twitter_url, brand: 'twitter' },
    { icon: Instagram, url: footer?.instagram_url, brand: 'instagram' },
    { icon: Youtube, url: footer?.youtube_url, brand: 'youtube' },
    { icon: Linkedin, url: footer?.linkedin_url, brand: 'linkedin' },
  ].filter(s => s.url);

  return (
    <footer ref={footerRef} className="w-full bg-card border-t border-border text-muted-foreground">
      <div className="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-10 sm:py-14">
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12 w-full">
          {/* Brand */}
          <div className="col-span-2 sm:col-span-1 gsap-reveal space-y-4">
            <Link to="/" className="inline-block py-1">
              <img
                src={company?.logo || "/eontechnology-logo.png"}
                alt="Eon Technology Pvt. Ltd."
                className="w-44 h-auto object-contain"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== `${window.location.origin}/eontechnology-logo.png`) {
                    target.src = "/eontechnology-logo.png";
                  }
                }}
              />
            </Link>
            
            <p className="text-xs font-semibold text-foreground/90 uppercase tracking-wider">
              One Trusted Partner for IT, Security & Business Solutions.
            </p>

            <div className="flex flex-wrap gap-1 text-[10px] font-black uppercase tracking-widest text-primary pt-1">
              <span>IT</span>
              <span>•</span>
              <span>Security</span>
              <span>•</span>
              <span>Networking</span>
              <span>•</span>
              <span>Audio</span>
            </div>

            <div className="space-y-2.5 text-xs text-muted-foreground pt-1">
              <div className="flex items-start gap-2">
                <MapPin size={14} className="shrink-0 text-primary mt-0.5" />
                <span>Ganabahal, Kathmandu, Nepal</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone size={14} className="shrink-0 text-primary" />
                <span>9841911857 | 9801492210</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={14} className="shrink-0 text-primary" />
                <span>{displayEmail}</span>
              </div>
            </div>

            {socialLinks.length > 0 && (
              <div className="flex items-center gap-4 mt-6">
                {socialLinks.map((social, i) => (
                  <a 
                    key={i} 
                    href={social.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-all"
                  >
                    <social.icon size={16} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Information */}
          {showInformation && (
            <div className="gsap-reveal">
              <h3 className="text-sm sm:text-base font-semibold uppercase tracking-wider text-foreground mb-3 sm:mb-4">Information</h3>
              <ul className="space-y-3 text-sm sm:text-base">
                <li><Link to="/blog" className="hover:text-foreground transition-colors">Blog</Link></li>
                <li><Link to="/about" className="hover:text-foreground transition-colors">About Us</Link></li>
                <li><Link to="/contact" className="hover:text-foreground transition-colors">Contact Us</Link></li>
              </ul>
            </div>
          )}

          {/* Policies */}
          {showPolicies && (
            <div className="gsap-reveal">
              <h3 className="text-sm sm:text-base font-semibold uppercase tracking-wider text-foreground mb-3 sm:mb-4">Policies</h3>
              <ul className="space-y-3 text-sm sm:text-base">
                <li><Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
                <li><Link to="/return-policy" className="hover:text-foreground transition-colors">Return Policy</Link></li>
                <li><Link to="/terms" className="hover:text-foreground transition-colors">Terms & Conditions</Link></li>
              </ul>
            </div>
          )}

          {/* Customer Service */}
          {showCustomerService && (
            <div className="gsap-reveal">
              <h3 className="text-sm sm:text-base font-semibold uppercase tracking-wider text-foreground mb-3 sm:mb-4">Customer Service</h3>
              <ul className="space-y-3 text-sm sm:text-base">
                <li><Link to="/store-locations" className="hover:text-foreground transition-colors">Store Locations</Link></li>
                <li><Link to="/service-center" className="hover:text-foreground transition-colors">Service Center</Link></li>
                <li><Link to="/track-orders" className="hover:text-foreground transition-colors">Track Orders</Link></li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
