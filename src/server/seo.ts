/**
 * Server-side SEO for the single-page app.
 *
 * The browser app sets titles and meta tags with <Seo>/Helmet, but only after JavaScript runs.
 * Search engines that do not run JavaScript (and every link-preview bot: WhatsApp, Facebook,
 * LinkedIn, X, Slack…) would otherwise see the same generic index.html for every URL.
 *
 * For each page request the Node server therefore:
 *  1. works out what the URL is (product, category, brand, solution, a fixed page, a private page…);
 *  2. reads the live data from the Django API (cached briefly, dropped as soon as content changes);
 *  3. writes the real <title>, description, canonical link, robots, Open Graph / Twitter tags and
 *     JSON-LD structured data into <head>, and a plain-HTML snapshot of the page into #root;
 *  4. answers 404 for things that do not exist, so they are not indexed as empty pages.
 *
 * React replaces the snapshot when it starts, and Helmet takes over the tags (they carry data-rh).
 */
import { getModelCode } from "../lib/productModel";

/* ----------------------------------------------------------------- types */

export type JsonLd = Record<string, unknown>;

export interface PageMeta {
  status: number;
  title: string;
  description: string;
  /** absolute URL */
  canonical: string;
  image: string;
  type: "website" | "product" | "article";
  /** e.g. "noindex, nofollow"; empty = indexable */
  robots: string;
  jsonLd: JsonLd[];
  /** HTML put inside #root until React starts */
  body: string;
}

type Json = Record<string, unknown>;
/** Resolve with the JSON, with null when the API answers 404, and throw when the API cannot be reached */
export type FetchJson = (path: string) => Promise<Json | Json[] | null>;

interface Site {
  name: string;
  description: string;
  logo: string;
  phone: string;
  email: string;
  address: string;
}

/* ----------------------------------------------------------------- helpers */

export const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** One-line summary for meta descriptions (≈160 characters, cut at a word). */
export const toDescription = (text: unknown, max = 160): string => {
  const clean = String(text ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[#*_`>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 80 ? space : cut.length)}…`;
};

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter((s) => s.trim()) : []);
const absolute = (origin: string, url: string) => {
  if (!url) return "";
  try {
    return new URL(url, origin).href;
  } catch {
    return url;
  }
};
/** JSON for a <script type="application/ld+json"> block; "<" is escaped so the text cannot close the tag */
export const jsonLdScript = (data: JsonLd) =>
  JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");

/** Paragraphs as typed: blank lines separate paragraphs, single line breaks are kept */
const paragraphs = (text: string, limit = 6) =>
  text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, limit)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

/* ----------------------------------------------------------------- routes */

/** Pages that must never appear in search results */
const PRIVATE = [
  /^\/admin(\/|$)/, /^\/sales(\/|$)/, /^\/support(\/|$)/, /^\/dealer/, /^\/customer(\/|$)/,
  /^\/checkout(\/|$)/, /^\/order-success(\/|$)/, /^\/signin(\/|$)/, /^\/signup(\/|$)/,
  /^\/wishlist(\/|$)/, /^\/compare(\/|$)/,
];

