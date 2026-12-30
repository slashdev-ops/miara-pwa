// Całe treningi dotykiem, z klawiaturą telefonu: jedno dotknięcie na serię, wpis liczb, pomyłki, każda noga osobno, zapas, karta ćwiczenia, ból.
// Klawiatura jest udawana: gdy pole ma fokus, visualViewport jest niższy o jej wysokość, tak jak na telefonie.
const { test, expect } = require('./pomocnicze');

const wpis = (d, w, ...r) => ({ d, s: r.map((x) => [w, x]) });
const LOG = {
  legpress: [wpis('2026-12-04', 80, 12, 12, 12)], dbohp: [wpis('2026-12-04', 14, 10, 9, 9)], dbrow: [wpis('2026-12-04', 20, 10, 10, 10)], calf: [wpis('2026-12-04', 40, 10, 10, 10)],
  'legpress:l': [wpis('2026-11-30', 35, 11, 11, 10), wpis('2026-12-04', 37.5, 10, 10, 10)], 'legpress:p': [wpis('2026-11-30', 42.5, 10, 10, 10), wpis('2026-12-04', 42.5, 12, 11, 11)],
};
const klawiatura = (K) => {
  const vv = new EventTarget(); let h = null; Object.assign(vv, { offsetTop: 0, offsetLeft: 0, pageTop: 0, pageLeft: 0, scale: 1 });
  Object.defineProperty(vv, 'width', { get: () => innerWidth }); Object.defineProperty(vv, 'height', { get: () => h ?? innerHeight }); Object.defineProperty(window, 'visualViewport', { configurable: true, value: vv });
  const f = () => { const a = document.activeElement, n = a && a.tagName === 'INPUT' && a.inputMode ? innerHeight - K : null; if (n !== h) { h = n; vv.dispatchEvent(new Event('resize')); } };
  document.addEventListener('focusin', () => setTimeout(f, 30)); document.addEventListener('focusout', () => setTimeout(f, 30));
};
async function otworz(page, gym) {
  await page.addInitScript(klawiatura, 260); await page.clock.install({ time: new Date('2026-12-08T13:00:00') });
  await page.goto('/index.html'); await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.gym);
  await page.evaluate((g) => {
    SHEET = false; S.onb = true; S.tab = 'train'; S.tips = { train: 1 }; S.lite = false; S.focus = false; S.still = true; S.knee = { start: '', sessions: [], morning: {}, days: [], tmpPain: null, tmpCramp: null };
    S.gym = GYM.fix({ next: 'A', seen: true, ...g }); save(); render(); window.scrollTo(0, 0);
  }, { log: LOG, ...gym });
}
// Palec: element odsłonięty, nic go nie zasłania, nad klawiaturą, co najmniej 44 px
async function tap(page, q) {
  const e = page.locator('#main ' + q).first(); await e.evaluate((n) => { const r = n.getBoundingClientRect(), b = document.getElementById('ses_dol'), d = b && !b.contains(n) ? b.getBoundingClientRect().top : innerHeight - 90; if (r.top < 0 || r.bottom > d) n.scrollIntoView({ block: 'center' }); });
  await expect.poll(() => e.evaluate((n) => { const r = n.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { wolny: !!t && (n === t || n.contains(t)), nad: r.bottom <= visualViewport.height + 1, cel: r.width >= 43.9 && r.height >= 43.9 }; }), { message: q }).toEqual({ wolny: true, nad: true, cel: true });
  await e.tap();
}
const ok = (page) => tap(page, '#gym_done'), run = (page) => page.evaluate(() => S.gym.run), oa = (page) => page.locator('#ses_oa'), oc = (page) => page.locator('#ses_oc');
const start = (page) => tap(page, '.gym [data-gymgo]'), pole = (id, i, k, d) => `[data-pole="${id}|${i}|${k}|${d}"]`, wybierz = async (page, k, v) => { await tap(page, `[data-swyb="${k}"]`); await tap(page, `[data-sopc="${k}"][data-v="${v}"]`); };
const NOGI = { nog: { legpress: 1 } }, L1 = pole('legpress', 0, '', 'w'), P1 = pole('legpress', 0, '', 'r');
async function przeciagnij(page, q, dx, kroki, ms) {
  await page.evaluate(([q, dx, n, ms]) => {
    const e = document.querySelector('#main ' + q), r = e.getBoundingClientRect(), y = r.top + r.height / 2, x = r.left + r.width / 2, f = (t, a, ts) => { const v = new PointerEvent(t, { bubbles: true, pointerId: 9, clientX: a, clientY: y, isPrimary: true }); Object.defineProperty(v, 'timeStamp', { value: ts }); e.dispatchEvent(v); };
    f('pointerdown', x, 0); f('pointermove', x + Math.sign(dx) * 8, 1); for (let i = 1; i <= n; i++) f('pointermove', x + Math.sign(dx) * 8 + dx * i / n, 1 + ms * i / n); f('pointerup', x + dx, ms + 2);
  }, [q, dx, kroki, ms]);
}

