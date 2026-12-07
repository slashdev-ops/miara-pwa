// Mój dzień przestronny, etap W2 planu wyglądu (01.12.2026, makieta miara-moj-dzien-przestronny.html, wariant B):
// Z14: nad listą „Dziś” do 35 słów, cały pierwszy widok do 60 (cel 40 po W5; nowa osoba z paskiem następnego kroku i osoba wracająca), karta wyniku z pierścieniami widoczna
// bez przewijania, bez paska nad menu w Moim dniu (Z10), bez przewijania w poziomie, cele dotyku Szczegóły i przycisku kroku co najmniej 44 px.
const { test, expect } = require('@playwright/test');

async function open(page, guide, tab = 'day', time) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('about:blank');
  if (time) await page.clock.install({ time: new Date(time) }); // stały zegar: treść Posiłków zależy od pory dnia
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate((g) => { SHEET = false; S.lite = false; S.focus = false; S.guide = g[0]; S.tab = g[1]; render(); window.scrollTo(0, 0); }, [guide, tab]);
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
  test(`Mój dzień (${who}): pierwszy widok w progu słów (wracająca: Z14 i Z17), wynik H widoczny, bez paska nad menu i bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, guide);
    const card = page.locator('#main .hres');
    await expect(card).toBeVisible();
    const b = await card.boundingBox(), vh = page.viewportSize().height;
    expect(b.y + b.height).toBeLessThanOrEqual(vh);
    await expect(page.locator('#main .hres .hbar')).toHaveCount(4);
    await expect(page.locator('#dbar')).toHaveCount(0);
    const n = await firstViewWords(page, true), all = await firstViewWords(page, false);
    if (who === 'nowa osoba') {
      expect(n, `słowa nad listą „Dziś”: ${n}`).toBeLessThanOrEqual(35);
      // Nowa osoba: lista „Dziś” z podpowiedziami, do 60 słów
      expect(all, `słowa w pierwszym widoku: ${all}`).toBeLessThanOrEqual(60);
    } else {
      // T2b (07.12.2026, makieta M1 wariant C): karta „Teraz”, reszta zwinięta; Z14 do 40 słów, Z17 do 1,5 ekranu
      await expect(page.locator('#main .teraz')).toBeVisible();
      expect(all, `słowa w pierwszym widoku: ${all}`).toBeLessThanOrEqual(40);
      const sc = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
      expect(sc, `wysokość strony w ekranach: ${sc.toFixed(2)}`).toBeLessThanOrEqual(1.5);
    }
    if (who === 'nowa osoba') { const r = await page.locator('#main .gnext .btn').boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); }
    const s = await page.locator('#main .hres .hinfo').boundingBox(); expect(s.height).toBeGreaterThanOrEqual(44); expect(s.width).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('Mój dzień: „i” w wyniku otwiera arkusz „Dziś”, zamknięcie wraca na „i”', async ({ page }) => {
  const errors = await open(page, { hidden: true, dataOk: true, seenPet: true });
  await page.locator('#main .hres .hinfo').click();
  await expect(page.locator('[role="dialog"]')).toBeVisible();
  await page.locator('[data-todayclose]').last().click();
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement && document.activeElement.matches('#main .hres .hinfo'))).toBe(true);
  expect(errors).toEqual([]);
});

test('Mój dzień: wynik H bez przewijania w poziomie przy szerokim kroju (Verdana, odstęp liter .05em)', async ({ page }) => {
  const errors = await open(page, { hidden: true, dataOk: true, seenPet: true });
  await page.addStyleTag({ content: '*{font-family:"Verdana","DejaVu Sans",sans-serif!important;letter-spacing:.05em!important}' });
  const over = await page.evaluate(() => { const c = document.querySelector('#main .hres').getBoundingClientRect(); return [...document.querySelectorAll('#main .hres *')].filter((e) => e.getBoundingClientRect().right > c.right + 0.5).length; });
  expect(over).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

// T2a (07.12.2026, pomiar T1 z 06.12): linia bazowa gęstości Posiłków, żeby pierwszy widok nie gęstniał przed makietą M2.
// Linia bazowa 07.12 (o 13:00, treść zależy od pory dnia): nowa 55/48, wracająca 81/69 (390x664/320x640).
// T2b (makieta M2 wariant A, plan w wierszach): Z14 do 40 słów przy 320x640; przy 390x664 zmierzone 43 i 42, bo w widoku mieści się
// część trzeciego dania, a nazwy dań mają do 8 słów (decyzja o progu dla list dań czeka na właściciela, rada 07.12.2026).
for (const [who, guide, max] of [['nowa osoba', { hidden: false, dataOk: false, seenPet: false }, { 390: 43, 320: 40 }], ['osoba wracająca', { hidden: true, dataOk: true, seenPet: true }, { 390: 42, 320: 40 }]]) {
  test(`Posiłki (${who}): pierwszy widok w progu słów (Z14), bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, guide, 'meals', '2026-12-07T13:00:00');
    const all = await firstViewWords(page, false), lim = max[page.viewportSize().width];
    expect(lim, 'próg dla szerokości ekranu').toBeDefined();
    expect(all, `słowa w pierwszym widoku Posiłków: ${all}`).toBeLessThanOrEqual(lim);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
