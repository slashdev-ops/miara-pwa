// Plan pod sylwetkę w Treningu: propozycja z obwodów, wybór partii przyciskiem i na sylwetce 3D, dni i czas, sesja w toku.
// Cele dotyku 44 px, bez przewijania w bok (320 i 390 px), fokus zostaje na przycisku (WCAG 2.4.3), działa bez sieci i bez WebGL.
const { test, expect } = require('./pomocnicze');

const OSOBA = { onb: true, sex: 'M', cm: '180', kg: '82', age: '28', goal: '85', mode: 'masa', touched: { kg: true, cm: true, age: true }, ciaza: false, prof: { cond: {}, pill: '' }, days: {}, still: true, pet: null,
  meas: { '2026-12-01': { waist: '82', barki: '111', klatka: '97', ramie: '31', hip: '97', thigh: '58', lydka: '37' } }, knee: { start: '', sessions: [], morning: {}, days: [], tmpPain: null, tmpCramp: null },
  gym: { min: 45, dni: 3, prio: null, next: 'A', log: {}, run: null, seen: true } };
const MODEL = /cialo[\w-]*\.js/;
const otworz = (miara, stan, o) => miara.otworz({ hash: '', gotowe: () => typeof render === 'function' && typeof S === 'object', tab: 'train', stan: { ...OSOBA, ...stan }, ...o });
const rozwin = (page, id) => page.locator(`#fold_${id} > summary`).click();
const partia = (page, k) => page.locator(`#main [data-part="${k}"]`);
const rysunek = (page) => expect.poll(() => page.evaluate(() => PART_UI.stan), { timeout: 20000 }).toBe('jest');
async function uklad(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('#main .gym button, #main .gym summary')].map((b) => [b.textContent.slice(0, 30), Math.round(b.getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 44))).toEqual([]);
  // Żaden tekst w sekcji nie wychodzi poza swoje pole
  expect(await page.evaluate(() => [...document.querySelectorAll('#main .gym *')].filter((e) => e.checkVisibility() && !e.closest('.sr, svg') && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline').map((e) => e.className + ': ' + e.textContent.slice(0, 30)))).toEqual([]);
}
// Miejsce na ekranie, w którym leży środek partii: rzut wierzchołka o najmocniejszej masce, zwróconego do patrzącego
const miejsce = (page, k, tyl) => page.evaluate(([k, tyl]) => {
  const s = PART_UI.sc, b = s.B[tyl ? 1 : 0], P = s.K.P, N = s.K.N; b.cv.scrollIntoView({ block: 'center' }); let naj = null;
  for (let i = 0; i < P.length; i += 3) { const w = s.M[k][i / 3] * b.facing([N[i], N[i + 1], N[i + 2]]); if (P[i] > 0.3 && (!naj || w > naj.w)) naj = { w, p: b.project([P[i], P[i + 1], P[i + 2]]) }; }
  const r = b.cv.getBoundingClientRect(); return [r.left + naj.p[0], r.top + naj.p[1]];
}, [k, tyl]);

for (const szer of [320, 390]) {
  test(`${szer} px: propozycja, wybór partii i dni zmieniają listę ćwiczeń; fokus zostaje`, async ({ miara, page }) => {
    test.slow();
    const pobrane = []; page.on('request', (r) => { if (MODEL.test(r.url())) pobrane.push(r.url()); });
    await otworz(miara, {}, { szer, tab: 'day' }); expect(pobrane, 'model dopiero w Treningu').toEqual([]); await page.evaluate(() => { S.tab = 'train'; render(); }); await uklad(page);
    await rozwin(page, 'gympart'); await expect(page.locator('#fold_gympart')).toContainText('Propozycja: '); await rysunek(page);
    expect(new Set(pobrane.map((u) => u.split('/').pop())).size).toBe(4); await uklad(page);
    for (const k of await page.evaluate(() => gymPrio())) await partia(page, k).click();
    await partia(page, 'klatka').click(); await expect(partia(page, 'klatka')).toBeFocused(); await expect(partia(page, 'klatka')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#main .scw').first()).toContainText('do rozbudowy'); await expect(page.locator('#fold_gympart > summary')).toHaveText('Co rozbudować: klatka');
    await partia(page, 'plecy').click(); await partia(page, 'uda').click();
    await expect(page.locator('#part_info')).toContainText('Najwyżej dwie partie naraz.'); await expect(page.locator('#sr')).toContainText('Najwyżej dwie partie naraz.'); await expect(partia(page, 'uda')).toHaveAttribute('aria-pressed', 'false'); await uklad(page);
    await page.getByRole('button', { name: 'Użyj propozycji' }).click(); expect(await page.evaluate(() => S.gym.prio)).toBe(null);
    await rozwin(page, 'gymtydz'); await page.locator('[data-gymdni="4"]').click(); await expect(page.locator('[data-gymdni="4"]')).toBeFocused();
    await expect(page.locator('#fold_gymtydz')).toContainText('Sesja D'); await uklad(page);
  });
}

test('dotknięcie sylwetki z przodu i z tyłu przełącza partię', async ({ miara, page }) => {
  test.slow();
  await otworz(miara, { gym: { ...OSOBA.gym, prio: [] } }, { szer: 390 }); await rozwin(page, 'gympart'); await rysunek(page);
  await page.mouse.click(...(await miejsce(page, 'klatka', false))); await expect(partia(page, 'klatka')).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.click(...(await miejsce(page, 'posladki', true))); await expect(partia(page, 'posladki')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#partsc canvas').first()).toHaveAttribute('aria-label', 'Sylwetka z przodu. Zaznaczone: klatka i pośladki');
  await page.mouse.click(...(await miejsce(page, 'klatka', false))); await expect(partia(page, 'klatka')).toHaveAttribute('aria-pressed', 'false');
  // Wyjście z Treningu zwalnia rysunek, powrót tworzy go od nowa
  await page.evaluate(() => { S.tab = 'day'; render(); }); expect(await page.evaluate(() => PART_UI.sc)).toBe(null);
  await page.evaluate(() => { S.tab = 'train'; render(); }); await rysunek(page);
});

test('bez WebGL i bez sieci partie wybiera się przyciskami', async ({ miara, page, context }) => {
  await context.route(MODEL, (r) => r.abort());
  await otworz(miara); await rozwin(page, 'gympart');
  await expect(page.locator('#fold_gympart')).toContainText('Rysunek wymaga internetu'); await partia(page, 'plecy').click(); await expect(partia(page, 'plecy')).toBeFocused();
  await context.unroute(MODEL);
  await page.evaluate(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await page.getByRole('button', { name: 'Spróbuj ponownie' }).click();
  await expect.poll(() => page.evaluate(() => PART_UI.stan), { timeout: 20000 }).toBe('brak'); await expect(page.locator('#partsc')).toHaveCount(0); await expect(partia(page, 'plecy')).toBeVisible();
});

test('telefon zamyka rysunek: opis i ponowna próba, partie dalej działają', async ({ miara, page }) => {
  test.slow();
  await otworz(miara); await rozwin(page, 'gympart'); await rysunek(page);
  await page.evaluate(() => PART_UI.sc.B[0].gl.getExtension('WEBGL_lose_context').loseContext());
  await expect(page.locator('#fold_gympart')).toContainText('Rysunek 3D został zamknięty przez telefon.'); await partia(page, 'plecy').click(); await expect(partia(page, 'plecy')).toBeFocused();
  await page.getByRole('button', { name: 'Spróbuj ponownie' }).click(); await rysunek(page);
});

test('nieudane pobranie po wyjściu z Treningu nie przerysowuje innego ekranu', async ({ miara, page, context }) => {
  let pusc; const czekaj = new Promise((r) => { pusc = r; });
  await context.route(MODEL, async (r) => { await czekaj; await r.abort(); });
  await otworz(miara); await rozwin(page, 'gympart'); await expect.poll(() => page.evaluate(() => PART_UI.czeka)).toBe(true);
  await page.evaluate(() => { S.tab = 'day'; render(); document.querySelector('#main').dataset.znak = '1'; document.querySelector('#main').firstElementChild.dataset.znak = '1'; });
  pusc(); await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.querySelector('#main').firstElementChild.dataset.znak)).toBe('1'); expect(await page.evaluate(() => PART_UI.stan)).toBe('');
});

test('sesja w toku trzyma swoją listę; po zakończeniu następna litera tygodnia', async ({ miara, page }) => {
  await otworz(miara, { gym: { ...OSOBA.gym, prio: ['klatka'], next: 'C' } });
  const lista = await page.locator('#main .scw .sna b').allTextContents();
  await page.locator('#main [data-gymgo]').click(); await expect(page.locator('#ses_oa')).toHaveText('Wpisz ciężar'); await expect(page.locator('#main .scw .sna b')).toHaveText(lista);
  await page.locator('#main [data-pole$="|0||w"]').first().fill('30'); await page.locator('#gym_done').click();
  await page.locator('#main [data-gymlist]').click(); await rozwin(page, 'gympart'); await expect(partia(page, 'uda')).toBeDisabled(); await expect(page.locator('#fold_gympart')).toContainText('Trwa sesja.');
  await page.locator('#main [data-gymgo]').click(); await page.locator('#main [data-gymend]').click();
  await expect(page.locator('#gym_h')).toContainText('Siłownia dziś: sesja A'); expect(await page.evaluate(() => Object.values(S.gym.log).map((L) => L[0].s))).toEqual([[[30, 8]]]);
});

test('sesja A rozpoczęta w dawnym układzie daje się dokończyć', async ({ miara, page }) => {
  await page.goto('/index.html'); await otworz(miara);
  await page.evaluate(() => { S.gym = GYM.fix({ min: 45, next: 'A', log: {}, run: { d: todayKey(), ses: 'A', min: 45, sets: 3, t0: Date.now(), s: { legpress: [[80, 8], [80, 8], [80, 8]] } } }); save(); render(); });
  await expect(page.locator('#main .te input').first()).toHaveAttribute('data-pole', 'dbbench|0||w'); await expect(page.locator('#main .scw')).toHaveCount(5);
  await page.locator('#main [data-gymend]').click(); await expect(page.locator('#gym_h')).toContainText('sesja B');
  expect(await page.evaluate(() => S.gym.log.legpress[0].s.length)).toBe(3);
});

test('brakujący pomiar: przycisk prowadzi do pola w „Obwody”, a zapisany obwód od razu daje porównanie', async ({ miara, page }) => {
  await otworz(miara, { meas: { '2026-12-01': { waist: '82' } } }, { szer: 320 }); await rozwin(page, 'gympart');
  await page.getByRole('button', { name: 'Wpisz obwody' }).click(); await expect(page.locator('#m_barki')).toBeVisible(); await expect(page.locator('#m_barki')).toBeInViewport();
  expect(await miara.bezPoziomego()).toBe(true);
  await page.evaluate(() => { S.meas[todayKey()] = { waist: '82', barki: '111' }; S.tab = 'train'; render(); });
  await expect(page.locator('#fold_gympart')).toContainText('Barki');  await expect(page.locator('#fold_gympart .parob')).toHaveCount(1);
});
