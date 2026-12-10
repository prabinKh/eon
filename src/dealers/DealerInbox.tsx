import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ArrowLeft, Loader2, Mail, MapPin, MessagesSquare, Phone, Search, UserRound } from "lucide-react";
import { dealerService } from "@/api/dealerService";
import { Input } from "@/components/ui/input";
import type { Dealer } from "@/types/dealers";
import { ConversationPanel } from "./ConversationPanel";

/**
 * Dealer list + conversation. Sales people get only their own dealers (enforced by the API);
 * the main admin sees every dealer and which sales person looks after them.
 */
export function DealerInbox({ selectedId, onSelect, showSalesPerson = false }: {
  selectedId: string | null; onSelect: (id: string | null) => void; showSalesPerson?: boolean;
}) {
  const [search, setSearch] = useState("");
  const { data: dealers = [], isLoading } = useQuery({
    queryKey: ["dealers", "inbox", search],
    queryFn: () => dealerService.dealers({ q: search || undefined }),
    refetchInterval: 10_000,
  });
  const selected: Dealer | undefined = dealers.find((d) => d.id === selectedId);

  return (
    <div className="grid h-[calc(100vh-11rem)] min-h-[520px] grid-cols-1 overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[320px_1fr]">
      <aside className={`min-h-0 flex-col border-border md:flex md:border-r ${selected ? "hidden" : "flex"}`}>
        <div className="border-b border-border p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dealers" className="pl-9" />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? <Loader2 className="mx-auto mt-10 h-5 w-5 animate-spin text-muted-foreground" />
            : dealers.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No dealers assigned yet.</p>
            : dealers.map((d) => (
              <button key={d.id} type="button" onClick={() => onSelect(d.id)}
                className={`w-full border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-muted/60 ${d.id === selectedId ? "bg-muted" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold">{d.business_name}</p>
                  {d.unread_for_staff > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">{d.unread_for_staff}</span>}
                </div>
                <p className="truncate text-xs text-muted-foreground">{d.last_message || d.contact_name}</p>
                <p className="mt-0.5 flex justify-between text-[11px] text-muted-foreground">
                  <span className="truncate">{showSalesPerson ? (d.sales_person_name ? `Sales: ${d.sales_person_name}` : "No sales person") : d.contact_name}</span>
                  {d.last_message_at && <span className="shrink-0">{formatDistanceToNow(new Date(d.last_message_at), { addSuffix: true })}</span>}
                </p>
                {!d.is_active && <p className="text-[11px] font-semibold text-red-600">Deactivated</p>}
              </button>
            ))}
        </div>
      </aside>

      <section className={`min-h-0 flex-col md:flex ${selected ? "flex" : "hidden"}`}>
        {selected ? (
          <>
            <div className="flex items-start gap-3 border-b border-border px-4 py-3">
              <button type="button" className="mt-1 md:hidden" aria-label="Back to dealers" onClick={() => onSelect(null)}><ArrowLeft className="h-5 w-5" /></button>
              <div className="min-w-0">
                <p className="truncate font-bold">{selected.business_name}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><UserRound className="h-3 w-3" />{selected.contact_name}</span>
                  <a href={`mailto:${selected.email}`} className="inline-flex items-center gap-1 hover:text-primary"><Mail className="h-3 w-3" />{selected.email}</a>
                  {selected.phone && <a href={`tel:${selected.phone}`} className="inline-flex items-center gap-1 hover:text-primary"><Phone className="h-3 w-3" />{selected.phone}</a>}
                  {selected.address && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{selected.address}</span>}
                </div>
              </div>
            </div>
            <div className="min-h-0 flex-1"><ConversationPanel dealerId={selected.id} /></div>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <MessagesSquare className="h-10 w-10" /><p className="text-sm">Choose a dealer to open the conversation.</p>
          </div>
        )}
      </section>
    </div>
  );
}
