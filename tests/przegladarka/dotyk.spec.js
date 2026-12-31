// Szybkie dotykanie (np. kilka razy „+”) nie może powiększać strony; powiększanie dwoma palcami zostaje (WCAG 1.4.4).
const { test, expect } = require('./pomocnicze');

for (const tab of ['day', 'meals', 'train', 'health']) test(`szybkie dotykanie nie powiększa strony: ${tab}`, async ({ page }) => {
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate((t) => { SHEET = false; S.onb = true; S.tab = t; S.lite = false; render(); }, tab);
  const wynik = await page.evaluate(() => {
    const ta = (e) => getComputedStyle(e).touchAction;
    return {
      strona: ta(document.documentElement),
      zle: [...document.querySelectorAll('body, body *')].filter((e) => e.getClientRects().length && ta(e) === 'auto').map((e) => e.tagName + '.' + e.getAttribute('class')).slice(0, 5),
      meta: document.querySelector('meta[name=viewport]').content,
    };
  });
  expect(wynik.strona).toBe('pan-y pinch-zoom');
  expect(wynik.zle).toEqual([]);
  expect(wynik.meta).not.toMatch(/user-scalable|maximum-scale/);
});
