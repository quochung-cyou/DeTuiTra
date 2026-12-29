// Opens every screen/sheet and reports text that spills out of its card, pages that scroll sideways, and
// ellipsis-truncated text. Usage: node overflow.mjs <baseUrl> [outDir]   (run stress-names.mjs first)
import { chromium } from 'playwright-core';
import fs from 'fs';
const BASE = process.argv[2] || 'http://127.0.0.1:5199'; const OUT = process.argv[3] || 'shots/overflow'; fs.mkdirSync(OUT, { recursive: true });
const VIEWPORTS = [['m360', { width: 360, height: 740, mobile: true }], ['land', { width: 844, height: 390, mobile: true }], ['d1280', { width: 1280, height: 800, mobile: false }]];

const AUDIT = () => {
  const out = []; const vw = window.innerWidth;
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const path = (el) => { const p = []; while (el && el.nodeType === 1 && p.length < 4) { p.unshift(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(/\s+/).filter((c) => !c.includes(':') && !c.includes('[')).slice(0, 2).join('.') : '')); el = el.parentElement; } return p.join(' > '); };
  const isCard = (el) => { const s = getComputedStyle(el); const br = parseFloat(s.borderTopLeftRadius) || 0; const bg = s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent'; return br >= 10 && (bg || s.boxShadow !== 'none'); };
  const clipped = (el) => { for (let a = el.parentElement; a; a = a.parentElement) { const s = getComputedStyle(a); if (/(hidden|clip|auto|scroll)/.test(s.overflowX)) return a; } return null; };
  if (document.scrollingElement.scrollWidth > vw + 1) out.push({ kind: 'PAGE-SCROLLS-SIDEWAYS', detail: `scrollWidth ${document.scrollingElement.scrollWidth} > ${vw}` });
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue; const el = n.parentElement; if (!el || seen.has(el) || !vis(el)) continue; seen.add(el);
    const range = document.createRange(); range.selectNodeContents(n); const tr = range.getBoundingClientRect(); if (!tr.width) continue;
    const cl = clipped(el); const card = (() => { for (let a = el; a; a = a.parentElement) if (isCard(a)) return a; return null; })();
    const s = getComputedStyle(el);
    // 1. text rendered outside its card (spill / overlap)
    const clampedOnPurpose = s.textOverflow === 'ellipsis' || /-webkit-box/.test(s.display) || (cl && cl.scrollWidth > cl.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(cl).overflowX));
    if (card && !clampedOnPurpose) { const cr = card.getBoundingClientRect(); const clipR = cl ? cl.getBoundingClientRect() : null;
      const visibleLeft = Math.max(cr.left, clipR ? clipR.left : -1e9), visibleRight = Math.min(cr.right, clipR ? clipR.right : 1e9);
      if (!(cl && card.contains(cl) === false) && (tr.right > cr.right + 1 || tr.left < cr.left - 1) && !(cl && clipR && tr.right <= clipR.right + 1 && tr.left >= clipR.left - 1 && cl !== document.body)) out.push({ kind: 'SPILLS-OUT-OF-CARD', text: n.textContent.trim().slice(0, 50), detail: `text ${Math.round(tr.left)}-${Math.round(tr.right)} card ${Math.round(cr.left)}-${Math.round(cr.right)}`, at: path(el) }); }
    // 2. text beyond the viewport
    if (tr.right > vw + 1 && !cl) out.push({ kind: 'BEYOND-VIEWPORT', text: n.textContent.trim().slice(0, 50), detail: `right ${Math.round(tr.right)} > ${vw}`, at: path(el) });
    // 3. ellipsis-truncated names/amounts (information is hidden)
    if (s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push({ kind: 'TRUNCATED', text: n.textContent.trim().slice(0, 60), detail: `${el.scrollWidth}>${el.clientWidth}`, at: path(el) });
  }
  // 4. sibling text overlapping horizontally on the same line inside one flex row
  for (const row of document.querySelectorAll('li, [role=button], a, label, div')) {
    if (!vis(row) || getComputedStyle(row).display !== 'flex') continue;
    const kids = [...row.children].filter(vis).map((k) => k.getBoundingClientRect()).filter((r) => r.height > 0);
    for (let i = 0; i < kids.length - 1; i++) { const a = kids[i], b = kids[i + 1]; if (Math.abs(a.top - b.top) < a.height * 0.6 && a.right > b.left + 2 && a.left < b.left) out.push({ kind: 'OVERLAP', detail: `${Math.round(a.right)} > ${Math.round(b.left)}`, at: path(row) }); }
  }
  const uniq = new Map(); for (const o of out) uniq.set(o.kind + o.text + o.at, o); return [...uniq.values()];
};

