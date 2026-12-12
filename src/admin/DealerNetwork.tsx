import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2, MessageSquare, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiErrorText, dealerService, type DealerInput } from "@/api/dealerService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DealerInbox } from "@/dealers/DealerInbox";
import { StockTable } from "@/dealers/StockTable";
import type { AccountMatch, Dealer, TeamMember, TeamRole } from "@/types/dealers";
import { AccountFinder, AccountModeSwitch } from "./components/AccountFinder";

type Tab = "dealers" | "sales" | "support" | "conversations" | "stock";
const TABS: { id: Tab; label: string }[] = [
  { id: "dealers", label: "Dealers" },
  { id: "sales", label: "Sales team" },
  { id: "support", label: "Customer service staff" },
  { id: "conversations", label: "Conversations" },
  { id: "stock", label: "Stock" },
];

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

/** /admin/dealers — the main admin controls who sells to which dealer and who answers customers */
export default function DealerNetwork() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get("tab"))?.id || "dealers") as Tab;
  const go = (next: Tab, extra: Record<string, string> = {}) => setParams({ tab: next, ...extra });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Dealers &amp; Sales Team</h1>
        <p className="text-sm text-muted-foreground">
          Create logins, assign each dealer to a sales person and follow every conversation.
          Sales people work at <span className="font-mono">/sales</span>, customer service at <span className="font-mono">/support</span>.
        </p>
      </div>
      <div className="flex flex-wrap gap-1 border-b border-border">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => go(t.id)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "dealers" && <DealersTab onOpenChat={(id) => go("conversations", { dealer: id })} />}
      {tab === "sales" && <TeamTab role="sales" />}
      {tab === "support" && <TeamTab role="support" />}
      {tab === "conversations" && (
        <DealerInbox showSalesPerson selectedId={params.get("dealer")}
          onSelect={(id) => go("conversations", id ? { dealer: id } : {})} />
      )}
      {tab === "stock" && <StockTable />}
    </div>
  );
}

/* ------------------------------ Dealers ------------------------------ */

const emptyDealer = { business_name: "", contact_name: "", email: "", password: "", phone: "", address: "", notes: "", sales_person: "" };

