/** Lets any "Enquire" button open the floating contact panel about a specific product. */
export type EnquiryRequest = { productName?: string; productUrl?: string; productImage?: string };

/** "/product/<slug>" (or a full link to it) -> "<slug>" */
export const productSlugFromUrl = (url?: string) => {
  const match = (url || "").match(/\/product\/([A-Za-z0-9._~%-]+)\/?(?:[?#].*)?$/);
  return match ? decodeURIComponent(match[1]) : "";
};

/**
 * A product shared into a dealer chat is sent as a plain-text message in this shape,
 * so it works with the existing messages API and every chat screen can show it as a card:
 *   🛒 Product enquiry
 *   <product name>
 *   <product link>
 *   Image: <image url>        (optional)
 *
 *   <dealer's note>           (optional)
 */
const PRODUCT_SHARE_TAG = "🛒 Product enquiry";

const SAFE_PRODUCT_PATH = /^\/product\/[A-Za-z0-9._~%-]+$/;
const SAFE_IMAGE_URL = /^(\/(?![/\\])[^\s\\]*|https?:\/\/[^\s\\]+)$/;

export type ProductShare = { name: string; url: string; image: string; note: string };

export const buildProductShare = (req: EnquiryRequest, note: string) =>
  [
    PRODUCT_SHARE_TAG,
    req.productName || "Product",
    req.productUrl || "",
    req.productImage ? `Image: ${req.productImage}` : "",
    note.trim() ? `\n${note.trim()}` : "",
  ].filter(Boolean).join("\n");

export const parseProductShare = (text: string): ProductShare | null => {
  // Messages are sent as form data, which turns line breaks into \r\n
  text = text.replace(/\r\n/g, "\n");
  if (!text.startsWith(PRODUCT_SHARE_TAG + "\n")) return null;
  const [, name = "", ...rest] = text.split("\n");
  let url = "";
  let image = "";
  const noteLines: string[] = [];
  for (const line of rest) {
    if (!url && !noteLines.length && /^(\/|https?:\/\/)/.test(line)) url = line.trim();
    else if (!image && !noteLines.length && line.startsWith("Image: ")) image = line.slice(7).trim();
    else noteLines.push(line);
  }
  // Message text is written by users: only trust links to this site's product pages and plain image URLs
  if (!SAFE_PRODUCT_PATH.test(url)) url = "";
  if (!SAFE_IMAGE_URL.test(image)) image = "";
  return { name, url, image, note: noteLines.join("\n").trim() };
};

export const OPEN_ENQUIRY_EVENT = "eon:open-enquiry";

export const openEnquiry = (request: EnquiryRequest = {}) =>
  window.dispatchEvent(new CustomEvent<EnquiryRequest>(OPEN_ENQUIRY_EVENT, { detail: request }));

/** Enquiry types (same keys as CustomerQuery.ENQUIRY_TYPES on the backend) */
export const ENQUIRY_TYPES = [
  { value: "distributorship", label: "Distributorship Inquiry For Nepal" },
  { value: "product", label: "Product Inquiry" },
  { value: "service", label: "Service Inquiry" },
  { value: "corporate_sales", label: "Corporate Sales" },
  { value: "dealership", label: "Dealership Inquiry" },
  { value: "enterprise_sales", label: "Enterprise Sales" },
  { value: "customer_sales", label: "Customer Sales" },
] as const;

export type EnquiryType = (typeof ENQUIRY_TYPES)[number]["value"];
