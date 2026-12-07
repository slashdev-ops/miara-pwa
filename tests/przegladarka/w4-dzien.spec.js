// W4 wariant C (makieta miara-tydzien-k1.html, wybór 02.12.2026): data w karcie wyniku otwiera arkusz „Wybierz dzień”,
// tryb innego dnia zapisuje posiłek w wybranym dniu, arkusz wpisu zmienia porcję (suwak 50-200%) i usuwa wpis z „Cofnij”.
const { test, expect } = require('@playwright/test');

async function open(page, tab) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate(() => { OPEN_F.add('pomiary'); OPEN_F.add('dzien'); }); // T2b: Pomiary dnia i „Więcej na dziś” osoby wracającej otwarte, test sprawdza funkcje w środku
  await page.evaluate((t) => { SHEET = false; DSEL = null; CAL = null; MEDIT = null; S.lite = false; S.focus = false; S.tab = t; render(); window.scrollTo(0, 0); }, tab || 'day');
  return errors;
}
const ago = (page, n) => page.evaluate((i) => keyAgo(i), n);

test('W4: przycisk z datą otwiera arkusz z fokusem na tytule; Esc zamyka i fokus wraca na przycisk', async ({ page }) => {
  const errors = await open(page);
  const dz = page.locator('#main .hres .hdzb');
  await expect(dz).toContainText('Dziś, ');
  await dz.click();
  await expect(page.locator('#sheet [role="dialog"]')).toBeVisible();
  await expect(page.locator('#cal_t')).toBeFocused();
  await expect(page.locator('#sheet .wk button')).toHaveCount(7);
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet [role="dialog"]')).toHaveCount(0);
  await expect(dz).toBeFocused();
  expect(errors).toEqual([]);
});

test('W4: dzień sprzed 3 dni: Uzupełniasz, posiłek z Posiłków trafia do tego dnia, „Wróć do dziś” wraca', async ({ page }) => {
  const errors = await open(page);
  const k = await ago(page, 3), t = await page.evaluate(() => todayKey());
  const n0 = await page.evaluate(() => (S.days[todayKey()] || []).length), p0 = await page.evaluate((x) => (S.days[x] || []).length, k);
  await page.locator('#main .hdzb').click();
  const day = page.locator(`#sheet [data-dsel="${k}"]:not([disabled])`);
  if (!(await day.count())) await page.locator('#sheet [data-calwk="-1"]').click();
  await day.first().click();
  await expect(page.locator('#main .dpast')).toContainText('Uzupełniasz: ');
  await expect(page.locator('#main .hdzb')).toBeFocused();
  await page.locator('#main .btn[data-tab="meals"]').click();
  await expect(page.locator('#main .dpast')).toContainText('Uzupełniasz: ');
  await page.locator('#main [data-addmeal]').first().scrollIntoViewIfNeeded();
  await page.locator('#main [data-addmeal]').first().click();
  expect(await page.evaluate((x) => (S.days[x] || []).length, k)).toBe(p0 + 1);
  expect(await page.evaluate(() => (S.days[todayKey()] || []).length)).toBe(n0);
  await page.locator(`#main .dpast [data-dsel="${t}"]`).click();
  await expect(page.locator('#main .dpast')).toHaveCount(0);
  await expect(page.locator('#main .hdzb')).toContainText('Dziś, ');
  expect(errors).toEqual([]);
});

test('W4: arkusz wpisu: suwak strzałką zmienia porcję i kalorie na żywo, Zapisz zmianę, Cofnij przywraca', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { S.days[todayKey()] = [{ kind: 'm', label: 'Owsianka', k: 400, p: 20, f: 10, c: 60, fib: 8 }]; render(); });
  await page.evaluate(() => { OPEN_F.add('zapisane'); render(); });
  await page.locator('#main [data-medit="0"]').click();
  await expect(page.locator('#med_t')).toBeFocused();
  await page.locator('#med_sl').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#med_v')).toHaveText('150%');
  await expect(page.locator('#med_r')).toContainText('600 kcal');
  await expect(page.locator('#med_sl')).toHaveAttribute('aria-valuetext', '150 procent porcji');
  await page.locator('#sheet [data-medsave]').click();
  expect(await page.evaluate(() => S.days[todayKey()][0].k)).toBe(600);
  await page.locator('#toast').getByRole('button', { name: 'Cofnij' }).click();
  expect(await page.evaluate(() => S.days[todayKey()][0].k)).toBe(400);
  expect(errors).toEqual([]);
});

test('W4: Usuń wpis w arkuszu usuwa posiłek i daje Cofnij', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { S.days[todayKey()] = [{ kind: 'm', label: 'Zupa', k: 300, p: 10, f: 5, c: 40 }]; render(); });
  await page.evaluate(() => { OPEN_F.add('zapisane'); render(); });
  await page.locator('#main [data-medit="0"]').click();
  await page.locator('#sheet [data-meddel]').click();
  expect(await page.evaluate(() => S.days[todayKey()].length)).toBe(0);
  await page.locator('#toast').getByRole('button', { name: 'Cofnij' }).click();
  expect(await page.evaluate(() => S.days[todayKey()].length)).toBe(1);
  expect(errors).toEqual([]);
});

for (const scheme of ['light', 'dark']) {
  test(`W4: przy 320 px (${scheme}) arkusze bez przewijania w poziomie, cele dotyku 44 px, opcje porcji w jednym wierszu`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.emulateMedia({ colorScheme: scheme });
    const errors = await open(page);
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const dz = await page.locator('#main .hdzb').boundingBox();
    expect(dz.height).toBeGreaterThanOrEqual(44);
    await page.locator('#main .hdzb').click();
    for (const b of await page.locator('#sheet .wk button, #sheet .mon button, #sheet .wkh button').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.width).toBeGreaterThanOrEqual(36); }
    expect(await over()).toBeLessThanOrEqual(0);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { S.days[todayKey()] = [{ kind: 'm', label: 'Kanapka z serem i pomidorem na pełnoziarnistym chlebie', k: 350, p: 15, f: 12, c: 40 }]; render(); });
    await page.evaluate(() => { OPEN_F.add('zapisane'); render(); });
    const row = await page.locator('#main [data-medit="0"]').boundingBox();
    expect(row.height).toBeGreaterThanOrEqual(44);
    await page.locator('#main [data-medit="0"]').click();
    const tops = await page.locator('#sheet .medrow .btn').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    expect(await page.locator('#sheet .medrow .btn').evaluateAll((b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1).length)).toBe(0);
    expect(await over()).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
