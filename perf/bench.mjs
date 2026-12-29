// End-to-end performance benchmark for Để Tui Trả (PWA) on a throttled mobile profile.
// Usage: node bench.mjs --label baseline [--runs 5] [--idle 30] [--cpu 4] [--oneway 30] [--only a,b]
// Requires: emulators (seeded), proxy.mjs, serve.mjs running.  Results -> results/<label>.json
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > -1 ? process.argv[i + 1] : d; };
const LABEL = arg('label', 'run'), RUNS = +arg('runs', 5), IDLE_S = +arg('idle', 30), CPU = +arg('cpu', 4), ONE_WAY = +arg('oneway', 30);
const ONLY = arg('only', '') ? arg('only', '').split(',') : null;
const BASE = arg('base', 'http://127.0.0.1:4173'), PROXY = 'http://127.0.0.1:9300';
const FS_PORT = '8181', AUTH_PORT = '9199';
const BENCH_FUND = 'Quỹ lớp (stress)'; // 500 transactions

// ---------- in-page instrumentation ----------
const INIT = () => {
  const P = (window.__perf = { lcp: 0, fcp: 0, cls: 0, longtasks: [], events: [], commits: 0, tap: 0, skel: 0, skelLog: [] });
  const po = (type, cb, o = {}) => { try { new PerformanceObserver((l) => l.getEntries().forEach(cb)).observe({ type, buffered: true, ...o }); } catch {} };
  po('paint', (e) => { if (e.name === 'first-contentful-paint') P.fcp = e.startTime; });
  po('largest-contentful-paint', (e) => { P.lcp = e.startTime; });
  po('layout-shift', (e) => { if (!e.hadRecentInput) P.cls += e.value; });
  po('longtask', (e) => P.longtasks.push([e.startTime, e.duration]));
  po('event', (e) => { if (e.interactionId) P.events.push([e.name, e.startTime, e.duration]); }, { durationThreshold: 16 });
  // count React commits (works with production React via the devtools hook contract)
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true, renderers: new Map(), isDisabled: false,
    inject(r) { const id = this.renderers.size + 1; this.renderers.set(id, r); return id; },
    onCommitFiberRoot() { P.commits++; }, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {}, onScheduleFiberRoot() {},
  };
  document.addEventListener('pointerdown', () => { P.tap = performance.now(); }, true);
  // "skeleton episodes": number of times a loading skeleton (animate-pulse) appears (0 -> >0)
  let present = false;
  const check = () => { const now = !!document.querySelector('div.animate-pulse'); if (now && !present) { P.skel++; P.skelLog.push(Math.round(performance.now())); } present = now; };
  new MutationObserver(check).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  // visually settled: nothing in <main> still fading/sliding (inline-style opacity<1 or translated) and no finite animations running
  P.settled = () => {
    for (const a of document.getAnimations()) { const t = a.effect && a.effect.getComputedTiming(); if (a.playState === 'running' && t && isFinite(t.endTime) && !/^(animate-|radix)/.test(a.id || '')) return false; }
    for (const e of document.querySelectorAll('main [style*="opacity"], main [style*="transform"]')) {
      const cs = getComputedStyle(e);
      if (parseFloat(cs.opacity) < 0.99) return false;
      if (cs.transform !== 'none') { const m = new DOMMatrix(cs.transform); if (Math.abs(m.m41) > 0.5 || Math.abs(m.m42) > 0.5) return false; }
    }
    return true;
  };
  // settled check limited to one element's ancestor chain (ignores decorative infinite loops elsewhere on the page)
  P.chain = (sel) => { const el = document.querySelector(sel); if (!el) return false;
    for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (parseFloat(cs.opacity) < 0.99) return false;
      if (cs.transform !== 'none') { const m = new DOMMatrix(cs.transform); if (Math.abs(m.m41) > 0.5 || Math.abs(m.m42) > 0.5) return false; } }
    return !el.getAnimations({ subtree: true }).some((a) => a.playState === 'running' && isFinite(a.effect.getComputedTiming().endTime)); };
  // resolves with performance.now() when expression first true (or -1 on timeout)
  P.waitFor = (src, timeout, every) => new Promise((res) => {
    const f = new Function('return function(){ return (' + src + '); }')(); const t0 = performance.now();
    const tick = () => { let ok = false; try { ok = f(); } catch {} if (ok) return res(performance.now()); if (performance.now() - t0 > timeout) return res(-1); every ? setTimeout(tick, every) : requestAnimationFrame(tick); };
    tick();
  });
};

