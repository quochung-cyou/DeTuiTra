// End-to-end: owner creates an invite link in the UI, a non-member opens /join/<token> and joins.
// Usage: node perf/invitelink.mjs http://127.0.0.1:5199 [outDir]   (emulator + seed + dev server running)
import { chromium } from 'playwright-core';
import admin from 'firebase-admin';
import fs from 'node:fs';

process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
admin.initializeApp({ projectId: 'jadeg-money' });
const db = admin.firestore();
const BASE = process.argv[2]; const OUT = process.argv[3] || 'shots/invite';
fs.mkdirSync(OUT, { recursive: true });
const results = []; const check = (n, ok, x = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '  (' + x + ')' : ''}`); };

for (const d of (await db.collection('fundInvites').get()).docs) await d.ref.delete();
await db.doc('funds/fund-1').update({ members: admin.firestore.FieldValue.arrayRemove('user-8') });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const mk = async (email) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.route((u) => !['127.0.0.1', 'localhost'].includes(u.hostname), (r) => r.abort());
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(BASE + '/login'); await page.fill('input[type=email]', email); await page.fill('input[type=password]', 'benchpass123'); await page.tap('button[type=submit]');
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 }); await page.waitForTimeout(1500);
  return { page, errors };
};

const A = await mk('bench@test.dev');
await A.page.waitForSelector('[data-fund-card]', { timeout: 30000 });
await A.page.locator('[data-fund-card]', { hasText: 'Nhà trọ' }).first().tap();
await A.page.getByRole('button', { name: /thành viên/ }).first().tap();
await A.page.getByRole('button', { name: /Tạo link mời mới/ }).tap();
await A.page.waitForSelector('img[alt="Mã QR mời vào quỹ"]', { timeout: 15000 });
await A.page.waitForTimeout(400);
await A.page.screenshot({ path: `${OUT}/1-owner-link.png` });
const snap = await db.collection('fundInvites').where('fundId', '==', 'fund-1').get();
check('invite doc created with a 22-char random token', snap.size >= 1 && snap.docs.every((d) => d.id.length >= 20), `${snap.size} doc(s), id=${snap.docs[0]?.id.length} chars`);
const token = snap.docs[0].id;

const G = await mk('user8@test.dev');
await G.page.goto(`${BASE}/join/${token}`);
await G.page.getByRole('button', { name: 'Tham gia quỹ' }).waitFor({ timeout: 20000 });
await G.page.screenshot({ path: `${OUT}/2-guest-join.png` });
check('guest sees fund name before joining', (await G.page.locator('text=Nhà trọ').count()) > 0);
check('guest is not a member yet', !(await db.doc('funds/fund-1').get()).data().members.includes('user-8'));
await G.page.getByRole('button', { name: 'Tham gia quỹ' }).tap();
await G.page.waitForURL(/\/funds\/fund-1/, { timeout: 20000 });
await G.page.waitForTimeout(800);
await G.page.screenshot({ path: `${OUT}/3-guest-in.png` });
const after = (await db.doc('funds/fund-1').get()).data().members;
check('guest joined the fund via the link', after.includes('user-8'));
check('use counter is 1', (await db.doc(`fundInvites/${token}`).get()).data().uses === 1);

const G2 = await mk('user9@test.dev');
await G2.page.goto(`${BASE}/join/not-a-real-token-123456`);
await G2.page.getByText('Không dùng được link').waitFor({ timeout: 20000 });
check('unknown token shows a clear error', true);
check('no uncaught page errors', [A, G, G2].every((x) => x.errors.length === 0), JSON.stringify([A, G, G2].flatMap((x) => x.errors)));
await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
