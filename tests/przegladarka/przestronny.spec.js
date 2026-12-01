// Mój dzień przestronny, etap W2 planu wyglądu (01.12.2026, makieta miara-moj-dzien-przestronny.html, wariant B):
// Z14: nad listą „Dziś” do 35 słów, cały pierwszy widok do 60 (cel 40 po W5; nowa osoba z paskiem następnego kroku i osoba wracająca), karta wyniku z pierścieniami widoczna
// bez przewijania, bez paska nad menu w Moim dniu (Z10), bez przewijania w poziomie, cele dotyku Szczegóły i przycisku kroku co najmniej 44 px.
const { test, expect } = require('@playwright/test');

async function open(page, guide) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('about:blank');
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate((g) => { SHEET = false; S.lite = false; S.focus = false; S.guide = g; S.tab = 'day'; render(); window.scrollTo(0, 0); }, guide);
  return errors;
}
// Słowa w tekście #main widocznym w pierwszym widoku (jak pomiar z 01.12.2026: litery i liczby), bez banera trybu pokazu (.note.demo).
// above: tylko tekst nad nagłówkiem listy „Dziś” (zakres W2: karta wyniku i następny krok); lista „Dziś” z podpowiedziami to etap W5 (Z15).
const firstViewWords = (page, above) => page.evaluate((above) => {
  const main = document.getElementById('main'), w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); let n = 0;
  const h = [...main.querySelectorAll('h2')].find((x) => x.textContent.startsWith('Dziś:')), lim = above && h ? h.getBoundingClientRect().top : window.innerHeight;
  while (w.nextNode()) { const t = w.currentNode, r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(), el = t.parentElement;
    if (b.height && b.top < lim && b.bottom > 0 && el.closest('details:not([open]) > :not(summary)') === null && !el.closest('.note.demo')) n += (t.textContent.match(/[\p{L}\p{N}]+/gu) || []).length; }
  return n;
}, above);

for (const [who, guide] of [['nowa osoba', { hidden: false, dataOk: false, seenPet: false }], ['osoba wracająca', { hidden: true, dataOk: true, seenPet: true }]]) {
  test(`Mój dzień (${who}): nad listą „Dziś” do 35 słów, wynik z pierścieniami widoczny, bez paska nad menu i bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, guide);
    const card = page.locator('#main .dres');
    await expect(card).toBeVisible();
    const b = await card.boundingBox(), vh = page.viewportSize().height;
    expect(b.y + b.height).toBeLessThanOrEqual(vh);
    await expect(page.locator('#main .drings circle.trk')).toHaveCount(4);
    expect(await page.evaluate(() => (document.getElementById('dbar') || { innerHTML: '' }).innerHTML)).toBe('');
    const n = await firstViewWords(page, true), all = await firstViewWords(page, false);
    expect(n, `słowa nad listą „Dziś”: ${n}`).toBeLessThanOrEqual(35);
    // Cały pierwszy widok: dziś do 60 (lista „Dziś” z podpowiedziami), cel Z14 40 po etapie W5
    expect(all, `słowa w pierwszym widoku: ${all}`).toBeLessThanOrEqual(60);
    if (who === 'nowa osoba') { const r = await page.locator('#main .gnext .btn').boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); }
    const s = await page.locator('#main .dres [data-today]').boundingBox(); expect(s.height).toBeGreaterThanOrEqual(44); expect(s.width).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('Mój dzień: Szczegóły w karcie wyniku otwierają arkusz „Dziś”, zamknięcie wraca na Szczegóły', async ({ page }) => {
  const errors = await open(page, { hidden: true, dataOk: true, seenPet: true });
  await page.locator('#main .dres [data-today]').click();
  await expect(page.locator('[role="dialog"]')).toBeVisible();
  await page.locator('[data-todayclose]').last().click();
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement && document.activeElement.matches('#main .dres [data-today]'))).toBe(true);
  expect(errors).toEqual([]);
});

test('Mój dzień: karta wyniku bez przewijania w poziomie przy szerokim kroju (Verdana, odstęp liter .05em)', async ({ page }) => {
  const errors = await open(page, { hidden: true, dataOk: true, seenPet: true });
  await page.addStyleTag({ content: '*{font-family:"Verdana","DejaVu Sans",sans-serif!important;letter-spacing:.05em!important}' });
  const over = await page.evaluate(() => { const c = document.querySelector('#main .dres').getBoundingClientRect(); return [...document.querySelectorAll('#main .dres *')].filter((e) => e.getBoundingClientRect().right > c.right + 0.5).length; });
  expect(over).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
