// Home "time-to-numbers" + Firestore bytes, 4x CPU throttle. Usage: node overview_bench.mjs <baseUrl> [label]
// Scenarios: cold (fresh browser profile, login) and return (same profile, reload: local caches warm).
import { chromium } from 'playwright-core';
const BASE = process.argv[2], LABEL = process.argv[3] || BASE;
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await ctx.route((u) => !['127.0.0.1', 'localhost'].includes(u.hostname), (r) => r.abort());
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await cdp.send('Network.enable');
let bytes = 0; const fsReq = new Set();
cdp.on('Network.requestWillBeSent', (e) => { if (e.request.url.includes(':8080')) fsReq.add(e.requestId); });
cdp.on('Network.dataReceived', (e) => { if (fsReq.has(e.requestId)) bytes += e.dataLength; });
const numbers = () => page.waitForFunction(() => /Được nhận lại/.test(document.body.innerText) && !document.querySelector('main .animate-pulse'), null, { timeout: 60000 });
const run = async (name, go) => {
  bytes = 0; const t0 = Date.now(); await go(); await numbers(); const t = Date.now() - t0; await page.waitForTimeout(4000);
  console.log(`${LABEL}  ${name.padEnd(22)} time-to-numbers=${t}ms  firestore-bytes(+4s)=${bytes}`);
};
await run('cold login', async () => {
  await page.goto(BASE + '/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.tap('button[type=submit]');
});
await run('return visit (reload)', () => page.reload());
await run('return visit #2', () => page.reload());
await b.close();