function DealersTab({ onOpenChat }: { onOpenChat: (id: string) => void }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Dealer | "new" | null>(null);
  const { data: dealers = [], isLoading } = useQuery({ queryKey: ["dealers", "admin", search], queryFn: () => dealerService.dealers({ q: search || undefined }) });
  const { data: sales = [] } = useQuery({ queryKey: ["dealer-team", "sales"], queryFn: () => dealerService.team("sales") });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["dealers"] });
    queryClient.invalidateQueries({ queryKey: ["dealer-team"] });
  };
  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: DealerInput }) => dealerService.updateDealer(id, data),
    onSuccess: refresh,
    onError: (e) => toast.error(apiErrorText(e)),
  });
  const [removing, setRemoving] = useState<Dealer | null>(null);
  const remove = useMutation({
    mutationFn: ({ id, keep }: { id: string; keep: boolean }) => dealerService.deleteDealer(id, keep),
    onSuccess: (_, { keep }) => { toast.success(keep ? "Dealer access removed, website account kept" : "Dealer deleted"); setRemoving(null); refresh(); },
    onError: (e) => toast.error(apiErrorText(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dealers" className="pl-9" />
        </div>
        <Button onClick={() => setEditing("new")}><Plus className="mr-1.5 h-4 w-4" />Add dealer</Button>
      </div>
      {sales.length === 0 && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          Add a sales person under “Sales team” first, then assign dealers to them.
        </p>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Dealer</th><th className="px-4 py-3">Login email</th>
              <th className="px-4 py-3">Sales person</th><th className="px-4 py-3">Active</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr><td colSpan={5} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
            ) : dealers.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center text-muted-foreground">No dealers yet.</td></tr>
            ) : dealers.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{d.business_name}</p>
                  <p className="text-xs text-muted-foreground">{d.contact_name}{d.phone && ` · ${d.phone}`}</p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{d.email}</td>
                <td className="px-4 py-3">
                  <select className={selectClass} value={d.sales_person || ""} aria-label={`Sales person for ${d.business_name}`}
                    onChange={(e) => update.mutate({ id: d.id, data: { sales_person: e.target.value || null } },
                      { onSuccess: () => toast.success(e.target.value ? "Dealer reassigned" : "Dealer unassigned") })}>
                    <option value="">— Not assigned —</option>
                    {sales.map((s) => <option key={s.id} value={s.id}>{s.name}{!s.is_active ? " (inactive)" : ""}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <Switch checked={d.is_active} aria-label="Dealer can log in"
                    onCheckedChange={(v) => update.mutate({ id: d.id, data: { is_active: v } })} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" aria-label="Open conversation" onClick={() => onOpenChat(d.id)}>
                      <span className="relative"><MessageSquare className="h-4 w-4" />
                        {d.unread_for_staff > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{d.unread_for_staff}</span>}
                      </span>
                    </Button>
                    <Button size="icon" variant="ghost" aria-label="Edit dealer" onClick={() => setEditing(d)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" aria-label="Delete dealer" className="text-destructive"
                      onClick={() => setRemoving(d)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <DealerDialog dealer={editing === "new" ? null : editing} sales={sales} onClose={() => setEditing(null)} onSaved={refresh} />}
      {removing && (
        <RemoveAccessDialog
          title={`Remove ${removing.business_name}?`}
          who={`${removing.contact_name} (${removing.email})`}
          access="dealer"
          extra="Their dealer conversation and files are deleted either way."
          busy={remove.isPending}
          onClose={() => setRemoving(null)}
          onRemove={(keep) => remove.mutate({ id: removing.id, keep })}
        />
      )}
    </div>
  );
}

function DealerDialog({ dealer, sales, onClose, onSaved }: { dealer: Dealer | null; sales: TeamMember[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState(dealer ? {
    business_name: dealer.business_name, contact_name: dealer.contact_name, email: dealer.email, password: "",
    phone: dealer.phone, address: dealer.address, notes: dealer.notes, sales_person: dealer.sales_person || "",
  } : emptyDealer);
  const [mode, setMode] = useState<"new" | "existing">("existing");
  const [account, setAccount] = useState<AccountMatch | null>(null);
  const useExisting = !dealer && mode === "existing";
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const pick = (a: AccountMatch | null) => {
    setAccount(a);
    if (a) setForm((f) => ({ ...f, contact_name: f.contact_name || a.name, phone: f.phone || a.phone }));
  };

  const save = useMutation({
    mutationFn: () => {
      if (useExisting) {
        if (!account) throw new Error("Choose the website account first.");
        const { email: _email, password: _password, ...rest } = form;
        return dealerService.createDealer({ ...rest, sales_person: form.sales_person || null, existing_user: account.id });
      }
      const data: DealerInput = { ...form, sales_person: form.sales_person || null };
      if (!form.password) delete data.password;
      return dealer ? dealerService.updateDealer(dealer.id, data) : dealerService.createDealer(data);
    },
    onSuccess: () => {
      toast.success(dealer ? "Dealer updated" : useExisting
        ? `${account?.name || account?.email} is now a dealer — they sign in with their usual login`
        : "Dealer created — share the email and password with them");
      onSaved(); onClose();
    },
    onError: (e) => toast.error(apiErrorText(e)),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{dealer ? "Edit dealer" : "Add dealer"}</DialogTitle>
          <DialogDescription>
            {useExisting
              ? "Find someone who already has a website account and make them a dealer. They keep their own login."
              : "The dealer signs in with this email and password and can then message their sales person."}
          </DialogDescription>
        </DialogHeader>
        {!dealer && <AccountModeSwitch mode={mode} onChange={(m) => { setMode(m); setAccount(null); }} />}
        <form id="dealer-form" className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          {useExisting && (
            <div className="space-y-1 sm:col-span-2">
              <Label>Website account</Label>
              <AccountFinder target="dealer" selected={account} onSelect={pick} />
            </div>
          )}
          {(!useExisting || account) && <>
          <div className="space-y-1 sm:col-span-2"><Label>Business name</Label><Input required value={form.business_name} onChange={set("business_name")} /></div>
          <div className="space-y-1"><Label>Contact person</Label><Input required={!useExisting} value={form.contact_name} onChange={set("contact_name")} /></div>
          <div className="space-y-1"><Label>Phone</Label><Input value={form.phone} onChange={set("phone")} /></div>
          {!useExisting && <>
          <div className="space-y-1"><Label>Login email</Label><Input type="email" required value={form.email} onChange={set("email")} /></div>
          <div className="space-y-1">
            <Label>{dealer ? "New password (optional)" : "Password"}</Label>
            <Input type="text" minLength={8} required={!dealer} value={form.password} onChange={set("password")} placeholder="At least 8 characters" autoComplete="new-password" />
          </div>
          </>}
          <div className="space-y-1 sm:col-span-2"><Label>Address</Label><Input value={form.address} onChange={set("address")} /></div>
          <div className="space-y-1 sm:col-span-2">
            <Label>Sales person</Label>
            <select className={selectClass} value={form.sales_person} onChange={set("sales_person")}>
              <option value="">— Not assigned —</option>
              {sales.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.email})</option>)}
            </select>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label>Internal notes</Label>
            <textarea rows={2} value={form.notes} onChange={set("notes")} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
          </div>
          </>}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="dealer-form" disabled={save.isPending || (useExisting && !account)}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------- Sales / support --------------------------- */

function TeamTab({ role }: { role: TeamRole }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<TeamMember | "new" | null>(null);
  const { data: members = [], isLoading } = useQuery({ queryKey: ["dealer-team", role], queryFn: () => dealerService.team(role) });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["dealer-team"] });
    queryClient.invalidateQueries({ queryKey: ["dealers"] });
  };
  const update = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) => dealerService.updateTeamMember(id, { is_active }),
    onSuccess: refresh, onError: (e) => toast.error(apiErrorText(e)),
  });
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const remove = useMutation({
    mutationFn: ({ id, keep }: { id: string; keep: boolean }) => dealerService.deleteTeamMember(id, keep),
    onSuccess: (_, { keep }) => { toast.success(keep ? "Access removed, website account kept" : "Login deleted"); setRemoving(null); refresh(); },
    onError: (e) => toast.error(apiErrorText(e)),
  });
  const what = role === "sales" ? "sales person" : "customer service staff member";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {role === "sales"
            ? "Sales people sign in and land on /sales: their dealers, conversations and stock."
            : "Customer service staff sign in and land on /support: every enquiry from the website, grouped by customer."}
        </p>
        <Button onClick={() => setEditing("new")}><Plus className="mr-1.5 h-4 w-4" />Add {role === "sales" ? "sales person" : "staff"}</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Name</th><th className="px-4 py-3">Login email</th>
              {role === "sales" && <th className="px-4 py-3">Dealers</th>}
              <th className="px-4 py-3">Active</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr><td colSpan={5} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
            ) : members.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center text-muted-foreground">No {what} yet.</td></tr>
            ) : members.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3"><p className="font-semibold">{m.name}</p>{m.phone && <p className="text-xs text-muted-foreground">{m.phone}</p>}</td>
                <td className="px-4 py-3 text-muted-foreground">{m.email}</td>
                {role === "sales" && <td className="px-4 py-3">{m.dealer_count}</td>}
                <td className="px-4 py-3"><Switch checked={m.is_active} aria-label="Can log in" onCheckedChange={(v) => update.mutate({ id: m.id, is_active: v })} /></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" aria-label="Edit or reset password" onClick={() => setEditing(m)}><KeyRound className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" aria-label="Delete login" className="text-destructive"
                      onClick={() => setRemoving(m)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <TeamDialog role={role} member={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />}
      {removing && (
        <RemoveAccessDialog
          title={`Remove ${removing.name}?`}
          who={removing.email}
          access={role === "sales" ? "sales" : "customer service"}
          extra={removing.dealer_count ? `Their ${removing.dealer_count} dealer(s) become unassigned.` : undefined}
          busy={remove.isPending}
          onClose={() => setRemoving(null)}
          onRemove={(keep) => remove.mutate({ id: removing.id, keep })}
        />
      )}
    </div>
  );
}

