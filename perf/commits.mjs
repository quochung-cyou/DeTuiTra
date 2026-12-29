// Attribute React commits to components: which function components actually re-rendered in each commit.
import { chromium } from 'playwright-core';
const BASE = process.argv[2] || 'http://127.0.0.1:4176', SECONDS = +(process.argv[3] || 8);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['notifications'] });
await ctx.addInitScript(() => {
  const counts = (window.__cc = {}); window.__commitLog = [];
  const name = (f) => f.type && (f.type.displayName || f.type.name || (f.type.render && (f.type.render.displayName || f.type.render.name)) || (f.type.type && f.type.type.name));
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, renderers: new Map(), isDisabled: false, inject(r) { return 1; }, onCommitFiberRoot(id, root) {
    const changed = []; const walk = (f) => { for (; f; f = f.sibling) { const alt = f.alternate;
      if ([0, 11, 14, 15].includes(f.tag) && alt && (f.memoizedProps !== alt.memoizedProps || f.memoizedState !== alt.memoizedState)) changed.push(name(f) || 'anon');
      if (f.child) walk(f.child); } };
    walk(root.current.child);
    window.__commitLog.push([Math.round(performance.now()), changed.slice(0, 6).join(',')]);
    for (const n of new Set(changed)) counts[n] = (counts[n] || 0) + 1;
  }, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {}, onScheduleFiberRoot() {} };
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.goto(BASE + '/login');
await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.tap('button[type=submit]');
await page.waitForFunction(() => [...document.querySelectorAll('button')].filter(b => b.textContent.includes('Xem chi tiết')).length === 6);
await page.waitForTimeout(2500);
await page.locator('div.overflow-hidden', { hasText: 'Quỹ lớp (stress)' }).last().getByRole('button', { name: /Xem chi tiết/ }).tap();
await page.waitForFunction(() => [...document.querySelectorAll('h3')].some(h => h.textContent.includes('Số giao dịch') && parseInt(h.parentElement.nextElementSibling?.textContent) >= 500));
await page.waitForTimeout(1500);
await page.evaluate(() => { for (const k in window.__cc) delete window.__cc[k]; window.__commitLog.length = 0; });
await page.waitForTimeout(SECONDS * 1000);
const r = await page.evaluate(() => ({ counts: window.__cc, log: window.__commitLog }));
console.log(`idle ${SECONDS}s on fund page: ${r.log.length} commits`);
console.log(Object.entries(r.counts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${v}x ${k}`).join('\n'));
console.log('first commits:', JSON.stringify(r.log.slice(0, 8)));
await page.goto('about:blank'); await new Promise(r => setTimeout(r, 400)); await b.close();
