import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true });
for (const [n, w, h] of [['land', 844, 390], ['desk', 1280, 800]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, isMobile: h < 500, hasTouch: h < 500 });
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:5199/login'); await p.waitForTimeout(1800);
  await p.screenshot({ path: `shots/login-${n}.png` }); await ctx.close();
}
await b.close();