test('Cały trening: jedno dotknięcie na serię, na końcu ciężary na następny raz', async ({ miara, page }) => {
  await otworz(page); await start(page); const n = await page.evaluate(() => GYM.ile(S.gym.run)[1]); expect(n).toBe(12);
  for (let i = 0; i < n; i++) {
    await ok(page); if (i === n - 1) break;
    await expect(oc(page)).toHaveText('pomiń przerwę'); await expect(page.locator('#main .te')).toHaveCount(1);
    expect(await page.evaluate(() => { const t = document.querySelector('#main .te .spt').getBoundingClientRect(); return t.top >= 0 && t.bottom <= document.getElementById('ses_dol').getBoundingClientRect().top; }), 'następna seria widoczna').toBe(true);
    await ok(page);
  }
  await expect(oa(page)).toHaveText('Zakończ trening'); await ok(page); await expect(page.locator('#gym_pod')).toContainText('12 serii'); await expect(page.locator('#gym_pod .sna2 li')).toHaveCount(4); await expect(page.locator('#ses_dol')).toHaveCount(0);
  expect(await miara.bezPoziomego()).toBe(true);
});

test('Czas w zdaniu: suwak zmienia liczbę ćwiczeń, a plan zostaje', async ({ miara, page }) => {
  await otworz(page); await tap(page, '[data-swyb="czas"]'); const c = page.locator('#ses_min');
  await c.fill('30'); await expect(page.locator('#main .scw')).toHaveCount(3); await expect(page.locator('#ses_z')).toContainText('30 minut'); await c.fill('60'); await expect(page.locator('#main .scw')).toHaveCount(7); await expect(page.locator('#main .sw2').first()).toContainText('18 serii'); await c.fill('15'); const ile = await page.locator('#main .scw').count(); expect(ile).toBeLessThan(3);
  await start(page); expect([(await run(page)).min, (await run(page)).L.length, await page.evaluate(() => S.gym.min)]).toEqual([15, ile, 45]); expect(await miara.bezPoziomego()).toBe(true);
});

test('Wpis klawiaturą telefonu, także po drugim dotknięciu; ciężar przechodzi na kolejne serie', async ({ miara, page }) => {
  await otworz(page); await start(page); await tap(page, L1); await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--kb').trim())).toBe('260px');
  await tap(page, L1); await page.keyboard.type('77,5'); await expect(page.locator(L1)).toHaveValue('77,5'); await expect(page.locator(pole('legpress', 2, '', 'w'))).toHaveValue('77,5');
  await page.keyboard.press('Enter'); await expect(page.locator(P1)).toBeFocused(); await page.keyboard.type('11'); await ok(page); expect((await run(page)).s.legpress).toEqual([[77.5, 11]]); expect(await miara.bezPoziomego()).toBe(true);
});

test('Puste pole bez wpisu wraca do poprzedniej liczby', async ({ miara, page }) => {
  await otworz(page); await start(page); await tap(page, L1); await expect(page.locator(L1)).toHaveValue(''); await page.evaluate(() => document.activeElement.blur()); await expect(page.locator(L1)).toHaveValue('82,5'); await expect(oa(page)).toHaveText('82,5 kg × 8');
});