/** Fixed public pages: title and description (kept in step with the pages' own <Seo>) */
const STATIC_PAGES: Record<string, { title: string; description: string; h1?: string }> = {
  "/about": { title: "About Us", description: "{site}, a member of the Golchha Organization, is the authorized Dahua distributor in Nepal, bringing surveillance, networking, storage, computing and POS technology from global brands to dealers and businesses nationwide." },
  "/who-we-are": { title: "Who We Are", description: "Meet {site}: a Golchha Organization company distributing genuine surveillance, networking and IT hardware across Nepal, with warranty and service support." },
  "/contact": { title: "Contact Us", description: "Talk to {site}: dealer and partner enquiries, project quotations, warranty claims and service support. Golchha House, Ganabahal, Kathmandu." },
  "/solutions": { title: "IT & Security Solutions", description: "Surveillance, networking, storage, laptops, gaming and accessories: complete technology categories from {site}, with genuine warranty and local support." },
  "/channel-partner": { title: "Channel Partner & Solutions", description: "Become a {site} channel partner: genuine stock, dealer pricing and sales support across Nepal." },
  "/service-center": { title: "Service Center", description: "Book repairs, warranty claims and maintenance for CCTV, networking, POS and IT hardware at the {site} service desk in Kathmandu, and track your ticket." },
  "/stores": { title: "Our Store Locations", description: "Find {site} showrooms and service points, with opening hours, phone numbers and directions." },
  "/store-locations": { title: "Our Store Locations", description: "Find {site} showrooms and service points, with opening hours, phone numbers and directions." },
  "/offers": { title: "Special Offers & Hardware Promotions", description: "Limited-time deals, festive bundles and promotional packages on CCTV, networking and IT hardware from {site}." },
  "/requirement-finder": { title: "AI Requirement Finder", description: "Describe what you need and get matching CCTV, networking and IT products recommended by {site}." },
  "/emi": { title: "EMI Calculator", description: "Estimate monthly EMI instalments for CCTV, networking, POS and IT hardware purchases from {site}." },
  "/feedback": { title: "Feedback", description: "Share your experience with {site} products, installation and support services." },
  "/privacy": { title: "Privacy Policy", description: "How {site} collects, uses and protects your personal information." },
  "/terms": { title: "Terms & Conditions", description: "Terms and conditions for buying from and using the {site} website." },
  "/return-policy": { title: "Return Policy", description: "Returns, replacements and warranty claims for products bought from {site}." },
  "/blog": { title: "Blog & News", description: "News, product launches and technology guides from {site}." },
  "/blogs": { title: "Blog & News", description: "News, product launches and technology guides from {site}." },
  "/products": { title: "Product Catalog", description: "Browse genuine products from Dahua, Lenovo, Acer, HP, Posiflex and more: cameras, networking, storage, laptops, POS and accessories, with manufacturer warranty from {site}." },
};

/** Route patterns the app knows; anything else is a 404 */
const KNOWN = [
  /^\/$/, /^\/category\/[^/]+$/, /^\/brand\/[^/]+$/, /^\/product\/[^/]+$/, /^\/products(\/.*)?$/,
  /^\/search$/, /^\/solutions\/[^/]+$/, /^\/services\/[^/]+$/, /^\/corporate\/[^/]+$/,
  /^\/service-center\/[^/]+$/, ...Object.keys(STATIC_PAGES).map((p) => new RegExp(`^${p.replace(/[-/]/g, "\\$&")}$`)),
];

/* ----------------------------------------------------------------- renderer */

export interface RendererOptions {
  fetchJson: FetchJson;
  /** how long API answers are reused (they are also dropped whenever the content version changes) */
  ttlMs?: number;
}

