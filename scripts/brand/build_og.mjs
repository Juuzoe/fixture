// Builds the link-preview image (src/app/opengraph-image.png, 1200 x 630) from the running site, so it uses the real
// typeface, tokens and hallmark and cannot drift from them. Needs the dev server up and a Chromium for Playwright:
//
//     npm run dev                         (in another terminal)
//     node scripts/brand/build_og.mjs     (BASE=http://localhost:3000 by default)
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 1 });
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.evaluate(async () => {
  const logo = document.querySelector("header a svg")?.outerHTML ?? "";
  document.documentElement.dataset.backdrop = "halftone";
  document.body.innerHTML = `
    <div class="band band-hero" style="position:relative;width:1200px;height:630px;display:flex;flex-direction:column;justify-content:space-between;padding:64px 72px;color:var(--on-night)">
      <span class="hero-mark" style="inline-size:500px;inset-inline-end:-36px;animation:none"></span>
      <div style="transform:scale(1.9);transform-origin:left top;color:var(--on-night)">${logo}</div>
      <div style="display:flex;flex-direction:column;gap:20px;max-width:620px">
        <p style="font-family:var(--ff-display);font-weight:650;font-size:68px;line-height:1.05;letter-spacing:-0.02em">Help at home, from pros we check in person.</p>
        <p style="font-size:28px;line-height:1.35;color:var(--on-night-2)">Cleaners, handymen and gardeners in Birmingham, Sutton Coldfield and Solihull. The price and their share, up front.</p>
      </div>
    </div>`;
  await document.fonts.ready;
});
await page.waitForTimeout(500);
await page.screenshot({ path: "src/app/opengraph-image.png", clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log("wrote src/app/opengraph-image.png");
