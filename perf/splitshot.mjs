// Screenshots the add-transaction split section + its explanation popups. Usage: node splitshot.mjs <base> <outDir> [w] [h]
import { chromium } from 'playwright-core'; import fs from 'fs';
const [BASE = 'http://127.0.0.1:5199', OUT = 'shots/split', W = '390', H = '844'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2, isMobile: +W < 700, hasTouch: +W < 700 });
const page = await ctx.newPage();
await page.goto(BASE + '/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter'); await page.waitForURL('**/dashboard');
await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(2500);
await page.getByRole('button', { name: /Thêm giao dịch/ }).first().click(); await page.waitForTimeout(900);
await page.locator('input[inputmode=numeric], input[inputmode=decimal]').first().fill('200000');
await page.getByRole('button', { name: 'Chia đều', exact: true }).first().scrollIntoViewIfNeeded();
await page.getByRole('button', { name: 'Chia đều', exact: true }).first().click(); await page.waitForTimeout(700);
await page.evaluate(() => [...document.querySelectorAll('div')].find((d) => d.textContent === 'Chia tiền')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/1-split.png` });
await page.getByRole('button', { name: 'Chia cho một số người' }).click(); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/2-participants.png` });
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await page.locator('div.cursor-pointer.rounded-md', { hasText: /₫/ }).nth(1).click(); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/3-amount.png` });
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
// custom entry with the 'Mọi người nợ tôi' toggle on: first reset to zeros, then give two people a debt and read back MY amount
const cells = page.locator('div.cursor-pointer.rounded-md', { hasText: /₫/ });
const checks = [];
for (const [i, amt] of [[1, '30000'], [2, '20000']]) { await cells.nth(i).click(); await page.waitForTimeout(400); await page.getByRole('dialog').filter({ hasText: 'Số tiền của' }).locator('input').fill(amt); await page.getByRole('button', { name: 'Lưu' }).click(); await page.waitForTimeout(400); }
await page.evaluate(() => [...document.querySelectorAll('div')].find((d) => d.textContent === 'Chia tiền')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/4-custom-owes-me.png` });
const mine = await cells.nth(0).innerText(); console.log('my amount after 30k+20k debts (toggle on):', mine.replace(/\s/g, ' '));
if (!/100\.000/.test(mine)) { console.log('FAIL: expected my amount 100.000 (30k+20k+50k left from even split)'); process.exitCode = 1; }
await b.close(); console.log('ok');