test('Przesuwanie liczby palcem: wolno dokładnie, szybko dużo, bez otwierania klawiatury', async ({ miara, page }) => {
  await otworz(page); await start(page); await przeciagnij(page, L1, 56, 8, 1000); await expect(page.locator(L1)).toHaveValue('87,5'); await przeciagnij(page, L1, 56, 4, 40); expect(await page.evaluate(() => sesWart('legpress', 0, null).w)).toBeGreaterThan(105); await expect(page.locator(L1)).not.toBeFocused();
});

test('Pomyłka: 825 odrzucone, 140 trzeba potwierdzić', async ({ miara, page }) => {
  await otworz(page); await start(page); await tap(page, L1); await page.keyboard.type('825'); await ok(page); await expect(page.locator('#toast')).toContainText('500'); expect((await run(page)).s).toEqual({});
  await page.keyboard.type('140'); await ok(page); await expect(oa(page)).toHaveText('Na pewno 140 kg?'); expect((await run(page)).s).toEqual({}); await ok(page); expect((await run(page)).s.legpress).toEqual([[140, 8]]);
});

test('Każda noga osobno: własny ciężar, słabsza zaczyna, przerwa po obu, zapas po ostatniej serii', async ({ miara, page }) => {
  await otworz(page, NOGI); await start(page); await expect(oc(page)).toHaveText('lewa noga, seria 1'); await ok(page); await expect(oc(page)).toHaveText('prawa noga, seria 1');
  await tap(page, pole('legpress', 0, 1, 'w')); await page.keyboard.type('45'); await ok(page); await expect(oc(page)).toHaveText('pomiń przerwę'); const s = (await run(page)).s; expect([s['legpress:l'][0][0], s['legpress:p'][0][0]]).toEqual([37.5, 45]);
  await ok(page); for (const k of [0, 1]) { await expect(oc(page)).toContainText('seria 2'); await ok(page); expect(k).toBeLessThan(2); } await ok(page); await ok(page);
  await expect(page.locator('#ses_zap')).toContainText('Lewa: ile jeszcze dasz radę?'); const a = await page.evaluate(() => GYM.nogi(S.gym.log, S.gym.run, 'legpress').a); await tap(page, '[data-szap="2"]'); await expect(page.locator('#gym_done')).toBeFocused();
  expect(await page.evaluate(() => GYM.nogi(S.gym.log, S.gym.run, 'legpress').a)).toBeGreaterThan(a); await expect(page.locator('#ses_zap')).toBeEmpty(); expect((await run(page)).s['legpress:l'][2][2]).toBe(2); expect(await miara.bezPoziomego()).toBe(true);
});

test('Plan dla słabszej nogi włącza trzy ćwiczenia osobno i zostaje po przeładowaniu', async ({ miara, page }) => {
  await otworz(page, NOGI); await tap(page, '[data-skarta="legpress"]'); await tap(page, '[data-splan]'); await expect(page.locator('#main .ssi')).toContainText('Plan włączony'); expect(await page.evaluate(() => Object.keys(S.gym.nog).sort())).toEqual(['calf', 'legcurl', 'legpress']);
  await tap(page, '[data-swst]'); await start(page); await expect(page.locator('#scw_calf .sg2[id]')).toHaveCount(3);
});

test('Karta: model się rusza i zatrzymuje, trzy punkty, ciężar zmienia kolor mięśni tylko tej nogi', async ({ miara, page }) => {
  test.slow(); await page.emulateMedia({ reducedMotion: 'no-preference' }); await otworz(page, NOGI); await page.evaluate(() => { S.still = false; }); await tap(page, '[data-skarta="legpress"]'); await expect(page.locator('#ses_h')).toBeFocused();
  await expect(page.locator('.spk:not([hidden])')).toHaveCount(3, { timeout: 30000 }); const t = async () => { await page.clock.runFor(200); return page.evaluate(() => SES_M.sc.t); }, a = await t(); await expect.poll(t).not.toBe(a); await tap(page, '[data-sgra]'); const b = await t(); expect(await t()).toBe(b);
  const kolor = () => page.evaluate(() => { const { D, Q } = SES_M.sc.mesh; let l = 0, p = 0; for (let i = 0; i < D.length; i++) if (Q[i * 3] >= 0) l = Math.max(l, D[i]); else p = Math.max(p, D[i]); return [l, p]; }), k0 = await kolor();
  await page.locator('[data-ssw="legpress|0|0"]').fill('47.5'); const k1 = await kolor(); expect(k1[0]).toBeGreaterThan(k0[0] + 0.1); expect(k1[1]).toBeCloseTo(k0[1], 5); await expect(page.locator('#ses_ow0')).toHaveText('47,5');
  await tap(page, '[data-spk="1"]'); await expect(page.locator('#ses_k1')).toHaveClass(/wsk/); expect(await miara.bezPoziomego()).toBe(true);
});

