// Mój dzień przestronny:
// Limit słów pierwszego widoku: nad listą „Dziś” do 35 słów, cały pierwszy widok do 60 (cel 40; nowa osoba z paskiem następnego kroku i osoba wracająca), karta wyniku z pierścieniami widoczna
// bez przewijania, bez paska nad menu w Moim dniu (scalone elementy), bez przewijania w poziomie, cele dotyku Szczegóły i przycisku kroku co najmniej 44 px.
const { test, expect, OSOBA_NOWA, OSOBA_WRACAJACA } = require('./pomocnicze');

for (const [who, guide] of [['nowa osoba', OSOBA_NOWA], ['osoba wracająca', OSOBA_WRACAJACA]]) {
  test(`Mój dzień (${who}): pierwszy widok w progu słów (wracająca: limit słów pierwszego widoku i dzień w 1,5 ekranu), wynik H widoczny, bez paska nad menu i bez przewijania w poziomie`, async ({ miara, page }) => {
    await miara.otworz({ guide, tab: 'day' });
    const nowa = who === 'nowa osoba', card = page.locator(nowa ? '#main .hres' : '#dz_plan');
    await expect(card).toBeVisible();
    const b = await card.boundingBox(), vh = page.viewportSize().height;
    expect(b.y + b.height).toBeLessThanOrEqual(vh);
    if (nowa) await expect(page.locator('#main .hres .hbar')).toHaveCount(4);
    await expect(page.locator('#dbar')).toHaveCount(0);
    const n = await miara.slowa('Dziś:'), all = await miara.slowa();
    if (who === 'nowa osoba') {
      expect(n, `słowa nad listą „Dziś”: ${n}`).toBeLessThanOrEqual(35);
      // Nowa osoba: lista „Dziś” z podpowiedziami, do 60 słów
      expect(all, `słowa w pierwszym widoku: ${all}`).toBeLessThanOrEqual(60);
    } else {
      // Kafle dnia, reszta zwinięta; do 40 słów, do 1,5 ekranu
      expect(all, `słowa w pierwszym widoku: ${all}`).toBeLessThanOrEqual(40);
      const sc = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
      expect(sc, `wysokość strony w ekranach: ${sc.toFixed(2)}`).toBeLessThanOrEqual(1.5);
    }
    if (who === 'nowa osoba') { const r = await page.locator('#main .gnext .btn').boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); }
    const s = await page.locator(nowa ? '#main .hres .hinfo' : '#main .dz-k').boundingBox(); expect(s.height).toBeGreaterThanOrEqual(44); expect(s.width).toBeGreaterThanOrEqual(44);
    expect(await miara.bezPoziomego()).toBe(true);
  });
}

test('Mój dzień: kalorie otwierają arkusz „Dziś”, zamknięcie wraca na kalorie', async ({ miara, page }) => {
  await miara.otworz({ tab: 'day' });
  await page.locator('#main .dz-k').click();
  await expect(page.locator('[role="dialog"]')).toBeVisible();
  await page.locator('[data-todayclose]').last().click();
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement && document.activeElement.matches('#main .dz-k'))).toBe(true);
});

test('Mój dzień: kafle bez przewijania w poziomie przy szerokim kroju (Verdana, odstęp liter .05em)', async ({ miara, page }) => {
  await miara.otworz({ tab: 'day' });
  await page.addStyleTag({ content: '*{font-family:"Verdana","DejaVu Sans",sans-serif!important;letter-spacing:.05em!important}' });
  const over = await page.evaluate(() => { const c = document.querySelector('#main .dzk').getBoundingClientRect(); return [...document.querySelectorAll('#main .dzk *')].filter((e) => e.getBoundingClientRect().right > c.right + 0.5).length; });
  expect(over).toBe(0);
  // wielka liczba nie wchodzi na pierścień kalorii, a wartość nie łamie się w środku słowa
  const zle = await page.evaluate(() => {
    const R = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r; }, t = R(document.querySelector('.dz-t')).getBoundingClientRect(), k = document.querySelector('.dz-k').getBoundingClientRect(), L = [];
    if (t.right > k.left + 1 && t.bottom > k.top) L.push('liczba na pierścieniu');
    for (const b of document.querySelectorAll('.dz-m b')) for (const m of b.textContent.matchAll(/\p{L}+/gu)) { const r = document.createRange(); r.setStart(b.firstChild, m.index); r.setEnd(b.firstChild, m.index + m[0].length); if (r.getClientRects().length > 1) L.push(b.textContent); }
    return L;
  });
  expect(zle).toEqual([]);
  // żaden przycisk nie ucina napisu
  expect(await page.evaluate(() => [...document.querySelectorAll('#main .dzk :is(.btn, .dz-s button, .dz-m b, .dz-a b)')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map((e) => e.textContent))).toEqual([]);
  expect(await miara.bezPoziomego()).toBe(true);
});

// Linia bazowa gęstości Posiłków, żeby pierwszy widok nie gęstniał.
// Linia bazowa 07.12 (o 13:00, treść zależy od pory dnia): nowa 55/48, wracająca 81/69 (390x664/320x640).
// Do 40 słów przy 320x640; przy 390x664 zmierzone 43 i 42, bo w widoku mieści się
// część trzeciego dania, a nazwy dań mają do 8 słów.
for (const [who, guide, max] of [['nowa osoba', OSOBA_NOWA, { 390: 43, 320: 40 }], ['osoba wracająca', OSOBA_WRACAJACA, { 390: 42, 320: 40 }]]) {
  test(`Posiłki (${who}): pierwszy widok w progu słów (limit słów pierwszego widoku), bez przewijania w poziomie`, async ({ miara, page }) => {
    await miara.otworz({ guide, tab: 'meals', czas: '2026-12-07T13:00:00' }); // stały zegar: treść Posiłków zależy od pory dnia
    const all = await miara.slowa(), lim = max[page.viewportSize().width];
    expect(lim, 'próg dla szerokości ekranu').toBeDefined();
    expect(all, `słowa w pierwszym widoku Posiłków: ${all}`).toBeLessThanOrEqual(lim);
    expect(await miara.bezPoziomego()).toBe(true);
  });
}
