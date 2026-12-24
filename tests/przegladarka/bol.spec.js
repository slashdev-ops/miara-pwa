// Gdzie boli: pilne objawy, wybór miejsca przyciskiem i na sylwetce 3D, notatka dla lekarza. Nic nie jest zapisywane.
// Cele dotyku 44 px i brak przewijania w bok (320 i 390 px), fokus na użytym przycisku (WCAG 2.4.3), działa bez sieci i bez WebGL.
const { test, expect } = require('./pomocnicze');

const MODEL = /cialo[\w-]*\.js/;
const KOSCI = /cialo-kosci\.js/;
const wejdz = async (miara, page, o = {}) => {
  const { stan, ...reszta } = o;
  await miara.otworz({ tab: 'nogi', szer: 390, stan: { still: true, ...stan }, ...reszta }); // bez animacji: rysowanie bez karty graficznej jest wolne
  await page.locator('#main [data-nogia="bol"]').click();
};
const stan = (page, s) => expect.poll(() => page.evaluate(() => BOL_UI.stan), { timeout: 20000 }).toBe(s);
const miejsce = (page, k) => page.locator(`#main [data-bolm="${k}"]`);
const noga = (page, s) => page.locator(`#main [data-bolnoga="${s}"]`);
async function uklad(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('#main button, #main summary, #main a.btn')].filter((b) => b.checkVisibility()).map((b) => [b.textContent.slice(0, 30), Math.round(b.getBoundingClientRect().height)]).filter(([, h]) => h < 44))).toEqual([]);
}
// Miejsce na ekranie, w którym leży punkt modelu
const naEkranie = (page, co) => page.evaluate((co) => {
  const s = BOL_UI.sc, cv = s.cv; cv.scrollIntoView({ block: 'center' });
  const p = co.kolano ? s.m.j[co.kolano + '-knee'] : s.pkt.find((x) => x.id === co.id).p, [x, y] = s.B.project(p), r = cv.getBoundingClientRect(); return [r.left + x, r.top + y];
}, co);
const piksele = (page) => page.evaluate(() => { BOL_UI.sc.B.draw(); const c = document.createElement('canvas'); c.width = 60; c.height = 60; const x = c.getContext('2d'); x.drawImage(BOL_UI.sc.cv, 0, 0, 60, 60); return x.getImageData(0, 0, 60, 60).data.filter((v, i) => i % 4 === 3 && v > 100).length; });

