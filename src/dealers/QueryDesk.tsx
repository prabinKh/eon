import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow, format } from "date-fns";
import { CheckCircle2, Inbox, Loader2, Mail, Phone, Search, Send, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { apiErrorText, dealerService } from "@/api/dealerService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CustomerQuery, QueryStatus } from "@/types/dealers";
import { ENQUIRY_TYPES } from "./enquiry";

const STATUS_STYLE: Record<QueryStatus, string> = {
  new: "bg-primary/10 text-primary",
  open: "bg-amber-100 text-amber-800",
  resolved: "bg-emerald-100 text-emerald-700",
};
const STATUS_LABEL: Record<QueryStatus, string> = { new: "New", open: "In progress", resolved: "Resolved" };

export const QueryStatusBadge = ({ status }: { status: QueryStatus }) => (
  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>
);

type Customer = { email: string; name: string; phone: string; hasAccount: boolean; queries: CustomerQuery[]; open: number; latest: string };

/** Customer-service desk: every enquiry, grouped by the customer who sent it */
export function QueryDesk() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<"" | QueryStatus>("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const { data: queries = [], isLoading } = useQuery({
    queryKey: ["customer-queries", status, search, type],
    queryFn: () => dealerService.queries({ status: status || undefined, q: search || undefined, type: type || undefined }),
    refetchInterval: 15_000,
  });

  const customers = useMemo<Customer[]>(() => {
    const map = new Map<string, Customer>();
    for (const q of queries) {
      const key = q.email.toLowerCase();
      const c = map.get(key) || { email: q.email, name: q.name, phone: q.phone, hasAccount: q.has_account, queries: [], open: 0, latest: q.created_at };
      c.queries.push(q);
      if (q.status !== "resolved") c.open += 1;
      if (q.created_at > c.latest) c.latest = q.created_at;
      c.phone = c.phone || q.phone;
      c.hasAccount = c.hasAccount || q.has_account;
      map.set(key, c);
    }
    return [...map.values()].sort((a, b) => (b.open - a.open) || b.latest.localeCompare(a.latest));
  }, [queries]);

  const selected = customers.find((c) => c.email.toLowerCase() === selectedEmail) || customers[0];

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["customer-queries"] });
    queryClient.invalidateQueries({ queryKey: ["portal-me"] });
  };
  const reply = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => dealerService.replyToQuery(id, text),
    onSuccess: (_, { id }) => { setDrafts((d) => ({ ...d, [id]: "" })); toast.success("Reply sent"); refresh(); },
    onError: (e) => toast.error(apiErrorText(e, "Reply could not be sent.")),
  });
  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: QueryStatus }) => dealerService.setQueryStatus(id, status),
    onSuccess: refresh,
    onError: (e) => toast.error(apiErrorText(e)),
  });

  return (
    <div className="grid h-[calc(100vh-11rem)] min-h-[520px] grid-cols-1 overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[320px_1fr]">
      {/* Customers */}
      <aside className="flex min-h-0 flex-col border-b border-border md:border-b-0 md:border-r">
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
            <button key={c.email} type="button" onClick={() => setSelectedEmail(c.email.toLowerCase())}
              className={`w-full border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-muted/60 ${selected?.email === c.email ? "bg-muted" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold">{c.name}</p>
                {c.open > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">{c.open}</span>}
              </div>
              <p className="truncate text-xs text-muted-foreground">{c.email}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {c.queries.length} {c.queries.length === 1 ? "enquiry" : "enquiries"} · {formatDistanceToNow(new Date(c.latest), { addSuffix: true })}
              </p>
            </button>
          ))}
        </div>
      </aside>

      {/* Selected customer's enquiries */}
      <section className="min-h-0 overflow-y-auto">
        {!selected ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <Inbox className="h-10 w-10" /><p className="text-sm">Enquiries from the website appear here.</p>
          </div>
        ) : (
          <div className="space-y-4 p-4 sm:p-6">
            <div className="rounded-xl border border-border bg-muted/40 p-4">
              <p className="text-lg font-bold">{selected.name}</p>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <a href={`mailto:${selected.email}`} className="inline-flex items-center gap-1 hover:text-primary"><Mail className="h-3.5 w-3.5" />{selected.email}</a>
                {selected.phone && <a href={`tel:${selected.phone}`} className="inline-flex items-center gap-1 hover:text-primary"><Phone className="h-3.5 w-3.5" />{selected.phone}</a>}
                <span className="inline-flex items-center gap-1"><UserCheck className="h-3.5 w-3.5" />{selected.hasAccount ? "Registered customer" : "Visitor (not signed in)"}</span>
              </div>
            </div>

            {selected.queries.map((q) => (
              <article key={q.id} className="rounded-xl border border-border">
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {q.enquiry_type_label && <span className="mr-2 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">{q.enquiry_type_label}</span>}
                      {q.subject || "Enquiry"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(q.created_at), "d MMM yyyy, h:mm a")}
                      {q.product_name && <> · about <span className="font-medium text-foreground">{q.product_name}</span></>}
                      {q.assigned_to_name && <> · handled by {q.assigned_to_name}</>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <QueryStatusBadge status={q.status} />
                    {q.status !== "resolved" ? (
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => changeStatus.mutate({ id: q.id, status: "resolved" })}>
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Mark resolved
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => changeStatus.mutate({ id: q.id, status: "open" })}>Reopen</Button>
                    )}
                  </div>
                </header>
                <div className="space-y-3 px-4 py-3">
                  <p className="whitespace-pre-wrap text-sm">{q.message}</p>
                  {q.replies.map((r) => (
                    <div key={r.id} className={`rounded-lg px-3 py-2 text-sm ${r.from_customer ? "bg-muted" : "ml-6 border border-primary/20 bg-primary/5"}`}>
                      <p className="mb-0.5 text-xs font-semibold">{r.from_customer ? selected.name : r.author_name} <span className="font-normal text-muted-foreground">· {format(new Date(r.created_at), "d MMM, h:mm a")}</span></p>
                      <p className="whitespace-pre-wrap">{r.text}</p>
                    </div>
                  ))}
                  <div className="flex items-end gap-2 pt-1">
                    <textarea
                      value={drafts[q.id] || ""}
                      onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))}
                      rows={2}
                      placeholder={q.has_account ? "Write a reply (shown in their account and emailed)" : "Write a reply (sent to their email)"}
                      className="min-h-[60px] flex-1 resize-y rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <Button size="icon" aria-label="Send reply" disabled={!drafts[q.id]?.trim() || reply.isPending}
                      onClick={() => reply.mutate({ id: q.id, text: drafts[q.id].trim() })}>
                      {reply.isPending && reply.variables?.id === q.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
