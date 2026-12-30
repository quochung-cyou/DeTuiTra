// Functional regression checks against a running build + seeded emulator. Prints PASS/FAIL per behaviour.
// Usage: node verify.mjs <baseUrl>
import { chromium } from 'playwright-core';
import admin from 'firebase-admin';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + (process.env.EMU_FS_PORT || 8080);
admin.initializeApp({ projectId: 'jadeg-money' }); const db = admin.firestore();
const BASE = process.argv[2]; const results = [];
const NO_STATS = process.env.NO_STATS === '1';
const STAT_CHECK = /fundStats|stats doc|legacy funds|corrupted count/;
const check = (name, ok, extra = '') => {
  if (NO_STATS && STAT_CHECK.test(name)) { console.log(`SKIP  ${name}  (NO_STATS: aggregate rule not deployed)`); return; } results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`); };
const b = await chromium.launch({ channel: 'chrome', headless: true });
const mk = async (email) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['notifications'] });
  await ctx.route((u) => !['127.0.0.1', 'localhost'].includes(u.hostname), (r) => r.abort());
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(BASE + '/login'); await page.fill('input[type=email]', email); await page.fill('input[type=password]', 'benchpass123'); await page.tap('button[type=submit]');
  await page.waitForFunction(() => document.querySelectorAll('[data-fund-card]').length >= 1, null, { timeout: 20000 });
  return { ctx, page, errors };
};
const COUNT_JS = () => { const b = [...document.querySelectorAll('b')].find((e) => /^\d+$/.test(e.textContent) && /giao dịch/.test(e.parentElement.textContent)); return b ? b.textContent : null; };
const openFund = async (page, name) => {
  await page.locator("[data-fund-card]", { hasText: name }).first().tap();
  await page.waitForFunction(() => [...document.querySelectorAll('b')].some((e) => /^\d+$/.test(e.textContent) && /giao dịch/.test(e.parentElement.textContent)), null, { timeout: 30000 });
};
const settleCount = async (page) => { await page.waitForTimeout(900); for (let i = 0; i < 40; i++) { const v = await page.evaluate(COUNT_JS); if (v) return v; await page.waitForTimeout(500); } return null; };
const rows = (page) => page.evaluate(() => document.querySelectorAll('[role=button][aria-expanded]').length);
const count = async (fundId) => (await db.collection('transactions').where('fundId', '==', fundId).get()).size;

// fundStats helpers: the aggregate doc vs a recompute straight from the transactions
const stat = async (id) => (NO_STATS ? { count: 0, spent: 0, balances: {}, lastTx: {} } : (await db.doc(`fundStats/${id}`).get()).data());
const recompute = async (id) => {
  const txs = (await db.collection('transactions').where('fundId', '==', id).get()).docs.map((d) => d.data());
  const balances = {}; let spent = 0;
  for (const t of txs) for (const sp of t.splits) { balances[sp.userId] = (balances[sp.userId] ?? 0) + sp.amount; if (sp.amount > 0) spent += sp.amount; }
  return { count: txs.length, spent, balances };
};
const statsMatch = (st, r) => !!st && st.v === 1 && st.count === r.count && Math.abs(st.spent - r.spent) < 0.5 &&
  Object.keys({ ...st.balances, ...r.balances }).every((u) => Math.abs((st.balances[u] ?? 0) - (r.balances[u] ?? 0)) < 0.5);
const waitFor = async (fn, ms = 15000) => { if (NO_STATS) return true; const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };

// ---- login + dashboard ----
const A = await mk('bench@test.dev');
check('login works and dashboard lists all 6 funds', (await A.page.locator('[data-fund-card]').count()) === 6);
await A.page.getByRole('button', { name: 'Tìm quỹ' }).tap();
await A.page.fill('input[placeholder="Tìm quỹ..."]', 'Đà Lạt');
await A.page.waitForTimeout(300);
check('dashboard search filters funds', (await A.page.locator('[data-fund-card]').count()) === 1);
await A.page.fill('input[placeholder="Tìm quỹ..."]', '');

// ---- fundStats: legacy funds (no stats doc) are rebuilt on first home load ----
const FIDS = ['fund-1', 'fund-2', 'fund-3', 'fund-4', 'fund-5', 'fund-6'];
const allOk = async () => { for (const id of FIDS) if (!statsMatch(await stat(id), await recompute(id))) return false; return true; };
check('legacy funds: first home load rebuilt every fundStats doc correctly', await waitFor(allOk), 'compared with a recompute of all 6 funds');
if (!NO_STATS) await db.doc('fundStats/fund-2').delete();
await A.page.reload(); await A.page.waitForFunction(() => document.querySelectorAll('[data-fund-card]').length >= 1, null, { timeout: 20000 });
check('deleted stats doc is rebuilt on the next home load', await waitFor(async () => statsMatch(await stat('fund-2'), await recompute('fund-2'))));
if (!NO_STATS) await db.doc('fundStats/fund-3').update({ count: 9999 }); // corrupt it: the count validation must heal it
await A.page.reload(); await A.page.waitForFunction(() => document.querySelectorAll('[data-fund-card]').length >= 1, null, { timeout: 20000 });
check('corrupted count is detected (getCountFromServer) and healed', await waitFor(async () => statsMatch(await stat('fund-3'), await recompute('fund-3'))));

// ---- fund page + data ----
await openFund(A.page, 'Quỹ lớp (stress)');
const total = await settleCount(A.page);
check('fund page shows the right transaction count', Number(total) === await count('fund-5'), `ui=${total}`);

// ---- list: progressive rendering + search ----
await A.page.getByRole('tab', { name: 'Giao dịch' }).tap();
await A.page.waitForFunction(() => document.querySelectorAll('[role=button][aria-expanded]').length > 0);
const r0 = await rows(A.page);
check('list renders first page only (not all 500)', r0 > 0 && r0 <= 60, `rows=${r0}`);
await A.page.evaluate(() => window.scrollTo(0, 1e7)); await A.page.waitForTimeout(700);
await A.page.evaluate(() => window.scrollTo(0, 1e7)); await A.page.waitForTimeout(700);
const r1 = await rows(A.page);
check('scrolling to the end loads more rows', r1 > r0, `${r0} -> ${r1}`);
await A.page.fill('input[placeholder="Tìm mô tả, số tiền, tên..."]', '#417');
await A.page.waitForTimeout(500);
const rs = await rows(A.page);
check('search filters the list', rs >= 1 && rs < 10, `rows=${rs}`);
await A.page.fill('input[placeholder="Tìm mô tả, số tiền, tên..."]', '');

// ---- expand row details ----
await A.page.waitForTimeout(300);
await A.page.locator('[role=button][aria-expanded]').first().tap();
await A.page.waitForTimeout(400);
check('row expands to show split details', (await A.page.locator('text=Người trả').count()) > 0);

// ---- notifications: B (member) is online while A creates a transaction ----
const B = await mk('user1@test.dev');
await B.page.waitForTimeout(2500); // listeners attached
const before = await count('fund-5');
const st0 = await stat('fund-5');
await A.page.getByRole('button', { name: /Thêm giao dịch/ }).first().tap();
await A.page.waitForSelector('[role=dialog] input'); await A.page.waitForTimeout(500);
const desc = 'VERIFY-' + Date.now() % 100000;
await A.page.fill('[role=dialog] [data-field=description] input', desc);
await A.page.getByRole('button', { name: '100.000', exact: true }).tap();
// even mode is the default and splits live as soon as the total is set (no button to press)
await A.page.waitForTimeout(300);
await A.page.locator('[role=dialog]').getByRole('button', { name: 'Thêm giao dịch', exact: true }).tap();
await A.page.waitForFunction((d) => { const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.nodeValue.includes(d)) return true; return false; }, desc, { timeout: 20000 });
check('created transaction appears immediately in the list', true);
await A.page.waitForTimeout(2500);
const after = await count('fund-5');
check('created transaction was persisted to Firestore', after === before + 1, `${before} -> ${after}`);
const tx = (await db.collection('transactions').where('fundId', '==', 'fund-5').where('description', '==', desc).get()).docs[0]?.data();
check('persisted transaction has correct payer and zero-sum splits', !!tx && tx.paidBy === 'bench-user' && Math.abs(tx.splits.reduce((a, s) => a + s.amount, 0)) < 0.01);
const st1 = await stat('fund-5');
const txSpent = tx.splits.reduce((a, x) => a + Math.max(0, x.amount), 0);
check('create: fundStats count +1 and spent += positive splits (same batch)', st1.count === st0.count + 1 && Math.abs(st1.spent - st0.spent - txSpent) < 0.5, `count ${st0.count}->${st1.count}, spent +${Math.round(st1.spent - st0.spent)}`);
check('create: fundStats equals a recompute and lastTx is the new transaction', statsMatch(st1, await recompute('fund-5')) && st1.lastTx?.description === desc);
// notification created + delivered to B (B's listener marks it read), not to the creator
await new Promise((r) => setTimeout(r, 2500));
const notifs = (await db.collection('fund_notifications/fund-5/notifications').get()).docs.map((d) => d.data()).filter((n) => n.data && n.data.transactionId);
const n = notifs.find((x) => (x.body || '').includes(desc));
check('notification document was created for the transaction', !!n);
check('online member received it (listener marked it read for user-1)', !!n && (n.readBy || []).includes('user-1'), `readBy=${JSON.stringify(n && n.readBy)}`);
check('creator was not notified about their own transaction', !!n && !(n.readBy || []).includes('bench-user') && !(n.recipients || []).includes('bench-user'));
check('member B sees the new transaction count live (realtime listener)', await (async () => { await openFund(B.page, 'Quỹ lớp (stress)'); const c = await settleCount(B.page); return Number(c) === after; })());

// ---- realtime: A deletes from the UI -> B's UI updates without reload, and the aggregate is restored ----
await A.page.locator('[role=button][aria-expanded]', { hasText: desc }).first().tap();
await A.page.waitForTimeout(300);
await A.page.getByRole('button', { name: 'Xoá', exact: true }).first().tap();
await A.page.getByRole('alertdialog').getByRole('button', { name: 'Xoá', exact: true }).tap();
await B.page.waitForTimeout(2500);
const c2 = await B.page.evaluate(COUNT_JS);
check('realtime: delete by A reflected in member B UI without reload', Number(c2) === before, `ui=${c2}`);
const st2 = await stat('fund-5');
check('delete: fundStats restored (count, spent, balances) and lastTx moved on', st2.count === st0.count && Math.abs(st2.spent - st0.spent) < 0.5 && statsMatch(st2, await recompute('fund-5')) && st2.lastTx?.description !== desc, `count ${st1.count}->${st2.count}`);

// ---- members: invite by exact e-mail only (no directory search) ----
await A.page.goto(BASE + '/funds/fund-1'); await openFund(A.page, 'Nhà trọ').catch(() => {});
await A.page.getByRole('button', { name: /thành viên/ }).first().tap();
await A.page.waitForSelector('#invite-email');
await A.page.fill('#invite-email', 'user5');
await A.page.waitForTimeout(600);
check('typing does not search/list other users (no suggestions)', (await A.page.locator('[role=listbox], [cmdk-list]').count()) === 0 && !(await A.page.locator('text=user5@test.dev').count()));
await A.page.fill('#invite-email', 'nobody-here@nowhere.dev'); await A.page.getByRole('button', { name: 'Mời', exact: true }).tap();
await A.page.waitForSelector('text=Chưa có tài khoản', { timeout: 8000 }).then(() => check('unknown e-mail -> invite prompt, nobody added', true), () => check('unknown e-mail -> invite prompt, nobody added', false));
const inv = await db.collection('invites').doc('nobody-here@nowhere.dev').get();
check('unknown e-mail leaves a pending invite for fund-1', inv.exists && inv.data().fundIds.includes('fund-1'));
{ // the invitee registers later -> auto-joins (real firestore.rules in the emulator)
  const r = await fetch(`http://127.0.0.1:${process.env.EMU_AUTH_PORT || 9099}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'nobody-here@nowhere.dev', password: 'benchpass123', returnSecureToken: true }) });
  const { localId, idToken } = await r.json();
  const C = await mk('nobody-here@nowhere.dev').catch(() => null);
  await new Promise((r2) => setTimeout(r2, 1500));
  const members = (await db.collection('funds').doc('fund-1').get()).data().members;
  check('invited e-mail joins the fund on first sign-in', !!localId && members.includes(localId));
  check('the pending invite is cleared after joining', !(await db.collection('invites').doc('nobody-here@nowhere.dev').get()).exists);
  await db.collection('funds').doc('fund-1').update({ members: admin.firestore.FieldValue.arrayRemove(localId) });
  if (C) { await C.page.goto('about:blank'); await C.ctx.close(); }
  // leave no trace so the suite can be re-run against the same emulator
  await db.collection('users').doc(localId).delete().catch(() => {});
  await fetch(`http://127.0.0.1:${process.env.EMU_AUTH_PORT || 9099}/identitytoolkit.googleapis.com/v1/accounts:delete?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }) });
}
const m0 = (await db.collection('funds').doc('fund-1').get()).data().members.length;
await A.page.fill('#invite-email', 'user5@test.dev'); await A.page.getByRole('button', { name: 'Mời', exact: true }).tap();
await A.page.waitForTimeout(2500);
const m1 = (await db.collection('funds').doc('fund-1').get()).data().members;
check('known e-mail is added to the fund', m1.length === m0 + 1, `${m0} -> ${m1.length}`);
await db.collection('funds').doc('fund-1').update({ members: admin.firestore.FieldValue.arrayRemove(m1[m1.length - 1]) }); // restore seed state

// ---- delete from UI ----
await A.page.waitForTimeout(500);
check('no uncaught page errors in either session', A.errors.length === 0 && B.errors.length === 0, [...A.errors, ...B.errors].join(' | '));
for (const c of [A, B]) { await c.page.goto('about:blank'); await new Promise((r) => setTimeout(r, 300)); await c.ctx.close(); }
await b.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
