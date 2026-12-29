import { chromium } from 'playwright-core';
const [BASE, OUT, W, H, PATH = '/dashboard', TAB = ''] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2, isMobile: +H < 500, hasTouch: +H < 500 });
const page = await ctx.newPage();
await page.goto(BASE + '/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter');
await page.waitForURL('**/dashboard'); if (PATH !== '/dashboard') { await page.goto(BASE + PATH); }
await page.waitForTimeout(3000);
if (TAB) { await page.getByRole('tab', { name: new RegExp(TAB) }).click(); await page.waitForTimeout(1200); }
await page.screenshot({ path: OUT, fullPage: !!process.env.FULL }); await b.close();
