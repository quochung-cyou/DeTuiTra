// Micro-benchmark: how long until the 500-transaction fund's data is on screen, per build variant.
// Usage: node fundload.mjs <label>=<baseUrl> [<label>=<baseUrl> ...]   (emulator + proxy must be running)
import { chromium } from 'playwright-core';
const variants = process.argv.slice(2).map((a) => a.split(/=(.*)/s).slice(0, 2));
const N = +(process.env.N || 5);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const b = await chromium.launch({ channel: 'chrome', headless: true });
for (const [label, base] of variants) {
  const first = [], dash = [];
  for (let i = 0; i < N; i++) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['notifications'] });
    await ctx.addInitScript(() => { document.addEventListener('pointerdown', () => { window.__tap = performance.now(); }, true); });
    await ctx.route((u) => !['127.0.0.1', 'localhost'].includes(u.hostname), (r) => r.abort());
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: 12 * 1024 * 1024 / 8, uploadThroughput: 6 * 1024 * 1024 / 8 });
    await page.goto(base + '/login');
    await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123');
    const t0 = Date.now(); await page.tap('button[type=submit]');
    await page.waitForFunction(() => [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('Xem chi tiết')).length === 6, null, { timeout: 20000 });
    dash.push(Date.now() - t0);
    await page.waitForTimeout(2500);
    await page.locator('div.overflow-hidden', { hasText: 'Quỹ lớp (stress)' }).last().getByRole('button', { name: /Xem chi tiết/ }).tap();
    const t = await page.evaluate(() => new Promise((res) => { const t0 = window.__tap; const f = () => { if (performance.now() - t0 > 30000) return res(null); if ([...document.querySelectorAll('h3')].some((h) => h.textContent.includes('Số giao dịch') && parseInt(h.parentElement.nextElementSibling?.textContent) >= 500)) res(performance.now() - t0); else setTimeout(f, 20); }; f(); }));
    console.log('  iter', i, 'data shown after', t && Math.round(t), 'ms'); first.push(t ?? NaN);
    await page.goto('about:blank'); await new Promise((r) => setTimeout(r, 400)); await ctx.close();
  }
  console.log(`${label.padEnd(10)} first-ever fund open (500 tx) median ${Math.round(med(first))} ms  [${first.map(Math.round).join(', ')}]   login->dashboard (wall) median ${Math.round(med(dash))} ms`);
}
await b.close();
