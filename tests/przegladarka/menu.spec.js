// Menu C1+ (30.11.2026, makieta miara-posilki-filtry.html): 5 miejsc z podpisem 13 px na każdej szerokości, wybór w pastylce
// (W2 od 30.11.2026: wypełnienie --sel, ikona --on-sel, pogrubienie), „Dodaj” wypełniony w środku, „Ja” = Zdrowie i Ustawienia z przełącznikiem na górze ekranu.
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

test('aktywne miejsce: pastylka wypełniona (W2) i pogrubienie; „Dodaj” wypełniony zielenią, inaczej niż pastylka', async ({ page }) => {
  await open(page, 'train');
  const s = await page.evaluate(() => {
    const on = document.querySelector('nav.tabs button.on'), add = document.querySelector('nav.tabs [data-addsheet] svg'), cs = getComputedStyle(on.querySelector('svg'));
    return { tab: on.dataset.tab, cur: on.getAttribute('aria-current'), fw: getComputedStyle(on).fontWeight, sh: cs.boxShadow, bg: cs.backgroundColor, addBg: getComputedStyle(add).backgroundColor };
  });
  expect(s.tab).toBe('train');
  expect(s.cur).toBe('page');
  expect(Number(s.fw)).toBeGreaterThanOrEqual(700);
  expect(s.bg).not.toBe(s.addBg);
  expect(s.bg).not.toBe('rgba(0, 0, 0, 0)');
  expect(s.addBg).not.toBe('rgba(0, 0, 0, 0)');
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
  await expect(page.locator('nav.tabs [aria-current="page"]')).toHaveAttribute('aria-label', 'Ja: Zdrowie i Ustawienia');
});

// Uwaga rady 30.11 (specjalista dostępności, WCAG 2.5.3 Label in Name): nazwa każdego miejsca zawiera widoczny podpis,
// a czytnik dostaje przycisk z tą nazwą i stanem „bieżąca strona” (aria-current). Ręczny odsłuch VoiceOver zostaje po stronie właściciela.
test('nazwy dla czytnika: każda zawiera widoczny podpis, bieżące miejsce ma aria-current', async ({ page }) => {
  await open(page, 'set');
  const r = await page.evaluate(() => [...document.querySelectorAll('nav.tabs button')].map((b) => ({ n: b.getAttribute('aria-label'), l: b.querySelector('span.l').textContent, c: b.getAttribute('aria-current') })));
  for (const b of r) expect(b.n.toLowerCase(), b.l).toContain(b.l.toLowerCase());
  expect(r.filter((b) => b.c === 'page').map((b) => b.n)).toEqual(['Ja: Zdrowie i Ustawienia']);
  await expect(page.getByRole('button', { name: 'Ja: Zdrowie i Ustawienia' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('group', { name: 'Ja: Zdrowie i Ustawienia' }).getByRole('button', { name: 'Ustawienia' })).toHaveAttribute('aria-pressed', 'true');
});

// Uwaga rady 30.11 (inżynier jakości): licznik „do zrobienia” przy „Dzień” nie zasłania środka ikony ani podpisu i nie wychodzi poza przycisk i ekran.
test('licznik przy „Dzień”: nie zasłania środka ikony ani podpisu, mieści się w przycisku', async ({ page }) => {
  await open(page, 'meals');
  await page.evaluate(() => { S.meas[todayKey()] = {}; S.days[todayKey()] = []; S.pain = {}; render(); });
  const g = await page.evaluate(() => {
    const b = document.querySelector('nav.tabs [data-tab="day"]'), q = (e) => e.getBoundingClientRect();
    const B = q(b), I = q(b.querySelector('svg')), L = q(b.querySelector('span.l')), K = q(b.querySelector('.badge'));
    return { B: [B.left, B.top, B.right, B.bottom], icx: I.left + I.width / 2, icy: I.top + I.height / 2, L: [L.left, L.top, L.right, L.bottom], K: [K.left, K.top, K.right, K.bottom], vw: document.documentElement.clientWidth };
  });
  const [kl, kt, kr, kb] = g.K;
  expect(kl >= g.B[0] - 0.5 && kt >= g.B[1] - 0.5 && kr <= g.B[2] + 0.5 && kb <= g.B[3] + 0.5, 'licznik w przycisku').toBe(true);
  expect(kr).toBeLessThanOrEqual(g.vw);
  expect(g.icx < kl || g.icx > kr || g.icy < kt || g.icy > kb, 'środek ikony odsłonięty').toBe(true);
  expect(kb <= g.L[1] || kt >= g.L[3] || kr <= g.L[0] || kl >= g.L[2], 'podpis odsłonięty').toBe(true);
});
