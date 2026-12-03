// Start Pomocy, etap W5 planu wyglądu (03.12.2026, makieta miara-pomoc-start.html, wariant A):
// pierwszy widok do 40 słów (Z14), cała strona do 3 ekranów, 5 najczęstszych zadań bez opisów, reszta w zwiniętym „Wszystkie tematy”;
// wpisane słowo pokazuje pełne wyniki z opisami, wyczyszczone pole wraca do startu, fokus zostaje w polu.
const { test, expect } = require('@playwright/test');

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('about:blank');
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate(() => { SHEET = false; S.lite = false; S.focus = false; S.helpQ = ''; S.guide = { hidden: true, dataOk: true, seenPet: true }; S.tab = 'help'; render(); window.scrollTo(0, 0); });
  return errors;
}
// Słowa w #main widoczne w pierwszym widoku (jak przestronny.spec.js), bez banera trybu pokazu i treści zwiniętych sekcji
const firstViewWords = (page) => page.evaluate(() => {
  const main = document.getElementById('main'), w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); let n = 0;
  while (w.nextNode()) { const t = w.currentNode, r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(), el = t.parentElement;
    if (b.height && b.top < window.innerHeight && b.bottom > 0 && el.closest('details:not([open]) > :not(summary)') === null && !el.closest('.note.demo')) n += (t.textContent.match(/[\p{L}\p{N}]+/gu) || []).length; }
  return n;
});

test('Pomoc: start do 40 słów i 3 ekranów, 5 zadań, „Wszystkie tematy” zwinięte z celem dotyku 44 px', async ({ page }) => {
  const errors = await open(page);
  const n = await firstViewWords(page);
  expect(n, `słowa w pierwszym widoku: ${n}`).toBeLessThanOrEqual(40);
  const screens = await page.evaluate(() => document.documentElement.scrollHeight / window.innerHeight);
  expect(screens, `ekranów: ${screens.toFixed(1)}`).toBeLessThanOrEqual(3);
  await expect(page.locator('#main h2', { hasText: 'Najczęściej' })).toBeVisible();
  await expect(page.locator('#main .step:visible button[data-nav], #main .step:visible button[data-tab]')).toHaveCount(5);
  const all = page.locator('#main details[data-fold="help_all"]');
  await expect(all).not.toHaveAttribute('open', '');
  const s = await all.locator('summary').boundingBox();
  expect(s.height).toBeGreaterThanOrEqual(44);
  await all.locator('summary').click();
  await expect(page.locator('#main h2', { hasText: 'Co chcesz zrobić?' })).toBeVisible();
  await expect(page.locator('#skrot')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('Pomoc: wpisane słowo daje wyniki z opisami, puste pole wraca do startu, fokus zostaje w polu', async ({ page }) => {
  const errors = await open(page);
  const q = page.locator('#help_q');
  await q.fill('waga');
  await expect(page.locator('#main h2', { hasText: 'Najczęściej' })).toHaveCount(0);
  await expect(page.locator('#main .step', { hasText: 'Wpisać wagę' }).locator('.hint')).toBeVisible();
  await expect(q).toBeFocused();
  await q.fill('');
  await expect(page.locator('#main h2', { hasText: 'Najczęściej' })).toBeVisible();
  await expect(page.locator('#main details[data-fold="help_all"]')).toHaveCount(1);
  await expect(q).toBeFocused();
  expect(errors).toEqual([]);
});

test('Pomoc: „Pokaż” przy Skrócie z wyników otwiera „Wszystkie tematy” i przewija do instrukcji', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#help_q').fill('apple zdrowie');
  await page.locator('#main button[data-nav="help#skrot#help_all"]').first().click();
  await expect(page.locator('#skrot')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('Pomoc: „Wszystkie tematy” i „Skróty na tym ekranie” stykają się jedną linią jak sąsiednie sekcje zwijane', async ({ page }) => {
  const errors = await open(page);
  const r = await page.evaluate(() => {
    const a = document.querySelector('#main details[data-fold="help_all"]'), b = [...document.querySelectorAll('#main details.fold')].find((x) => x !== a && x.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_PRECEDING);
    const sa = getComputedStyle(a), sb = getComputedStyle(b);
    return { gap: Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom), lines: (parseFloat(sa.borderBottomWidth) > 0) + (parseFloat(sb.borderTopWidth) > 0) };
  });
  expect(r.gap, 'odstęp między sekcjami').toBe(0);
  expect(r.lines, 'linie między sekcjami').toBe(1);
  expect(errors).toEqual([]);
});
