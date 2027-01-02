// Przejście do zwierzaka z nagłówka: pogłaskanie jak dotąd,
// potem komunikat na dole z „Zobacz ›” (44 px), który otwiera ekran zwierzaka i znika; nic nie zasłania wyniku.
const { test, expect } = require('@playwright/test');

for (const tab of ['meals', 'train']) {
  test(`zwierzak A (${tab}): pogłaskanie, „Zobacz ›” w komunikacie otwiera ekran zwierzaka i chowa komunikat`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push('strona: ' + e.message));
    await page.clock.install(); // komunikat trwa 5 s: zegar strony stoi, gdy test go sprawdza
    await page.goto('/index.html#demo-pokaz');
    await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb && S.pet);
    await page.evaluate((t) => { SHEET = false; S.lite = false; S.focus = false; S.toastLen = 'std'; S.tab = t; render(); window.scrollTo(0, 0); }, tab);
    const nm = await page.evaluate(() => PET.nameOf(S.pet));
    await page.locator('#main .hres .hpet').click();
    const t = page.locator('#toast');
    await expect(t).toHaveClass(/show/);
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
    await expect(t.locator('.tmsg')).toHaveText(`${nm} się cieszy.`);
    const z = t.locator('[data-tab="pet"]');
    const r = await z.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.width).toBeGreaterThanOrEqual(44);
    // komunikat nie zasłania wyniku na górze
    const hb = await page.locator('#main .hres').boundingBox(); expect(r.y).toBeGreaterThan(hb.y + hb.height);
    await z.click();
    await expect.poll(() => page.evaluate(() => S.tab)).toBe('pet');
    await expect(t).not.toHaveClass(/show/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
