// Menu: 5 miejsc z nazwą 13 px na każdej szerokości. Bieżące miejsce to kafel w kolorze ekranu, z obrysem i pogrubioną nazwą.
// Pod nazwami są dopiski z danych na dziś; kalorie, wagę i talię włącza osoba. „Ja” = Zdrowie i Ustawienia z przełącznikiem na górze ekranu.
const { test, expect } = require('@playwright/test');

async function open(page, tab) {
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate((t) => { SHEET = false; S.guide = { hidden: true, dataOk: true, seenPet: true }; delete S.jaTab; S.tab = t; render(); }, tab);
}

test('5 miejsc, podpisy 13 px w całości, cele dotyku co najmniej 44 px, nic poza ekranem', async ({ page }) => {
  await open(page, 'meals');
  const r = await page.evaluate(() => [...document.querySelectorAll('nav.tabs button')].map((b) => {
    const q = b.getBoundingClientRect(), l = b.querySelector('span.l');
    return { t: l.textContent, fs: getComputedStyle(l).fontSize, w: q.width, h: q.height, cut: l.scrollWidth > b.clientWidth + 1, right: q.right };
  }));
  expect(r.map((x) => x.t)).toEqual(['Posiłki', 'Trening', 'Dodaj', 'Dzień', 'Ja']);
  const vw = await page.evaluate(() => document.documentElement.clientWidth);
  for (const b of r) {
    expect(b.fs, b.t).toBe('13px');
    expect(b.cut, b.t).toBe(false);
    expect(b.w, b.t).toBeGreaterThanOrEqual(44);
    expect(b.h, b.t).toBeGreaterThanOrEqual(44);
    expect(b.right, b.t).toBeLessThanOrEqual(vw);
  }
});

test('bieżące miejsce: kafel w kolorze ekranu stoi pod ikoną i nazwą, także po przejściu dalej; „Dodaj” bez wypełnienia', async ({ page }) => {
  await open(page, 'train');
  for (const k of ['train', 'day', 'ja', 'meals']) {
    await page.locator(`nav.tabs [data-m="${k}"]`).click();
    const s = await page.evaluate(() => {
      const on = document.querySelector('nav.tabs [aria-current]'), R = (e) => e.getBoundingClientRect(), C = (e) => getComputedStyle(e), kaf = document.querySelector('nav.tabs .kaf'), nav = document.querySelector('nav.tabs'), l = on.querySelector('.l'), q = document.createRange(); q.selectNodeContents(l);
      return { k: on.dataset.m, ile: nav.querySelectorAll('[aria-current]').length, srodek: R(kaf).left + R(kaf).width / 2 - R(on).left - R(on).width / 2, zapas: Math.min(q.getBoundingClientRect().left - R(kaf).left, R(kaf).right - q.getBoundingClientRect().right), dol: innerHeight - R(kaf).bottom, tlo: [C(kaf).backgroundColor, C(document.body).backgroundColor, C(nav).backgroundColor], brzeg: [C(kaf).borderBottomColor, C(on).color], fw: C(l).fontWeight, add: C(nav.querySelector('.add i')).backgroundColor };
    });
    expect(s.k).toBe(k); expect(s.ile).toBe(1); expect(Math.abs(s.srodek), k).toBeLessThanOrEqual(1); expect(s.zapas, k).toBeGreaterThanOrEqual(3); expect(s.dol, k).toBeGreaterThanOrEqual(0);
    expect(s.tlo[0]).toBe(s.tlo[1]); expect(s.tlo[2]).not.toBe(s.tlo[1]); expect(s.brzeg[0]).toBe(s.brzeg[1]); expect(Number(s.fw)).toBeGreaterThanOrEqual(700); expect(s.add).toBe('rgba(0, 0, 0, 0)');
  }
});