for (const szer of [320, 390]) {
  test(`${szer} px: od pilnych objawów do notatki; fokus zostaje na użytym przycisku`, async ({ miara, page }) => {
    test.slow();
    const pobrane = []; page.on('request', (r) => { if (MODEL.test(r.url())) pobrane.push(r.url().split('/').pop()); });
    await wejdz(miara, page, { szer });
    await expect(page.locator('#nogi_h')).toHaveText('Gdzie boli?'); await expect(page.locator('#nogi_h')).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Najpierw sprawdź, czy to pilne' })).toBeInViewport({ ratio: 1 }); await expect(page.locator('#main a[href="tel:112"]')).toBeInViewport({ ratio: 1 });
    await stan(page, 'jest'); expect(await piksele(page)).toBeGreaterThan(100); await expect(page.locator('[data-bolwidok="przod"]')).toBeHidden(); await uklad(page);
    await noga(page, 'r').click(); await expect(noga(page, 'r')).toBeFocused(); await expect(noga(page, 'r')).toBeInViewport(); await expect(page.locator('#bolpil')).not.toHaveAttribute('open'); await uklad(page);
    // Zmiana treści nad przyciskiem nie przesuwa go pod palcem
    const gdzie = async (l) => Math.round((await l.boundingBox()).y), b0 = page.locator('#main [data-bold="biodro"]');
    await miejsce(page, 'tyl').click(); await expect(miejsce(page, 'tyl')).toBeFocused(); await b0.scrollIntoViewIfNeeded(); const y0 = await gdzie(b0); await b0.click(); expect(Math.abs((await gdzie(b0)) - y0)).toBeLessThanOrEqual(1); await b0.click(); await expect(miejsce(page, 'tyl')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#main')).toContainText('Dół podkolanowy.'); await expect(page.locator('#bolsc canvas')).toHaveAttribute('aria-label', 'Prawe kolano na sylwetce. Zaznaczone: z tyłu.');
    for (const k of ['biodro', 'plecy', 'nerwy', 'krazenie']) { const b = page.locator(`#main [data-bold="${k}"]`); await b.click(); await expect(b).toBeFocused(); expect(await piksele(page), k).toBeGreaterThan(100); }
    expect(new Set(pobrane)).toEqual(new Set(['cialo-siatka.js', 'cialo.js', 'cialo-rys.js', 'cialo-bol.js'])); // kości dopiero na życzenie
    await page.locator('[data-bolnotka]').click(); await expect(page.locator('#bolnot_h')).toBeFocused();
    for (const k of ['0_0', '1_0', '2_1']) { const b = page.locator(`[data-bolodp="${k}"]`); await b.click(); await expect(b).toBeFocused(); }
    await expect(page.locator('#bolt')).toHaveText('Boli prawe kolano: z tyłu.\nKiedy boli: przy chodzeniu.\nJak boli: kłucie.\nOd kiedy: kilka tygodni.', { useInnerText: true }); await uklad(page);
    await page.getByRole('button', { name: 'Ćwiczenia na kolano' }).click(); await expect(page.locator('#nogi_h')).toHaveText('Kolano: ćwiczenia i wkładki'); expect(await page.evaluate(() => BOL_UI.sc)).toBe(null);
  });
}

test('dotknięcie sylwetki wybiera kolano i zaznacza to samo miejsce co przycisk', async ({ miara, page }) => {
  test.slow();
  await wejdz(miara, page); await stan(page, 'jest');
  await page.mouse.click(...(await naEkranie(page, { kolano: 'l' }))); await expect(noga(page, 'l')).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.click(...(await naEkranie(page, { id: 'rzepka' }))); await expect(miejsce(page, 'rzepka')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#sr')).toHaveText('Zaznaczono: Rzepka i wokół niej');
  await page.locator('[data-bolwidok="tyl"]').click(); await page.mouse.click(...(await naEkranie(page, { id: 'tyl' }))); await expect(miejsce(page, 'tyl')).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.click(...(await naEkranie(page, { id: 'tyl' }))); await expect(miejsce(page, 'tyl')).toHaveAttribute('aria-pressed', 'false');
  // Cała sylwetka i dotknięcie drugiego kolana: wybór pierwszego zostaje
  await page.locator('[data-bolwidok="cala"]').click(); await expect(page.locator('[data-bolwidok="cala"]')).toHaveText('Pokaż kolano');
  await page.locator('[data-bolwidok="przod"]').click(); await page.mouse.click(...(await naEkranie(page, { kolano: 'r' }))); await expect(noga(page, 'r')).toHaveAttribute('aria-pressed', 'true');
  await miejsce(page, 'nad').click(); await expect(page.locator('#main')).toContainText('Nad rzepką, prawe kolano'); await expect(page.locator('#main')).toContainText('Rzepka i wokół niej, lewe kolano');
});

test('klawiatura: cała ścieżka bez rysunku', async ({ miara, page }) => {
  await wejdz(miara, page); await stan(page, 'jest');
  const enter = async (sel) => { await page.locator(sel).focus(); await page.keyboard.press('Enter'); };
  await enter('[data-bolnoga="l"]'); await enter('[data-bolm="wew"]'); await expect(miejsce(page, 'wew')).toBeFocused();
  await enter('[data-bold="biodro"]'); await enter('[data-bolpokaz]'); await expect(page.locator('#bolsc')).toBeInViewport();
  await enter('[data-bolnotka]'); await enter('[data-bolodp="0_0"]'); await expect(page.locator('#bolt')).toContainText('Boli lewe kolano: od wewnątrz.');
  await enter('[data-bolczysc]'); await expect(page.locator('#nogi_h')).toBeFocused(); await expect(miejsce(page, 'wew')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cofnij' }).click(); await expect(miejsce(page, 'wew')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#bolt')).toContainText('Kiedy boli: przy chodzeniu.');
});

test('kości: osobny plik na życzenie, bez sieci komunikat, licencja pod rysunkiem', async ({ miara, page, context }) => {
  await context.route(KOSCI, (r) => r.abort());
  await wejdz(miara, page, { stan: { sex: 'M' } }); await stan(page, 'jest'); await noga(page, 'r').click();
  await page.getByRole('button', { name: 'Pokaż kości' }).click(); await expect(page.locator('#main')).toContainText('Kości wymagają internetu przy pierwszym otwarciu.');
  await context.unroute(KOSCI); await page.getByRole('button', { name: 'Pokaż kości' }).click(); await expect(page.getByRole('button', { name: 'Ukryj kości' })).toBeFocused();
  await expect(page.locator('#main')).toContainText('CC BY 4.0'); expect(await page.evaluate(() => BOL_UI.sc.B.parts.filter((p) => !p.hidden).length)).toBe(2);
  await uklad(page);
  // Z całej sylwetki „Pokaż kości” wraca do kolana, inaczej kości nie byłoby widać
  await page.getByRole('button', { name: 'Ukryj kości' }).click(); await page.locator('[data-bolwidok="cala"]').click(); await page.getByRole('button', { name: 'Pokaż kości' }).click(); expect(await page.evaluate(() => [BOL_UI.sc.cala, BOL_UI.sc.B.parts.filter((p) => !p.hidden).length])).toEqual([false, 2]);
  await page.getByRole('button', { name: 'Ukryj kości' }).click(); expect(await page.evaluate(() => BOL_UI.sc.B.parts.filter((p) => !p.hidden).length)).toBe(1);
});

test('bez sieci i bez WebGL opisy i notatka działają', async ({ miara, page, context }) => {
  await context.route(MODEL, (r) => r.abort());
  await wejdz(miara, page); await expect(page.locator('#main')).toContainText('Rysunek wymaga internetu');
  await noga(page, 'l').click(); await miejsce(page, 'nad').click(); await expect(miejsce(page, 'nad')).toBeFocused(); await page.locator('[data-bolnotka]').click(); await expect(page.locator('#bolt')).toHaveText('Boli lewe kolano: nad rzepką.');
  await context.unroute(MODEL);
  await page.evaluate(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) && !window.jestGL ? null : g.call(this, t, ...a); }; });
  await page.getByRole('button', { name: 'Spróbuj ponownie' }).click(); await stan(page, 'brak'); await expect(page.locator('#main')).toContainText('nie pokaże modelu 3D'); await expect(miejsce(page, 'nad')).toHaveAttribute('aria-pressed', 'true');
});

