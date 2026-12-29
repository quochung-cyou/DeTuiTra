import { chromium } from 'playwright-core';
const BASE = process.argv[2] || 'http://127.0.0.1:4176';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['notifications'] });
const log = []; 
const mk = async () => { const p = await ctx.newPage(); p.on('console', (m) => { const t = m.text(); if (/persist|IndexedDB|cache/i.test(t)) log.push(t.slice(0, 200)); }); return p; };
let page = await mk();
await page.goto(BASE + '/login');
await page.fill('input[type=email]', 'bench@test.dev'); await page.fill('input[type=password]', 'benchpass123'); await page.tap('button[type=submit]');
await page.waitForFunction(() => [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('Xem chi tiết')).length === 6);
await page.waitForTimeout(2500);
await page.locator('div.overflow-hidden', { hasText: 'Quỹ lớp (stress)' }).last().getByRole('button', { name: /Xem chi tiết/ }).tap();
await page.waitForFunction(() => [...document.querySelectorAll('h3')].some((h) => h.textContent.includes('Số giao dịch') && parseInt(h.parentElement.nextElementSibling?.textContent) >= 500));
await page.waitForTimeout(2000);
console.log('IDB databases after session 1:', JSON.stringify(await page.evaluate(() => indexedDB.databases())));
await page.goto('about:blank'); await page.close();
page = await mk();
const reqs = []; page.on('request', (r) => { if (r.url().includes(':8181/')) reqs.push(Date.now()); });
await page.goto(BASE + '/dashboard');
await page.waitForFunction(() => [...document.querySelectorAll('button')].filter((x) => x.textContent.includes('Xem chi tiết')).length === 6);
await page.waitForTimeout(1500);
// Observe snapshots: patch via performance of first number appearing
await page.locator('div.overflow-hidden', { hasText: 'Quỹ lớp (stress)' }).last().getByRole('button', { name: /Xem chi tiết/ }).tap();
await fetch('http://127.0.0.1:9300/reset'); const t0 = Date.now(); const seen = [];
for (let i = 0; i < 60; i++) { const v = await page.evaluate(() => { const h = [...document.querySelectorAll('h3')].find((h) => h.textContent.includes('Số giao dịch')); return h ? h.parentElement.nextElementSibling?.textContent : null; }); if (v != null && (!seen.length || seen[seen.length - 1][1] !== v)) seen.push([Date.now() - t0, v]); await page.waitForTimeout(50); }
const st = await (await fetch('http://127.0.0.1:9300/stats')).json(); console.log('firestore bytes down after relaunch+open:', Math.round(st.firestore.bytesDown/1024), 'KB');
console.log('count shown over time after relaunch+open:', JSON.stringify(seen));
console.log(log.join('\n'));
await page.goto('about:blank'); await new Promise((r) => setTimeout(r, 300)); await b.close();
