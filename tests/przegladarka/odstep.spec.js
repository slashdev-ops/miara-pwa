// Odstęp pod wynikiem: na zakładkach z wynikiem na górze (Dzień, Posiłki, Trening) pierwszy tekst pod wynikiem zaczyna się
// najwyżej 40 px pod jego dolną krawędzią (na Dniu wynikiem są kafle). Ogólna reguła #main h2 ma 40 px marginesu i nie może go powiększyć.
const { test, expect } = require('@playwright/test');

const TABS = ['day', 'meals', 'train'];

async function open(page, tab) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.clock.install({ time: new Date('2026-12-08T13:00:00') });
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate((t) => { SHEET = false; S.lite = false; S.focus = false; S.tab = t; render(); window.scrollTo(0, 0); }, tab);
  return errors;
}

// odstęp od dołu wyniku do górnej krawędzi pierwszego widocznego tekstu za wynikiem (pasek trybu pokazowego pomijany)
const gap = (page) => page.evaluate(() => {
  const r = document.querySelector('#main :is(.hres, .dzk)');
  if (!r) return null;
  const bottom = r.getBoundingClientRect().bottom;
  const w = document.createTreeWalker(document.getElementById('main'), NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (r.contains(n) || !n.textContent.trim()) continue;
    if (!(r.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
    const el = n.parentElement;
    if (el.closest('.note.demo')) continue;
    const g = document.createRange();
    g.selectNodeContents(n);
    const b = g.getBoundingClientRect();
    if (b.height === 0) continue;
    return { gap: Math.round(b.top - bottom), text: n.textContent.trim().slice(0, 40) };
  }
  return null;
});

for (const tab of TABS) {
  test(`odstęp pod wynikiem: ${tab}, pierwszy tekst najwyżej 40 px niżej`, async ({ page }) => {
    const errors = await open(page, tab);
    const g = await gap(page);
    expect(g, 'brak wyniku albo tekstu pod nim').not.toBeNull();
    expect(g.gap, `pierwszy tekst „${g.text}”`).toBeLessThanOrEqual(40);
    expect(errors).toEqual([]);
  });
}
