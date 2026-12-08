import { useState, useEffect, useRef, useMemo } from "react";
import { Award, Package, Calendar, Globe, Users, TrendingUp } from "lucide-react";
import { useHomeContent } from "@/hooks/useHomeContent";

const COUNTER_ICONS = [Award, Globe, Package, TrendingUp, Calendar, Users];

export const ImpactCountersSection = () => {
  const { content } = useHomeContent();
  const [hasAnimated, setHasAnimated] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const rawCounters = useMemo(
    () =>
      content?.counters && content.counters.length > 0
        ? content.counters
        : [
            { value: "18", suffix: "+", label: "Years Channel Leadership", desc: "Dedicated B2B tech distribution in Nepal" },
            { value: "500", suffix: "+", label: "Active Dealer Network", desc: "Trusted partners across all provinces" },
            { value: "4300", suffix: "+", label: "Genuine SKU Catalog", desc: "IT, security, networking and audio" },
            { value: "99.8", suffix: "%", label: "SLA Turnaround Rate", desc: "Fast RMA fulfillment and support" },
          ],
    [content?.counters]
  );

  const parsedNumbers = useMemo(
    () => rawCounters.map((c) => parseFloat(c.value) || 0),
    [rawCounters]
  );

  const [counts, setCounts] = useState<number[]>(() => parsedNumbers.map(() => 0));
  const [borderProgress, setBorderProgress] = useState(0);

  useEffect(() => {
    if (hasAnimated) {
      setCounts(parsedNumbers);
    }
  }, [hasAnimated, parsedNumbers]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);

          const duration = 1800;
          const steps = 35;
          const intervalTime = duration / steps;
          let currentStep = 0;

          const timer = setInterval(() => {
            currentStep++;
            const progress = currentStep / steps;
            const easeOutProgress = 1 - Math.pow(1 - progress, 3);

            setCounts(
              parsedNumbers.map((num) => {
                const val = num * easeOutProgress;
                return num % 1 === 0 ? Math.round(val) : Math.round(val * 10) / 10;
              })
            );

            if (currentStep >= steps) {
              clearInterval(timer);
              setCounts(parsedNumbers);
            }
          }, intervalTime);
        }
      },
      { threshold: 0.25 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, [hasAnimated, parsedNumbers]);

  useEffect(() => {
    const updateScrollProgress = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const windowH = window.innerHeight || 800;
      const total = windowH + rect.height;
      const current = windowH - rect.top;
      const pct = Math.max(0, Math.min(100, (current / Math.max(total * 0.65, 1)) * 100));
      setBorderProgress(pct);
    };

    updateScrollProgress();
    window.addEventListener("scroll", updateScrollProgress, { passive: true });
    window.addEventListener("resize", updateScrollProgress);
    return () => {
      window.removeEventListener("scroll", updateScrollProgress);
      window.removeEventListener("resize", updateScrollProgress);
    };
  }, []);

  const cardGradients = [
    "bg-gradient-to-b from-[#F5DFC9] via-[#E8B2A6] to-[#D98F8E]",
    "bg-gradient-to-b from-[#F7E0CA] via-[#F7C5BA] to-[#F3B0AB]",
    "bg-gradient-to-b from-[#DF9E88] via-[#E09E8E] to-[#DF8B8B]",
    "bg-gradient-to-b from-[#D8977D] via-[#DF9B8B] to-[#E29390]",
  ];

  return (
    <section ref={sectionRef} className="py-16 sm:py-24 bg-white relative overflow-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
          {rawCounters.map((counter, idx) => {
            const Icon = COUNTER_ICONS[idx % COUNTER_ICONS.length];
            const isEven = idx % 2 === 0;
            const leafRadius = isEven
              ? "rounded-tl-[72px] rounded-tr-2xl rounded-br-[72px] rounded-bl-2xl"
              : "rounded-tr-[72px] rounded-tl-2xl rounded-bl-[72px] rounded-br-2xl";
            const gradientClass = cardGradients[idx % cardGradients.length];

            return (
              <div
                key={idx}
                className={`p-[2.5px] ${leafRadius} transition-all duration-300 hover:-translate-y-1 shadow-xs hover:shadow-md`}
                style={{
                  background: `conic-gradient(from 0deg, #C87A24 ${borderProgress}%, rgba(200, 122, 36, 0.18) ${borderProgress}%)`,
                }}
              >
                <div
                  className={`group h-full flex flex-col items-center justify-center text-center px-6 py-9 sm:px-7 sm:py-10 ${leafRadius} ${gradientClass} min-h-[250px]`}
                >
                  {/* Icon Container */}
                  <div className="w-14 h-14 rounded-2xl bg-[#FDF6EC] text-[#C87A24] flex items-center justify-center mb-5 shadow-2xs transition-transform duration-300 group-hover:scale-105">
                    <Icon size={25} strokeWidth={1.9} />
                  </div>

                  {/* Number & Suffix */}
                  <div className="flex items-baseline justify-center gap-0.5 mb-2">
                    <span className="text-4xl sm:text-[42px] font-extrabold text-[#0F172A] tracking-tight leading-none">
                      {hasAnimated && counts[idx] !== undefined ? counts[idx] : counter.value}
                    </span>
                    <span className="text-2xl sm:text-[26px] font-black text-[#C87A24] leading-none">
                      {counter.suffix}
                    </span>
                  </div>

                  {/* Label */}
                  <h4 className="text-sm sm:text-[15.5px] font-bold text-[#0F172A] leading-snug mt-1">
                    {counter.label}
                  </h4>

                  {/* Description */}
                  {counter.desc && (
                    <p
                      className={`text-[11.5px] sm:text-xs mt-1.5 font-normal leading-relaxed max-w-[205px] ${
                        idx >= 2 ? "text-slate-700" : "text-white/95"
                      }`}
                    >
                      {counter.desc}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
