// Trwająca sesja na siłowni: jedna lista ćwiczeń, zapis serii, przerwa, poprawianie, „Cofnij” i zamiana ćwiczenia.
// Układ przy 320 i 390 px, cele 44 px, nic nie wychodzi z ramki, fokus po każdej akcji (WCAG 2.4.3), stan po przeładowaniu.
const { test, expect } = require('./pomocnicze');

const CZAS = '2026-12-08T13:00:00';
const LOG = {
  legpress: [{ d: '2026-12-04', s: [[80, 12], [80, 12], [80, 12]] }], dbohp: [{ d: '2026-12-04', s: [[14, 10], [14, 9], [14, 9]] }],
  goblet: [{ d: '2026-11-30', s: [[16, 11], [16, 10], [16, 10]] }],
};
const gotowe = (page) => page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.gym);
async function otworz(page, gym, stan) {
  // dane własne, nie pokaz: pokaz nie zapisuje, a testy sprawdzają stan po przeładowaniu
  await page.clock.install({ time: new Date(CZAS) });
  await page.goto('/index.html'); await gotowe(page);
  await page.evaluate(([g, s]) => {
    SHEET = false; S.onb = true; S.tab = 'train'; S.tips = { train: 1 }; S.lite = false; S.focus = false; S.still = true; S.knee = { start: '', sessions: [], morning: {}, days: [], tmpPain: null, tmpCramp: null };
    Object.assign(S, s); S.gym = GYM.fix({ next: 'A', seen: true, ...g }); save(); render(); window.scrollTo(0, 0);
  }, [gym || { log: LOG }, stan || {}]);
}
const el = (page, q) => page.locator('#main ' + q);
// Cele dotyku, brak przewijania w bok i nic poza krawędzią ramki, w której leży
async function uklad(page) {
  expect(await page.evaluate(() => {
    const v = (e) => e.getBoundingClientRect(), zle = [], W = document.documentElement;
    if (W.scrollWidth > W.clientWidth) zle.push('przewijanie w bok');
    for (const e of document.querySelectorAll('#main :is(.gym, .gymrun) :is(button, input, summary)')) if (e.offsetHeight && (v(e).height < 44 || v(e).width < 44)) zle.push('mały cel: ' + e.textContent.slice(0, 30));
    for (const r of document.querySelectorAll('#main :is(.zmp, .gympod, .stop, .shd, .sg1, .sg2, .spas, .zmo, #ses_dol)')) for (const e of r.querySelectorAll('*')) if (!e.closest('.sr') && e.offsetHeight && (v(e).right > v(r).right + 0.5 || v(e).left < v(r).left - 0.5)) zle.push('poza ramką: ' + (e.textContent.trim().slice(0, 30) || e.className));
    for (const e of document.querySelectorAll('#main input.sin')) if (e.scrollWidth > e.clientWidth) zle.push('ucięta liczba: ' + e.value);
    return zle;
  })).toEqual([]);
}
// Bieżąca seria w całości nad dolnym paskiem, pasek w całości na ekranie
const nadPaskiem = (page) => expect.poll(() => page.evaluate(() => { const d = document.getElementById('ses_dol').getBoundingClientRect(), t = document.querySelector('#main .te .spt').getBoundingClientRect(); return t.top >= 0 && t.bottom <= d.top && d.bottom <= innerHeight; })).toBe(true);

for (const szer of [320, 390]) {
  test(`${szer} px: lista z zamianą, serie, przerwa, poprawka i koniec mieszczą się w ekranie`, async ({ page }) => {
    await page.setViewportSize({ width: szer, height: 700 }); await otworz(page);
    await uklad(page);
    await el(page, '[data-gymzm="legpress"]').click(); await uklad(page);
    await el(page, '[data-zna="goblet"]').click(); await uklad(page);
    await el(page, '[data-zwr]').click(); await uklad(page);
    await el(page, '[data-gymgo]').click(); await uklad(page); await nadPaskiem(page);
    await el(page, '#gym_done').click(); await uklad(page); await nadPaskiem(page);
    for (const i of [1, 2]) await el(page, `[data-sok="legpress|${i}|"]`).click();
    await expect(el(page, '#scw_dbohp .te')).toHaveCount(1); await uklad(page); await nadPaskiem(page);
    await el(page, '[data-pole="legpress|0||w"]').fill('85'); await uklad(page);
    await page.evaluate(() => { for (const [id, n] of S.gym.run.L) S.gym.run.s[id] = Array(n).fill([122.5, 12]); GYM_UI.ex = null; render(); });
    await uklad(page); await el(page, '[data-gymend]').click(); await uklad(page);
  });
  test(`${szer} px: każda noga osobno mieści się w jednym wierszu`, async ({ page }) => {
    await page.setViewportSize({ width: szer, height: 700 }); await otworz(page, { nog: { legpress: 1 }, log: { 'legpress:l': [{ d: '2026-12-04', s: [[120, 12], [120, 12]] }], 'legpress:p': [{ d: '2026-12-04', s: [[122.5, 10], [122.5, 10]] }] } });
    await uklad(page); await el(page, '[data-gymgo]').click(); await uklad(page); await nadPaskiem(page);
    const y = await page.evaluate(() => [...document.querySelectorAll('#sr_legpress_0 :is(input, .spt)')].map((e) => { const r = e.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2); }));
    expect(y.length).toBe(6); expect(Math.max(...y) - Math.min(...y)).toBeLessThanOrEqual(1);
    await el(page, '[data-skarta="legpress"]').first().click(); await uklad(page);
  });
}

