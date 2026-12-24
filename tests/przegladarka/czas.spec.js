// Trening: „Ile masz dziś czasu?” w Polecanych. Wybór minut podmienia listę, zapis jednym dotknięciem.
// Cele dotyku 44 px, bez przewijania w bok (320 i 390 px, jasny i ciemny), fokus zostaje na wyborze (WCAG 2.4.3, 3.2.2).
const { test, expect } = require('@playwright/test');

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.clock.install({ time: new Date('2026-12-07T13:00:00') }); // poniedziałek: w tygodniu nie ma jeszcze siłowni
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate(() => { SHEET = false; S.onb = true; S.lite = false; S.focus = false; S.tab = 'train'; S.mode = 'redukcja'; S.days = { [todayKey()]: [] };
    S.knee = { start: '', sessions: [], morning: {}, days: [], tmpPain: null, tmpCramp: null }; S.gym = { min: 60, dni: 3, prio: null, next: 'A', log: {}, run: null, seen: true }; save(); render(); });
  return errors;
}
async function layout(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  for (const b of await page.locator('#main .trrep button:visible').all()) { const r = await b.boundingBox(); expect(r.height, await b.textContent()).toBeGreaterThanOrEqual(44); expect(r.width, await b.textContent()).toBeGreaterThanOrEqual(44); }
}

for (const width of [320, 390]) {
  test(`${width} px: każdy czas pokazuje 4 opcje, przyciski w jednym rzędzie, fokus zostaje na wyborze`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const errors = await open(page), log = page.locator('#main .trrep');
    await expect(log.locator('[data-trrec], [data-trplan]').first()).toBeVisible();
    const y = await log.locator('.trcz button').evaluateAll((L) => L.map((b) => Math.round(b.getBoundingClientRect().top)));
    expect(new Set(y).size).toBe(1);
    for (const m of [10, 20, 30, 50, 90]) {
      await log.locator(`.trcz [data-trczas="${m}"]`).click();
      await expect(log.locator('h2')).toHaveText(`Na dziś: ${m} min`);
      await expect(log.locator(`.trcz [data-trczas="${m}"]`)).toBeFocused();
      await expect(log.locator(`.trcz [data-trczas="${m}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(log.locator('[data-trcz]')).toHaveCount(4);
      await expect(log.locator('.trczs')).toHaveCount(m >= 50 ? 1 : 0);
      await layout(page);
    }
    await log.locator('.trother [data-trczas="0"]').click();
    await expect(log.locator('h2')).toHaveText('Polecane na redukcję');
    await expect(log.locator('.trcz [data-trczas="90"]')).toBeFocused();
    expect(errors).toEqual([]);
  });
}

test('Zapisz dodaje trening z minutami opcji i pokazuje ✓; usunięcie w Dniu przywraca „Zapisz”', async ({ page }) => {
  const errors = await open(page), log = page.locator('#main .trrep');
  await expect(log.locator('.trczl')).toContainText('NOWE');
  await log.locator('[data-trczas="30"]').click();
  await expect(log.locator('.trczl')).not.toContainText('NOWE');
  await log.locator('[data-trcz="2"]').click();
  expect(await page.evaluate(() => S.days[todayKey()].map((e) => [e.label, e.min]))).toEqual([['Pływanie: kraul, wolno lub umiarkowanie', 25]]);
  await expect(log.locator('.trok')).toHaveCount(1);
  await page.evaluate(() => { S.tab = 'day'; OPEN_F.add('zapisane'); render(); });
  await page.locator('#main [data-del]:visible').first().click();
  await page.evaluate(() => { S.tab = 'train'; render(); });
  await expect(log.locator('[data-trcz="2"]')).toBeVisible();
  await expect(log.locator('.trok')).toHaveCount(0);
  expect(await page.evaluate(() => S.days[todayKey()].length)).toBe(0);
  expect(errors).toEqual([]);
});

test('50 minut: siłownia pierwsza, „Zaczynam” otwiera sesję 45 min bez zmiany ustawionego czasu', async ({ page }) => {
  const errors = await open(page), log = page.locator('#main .trrep');
  await log.locator('[data-trczas="50"]').click();
  await expect(log.locator('.trczs')).toContainText('W tym tygodniu 0 z 3');
  await log.locator('.trczs button').click();
  await expect(page.locator('#gym_ex')).toBeFocused();
  expect(await page.evaluate(() => [S.gym.run.min, S.gym.min])).toEqual([45, 60]);
  expect(errors).toEqual([]);
});