// Dopiski: mieszczą się w swoich kolumnach przy każdym zestawie, a włączenie ich nie rusza ikon ani wysokości paska
const dane = (page, o) => page.evaluate((o) => { const k = todayKey(); Object.assign(S, { mKm: true, mKcal: false, mWaga: false, mTalia: false, mZaw: false, mZyw: true, lite: false, focus: false, pain: {} }, o); S.meas = { [k]: { w: '104,3', waist: '112,5' } }; S.days[k] = [{ kind: 'm', label: 'x', k: 300, p: 9, f: 9, c: 9 }]; render(); }, o);
// Szerokość z samego napisu, a wysokość z wiersza: zakres tekstu w pionie obejmuje też puste miejsce kroju nad i pod literami
const miara = (page) => page.evaluate(() => { const nav = document.querySelector('nav.tabs'), z = (e) => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); }, B = [...nav.querySelectorAll('button')]; return { wys: nav.offsetHeight, ikony: B.map((b) => Math.round(b.querySelector('svg').getBoundingClientRect().top)), napisy: B.flatMap((b) => [b.querySelector('.l'), b.querySelector('b')]).filter((e) => e && e.textContent).map((e) => [e.textContent, z(e).left, z(e).right, e.getBoundingClientRect().top, e.getBoundingClientRect().bottom]), cele: B.map((b) => Math.min(b.offsetWidth, b.offsetHeight)) }; });
const nachodzi = (N, vw) => { const Z = []; N.forEach(([a, l, r, t, b], i) => { if (l < 0 || r > vw) Z.push('poza: ' + a); N.slice(i + 1).forEach(([c, l2, r2, t2, b2]) => { if (l < r2 && l2 < r && t < b2 - 1 && t2 < b - 1) Z.push(`${a} / ${c}`); }); }); return Z; };
test('dopiski w każdym zestawie mieszczą się, nie nachodzą na siebie i nie ruszają ikon', async ({ page }) => {
  await open(page, 'day'); const vw = page.viewportSize().width; await dane(page, { mKm: false }); const a = await miara(page);
  for (const o of [{}, { mZaw: true }, { mWaga: true }, { mTalia: true }, { mWaga: true, mTalia: true }, { mKcal: true }, { mKcal: true, mWaga: true, mTalia: true, mZaw: true }]) {
    await dane(page, o); const b = await miara(page), n = JSON.stringify(o); expect(nachodzi(b.napisy, vw), n).toEqual([]); expect(b.ikony, n).toEqual(a.ikony); expect(b.wys, n).toBe(a.wys); expect(Math.min(...b.cele), n).toBeGreaterThanOrEqual(44);
  }
});
test('napisy bieżącego miejsca mają co najmniej 2 px do obrysu kafla, także przy 12 wpisach i wszystkich liczbach', async ({ page }) => {
  await open(page, 'day'); await dane(page, { mKcal: true });
  // Wszystkie zestawy w jednym wywołaniu: pomiar jest synchroniczny, a osobne przejścia do przeglądarki trwały w WebKit ponad pół minuty
  expect(await page.evaluate(async () => {
    await document.fonts.load('500 15px "Barlow Condensed"', 'zostałó'); await document.fonts.ready;
    const Z = [], LICZBY = { mKcal: false, mWaga: false, mTalia: false, mZaw: false }, wpisy = (n) => Array.from({ length: n }, () => ({ kind: 'm', label: 'x', k: 30, p: 1, f: 1, c: 1 }));
    for (const tab of ['meals', 'train', 'day', 'health']) for (const [o, ile] of [[{}, 12], [{ mZaw: true }, 12], [{ mWaga: true }, 12], [{ mTalia: true, mZaw: true }, 12], [{ mKcal: true, mZaw: true }, 1], [{ mKcal: true, mZaw: true }, 12], [{ mKcal: true, mWaga: true }, 1], [{ mKcal: true, mWaga: true, mTalia: true, mZaw: true }, 1]]) {
      Object.assign(S, LICZBY, o, { tab }); S.days[todayKey()] = wpisy(ile); render();
      // Kafel jest pochylony, więc jego krawędzie liczone są na wysokości górnej i dolnej linii każdego napisu
      const k = document.querySelector('nav.tabs .kaf'), r = k.getBoundingClientRect(), c = new DOMMatrix(getComputedStyle(k).transform).c, cx = r.left + r.width / 2, cy = r.top + r.height / 2, pol = k.offsetWidth / 2 - 2;
      for (const e of document.querySelectorAll('nav.tabs [aria-current] :is(.l,b)')) {
        if (!e.textContent) continue;
        const q = document.createRange(); q.selectNodeContents(e); const t = q.getBoundingClientRect(), w = e.getBoundingClientRect();
        const d = Math.min(...[w.top, w.bottom].map((y) => Math.min(t.left - (cx - pol + (y - cy) * c), cx + pol + (y - cy) * c - t.right)));
        if (d < 2) Z.push(`${tab} ${JSON.stringify(o)} ${e.textContent}: ${d.toFixed(1)}`);
      }
    }
    return Z;
  })).toEqual([]);
});
test('kalorie włączone w Ustawieniach od razu widać w menu; na wąskim telefonie zastępują inną liczbę', async ({ page }) => {
  await open(page, 'set'); await dane(page, { mWaga: true }); await expect(page.locator('nav.tabs [data-m="day"]')).toHaveAccessibleName(/waga 104,3 kg/);
  await page.evaluate(() => { document.getElementById('mKcal').closest('details').open = true; }); await page.locator('#mKcal').check();
  await expect(page.locator('nav.tabs [data-m="meals"] b')).toHaveText(/^zostało .+ kcal$/); await expect(page.locator('#mWaga')).toBeChecked({ checked: page.viewportSize().width >= 375 });
});
test('klawiatura: fokus zostaje na tym samym przycisku po przejściu i po zmianie danych', async ({ page }) => {
  await open(page, 'meals'); const t = page.locator('nav.tabs [data-m="train"]'); await t.focus(); await page.keyboard.press('Enter'); await expect(page.locator('#title')).toHaveText('Trening');
  await t.focus(); await dane(page, { mZaw: true }); await expect(t).toBeFocused();
});
test('przy bólu głowy menu ma same ikony i nazwy, a pasek nie zmienia wysokości', async ({ page }) => {
  await open(page, 'day'); await dane(page, { mWaga: true }); const a = await miara(page); await dane(page, { mWaga: true, pain: { [await page.evaluate(() => todayKey())]: {} } }); const b = await miara(page);
  expect(b.napisy.map((n) => n[0])).toEqual(['Posiłki', 'Trening', 'Dodaj', 'Dzień', 'Ja']); expect(b.wys).toBe(a.wys);
});

