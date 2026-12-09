// Zamówione jedzenie (02.12.2026): typowe dania z dostawy, w tym ramen; wybór dania przewijany w jednym wierszu (etykiety w jednej linii), bez przewijania strony w poziomie.
const { test, expect } = require('@playwright/test');

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate(() => { SHEET = false; S.lite = false; S.focus = false; S.tab = 'meals'; S.ord = { add: {} }; OPEN_F.add('zamowione'); render(); });
  return errors;
}

test('zamówione: ramen w wyborze dania, porcja słowami, zapis z etykietą; bez przewijania strony w poziomie', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const errors = await open(page);
  const ramen = page.locator('#zamowione [data-orddish="ramen"]');
  await ramen.scrollIntoViewIfNeeded();
  await ramen.click();
  await expect(page.locator('#zamowione [data-orddish="ramen"]')).toHaveAttribute('aria-pressed', 'true');
  // dania w siatce (wybór jak kafelki), porcje w jednym wierszu bez zawijania (etykiety w jednej linii)
  const tops = await page.locator('#zamowione [data-ordn]').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  expect(await page.locator('#zamowione [data-ordn]').evaluateAll((b) => b.filter((x) => x.getBoundingClientRect().height > 60).length)).toBe(0);
  await expect(page.locator('#zamowione .ordpor')).toHaveText('zwykła miska (ok. 500 g)');
  for (const b of await page.locator('#zamowione [data-orddish], #zamowione [data-ordn]').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); }
  await page.locator('#zamowione [data-ordn="2.5"]').click();
  await expect(page.locator('#zamowione')).toContainText('ok. 778 kcal');
  const n0 = await page.evaluate(() => day().length);
  await page.locator('#zamowione [data-ordsave]').click();
  const e = await page.evaluate(() => day().at(-1));
  expect(await page.evaluate(() => day().length)).toBe(n0 + 1);
  expect(e.label).toContain('Ramen, duża miska (ok. 600 g)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
