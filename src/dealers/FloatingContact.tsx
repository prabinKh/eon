import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, HelpCircle, Loader2, MessageCircle, Send, X } from "lucide-react";
import { toast } from "sonner";
import { apiErrorText, dealerService } from "@/api/dealerService";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConversationPanel } from "./ConversationPanel";
import { QueryStatusBadge } from "./QueryDesk";
import { ENQUIRY_TYPES, OPEN_ENQUIRY_EVENT, buildProductShare, type EnquiryRequest } from "./enquiry";

const HIDDEN_ON = ["/admin", "/sales", "/support"];

const Badge = ({ count }: { count: number }) =>
  count > 0 ? (
    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
      {count > 99 ? "99+" : count}
    </span>
  ) : null;

const fabClass = "fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-black/20 transition-transform hover:scale-105";
const panelClass = "fixed bottom-24 right-3 z-50 flex h-[min(600px,calc(100vh-8rem))] w-[calc(100vw-1.5rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:right-5";

/**
 * The website's contact button:
 * dealers chat with their sales person, sales people jump to their portal,
 * visitors and customers send an enquiry to customer service.
 */
export function FloatingContact() {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  // Set when an "Enquire" button opened the panel about a product
  const [request, setRequest] = useState<EnquiryRequest>({});

  useEffect(() => {
    const onOpen = (e: Event) => {
      setRequest((e as CustomEvent<EnquiryRequest>).detail || {});
      setOpen(true);
    };
    window.addEventListener(OPEN_ENQUIRY_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ENQUIRY_EVENT, onOpen);
  }, []);

  const { data: me, isError } = useQuery({
    queryKey: ["portal-me", user?.id ?? "guest"],
    queryFn: dealerService.me,
    enabled: !!user,
    refetchInterval: 20_000,
  });

  if (HIDDEN_ON.some((p) => location.pathname.startsWith(p))) return null;
  // If the portal lookup fails, still give a signed-in person the enquiry form
  const kind = user ? me?.kind ?? (isError ? "customer" : undefined) : "guest";
  if (!kind) return null;
  // Staff have their own inboxes: the button takes them there (they only get the form when an Enquire button asks for it)
  if (!open && me && (me.kind === "admin" || me.kind === "sales" || me.kind === "support")) {
    const inbox =
      me.kind === "admin"
        ? { to: "/admin/dealers?tab=conversations", label: "Messages", count: me.unread + me.new_queries }
        : me.kind === "sales"
          ? { to: "/sales", label: "Dealer messages", count: me.unread }
          : { to: "/support", label: "Customer enquiries", count: me.new_queries };
    return (
      <Link to={inbox.to} className={fabClass} aria-label={`Open ${inbox.label.toLowerCase()}`}>
        <span className="relative"><MessageCircle className="h-5 w-5" /><Badge count={inbox.count} /></span>
        <span className="hidden sm:inline">{inbox.label}</span>
      </Link>
    );
  }

  const isDealer = kind === "dealer" && me?.kind === "dealer";
  return (
    <>
      <button type="button" className={fabClass} aria-expanded={open}
        onClick={() => { setOpen((o) => !o); setRequest({}); }}>
        <span className="relative">
          {open ? <X className="h-5 w-5" /> : isDealer ? <MessageCircle className="h-5 w-5" /> : <HelpCircle className="h-5 w-5" />}
          {isDealer && !open && <Badge count={me.unread} />}
        </span>
        <span className="hidden sm:inline">{isDealer ? "Message sales" : "Ask a question"}</span>
      </button>

      {open && (
        <div className={panelClass} role="dialog" aria-label={isDealer ? "Messages" : "Send an enquiry"}>
          {isDealer ? (
            <>
              <div className="border-b border-border bg-primary px-4 py-3 text-primary-foreground">
                <p className="font-semibold">Messages</p>
                <p className="text-xs opacity-90">
                  {me.sales_person_name ? `Your sales person: ${me.sales_person_name}` : "A sales person will be assigned to you soon"}
                </p>
              </div>
              {request.productName && (
                <AskSalesAboutProduct
                  key={request.productName}
                  dealerId={me.dealer_id}
                  salesName={me.sales_person_name}
                  request={request}
                  onDone={() => setRequest({})}
                />
              )}
              <div className="min-h-0 flex-1">
                <ConversationPanel
                  dealerId={me.dealer_id}
                  emptyHint="Ask about prices, stock or orders. You can also send photos and PDFs."
                />
              </div>
            </>
          ) : (
            <EnquiryPanel key={request.productName || "general"} signedIn={!!user} productName={request.productName} />
          )}
        </div>
      )}
    </>
  );
}

