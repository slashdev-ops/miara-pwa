// Cel sylwetki: ekran z Ustawień, model 3D na żądanie, tekst i liczby także bez sieci i bez WebGL.
// Cele dotyku 44 px, bez przewijania w bok (320 i 390 px), fokus po wejściu i powrocie (WCAG 2.4.3), „Bez ruchu” bez animacji.
const { test, expect } = require('./pomocnicze');

const OSOBA = { sex: 'K', cm: '168', kg: '78', age: '40', goal: '70', mode: 'redukcja', goalWay: 'proc', ciaza: false, lip: false, still: false, pet: null, prof: { cond: {}, pill: '' }, days: {},
  touched: { kg: true, cm: true, age: true, goal: true }, meas: { '2026-12-01': { waist: '86', hip: '104' } } };
const MODEL = /cialo[\w-]*\.js/;
async function ustawienia(miara, stan, o) { await miara.otworz({ hash: '', gotowe: () => typeof render === 'function' && typeof S === 'object', tab: 'set', stan: { onb: true, ...OSOBA, ...stan }, ...o }); }
const wejdz = (page) => page.locator('#celrow').click();
const gotowe = (page) => expect(page.locator('#celu')).toBeVisible({ timeout: 15000 });
// Kolorowe piksele na rysunku: pusty rysunek ma ich zero
const piksele = (page) => page.evaluate(() => {
  CEL_UI.sc.B.draw(); const c = document.createElement('canvas'), s = document.querySelector('#celsc canvas'); c.width = 60; c.height = 90;
  const x = c.getContext('2d'); x.drawImage(s, 0, 0, 60, 90); return x.getImageData(0, 0, 60, 90).data.filter((v, i) => i % 4 === 3 && v > 100).length;
});
async function uklad(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // Jeden pomiar w stronie zamiast osobnego dla każdego przycisku: WebKit bez karty graficznej odpowiada wolno
  expect(await page.evaluate(() => [...document.querySelectorAll('#main button, #celu')].map((b) => [b.textContent, b.getBoundingClientRect().height]).filter(([, h]) => h > 0 && h < 44))).toEqual([]);
}

for (const szer of [320, 390]) {
  test(`${szer} px: wejście, model na żądanie, każdy wybór i powrót`, async ({ miara, page }) => {
    test.slow(); // 12 wyborów z rysowaniem 3D
    const pobrane = []; page.on('request', (r) => { if (MODEL.test(r.url())) pobrane.push(r.url()); });
    await ustawienia(miara, { still: true }, { szer }); // bez animacji: rysowanie bez karty graficznej jest wolne
    expect(pobrane).toEqual([]);
    await wejdz(page);
    await expect(page.locator('#cel_h')).toBeFocused();
    await expect(page.locator('#main')).toContainText('Talia poniżej 84 cm');
    await gotowe(page);
    expect(new Set(pobrane).size).toBe(4);
    expect(await piksele(page)).toBeGreaterThan(150);
    await expect(page.locator('.celo li')).toHaveCount(5);
    await uklad(page);
    for (const k of ['celtryb="o"', 'celu="0"', 'celbok', 'celbliz', 'cele="po"', 'celpo="sz"', 'celpo="ks"', 'celpo="pi"', 'cele="sy"', 'celsy="m"', 'celsy="o"', 'cele="zd"']) {
      const b = page.locator(`#main [data-${k}]`).first();
      await b.click();
      await expect(b, k).toBeFocused();
      expect(await piksele(page), k).toBeGreaterThan(150);
      await uklad(page);
    }
    await page.locator('[data-celback]').click();
    await expect(page.locator('#celrow')).toBeFocused();
    await expect(page.locator('#celrow')).toBeInViewport();
  });
}

test('Bez sieci przy pierwszym otwarciu: cel i liczby są, rysunek da się wczytać ponownie', async ({ miara, page, context }) => {
  await ustawienia(miara);
  await context.route(MODEL, (r) => r.abort());
  await wejdz(page);
  await expect(page.locator('#main')).toContainText('Rysunek wymaga internetu przy pierwszym otwarciu');
  await expect(page.locator('.celo').first()).toBeVisible();
  await expect(page.locator('.celg h2')).toHaveText('Talia poniżej 84 cm');
  await context.unroute(MODEL);
  await page.locator('[data-celsiec]').click();
  await gotowe(page);
});

