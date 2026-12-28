// Mięśnie w ćwiczeniu: rysunek 3D na liście siłowni i w trakcie serii, opis tekstem zawsze, model pobierany dopiero po otwarciu.
// Cele dotyku 44 px, bez przewijania w bok (320 i 390 px), fokus zostaje na przycisku (WCAG 2.4.3), działa bez sieci i bez WebGL.
const { test, expect } = require('./pomocnicze');

const OSOBA = { onb: true, sex: 'M', cm: '180', kg: '82', age: '28', goal: '85', mode: 'masa', touched: { kg: true, cm: true, age: true }, ciaza: false, prof: { cond: {}, pill: '' }, days: {}, still: true, pet: null,
  meas: { '2026-12-01': { waist: '82' } }, knee: { start: '', sessions: [], morning: {}, days: [], tmpPain: null, tmpCramp: null },
  gym: { min: 45, dni: 3, prio: ['barki'], next: 'A', log: {}, run: null, seen: true } };
const MODEL = /cialo[\w-]*\.js/;
const otworz = (miara, stan, o) => miara.otworz({ hash: '', gotowe: () => typeof render === 'function' && typeof S === 'object', tab: 'train', stan: { ...OSOBA, ...stan }, ...o });
const rozwin = (page) => page.locator('#fold_gymmies > summary').click();
const rysunek = (page) => expect.poll(() => page.evaluate(() => MIES_UI.stan), { timeout: 20000 }).toBe('jest');
const cwiczenie = (page, id) => page.locator(`#main [data-mies="${id}"]`);
async function uklad(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('#main button, #main summary')].map((b) => [b.textContent.slice(0, 30), Math.round(b.getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 44))).toEqual([]);
}
// Najmocniejszy kolor partii na rysunku: 1 główny mięsień, 0,5 pomocniczy, 0 bez koloru
const kolor = (page, k) => page.evaluate((k) => { const s = MIES_UI.sc, M = s.M[k], D = s.B[0].parts[0].m.D; let b = 0; for (let i = 1; i < M.length; i++) if (M[i] > M[b]) b = i; return Math.round(D[b] / M[b] * 10) / 10; }, k);

for (const szer of [320, 390]) {
  test(`${szer} px: sesja, wybór ćwiczenia i powrót do sesji; fokus zostaje`, async ({ miara, page }) => {
    test.slow();
    const pobrane = []; page.on('request', (r) => { if (MODEL.test(r.url())) pobrane.push(r.url()); });
    await otworz(miara, {}, { szer }); expect(pobrane).toEqual([]);
    await rozwin(page); await rysunek(page); await uklad(page);
    await expect(page.locator('#mies_o')).toContainText('Dziś bez: '); expect(await kolor(page, 'barki')).toBe(1);
    await cwiczenie(page, 'dbohp').click(); await expect(cwiczenie(page, 'dbohp')).toBeFocused(); await expect(cwiczenie(page, 'dbohp')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#mies_o')).toHaveText('Głównie: barki. Pomaga: triceps.'); await expect(page.locator('#miessc canvas').first()).toHaveAttribute('aria-label', /Sylwetka z przodu\. .*Głównie: barki\. Pomaga: triceps\./);
    expect([await kolor(page, 'barki'), await kolor(page, 'triceps'), await kolor(page, 'klatka')]).toEqual([1, 0.5, 0]); await uklad(page);
    await cwiczenie(page, 'dbohp').click(); await expect(page.locator('#mies_o')).toContainText('Dziś bez: ');
  });
}

test('w trakcie serii: opis widać od razu, rysunek po rozwinięciu przechodzi z ćwiczenia na ćwiczenie', async ({ miara, page }) => {
  test.slow();
  await otworz(miara, {}, { szer: 390 }); await page.locator('#main [data-gymgo]').click();
  await page.evaluate(() => { S.gym.run.L = [['dbohp', 1], ['calf', 1]]; render(); });
  await expect(page.locator('#mies_o')).toHaveText('Głównie: barki. Pomaga: triceps.'); await rozwin(page); await rysunek(page); await uklad(page); expect(await kolor(page, 'barki')).toBe(1);
  await page.locator('#gym_w').fill('10'); await page.locator('#gym_done').click();
  await expect(page.locator('#mies_o')).toHaveText('Głównie: łydki.'); expect([await kolor(page, 'barki'), await kolor(page, 'lydki')]).toEqual([0, 1]);
  await page.evaluate(() => { S.tab = 'day'; render(); }); expect(await page.evaluate(() => MIES_UI.sc)).toBe(null);
});

test('bez sieci, bez WebGL i po zamknięciu rysunku opis zostaje, a próbę można ponowić', async ({ miara, page, context }) => {
  test.slow();
  await context.route(MODEL, (r) => r.abort());
  await otworz(miara); await rozwin(page); const f = page.locator('#fold_gymmies'), jeszcze = f.getByRole('button', { name: 'Spróbuj ponownie' });
  await expect(f).toContainText('Rysunek wymaga internetu'); await cwiczenie(page, 'dbohp').click(); await expect(page.locator('#mies_o')).toHaveText('Głównie: barki. Pomaga: triceps.');
  await context.unroute(MODEL); await jeszcze.click(); await rysunek(page);
  await page.evaluate(() => MIES_UI.sc.B[0].gl.getExtension('WEBGL_lose_context').loseContext()); await expect(f).toContainText('Rysunek 3D został zamknięty przez telefon.');
  await page.evaluate(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await jeszcze.click(); await expect.poll(() => page.evaluate(() => MIES_UI.stan), { timeout: 20000 }).toBe('brak'); await expect(page.locator('#miessc')).toHaveCount(0); await expect(page.locator('#mies_o')).toBeVisible();
});

test('oba rysunki naraz: „Co rozbudować” i „Mięśnie w tej sesji” nie wpływają na siebie', async ({ miara, page }) => {
  test.slow();
  await otworz(miara, {}, { szer: 390 }); await rozwin(page); await rysunek(page); await page.locator('#fold_gympart > summary').click();
  await expect.poll(() => page.evaluate(() => PART_UI.stan), { timeout: 20000 }).toBe('jest'); await cwiczenie(page, 'dbohp').click();
  expect(await page.evaluate(() => [document.querySelectorAll('#miessc canvas').length, document.querySelectorAll('#partsc canvas').length, S.gym.prio])).toEqual([2, 2, ['barki']]);
});
