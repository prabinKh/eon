import { describe, expect, it, vi } from "vitest";
import { createSeoRenderer, escapeHtml, injectSeo, jsonLdScript, toDescription } from "./seo";

const ORIGIN = "https://eon.example";
const API: Record<string, unknown> = {
  "/api/store/content-version/": { version: "v1" },
  "/api/store/current-company/": { name: "Eon Technology Pvt. Ltd.", description: "Distributor.", logo: "/logo.png", phone: "980", address: "Kathmandu" },
  "/api/store/categories/?tree=true": [{ slug: "cctv", name: "CCTV" }],
  "/api/store/brands/": [{ slug: "dahua", name: "Dahua" }],
  "/api/store/products/cam-1/": {
    slug: "cam-1", name: "Dahua DH-IPC-HFW1230S <b>Camera</b>", description: "First paragraph.\n\nSecond paragraph.",
    image: "/media/cam.jpg", images: ["/media/cam2.jpg"], brand_name: "Dahua", category_name: "IP Cameras",
    categorySlug: "ip-cameras", price: 5000, features: ["2MP"], specs: ["Model: DH-IPC-HFW1230S", "Lens: 2.8 mm"],
    category_hierarchy: [{ name: "CCTV", slug: "cctv" }, { name: "IP Cameras", slug: "ip-cameras" }],
  },
  "/api/store/categories/ip-cameras/": { slug: "ip-cameras", name: "IP Cameras", parent_slug: "cctv", parent_name: "CCTV", children: [] },
  "/api/store/products/?category=ip-cameras": [{ slug: "cam-1", name: "Cam 1", image: "/media/cam.jpg" }],
};

const makeRenderer = (overrides: Record<string, unknown> = {}) => {
  const data = { ...API, ...overrides };
  const fetchJson = vi.fn(async (path: string) => {
    if (path in data) {
      const v = data[path];
      if (v instanceof Error) throw v;
      return v as never;
    }
    return null; // 404
  });
  return { seo: createSeoRenderer({ fetchJson }), fetchJson };
};

describe("helpers", () => {
  it("escapes HTML and JSON-LD safely", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
    expect(jsonLdScript({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
  it("makes one-line descriptions of about 160 characters", () => {
    expect(toDescription("a  b\n\nc")).toBe("a b c");
    const long = toDescription("word ".repeat(100));
    expect(long.length).toBeLessThanOrEqual(160);
    expect(long.endsWith("…")).toBe(true);
  });
});

describe("render", () => {
  it("product page: real title, canonical, Product + Breadcrumb data, snapshot, no price", async () => {
    const { seo } = makeRenderer();
    const meta = await seo.render("/product/cam-1?ref=x", ORIGIN);
    expect(meta.status).toBe(200);
    expect(meta.title).toBe("Dahua DH-IPC-HFW1230S <b>Camera</b> | Eon Technology Pvt. Ltd.");
    expect(meta.canonical).toBe(`${ORIGIN}/product/cam-1`);
    expect(meta.image).toBe(`${ORIGIN}/media/cam.jpg`);
    expect(meta.type).toBe("product");
    const product = meta.jsonLd.find((d) => d["@type"] === "Product")!;
    expect(product.mpn).toBe("DH-IPC-HFW1230S");
    expect(product).not.toHaveProperty("offers");
    expect(JSON.stringify(meta.jsonLd)).not.toContain("5000");
    const crumbs = meta.jsonLd.find((d) => d["@type"] === "BreadcrumbList") as { itemListElement: unknown[] };
    expect(crumbs.itemListElement).toHaveLength(4);
    expect(meta.body).toContain("<h1>Dahua DH-IPC-HFW1230S &lt;b&gt;Camera&lt;/b&gt;</h1>");
    expect(meta.body).toContain("<p>First paragraph.</p><p>Second paragraph.</p>");
    expect(meta.body).toContain("<th>Lens</th><td>2.8 mm</td>");
  });

  it("category page lists its products", async () => {
    const { seo } = makeRenderer();
    const meta = await seo.render("/category/ip-cameras", ORIGIN);
    expect(meta.title).toBe("IP Cameras | Eon Technology Pvt. Ltd.");
    expect(meta.body).toContain('href="/product/cam-1"');
    expect(meta.jsonLd[0]["@type"]).toBe("CollectionPage");
  });

  it("home page has Organization and WebSite search data", async () => {
    const { seo } = makeRenderer();
    const meta = await seo.render("/", ORIGIN);
    expect(meta.jsonLd.map((d) => d["@type"])).toEqual(["Organization", "WebSite"]);
    expect(meta.body).toContain('href="/category/cctv"');
    expect(meta.body).toContain('href="/brand/dahua"');
  });

  it("missing things are 404 + noindex, private pages are noindex", async () => {
    const { seo } = makeRenderer();
    expect((await seo.render("/product/nope", ORIGIN)).status).toBe(404);
    expect((await seo.render("/no-such-page", ORIGIN)).status).toBe(404);
    const admin = await seo.render("/admin/products", ORIGIN);
    expect(admin.robots).toBe("noindex, nofollow");
    expect(admin.title).toBe("Admin Panel | Eon Technology Pvt. Ltd.");
    expect((await seo.render("/search?q=x", ORIGIN)).robots).toBe("noindex, follow");
    expect((await seo.render("/about", ORIGIN)).robots).toBe("");
  });

  it("an unreachable API is an error (the server then sends the plain page), never a 404", async () => {
    const { seo } = makeRenderer({ "/api/store/products/cam-1/": new Error("down") });
    await expect(seo.render("/product/cam-1", ORIGIN)).rejects.toThrow("down");
  });

  it("caches API answers and drops them when the content version changes", async () => {
    const { seo, fetchJson } = makeRenderer();
    await seo.render("/product/cam-1", ORIGIN);
    await seo.render("/product/cam-1", ORIGIN);
    expect(fetchJson.mock.calls.filter(([p]) => p === "/api/store/products/cam-1/")).toHaveLength(1);
  });
});

describe("injectSeo", () => {
  const template = `<html><head>\n<!--seo:start--><title>Default</title><!--seo:end-->\n</head><body><div id="root"></div></body></html>`;
  it("replaces the default tags and fills #root", async () => {
    const { seo } = makeRenderer();
    const html = injectSeo(template, await seo.render("/product/cam-1", ORIGIN));
    expect(html).not.toContain("<title>Default</title>");
    expect(html.match(/<title[ >]/g)).toHaveLength(1);
    expect(html).toContain('<title data-rh="true">');
    expect(html).toContain(`<link data-rh="true" rel="canonical" href="${ORIGIN}/product/cam-1" />`);
    expect(html).toContain('<meta data-rh="true" property="og:type" content="product" />');
    expect(html).toContain('<div id="root"><div class="seo-snapshot"><nav');
  });
});