test('telefon zamyka rysunek: zaznaczenia i notatka zostają, rysunek wraca po ponownej próbie', async ({ miara, page }) => {
  test.slow();
  await wejdz(miara, page); await stan(page, 'jest'); await noga(page, 'r').click(); await miejsce(page, 'pod').click(); await page.locator('[data-bolnotka]').click(); await page.locator('#main [data-bold="plecy"]').click();
  const opis = await page.evaluate(() => BOL.D.find((x) => x.id === 'plecy').t); await expect(page.locator('#main')).toContainText(opis);
  await page.evaluate(() => BOL_UI.sc.B.gl.getExtension('WEBGL_lose_context').loseContext());
  await expect(page.locator('#main')).toContainText('Rysunek 3D został zamknięty przez telefon.'); await expect(miejsce(page, 'pod')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#bolt')).toHaveText('Boli prawe kolano: pod rzepką.'); await expect(page.locator('#main')).toContainText(opis); // czytany opis nie znika
  await page.getByRole('button', { name: 'Spróbuj ponownie' }).click(); await stan(page, 'jest'); await expect(page.locator('#bolsc')).toBeFocused();
});

test('kopiowanie: komunikat, a przy odmowie schowka zaznaczony tekst', async ({ miara, page }) => {
  await wejdz(miara, page); await noga(page, 'r').click(); await miejsce(page, 'tyl').click(); await page.locator('[data-bolnotka]').click(); await expect(page.locator('#main')).toContainText('Tekst trafi do schowka telefonu.');
  await page.evaluate(() => { window.schowek = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => (window.odmowa ? Promise.reject(new Error('odmowa')) : ((window.schowek = t), Promise.resolve())) } }); });
  await page.getByRole('button', { name: 'Kopiuj notatkę' }).click(); await expect(page.locator('#toast')).toContainText('Skopiowano notatkę'); expect(await page.evaluate(() => window.schowek)).toBe('Boli prawe kolano: z tyłu.');
  await page.evaluate(() => { window.odmowa = true; }); await page.getByRole('button', { name: 'Kopiuj notatkę' }).click(); await expect(page.locator('#toast')).toContainText('Nie udało się skopiować'); expect(await page.evaluate(() => getSelection().toString().trim())).toBe('Boli prawe kolano: z tyłu.');
});

