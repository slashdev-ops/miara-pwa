// Wariant D „Kompozycja” w Moim dniu (makieta miara-plasko.html, wybór 02.12.2026): jedno tło, bez kart i pasów sekcji,
// nagłówki sekcji małymi wersalikami (prawdziwe h2), wynik dnia bez karty z poświatą, „Stan dziś” bez zielonego pasa,
// ostrzeżenia z kreską zamiast bloku tła, „Boli mnie głowa” jako wiersz listy. Trening, Zdrowie, Ustawienia i Pomoc od 02.12.2026 (wdrożenie ekran po ekranie zakończone).
const { test, expect } = require('@playwright/test');

async function open(page, tab, scheme) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.emulateMedia({ colorScheme: scheme });
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate((t) => { SHEET = false; S.lite = false; S.focus = false; S.tab = t; render(); window.scrollTo(0, 0); }, tab);
  return errors;
}
// Szerokie elementy z własnym tłem innym niż tło strony (poza przyciskami, polami, paskami i paskiem trybu pokazu)
const surfaces = (page) => page.evaluate(() => {
  const bg = getComputedStyle(document.body).backgroundColor, W = document.getElementById('main').getBoundingClientRect().width, out = [];
  for (const el of document.querySelectorAll('#main *')) {
    if (el.closest('button, input, select, textarea, summary, .note.demo, .hbar, .bar, .track, svg, .petfx, .chips, [role="dialog"]')) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!r.width || r.width < W * 0.5 || s.backgroundColor === 'rgba(0, 0, 0, 0)' || s.backgroundColor === bg) continue;
    out.push(`${el.tagName}.${el.className}|${s.backgroundColor}`);
  }
  return out;
});