/** Dealer pressed "Enquire" on a product: confirm, then the product goes straight into the sales chat */
function AskSalesAboutProduct({ dealerId, salesName, request, onDone }: {
  dealerId: string; salesName: string | null; request: EnquiryRequest; onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const send = useMutation({
    mutationFn: () => dealerService.sendMessage(dealerId, buildProductShare(request, note), []),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dealer-messages", dealerId] });
      toast.success(`Sent to ${salesName || "the sales team"}`);
      onDone();
    },
    onError: (err) => toast.error(apiErrorText(err, "Could not send. Please try again.")),
  });

  return (
    <div className="space-y-3 border-b border-border bg-muted/40 p-3">
      <p className="text-sm font-semibold">Ask {salesName || "your sales person"} about this product?</p>
      <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-2">
        {request.productImage ? (
          <img src={request.productImage} alt="" className="h-12 w-12 shrink-0 rounded-lg object-contain" />
        ) : (
          <span className="h-12 w-12 shrink-0 rounded-lg bg-muted" />
        )}
        <p className="line-clamp-2 text-sm font-medium leading-snug">{request.productName}</p>
      </div>
      <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note, e.g. quantity or best price (optional)"
        onKeyDown={(e) => { if (e.key === "Enter" && !send.isPending) send.mutate(); }} aria-label="Note for your sales person" />
      <div className="flex gap-2">
        <Button type="button" className="flex-1" disabled={send.isPending} onClick={() => send.mutate()}>
          {send.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Yes, send to sales
        </Button>
        <Button type="button" variant="outline" disabled={send.isPending} onClick={onDone}>Not now</Button>
      </div>
    </div>
  );
}

function EnquiryPanel({ signedIn, productName }: { signedIn: boolean; productName?: string }) {
  const [tab, setTab] = useState<"new" | "mine">("new");
  return (
    <>
      <div className="border-b border-border bg-primary px-4 py-3 text-primary-foreground">
        <p className="font-semibold">How can we help?</p>
        <p className="text-xs opacity-90">Our customer service team usually replies within one working day.</p>
      </div>
      {signedIn && (
        <div className="grid grid-cols-2 border-b border-border text-sm font-semibold">
          {(["new", "mine"] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)}
              className={`py-2.5 ${tab === t ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}>
              {t === "new" ? "New enquiry" : "My enquiries"}
            </button>
          ))}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "new" ? <EnquiryForm productName={productName} onSent={() => signedIn && setTab("mine")} /> : <MyEnquiries />}
      </div>
    </>
  );
}

function EnquiryForm({ onSent, productName }: { onSent: () => void; productName?: string }) {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const onProductPage = location.pathname.startsWith("/product/");
  const [form, setForm] = useState({
    name: user?.name || "", email: user?.email || "", phone: "", subject: "",
    enquiry_type: productName || onProductPage ? "product" : "",
    message: "", product_name: productName || (onProductPage ? document.title.split(" | ")[0] : ""),
  });
  const [sent, setSent] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = useMutation({
    mutationFn: () => dealerService.sendQuery({ ...form, page_url: location.pathname }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-queries"] });
      setForm((f) => ({ ...f, subject: "", message: "" }));
      setSent(true);
      onSent();
    },
    onError: (e) => toast.error(apiErrorText(e, "Your enquiry could not be sent.")),
  });

  if (sent && !user) {
    return (
      <div className="flex flex-col items-center gap-3 p-8 text-center">
        <CheckCircle2 className="h-10 w-10 text-emerald-600" />
        <p className="font-semibold">Thank you, we received your enquiry.</p>
        <p className="text-sm text-muted-foreground">We will reply to {form.email}. Sign in next time to follow your enquiries here.</p>
        <Button variant="outline" size="sm" onClick={() => setSent(false)}>Send another</Button>
      </div>
    );
  }

  return (
    <form className="space-y-3 p-4" onSubmit={(e) => { e.preventDefault(); submit.mutate(); }}>
      {!user && (
        <>
          <div className="space-y-1"><Label htmlFor="q-name">Name</Label><Input id="q-name" required value={form.name} onChange={set("name")} /></div>
          <div className="space-y-1"><Label htmlFor="q-email">Email</Label><Input id="q-email" type="email" required value={form.email} onChange={set("email")} /></div>
        </>
      )}
      <div className="space-y-1">
        <Label htmlFor="q-type">Enquiry type</Label>
        <select id="q-type" required value={form.enquiry_type} onChange={set("enquiry_type")}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="" disabled>Choose a topic</option>
          {ENQUIRY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      <div className="space-y-1"><Label htmlFor="q-phone">Phone (optional)</Label><Input id="q-phone" type="tel" value={form.phone} onChange={set("phone")} /></div>
      {form.product_name && (
        <div className="space-y-1"><Label htmlFor="q-product">Product</Label><Input id="q-product" value={form.product_name} onChange={set("product_name")} /></div>
      )}
      <div className="space-y-1"><Label htmlFor="q-subject">Subject</Label><Input id="q-subject" placeholder="e.g. Price for 16 cameras" value={form.subject} onChange={set("subject")} /></div>
      <div className="space-y-1">
        <Label htmlFor="q-message">Your question</Label>
        <textarea id="q-message" required minLength={5} rows={4} value={form.message} onChange={set("message")}
          placeholder="Tell us what you need: product, quantity, location…"
          className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
      </div>
      <Button type="submit" className="w-full" disabled={submit.isPending}>
        {submit.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
        Send enquiry
      </Button>
      {sent && <p className="text-center text-sm text-emerald-600">Sent! You can follow it under “My enquiries”.</p>}
    </form>
  );
}

function MyEnquiries() {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const { data = [], isLoading } = useQuery({ queryKey: ["my-queries"], queryFn: () => dealerService.queries(), refetchInterval: 30_000 });
  const reply = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => dealerService.replyToQuery(id, text),
    onSuccess: (_, { id }) => { setDrafts((d) => ({ ...d, [id]: "" })); queryClient.invalidateQueries({ queryKey: ["my-queries"] }); },
    onError: (e) => toast.error(apiErrorText(e)),
  });

  if (isLoading) return <Loader2 className="mx-auto mt-10 h-5 w-5 animate-spin text-muted-foreground" />;
  if (!data.length) return <p className="p-8 text-center text-sm text-muted-foreground">You haven’t sent any enquiries yet.</p>;

  return (
    <div className="space-y-3 p-4">
      {data.map((q) => (
        <div key={q.id} className="space-y-2 rounded-xl border border-border p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">{q.subject || q.product_name || "Enquiry"}</p>
              {q.enquiry_type_label && <p className="text-xs text-muted-foreground">{q.enquiry_type_label}</p>}
            </div>
            <QueryStatusBadge status={q.status} />
          </div>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">{q.message}</p>
          {q.replies.map((r) => (
            <div key={r.id} className={`rounded-lg px-3 py-2 text-sm ${r.from_customer ? "bg-muted" : "border border-primary/20 bg-primary/5"}`}>
              <p className="text-xs font-semibold">{r.from_customer ? "You" : r.author_name} · {format(new Date(r.created_at), "d MMM, h:mm a")}</p>
              <p className="whitespace-pre-wrap">{r.text}</p>
            </div>
          ))}
          {q.replies.some((r) => !r.from_customer) && (
            <div className="flex gap-2">
              <Input value={drafts[q.id] || ""} placeholder="Reply…" onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))} />
              <Button size="icon" aria-label="Send reply" disabled={!drafts[q.id]?.trim() || reply.isPending}
                onClick={() => reply.mutate({ id: q.id, text: drafts[q.id].trim() })}><Send className="h-4 w-4" /></Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