// ---------- helpers ----------
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const p95 = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)] : NaN; };
const r = (n, d = 1) => (Number.isFinite(n) ? Math.round(n * 10 ** d) / 10 ** d : null);
const proxy = async (p = '') => (await fetch(PROXY + '/' + p)).json();

const READY = {
  dashboard: `[...document.querySelectorAll('button')].filter(b=>b.textContent.includes('Xem chi tiết')).length===6 && !document.querySelector('div.animate-pulse')`,
  fund: `!document.querySelector('div.animate-pulse') && [...document.querySelectorAll('button')].some(b=>b.textContent.includes('Thêm giao dịch'))`,
  txFirstRow: `document.querySelectorAll('.mb-3.rounded-lg.p-4').length>=1`,
};

// close pages gracefully (navigate away so Firestore's channels end cleanly) before disposing a context
async function closeCtx(ctx) {
  for (const pg of ctx.pages()) { try { await pg.goto('about:blank'); } catch {} }
  await new Promise((r) => setTimeout(r, 400));
  await ctx.close();
}

async function closePage(pg) { try { await pg.goto('about:blank'); await new Promise((r) => setTimeout(r, 300)); } catch {} await pg.close(); }

async function newPage(ctx) {
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: (12 * 1024 * 1024) / 8, uploadThroughput: (6 * 1024 * 1024) / 8 });
  await cdp.send('Performance.enable');
  page._cdp = cdp; page._fsReq = 0; page._extBlocked = 0; page._errors = [];
  page.on('request', (rq) => { const u = rq.url(); if (u.includes(':' + FS_PORT + '/')) page._fsReq++; });
  page.on('pageerror', (e) => page._errors.push(String(e).slice(0, 160)));
  return page;
}
const cdpMetrics = async (page) => Object.fromEntries((await page._cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));

// A measurement window: call start(), do stuff, then end() -> metrics for that window
async function startWindow(page) {
  await proxy('reset');
  page._fsReq = 0;
  const s0 = await page.evaluate(() => { const P = window.__perf; return { now: performance.now(), lt: P.longtasks.length, ev: P.events.length, commits: P.commits, skel: P.skel, cls: P.cls, nodes: document.querySelectorAll('*').length }; });
  return { s0, m0: await cdpMetrics(page), fsReq0: 0 };
}
async function endWindow(page, w, extra = {}) {
  const s1 = await page.evaluate((s0) => {
    const P = window.__perf; const lts = P.longtasks.slice(s0.lt); const evs = P.events.slice(s0.ev);
    return { now: performance.now(), tbt: lts.reduce((a, [, d]) => a + Math.max(0, d - 50), 0), longTasks: lts.length, maxLongTask: Math.max(0, ...lts.map(([, d]) => d)),
      maxInteraction: Math.max(0, ...evs.map(([, , d]) => d)), commits: P.commits - s0.commits, skeletonEpisodes: P.skel - s0.skel, cls: P.cls - s0.cls, nodes: document.querySelectorAll('*').length,
      js: performance.getEntriesByType('resource').filter((e) => e.initiatorType === 'script' || /\.js(\?|$)/.test(e.name)).reduce((a, e) => a + e.transferSize, 0) };
  }, w.s0);
  const m1 = await cdpMetrics(page); const px = await proxy();
  const ms = (k) => (m1[k] - w.m0[k]) * 1000;
  return { ...s1, cpuBusyMs: ms('TaskDuration'), scriptMs: ms('ScriptDuration'), layoutMs: ms('LayoutDuration'), styleMs: ms('RecalcStyleDuration'), layoutCount: m1.LayoutCount - w.m0.LayoutCount,
    heapMB: m1.JSHeapUsedSize / 1048576, fsRequests: page._fsReq, fsKBdown: px.firestore.bytesDown / 1024, fsKBup: px.firestore.bytesUp / 1024, fsConns: px.firestore.connections, authKB: (px.auth.bytesDown + px.auth.bytesUp) / 1024, ...extra };
}
// time from last tap (or navigation start) to first-true / settled
async function waitReadySettled(page, readySrc, from = 'tap', timeout = 30000, settledSrc = 'window.__perf.settled()') {
  const t = await page.evaluate(async ([src, to, from, sSrc]) => {
    const P = window.__perf; const t0 = from === 'nav' ? 0 : P.tap;
    const ready = await P.waitFor(src, to);
    const settled = ready < 0 ? -1 : await P.waitFor(sSrc, to, 33);
    return { ready: ready < 0 ? null : ready - t0, settled: settled < 0 ? null : settled - t0, fcp: P.fcp, lcp: P.lcp };
  }, [readySrc, timeout, from, settledSrc]);
  return t;
}

