import { Link } from "react-router-dom";
import { ExternalLink, Package } from "lucide-react";
import type { ChatProduct } from "@/types/dealers";

/** The product card (no price), shown inside chat bubbles and above the enquiry form */
export function ProductChatCard({ product, compact = false }: { product: Partial<ChatProduct> & { name: string }; compact?: boolean }) {
  const body = (
    <>
      <div className={`flex items-center justify-center bg-white ${compact ? "h-16 w-16 shrink-0 rounded-lg" : "h-40 w-full"}`}>
        {product.image ? (
          <img src={product.image} alt="" loading="lazy" className="h-full w-full object-contain p-2" />
        ) : (
          <Package className="h-8 w-8 text-slate-300" />
        )}
      </div>
      <div className={`min-w-0 ${compact ? "flex-1" : "p-3"}`}>
        {(product.brand || product.category) && (
          <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {[product.brand, product.category].filter(Boolean).join(" · ")}
          </p>
        )}
        <p className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">{product.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {product.in_stock !== undefined && (
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${product.in_stock ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
              {product.in_stock ? "In stock" : "Out of stock"}
            </span>
          )}
        </div>
        {product.url && !compact && (
          <span className="mt-2 flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-primary">
            View product <ExternalLink className="h-3 w-3" />
          </span>
        )}
      </div>
    </>
  );
  const cls = `block overflow-hidden rounded-lg border border-black/10 bg-white text-left ${compact ? "flex items-center gap-3 p-2" : "w-64 max-w-full"}`;
  return product.url ? (
    <Link to={product.url} className={`${cls} transition-shadow hover:shadow-md`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
