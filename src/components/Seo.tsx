import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { useStore } from "@/frontend/context/StoreContext";

const DEFAULT_SITE_NAME = "Eon Technology";
const DEFAULT_DESCRIPTION =
  "Eon Technology – authorized distributor of CCTV & surveillance, networking, POS and IT hardware in Nepal, with expert installation and service support.";
const DEFAULT_IMAGE = "/eontechnology-logo.png";

type JsonLd = Record<string, unknown>;

interface SeoProps {
  /** Page title without the site name (it is appended automatically) */
  title: string;
  description?: string | null;
  image?: string | null;
  /** og:type – "website", "product", "article"… */
  type?: string;
  /** Keep private/utility pages (checkout, login…) out of search results */
  noindex?: boolean;
  /** With noindex: still let crawlers follow the links on the page (search results) */
  follow?: boolean;
  /** Canonical path; defaults to the current path without query string */
  path?: string;
  jsonLd?: JsonLd | JsonLd[];
}

/** Plain-text summary for meta descriptions: strips HTML/markdown noise and trims to ~160 chars. */
export const toMetaDescription = (text?: string | null, max = 160): string => {
  const clean = (text || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[#*_`>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length)}…`;
};

const absoluteUrl = (url: string) => {
  if (!url) return url;
  try {
    return new URL(url, window.location.origin).href;
  } catch {
    return url;
  }
};

/** Title, description, canonical, Open Graph, Twitter and JSON-LD tags for a page. */
export const Seo = ({ title, description, image, type = "website", noindex = false, follow = false, path, jsonLd }: SeoProps) => {
  const { company } = useStore();
  const { pathname } = useLocation();
  const siteName = company?.name || DEFAULT_SITE_NAME;
  const fullTitle = title.includes(siteName) ? title : `${title} | ${siteName}`;
  const metaDescription = toMetaDescription(description) || DEFAULT_DESCRIPTION;
  const canonical = `${window.location.origin}${path ?? pathname}`;
  const ogImage = absoluteUrl(image || DEFAULT_IMAGE);
  const schemas = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={metaDescription} />
      <link rel="canonical" href={canonical} />
      <meta
        name="robots"
        content={noindex ? `noindex, ${follow ? "follow" : "nofollow"}` : "index, follow, max-image-preview:large, max-snippet:-1"}
      />

      <meta property="og:site_name" content={siteName} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:locale" content="en_US" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={ogImage} />

      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify({ "@context": "https://schema.org", ...schema })}
        </script>
      ))}
    </Helmet>
  );
};

export default Seo;