async function login(page) {
  await page.fill('input[type=email]', 'bench@test.dev');
  await page.fill('input[type=password]', 'benchpass123');
  await page.tap('button[type=submit]');
}

// ---------- one full session ----------
async function runSession(browser, i) {
  const out = {};
  const mk = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ['notifications'], serviceWorkers: 'allow', ...opts });
    await ctx.addInitScript(INIT);
    await ctx.route((u) => !['127.0.0.1', 'localhost'].includes(u.hostname), (route) => route.abort());
    return ctx;
  };
  const want = (n) => !ONLY || ONLY.includes(n);

  // ===== S1: cold install + login -> dashboard =====
  const ctx1 = await mk(); const page = await newPage(ctx1);
  await proxy('reset');
  await page.goto(BASE + '/login', { waitUntil: 'load' });
  await page.waitForSelector('input[type=email]');
  out.loginPage = { fcp: await page.evaluate(() => window.__perf.fcp), lcp: await page.evaluate(() => window.__perf.lcp) };
  let w = await startWindow(page);
  await login(page);
  let t = await waitReadySettled(page, READY.dashboard, 'tap');
  out.loginToDashboard = await endWindow(page, w, { readyMs: t.ready, settledMs: t.settled });
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(2500); // let SW precache finish
  if (!out.loginToDashboard.readyMs) { await page.screenshot({ path: 'fail.png' }); console.error('PULSE', await page.evaluate(() => [...document.querySelectorAll('.animate-pulse')].map(e => e.className.slice(0,80)).slice(0,3)), 'BTN', await page.evaluate(() => [...document.querySelectorAll('button')].filter(b=>b.textContent.includes('Xem chi tiết')).length));
 console.error('URL', page.url(), (await page.evaluate(() => document.body.innerText)).slice(0, 300)); }
  if (!out.loginToDashboard.readyMs) throw new Error('dashboard never became ready; errors: ' + page._errors.join(' | '));

  // ===== S3: open the big fund =====
  const card = page.locator('div.overflow-hidden', { hasText: BENCH_FUND }).last();
  w = await startWindow(page);
  await card.getByRole('button', { name: /Xem chi tiết/ }).tap();
  t = await waitReadySettled(page, READY.fund, 'tap', 30000, `__perf.chain('[role=tablist]') && __perf.chain('[role=tabpanel]')`);
  // "data ready": the summary card shows all 500 transactions (i.e. the Firestore data has really arrived and rendered)
  const dataAt = await page.evaluate(async () => { const P = window.__perf; const x = await P.waitFor(`[...document.querySelectorAll('h3')].some(h=>h.textContent.includes('Số giao dịch') && parseInt(h.parentElement.nextElementSibling?.textContent)>=500)`, 60000, 25); return x < 0 ? null : x - P.tap; });
  out.openFund = await endWindow(page, w, { readyMs: t.ready, settledMs: t.settled, dataReadyMs: dataAt });
  // idle CPU on the fund page (decorative loops, timers)
  await page.waitForTimeout(1500);
  if (want('idleFund')) { w = await startWindow(page); await page.waitForTimeout(8000); out.idleFundPage = await endWindow(page, w, { seconds: 8 }); }

  // ===== S3b: transactions tab (500 rows) =====
  w = await startWindow(page);
  await page.getByRole('tab', { name: 'Giao dịch' }).tap();
  t = await waitReadySettled(page, READY.txFirstRow, 'tap');
  const rows = await page.evaluate(() => document.querySelectorAll('.mb-3.rounded-lg.p-4').length);
  out.openTxTab = await endWindow(page, w, { readyMs: t.ready, settledMs: t.settled, rows });
  await page.waitForTimeout(1000);

  // ===== S4: touch scroll through the list =====
  if (want('scroll')) {
    await page.evaluate(() => { const P = window.__perf; P.frames = []; let last = performance.now(); P.scrolling = true; const f = (n) => { P.frames.push(n - last); last = n; if (P.scrolling) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    w = await startWindow(page);
    await page.evaluate(() => document.querySelector('[data-radix-scroll-area-viewport]')?.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(300);
    const box = await page.evaluate(() => { const v = document.querySelector('[data-radix-scroll-area-viewport]'); const b = v.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height * 0.75, h: b.height }; });
    for (let k = 0; k < 6; k++) await page._cdp.send('Input.synthesizeScrollGesture', { x: box.x, y: box.y, yDistance: -(box.h * 0.6), speed: 1800, gestureSourceType: 'touch' });
    const fr = await page.evaluate(() => { const P = window.__perf; P.scrolling = false; return P.frames; });
    const sc = await endWindow(page, w);
    out.scroll = { ...sc, frames: fr.length, frameMedianMs: median(fr), frameP95Ms: p95(fr), jankFrames: fr.filter((x) => x > 33.4).length, jankPct: (100 * fr.filter((x) => x > 33.4).length) / Math.max(1, fr.length), worstFrameMs: Math.max(...fr) };
    await page.evaluate(() => document.querySelector('[data-radix-scroll-area-viewport]')?.scrollTo(0, 0)); await page.waitForTimeout(500);
  }

  // ===== S5: create a transaction =====
  if (want('create')) {
    const desc = `BENCH-${i}-${Date.now() % 100000}`;
    w = await startWindow(page);
    await page.getByRole('button', { name: /Thêm giao dịch/ }).first().tap();
    t = await waitReadySettled(page, `!!document.querySelector('[role=dialog] input')`, 'tap');
    out.openSheet = await endWindow(page, w, { readyMs: t.ready, settledMs: t.settled });
    await page.fill('[role=dialog] input[placeholder="Nhập mô tả giao dịch"]', desc);
    await page.getByRole('button', { name: '50.000', exact: true }).tap();
    await page.getByRole('button', { name: 'Chia đều', exact: true }).tap();
    await page.waitForTimeout(400);
    w = await startWindow(page);
    await page.locator('[role=dialog]').getByRole('button', { name: 'Thêm giao dịch', exact: true }).tap();
    const found = await page.evaluate(async (d) => { const P = window.__perf; const t0 = P.tap;
      const src = `(function(){const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);while(w.nextNode())if(w.currentNode.nodeValue.includes(${JSON.stringify(d)}))return true;return false;})()`;
      const row = await P.waitFor(src, 90000, 50);
      const closed = await P.waitFor(`!document.querySelector('[role=dialog]')`, 90000, 33);
      return { row: row < 0 ? null : row - t0, closed: closed < 0 ? null : closed - t0 }; }, desc);
    out.createTx = await endWindow(page, w, { rowVisibleMs: found.row, sheetClosedMs: found.closed });
    await page.waitForTimeout(1500);
  }

  // ===== S7: back navigation to dashboard =====
  w = await startWindow(page);
  await page.evaluate(() => { window.__perf.tap = performance.now(); history.back(); });
  t = await waitReadySettled(page, READY.dashboard, 'tap');
  out.backToDashboard = await endWindow(page, w, { readyMs: t.ready, settledMs: t.settled });

  const state = await ctx1.storageState({ indexedDB: true });

  // ===== S2b: warm relaunch (SW + HTTP cache present, authed) =====
  if (want('warm')) {
    await closePage(page);
    const p2 = await newPage(ctx1);
    await proxy('reset');
    w = { s0: { now: 0, lt: 0, ev: 0, commits: 0, skel: 0, cls: 0 }, m0: await cdpMetrics(p2) };
    await p2.goto(BASE + '/dashboard', { waitUntil: 'commit' });
    t = await waitReadySettled(p2, READY.dashboard, 'nav');
    out.warmRelaunch = await endWindow(p2, w, { readyMs: t.ready, settledMs: t.settled, fcp: t.fcp, lcp: t.lcp });

    // ===== S6: idle traffic / CPU =====
    if (IDLE_S > 0 && want('idle')) {
      await p2.waitForTimeout(1500);
      w = await startWindow(p2);
      await p2.waitForTimeout(IDLE_S * 1000);
      out.idle = await endWindow(p2, w, { seconds: IDLE_S });
    }
    // ===== S8: after relaunch, open the big fund again (data was cached last session) =====
    if (want('relaunchFund')) {
      w = await startWindow(p2);
      await p2.locator('div.overflow-hidden', { hasText: BENCH_FUND }).last().getByRole('button', { name: /Xem chi tiết/ }).tap();
      const tt = await waitReadySettled(p2, READY.fund, 'tap', 30000, `__perf.chain('[role=tablist]') && __perf.chain('[role=tabpanel]')`);
      const d2 = await p2.evaluate(async () => { const P = window.__perf; const x = await P.waitFor(`[...document.querySelectorAll('h3')].some(h=>h.textContent.includes('Số giao dịch') && parseInt(h.parentElement.nextElementSibling?.textContent)>=500)`, 60000, 25); return x < 0 ? null : x - P.tap; });
      out.relaunchOpenFund = await endWindow(p2, w, { readyMs: tt.ready, settledMs: tt.settled, dataReadyMs: d2 });
    }
    await closePage(p2);
  } else await closePage(page);
  await closeCtx(ctx1);

  // ===== S2: returning user, cold cache (e.g. first load after a deploy / cleared cache) =====
  if (want('authedCold')) {
    const ctx2 = await mk({ storageState: state }); const p3 = await newPage(ctx2);
    await proxy('reset');
    w = { s0: { now: 0, lt: 0, ev: 0, commits: 0, skel: 0, cls: 0 }, m0: await cdpMetrics(p3) };
    await p3.goto(BASE + '/dashboard', { waitUntil: 'commit' });
    t = await waitReadySettled(p3, READY.dashboard, 'nav');
    out.authedColdStart = await endWindow(p3, w, { readyMs: t.ready, settledMs: t.settled, fcp: t.fcp, lcp: t.lcp });
    await closeCtx(ctx2);
  }
  return out;
}

// ---------- main ----------
await proxy(`latency?ms=${ONE_WAY}`);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-features=Translate', '--no-first-run'] });
import { execSync } from 'node:child_process';
const runs = [];
for (let i = 0; i < RUNS; i++) {
  const t0 = Date.now();
  execSync('node cleanup.mjs', { stdio: 'ignore' }); // restore seeded state (no bulk reseed)
  try { runs.push(await runSession(browser, i)); console.log(`run ${i + 1}/${RUNS} ok in ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  catch (e) { console.error(`run ${i + 1} FAILED:`, e.message.split('\n')[0]); }
}
await browser.close();

// aggregate: median & p95 for every numeric metric
const agg = {};
for (const run of runs) for (const [sc, m] of Object.entries(run)) for (const [k, v] of Object.entries(m)) if (typeof v === 'number' && Number.isFinite(v)) ((agg[sc] ??= {})[k] ??= []).push(v);
const summary = Object.fromEntries(Object.entries(agg).map(([sc, ms]) => [sc, Object.fromEntries(Object.entries(ms).map(([k, v]) => [k, { median: r(median(v), 2), p95: r(p95(v), 2), n: v.length }]))]));
fs.mkdirSync('results', { recursive: true });
fs.writeFileSync(`results/${LABEL}.json`, JSON.stringify({ label: LABEL, when: new Date().toISOString(), config: { RUNS, IDLE_S, CPU, ONE_WAY, rttMs: ONE_WAY * 2 + 40 }, summary, runs }, null, 1));
console.log('saved results/' + LABEL + '.json  (' + runs.length + ' successful runs)');
