// Joga i rozciąganie w Treningu (02.12.2026): rysunek pozycji silnikiem postaci z „Twojej sylwetki” (grupa .fb z sylwetka.js),
// dźwięk w jednym wierszu także przy 320 px (etykiety w jednej linii), cele dotyku 44 px, bez przewijania w poziomie, sesja do końca zapisuje minuty bez kcal.
const { test, expect } = require('@playwright/test');

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate(() => { SHEET = false; S.lite = false; S.focus = false; S.tab = 'train'; YOGA_UI.open = true; YOGA_UI.mu = 'cisza'; YOGA_UI.prog = 'rpo'; render(); window.scrollTo(0, 0); });
  return errors;
}

test('joga: programy jako wiersze, dźwięk w jednym wierszu, cele 44 px, bez przewijania w poziomie', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const errors = await open(page);
  const tops = await page.locator('#main .yseg button').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  expect(await page.locator('#main .yseg button').evaluateAll((b) => b.filter((x) => x.scrollWidth > x.clientWidth + 1).length)).toBe(0);
  for (const b of await page.locator('#main .yoga button').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('joga: sesja rysuje pozycję silnikiem sylwetki, Dalej prowadzi do końca, zapis minut bez kcal i Cofnij', async ({ page }) => {
  const errors = await open(page);
  const n0 = await page.evaluate(() => (S.days[todayKey()] || []).length);
  await page.locator('#main [data-ygo]').click();
  await expect(page.locator('#main [data-yoga="step"]')).toBeVisible();
  await expect(page.locator('#main #yfig .fb')).toHaveCount(1);
  await expect(page.locator('#yoga_h')).toBeFocused();
  const steps = await page.evaluate(() => YOGA.prog.rpo.seq.length);
  for (let i = 0; i < steps; i++) await page.locator('#main [data-ynext]').click();
  await expect(page.locator('#main [data-yoga="step"]')).toHaveCount(0);
  const e = await page.evaluate(() => (S.days[todayKey()] || []).at(-1));
  expect(await page.evaluate(() => (S.days[todayKey()] || []).length)).toBe(n0 + 1);
  expect([e.yoga, e.gross, e.net, e.min >= 3]).toEqual([1, 0, 0, true]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('joga: licznik odlicza i sam przechodzi do następnej pozycji; Przerwij nic nie zapisuje', async ({ page }) => {
  const errors = await open(page);
  // Zegar zatrzymany: liczy się tylko czas przesunięty w teście (płynący zegar pod obciążeniem przeskakiwał do pozycji 3, odtworzone 03.12.2026 jak w stoper.spec.js)
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 10000));
  const n0 = await page.evaluate(() => (S.days[todayKey()] || []).length);
  await page.locator('#main [data-ygo]').click();
  await expect(page.locator('#main .yoga-step > p.small').first()).toContainText('1 z ');
  await page.clock.runFor(21000);
  await expect(page.locator('#main .yoga-step > p.small').first()).toContainText('2 z '); // pierwsze dwie pozycje to ta sama nazwa (lewa i prawa strona)
  await page.locator('#main [data-yexit]').click();
  await expect(page.locator('#main [data-yoga="step"]')).toHaveCount(0);
  expect(await page.evaluate(() => (S.days[todayKey()] || []).length)).toBe(n0);
  expect(errors).toEqual([]);
});

test('joga: obrót głowy rysowany z przodu (grupa yfr w rysunku, bez postaci z boku), postać mieści się w rysunku', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { YOGA_UI.prog = 'rsz'; render(); });
  await page.locator('#main [data-ygo]').click();
  const id = await page.evaluate(() => YOGA.prog.rsz.seq[YOGA_UI.i][0]);
  expect(await page.evaluate((i) => !!YOGA.fig[YOGA.pose[i].fig].fr, id)).toBe(true);
  await expect(page.locator('#main #yfig .yfr')).toHaveCount(1);
  await expect(page.locator('#main #yfig .fb')).toHaveCount(0);
  const [f, g] = await page.evaluate(() => { const s = document.getElementById('yfig').getBoundingClientRect(), b = document.querySelector('#yfig .yfr').getBoundingClientRect(); return [[s.left, s.top, s.right, s.bottom], [b.left, b.top, b.right, b.bottom]]; });
  expect(g[0] >= f[0] - 1 && g[1] >= f[1] - 1 && g[2] <= f[2] + 1 && g[3] <= f[3] + 1).toBe(true);
  expect(errors).toEqual([]);
});

test('joga: każda pozycja z przodu (kobieta i mężczyzna) mieści się w rysunku', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { YOGA_UI.prog = 'rsz'; render(); });
  await page.locator('#main [data-ygo]').click();
  const out = await page.evaluate(() => { const svg = document.getElementById('yfig'), r = svg.getBoundingClientRect(), bad = [];
    for (const g of ['k', 'm']) for (const [id, f] of Object.entries(YOGA.fig)) { if (!f.fr) continue; svg.innerHTML = yogaFront(f.p, g); const q = svg.querySelector('.yfr').getBoundingClientRect();
      if (q.left < r.left - 1 || q.top < r.top - 1 || q.right > r.right + 1 || q.bottom > r.bottom + 1) bad.push(g + ':' + id); }
    return bad; });
  expect(out).toEqual([]);
  expect(errors).toEqual([]);
});
