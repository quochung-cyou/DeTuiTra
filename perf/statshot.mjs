import { chromium } from 'playwright-core';
const [BASE, OUT, W = '390'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: +W, height: 844 }, deviceScaleFactor: 2, isMobile: +W < 600, hasTouch: +W < 600 });
const page = await ctx.newPage();
await page.goto(BASE + '/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter');
await page.waitForURL('**/dashboard'); await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(2500);
await page.getByRole('tab', { name: /Thống kê/ }).click(); await page.waitForTimeout(1200);
await page.screenshot({ path: OUT, fullPage: true }); await b.close();
