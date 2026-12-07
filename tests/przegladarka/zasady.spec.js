// T2 wariant B (makieta miara-zasady-neijing.html, wybór 02.12.2026): zasada z Huangdi Neijing jedną linią przy funkcji (sen, kroki, plan dnia),
// „i” rozwija dopisek „tekst klasyczny, nie badanie” i źródło; jedna linia także przy 320 px (Z18), cel dotyku 44 px, bez przewijania w poziomie.
const { test, expect } = require('@playwright/test');

async function open(page, tab) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate(() => { OPEN_F.add('pomiary'); OPEN_F.add('dzien'); }); // T2b: Pomiary dnia i „Więcej na dziś” osoby wracającej otwarte, test sprawdza funkcje w środku
  await page.evaluate((t) => { SHEET = false; DSEL = null; S.lite = false; S.focus = false; S.tab = t; render(); window.scrollTo(0, 0); }, tab);
  return errors;
}

test('zasady: Mój dzień ma 起居有常 i 久坐傷肉 w jednej linii, „i” rozwija źródło', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const errors = await open(page, 'day');
  const rows = page.locator('#main p.zas');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('起居有常');
  await expect(rows.nth(1)).toContainText('久坐傷肉');
  for (const r of await rows.all()) { const b = await r.boundingBox(); expect(b.height).toBeLessThanOrEqual(48); }
  const i = page.locator('#main [data-tip="zas_sen"]');
  const ib = await i.boundingBox();
  expect(ib.height).toBeGreaterThanOrEqual(44); expect(ib.width).toBeGreaterThanOrEqual(44);
  await expect(page.locator('#tip_zas_sen')).toBeHidden();
  await i.click();
  await expect(page.locator('#tip_zas_sen')).toBeVisible();
  await expect(page.locator('#tip_zas_sen')).toContainText('nie badanie');
  await expect(page.locator('#main [data-tip="zas_sen"]')).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('zasady: Posiłki mają 食飲有節 pod planem dnia w jednej linii', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const errors = await open(page, 'meals');
  const r = page.locator('#main p.zas');
  await expect(r).toHaveCount(1);
  await expect(r).toContainText('食飲有節');
  await r.scrollIntoViewIfNeeded();
  expect((await r.boundingBox()).height).toBeLessThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
