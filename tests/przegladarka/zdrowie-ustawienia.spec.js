// Zdrowie i Ustawienia, etap W5 planu wyglądu (03.12.2026, makieta miara-zdrowie-ustawienia-w5.html, wariant B w obu):
// Zdrowie bez pustego „Twój plan”, pierwszy widok do 40 słów (Z14; decyzja D1 07.12.2026: kafelki wyboru .chip to opcje do dotknięcia, nie tekst, i nie liczą się);
// Zdrowie z chorobami bez progu słów (D1: plan to treść, o którą osoba prosiła, ostrzeżeń nie zwijamy): plan nad profilem, bez przewijania w poziomie;
// Ustawienia do 6 ekranów (320x640: 5,7) i najwyżej 70% wysokości rozwiniętej strony, ze zwiniętym „Więcej ustawień” (cel dotyku 44 px), „Pokaż” z Pomocy otwiera sekcję i daje fokus na miejscu.
const { test, expect } = require('@playwright/test');

async function open(page, tab) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('about:blank');
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate((tab) => { SHEET = false; S.lite = false; S.focus = false; S.helpQ = ''; S.guide = { hidden: true, dataOk: true, seenPet: true }; S.prof = { cond: {}, pill: '' }; S.tab = tab; render(); window.scrollTo(0, 0); }, tab);
  return errors;
}
// Słowa w #main widoczne w pierwszym widoku (jak przestronny.spec.js i pomoc-start.spec.js), bez banera trybu pokazu i treści zwiniętych sekcji
const firstViewWords = (page) => page.evaluate(() => {
  const main = document.getElementById('main'), w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); let n = 0;
  while (w.nextNode()) { const t = w.currentNode, r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(), el = t.parentElement;
    if (b.height && b.top < window.innerHeight && b.bottom > 0 && el.closest('details:not([open]) > :not(summary)') === null && !el.closest('.note.demo') && !el.closest('.chip')) n += (t.textContent.match(/[\p{L}\p{N}]+/gu) || []).length; }
  return n;
});
const screens = (page) => page.evaluate(() => document.documentElement.scrollHeight / window.innerHeight);

test('Zdrowie bez profilu: bez pustego „Twój plan”, pierwszy widok do 40 słów bez kafelków wyboru, bez przewijania w poziomie', async ({ page }) => {
  const errors = await open(page, 'health');
  await expect(page.locator('#twojplan')).toHaveCount(0);
  await expect(page.locator('#main', { hasText: 'Zaznacz wyżej' })).toHaveCount(0);
  const n = await firstViewWords(page);
  expect(n, `słowa w pierwszym widoku: ${n}`).toBeLessThanOrEqual(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('Zdrowie z chorobami: plan nad profilem, „Jak wygląda wyjście” zwinięte, bez przewijania w poziomie (bez progu słów, D1)', async ({ page }) => {
  const errors = await open(page, 'health');
  await page.evaluate(() => { S.prof = { cond: { mig: true, io: true, gut: true }, pill: '' }; render(); window.scrollTo(0, 0); });
  const y = await page.evaluate(() => [document.getElementById('twojplan'), document.getElementById('profil')].map((e) => e && e.getBoundingClientRect().top));
  expect(y[0]).not.toBeNull();
  expect(y[0]).toBeLessThan(y[1]);
  await expect(page.locator('#twojplan details[data-fold="wyjscie"]')).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('Ustawienia: do 6 ekranów i 70% rozwiniętej strony, „Więcej ustawień” zwinięte z celem dotyku 44 px, po rozwinięciu wpisy i kopia danych na miejscu', async ({ page }) => {
  const errors = await open(page, 'set');
  const s = await screens(page);
  expect(s, `ekranów: ${s.toFixed(1)}`).toBeLessThanOrEqual(6);
  const open1 = await page.evaluate(() => { const d = document.querySelector('#main details[data-fold="set_more"]'); d.open = true; const h = document.documentElement.scrollHeight; d.open = false; return h; });
  const closed = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(closed / open1, `zwinięte ${closed} px wobec rozwiniętych ${open1} px`).toBeLessThanOrEqual(0.7);
  const more = page.locator('#main details[data-fold="set_more"]');
  await expect(more).not.toHaveAttribute('open', '');
  await expect(page.locator('#kopia')).toBeVisible();
  await expect(page.locator('#tryb')).toBeVisible();
  const b = await more.locator(':scope > summary').boundingBox();
  expect(b.height).toBeGreaterThanOrEqual(44);
  await more.locator(':scope > summary').click();
  await expect(page.locator('#wpisy')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('Pomoc → „Pokaż” przy komunikatach otwiera „Więcej ustawień” i pokazuje sekcję', async ({ page }) => {
  const errors = await open(page, 'help');
  await page.locator('#help_q').fill('komunikaty');
  await page.locator('#main button[data-nav="set#komunikaty#set_more"]').first().click();
  await expect(page.locator('#main details[data-fold="set_more"]')).toHaveAttribute('open', '');
  await expect(page.locator('#komunikaty')).toBeInViewport();
  expect(errors).toEqual([]);
});