test('nic nie jest zapisywane, a kolejne wejścia nie mnożą rysunków', async ({ miara, page }) => {
  test.slow();
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; window.GL = new Set(); HTMLCanvasElement.prototype.getContext = function (t, ...a) { const c = g.call(this, t, ...a); if (c && /webgl/.test(t)) window.GL.add(c); return c; }; });
  await miara.otworz({ tab: 'nogi', szer: 390, stan: { still: true } });
  const zapis = () => page.evaluate(() => JSON.stringify([S, Object.entries(localStorage).sort(), history.state])), przed = await zapis();
  for (let i = 0; i < 5; i++) {
    await page.locator('#main [data-nogia="bol"]').click(); await stan(page, 'jest');
    if (!i) { await noga(page, 'r').click(); await miejsce(page, 'tyl').click(); }
    await expect(miejsce(page, 'tyl')).toHaveAttribute('aria-pressed', 'true'); await page.locator('#main [data-nogib]').click(); await expect(page.locator('#nogi_h')).toHaveText('Wybierz temat');
  }
  expect(await zapis()).toBe(przed); await expect.poll(() => page.evaluate(() => [...window.GL].filter((c) => !c.isContextLost()).length)).toBe(0);
  // Szybkie wejście i wyjście w trakcie wczytywania nie zostawia rysunku na innym ekranie
  await page.evaluate(() => { S.tab = 'train'; render(); S.tab = 'nogi'; render(); }); await page.locator('#main [data-nogia="bol"]').click(); await page.locator('#main [data-nogib]').click(); await page.waitForTimeout(500);
  expect(await page.evaluate(() => [BOL_UI.sc, BOL_UI.stan, BOL_UI.on.size, [...window.GL].filter((c) => !c.isContextLost()).length])).toEqual([null, '', 0, 0]);
});

test('„Bez ruchu”: zbliżenie bez animacji; Wstecz telefonu wraca do spisu', async ({ miara, page }) => {
  await wejdz(miara, page); await stan(page, 'jest');
  const klatki = await page.evaluate(async () => { let n = 0; const r = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { n++; return r(f); }; document.querySelector('[data-bolnoga="r"]').click(); await new Promise((x) => setTimeout(x, 300)); window.requestAnimationFrame = r; return [n, +BOL_UI.sc.B.cam.dist.toFixed(2)]; });
  expect(klatki).toEqual([0, 6.4]);
  await page.goBack(); await expect(page.locator('#nogi_h')).toHaveText('Wybierz temat'); expect(await page.evaluate(() => BOL_UI.sc)).toBe(null);
});

test('zmiana motywu telefonu od razu zmienia kolory; „Cofnij” znika po wyjściu z Nóg', async ({ miara, page }) => {
  await wejdz(miara, page, { motyw: 'light' }); await stan(page, 'jest'); const skora = () => page.evaluate(() => BOL_UI.sc.B.parts[0].c[0]), jasna = await skora();
  await page.emulateMedia({ colorScheme: 'dark' }); await expect.poll(skora).toBeLessThan(jasna);
  await noga(page, 'r').click(); await miejsce(page, 'tyl').click(); await page.locator('[data-bolczysc]').click(); await expect(page.locator('#toast')).toHaveClass(/show/);
  await page.evaluate(() => { S.tab = 'train'; render(); }); await expect(page.locator('#toast')).not.toHaveClass(/show/);
});
