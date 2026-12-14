import { useState, useEffect, useRef, useMemo } from "react";
import { Award, Package, Calendar, Globe, Users, TrendingUp } from "lucide-react";
import { useHomeContent } from "@/hooks/useHomeContent";

const COUNTER_ICONS = [Award, Globe, Package, TrendingUp, Calendar, Users];

// Ring geometry (SVG viewBox is 100×100)
const RING_RADIUS = 47;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export const ImpactCountersSection = () => {
  const { content } = useHomeContent();
  const [hasAnimated, setHasAnimated] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const rawCounters = useMemo(
    () =>
      content?.counters && content.counters.length > 0
        ? content.counters
        : [
            { value: "90", suffix: "+", label: "Years of Golchha Legacy", desc: "Backed by the Golchha Organization, founded in the 1930s" },
            { value: "9", suffix: "", label: "Global Technology Brands", desc: "Dahua, Lenovo, Acer, HP, Posiflex and more" },
            { value: "260", suffix: "+", label: "Genuine Products", desc: "Live in our online catalogue" },
            { value: "22", suffix: "", label: "Product Categories", desc: "Security, networking, computing, POS and gaming" },
          ],
    [content?.counters]
  );

  const parsedNumbers = useMemo(
    () => rawCounters.map((c) => parseFloat(c.value) || 0),
    [rawCounters]
  );

  const [counts, setCounts] = useState<number[]>(() => parsedNumbers.map(() => 0));

  useEffect(() => {
    if (hasAnimated) {
      setCounts(parsedNumbers);
    }
  }, [hasAnimated, parsedNumbers]);

  // Count up once, the first time the section scrolls into view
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
    <section ref={sectionRef} className="py-16 sm:py-24 bg-white relative overflow-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 sm:gap-8">
          {rawCounters.map((counter, idx) => {
            const Icon = COUNTER_ICONS[idx % COUNTER_ICONS.length];
            const shown = hasAnimated && counts[idx] !== undefined ? counts[idx] : 0;

            return (
              <div key={idx} className="group flex flex-col items-center text-center">
                {/* Circle: the ring draws itself around when the section comes into view */}
                <div className="relative w-52 h-52 sm:w-56 sm:h-56 transition-transform duration-300 group-hover:-translate-y-1">
                  <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
                    <circle cx="50" cy="50" r={RING_RADIUS} fill="none" stroke="rgba(200,122,36,0.15)" strokeWidth="2.2" />
                    <circle
                      cx="50"
                      cy="50"
                      r={RING_RADIUS}
                      fill="none"
                      stroke="#C87A24"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeDasharray={RING_LENGTH}
                      strokeDashoffset={hasAnimated ? 0 : RING_LENGTH}
                      className="motion-reduce:transition-none"
                      style={{ transition: `stroke-dashoffset 1.8s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.25}s` }}
                    />
                  </svg>
                  <div className="absolute inset-[9%] rounded-full bg-gradient-to-b from-[#FFF8F0] to-[#FCE9D6] shadow-[inset_0_2px_12px_rgba(200,122,36,0.12)] flex flex-col items-center justify-center transition-shadow duration-300 group-hover:shadow-[0_12px_30px_-10px_rgba(200,122,36,0.45)]">
                    <Icon size={22} strokeWidth={1.9} className="text-[#C87A24] mb-2" />
                    <div className="flex items-baseline justify-center gap-0.5">
                      <span className="text-4xl sm:text-[42px] font-extrabold text-[#0F172A] tracking-tight leading-none tabular-nums">
                        {hasAnimated ? shown.toLocaleString() : counter.value}
                      </span>
                      <span className="text-2xl sm:text-[26px] font-black text-[#C87A24] leading-none">
                        {counter.suffix}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Label & description under the circle */}
                <h4 className="text-sm sm:text-[15.5px] font-bold text-[#0F172A] leading-snug mt-5">
                  {counter.label}
                </h4>
                {counter.desc && (
                  <p className="text-xs sm:text-[13px] mt-1.5 text-slate-600 leading-relaxed max-w-[230px]">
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
