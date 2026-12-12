import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow, format } from "date-fns";
import { ArrowLeft, CheckCircle2, Inbox, Loader2, Mail, Phone, Search, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { apiErrorText, dealerService } from "@/api/dealerService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CustomerQuery, QueryStatus, SenderType } from "@/types/dealers";
import { ENQUIRY_TYPES } from "./enquiry";
import { EnquiryChat } from "./chat/EnquiryChat";

const STATUS_STYLE: Record<QueryStatus, string> = {
  new: "bg-primary/10 text-primary",
  open: "bg-amber-100 text-amber-800",
  resolved: "bg-emerald-100 text-emerald-700",
};
const STATUS_LABEL: Record<QueryStatus, string> = { new: "New", open: "In progress", resolved: "Resolved" };

export const QueryStatusBadge = ({ status }: { status: QueryStatus }) => (
  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>
);

type Customer = { email: string; name: string; phone: string; hasAccount: boolean; sender: SenderType; queries: CustomerQuery[]; open: number; latest: string };

const SENDER_LABEL: Record<SenderType, string> = {
  guest: "Guest (not logged in)",
  customer: "Logged-in customer",
  dealer: "Dealer",
};

const SENDER_STYLE: Record<SenderType, string> = {
  guest: "bg-slate-100 text-slate-700",
  customer: "bg-sky-100 text-sky-800",
  dealer: "bg-violet-100 text-violet-800",
};

export const SenderBadge = ({ sender }: { sender: SenderType }) => (
  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${SENDER_STYLE[sender]}`}>{SENDER_LABEL[sender]}</span>
);

/** Customer-service desk: every enquiry, grouped by the customer who sent it.
 *  Pass `sender` to show only guests, logged-in customers or dealers. */
export function QueryDesk({ sender }: { sender?: SenderType } = {}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<"" | QueryStatus>("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [selectedQueryId, setSelectedQueryId] = useState<string | null>(null);
  // Phones show either the list or the chat
  const [chatOpenOnPhone, setChatOpenOnPhone] = useState(false);

  const { data: queries = [], isLoading } = useQuery({
    queryKey: ["customer-queries", status, search, type, sender || "all"],
    queryFn: () => dealerService.queries({ status: status || undefined, q: search || undefined, type: type || undefined, sender }),
    refetchInterval: 15_000,
  });

  const customers = useMemo<Customer[]>(() => {
    const map = new Map<string, Customer>();
    for (const q of queries) {
      const key = q.email.toLowerCase();
      const c = map.get(key) || { email: q.email, name: q.name, phone: q.phone, hasAccount: q.has_account, sender: q.sender_type || "guest", queries: [], open: 0, latest: q.created_at };
      c.queries.push(q);
      if (q.status !== "resolved") c.open += 1;
      if (q.created_at > c.latest) c.latest = q.created_at;
      c.phone = c.phone || q.phone;
      c.hasAccount = c.hasAccount || q.has_account;
      // A person who ever wrote while logged in (or as a dealer) is shown as such
      if (q.sender_type === "dealer" || (q.sender_type === "customer" && c.sender === "guest")) c.sender = q.sender_type;
      map.set(key, c);
    }
    return [...map.values()].sort((a, b) => (b.open - a.open) || b.latest.localeCompare(a.latest));
  }, [queries]);

  const selected = customers.find((c) => c.email.toLowerCase() === selectedEmail) || customers[0];
  const activeQuery = selected?.queries.find((q) => q.id === selectedQueryId) || selected?.queries[0];

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["customer-queries"] });
    queryClient.invalidateQueries({ queryKey: ["portal-me"] });
  };
  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: QueryStatus }) => dealerService.setQueryStatus(id, status),
    onSuccess: refresh,
    onError: (e) => toast.error(apiErrorText(e)),
  });

  return (
    <div className="grid h-[calc(100vh-11rem)] min-h-[520px] grid-cols-1 overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[320px_1fr]">
      {/* Customers */}
      <aside className={`min-h-0 flex-col border-border md:flex md:border-r ${chatOpenOnPhone ? "hidden" : "flex"}`}>
        <div className="space-y-2 border-b border-border p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email, phone or text" className="pl-9" />
          </div>
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Enquiry type"
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">All enquiry types</option>
            {ENQUIRY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <div className="flex flex-wrap gap-1.5">
            {(["", "new", "open", "resolved"] as const).map((s) => (
              <Button key={s || "all"} size="sm" variant={status === s ? "default" : "outline"} className="h-7 px-2.5 text-xs" onClick={() => setStatus(s)}>
                {s ? STATUS_LABEL[s] : "All"}
              </Button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <Loader2 className="mx-auto mt-10 h-5 w-5 animate-spin text-muted-foreground" />
          ) : customers.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No enquiries here.</p>
          ) : customers.map((c) => (
            <button key={c.email} type="button" onClick={() => { setSelectedEmail(c.email.toLowerCase()); setSelectedQueryId(null); setChatOpenOnPhone(true); }}
              className={`w-full border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-muted/60 ${selected?.email === c.email ? "bg-muted" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold">{c.name}</p>
                {c.open > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">{c.open}</span>}
              </div>
              <p className="truncate text-xs text-muted-foreground">{c.email}</p>
              {!sender && <div className="mt-1"><SenderBadge sender={c.sender} /></div>}
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {c.queries.length} {c.queries.length === 1 ? "enquiry" : "enquiries"} · {formatDistanceToNow(new Date(c.latest), { addSuffix: true })}
              </p>
            </button>
          ))}
        </div>
      </aside>

      {/* Selected customer's enquiries, each one a WhatsApp-style chat */}
      <section className={`min-h-0 flex-col md:flex ${chatOpenOnPhone ? "flex" : "hidden"}`}>
        {!selected ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <Inbox className="h-10 w-10" /><p className="text-sm">Enquiries from the website appear here.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border bg-[#f0f2f5] px-4 py-2.5">
              <button type="button" className="md:hidden" aria-label="Back to list" onClick={() => setChatOpenOnPhone(false)}>
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-300 text-sm font-bold text-white">
                {selected.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{selected.name}</p>
                <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <a href={`mailto:${selected.email}`} className="inline-flex items-center gap-1 hover:text-primary"><Mail className="h-3 w-3" />{selected.email}</a>
                  {selected.phone && <a href={`tel:${selected.phone}`} className="inline-flex items-center gap-1 hover:text-primary"><Phone className="h-3 w-3" />{selected.phone}</a>}
                  <span className="inline-flex items-center gap-1"><UserCheck className="h-3 w-3" />{SENDER_LABEL[selected.sender]}</span>
                </div>
              </div>
            </div>

            {selected.queries.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto border-b border-border px-3 py-2">
                {selected.queries.map((q) => (
                  <button key={q.id} type="button" onClick={() => setSelectedQueryId(q.id)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                      activeQuery?.id === q.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"
                    }`}>
                    {(q.subject || q.product_name || q.enquiry_type_label || "Enquiry").slice(0, 40)}
                    {q.status !== "resolved" && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary align-middle" />}
                  </button>
                ))}
              </div>
            )}

            {activeQuery && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(activeQuery.created_at), "d MMM yyyy, h:mm a")}
                    {activeQuery.assigned_to_name && <> · handled by {activeQuery.assigned_to_name}</>}
                    {!sender && <span className="ml-2"><SenderBadge sender={activeQuery.sender_type || "guest"} /></span>}
                  </p>
                  <div className="flex items-center gap-2">
                    <QueryStatusBadge status={activeQuery.status} />
                    {activeQuery.status !== "resolved" ? (
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => changeStatus.mutate({ id: activeQuery.id, status: "resolved" })}>
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Mark resolved
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => changeStatus.mutate({ id: activeQuery.id, status: "open" })}>Reopen</Button>
                    )}
                  </div>
                </div>
                <div className="min-h-0 flex-1">
                  <EnquiryChat key={activeQuery.id} query={activeQuery} viewer="desk" />
                </div>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