function TeamDialog({ role, member, onClose, onSaved }: { role: TeamRole; member: TeamMember | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: member?.name || "", email: member?.email || "", phone: member?.phone || "", password: "" });
  const [mode, setMode] = useState<"new" | "existing">("existing");
  const [account, setAccount] = useState<AccountMatch | null>(null);
  const useExisting = !member && mode === "existing";
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const save = useMutation({
    mutationFn: () => {
      if (useExisting) {
        if (!account) throw new Error("Choose the website account first.");
        return dealerService.createTeamMember({ role, existing_user: account.id, phone: form.phone || undefined });
      }
      const data = { ...form, role };
      return member
        ? dealerService.updateTeamMember(member.id, form.password ? data : { name: data.name, email: data.email, phone: data.phone })
        : dealerService.createTeamMember(data);
    },
    onSuccess: () => {
      toast.success(member ? "Saved" : useExisting
        ? `${account?.name || account?.email} now has ${role === "sales" ? "sales" : "customer service"} access — they sign in with their usual login`
        : "Login created — share the email and password");
      onSaved(); onClose();
    },
    onError: (e) => toast.error(apiErrorText(e)),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{member ? `Edit ${member.name}` : role === "sales" ? "Add sales person" : "Add customer service staff"}</DialogTitle>
          <DialogDescription>
            {useExisting
              ? `Find someone who already has a website account and give them ${role === "sales" ? "sales (/sales)" : "customer service (/support)"} access.`
              : "They sign in on the normal sign-in page with this email (Gmail works) and password."}
          </DialogDescription>
        </DialogHeader>
        {!member && <AccountModeSwitch mode={mode} onChange={(m) => { setMode(m); setAccount(null); }} />}
        <form id="team-form" className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          {useExisting ? (
            <AccountFinder target={role} selected={account} onSelect={(a) => { setAccount(a); if (a) setForm((f) => ({ ...f, phone: a.phone })); }} />
          ) : <>
          <div className="space-y-1"><Label>Full name</Label><Input required value={form.name} onChange={set("name")} /></div>
          <div className="space-y-1"><Label>Login email</Label><Input type="email" required value={form.email} onChange={set("email")} /></div>
          <div className="space-y-1"><Label>Phone</Label><Input value={form.phone} onChange={set("phone")} /></div>
          <div className="space-y-1">
            <Label>{member ? "New password (leave empty to keep)" : "Password"}</Label>
            <Input type="text" minLength={8} required={!member} value={form.password} onChange={set("password")} placeholder="At least 8 characters" autoComplete="new-password" />
          </div>
          </>}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="team-form" disabled={save.isPending || (useExisting && !account)}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Taking access away: by default the person keeps their normal website account */
function RemoveAccessDialog({ title, who, access, extra, busy, onClose, onRemove }: {
  title: string; who: string; access: string; extra?: string; busy: boolean;
  onClose: () => void; onRemove: (keepAccount: boolean) => void;
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{who}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 text-sm">
          <button type="button" disabled={busy} onClick={() => onRemove(true)}
            className="w-full rounded-lg border border-border p-3 text-left hover:border-primary hover:bg-accent disabled:opacity-50">
            <p className="font-semibold">Remove {access} access only</p>
            <p className="text-xs text-muted-foreground">They keep a normal website account and can still sign in, shop and see their orders.</p>
          </button>
          <button type="button" disabled={busy} onClick={() => onRemove(false)}
            className="w-full rounded-lg border border-destructive/40 p-3 text-left hover:bg-destructive/5 disabled:opacity-50">
            <p className="font-semibold text-destructive">Delete the login completely</p>
            <p className="text-xs text-muted-foreground">The account is deleted and they can no longer sign in.</p>
          </button>
          {extra && <p className="text-xs text-muted-foreground">{extra}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
