import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useBrands } from "@/hooks/useBrands";
import { type Brand } from "@/api/brandService";

// Red logos (Dahua, CP Plus, Lenovo, Intex, Posiflex) alternate with the others. With 5 red
// of 9, one pair must touch in the loop: Posiflex → Dahua (half black), where it wraps around.
const PREFERRED_ORDER = [
  "dahua",
  "acer",
  "cp-plus",
  "ant-esports",
  "lenovo",
  "hp",
  "intex",
  "sunson-iot",
  "posiflex",
  "bestor",
  "hexa",
];

const DEFAULT_BRANDS: Brand[] = [
  { id: 1, name: "Dahua", slug: "dahua", logo: "/brands/dahua.svg", is_active: true },
  { id: 2, name: "CP Plus", slug: "cp-plus", logo: "/brands/cp-plus.png", is_active: true },
  { id: 3, name: "Ant Esports", slug: "ant-esports", logo: "/brands/ant-esports.png", is_active: true },
  { id: 4, name: "Acer", slug: "acer", logo: "/brands/acer.svg", is_active: true },
  { id: 5, name: "Bestor", slug: "bestor", logo: "/brands/bestor.svg", is_active: true },
  { id: 6, name: "Lenovo", slug: "lenovo", logo: "/brands/lenovo.svg", is_active: true },
  { id: 7, name: "Intex", slug: "intex", logo: "/brands/intex.svg", is_active: true },
  { id: 8, name: "Hexa", slug: "hexa", logo: "/brands/hexa.svg", is_active: true },
];

export const HeroQuickCards = () => {
  const { brands: apiBrands } = useBrands();

  const displayBrands = useMemo(() => {
    const source = apiBrands.length > 0 ? apiBrands : DEFAULT_BRANDS;
    return [...source].sort((a, b) => {
      const idxA = PREFERRED_ORDER.indexOf(a.slug.toLowerCase());
      const idxB = PREFERRED_ORDER.indexOf(b.slug.toLowerCase());
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [apiBrands]);

  const renderCard = (brand: Brand, keyPrefix: string) => {
    const fallbackLogo = `/brands/${brand.slug}.svg`;
    const logoSrc = brand.logo || (PREFERRED_ORDER.includes(brand.slug) ? fallbackLogo : "");

    return (
      <Link
        key={`${keyPrefix}-${brand.slug || brand.id}`}
        to={`/brand/${brand.slug}`}
        className="group relative w-[185px] sm:w-[220px] shrink-0 bg-card/95 hover:bg-card border border-[#F4D9A0]/30 hover:border-[#CB792C] rounded-2xl p-5 sm:p-6 shadow-lg hover:shadow-[0_16px_36px_-8px_rgba(91,70,50,0.18),0_0_20px_-2px_rgba(244,217,160,0.3)] transition-all duration-300 hover:-translate-y-1 backdrop-blur-md flex flex-col items-center text-center justify-between gap-4"
      >
        {/* Top Center Brand Logo */}
        <div className="w-28 h-20 sm:w-32 sm:h-24 mx-auto rounded-2xl border border-border/80 bg-white p-3 flex items-center justify-center shadow-sm overflow-hidden shrink-0">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={`${brand.name} logo`}
              className="max-w-full max-h-full object-contain object-center transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
              onError={(e) => {
                const target = e.currentTarget;
                target.style.display = "none";
                const sibling = target.nextElementSibling as HTMLElement | null;
                if (sibling) sibling.style.display = "flex";
              }}
            />
          ) : null}
          <div
            className="w-full h-full items-center justify-center font-display text-2xl font-black uppercase tracking-tight text-[#CB792C]"
            style={{ display: logoSrc ? "none" : "flex" }}
          >
            {brand.name.slice(0, 2)}
          </div>
        </div>

        {/* Bold Brand Name */}
        <div className="space-y-1.5 flex-1 flex flex-col items-center justify-center">
          <h3 className="font-display text-base sm:text-lg font-black uppercase tracking-wider text-slate-900 group-hover:text-[#CB792C] transition-colors leading-snug whitespace-nowrap">
            {brand.name}
          </h3>
        </div>

        {/* Bottom Accent Line */}
        <div className="w-full pt-1">
          <div className="h-0.5 w-12 mx-auto bg-slate-200 group-hover:w-full group-hover:bg-gradient-to-r group-hover:from-[#CB792C] group-hover:via-[#F4D9A0] group-hover:to-[#CB792C] transition-all duration-300 rounded-full" />
        </div>
      </Link>
    );
  };

  return (
    <section className="relative z-30 -mt-8 sm:-mt-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="overflow-hidden py-4 -my-4">
        <div className="flex w-max animate-brand-marquee">
          <div className="flex flex-nowrap items-stretch gap-4 sm:gap-5 pr-4 sm:pr-5">
            {displayBrands.map((brand) => renderCard(brand, "set1"))}
          </div>
          <div className="flex flex-nowrap items-stretch gap-4 sm:gap-5 pr-4 sm:pr-5" aria-hidden="true">
            {displayBrands.map((brand) => renderCard(brand, "set2"))}
          </div>
        </div>
      </div>
    </section>
  );
};
