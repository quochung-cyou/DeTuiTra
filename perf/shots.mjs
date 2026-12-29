// Screenshots of the main screens. Usage: node shots.mjs <baseUrl> <outDir> [mobile|desktop|both]
import { chromium } from 'playwright-core';
import fs from 'fs';
const [BASE, OUT, MODE = 'both'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const sizes = { mobile: { width: 390, height: 844, mobile: true }, desktop: { width: 1280, height: 800, mobile: false } };
for (const [name, s] of Object.entries(sizes)) {
  if (MODE !== 'both' && MODE !== name) continue;
  const ctx = await b.newContext({ viewport: { width: s.width, height: s.height }, isMobile: s.mobile, hasTouch: s.mobile, deviceScaleFactor: 2, permissions: ['notifications'] });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const shot = async (n) => { await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}/${name}-${n}.png` }); };
  const tap = (loc) => (s.mobile ? loc.tap() : loc.click());
  await page.goto(BASE + '/login'); await page.waitForTimeout(1200); await shot('1-login');
  await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter');
  await page.waitForURL('**/dashboard', { timeout: 20000 }); await page.waitForTimeout(2500); await shot('2-home');
  await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(3000); await shot('3-fund');
  for (const [i, t] of [['4-tab-tx', /Giao dịch/], ['5-tab-balance', /Số dư|Khoản nợ/], ['6-tab-stats', /Thống kê|Tổng quan/], ['7-tab-notes', /Ghi chú/]]) {
    const el = page.getByRole('tab', { name: t }).first(); if (await el.count()) { await tap(el); await shot(i); }
  }
  // --- sheets (on the fund page) ---
  await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(2500);
  const open = async (name, loc) => { await tap(loc); await shot(name); await page.keyboard.press('Escape'); await page.waitForTimeout(400); };
  await open('8-members', page.getByRole('button', { name: /thành viên/ }).first());
  await open('9-add-tx', page.getByRole('button', { name: /Thêm giao dịch/ }).first());
  await open('10-return', page.getByRole('button', { name: /Trả tiền/ }).first());
  await open('11-bank', page.getByRole('button', { name: /STK của tôi/ }).first());
  await open('12-ai', page.getByRole('button', { name: /Trợ lý AI/ }).first());
  await page.goto(BASE + '/funds/new'); await shot('13-new-fund');
  await page.goto(BASE + '/dashboard'); await page.waitForTimeout(1500);
  await open('14-profile', page.getByRole('button', { name: 'Tài khoản' }).first());
  if (errs.length) console.log(name, 'PAGE ERRORS:', errs.join(' | '));
  await ctx.close();
}
await b.close();
