import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ban, Check, Loader2, Mail, Phone, Search, UserRound, X } from "lucide-react";
import { dealerService } from "@/api/dealerService";
import { Input } from "@/components/ui/input";
import type { AccountMatch, AccessRole } from "@/types/dealers";

/**
 * Search people who already have a website login (by name, email or phone)
 * so the admin can give that same login dealer, sales or support access.
 */
export function AccountFinder({ target, selected, onSelect }: {
  target: AccessRole;
  selected: AccountMatch | null;
  onSelect: (account: AccountMatch | null) => void;
}) {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);

  const { data: results = [], isFetching } = useQuery({
    queryKey: ["account-lookup", target, q],
    queryFn: () => dealerService.lookupAccounts(q, target),
    enabled: q.length >= 2 && !selected,
    staleTime: 10_000,
  });

  if (selected) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
          {(selected.name || selected.email).charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="flex items-center gap-1.5 font-semibold"><Check className="h-4 w-4 text-emerald-600" />{selected.name || "No name"}</p>
          <p className="truncate text-muted-foreground">{selected.email}{selected.phone && ` · ${selected.phone}`}</p>
          <p className="mt-1 text-xs text-emerald-800">They keep signing in with their own email and password.</p>
        </div>
        <button type="button" onClick={() => onSelect(null)} className="rounded p-1 text-muted-foreground hover:bg-white hover:text-foreground" aria-label="Choose another account">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Search by name, Gmail / email or phone number" className="pl-9" />
        {isFetching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      {q.length < 2 ? (
        <p className="text-xs text-muted-foreground">Type at least 2 letters. Use this for people who already signed up on the website.</p>
      ) : !isFetching && results.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
          No account found for “{q}”. Switch to <span className="font-semibold">New login</span> to create one.
        </p>
      ) : (
        <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-lg border border-border">
          {results.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                disabled={!!a.blocked}
                onClick={() => onSelect(a)}
                className="flex w-full items-start gap-3 px-3 py-2.5 text-left text-sm hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent"
              >
                <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold">{a.name || "No name"}</span>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">{a.role_label}</span>
                    {!a.is_active && <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-700">Disabled</span>}
                  </span>
                  <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{a.email}</span>
                    {a.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{a.phone}</span>}
                  </span>
                  {a.blocked && <span className="mt-1 flex items-center gap-1 text-xs text-rose-600"><Ban className="h-3 w-3" />{a.blocked}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** "New login" / "Existing account" switch shown at the top of the create dialogs */
export function AccountModeSwitch({ mode, onChange }: { mode: "new" | "existing"; onChange: (m: "new" | "existing") => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-sm font-semibold">
      {([["existing", "Existing website account"], ["new", "New login"]] as const).map(([id, label]) => (
        <button key={id} type="button" onClick={() => onChange(id)}
          className={`rounded-md px-3 py-1.5 ${mode === id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