const oa = (page) => page.locator('#ses_oa'), oc = (page) => page.locator('#ses_oc');
test('Przerwa: odlicza, przeżywa przeładowanie, +30 s, koniec ogłoszony i widoczny, potem znika', async ({ page }) => {
  await otworz(page);
  await el(page, '[data-gymgo]').click(); await expect(oc(page)).not.toContainText('przerw'); await expect(el(page, '#ses_30')).toBeHidden();
  await el(page, '#gym_done').click(); await expect(page.locator('#gym_done')).toBeFocused(); await expect(page.locator('#sr')).toHaveText('Seria zapisana');
  await page.clock.runFor(20000); await expect(oa(page)).toHaveText(/^(1:(10|0\d)|0:5\d)$/); // zegar strony biegnie dalej, więc wolny komputer pokaże kilka sekund mniej
  await page.reload(); await gotowe(page);
  await expect(oa(page)).toHaveText(/^(1:(10|0\d)|0:[45]\d)$/);
  await el(page, '[data-przd]').click(); await expect(el(page, '[data-przd]')).toBeFocused(); await expect(oa(page)).toHaveText(/^1:([123]\d|40)$/);
  await page.clock.runFor(101000);
  await expect(oc(page)).toContainText('seria 2, koniec przerwy'); await expect(page.locator('#sr')).toHaveText('Koniec przerwy, zaczynaj serię');
  await expect(page.locator('#gym_done')).toBeFocused(); // fokus był na „+30 s”, który zniknął
  await page.clock.runFor(6 * 60000); await page.evaluate(() => render()); await expect(oc(page)).not.toContainText('przerw');
  await el(page, '#gym_done').click(); await expect(oc(page)).toHaveText('pomiń przerwę'); await el(page, '#gym_done').click(); await expect(oa(page)).toHaveText('82,5 kg × 8'); await expect(page.locator('#gym_done')).toBeFocused();
});

