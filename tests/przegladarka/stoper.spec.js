// Stoper w Treningu (model C z makiety miara-trening-nowoczesny.html, 02.12.2026): Start, licznik co sekundę, Stop z wyborem rodzaju,
// pytanie po 4 h w jednym wierszu także przy 320 px (Z18), cele dotyku 44 px, bez przewijania w poziomie.
const { test, expect } = require('@playwright/test');

async function open(page, time) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  if (time) await page.clock.install({ time: new Date(time) }); // zegar strony od wczytania (jak przyciski.spec.js)
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate(() => { SHEET = false; S.lite = false; S.focus = false; S.tab = 'train'; S.sw = null; S.swEnd = null; render(); window.scrollTo(0, 0); });
  return errors;
}

test('stoper: Start liczy czas co sekundę, Stop pyta o rodzaj, kafelek dodaje trening z minutami', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  // Stała pora daleko od północy: przy prawdziwym czasie CI 23:59 UTC 3 minuty testu przechodziły na nowy dzień i liczba dzisiejszych wpisów się nie zgadzała (miara-pwa #140, 03.12.2026)
  const errors = await open(page, '2026-11-20T13:00:00');
  // Zegar zatrzymany: liczy się tylko czas przesunięty w teście (pod obciążeniem płynący zegar dawał 4 min zamiast 3, pełny przebieg 02.12.2026)
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const n0 = await page.evaluate(() => (S.days[todayKey()] || []).length);
  await page.locator('#main [data-swgo]').click();
  await expect(page.locator('#sw_t')).toHaveText('0:00');
  await page.clock.runFor(3 * 60000 + 2000);
  await expect(page.locator('#sw_t')).toHaveText('3:02');
  // Styl D w Treningu (02.12.2026): bez karty; czas i przycisk przy tej samej krawędzi treści co nagłówek sekcji, przycisk w obrębie treści
  const al = await page.evaluate(() => { const t = document.getElementById('sw_t').getBoundingClientRect(), h = [...document.querySelectorAll('#main h2')].find((x) => x.getBoundingClientRect().height).getBoundingClientRect(), m = document.getElementById('main').getBoundingClientRect(), b = document.querySelector('.trsw [data-swstop]').getBoundingClientRect(); return [Math.abs(t.left - h.left), m.right - b.right]; });
  expect(al[0]).toBeLessThanOrEqual(1);
  expect(al[1]).toBeGreaterThanOrEqual(0);
  for (const b of await page.locator('#main .trsw button').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); }
  await page.locator('#main [data-swstop]').click();
  await expect(page.locator('#main .trsw h2')).toContainText('3 min');
  await page.locator('#main [data-swadd="silownia"]').click();
  const e = await page.evaluate(() => (S.days[todayKey()] || []).at(-1));
  expect(await page.evaluate(() => (S.days[todayKey()] || []).length)).toBe(n0 + 1);
  expect([e.kind, e.min, e.gross > 0]).toEqual(['t', 3, true]);
  await expect(page.locator('#main [data-swgo]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('stoper: po 4 h pytanie w jednym wierszu przy 320 px; „Tak, trwa” wraca do licznika', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const errors = await open(page);
  await page.evaluate(() => { S.sw = { t0: Date.now() - 245 * 60000 }; render(); });
  const tops = await page.locator('#main .swrow button').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
  expect(tops.length).toBe(2);
  expect(new Set(tops).size).toBe(1);
  expect(await page.locator('#main .swrow button').evaluateAll((b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1).length)).toBe(0);
  await page.locator('#main [data-swok]').click();
  await expect(page.locator('#sw_t')).toBeVisible();
  expect(errors).toEqual([]);
});
