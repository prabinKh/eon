import { useState, useEffect, useRef } from "react";
import { Award, Package, Calendar, Globe, Users, TrendingUp } from "lucide-react";
import { useHomeContent } from "@/hooks/useHomeContent";

const COUNTER_ICONS = [Award, Globe, Package, TrendingUp, Calendar, Users];

export const ImpactCountersSection = () => {
  const { content } = useHomeContent();
  const [hasAnimated, setHasAnimated] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const rawCounters = content?.counters && content.counters.length > 0
    ? content.counters
    : [
        { value: "18", suffix: "+", label: "Years Channel Leadership", desc: "Dedicated B2B tech distribution in Nepal" },
        { value: "500", suffix: "+", label: "Active Dealer Network", desc: "Trusted partners across all provinces" },
        { value: "4300", suffix: "+", label: "Genuine SKU Catalog", desc: "IT, security, networking and audio" },
        { value: "99.8", suffix: "%", label: "SLA Turnaround Rate", desc: "Fast RMA fulfillment and support" }
      ];

  const parsedNumbers = rawCounters.map((c) => parseFloat(c.value) || 0);
  const [counts, setCounts] = useState<number[]>(parsedNumbers.map(() => 0));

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

  return (
    <section ref={sectionRef} className="py-14 sm:py-20 bg-white border-y border-border relative overflow-hidden">

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {rawCounters.map((counter, idx) => {
            const Icon = COUNTER_ICONS[idx % COUNTER_ICONS.length];
            return (
              <div
                key={idx}
                className="group flex flex-col items-center text-center p-6 sm:p-7 rounded-2xl bg-white hover:bg-slate-50 border border-border hover:border-[#CB792C] shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
              >
                {/* Icon Container */}
                <div className="w-14 h-14 rounded-2xl bg-[#CB792C]/10 border border-[#CB792C]/25 text-[#CB792C] flex items-center justify-center mb-4 transition-transform group-hover:scale-110 duration-300 group-hover:bg-[#CB792C] group-hover:text-white">
                  <Icon size={26} strokeWidth={2.2} />
                </div>

                {/* Number */}
                <div className="flex items-baseline justify-center gap-1 mb-1">
                  <span className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
                    {hasAnimated ? counts[idx] : counter.value}
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-[#CB792C]">
                    {counter.suffix}
                  </span>
                </div>

                {/* Label */}
                <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#CB792C] transition-colors mt-1">
                  {counter.label}
                </h4>
                {counter.desc && (
                  <p className="text-xs text-slate-600 mt-0.5 font-normal">
                    {counter.desc}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
