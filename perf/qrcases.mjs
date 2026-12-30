// Every "pay / show QR" case, with and without bank accounts, against the emulator.
// Usage: node perf/qrcases.mjs http://127.0.0.1:5199 [outDir]   (emulator seeded + dev server running)
import { chromium } from 'playwright-core';
import admin from 'firebase-admin';
import fs from 'node:fs';

process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
admin.initializeApp({ projectId: 'jadeg-money' });
const db = admin.firestore();
const BASE = process.argv[2]; const OUT = process.argv[3] || 'shots/qrcases'; fs.mkdirSync(OUT, { recursive: true });
const results = []; const check = (n, ok, x = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '  (' + x + ')' : ''}`); };
const BANK = { accountNumber: '0123456789', bankCode: 'VCB', bankName: 'Vietcombank', accountName: 'BENCH USER' };
const setBank = (uid, on) => db.doc(`users/${uid}`).update({ bankAccount: on ? BANK : admin.firestore.FieldValue.delete() });
const txCount = async () => (await db.collection('transactions').where('fundId', '==', 'fund-1').get()).size;

const b = await chromium.launch({ channel: 'chrome', headless: true });
const open = async (email, tag) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, permissions: ['notifications'] });
  await ctx.route('**/img.vietqr.io/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#111"/></svg>' }));
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(BASE + '/login'); await page.fill('input[type=email]', email); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter');
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 });
  await page.goto(BASE + '/funds/fund-1'); await page.getByText('Cách thanh toán gọn nhất').waitFor({ timeout: 30000 }); await page.waitForTimeout(1500);
  return { page, ctx, errors, shot: (n) => page.screenshot({ path: `${OUT}/${tag}-${n}.png` }) };
};
const dialogText = (p) => p.locator('[role=dialog]').last().innerText();

// ---------- A. I (Lan) owe Bench, Bench HAS a bank account
await setBank('bench-user', true);
let L = await open('user2@test.dev', 'A-lan');
const before = await txCount();
check('A: "Trả tiền cho …" and "Xem QR" are both offered', (await L.page.getByRole('button', { name: /^Trả tiền cho / }).count()) > 0 && (await L.page.getByRole('button', { name: 'Xem QR' }).count()) > 0);
check('A: no "chưa thêm số tài khoản" hint', (await L.page.getByText(/chưa thêm số tài khoản/).count()) === 0);
await L.page.getByRole('button', { name: 'Xem QR' }).first().tap(); await L.page.waitForTimeout(900); await L.shot('qr');
let t = await dialogText(L.page);
check('A: QR sheet shows pay title, account number, amount and note', /Chuyển cho/.test(t) && /0123456789/.test(t) && /đ/.test(t) && /Nội dung/.test(t), t.replace(/\n/g, ' ').slice(0, 120));
check('A: QR image fixed square, nothing overflows', await L.page.evaluate(() => { const i = document.querySelector('[role=dialog] img[alt="Mã QR chuyển tiền"]'); const r = i.getBoundingClientRect(); return Math.abs(r.width - r.height) < 2 && r.width <= 262 && ![...document.querySelectorAll('[role=dialog] *')].some((e) => e.getBoundingClientRect().right > innerWidth + 1); }));
await L.page.keyboard.press('Escape'); await L.page.waitForTimeout(500);
await L.page.getByRole('button', { name: /^Trả tiền cho / }).first().tap(); await L.page.waitForTimeout(1200); await L.shot('pay');
t = await dialogText(L.page);
const amt = async (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog] input')].map((i) => i.value).find((v) => /^\d{4,}$/.test(v)) || '');
check('A: pay sheet opens with Bench User chosen and the whole debt filled in', /Bench User/.test(t) && (await amt(L.page)) === '656417', `amount=${await amt(L.page)}`);
check('A: opening the sheet did NOT record anything', (await txCount()) === before);
check('A: summary offers the QR button', (await L.page.getByRole('button', { name: /Xem mã QR chuyển tiền/ }).count()) > 0);
await L.page.getByRole('button', { name: /Xem mã QR chuyển tiền/ }).tap(); await L.page.waitForTimeout(800);
check('A: QR opens from inside the pay sheet', /0123456789/.test(await dialogText(L.page)));
await L.page.keyboard.press('Escape'); await L.page.waitForTimeout(500);
check('A: closing the QR keeps the pay sheet open', (await L.page.getByRole('button', { name: 'Hủy' }).count()) > 0);
await L.page.getByRole('button', { name: 'Hủy' }).tap(); await L.page.waitForTimeout(500);
check('A: cancel records nothing', (await txCount()) === before);
// really pay
await L.page.getByRole('button', { name: /^Trả tiền cho / }).first().tap(); await L.page.waitForTimeout(1000);
await L.page.getByRole('button', { name: 'Trả tiền', exact: true }).last().tap(); await L.page.waitForTimeout(2500);
const after = await txCount();
const paid = (await db.collection('transactions').where('fundId', '==', 'fund-1').orderBy('createdAt', 'desc').limit(1).get()).docs[0]?.data();
check('A: confirming records exactly one balanced 2-line payment', after === before + 1 && paid?.splits?.length === 2 && paid.splits.reduce((s, x) => s + x.amount, 0) === 0, `${before}->${after} ${JSON.stringify(paid?.splits?.map((x) => x.amount))}`);
await L.ctx.close();

// ---------- B. I (Minh) owe Bench, Bench has NO bank account
await setBank('bench-user', false);
const M = await open('user3@test.dev', 'B-minh');
const b4 = await txCount();
check('B: "Trả tiền cho …" is still offered', (await M.page.getByRole('button', { name: /^Trả tiền cho / }).count()) > 0);
check('B: no "Xem QR" button', (await M.page.getByRole('button', { name: 'Xem QR' }).count()) === 0);
check('B: row explains there is no account yet', (await M.page.getByText(/chưa thêm số tài khoản nên chưa có QR/).count()) > 0); await M.shot('row');
await M.page.getByRole('button', { name: /^Trả tiền cho / }).first().tap(); await M.page.waitForTimeout(1200); await M.shot('pay');
t = await dialogText(M.page);
check('B: pay sheet opens (not paid), amount filled, note about no QR', /chưa thêm số tài khoản/.test(t) && /Sẽ ghi lại/.test(t) && (await txCount()) === b4, t.replace(/\n/g, ' ').slice(0, 110));
await M.page.locator('[role=dialog] .overflow-y-auto').first().evaluate((e) => e.scrollTo(0, 1e5)); await M.page.waitForTimeout(400); await M.shot('pay-bottom');
check('B: amount is filled with the whole debt', (await amt(M.page)) === '542583');
check('B: no QR button in the sheet', (await M.page.getByRole('button', { name: /Xem mã QR chuyển tiền/ }).count()) === 0);
check('B: sheet fits the screen', await M.page.evaluate(() => ![...document.querySelectorAll('[role=dialog] *')].some((e) => e.getBoundingClientRect().right > innerWidth + 1)));
await M.page.getByRole('button', { name: 'Hủy' }).tap(); await M.page.waitForTimeout(400);
check('B: cancel records nothing', (await txCount()) === b4);
await M.ctx.close();

// ---------- C. Bench is owed and has NO bank: shortcut to add one, then QR của tôi appears
const O = await open('bench@test.dev', 'C-bench');
check('C: owed row offers "Thêm STK để nhận tiền"', (await O.page.getByRole('button', { name: /Thêm STK để nhận tiền/ }).count()) > 0);
check('C: no "QR của tôi" yet', (await O.page.getByRole('button', { name: /QR của tôi/ }).count()) === 0);
await O.page.getByRole('button', { name: /Thêm STK để nhận tiền/ }).first().tap(); await O.page.waitForTimeout(1500); await O.shot('add-bank');
check('C: opens the bank account sheet', (await O.page.getByText('Tài khoản nhận tiền').count()) > 0);
await O.page.locator('#bank').click(); await O.page.waitForTimeout(800);
await O.page.getByRole('option', { name: /Vietcombank|VCB/ }).first().click().catch(async () => { await O.page.getByRole('option').first().click(); });
await O.page.fill('#accountNumber', '99887766'); await O.page.waitForTimeout(300);
await O.page.getByRole('button', { name: /Lưu thay đổi/ }).tap(); await O.page.waitForTimeout(2000);
const saved = (await db.doc('users/bench-user').get()).data().bankAccount;
check('C: saving stores the bank account', saved?.accountNumber === '99887766', JSON.stringify(saved));
await O.page.reload(); await O.page.getByText('Cách thanh toán gọn nhất').waitFor({ timeout: 30000 }); await O.page.waitForTimeout(1500);
check('C: after saving, the row shows "QR của tôi" instead', (await O.page.getByRole('button', { name: /QR của tôi/ }).count()) > 0 && (await O.page.getByRole('button', { name: /Thêm STK để nhận tiền/ }).count()) === 0);
await O.page.getByRole('button', { name: /QR của tôi/ }).first().tap(); await O.page.waitForTimeout(900); await O.shot('my-qr');
t = await dialogText(O.page);
check('D: my QR sheet: title, my account, no "open bank app" button', /QR nhận tiền của tôi/.test(t) && /99887766/.test(t) && !/Mở .* để chuyển/.test(t), t.replace(/\n/g, ' ').slice(0, 100));
await O.ctx.close();

// ---------- E. QR image service down: sheet explains and the account rows still work
await setBank('bench-user', true);
const E = await open('user1@test.dev', 'E-hung');
await E.ctx.route('**/img.vietqr.io/**', (r) => r.abort());
await E.page.getByRole('button', { name: 'Xem QR' }).first().tap(); await E.page.waitForTimeout(1500); await E.shot('qr-down');
t = await dialogText(E.page);
check('E: QR service down: clear message and account number still shown', /Không tải được QR/.test(t) && /0123456789/.test(t));
await E.ctx.close();

check('no uncaught page errors', [L, M, O, E].every((x) => x.errors.length === 0), JSON.stringify([L, M, O, E].flatMap((x) => x.errors)));
await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
