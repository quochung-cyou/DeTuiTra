import admin from 'firebase-admin';
import { chromium } from 'playwright-core';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
admin.initializeApp({ projectId: 'jadeg-money' }); const db = admin.firestore();
const base = (await db.collection('funds').doc('fund-1').get()).data();
const id = 'fund-stress';
const members = base.members;
await db.collection('funds').doc(id).set({ ...base, name: 'Học ngành A.I vì đam mê và quỹ đi chơi rất dài tên để thử tràn chữ', description: 'Mô tả cũng rất dài '.repeat(6), members });
const me = members[0];
const mk = (n, amount, paidBy, desc, cat) => ({ fundId: id, description: desc, amount, paidBy, category: cat, createdAt: Date.now() - n * 864e5, date: Date.now() - n * 864e5, splits: [{ userId: paidBy, amount: amount * (members.length - 1) / members.length }, ...members.filter((m) => m !== paidBy).map((m) => ({ userId: m, amount: -amount / members.length }))] });
const w = db.batch();
[[0, 987654321000, me, 'Mua căn hộ chung cư cao cấp quận 1 thanh toán đợt cuối cùng', 'home'], [3, 350758430, members[1], 'Học ngành A.I vì đam mê', 'other'], [9, 1250000, members[2], 'Ăn trưa', 'food']].forEach((a, i) => w.set(db.collection('transactions').doc(`stress-${i}`), mk(...a)));
await w.commit();
const b = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const [name, vp] of [['m', { width: 360, height: 800 }], ['d', { width: 1280, height: 800 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: vp.width < 600, hasTouch: vp.width < 600 });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:5199/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter');
    await page.waitForURL('**/dashboard'); await page.waitForTimeout(3500);
    await page.screenshot({ path: `shots/stress-${name}-home.png`, fullPage: true });
    await page.goto(`http://127.0.0.1:5199/funds/${id}`); await page.waitForTimeout(3000);
    await page.getByRole('tab', { name: /Thống kê/ }).click(); await page.waitForTimeout(1200);
    await page.screenshot({ path: `shots/stress-${name}-stats.png`, fullPage: true });
    await ctx.close();
  }
} finally {
  await b.close();
  const d = db.batch(); [0, 1, 2].forEach((i) => d.delete(db.collection('transactions').doc(`stress-${i}`))); d.delete(db.collection('funds').doc(id)); await d.commit();
  console.log('stress data removed');
}