test('Zrobiona seria: poprawka zapisuje się od razu, odznaczenie zostawia liczby, wszystko bez „Cofnij”', async ({ page }) => {
  await otworz(page);
  await el(page, '[data-gymgo]').click(); for (const i of [0, 1]) await el(page, `[data-sok="legpress|${i}|"]`).click();
  await el(page, '[data-pole="legpress|0||w"]').fill('85'); expect(await page.evaluate(() => S.gym.run.s.legpress)).toEqual([[85, 8], [82.5, 8]]);
  await el(page, '[data-sok="legpress|1|"]').click(); await expect(el(page, '[data-sok="legpress|1|"]')).toBeFocused(); await expect(el(page, '[data-sok="legpress|1|"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(el(page, '[data-pole="legpress|1||w"]')).toHaveValue('82,5'); expect(await page.evaluate(() => S.gym.run.s.legpress)).toEqual([[85, 8]]);
  await el(page, '[data-sok="legpress|1|"]').click(); expect(await page.evaluate(() => S.gym.run.s.legpress)).toEqual([[85, 8], [82.5, 8]]);
});

test('Zakończenie: podsumowanie w siłowni, „Cofnij” wraca do trwającej sesji', async ({ page }) => {
  await otworz(page);
  await el(page, '[data-gymgo]').click(); await el(page, '#gym_done').click(); await el(page, '[data-gymend]').click();
  await expect(page.locator('#gym_h')).toBeFocused(); await expect(page.locator('#gym_pod')).toContainText('większy ciężar w 1 serii'); await expect(page.locator('#gym_pod')).toContainText('Następnym razem');
  expect(await page.evaluate(() => S.days[todayKey()].filter((e) => e.gym).length)).toBe(1);
  await page.locator('#toast [data-undo]').click();
  await expect(page.locator('#gym_done')).toBeVisible();
  expect(await page.evaluate(() => [(S.days[todayKey()] || []).filter((e) => e.gym).length, S.gym.run.s.legpress.length, S.gym.log.legpress.length])).toEqual([0, 1, 1]);
});

test('Zamiana na dziś i na stałe: fokus na komunikacie, tydzień przeliczony, zapis po przeładowaniu', async ({ page }) => {
  await otworz(page);
  await el(page, '[data-gymzm="legpress"]').click(); await expect(el(page, '[data-gymzm="legpress"]')).toBeFocused();
  await el(page, '[data-zna="legext"]').click(); await expect(page.locator('#gymzp')).toBeFocused(); await expect(page.locator('#gymzp')).toContainText('Zamienione tylko na dziś.');
  await expect(page.locator('#fold_gymtydz')).not.toContainText('Prostowanie nóg');
  await el(page, '[data-zst]').click(); await expect(page.locator('#gymzp')).toBeFocused(); await expect(page.locator('#gymzp')).toContainText('Zostań przy nim kilka tygodni');
  await expect(page.locator('#fold_gymtydz')).toContainText('Prostowanie nóg siedząc na maszynie');
  await page.reload(); await gotowe(page); await page.evaluate(() => { SHEET = false; S.tab = 'train'; render(); });
  await expect(el(page, '[data-gymex="legext"]')).toContainText('Twoja zamiana');
  await el(page, '[data-gymzm="legpress"]').click(); await el(page, '[data-zwr]').click();
  await expect(el(page, '[data-gymzm="legpress"]')).toBeFocused(); await expect(el(page, '[data-gymex="legpress"]')).toBeVisible();
});

test('Zamiana w sesji tylko przed pierwszą serią; seria zapisuje się przy nowym ćwiczeniu', async ({ page }) => {
  await otworz(page);
  await el(page, '[data-gymgo]').click(); await el(page, '[data-gymzm="legpress"]').click(); await el(page, '[data-zna="goblet"]').click();
  await expect(oc(page)).toContainText('Przysiad z hantlą'); await expect(oa(page)).toHaveText('16 kg × 12');
  await uklad(page); await page.locator('#gym_done').click();
  await expect(el(page, '#scw_goblet [data-gymzm]')).toHaveCount(0); await expect(el(page, '#scw_dbohp [data-gymzm]')).toHaveCount(1); expect(await page.evaluate(() => S.gym.run.s)).toEqual({ goblet: [[16, 12]] });
});

test('Ból kolana: bez prostowania nóg wśród zamienników, z wyjaśnieniem', async ({ page }) => {
  await otworz(page, null, { knee: { start: '2026-11-20', sessions: [{ d: '2026-12-07', pain: 5 }], morning: {}, days: [], tmpPain: null, tmpCramp: null } });
  await el(page, '[data-gymzm="legpress"]').click();
  await expect(el(page, '[data-zna="goblet"]')).toBeVisible(); await expect(el(page, '[data-zna="legext"]')).toHaveCount(0);
  await expect(el(page, '[data-gymex="legpress"]')).toContainText('bez dokładania przez ból'); await uklad(page);
});

test('Dźwięk po przerwie: wyłączony na start, próbka po włączeniu, sygnał na końcu przerwy', async ({ page }) => {
  await page.addInitScript(() => {
    window.TONY = 0; const P = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    window.AudioContext = window.webkitAudioContext = class { constructor() { this.state = 'running'; this.currentTime = 0; } createOscillator() { return { frequency: P(), connect() {}, start() { window.TONY++; }, stop() {} }; } createGain() { return { gain: P(), connect() {} }; } };
  });
  await otworz(page);
  await el(page, '[data-gymgo]').click(); await el(page, '#gym_done').click(); await page.clock.runFor(91000);
  expect(await page.evaluate(() => TONY)).toBe(0);
  await page.evaluate(() => { S.tab = 'set'; OPEN_F.add('set_more'); render(); }); await page.locator('#dzw').click(); expect(await page.evaluate(() => TONY)).toBe(2);
  await page.evaluate(() => { S.tab = 'train'; render(); }); await el(page, '#gym_done').click(); await page.clock.runFor(91000);
  expect(await page.evaluate(() => TONY)).toBe(4);
});
