import { Link } from "react-router-dom";
import { Eye, ArrowRight, MessageCircle } from "lucide-react";
import { type Product } from "@/lib/types";
import { motion, AnimatePresence } from "motion/react";
import { CachedImage } from "@/components/ui/cached-image";
import { userActivityService } from "@/api/userActivityService";
import { openEnquiry } from "@/dealers/enquiry";
import { getSpecModel } from "@/lib/productModel";

type Props = {
  product: Product;
  index?: number;
};

const specLabel = (spec: unknown): string => {
  if (typeof spec === "string") return spec;
  if (spec && typeof spec === "object") {
    const s = spec as Record<string, unknown>;
    if (s.key && s.value) return `${s.key}: ${s.value}`;
    if (s.value) return String(s.value);
    if (s.label) return String(s.label);
    const firstKey = Object.keys(s)[0];
    if (firstKey && typeof s[firstKey] === "string") return `${firstKey}: ${s[firstKey]}`;
  }
  return "";
};

export const ProductCard = ({ product, index = 0 }: Props) => {
  const productUrl = product.slug || product.id ? `/product/${product.slug || product.id}` : "#";
  const brandName =
    product.brand_name ||
    (typeof product.brand === "object" && product.brand !== null
      ? (product.brand as { name?: string }).name
      : String(product.brand || ""));
  const model = getSpecModel(product);
  const specs = (Array.isArray(product.specs) ? product.specs : [])
    .map(specLabel)
    .filter((label) => label.trim() && !/\bmodel\b.*:/i.test(label))
    .slice(0, 2);

  const handleCardClick = () => {
    userActivityService.track("click_product_card", {
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      index
    });
  };

  const handleQuery = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openEnquiry({ productName: product.name, productUrl, productImage: product.image });
  };

  return (
    <div className="h-full gsap-reveal">
      <Link
        to={productUrl}
        onClick={handleCardClick}
        className={`group product-card h-full flex flex-col p-3.5 sm:p-4 rounded-2xl bg-card border border-border/80 hover:border-[#E99034]/50 shadow-sm hover:shadow-xl hover:shadow-[#E99034]/10 transition-all duration-300 relative overflow-hidden ${
          !(product.slug || product.id) ? "pointer-events-none" : ""
        }`}
      >
        {/* Badges Overlay */}
        <div className="absolute top-3 left-3 z-20 flex flex-col gap-1 pointer-events-none">
          <AnimatePresence>
            {product.isNew && (
              <motion.span
                key="new-badge"
                initial={{ scale: 0.8, opacity: 0, x: -10 }}
                animate={{ scale: 1, opacity: 1, x: 0 }}
                className="px-2 py-0.5 bg-emerald-500 text-white font-semibold text-[10px] uppercase tracking-wide rounded-md shadow-sm"
              >
                New
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Image */}
        <div className="relative w-full h-40 sm:h-44 mb-3 rounded-xl bg-accent/20 overflow-hidden flex items-center justify-center p-3">
          <CachedImage
            whileHover={{ scale: 1.06 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            src={product.image}
            alt={product.name}
            className="w-full h-full object-contain drop-shadow-sm"
          />

          {/* Quick View Button Overlay */}
          <div className="absolute inset-0 bg-[#E99034]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-card text-[#E99034] px-3.5 py-1.5 rounded-xl font-semibold text-xs shadow-lg flex items-center gap-1.5 border border-[#E99034]/20"
            >
              <Eye size={14} />
              Quick View
            </motion.div>
          </div>

          {!product.inStock && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center rounded-xl z-10">
              <span className="px-3 py-1 bg-destructive/10 text-destructive text-[10px] font-semibold uppercase tracking-wide rounded-lg border border-destructive/30">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* Product Information */}
        <div className="flex-1 flex flex-col justify-between space-y-2 min-w-0">
          <div className="space-y-1.5 min-w-0">
            {brandName && (
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#E99034]">
                {brandName}
              </span>
            )}

            <h3 className="text-sm sm:text-[15px] font-semibold text-foreground group-hover:text-[#E99034] transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
              {product.name}
            </h3>

            {model && (
              <p className="text-xs text-muted-foreground truncate">
                Model: <span className="font-medium text-foreground/80">{model}</span>
              </p>
            )}

            {specs.length > 0 && (
              <ul className="space-y-0.5">
                {specs.map((label, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground leading-snug">
                    <span className="w-1 h-1 rounded-full bg-[#E99034] mt-1.5 shrink-0" />
                    <span className="line-clamp-1">{label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Action Row: View Product Button & Enquiry */}
          <div className="pt-2.5 border-t border-border/60 flex items-center gap-1.5 w-full min-w-0">
            <div
              className="flex-1 min-w-0 h-9 sm:h-10 px-2.5 rounded-xl font-semibold text-xs transition-all duration-200 flex items-center justify-center gap-1.5 bg-[#E99034] text-white group-hover:bg-[#d88128] shadow-sm whitespace-nowrap overflow-hidden"
            >
              <Eye size={14} className="shrink-0" />
              <span className="truncate">View</span>
              <ArrowRight size={13} className="shrink-0 transition-transform group-hover:translate-x-0.5" />
            </div>

            <button
              type="button"
              onClick={handleQuery}
              className="h-9 sm:h-10 px-2.5 sm:px-3 flex items-center justify-center gap-1 text-xs font-semibold text-[#E99034] bg-[#E99034]/10 hover:bg-[#E99034] hover:text-white rounded-xl transition-all border border-[#E99034]/20 shrink-0 whitespace-nowrap"
              title="Request Details"
            >
              <MessageCircle size={14} className="shrink-0" />
              <span>Enquire</span>
            </button>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default ProductCard;
