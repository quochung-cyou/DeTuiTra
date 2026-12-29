// Functional regression checks against a running build + seeded emulator. Prints PASS/FAIL per behaviour.
// Usage: node verify.mjs <baseUrl>
import { chromium } from 'playwright-core';
import admin from 'firebase-admin';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
admin.initializeApp({ projectId: 'jadeg-money' }); const db = admin.firestore();
const BASE = process.argv[2]; const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`); };
const b = await chromium.launch({ channel: 'chrome', headless: true });
const mk = async (email) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['notifications'] });
  await ctx.route((u) => !['127.0.0.1', 'localhost'].includes(u.hostname), (r) => r.abort());
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(BASE + '/login'); await page.fill('input[type=email]', email); await page.fill('input[type=password]', 'benchpass123'); await page.tap('button[type=submit]');
  await page.waitForFunction(() => [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('Xem chi tiết')).length >= 1, null, { timeout: 20000 });
  return { ctx, page, errors };
};
const openFund = async (page, name) => {
  await page.locator('div.overflow-hidden', { hasText: name }).last().getByRole('button', { name: /Xem chi tiết/ }).tap();
  await page.waitForFunction(() => [...document.querySelectorAll('h3')].some((h) => h.textContent.includes('Số giao dịch') && /^\d+$/.test(h.parentElement.nextElementSibling?.textContent || '')), null, { timeout: 30000 });
};
const settleCount = async (page) => { await page.waitForTimeout(900); return page.evaluate(() => [...document.querySelectorAll('h3')].find((h) => h.textContent.includes('Số giao dịch')).parentElement.nextElementSibling.textContent); };
const rows = (page) => page.evaluate(() => document.querySelectorAll('.mb-3.rounded-lg.p-4').length);
const count = async (fundId) => (await db.collection('transactions').where('fundId', '==', fundId).get()).size;

// ---- login + dashboard ----
const A = await mk('bench@test.dev');
check('login works and dashboard lists all 6 funds', (await A.page.locator('button', { hasText: 'Xem chi tiết' }).count()) === 6);
await A.page.fill('input[placeholder="Tìm kiếm quỹ..."]', 'Đà Lạt');
await A.page.waitForTimeout(300);
check('dashboard search filters funds', (await A.page.locator('button', { hasText: 'Xem chi tiết' }).count()) === 1);
await A.page.fill('input[placeholder="Tìm kiếm quỹ..."]', '');

// ---- fund page + data ----
await openFund(A.page, 'Quỹ lớp (stress)');
const total = await settleCount(A.page);
check('fund page shows the right transaction count', Number(total) === await count('fund-5'), `ui=${total}`);

// ---- list: progressive rendering + search ----
await A.page.getByRole('tab', { name: 'Giao dịch' }).tap();
await A.page.waitForFunction(() => document.querySelectorAll('.mb-3.rounded-lg.p-4').length > 0);
const r0 = await rows(A.page);
check('list renders first page only (not all 500)', r0 > 0 && r0 <= 60, `rows=${r0}`);
await A.page.evaluate(() => document.querySelector('[data-radix-scroll-area-viewport]').scrollTo(0, 1e7)); await A.page.waitForTimeout(700);
await A.page.evaluate(() => document.querySelector('[data-radix-scroll-area-viewport]').scrollTo(0, 1e7)); await A.page.waitForTimeout(700);
const r1 = await rows(A.page);
check('scrolling to the end loads more rows', r1 > r0, `${r0} -> ${r1}`);
await A.page.fill('input[placeholder="Tìm giao dịch..."]', '#417');
await A.page.waitForTimeout(500);
const rs = await rows(A.page);
check('search filters the list', rs >= 1 && rs < 10, `rows=${rs}`);
await A.page.fill('input[placeholder="Tìm giao dịch..."]', '');

// ---- expand row details ----
await A.page.waitForTimeout(300);
await A.page.locator('.mb-3.rounded-lg.p-4 button', { hasText: 'Xem chi tiết' }).first().tap();
await A.page.waitForTimeout(400);
check('row expands to show split details', (await A.page.locator('text=Trả tiền').count()) > 0);

// ---- notifications: B (member) is online while A creates a transaction ----
const B = await mk('user1@test.dev');
await B.page.waitForTimeout(2500); // listeners attached
const before = await count('fund-5');
await A.page.getByRole('button', { name: /Thêm giao dịch/ }).first().tap();
await A.page.waitForSelector('[role=dialog] input'); await A.page.waitForTimeout(500);
const desc = 'VERIFY-' + Date.now() % 100000;
await A.page.fill('[role=dialog] input[placeholder="Nhập mô tả giao dịch"]', desc);
await A.page.getByRole('button', { name: '100.000', exact: true }).tap();
await A.page.getByRole('button', { name: 'Chia đều', exact: true }).tap();
await A.page.waitForTimeout(300);
await A.page.locator('[role=dialog]').getByRole('button', { name: 'Thêm giao dịch', exact: true }).tap();
await A.page.waitForFunction((d) => { const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.nodeValue.includes(d)) return true; return false; }, desc, { timeout: 20000 });
check('created transaction appears immediately in the list', true);
await A.page.waitForTimeout(2500);
const after = await count('fund-5');
check('created transaction was persisted to Firestore', after === before + 1, `${before} -> ${after}`);
const tx = (await db.collection('transactions').where('fundId', '==', 'fund-5').where('description', '==', desc).get()).docs[0]?.data();
check('persisted transaction has correct payer and zero-sum splits', !!tx && tx.paidBy === 'bench-user' && Math.abs(tx.splits.reduce((a, s) => a + s.amount, 0)) < 0.01);
// notification created + delivered to B (B's listener marks it read), not to the creator
await new Promise((r) => setTimeout(r, 2500));
const notifs = (await db.collection('fund_notifications/fund-5/notifications').get()).docs.map((d) => d.data()).filter((n) => n.data && n.data.transactionId);
const n = notifs.find((x) => (x.body || '').includes(desc));
check('notification document was created for the transaction', !!n);
check('online member received it (listener marked it read for user-1)', !!n && (n.readBy || []).includes('user-1'), `readBy=${JSON.stringify(n && n.readBy)}`);
check('creator was not notified about their own transaction', !!n && !(n.readBy || []).includes('bench-user') && !(n.recipients || []).includes('bench-user'));
check('member B sees the new transaction count live (realtime listener)', await (async () => { await openFund(B.page, 'Quỹ lớp (stress)'); const c = await settleCount(B.page); return Number(c) === after; })());

// ---- realtime: A deletes via admin -> B's UI updates without reload ----
const doc = (await db.collection('transactions').where('description', '==', desc).get()).docs[0];
await doc.ref.delete(); await B.page.waitForTimeout(2500);
const c2 = await B.page.evaluate(() => [...document.querySelectorAll('h3')].find((h) => h.textContent.includes('Số giao dịch')).parentElement.nextElementSibling.textContent);
check('realtime: server-side delete reflected in member B UI without reload', Number(c2) === before, `ui=${c2}`);

// ---- delete from UI ----
await A.page.waitForTimeout(500);
check('no uncaught page errors in either session', A.errors.length === 0 && B.errors.length === 0, [...A.errors, ...B.errors].join(' | '));
for (const c of [A, B]) { await c.page.goto('about:blank'); await new Promise((r) => setTimeout(r, 300)); await c.ctx.close(); }
await b.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