const b = await chromium.launch({ channel: 'chrome', headless: true });
const all = [];
for (const [vn, vp] of VIEWPORTS) {
  const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1.5, isMobile: vp.mobile, hasTouch: vp.mobile, permissions: ['notifications'] });
  const page = await ctx.newPage(); const tap = (l) => (vp.mobile ? l.tap() : l.click());
  const audit = async (name) => { await page.waitForTimeout(900); const found = await page.evaluate(AUDIT); await page.screenshot({ path: `${OUT}/${vn}-${name}.png`, fullPage: false }); for (const f of found) all.push({ vp: vn, screen: name, ...f }); console.log(`${vn} ${name}: ${found.length} issue(s)`); };
  const step = async (name, fn) => { try { await fn(); await audit(name); } catch (e) { console.log(`${vn} ${name}: SKIPPED (${String(e.message).split('\n')[0].slice(0, 80)})`); } finally { await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(300); } };
  await page.goto(BASE + '/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter'); await page.waitForURL('**/dashboard'); await page.waitForTimeout(3500);
  await audit('home');
  const fund = async () => { await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(2200); };
  await fund(); await audit('fund-transactions');
  await step('fund-tx-expanded', async () => { await tap(page.locator('[role=button][aria-expanded]').first()); });
  for (const [n, re] of [['fund-balances', /Số dư/], ['fund-stats', /Thống kê/], ['fund-notes', /Ghi chú/]]) await step(n, async () => { await fund(); await tap(page.getByRole('tab', { name: re }).first()); });
  for (const [n, re] of [['sheet-members', /thành viên/], ['sheet-return', /Trả tiền/], ['sheet-bank', /STK của tôi/], ['sheet-ai', /Trợ lý AI/], ['sheet-add-tx', /Thêm giao dịch/]]) await step(n, async () => { await fund(); await tap(page.getByRole('button', { name: re }).first()); });
  await step('sheet-add-tx-split', async () => { await fund(); await tap(page.getByRole('button', { name: /Thêm giao dịch/ }).first()); await page.waitForTimeout(800); const pick = page.getByRole('button', { name: /Chọn|người|Tất cả|Chia/ }).first(); await tap(pick); });
  await step('sheet-edit-fund', async () => { await fund(); await tap(page.locator('button[aria-haspopup=menu]').first()); await tap(page.getByRole('menuitem', { name: /Chỉnh sửa|Sửa/ }).first()); });
  await step('create-fund', async () => { await page.goto(BASE + '/funds/new'); });
  await step('sheet-profile', async () => { await page.goto(BASE + '/dashboard'); await page.waitForTimeout(1200); await tap(page.getByRole('button', { name: 'Tài khoản' }).first()); });
  await ctx.close();
}
await b.close();
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(all, null, 1));
const by = {}; for (const a of all) (by[a.kind] ||= []).push(a);
console.log('\nSUMMARY', Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length])));
for (const a of all.filter((x) => x.kind !== 'TRUNCATED' && x.kind !== 'OVERLAP').slice(0, 60)) console.log(`${a.vp} ${a.screen} ${a.kind} "${a.text || ''}" ${a.detail || ''} @ ${a.at || ''}`);
