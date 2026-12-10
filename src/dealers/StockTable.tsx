import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Loader2, PackageX, Search } from "lucide-react";
import { dealerService } from "@/api/dealerService";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import type { StockStatus } from "@/types/dealers";

const FILTERS: { value: "" | StockStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "out", label: "Out of stock" },
  { value: "low", label: "Low stock" },
  { value: "in", label: "In stock" },
];

export function StockBadge({ status, stock }: { status: StockStatus; stock: number }) {
  if (status === "out") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
        <PackageX className="h-3.5 w-3.5" /> Out of stock
      </span>
    );
  }
  if (status === "low") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
        <AlertTriangle className="h-3.5 w-3.5" /> Low · {stock} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" /> {stock} in stock
    </span>
  );
}

/** Live stock levels for sales people (active products) and the admin (all products) */
export function StockTable() {
  const [status, setStatus] = useState<"" | StockStatus>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["dealer-stock", status, search, page],
    queryFn: () => dealerService.stock({ status: status || undefined, q: search || undefined, page }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

  const totals = data?.totals;
  const pages = data ? Math.max(1, Math.ceil(data.count / data.page_size)) : 1;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Products", value: totals?.total, tone: "text-foreground" },
          { label: "In stock", value: totals?.in_stock, tone: "text-emerald-600" },
          { label: `Low stock (≤${data?.low_stock_threshold ?? 5})`, value: totals?.low_stock, tone: "text-amber-600" },
          { label: "Out of stock", value: totals?.out_of_stock, tone: "text-red-600" },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
            <p className={`mt-1 text-2xl font-bold ${card.tone}`}>{card.value ?? "–"}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search product, brand or category"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Button key={f.label} size="sm" variant={status === f.value ? "default" : "outline"}
              onClick={() => { setStatus(f.value); setPage(1); }}>
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={4} className="py-12 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></td></tr>
              ) : data?.results.length ? (
                data.results.map((p) => (
                  <tr key={p.id} className={p.stock_status === "out" ? "bg-red-50/50" : undefined}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.image ? (
                          <img src={p.image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-md border border-border object-contain bg-white" />
                        ) : <div className="h-10 w-10 shrink-0 rounded-md bg-muted" />}
                        <div className="min-w-0">
                          <p className="truncate font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.brand}{!p.is_active && <span className="ml-2 font-semibold text-red-600">Hidden on website</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{p.category || "—"}</td>
                    <td className="px-4 py-3">{p.price > 0 ? formatPrice(p.price) : "On request"}</td>
                    <td className="px-4 py-3"><StockBadge status={p.stock_status} stock={p.stock} /></td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={4} className="py-12 text-center text-muted-foreground">No products match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              Page {page} of {pages} · {data?.count} products {isFetching && <Loader2 className="ml-1 inline h-3.5 w-3.5 animate-spin" />}
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