test('Różne kilogramy, podobny wysiłek: karta mówi to wprost i podaje następny krok', async ({ miara, page }) => {
  await otworz(page, NOGI); await tap(page, '[data-skarta="legpress"]'); const e = page.locator('#ses_rn'); await expect(e).toContainText('Obie nogi mają podobnie ciężko, choć kilogramy są inne'); await expect(e).toContainText('Następny krok');
  await page.locator('[data-ssw="legpress|0|1"]').fill('55'); await expect(e).toContainText('Prawa ma teraz ciężej'); await expect(e).toContainText('Na dziś pasuje: lewa');
});

test('„Dlaczego to ćwiczenie dziś”: przy pierwszej karcie otwarte, potem zwinięte', async ({ miara, page }) => {
  await otworz(page); await tap(page, '[data-skarta="legpress"]'); const d = page.locator('#fold_sesdl'); await expect(d.locator('> summary')).toHaveText(/Dlaczego to ćwiczenie dziś|Lepsze dziś/); await expect(d).toHaveAttribute('open', '');
  await tap(page, '[data-swst]'); await expect(page.locator('#main .scw [data-skarta="legpress"]')).toBeFocused(); await tap(page, '[data-skarta="dbohp"]'); await expect(page.locator('#ses_h')).toHaveText('Wyciskanie hantli nad głowę'); await expect(d).not.toHaveAttribute('open'); await d.locator('> summary').click(); await expect(d.locator('.spo li').first()).toBeVisible();
});

test('Ból: do 3 bez dokładania, powyżej 3 ćwiczenia omijane; odpowiedź nie jest zapisywana', async ({ miara, page }) => {
  await otworz(page); await wybierz(page, 'bol', 'kolano'); await expect(page.locator('#scw_legpress')).toContainText('80 kg, bez dokładania przez ból'); await page.locator('#ses_ile').fill('5'); await expect(page.locator('#scw_legpress')).toHaveCount(0);
  await page.locator('#ses_ile').fill('2'); await expect(page.locator('#scw_legpress')).toHaveCount(1); expect(await page.evaluate(() => { save(); return JSON.stringify(Object.entries(localStorage)).includes('kolano'); })).toBe(false);
  await wybierz(page, 'bol', ''); await expect(page.locator('#scw_legpress')).toContainText('82,5 kg ↑'); expect(await miara.bezPoziomego()).toBe(true);
});

test('Osoba zaczynająca: pasek prosi o ciężar i prowadzi do pola', async ({ miara, page }) => {
  await otworz(page, { log: {} }); await start(page); await expect(oa(page)).toHaveText('Wpisz ciężar'); await ok(page); await expect(page.locator(L1)).toBeFocused(); await page.keyboard.type('40'); await ok(page);
  expect((await run(page)).s.legpress).toEqual([[40, 8]]); await expect(page.locator(pole('legpress', 1, '', 'w'))).toHaveValue('40');
});

test('Podciąganie: za trudne bez siły, po odpowiedzi w zdaniu do wyboru, bez dodatkowych kg', async ({ miara, page }) => {
  await otworz(page); await tap(page, '[data-skarta="dbrow"]'); const d = page.locator('#fold_sesdl'); await expect(d.locator('[data-zna="podciag"]')).toHaveCount(0); await expect(d.locator('[data-skarta="podciag"]')).toContainText('za trudne');
  await wybierz(page, 'u_podciag', 6); await tap(page, '[data-zna="podciag"]'); await expect(page.locator('#ses_h')).toContainText('Podciąganie'); await tap(page, '[data-swst]'); await start(page); await tap(page, '[data-sok="podciag|0|"]'); expect((await run(page)).s.podciag).toEqual([[0, 6]]);
});

