// Wynik dnia H (01.12.2026; dawniej pasek nad menu z 27.11.2026): na górze Posiłków i Mojego dnia zamiast tytułu, tytuł zostaje dla czytnika;
// kcal, makra, „i” i zwierzak jako cele dotyku co najmniej 44 px; przełączenie K1/K2 nie przesuwa liczby pod palcem (stabilny układ);
// przy 320 px bez przewijania w poziomie; arkusz „Dziś” zamyka Wstecz i oddaje fokus temu, co go otworzyło (gesty systemu); dotknięcie zwierzaka = pogłaskanie.
const { test, expect } = require('@playwright/test');

async function open(page, tab) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('about:blank');
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate((t) => { S.tab = t; S.lite = false; SHEET = false; render(); window.scrollTo(0, 0); }, tab || 'day');
  return errors;
}

for (const tab of ['meals', 'day']) {
  test(`wynik H na górze (${tab}): tytuł ukryty wizualnie, cele dotyku 44 px, bez przewijania w poziomie, pasek nad menu pusty`, async ({ page }) => {
    const errors = await open(page, tab);
    const h = page.locator('#main .hres');
    await expect(h).toBeVisible();
    const b = await h.boundingBox();
    // pierwszy element ekranu (nad nim tylko pasek scenariusza trybu pokazu)
    expect(await page.evaluate(() => document.querySelector('#main > :not(.note.demo)') === document.querySelector('#main .hres'))).toBe(true);
    await expect(page.locator('header h1')).toHaveText(tab === 'meals' ? 'Posiłki' : 'Mój dzień');
    expect((await page.locator('header').boundingBox()).height).toBeLessThanOrEqual(1);
    for (const sel of ['.hkc', '.hmac', '.hinfo', '.hpet']) { const r = await page.locator('#main .hres ' + sel).boundingBox(); expect(r.height, sel).toBeGreaterThanOrEqual(44); expect(r.width, sel).toBeGreaterThanOrEqual(44); }
    const i = await page.locator('#main .hres .hinfo').boundingBox();
    expect(Math.abs(i.x + i.width - (b.x + b.width))).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => { const d = document.querySelector('#main .hres'); return d.scrollWidth - d.clientWidth; })).toBeLessThanOrEqual(0);
    await expect(page.locator('#dbar')).toHaveCount(0); // stary pasek nad menu usunięty 02.12.2026
    expect(errors).toEqual([]);
  });
}

