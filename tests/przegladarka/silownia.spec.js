// Siłownia z progresją: przegląd „Siłownia dziś” w Treningu i zapis serii.
// Cele dotyku 44 px, bez przewijania w bok (320 i 390 px, jasny i ciemny), jedno dotknięcie na serię,
// fokus po „Zrobione” (WCAG 2.4.3), przeładowanie w trakcie sesji wraca do tej samej serii.
const { test, expect } = require('@playwright/test');

const LOG = { legpress: [{ d: '2026-12-04', s: [[80, 12], [80, 12], [80, 12]] }], dbohp: [{ d: '2026-12-04', s: [[14, 12], [14, 11], [14, 10]] }] };

async function open(page, gym) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.clock.install({ time: new Date('2026-12-08T13:00:00') });
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate((g) => {
    SHEET = false; S.onb = true; S.lite = false; S.focus = false; S.tab = 'train'; S.mode = 'redukcja'; S.days[todayKey()] = [];
    S.knee = { start: '', sessions: [], morning: {}, days: [2, 4, 6], tmpPain: null, tmpCramp: null };
    S.gym = Object.assign({ min: 45, dni: 3, prio: null, next: 'A', log: {}, run: null, seen: false, plany: {}, zam: {} }, g); save(); render(); window.scrollTo(0, 0);
  }, gym || {});
  return errors;
}
const noScrollX = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function targets(page, sel) {
  for (const b of await page.locator(sel).all()) {
    if (!(await b.isVisible())) continue;
    const r = await b.boundingBox();
    expect(r.height, await b.textContent()).toBeGreaterThanOrEqual(44);
    expect(r.width, await b.textContent()).toBeGreaterThanOrEqual(44);
  }
}

test('Przegląd: nad „Polecane”, ciężar na dziś ze strzałką, czas w zdaniu, cele 44 px, bez przewijania w bok', async ({ page }) => {
  const errors = await open(page, { log: LOG });
  const g = page.locator('#main section.gym');
  await expect(g.locator('h2')).toContainText('Siłownia dziś: sesja A');
  expect(await page.evaluate(() => document.querySelector('#main .gym').compareDocumentPosition(document.querySelector('#main .trrep')) & 4)).toBe(4);
  await expect(g.locator('[data-gymex="legpress"]')).toContainText('82,5 kg ↑');
  await expect(g.locator('[data-gymex="dbrow"]')).toContainText('Pierwszy raz');
  await targets(page, '#main section.gym button');
  expect(await noScrollX(page)).toBeLessThanOrEqual(0);
  await g.locator('[data-swyb="czas"]').click();
  await expect(g.locator('[data-swyb="czas"]')).toBeFocused();
  await targets(page, '#main section.gym :is(button, input)');
  await page.locator('#ses_min').fill('30');
  await expect(page.locator('#ses_min')).toBeFocused();
  await expect(g.locator('#ses_z')).toContainText('30 minut');
  await expect(page.locator('#main [data-gymex]')).toHaveCount(3);
  expect(await page.evaluate(() => S.gym.min), 'czas na dziś nie zmienia planu').toBe(45);
  await page.locator('#main section.gym summary', { hasText: 'Jak rośnie ciężar' }).click();
  await expect(page.locator('#main section.gym')).toContainText('Reguła Miary na podstawie stanowiska ACSM');
  expect(await noScrollX(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('Sesja: Zaczynam, jedno dotknięcie „Zrobione” zapisuje serię i zostawia fokus na pasku; przeładowanie wraca do tej serii', async ({ page }) => {
  const errors = await open(page, { log: LOG });
  await page.locator('#main [data-gymgo]').click();
  await expect(page.locator('#gym_done')).toBeFocused();
  await expect(page.locator('#gym_done')).toContainText('82,5 kg × 8');
  await expect(page.locator('#gym_done')).toContainText('Wyciskanie nogami na maszynie, seria 1');
  await targets(page, '#main :is(button, input)');
  expect(await noScrollX(page)).toBeLessThanOrEqual(0);
  await page.locator('#gym_done').click();
  await expect(page.locator('#gym_done')).toBeFocused();
  await expect(page.locator('#sr_legpress_1 .te')).toHaveCount(1);
  await expect(page.locator('#sr')).toHaveText('Seria zapisana');
  expect(await page.evaluate(() => S.gym.run.s.legpress)).toEqual([[82.5, 8]]);
  await page.reload();
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await expect(page.locator('#sr_legpress_1 .te')).toHaveCount(1);
  await expect(page.locator('#sr_legpress_0 [data-sok]')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('Sesja: wpis ciężaru z klawiatury, powrót do Treningu z fokusem na „Wróć do sesji”, zakończenie dodaje trening do dnia', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#main [data-gymgo]').click();
  await page.locator('#gym_done').click();
  await expect(page.locator('[data-pole="legpress|0||w"]')).toBeFocused();
  await page.locator('[data-pole="legpress|0||w"]').fill('60');
  await expect(page.locator('#gym_done')).toContainText('60 kg × 8');
  await page.locator('[data-pole="legpress|0||r"]').fill('9');
  await page.locator('#gym_done').click();
  expect(await page.evaluate(() => S.gym.run.s.legpress)).toEqual([[60, 9]]);
  await page.locator('#main [data-gymlist]').click();
  await expect(page.locator('#main [data-gymgo]')).toBeFocused();
  await expect(page.locator('#main [data-gymgo]')).toHaveText('Wróć do sesji, seria 2 z 12');
  await page.locator('#main [data-gymgo]').click();
  await page.evaluate(() => { S.gym.run.t0 = Date.now() - 31 * 60000; });
  await page.locator('#main [data-gymend]').click();
  await expect(page.locator('#gym_h')).toContainText('Siłownia dziś: sesja B');
  expect(await page.evaluate(() => S.days[todayKey()].filter((e) => e.gym).map((e) => e.min))).toEqual([30]);
  expect(await noScrollX(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