test('Bez WebGL: cel i liczby są, bez błędu strony', async ({ miara, page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await ustawienia(miara);
  await wejdz(page);
  await expect(page.locator('#main')).toContainText('nie pokaże modelu 3D');
  await expect(page.locator('.celo').first()).toBeVisible();
  await page.locator('[data-cele="po"]').click();
  await expect(page.locator('#main')).toContainText('Wyprost na co dzień');
});

test('Utrata WebGL w trakcie: zostaje tekst, rysunek da się wczytać ponownie', async ({ miara, page }) => {
  await ustawienia(miara, { still: true });
  await wejdz(page); await gotowe(page);
  await page.evaluate(() => CEL_UI.sc.B.gl.getExtension('WEBGL_lose_context').loseContext());
  await expect(page.locator('#main')).toContainText('Rysunek 3D został zamknięty');
  await page.locator('[data-cele="sy"]').click();
  await expect(page.locator('#main')).toContainText('Twój wybór.');
  await page.locator('[data-celsiec]').click();
  await gotowe(page);
  expect(await piksele(page)).toBeGreaterThan(150);
});

test('Obwody poza zakresem modelu: bez rysunku, z prawdziwym powodem i liczbami', async ({ miara, page }) => {
  await ustawienia(miara, { meas: { '2026-12-01': { waist: '144', hip: '165' } } });
  await wejdz(page);
  await expect(page.locator('#main')).toContainText('Dla tych obwodów nie ma rysunku', { timeout: 15000 });
  await expect(page.locator('#main')).not.toContainText('nie pokaże modelu 3D');
  await expect(page.locator('.celo').first()).toBeVisible();
});

test('Suwak: wartość słowami, zmiana obwodu na podpisie; ponowne przerysowanie nie tworzy nowego rysunku', async ({ miara, page }) => {
  await ustawienia(miara);
  await wejdz(page); await gotowe(page);
  const s = page.locator('#celu'), talia = page.locator('.celetyk div', { hasText: 'Talia' }).locator('b');
  await s.fill('0'); await expect(s).toHaveAttribute('aria-valuetext', 'Teraz'); await expect(talia).toHaveText('86 cm');
  await s.fill('50'); await expect(s).toHaveAttribute('aria-valuetext', '50% zmiany');
  await s.fill('100'); await expect(s).toHaveAttribute('aria-valuetext', 'Cel');
  expect(parseFloat((await talia.textContent()).replace(',', '.'))).toBeLessThan(86);
  expect(await page.evaluate(() => { const c = document.querySelector('#celsc canvas'); render(); return document.querySelector('#celsc canvas') === c; })).toBe(true);
});

test('Podpisy suwaka: „Teraz” od razu pokazuje początek, „Cel” odtwarza całą zmianę', async ({ miara, page }) => {
  await ustawienia(miara);
  await wejdz(page); await gotowe(page);
  const s = page.locator('#celu');
  await expect(s).toHaveAttribute('aria-valuetext', 'Cel', { timeout: 15000 });
  await page.locator('[data-celu="0"]').click();
  await expect(s).toHaveAttribute('aria-valuetext', 'Teraz');
  await expect(page.locator('[data-celu="0"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-celu="1"]').click();
  await expect(s).toHaveAttribute('aria-valuetext', 'Cel', { timeout: 15000 });
  await expect(page.locator('[data-celu="1"]')).toHaveAttribute('aria-pressed', 'true');
});

test('Cel i głowa postaci są na pierwszym ekranie', async ({ miara, page }) => {
  await ustawienia(miara, { still: true }, { szer: 390 });
  await wejdz(page); await gotowe(page);
  await expect(page.locator('.celg h2')).toBeInViewport({ ratio: 1 });
  // Górne rzędy rysunku są puste: czubek głowy mieści się w kadrze
  expect(await page.evaluate(() => { CEL_UI.sc.B.draw(); const s = document.querySelector('#celsc canvas'), c = document.createElement('canvas'); c.width = 100; c.height = 200; const x = c.getContext('2d'); x.drawImage(s, 0, 0, 100, 200); return x.getImageData(0, 0, 100, 2).data.filter((v, i) => i % 4 === 3 && v > 100).length; })).toBe(0);
});

test('„Bez ruchu”: bez animacji, za to przyciski Teraz i Cel', async ({ miara, page }) => {
  await ustawienia(miara, { still: true });
  await wejdz(page); await gotowe(page);
  const klatki = await page.evaluate(async () => { let n = 0; const r = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { n++; return r(f); }; document.querySelector('[data-cele="sy"]').click(); document.querySelector('[data-celbok]').click(); await new Promise((x) => setTimeout(x, 300)); window.requestAnimationFrame = r; return n; });
  expect(klatki).toBe(0);
  await page.locator('[data-celu="0"]').click();
  await expect(page.locator('[data-celu="0"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#celu')).toHaveAttribute('aria-valuetext', 'Teraz');
});

// Znacznik klatki bywa wcześniejszy niż start animacji; błąd urywał wtedy całe przejście
test('Animacja rusza także, gdy pierwsza klatka ma wcześniejszy znacznik czasu', async ({ miara, page }) => {
  const bledy = []; page.on('pageerror', (e) => bledy.push(e.message));
  await page.addInitScript(() => { const r = window.requestAnimationFrame; window.requestAnimationFrame = (f) => r.call(window, (t) => f(t - 60)); });
  await ustawienia(miara);
  await wejdz(page); await gotowe(page);
  await expect(page.locator('#celu')).toHaveAttribute('aria-valuetext', /% zmiany|Cel/);
  expect(bledy).toEqual([]);
});

test('Wstecz telefonu wraca do Ustawień i zwalnia rysunek', async ({ miara, page }) => {
  await ustawienia(miara);
  await wejdz(page); await gotowe(page);
  await page.goBack();
  await expect(page.locator('#celrow')).toBeFocused();
  expect(await page.evaluate(() => CEL_UI.sc)).toBe(null);
});

test.describe('z service workerem', () => {
  test.use({ serviceWorkers: 'allow' });
  test('Po pierwszym otwarciu model działa bez sieci', async ({ miara, page, context, browserName }) => {
    test.skip(browserName === 'webkit', 'Playwright: WebKit nie obsługuje trybu bez sieci z service workerem');
    await ustawienia(miara);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await wejdz(page); await gotowe(page);
    await page.waitForFunction(async () => (await Promise.all(['cialo-siatka.js', 'cialo.js', 'cialo-rys.js', 'cialo-scena.js'].map((f) => caches.match(f)))).every(Boolean));
    await context.setOffline(true);
    await ustawienia(miara);
    await wejdz(page); await gotowe(page);
    await context.setOffline(false);
  });
});
