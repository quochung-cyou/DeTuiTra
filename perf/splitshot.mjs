// Drives the add-transaction sheet through both split modes and asserts the numbers. Usage: node splitshot.mjs <base> <outDir> [w] [h]
import { chromium } from 'playwright-core'; import fs from 'fs';
const [BASE = 'http://127.0.0.1:5199', OUT = 'shots/split', W = '390', H = '844'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2, isMobile: +W < 700, hasTouch: +W < 700 });
const page = await ctx.newPage(); let bad = 0;
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '  (' + x + ')' : ''}`); if (!ok) bad++; };
await page.goto(BASE + '/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter'); await page.waitForURL('**/dashboard');
await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(2500);
await page.getByRole('button', { name: /Thêm giao dịch/ }).first().click(); await page.waitForTimeout(900);
const scrollTo = async (txt) => { await page.evaluate((t) => [...document.querySelectorAll('div')].find((d) => d.textContent?.trim() === t)?.scrollIntoView({ block: 'start' }), txt); await page.waitForTimeout(300); };
// ---- even mode
await page.locator('#amount').fill('200000'); await page.waitForTimeout(500);
await scrollTo('Chia cho ai?'); await page.screenshot({ path: `${OUT}/1-even.png` });
const rows = page.locator('li label'); const n = await rows.count();
const text0 = (await rows.allInnerTexts()).join('|');
check('even: everyone ticked, 200.000 / n people shown', new RegExp(`${Math.floor(200000 / n).toLocaleString('vi-VN')}`).test(text0), `n=${n}`);
await rows.nth(1).click(); await page.waitForTimeout(500);
const text1 = (await rows.allInnerTexts()).join('|');
check('even: unticking one person re-splits live and marks them "Không tham gia"', /Không tham gia/.test(text1) && new RegExp(Math.floor(200000 / (n - 1)).toLocaleString('vi-VN')).test(text1), text1.replace(/\s+/g, ' ').slice(0, 120));
check('even: no explanation card / role legend', !(await page.getByText(/Mỗi người có một vai|chia đều cho \d+ người/).count()));
await page.screenshot({ path: `${OUT}/2-even-untick.png` });
// ---- custom mode
await page.evaluate(() => document.querySelector('.transaction-form-content')?.scrollTo(0, 0));
await page.getByRole('radio', { name: 'Tùy chỉnh' }).click(); await page.waitForTimeout(700);
check('custom: no total field to type', (await page.locator('#amount').count()) === 0);
const inputs = page.locator('input[id^="share-"]'); const m = await inputs.count();
check('custom: switching from even carries the current shares over (Minh 66.666 pre-filled)', /66\.666/.test(await inputs.nth(3).inputValue()));
await inputs.nth(3).fill('');
await inputs.nth(1).fill('30000'); await inputs.nth(2).fill('20000'); await inputs.nth(0).fill('10000'); await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/3-custom.png` });
const body = await page.locator('.transaction-form-content').innerText();
check('custom: total auto-sums to 60.000 ₫ (30k + 20k + my 10k)', /Tổng hóa đơn \(tự cộng\)\s*60\.000/.test(body.replace(/\n+/g, ' ')), `inputs=${m}`);
await page.getByRole('radio', { name: 'Chia đều' }).click(); await page.waitForTimeout(500);
check('switching back to even keeps the total (60000) and re-splits', (await page.locator('#amount').inputValue()).replace(/\D/g, '') === '60000');
await page.screenshot({ path: `${OUT}/4-back-to-even.png` });
await b.close(); console.log(bad ? `${bad} FAILED` : 'all ok'); process.exitCode = bad ? 1 : 0;