test('„Ja” otwiera Zdrowie, przełącznik prowadzi do Ustawień, a „Ja” potem wraca do Ustawień', async ({ page }) => {
  await open(page, 'meals');
  await page.locator('nav.tabs [aria-label="Ja: Zdrowie i Ustawienia"]').click();
  await expect(page.locator('#title')).toHaveText('Zdrowie');
  const sw = page.locator('#main .seg.jasw');
  await expect(sw.locator('[data-tab="health"]')).toHaveAttribute('aria-pressed', 'true');
  await sw.locator('[data-tab="set"]').click();
  await expect(page.locator('#title')).toHaveText('Ustawienia');
  await page.locator('nav.tabs [data-tab="meals"]').click();
  await page.locator('nav.tabs [aria-label="Ja: Zdrowie i Ustawienia"]').click();
  await expect(page.locator('#title')).toHaveText('Ustawienia');
  await expect(page.locator('nav.tabs [aria-current="page"]')).toHaveAttribute('aria-label', /^Ja: Zdrowie i Ustawienia/);
});

// WCAG 2.5.3 Label in Name: nazwa każdego miejsca zawiera widoczny podpis,
// a czytnik dostaje przycisk z tą nazwą i stanem „bieżąca strona” (aria-current). Odsłuch VoiceOver wymaga ręcznego sprawdzenia.
test('nazwy dla czytnika: każda zawiera widoczny podpis, bieżące miejsce ma aria-current', async ({ page }) => {
  await open(page, 'set');
  const r = await page.evaluate(() => [...document.querySelectorAll('nav.tabs button')].map((b) => ({ n: b.getAttribute('aria-label'), l: b.querySelector('span.l').textContent, c: b.getAttribute('aria-current') })));
  for (const b of r) expect(b.n.toLowerCase(), b.l).toContain(b.l.toLowerCase());
  expect(r.filter((b) => b.c === 'page').map((b) => b.n)).toEqual(['Ja: Zdrowie i Ustawienia']);
  await expect(page.getByRole('button', { name: 'Ja: Zdrowie i Ustawienia' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('group', { name: 'Ja: Zdrowie i Ustawienia' }).getByRole('button', { name: 'Ustawienia' })).toHaveAttribute('aria-pressed', 'true');
});
