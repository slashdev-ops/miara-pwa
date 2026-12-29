// Przestrzeń: równe odstępy (8, 16, 24, 40 px), nagłówki sekcji zwykłymi literami, najwyżej jeden znak NOWE na ekranie,
// pełny kolor tylko przy polecanym daniu i pierwszej propozycji ruchu, „Zaczynam” nad listą ćwiczeń.
const { test, expect } = require('./pomocnicze');

const EKRANY = ['day', 'meals', 'train', 'health', 'set', 'help'];
const CZAS = '2026-12-08T13:00:00';
// tło przycisku: przezroczyste albo wypełnione
const pelny = (l) => l.evaluate((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)');

for (const tab of EKRANY) {
  test(`${tab}: nagłówki 20 px zwykłymi literami, najwyżej jeden znak NOWE, cele 44 px, bez przewijania w bok`, async ({ miara, page }) => {
    await miara.otworz({ tab, czas: CZAS, stan: { seenNew: {} } });
    const h = await page.evaluate(() => [...document.querySelectorAll('#main h2')].filter((x) => x.getBoundingClientRect().height && !x.closest('.celg')).map((x) => { const s = getComputedStyle(x); return [x.textContent.slice(0, 20), s.fontSize, s.textTransform]; }));
    for (const [t, fs, tt] of h) { expect(fs, t).toBe('20px'); expect(tt, t).toBe('none'); }
    expect(await page.locator('#main .nowe:visible').count()).toBeLessThanOrEqual(1);
    expect(await page.locator('#main .hres .nowe').count()).toBe(0);
    const male = await page.evaluate(() => [...document.querySelectorAll('#main button, #main summary')].filter((e) => e.offsetHeight && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.slice(0, 30)));
    expect(male).toEqual([]);
    expect(await miara.bezPoziomego()).toBe(true);
  });
}

test('Posiłki: wąski „Zjem”, wypełniony tylko przy polecanym', async ({ miara, page }) => {
  await miara.otworz({ tab: 'meals', czas: CZAS, stan: { days: {} } });
  const w = page.locator('#main .prow.slim'), n = await w.count();
  expect(n).toBeGreaterThan(1);
  await expect(page.locator('#main .prow.slim.pol')).toHaveCount(1);
  await expect(page.locator('#main .prow.slim.pol')).toContainText('polecane teraz');
  for (let i = 0; i < n; i++) {
    const b = w.nth(i).locator('[data-ab]');
    expect((await b.boundingBox()).width).toBeLessThanOrEqual(100);
    expect(await pelny(b)).toBe(await w.nth(i).evaluate((e) => e.classList.contains('pol')));
  }
});

test('Posiłki: po zapisie napis w osobnym wierszu pod daniem i nieucięty, „Cofnij” przywraca wąski przycisk', async ({ miara, page }) => {
  await miara.otworz({ tab: 'meals', czas: CZAS, stan: { days: {} } });
  await page.clock.pauseAt(new Date('2026-12-08T13:01:00')); // okno „Cofnij” liczy się w stałym zegarze; minuta zapasu na wczytanie strony
  const w = page.locator('#main .prow.slim');
  const id = await w.first().locator('[data-ab]').getAttribute('data-ab'), row = page.locator('#main .prow.slim', { has: page.locator(`[data-ab="${id}"]`) }), b = row.locator('[data-ab]');
  const wiersz = async (napis) => {
    await expect(b.locator('.act-l')).toHaveText(napis);
    const p = await row.locator('.pmain').boundingBox(), q = await b.boundingBox();
    expect(q.y, 'przycisk pod opisem dania').toBeGreaterThanOrEqual(p.y + p.height);
    expect(q.height).toBeGreaterThanOrEqual(44);
    expect(await b.locator('.act-l').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    expect(await miara.bezPoziomego()).toBe(true);
  };
  const przed = await b.boundingBox();
  await b.click();
  await wiersz('✓ Zjedzone · Cofnij');
  expect(Math.abs((await b.boundingBox()).y - przed.y), 'przycisk zostaje pod palcem').toBeLessThanOrEqual(1);
  await page.clock.runFor(1000);
  await b.click();
  await expect(b.locator('.act-l')).toHaveText('Zjem');
  expect((await b.boundingBox()).width).toBeLessThanOrEqual(100);
  await page.clock.runFor(1000);
  await b.click();
  await page.clock.runFor(5100);
  await wiersz('Zjem jeszcze raz');
});

test('Posiłki: składniki zwykłym tekstem z przecinkami, makra bez tła', async ({ miara, page }) => {
  await miara.otworz({ tab: 'meals', czas: CZAS });
  const tla = await page.evaluate(() => [...document.querySelectorAll('#main .gl span, #main .mnum .mc')].filter((e) => e.offsetHeight).map((e) => getComputedStyle(e).backgroundColor));
  expect(tla.length).toBeGreaterThan(0);
  expect([...new Set(tla)]).toEqual(['rgba(0, 0, 0, 0)']);
  const po = await page.evaluate(() => { const g = [...document.querySelectorAll('#main .gl')].find((x) => x.offsetHeight && x.children.length > 1); return [...g.children].map((s) => getComputedStyle(s, '::after').content); });
  expect(po[0]).toContain(','); expect(po.at(-1)).toBe('none');
});

test('Trening: „Zaczynam” nad listą i w górnej połowie ekranu, uwaga o pierwszym razie jedna, mocny przycisk tylko przy pierwszej propozycji', async ({ miara, page }) => {
  await miara.otworz({ tab: 'train', czas: CZAS, szer: page.viewportSize().width, wys: 844 });
  const go = await page.locator('#main .gymgo .btn').boundingBox(), r = await page.locator('#main .gymrow').first().boundingBox();
  expect(go.y + go.height).toBeLessThanOrEqual(r.y);
  expect(go.y + go.height).toBeLessThanOrEqual(422);
  const t = await page.locator('#main .gym').innerText();
  expect((t.match(/dobierz ciężar/g) || []).length).toBe(1);
  expect(t).not.toContain('pierwszy raz');
  const p = page.locator('#main .trrep .trrec .trs1'), n = await p.count();
  expect(n).toBeGreaterThan(1);
  for (let i = 0; i < n; i++) expect(await pelny(p.nth(i)), `propozycja ${i + 1}`).toBe(i === 0);
});

test('Ustawienia: „ostatni pomiar” pod liczbą talii, nie pod przyciskami − i +, także z przyciskami po lewej', async ({ miara, page }) => {
  await miara.otworz({ tab: 'set', czas: CZAS });
  for (const lewa of [false, true]) {
    await page.evaluate((l) => { S.pmLeft = l; render(); }, lewa);
    const r = page.locator('#main .wp-r[data-row="waist"]').first(), sub = r.locator('.wp-sub');
    await expect(sub).toHaveText('ostatni pomiar');
    const s = await sub.boundingBox(), v = await r.locator('.wp-val').boundingBox(), k = await r.locator('.wp-pm').boundingBox();
    expect(s.x + s.width <= k.x + 1 || s.x >= k.x + k.width - 1, 'dopisek poza przyciskami').toBe(true);
    expect(s.y).toBeGreaterThanOrEqual(v.y + v.height / 2);
    expect(Math.abs(s.x + s.width - (v.x + v.width - 8)), 'prawa krawędź liczby').toBeLessThanOrEqual(2);
  }
});

test('Zdrowie i Ustawienia: „Dlaczego?” jako odnośnik bez ramki, otwiera wyjaśnienie', async ({ miara, page }) => {
  await miara.otworz({ tab: 'set', czas: CZAS });
  const d = page.locator('#main details[data-fold^="why_"]').first(), s = d.locator('> summary');
  expect(await d.evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe('0px');
  expect(await s.evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('underline');
  await s.click();
  await expect(d).toHaveAttribute('open', '');
});