for (const scheme of ['dark', 'light']) {
  test(`Posiłki D (${scheme}): jedno tło, karty dań jako wiersze bez tła, nagłówki wersalikami, bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, 'meals', scheme);
    expect(await surfaces(page)).toEqual([]);
    const h = await page.evaluate(() => [...document.querySelectorAll('#main h2')].filter((x) => x.getBoundingClientRect().height).map((x) => [getComputedStyle(x).fontSize, getComputedStyle(x).textTransform]));
    expect(h.length).toBeGreaterThan(0);
    h.forEach(([fs, tt]) => { expect(fs).toBe('12px'); expect(tt).toBe('uppercase'); });
    const m = await page.locator('#main article.meal').first().evaluate((e) => { const s = getComputedStyle(e); return [s.borderTopLeftRadius, s.borderTopWidth]; });
    expect(m[0]).toBe('0px'); expect(m[1]).toBe('1px');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
  test(`Mój dzień D (${scheme}): jedno tło bez kart sekcji, nagłówki wersalikami, Boli mnie głowa jako wiersz, bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, 'day', scheme);
    await page.evaluate(() => document.querySelectorAll('#main details.fold').forEach((d) => { d.open = true; }));
    expect(await surfaces(page)).toEqual([]);
    const h = await page.evaluate(() => [...document.querySelectorAll('#main h2')].filter((x) => x.getBoundingClientRect().height).map((x) => { const s = getComputedStyle(x); return [s.fontSize, s.textTransform]; }));
    expect(h.length).toBeGreaterThan(0);
    h.forEach(([fs, tt]) => { expect(fs).toBe('12px'); expect(tt).toBe('uppercase'); });
    const p = await page.locator('#main .painrow [data-pain="today"]').boundingBox(), mw = (await page.locator('#main').boundingBox()).width;
    expect(p.height).toBeGreaterThanOrEqual(44);
    expect(p.width).toBeGreaterThanOrEqual(mw - 48);
    expect(await page.locator('#main .painrow [data-pain="today"]').evaluate((e) => getComputedStyle(e).borderTopLeftRadius)).toBe('0px');
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('#main .hres')).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
  test(`Trening D (${scheme}): jedno tło, rozgrzewka, joga, stoper i wynik treningu bez kart, nagłówki wersalikami, bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, 'train', scheme);
    expect(await surfaces(page)).toEqual([]);
    const h = await page.evaluate(() => [...document.querySelectorAll('#main h2')].filter((x) => x.getBoundingClientRect().height).map((x) => { const s = getComputedStyle(x); return [s.fontSize, s.textTransform]; }));
    expect(h.length).toBeGreaterThan(0);
    h.forEach(([fs, tt]) => { expect(fs).toBe('12px'); expect(tt).toBe('uppercase'); });
    for (const sel of ['#main .hres', '#main .readout', '#main .trsw', '#main .yoga', '#main .warm']) {
      const el = page.locator(sel).first();
      if (await el.count()) expect(await el.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    }
    // nagłówki sekcji (Zapisz trening, Tydzień, Inny trening) przy tej samej krawędzi treści, żadna sekcja nie przylega do brzegu ekranu
    const lefts = await page.evaluate(() => [...document.querySelectorAll('#main h2')].filter((x) => x.getBoundingClientRect().height).map((x) => Math.round(x.getBoundingClientRect().left)));
    expect(lefts.length).toBeGreaterThan(1);
    expect(Math.max(...lefts) - Math.min(...lefts)).toBeLessThanOrEqual(1);
    expect(Math.min(...lefts)).toBeGreaterThanOrEqual(16);
    const ink = await page.evaluate(() => getComputedStyle(document.body).color);
    expect(await page.locator('#main .readout .big').evaluate((e) => getComputedStyle(e).color)).toBe(ink);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
  test(`Zdrowie D (${scheme}): jedno tło bez kart sekcji, nagłówki wersalikami przy jednej krawędzi, bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, 'health', scheme);
    await page.evaluate(() => document.querySelectorAll('#main details.fold').forEach((d) => { d.open = true; }));
    expect(await surfaces(page)).toEqual([]);
    const h = await page.evaluate(() => [...document.querySelectorAll('#main h2')].filter((x) => x.getBoundingClientRect().height).map((x) => { const s = getComputedStyle(x); return [s.fontSize, s.textTransform, Math.round(x.getBoundingClientRect().left)]; }));
    expect(h.length).toBeGreaterThan(0);
    h.forEach(([fs, tt]) => { expect(fs).toBe('12px'); expect(tt).toBe('uppercase'); });
    const lefts = h.map((x) => x[2]);
    expect(Math.max(...lefts) - Math.min(...lefts)).toBeLessThanOrEqual(1);
    expect(Math.min(...lefts)).toBeGreaterThanOrEqual(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
  test(`Ustawienia D (${scheme}): jedno tło bez kart sekcji, nagłówki wersalikami przy jednej krawędzi, bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, 'set', scheme);
    await page.evaluate(() => document.querySelectorAll('#main details.fold').forEach((d) => { d.open = true; }));
    expect(await surfaces(page)).toEqual([]);
    const h = await page.evaluate(() => [...document.querySelectorAll('#main h2')].filter((x) => x.getBoundingClientRect().height).map((x) => { const s = getComputedStyle(x); return [s.fontSize, s.textTransform, Math.round(x.getBoundingClientRect().left)]; }));
    expect(h.length).toBeGreaterThan(0);
    h.forEach(([fs, tt]) => { expect(fs).toBe('12px'); expect(tt).toBe('uppercase'); });
    const lefts = h.map((x) => x[2]);
    expect(Math.max(...lefts) - Math.min(...lefts)).toBeLessThanOrEqual(1);
    expect(Math.min(...lefts)).toBeGreaterThanOrEqual(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
  test(`Pomoc D (${scheme}): jedno tło bez kart sekcji, nagłówki wersalikami przy jednej krawędzi, bez przewijania w poziomie`, async ({ page }) => {
    const errors = await open(page, 'help', scheme);
    await page.evaluate(() => document.querySelectorAll('#main details').forEach((d) => { d.open = true; }));
    expect(await surfaces(page)).toEqual([]);
    const h = await page.evaluate(() => [...document.querySelectorAll('#main h2')].filter((x) => x.getBoundingClientRect().height).map((x) => { const s = getComputedStyle(x); return [s.fontSize, s.textTransform, Math.round(x.getBoundingClientRect().left)]; }));
    expect(h.length).toBeGreaterThan(0);
    h.forEach(([fs, tt]) => { expect(fs).toBe('12px'); expect(tt).toBe('uppercase'); });
    const lefts = h.map((x) => x[2]);
    expect(Math.max(...lefts) - Math.min(...lefts)).toBeLessThanOrEqual(1);
    expect(Math.min(...lefts)).toBeGreaterThanOrEqual(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