test('kcal: przełączenie na zjedzone z celu nie przesuwa liczby (stabilny układ); w Zdrowiu wyniku nie ma, tytuł widoczny', async ({ page }) => {
  const errors = await open(page, 'meals');
  await page.evaluate(() => { BAR_K2 = false; render(); });
  const k = page.locator('#main .hres [data-k2]');
  const a = await k.boundingBox();
  await k.click();
  await expect(page.locator('#main .hres [data-k2]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#main .hres [data-k2]')).toBeFocused();
  const c = await page.locator('#main .hres [data-k2]').boundingBox();
  expect(Math.abs(c.x - a.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(c.y - a.y)).toBeLessThanOrEqual(1);
  await page.evaluate(() => { S.tab = 'health'; render(); });
  await expect(page.locator('#main .hres')).toHaveCount(0);
  expect((await page.locator('header h1').boundingBox()).height).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

for (const [sel, name] of [['.hmac', 'makra'], ['.hinfo', '„i”']]) {
  test(`${name} otwierają „Dziś” z Pomocą; Wstecz zamyka i oddaje fokus na ${name}`, async ({ page }) => {
    const errors = await open(page, 'meals');
    const url = page.url();
    await page.locator('#main .hres ' + sel).click();
    await expect(page.locator('#sheet [role="dialog"] h2')).toHaveText('Dziś');
    await expect(page.locator('#sheet [role="dialog"] [data-tab="help"]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('#sheet [role="dialog"]')).toHaveCount(0);
    expect(page.url()).toBe(url);
    await expect(page.locator('#main .hres ' + sel)).toBeFocused();
    expect(errors).toEqual([]);
  });
}

test('Pomoc z arkusza „Dziś” zamyka arkusz i otwiera Pomoc', async ({ page }) => {
  const errors = await open(page, 'day');
  await page.locator('#main .hres .hinfo').click();
  await page.locator('#sheet [role="dialog"] [data-tab="help"]').click();
  await expect(page.locator('#sheet [role="dialog"]')).toHaveCount(0);
  await expect(page.locator('header h1')).toHaveText('Pomoc');
  expect(errors).toEqual([]);
});

test('plakietki NOWE nie nachodzą na liczby w wyniku', async ({ page }) => {
  const errors = await open(page, 'meals');
  await page.evaluate(() => { S.seenNew = {}; render(); });
  const hit = await page.evaluate(() => [...document.querySelectorAll('#main .hres .dbnew')].map((n) => { const r = n.getBoundingClientRect();
    return [...n.parentElement.querySelectorAll('b, .hbig')].some((t) => { const q = t.getBoundingClientRect(); return r.bottom > q.top + 1 && r.top < q.bottom - 1 && r.left < q.right - 1 && r.right > q.left + 1; }); }));
  expect(hit).toEqual([false, false]);
  expect(errors).toEqual([]);
});

test('zwierzak: dotknięcie to pogłaskanie (serduszko, zdanie dla czytnika), nastrój bez zmian', async ({ page }) => {
  const errors = await open(page, 'day');
  const mood = await page.evaluate(() => document.querySelector('#main .hres .pet').getAttribute('class'));
  await page.locator('#main .hres .hpet').click();
  await expect(page.locator('#main .hres .petfx')).toHaveCount(1);
  await expect(page.locator('#sr')).toHaveText(/cieszy/);
  expect(await page.evaluate(() => document.querySelector('#main .hres .pet').getAttribute('class').replace(/ react-pat/, ''))).toBe(mood.replace(/ react-pat/, ''));
  expect(errors).toEqual([]);
});

test('wynik H przy 320 px: długi opis („zjedzone z celu”) zostaje obok liczby, nie spada pod nią', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const errors = await open(page, 'meals');
  await page.evaluate(() => { BAR_K2 = true; render(); });
  const r = await page.evaluate(() => { const b = document.querySelector('#main .hres .hbig').getBoundingClientRect(), s = document.querySelector('#main .hres .hsub').getBoundingClientRect(); return { dl: s.left - b.right, dt: Math.abs(s.top - b.top) }; });
  expect(r.dl).toBeGreaterThanOrEqual(0);
  expect(r.dt).toBeLessThanOrEqual(16);
  expect(errors).toEqual([]);
});

test('Trening: wynik na górze, tydzień pod „Polecane”, zapis polecanego jednym dotknięciem, kafelki 44 px, suwak z punktami bez przewijania w poziomie', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const errors = await open(page, 'train');
  await page.evaluate(() => { const y = new Date(Date.now() - 864e5), k = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    S.days[k] = [...(S.days[k] || []), { kind: 't', label: 'Pływanie: kraul, wolno lub umiarkowanie', min: 40, gross: 400, net: 320 }]; S.days[todayKey()] = []; render(); window.scrollTo(0, 0); });
  await expect(page.locator('#main .trweek .hwd')).toHaveCount(7);
  expect(await page.evaluate(() => document.querySelector('#main > :not(.note.demo)') === document.querySelector('#main .hres'))).toBe(true);
  for (const b of await page.locator('#main .trtile, #main [data-trrec], #main [data-trmin], #main [data-trplan]').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.width).toBeGreaterThanOrEqual(44); }
  await page.locator('[data-trrec="1"]').click();
  await expect.poll(() => page.evaluate(() => (S.days[todayKey()] || []).filter((e) => e.kind === 't').length)).toBe(1);
  const m = await page.evaluate(() => String(S.days[todayKey()][0].min));
  await expect(page.locator('#main .hres .hbig')).toHaveText(m);
  await expect(page.locator('#main .wp-ticks span')).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
