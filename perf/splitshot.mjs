// End-to-end check of the add-transaction split flows against the real app + emulator, reading saved documents back.
// Usage: node splitshot.mjs <base> <outDir> [w] [h]
// The live rate service is stubbed ONLY here (USD = 25.000 ₫) so the numbers are deterministic; the EUR call is made to fail
// on purpose to exercise the "type the rate yourself" path. The app itself always uses the live rate.
import { chromium } from 'playwright-core'; import fs from 'fs'; import admin from 'firebase-admin';
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
admin.initializeApp({ projectId: 'jadeg-money' }); const db = admin.firestore();
const [BASE = 'http://127.0.0.1:5199', OUT = 'shots/split', W = '390', H = '844'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2, isMobile: +W < 700, hasTouch: +W < 700 });
const page = await ctx.newPage(); let bad = 0; const created = [];
const check = (n, ok, x = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '  (' + x + ')' : ''}`); if (!ok) bad++; };
const rateBody = (mid) => JSON.stringify({ status_code: 200, data: { base: 'X', target: 'VND', mid, unit: 1, timestamp: 'x' } });
await page.route('**/hexarate.paikama.co/**/USD**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: rateBody(25000) }));
await page.route('**/hexarate.paikama.co/**/EUR**', (r) => r.abort());

await page.goto(BASE + '/login'); await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.keyboard.press('Enter'); await page.waitForURL('**/dashboard');
await page.evaluate(() => localStorage.removeItem('detuitra.splitMode')); // once, so "remembered" is tested at the end
const form = page.locator('.transaction-form-content');
const openSheet = async () => { await page.goto(BASE + '/funds/fund-1'); await page.waitForTimeout(2200); await page.getByRole('button', { name: /Thêm giao dịch/ }).first().click(); await page.waitForTimeout(900); };
const scrollTo = async (txt) => { await page.evaluate((t) => [...document.querySelectorAll('div')].find((d) => d.textContent?.trim() === t)?.scrollIntoView({ block: 'start' }), txt); await page.waitForTimeout(300); };
const top = () => page.evaluate(() => document.querySelector('.transaction-form-content')?.scrollTo(0, 0));
const mode = async (name) => { await top(); await page.getByRole('radio', { name }).click(); await page.waitForTimeout(600); };
const pickCurrency = async (label) => { await top(); await page.getByRole('combobox').first().click(); await page.getByRole('option', { name: label }).first().click(); await page.waitForTimeout(1200); };
const rows = () => form.locator('ul > li').filter({ has: page.locator('input[inputmode=decimal]') });
const result = async () => (await page.locator('section[aria-label="Kết quả chia"]').innerText()).replace(/\s+/g, ' ');
const save = async (desc) => { await top(); await page.fill('input[placeholder="Nhập mô tả giao dịch"]', desc); await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).last().click(); await page.waitForTimeout(3500); };
const saved = async (desc) => { const all = (await db.collection('transactions').where('fundId', '==', 'fund-1').orderBy('createdAt', 'desc').limit(6).get()).docs; const d = all.find((x) => String(x.data().description).includes(desc)); if (d) created.push(d.ref); return d?.data(); };
const sumZero = (t) => !!t && Math.abs(t.splits.reduce((a, x) => a + x.amount, 0)) < 0.5;

// ---------- 1. even mode: live split, untick, weights ("phần")
await openSheet();
await page.locator('#amount').fill('200000'); await page.waitForTimeout(500);
const evenRows = form.locator('ul > li').filter({ has: page.getByRole('checkbox') }); const n = await evenRows.count();
check('even: everyone ticked, 200.000 / n shown', new RegExp(Math.floor(200000 / n).toLocaleString('vi-VN')).test((await evenRows.allInnerTexts()).join('|')), `n=${n}`);
await evenRows.nth(1).locator('label').click(); await page.waitForTimeout(400);
check('even: unticking one person re-splits live', /Không tham gia/.test((await evenRows.allInnerTexts()).join('|')));
await page.getByRole('button', { name: 'Thêm một phần' }).nth(1).click(); await page.waitForTimeout(500); // second ticked person (Lan) = 2 phần
const evenTxt = (await form.innerText()).replace(/\s+/g, ' ');
check('even: weights, a person with 2 phần pays double (me 1, Lan 2, Minh 1 of 200.000)', /2 phần/.test(evenTxt) && /100\.000 ₫/.test(evenTxt) && /50\.000 ₫/.test(evenTxt));
check('even: no legend / explanation cards', !(await page.getByText(/Mỗi người có một vai|chia đều cho \d+ người/).count()));
await page.screenshot({ path: `${OUT}/1-even.png` });
// even mode in a foreign currency: 10 USD = 250.000 ₫ over 3 people
await page.locator('#amount').fill('10'); await pickCurrency('USD'); await page.waitForTimeout(500);
check('even USD: 10 USD at 25.000 ₫ shows ≈ 250.000 ₫ and splits it', /250\.000/.test(await form.innerText()));
await page.screenshot({ path: `${OUT}/2-even-usd.png` });

// ---------- 2. custom (VND): roles, chips, result, saved document
await openSheet(); await mode('Tùy chỉnh');
check('custom: no separate total field to type', (await page.locator('#amount').count()) === 0);
check('custom: default role is "Nợ tiền"', (await rows().first().getByRole('radio', { name: 'Nợ tiền' }).getAttribute('aria-checked')) === 'true');
await rows().nth(0).locator('input').focus();
await page.getByRole('button', { name: '+100K' }).click(); await page.getByRole('button', { name: '+50K' }).click();
check('custom: chips add up (100K + 50K = 150.000)', (await rows().nth(0).locator('input').inputValue()) === '150.000');
await rows().nth(1).getByRole('radio', { name: 'Được trả' }).click(); await rows().nth(1).locator('input').focus();
await page.getByRole('button', { name: '+50K' }).click(); await page.waitForTimeout(400);
await scrollTo('Kết quả'); await page.screenshot({ path: `${OUT}/3-custom.png` });
const r1 = await result();
check('custom: result = me +100.000, first −150.000, second +50.000', /Bạn được trả[^+]*\+100\.000/.test(r1) && /−150\.000/.test(r1) && /\+50\.000/.test(r1), r1.slice(0, 110));
const d1 = 'CUSTOM-' + (Date.now() % 100000); await save(d1); const t1 = await saved(d1);
check('custom VND saved: amount 150000, balanced, payer +100000', !!t1 && t1.amount === 150000 && sumZero(t1) && t1.splits.find((x) => x.userId === 'bench-user')?.amount === 100000, JSON.stringify(t1?.splits?.map((x) => x.amount)));

// ---------- 3. custom: known bill total, the rest is shared
await openSheet(); await mode('Tùy chỉnh');
await page.getByRole('button', { name: /Đã biết tổng hóa đơn/ }).click(); await page.waitForTimeout(300);
await page.getByLabel('Tổng hóa đơn').fill('500000');
await rows().nth(1).locator('input').focus(); await rows().nth(1).getByRole('button', { name: '+100K' }).click(); await page.waitForTimeout(500);
await scrollTo('Kết quả'); await page.screenshot({ path: `${OUT}/4-custom-known-total.png` });
const r2 = await result();
check('known total: 500k, Lan fixed 100k, the others + me share 400k (133.333 each)', (r2.match(/−133\.333/g) || []).length === 2 && /−100\.000/.test(r2), r2.slice(0, 140));
const d2 = 'KNOWN-' + (Date.now() % 100000); await save(d2); const t2 = await saved(d2);
check('known total saved: bill 500000, balanced', !!t2 && t2.amount === 500000 && sumZero(t2), JSON.stringify(t2?.splits?.map((x) => x.amount)));

// ---------- 4. custom in USD (decimals) and the manual-rate path (EUR: rate service unreachable)
await openSheet(); await mode('Tùy chỉnh'); await pickCurrency('USD');
await rows().nth(0).locator('input').focus(); await rows().nth(0).locator('input').fill('20.5'); await page.waitForTimeout(500);
await scrollTo('Kết quả'); await page.screenshot({ path: `${OUT}/5-custom-usd.png` });
const r3 = await result();
check('custom USD: 20.5 USD = 512.500 ₫, shown with the USD amount', /−512\.500 ₫/.test(r3) && /20[.,]5 USD/.test(r3), r3.slice(0, 120));
const d3 = 'USD-' + (Date.now() % 100000); await save(d3); const t3 = await saved(d3);
check('custom USD saved in VND, original amount kept', !!t3 && t3.amount === 512500 && t3.currencyCode === 'USD' && t3.originalAmount === 20.5 && sumZero(t3), t3 ? `${t3.amount} ${t3.currencyCode} ${t3.originalAmount}` : 'not found');

await openSheet(); await mode('Tùy chỉnh'); await pickCurrency('EUR');
check('rate service down: asks for the rate instead of leaving the form stuck', (await page.getByText(/Không lấy được tỷ giá/).count()) > 0);
await page.getByLabel('Tỷ giá 1 EUR sang VND').fill('27000'); await page.getByRole('button', { name: 'Dùng', exact: true }).click(); await page.waitForTimeout(400);
await rows().nth(0).locator('input').focus(); await rows().nth(0).locator('input').fill('10'); await page.waitForTimeout(500);
await scrollTo('Kết quả'); await page.screenshot({ path: `${OUT}/6-custom-manual-rate.png` });
check('manual rate: 10 EUR at 27.000 = 270.000 ₫', /−270\.000 ₫/.test(await result()));
const d4 = 'EUR-' + (Date.now() % 100000); await save(d4); const t4 = await saved(d4);
check('manual-rate transaction saved', !!t4 && t4.amount === 270000 && t4.currencyCode === 'EUR' && sumZero(t4), t4 ? `${t4.amount} ${t4.currencyCode}` : 'not found');

// ---------- 5. a different currency for each person (20 USD for one, 100.000 ₫ for another)
await openSheet(); await mode('Tùy chỉnh');
check('custom: "Xóa" is outside the chips, on the left', (await rows().first().getByRole('group', { name: 'Nút bấm số tiền nhanh' }).locator('button').first().innerText()) === 'Xóa');
await rows().nth(0).getByRole('combobox').click(); await page.getByRole('option', { name: 'USD' }).first().click(); await page.waitForTimeout(1000);
await rows().nth(0).locator('input[inputmode=decimal]').fill('20'); await rows().nth(1).locator('input[inputmode=decimal]').fill('100000'); await page.waitForTimeout(500);
await scrollTo('Kết quả'); await page.screenshot({ path: `${OUT}/7-per-person-currency.png` });
const r5 = await result();
check('per-person currency: 20 USD (500.000) + 100.000 ₫, me +600.000', /−500\.000 ₫/.test(r5) && /−100\.000 ₫/.test(r5) && /\+600\.000 ₫/.test(r5) && /20 USD/.test(r5), r5.slice(0, 150));
const d5 = 'MIXED-' + (Date.now() % 100000); await save(d5); const t5 = await saved(d5);
check('mixed currencies saved in VND with a note in the description', !!t5 && t5.amount === 600000 && sumZero(t5) && /\(gồm 20 USD\)/.test(t5.description), t5 ? `${t5.amount} ${t5.description}` : 'not found');

// ---------- 6. my own line by hand, the check card, and pushing the gap back
await openSheet(); await mode('Tùy chỉnh');
await rows().nth(0).locator('input[inputmode=decimal]').fill('150000');
await form.getByRole('switch', { name: 'Dòng của bạn tự cân bằng' }).click(); await page.waitForTimeout(400);
await rows().nth(0).getByRole('radio', { name: 'Được trả' }).click(); await rows().nth(0).locator('input[inputmode=decimal]').fill('50000'); await page.waitForTimeout(500);
await scrollTo('Kết quả'); await page.screenshot({ path: `${OUT}/8-me-manual-gap.png` });
check('own line by hand: a gap of 100.000 is reported', /Chưa khớp[^]*100\.000/.test(await form.innerText()));
await page.getByRole('button', { name: 'Dồn phần lệch vào dòng của tôi' }).click(); await page.waitForTimeout(500);
check('pushing the gap back balances it (me +150.000, no warning)', /Bạn được trả[^+]*\+150\.000/.test(await result()) && (await page.getByText('Chưa khớp').count()) === 0);

// the mode is remembered
await openSheet();
check('mode is remembered between visits', (await page.getByRole('radio', { name: 'Tùy chỉnh' }).getAttribute('aria-checked')) === 'true');

for (const ref of created) await ref.delete();
await b.close(); console.log(bad ? `${bad} FAILED` : 'all ok'); process.exitCode = bad ? 1 : 0;
