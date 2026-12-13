import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
for (const url of ["https://www.dahuatech.com/products/memory/internal-ssd/c910/ssd-c910n512g", "https://antesports.com/search?q=mk1200"]) {
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: "networkidle", timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(5000);
  const r = await p.evaluate(() => ({
    imgs: [...document.images].map((i) => ({ src: i.currentSrc || i.src, w: i.naturalWidth, y: Math.round(i.getBoundingClientRect().top + scrollY), alt: i.alt }))
      .filter((i) => i.w >= 200 && i.y > 150 && i.y < 2500 && !/nav|menu|logo|language/i.test(i.src)),
    prods: [...document.querySelectorAll('a[href*="/products/"]')].map((a) => `${a.href} | ${a.innerText.replace(/\s+/g, " ").slice(0, 60)}`).filter((t) => /mk1200|km1200|mini|60%/i.test(t)),
  }));
  console.log("\n==", url); r.imgs.slice(0, 10).forEach((i) => console.log("  ", i.w, "y" + i.y, i.src.slice(0, 150), "|", i.alt.slice(0, 40)));
  [...new Set(r.prods)].slice(0, 6).forEach((t) => console.log("   prod", t));
  await p.close();
}
await browser.close();
