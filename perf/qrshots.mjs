// Screens that show bank QR / pay flows, for layout review. Usage: node perf/qrshots.mjs <baseUrl> [outDir] [width] [height]
import { chromium } from 'playwright-core';
import fs from 'fs';
import admin from 'firebase-admin';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
admin.initializeApp({ projectId: 'jadeg-money' });
// give two members a bank account so both directions (pay them / show mine) exist
const bank = (n) => ({ bankAccount: { accountNumber: '9704' + n + '123456789', bankCode: 'VCB', bankName: 'Vietcombank (Ngân hàng TMCP Ngoại Thương Việt Nam)', accountName: 'NGUYEN VAN HUNG LONG DAI' } });
await admin.firestore().doc('users/user-1').update(bank('1'));
await admin.firestore().doc('users/user-2').update(bank('2'));
const [BASE, OUT = 'shots/qr', W = '390', H = '844'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: +W, height: +H }, isMobile: +W < 600, hasTouch: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR:', String(e).slice(0, 300)));
// QR image comes from a web service; serve a stand-in square so the layout check does not depend on the network
await ctx.route('**/img.vietqr.io/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640"><rect width="480" height="640" fill="#fff"/><rect x="40" y="100" width="400" height="400" fill="#111"/></svg>` }));
const shot = async (n) => { await page.waitForTimeout(800); await page.screenshot({ path: `${OUT}/${n}.png` }); console.log('saved', n); };
const overflow = async (n) => console.log(n, 'horizontal overflow:', await page.evaluate(() => [...document.querySelectorAll('[role=dialog] *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length));

await page.goto(BASE + '/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter');
await page.waitForURL('**/dashboard', { timeout: 30000 }); await page.waitForTimeout(1500);
await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(3000);
await shot('1-balances');
const qrBtn = page.getByRole('button', { name: /QR của tôi|Xem QR/ }).first();
if (await qrBtn.count()) { await qrBtn.tap(); await shot('2-qr-sheet'); await overflow('qr'); await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
await page.getByRole('button', { name: /^Trả tiền/ }).first().tap(); await page.waitForTimeout(700);
await page.getByRole('button', { name: /Hùng\s+(Đang nợ|Được nhận)/ }).first().tap().catch(() => {});
await shot('3-return');
await overflow('return');
await page.keyboard.press('Escape'); await page.waitForTimeout(500);
await page.getByRole('button', { name: /STK của tôi/ }).first().tap(); await page.waitForTimeout(1500); await shot('4-my-bank'); await page.locator('[role=dialog] .overflow-y-auto').first().evaluate((e) => e.scrollTo(0, 1e5)); await shot('5-my-bank-qr'); await overflow('bank');
await b.close();
