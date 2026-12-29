// Captures the README screenshots (mobile, 2x) into <outDir>. Usage: node readmeshots.mjs <baseUrl> <outDir>
import { chromium } from 'playwright-core';
import fs from 'fs';
const [BASE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, permissions: ['notifications'] });
// the live rate service is stubbed so the shots show a stable foreign-currency example
await ctx.route('**/hexarate.paikama.co/**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { mid: 25000, rate: 25000, value: 25000 }, rate: 25000, mid: 25000 }) }));
const page = await ctx.newPage();
const shot = async (n) => { await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}/${n}.png` }); console.log('saved', n); };
await page.goto(BASE + '/login'); await page.waitForTimeout(1200); await shot('01-login');
await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter');
await page.waitForURL('**/dashboard', { timeout: 30000 }); await page.waitForTimeout(2500); await shot('02-home');
await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(3000); await shot('03-fund');
for (const [n, t] of [['04-balances', /Số dư|Khoản nợ/], ['05-stats', /Thống kê|Tổng quan/]]) {
  const el = page.getByRole('tab', { name: t }).first(); if (await el.count()) { await el.tap(); await shot(n); }
}
await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(2500);
const form = page.locator('.transaction-form-content');
await page.getByRole('button', { name: /Thêm giao dịch/ }).first().tap(); await page.waitForTimeout(800);
await shot('06-add-even');
await page.getByRole('radio', { name: 'Tùy chỉnh' }).tap(); await page.waitForTimeout(600);
const inputs = form.locator('input[inputmode=decimal]');
await inputs.nth(0).fill('150000'); await inputs.nth(1).fill('50000'); await page.waitForTimeout(500);
await shot('07-add-custom');
await form.getByText('Kết quả').first().scrollIntoViewIfNeeded(); await shot('08-add-custom-result');
await page.keyboard.press('Escape'); await page.waitForTimeout(500);
await page.getByRole('button', { name: /Trả tiền/ }).first().tap(); await shot('09-return-money');
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await page.goto(BASE + '/dashboard'); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'Tài khoản' }).first().tap(); await shot('10-profile');
await b.close();
