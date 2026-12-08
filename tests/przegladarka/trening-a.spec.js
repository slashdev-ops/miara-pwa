// Trening wariant A (makieta miara-trening-zegarek.html, wybór 08.12.2026): karta pod wynikiem, od 08.12 „Polecane na cel” (makieta miara-trening-polecane.html P3),
// tydzień z obrysem planu i znakiem sauny, „Sauna” zwinięta jak joga; cele dotyku 44 px, bez przewijania w poziomie.
const { test, expect } = require('@playwright/test');

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.clock.install({ time: new Date('2026-12-08T13:00:00') }); // wtorek: w planie pływanie 20 min i sauna
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate(() => { SHEET = false; S.lite = false; S.focus = false; S.tab = 'train'; S.sex = 'K'; S.days[todayKey()] = []; render(); window.scrollTo(0, 0); });
  return errors;
}
const noScrollX = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('Polecane: plan dnia pierwszy pod wynikiem, bez pustego pasa nad kartą, Zapisz z planu jednym dotknięciem, potem ✓; tydzień z planem pod listą', async ({ page }) => {
  const errors = await open(page);
  const log = page.locator('#main .trrep');
  await expect(log.locator('h2')).toHaveText('Polecane na redukcję');
  // ciaśniej: od dołu wyniku do pierwszego wiersza najwyżej 40 px (wcześniej nagłówek karty brał 40 px marginesu z reguły #main h2)
  expect(await page.evaluate(() => document.querySelector('#main .trrec').getBoundingClientRect().top - document.querySelector('#main .hres').getBoundingClientRect().bottom)).toBeLessThanOrEqual(40);
  expect(await page.evaluate(() => { const r = document.querySelector('#main .hres'); let n = r.nextElementSibling; while (n && n.matches('.note.demo')) n = n.nextElementSibling; return n && n.classList.contains('trrep'); })).toBe(true);
  await expect(log.locator('.trrow').first()).toContainText('Pływanie, kraul');
  await expect(log.locator('.trrow').first()).toContainText('w planie na dziś, potem sauna');
  await expect(log.locator('.trrow').first().locator('[data-trmin]')).toHaveText('20 min');
  for (const b of await page.locator('#main .trrep button').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.width).toBeGreaterThanOrEqual(44); }
  const w = page.locator('#main .trweek');
  await expect(w.locator('.hwd')).toHaveCount(7);
  await expect(w.locator('.hpl')).toHaveCount(6);
  await expect(w.locator('.hsa')).toHaveCount(3);
  await expect(w.locator('.hwn')).toContainText('z 160 min (start: połowa czasu)');
  expect(await noScrollX(page)).toBeLessThanOrEqual(0);
  await page.locator('#main [data-trplan]').click();
  await expect(page.locator('#main .hres .hbig')).toHaveText('20');
  await expect(log.locator('.trok')).toHaveCount(1);
  await expect(page.locator('#main [data-trplan]')).toHaveCount(0);
  expect(await page.evaluate(() => S.days[todayKey()].at(-1).label)).toBe('Pływanie: kraul, średnio');
  expect(errors).toEqual([]);
});

test('Sauna: Pokaż rozwija zasady z fokusem na Zwiń, zapis 15 min nie zmienia minut ruchu, znak sauny we wtorek pełny', async ({ page }) => {
  const errors = await open(page);
  const row = page.locator('#main section[aria-label="Sauna"]');
  await expect(row).toContainText('10-20 min, nie po siłowni');
  await row.locator('[data-saopen="1"]').click();
  await expect(page.locator('#main [data-saopen="0"]')).toBeFocused();
  await expect(page.locator('#main .trsauna')).toContainText('W ciąży: najpierw zapytaj lekarza');
  for (const b of await page.locator('#main .trsauna button').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); }
  expect(await noScrollX(page)).toBeLessThanOrEqual(0);
  await page.locator('#main [data-sauna]').click();
  expect(await page.evaluate(() => S.days[todayKey()].map((e) => [e.label, e.min, e.net, e.sauna]))).toEqual([['Sauna', 15, 0, 1]]);
  await expect(page.locator('#main .hres .hbig')).toHaveText('Dziś');
  await expect(page.locator('#main .trweek .hsa.on')).toHaveCount(1);
  await page.locator('#main [data-saopen="0"]').click();
  expect(errors).toEqual([]);
});

test('Plan tygodnia: przełącznik w „Więcej ustawień” wyłącza plan w Treningu (bez wiersza planu i obrysu), włączenie przywraca', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { S.tab = 'set'; OPEN_F.add('set_more'); render(); });
  const sw = page.locator('#trPlan');
  await expect(sw).toBeChecked();
  await sw.click();
  await expect.poll(() => page.evaluate(() => S.trPlan)).toBe(false);
  await page.evaluate(() => { S.tab = 'train'; render(); window.scrollTo(0, 0); });
  await expect(page.locator('#main [data-trplan]')).toHaveCount(0);
  await expect(page.locator('#main .trweek .hpl')).toHaveCount(0);
  await expect(page.locator('#main .trweek .hwn')).toContainText('W tym tygodniu');
  expect(await noScrollX(page)).toBeLessThanOrEqual(0);
  await page.evaluate(() => { S.tab = 'set'; render(); });
  await page.locator('#trPlan').click();
  await page.evaluate(() => { S.tab = 'train'; render(); });
  await expect(page.locator('#main [data-trplan]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Polecane: „N min ⌄” otwiera − / + w zasięgu kciuka, fokus zostaje, Zapisz zapisuje wybrany czas; 320 px bez przewijania w poziomie', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const errors = await open(page);
  const log = page.locator('#main .trrep');
  await expect(log.locator('.trrec')).toHaveCount(3);
  const t = log.locator('[data-trmin="1"]'), m0 = parseInt(await t.innerText(), 10);
  await t.click();
  await expect(log.locator('.trmenu')).toHaveCount(1);
  await expect(t).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => document.activeElement && document.activeElement.dataset.trmin)).toBe('1');
  await log.locator('[data-trstep="1"][data-by="5"]').click();
  await expect(log.locator('.trsave')).toHaveText(`Zapisz ${m0 + 5} min`);
  for (const b of await page.locator('#main .trrep button').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.width).toBeGreaterThanOrEqual(44); }
  expect(await noScrollX(page)).toBeLessThanOrEqual(0);
  const box = await log.locator('.trmenu').boundingBox(); expect(box.x + box.width).toBeLessThanOrEqual(320);
  await log.locator('.trsave').click();
  await expect(log.locator('.trmenu')).toHaveCount(0);
  expect(await page.evaluate(() => S.days[todayKey()].at(-1).min)).toBe(m0 + 5);
  expect(errors).toEqual([]);
});
