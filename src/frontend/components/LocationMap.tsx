import { MapPin, Navigation } from "lucide-react";
import { useStore } from "@/frontend/context/StoreContext";

/** Place searched on Google Maps (the company's Google Business listing) */
const MAP_QUERY = "Eon Technology Pvt Ltd";

/**
 * "Find us" section with an embedded Google Map, used at the end of the About and Contact pages.
 * Only Google's own embed is loaded (lazily, when scrolled near): no third-party scripts.
 */
export function LocationMap({ className = "" }: { className?: string }) {
  const { company } = useStore();
  const name = company?.name || "Eon Technology Pvt. Ltd.";
  const address = company?.address || "Kathmandu, Nepal";
  const q = encodeURIComponent(MAP_QUERY);

  return (
    <section aria-labelledby="find-us-heading" className={`relative z-20 bg-white py-12 sm:py-16 ${className}`}>
      <div className="neo-container space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87A24]">Visit us</p>
            <h2 id="find-us-heading" className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">Find {name}</h2>
            <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
              <MapPin size={16} className="mt-0.5 shrink-0 text-[#C87A24]" />
              {address}
            </p>
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${q}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#C87A24] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#b56b1b] sm:self-auto"
          >
            <Navigation size={14} /> Get directions
          </a>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
          <iframe
            src={`https://www.google.com/maps?q=${q}&z=14&t=m&hl=en&output=embed`}
            title={`Google Map of ${name}`}
            className="block h-[320px] w-full border-0 sm:h-[450px]"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}
