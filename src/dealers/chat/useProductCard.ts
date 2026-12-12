import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { productService } from "@/api/productService";
import type { ChatProduct } from "@/types/dealers";
import { productSlugFromUrl, type EnquiryRequest } from "../enquiry";

/** Full product card for a product the visitor is asking about (falls back to what the button passed) */
export function useProductCard(request?: EnquiryRequest) {
  const slug = productSlugFromUrl(request?.productUrl);
  const { data } = useQuery({
    queryKey: ["chat-product-card", slug],
    queryFn: () => productService.getBySlug(slug),
    enabled: !!slug,
    staleTime: 5 * 60_000,
  });
  return useMemo<(Partial<ChatProduct> & { name: string }) | null>(() => {
    if (!request?.productName && !data) return null;
    if (data) {
      return {
        slug: data.slug,
        url: `/product/${data.slug}`,
        name: data.name,
        image: data.image || request?.productImage || "",
        brand: data.brand_name || data.brand || "",
        category: data.category_name || "",
        in_stock: data.inStock,
      };
    }
    return { slug, url: slug ? `/product/${slug}` : "", name: request!.productName!, image: request?.productImage || "" };
  }, [data, request, slug]);
}
