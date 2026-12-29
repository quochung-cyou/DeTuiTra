import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));
page.on('console', (m) => { if (['error','warning'].includes(m.type())) console.log('[console.'+m.type()+']', m.text().slice(0, 250)); });
await page.goto(process.argv[2] + '/login'); await page.waitForTimeout(3000);
console.log('inputs:', await page.locator('input').count(), 'body:', (await page.evaluate(() => document.body.innerText)).slice(0, 120).replace(/\n/g,' | '));
await b.close();
