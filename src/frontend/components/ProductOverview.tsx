import { useState } from "react";
import { ArrowRight, CheckCircle2, MessageSquare, ShieldCheck, Truck, Wrench } from "lucide-react";
import type { SpecRow } from "@/lib/productContent";

type Props = {
  name: string;
  brand: string;
  category: string;
  description: string;
  details: string;
  highlights: string[];
  facts: SpecRow[];
  specCount: number;
  onShowSpecs: () => void;
  onEnquire: () => void;
};

const HIGHLIGHTS_SHOWN = 8;

/** Text exactly as the admin typed it: spaces, tabs, line breaks and blank lines are kept.
 *  Only empty lines at the very start and whitespace at the very end are dropped. */
const asTyped = (text: string) => (text || "").replace(/\r\n?/g, "\n").replace(/^(?:[ \t]*\n)+/, "").trimEnd();

const ASSURANCES = [
  { icon: ShieldCheck, title: "Genuine product", text: "Official manufacturer warranty" },
  { icon: Wrench, title: "Local service", text: "Authorised service centre in Kathmandu" },
  { icon: Truck, title: "Nationwide supply", text: "Delivery across all 7 provinces" },
];

export function ProductOverview({ name, brand, category, description, details, highlights, facts, specCount, onShowSpecs, onEnquire }: Props) {
  const [showAll, setShowAll] = useState(false);

  const summary = asTyped(description);
  const more = asTyped(details);
  const extra = more && more !== summary ? [more] : [];
  const intro = summary
    ? [summary]
    : [
        `The ${name} is ${brand ? `a genuine ${brand} product` : "a genuine product"}${category ? ` in our ${category} range` : ""}, supplied in Nepal by EON Technology with official warranty and local after-sales support.`,
      ];
  const visibleHighlights = showAll ? highlights : highlights.slice(0, HIGHLIGHTS_SHOWN);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
      {/* Main story */}
      <div className="lg:col-span-8 space-y-8">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {brand && <span className="px-2.5 py-1 rounded-md bg-[#FDF6EC] text-[#C87A24] text-[11px] font-bold uppercase tracking-wider">{brand}</span>}
            {category && <span className="px-2.5 py-1 rounded-md bg-muted text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">{category}</span>}
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-foreground leading-snug">About this product</h3>
          <div className="space-y-3 text-sm sm:text-[15px] leading-7 text-foreground/80">
            {intro.map((p, i) => <p key={i} className="whitespace-pre-wrap">{p}</p>)}
          </div>
        </section>

        {highlights.length > 0 && (
          <section className="space-y-4">
            <h3 className="text-base sm:text-lg font-bold text-foreground">Key features</h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleHighlights.map((item, i) => (
                <li key={i} className="flex items-start gap-3 p-3.5 rounded-xl border border-border bg-card hover:border-[#C87A24]/40 transition-colors">
                  <CheckCircle2 size={18} className="text-[#C87A24] shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground/85 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
            {highlights.length > HIGHLIGHTS_SHOWN && (
              <button type="button" onClick={() => setShowAll((v) => !v)} className="text-sm font-semibold text-[#C87A24] hover:underline">
                {showAll ? "Show fewer" : `Show all ${highlights.length} features`}
              </button>
            )}
          </section>
        )}

        {extra.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-base sm:text-lg font-bold text-foreground">More details</h3>
            <div className="space-y-3 text-sm leading-7 text-foreground/75">
              {extra.map((p, i) => <p key={i} className="whitespace-pre-wrap">{p}</p>)}
            </div>
          </section>
        )}
      </div>

      {/* Side panel */}
      <aside className="lg:col-span-4 space-y-5">
        {facts.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">At a glance</h3>
            <dl className="divide-y divide-border">
              {facts.map((f) => (
                <div key={`${f.label}-${f.value}`} className="py-2.5 first:pt-0 last:pb-0">
                  <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{f.label}</dt>
                  <dd className="text-sm font-semibold text-foreground mt-0.5 break-words">{f.value}</dd>
                </div>
              ))}
            </dl>
            {specCount > facts.length && (
              <button type="button" onClick={onShowSpecs} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C87A24] hover:underline">
                View all {specCount} specifications <ArrowRight size={14} />
              </button>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-border bg-gradient-to-b from-[#FFF8F0] to-white p-5 space-y-4">
          {ASSURANCES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-lg bg-white border border-[#C87A24]/20 text-[#C87A24] flex items-center justify-center shrink-0">
                <Icon size={17} />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={onEnquire}
            className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#C87A24] hover:bg-[#b56b1b] text-white text-sm font-bold transition-colors"
          >
            <MessageSquare size={16} /> Ask about this product
          </button>
        </div>
      </aside>
    </div>
  );
}