export function createSeoRenderer({ fetchJson, ttlMs = 60_000 }: RendererOptions) {
  const cache = new Map<string, { at: number; value: Json | Json[] | null }>();
  let version = "";
  let versionCheckedAt = 0;

  const get = async (path: string): Promise<Json | Json[] | null> => {
    const now = Date.now();
    // An admin save changes the content version: forget everything at once
    if (now - versionCheckedAt > 3_000) {
      versionCheckedAt = now;
      const v = str((await fetchJson("/api/store/content-version/").catch(() => null) as Json | null)?.version);
      if (v && v !== version) {
        version = v;
        cache.clear();
      }
    }
    const hit = cache.get(path);
    if (hit && now - hit.at < ttlMs) return hit.value;
    // Errors (API down, timeout) are not cached and reach the caller, which then serves the plain page
    const value = await fetchJson(path);
    if (cache.size > 500) cache.delete(cache.keys().next().value as string);
    cache.set(path, { at: now, value });
    return value;
  };
  const getObj = async (path: string) => {
    const v = await get(path);
    return v && !Array.isArray(v) ? v : null;
  };
  const getList = async (path: string) => {
    const v = await get(path);
    if (Array.isArray(v)) return v;
    const results = v && (v as Json).results;
    return Array.isArray(results) ? (results as Json[]) : [];
  };

  const site = async (): Promise<Site> => {
    const c = (await getObj("/api/store/current-company/").catch(() => null)) || {};
    return {
      name: str(c.name) || "Eon Technology",
      description: str(c.description) || "Authorized distributor of CCTV, security surveillance, networking and IT hardware in Nepal.",
      logo: str(c.logo) || "/eontechnology-logo.png",
      phone: str(c.phone),
      email: str(c.email),
      address: str(c.address),
    };
  };

  /** Build the meta for one URL. `origin` is e.g. "https://eontechnology.com.np" */
  async function render(rawPath: string, origin: string): Promise<PageMeta> {
    const pathname = decodeURI((rawPath.split("?")[0] || "/").replace(/\/+$/, "") || "/");
    const s = await site();
    const fill = (t: string) => t.replace(/\{site\}/g, s.name);
    const page = (p: Partial<PageMeta> & { title: string }): PageMeta => ({
      status: 200,
      description: s.description,
      canonical: `${origin}${pathname === "/" ? "/" : pathname}`,
      image: absolute(origin, s.logo),
      type: "website",
      robots: "",
      jsonLd: [],
      body: "",
      ...p,
      title: p.title.includes(s.name) ? p.title : `${p.title} | ${s.name}`,
    });
    const crumbs = (items: { name: string; path?: string }[]): JsonLd => ({
      "@type": "BreadcrumbList",
      itemListElement: items.map((it, i) => ({
        "@type": "ListItem", position: i + 1, name: it.name, ...(it.path ? { item: `${origin}${it.path}` } : {}),
      })),
    });
    const notFound = () =>
      page({ status: 404, title: "Page Not Found", robots: "noindex, follow",
             body: `<h1>Page not found</h1><p>The page you are looking for does not exist. <a href="/">Go to the home page</a>.</p>` });
    const productLinks = (products: Json[], limit = 60) =>
      products.length
        ? `<ul>${products.slice(0, limit).map((p) => `<li><a href="/product/${encodeURIComponent(str(p.slug))}">${escapeHtml(p.name)}</a></li>`).join("")}</ul>`
        : "";

    // Private / account pages: never indexed (the title is what the browser tab shows until the page sets its own)
    if (PRIVATE.some((re) => re.test(pathname))) {
      const names: [RegExp, string][] = [
        [/^\/admin/, "Admin Panel"], [/^\/sales/, "Sales Portal"], [/^\/support/, "Customer Service"],
        [/^\/dealer/, "Dealer Portal"], [/^\/customer/, "My Account"], [/^\/checkout/, "Checkout"],
        [/^\/order-success/, "Order Confirmed"], [/^\/signin/, "Sign In"], [/^\/signup/, "Create Account"],
        [/^\/wishlist/, "My Wishlist"], [/^\/compare/, "Compare Products"],
      ];
      const title = names.find(([re]) => re.test(pathname))?.[1] || "My Account";
      return page({ title, robots: "noindex, nofollow", body: "" });
    }

    // Search results: followed but not indexed (thin, endless combinations)
    if (pathname === "/search") {
      return page({ title: "Search Products", robots: "noindex, follow", canonical: `${origin}/search` });
    }

    // Home
    if (pathname === "/") {
      const [tree, brands] = await Promise.all([
        getList("/api/store/categories/?tree=true"),
        getList("/api/store/brands/"),
      ]);
      const title = `${s.name} | Nepal’s Leading ICT & Consumer Electronic Distributor`;
      const description = toDescription(`${s.name} is Nepal’s leading ICT and electronics distributor. ${s.description} Laptops, servers, surveillance, networking and more, with nationwide supply and after-sales service.`);
      return page({
        title, description,
        jsonLd: [
          {
            "@type": "Organization", name: s.name, url: `${origin}/`, logo: absolute(origin, s.logo), description: s.description,
            ...(s.phone || s.email ? { contactPoint: { "@type": "ContactPoint", contactType: "sales", ...(s.phone ? { telephone: s.phone } : {}), ...(s.email ? { email: s.email } : {}), areaServed: "NP" } } : {}),
            ...(s.address ? { address: { "@type": "PostalAddress", streetAddress: s.address, addressCountry: "NP" } } : {}),
          },
          {
            "@type": "WebSite", name: s.name, url: `${origin}/`,
            potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${origin}/search?q={search_term_string}` }, "query-input": "required name=search_term_string" },
          },
        ],
        body: `<h1>${escapeHtml(s.name)}</h1><p>${escapeHtml(description)}</p>`
          + (tree.length ? `<h2>Product categories</h2><ul>${tree.map((c) => `<li><a href="/category/${encodeURIComponent(str(c.slug))}">${escapeHtml(c.name)}</a></li>`).join("")}</ul>` : "")
          + (brands.length ? `<h2>Brands</h2><ul>${brands.map((b) => `<li><a href="/brand/${encodeURIComponent(str(b.slug))}">${escapeHtml(b.name)}</a></li>`).join("")}</ul>` : ""),
      });
    }

    // Product
    let m = pathname.match(/^\/product\/([^/]+)$/);
    if (m) {
      const p = await getObj(`/api/store/products/${encodeURIComponent(m[1])}/`);
      if (!p || !p.slug || p.is_active === false) return notFound();
      const name = str(p.name);
      const specs = list(p.specs);
      const model = getModelCode({ name, specs });
      const hasModel = model && model !== name;
      const features = list(p.features).length ? list(p.features) : list(p.keySpecifications);
      const description = toDescription(str(p.description) || features.slice(0, 3).join(". ") || `${name} from ${s.name}.`);
      const images = [str(p.image), ...list(p.images)].filter(Boolean).map((u) => absolute(origin, u));
      const hierarchy = (Array.isArray(p.category_hierarchy) ? p.category_hierarchy : []) as Json[];
      const trail = hierarchy.length
        ? hierarchy.map((c) => ({ name: str(c.name), path: `/category/${str(c.slug)}` }))
        : p.categorySlug ? [{ name: str(p.category_name), path: `/category/${str(p.categorySlug)}` }] : [];
      const brand = str(p.brand_name);
      const specRows = specs.slice(0, 30).map((line) => {
        const i = line.indexOf(":");
        return i > 0 ? `<tr><th>${escapeHtml(line.slice(0, i).trim())}</th><td>${escapeHtml(line.slice(i + 1).trim())}</td></tr>` : `<tr><td colspan="2">${escapeHtml(line)}</td></tr>`;
      }).join("");
      return page({
        title: `${name}${hasModel && !name.includes(model) ? ` (${model})` : ""}`,
        description, type: "product", image: images[0] || absolute(origin, s.logo),
        canonical: `${origin}/product/${encodeURIComponent(str(p.slug))}`,
        jsonLd: [
          {
            // No price: the site does not show prices, and structured data must match the page
            "@type": "Product", name, description: toDescription(str(p.description) || features.join(". "), 500),
            image: images.length ? images : undefined,
            ...(hasModel ? { mpn: model, sku: model } : {}),
            ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
            ...(p.category_name ? { category: str(p.category_name) } : {}),
            url: `${origin}/product/${encodeURIComponent(str(p.slug))}`,
          },
          crumbs([{ name: "Home", path: "/" }, ...trail, { name }]),
        ],
        body: `<nav aria-label="Breadcrumb"><a href="/">Home</a>${trail.map((t) => ` › <a href="${t.path}">${escapeHtml(t.name)}</a>`).join("")}</nav>`
          + `<h1>${escapeHtml(name)}</h1>`
          + (brand || hasModel ? `<p>${brand ? `Brand: ${escapeHtml(brand)}` : ""}${brand && hasModel ? " · " : ""}${hasModel ? `Model: ${escapeHtml(model)}` : ""}</p>` : "")
          + (images[0] ? `<img src="${escapeHtml(images[0])}" alt="${escapeHtml(name)}" width="480" height="480">` : "")
          + paragraphs(str(p.description))
          + (features.length ? `<h2>Key features</h2><ul>${features.slice(0, 20).map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>` : "")
          + (specRows ? `<h2>Specifications</h2><table>${specRows}</table>` : "")
          + paragraphs(str(p.details) === str(p.description) ? "" : str(p.details)),
      });
    }

    // Category
    m = pathname.match(/^\/category\/([^/]+)$/);
    if (m) {
      const slug = m[1];
      const virtual: Record<string, string> = { all: "All Products", "new-arrivals": "New Arrivals", "best-price": "Best Price", popular: "Popular Products" };
      const c = virtual[slug] ? { name: virtual[slug], slug, description: "" } : await getObj(`/api/store/categories/${encodeURIComponent(slug)}/`);
      if (!c || !c.slug) return notFound();
      const name = str(c.name);
      const products = virtual[slug] ? [] : await getList(`/api/store/products/?category=${encodeURIComponent(slug)}`);
      const children = (Array.isArray(c.children) ? c.children : []) as Json[];
      const description = toDescription(str(c.description) || `Browse ${products.length ? `${products.length} ` : ""}${name} products at ${s.name}: genuine stock with warranty, installation and after-sales support in Nepal.`);
      const trail = c.parent_slug ? [{ name: str(c.parent_name), path: `/category/${str(c.parent_slug)}` }] : [];
      return page({
        title: name, description,
        image: c.image ? absolute(origin, str(c.image)) : products[0]?.image ? absolute(origin, str(products[0].image)) : absolute(origin, s.logo),
        canonical: `${origin}/category/${encodeURIComponent(slug)}`,
        jsonLd: [
          {
            "@type": "CollectionPage", name, description, url: `${origin}/category/${encodeURIComponent(slug)}`,
            mainEntity: {
              "@type": "ItemList", numberOfItems: products.length,
              itemListElement: products.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${origin}/product/${str(p.slug)}`, name: str(p.name) })),
            },
          },
          crumbs([{ name: "Home", path: "/" }, ...trail, { name }]),
        ],
        body: `<nav aria-label="Breadcrumb"><a href="/">Home</a>${trail.map((t) => ` › <a href="${t.path}">${escapeHtml(t.name)}</a>`).join("")}</nav>`
          + `<h1>${escapeHtml(name)}</h1><p>${escapeHtml(description)}</p>`
          + (children.length ? `<h2>Categories</h2><ul>${children.map((ch) => `<li><a href="/category/${encodeURIComponent(str(ch.slug))}">${escapeHtml(ch.name)}</a></li>`).join("")}</ul>` : "")
          + (products.length ? `<h2>Products</h2>${productLinks(products)}` : ""),
      });
    }

    // Brand
    m = pathname.match(/^\/brand\/([^/]+)$/);
    if (m) {
      const b = await getObj(`/api/store/brands/${encodeURIComponent(m[1])}/`);
      if (!b || !b.slug) return notFound();
      const name = str(b.name);
      const products = await getList(`/api/store/products/?brand=${encodeURIComponent(str(b.slug))}`);
      const description = toDescription(str(b.description) || `Shop genuine ${name} products at ${s.name}${products.length ? `: ${products.length} models` : ""} – authorized distributor in Nepal with warranty and after-sales support.`);
      return page({
        title: `${name} Products`, description,
        image: absolute(origin, str(b.logo) || s.logo),
        canonical: `${origin}/brand/${encodeURIComponent(str(b.slug))}`,
        jsonLd: [
          {
            "@type": "CollectionPage", name: `${name} Products`, description, url: `${origin}/brand/${encodeURIComponent(str(b.slug))}`,
            about: { "@type": "Brand", name, ...(b.logo ? { logo: absolute(origin, str(b.logo)) } : {}) },
            mainEntity: {
              "@type": "ItemList", numberOfItems: products.length,
              itemListElement: products.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${origin}/product/${str(p.slug)}`, name: str(p.name) })),
            },
          },
          crumbs([{ name: "Home", path: "/" }, { name }]),
        ],
        body: `<h1>${escapeHtml(name)}</h1><p>${escapeHtml(description)}</p>${productLinks(products)}`,
      });
    }

    // Solution
    m = pathname.match(/^\/solutions\/([^/]+)$/);
    if (m) {
      const sol = await getObj(`/api/store/solutions/${encodeURIComponent(m[1])}/`);
      if (!sol || !sol.slug) return notFound();
      const title = str(sol.title);
      const description = toDescription(str(sol.summary) || str(sol.description) || `${title} from ${s.name}.`);
      return page({
        title: `${title} Solutions`, description, type: "article",
        image: sol.image ? absolute(origin, str(sol.image)) : absolute(origin, s.logo),
        jsonLd: [crumbs([{ name: "Home", path: "/" }, { name: "Solutions", path: "/solutions" }, { name: title }])],
        body: `<h1>${escapeHtml(title)}</h1>${paragraphs(str(sol.description) || description)}`,
      });
    }

    // Fixed pages
    const fixed = STATIC_PAGES[pathname];
    if (fixed) {
      return page({
        title: fixed.title, description: toDescription(fill(fixed.description)),
        body: `<h1>${escapeHtml(fixed.h1 || fixed.title)}</h1><p>${escapeHtml(fill(fixed.description))}</p>`,
      });
    }

    // Service, corporate and service-center pages built in the admin (home-page content)
    m = pathname.match(/^\/(services|corporate|service-center)\/([^/]+)$/);
    if (m) {
      const field = { services: "services_nav_pages", corporate: "corporate_nav_pages", "service-center": "services_items" }[m[1]]!;
      const content = await get("/api/store/home-content/");
      const home = (Array.isArray(content) ? content[0] : content) as Json | null;
      const items = (Array.isArray(home?.[field]) ? home![field] : []) as Json[];
      const slugOf = (it: Json) => str(it.slug || it.id).toLowerCase();
      const item = items.find((it) => slugOf(it) === m![2].toLowerCase());
      if (item) {
        const title = str(item.title);
        const intro = str(item.overview_intro) || str(item.desc) || str(item.description);
        const sections = (Array.isArray(item.detail_sections) ? item.detail_sections : []) as Json[];
        return page({
          title, description: toDescription(intro || `${title} – ${s.name}.`), type: "article",
          // /corporate/about-us is the same page as /about
          ...(m[1] === "corporate" && m[2].toLowerCase() === "about-us" ? { canonical: `${origin}/about` } : {}),
          image: item.hero_image ? absolute(origin, str(item.hero_image)) : absolute(origin, s.logo),
          jsonLd: [crumbs([{ name: "Home", path: "/" }, { name: title }])],
          body: `<h1>${escapeHtml(str(item.overview_heading) || title)}</h1>${paragraphs(intro)}${paragraphs(str(item.overview_continuation))}`
            + sections.slice(0, 8).map((sec) => `<h2>${escapeHtml(sec.heading)}</h2>${paragraphs(str(sec.description), 3)}`).join(""),
        });
      }
    }

    // Other known pages (service / corporate / service-center details, catalog paths): indexable defaults
    if (KNOWN.some((re) => re.test(pathname))) {
      const last = pathname.split("/").filter(Boolean).pop() || "";
      const title = last.replace(/[-_]+/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
      return page({ title: title || s.name, body: `<h1>${escapeHtml(title || s.name)}</h1>` });
    }

    return notFound();
  }

  return { render };
}

/* ----------------------------------------------------------------- HTML */

const HEAD_START = "<!--seo:start-->";
const HEAD_END = "<!--seo:end-->";

/**
 * Put the page's tags into <head> (between the seo markers) and its snapshot into #root.
 * Every tag carries data-rh="true": the browser app removes them on start (src/main.tsx)
 * and the page's own <Seo> renders the live ones, so nothing is duplicated.
 */
export function injectSeo(html: string, meta: PageMeta): string {
  const tag = (attrs: string) => `<meta data-rh="true" ${attrs} />`;
  const head = [
    `<title data-rh="true">${escapeHtml(meta.title)}</title>`,
    tag(`name="description" content="${escapeHtml(meta.description)}"`),
    meta.robots ? tag(`name="robots" content="${escapeHtml(meta.robots)}"`)
                : tag(`name="robots" content="index, follow, max-image-preview:large, max-snippet:-1"`),
    `<link data-rh="true" rel="canonical" href="${escapeHtml(meta.canonical)}" />`,
    tag(`property="og:site_name" content="${escapeHtml(meta.title.split(" | ").pop())}"`),
    tag(`property="og:title" content="${escapeHtml(meta.title)}"`),
    tag(`property="og:description" content="${escapeHtml(meta.description)}"`),
    tag(`property="og:type" content="${meta.type}"`),
    tag(`property="og:url" content="${escapeHtml(meta.canonical)}"`),
    tag(`property="og:image" content="${escapeHtml(meta.image)}"`),
    tag(`property="og:locale" content="en_US"`),
    tag(`name="twitter:card" content="summary_large_image"`),
    tag(`name="twitter:title" content="${escapeHtml(meta.title)}"`),
    tag(`name="twitter:description" content="${escapeHtml(meta.description)}"`),
    tag(`name="twitter:image" content="${escapeHtml(meta.image)}"`),
    ...meta.jsonLd.map((d) => `<script data-rh="true" type="application/ld+json">${jsonLdScript(d)}</script>`),
  ].join("\n    ");

  let out = html;
  const a = out.indexOf(HEAD_START);
  const b = out.indexOf(HEAD_END);
  if (a >= 0 && b > a) {
    out = out.slice(0, a + HEAD_START.length) + "\n    " + head + "\n    " + out.slice(b);
  } else {
    out = out.replace(/<title>[\s\S]*?<\/title>/, "").replace("</head>", `    ${head}\n  </head>`);
  }
  if (meta.body) {
    out = out.replace('<div id="root"></div>', `<div id="root"><div class="seo-snapshot">${meta.body}</div></div>`);
  }
  return out;
}