test('Dodanie brzucha z listy i pominięcie ćwiczenia; pominięcie w sesji cofa „Cofnij”', async ({ miara, page }) => {
  await otworz(page); await tap(page, '[data-skat]'); await tap(page, '[data-skarta="allah"]'); await expect(page.locator('#fold_sesdl')).toContainText('Plan nie ma innego ćwiczenia na brzuch'); await tap(page, '[data-sdod="allah"]'); await expect(page.locator('#scw_allah')).toBeVisible();
  await start(page); expect((await run(page)).L.at(-1)[0]).toBe('allah'); await tap(page, '[data-skarta="dbrow"]'); await tap(page, '[data-spom]'); await expect(page.locator('#scw_dbrow')).toHaveCount(0); await page.locator('#toast [data-undo]').click(); await expect(page.locator('#scw_dbrow')).toHaveCount(1);
});

test('Każde ćwiczenie ma model bez błędów w obu fazach ruchu i trzy punkty techniki', async ({ miara, page }) => {
  test.slow(); await otworz(page); await page.waitForFunction(() => SES_M.stan === 'jest', null, { timeout: 30000 });
  expect(await page.evaluate(() => {
    const c = document.createElement('canvas'); document.body.append(c); const s = new RUCH.Scena(c, sesOpt({})), zle = []; s.B.draw = () => {}; // liczy się kształt, nie obraz: bez karty graficznej rysowanie trwa minuty
    
    for (const id of Object.keys(GYM.EX)) { if (!RUCH.POZY[id]) { zle.push('brak pozy: ' + id); continue; } for (const j of GYM.EX[id].nog ? [false, true] : [false]) for (const t of [0, 1]) { s.t = t; s.ustaw({ sex: 'm', cm: 178, w: 92 }, id, PARTIE.wagi([id]), [0.5, 0.5], j); let lo = 99, dobre = true; for (let i = 0; i < s.P.length; i++) { if (!Number.isFinite(s.P[i])) dobre = false; if (i % 3 === 1) lo = Math.min(lo, s.P[i]); } if (!dobre || lo < -0.4) zle.push(`${id} ${t} ${lo.toFixed(2)}`); } }
    s.zwolnij(); c.remove(); return zle;
  })).toEqual([]);
});

test('Wyjście z Treningu w trakcie przygotowania modelu przerywa je, a powrót kończy', async ({ miara, page }) => {
  // wyjście w tej samej chwili, w której trwa przygotowanie: między dwoma poleceniami testu model zdążyłby się przygotować
  await otworz(page); await page.waitForFunction(() => { if (SES_M.stan !== 'czeka' || !globalThis.RUCH) return false; S.tab = 'day'; render(); return true; }, null, { polling: 4 });
  await expect.poll(() => page.evaluate(() => [SES_M.stan, document.querySelectorAll('canvas.sukr').length])).toEqual(['', 0]);
  await page.evaluate(() => { S.tab = 'train'; render(); }); await page.waitForFunction(() => [...document.querySelectorAll('canvas[data-mini]')].every((c) => c.dataset.jest), null, { timeout: 30000 });
});

test('Bez sieci i bez WebGL karta zostaje użyteczna: opis, suwak ciężaru i powrót', async ({ miara, page, context }) => {
  await context.route(/(cialo[\w-]*|ruch)\.js/, (r) => r.abort()); await otworz(page); await tap(page, '[data-skarta="dbohp"]'); await expect(page.locator('#ses_sc')).toContainText('Model wymaga internetu'); await expect(page.locator('.skr li')).toHaveCount(3); await page.locator('[data-ssw]').fill('16'); await expect(page.locator('#ses_ow0')).toHaveText('16');
  await context.unroute(/(cialo[\w-]*|ruch)\.js/); await page.evaluate(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await tap(page, '[data-swst]'); await tap(page, '[data-skarta="dbrow"]'); await expect(page.locator('#ses_sc')).toContainText('nie pokaże modelu 3D', { timeout: 20000 }); await tap(page, '[data-swst]'); await expect(page.locator('#main .scw')).toHaveCount(4);
});
