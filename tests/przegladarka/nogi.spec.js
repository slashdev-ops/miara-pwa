// Nogi: biblioteka tematów. Spis z rysunkiem, temat ze stałą treścią, bez pytań i zapisu.
// Cele dotyku 44 px, bez przewijania w bok (320 i 390 px, jasny i ciemny), fokus na nagłówku po przejściu (WCAG 2.4.3).
const { test, expect } = require('@playwright/test');

const TEMATY = { kola: 'Kolano: ćwiczenia i wkładki', achi: 'Achilles: ćwiczenia i podpiętki', kost: 'Kostka: stabilizator i równowaga', piet: 'Pięta: ćwiczenia i buty', palu: 'Duży palec: ćwiczenia i buty' };

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate(() => { SHEET = false; S.onb = true; S.lite = false; S.focus = false; S.tab = 'train'; save(); render(); });
  return errors;
}
async function layout(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  for (const b of await page.locator('#main button:visible, #main a.btn:visible').all()) expect((await b.boundingBox()).height, await b.textContent()).toBeGreaterThanOrEqual(44);
}

for (const width of [320, 390]) {
  test(`${width} px: z Treningu do spisu, każdy temat i powrót; fokus na nagłówku, cele 44 px, bez przewijania w bok`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const errors = await open(page);
    await page.locator('#main [data-tab="nogi"]').click();
    await expect(page.locator('#nogi_h')).toHaveText('Wybierz temat');
    await expect(page.locator('#main')).toContainText('Najpierw lekarz, jeszcze dziś');
    await layout(page);
    for (const [k, t] of Object.entries(TEMATY)) {
      await page.locator(`#main [data-nogia="${k}"]`).click();
      await expect(page.locator('#nogi_h')).toHaveText(t);
      await expect(page.locator('#nogi_h')).toBeFocused();
      await expect(page.locator('#nogi_h')).toBeInViewport();
      await expect(page.locator('#main .nogilek')).toBeInViewport({ ratio: 1 }); // „Do specjalisty” widać bez przewijania
      await layout(page);
      await page.locator('#main [data-nogib]').click();
      await expect(page.locator('#nogi_h')).toBeFocused();
    }
    expect(errors).toEqual([]);
  });
}

test('Spis: wszystkie tematy w pierwszym widoku; punkt na rysunku otwiera ten sam temat; klawiatura', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  const errors = await open(page);
  await page.locator('#main [data-tab="nogi"]').click();
  for (const k of ['bol', ...Object.keys(TEMATY)]) await expect(page.locator(`#main [data-nogia="${k}"]`)).toBeInViewport({ ratio: 1 });
  for (const [k, t] of Object.entries(TEMATY)) {
    await page.locator(`#main [data-nogip="${k}"] .dot`).click();
    await expect(page.locator('#nogi_h')).toHaveText(t);
    await page.locator('#main [data-nogib]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#nogi_h')).toHaveText('Wybierz temat');
  }
  expect(errors).toEqual([]);
});

test('Otwarty temat nie zostaje zapisany: po przeładowaniu i ponownym wejściu widać spis', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#main [data-tab="nogi"]').click();
  const zapis = () => page.evaluate(() => JSON.stringify([S, Object.entries(localStorage).sort()]));
  const przed = await zapis();
  await page.locator('#main [data-nogia="piet"]').click();
  await expect(page.locator('#main')).toContainText('Najlepiej zbadane');
  expect(await zapis()).toBe(przed);
  await page.reload();
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate(() => { S.tab = 'nogi'; render(); });
  await expect(page.locator('#nogi_h')).toHaveText('Wybierz temat');
  expect(errors).toEqual([]);
});
