// Usuwanie ochoty w „Zapisane dziś”. Pokaz nie ma dzisiejszych ochot, więc ogólny test celów dotyku
// nie widzi przycisku usuwania: tu wpisujemy dwie ochoty na dziś i sprawdzamy cel 44 px, fokus po usunięciu i „Cofnij”.
const { test, expect } = require('./pomocnicze');

// Pomiary dnia, „Więcej na dziś” i „Zapisane dziś” otwarte; ochoty na dziś wpisane przed rysowaniem
async function zOchotami(miara, page, ochoty) {
  await miara.otworz({ tab: 'day' });
  await page.evaluate((L) => { OPEN_F.add('pomiary'); OPEN_F.add('dzien'); OPEN_F.add('zapisane'); S.urges[todayKey()] = L; render(); }, ochoty);
}
const DWIE = [{ h: 9, trig: 'stres', out: 'plan' }, { h: 21, trig: 'nuda', out: 'minela' }];

test('przycisk usuwania ochoty ma cel dotyku co najmniej 44 × 44 px', async ({ miara, page }) => {
  await zOchotami(miara, page, DWIE);
  const b = page.locator('[data-delurge]');
  await expect(b).toHaveCount(2);
  for (const r of await b.evaluateAll((L) => L.map((e) => e.getBoundingClientRect()).map((r) => ({ w: r.width, h: r.height })))) {
    expect(r.w).toBeGreaterThanOrEqual(44); expect(r.h).toBeGreaterThanOrEqual(44);
  }
});

test('po usunięciu ochoty fokus zostaje w liście, a „Cofnij” przywraca wpis', async ({ miara, page }) => {
  await zOchotami(miara, page, DWIE);
  await page.locator('[data-delurge="1"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-delurge]')).toHaveCount(1);
  const gdzie = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.getAttribute('aria-label') || a.textContent || a.tagName).trim() : 'BODY'; });
  expect(gdzie).not.toBe('BODY');
  await page.locator('#toast button', { hasText: 'Cofnij' }).click();
  await expect(page.locator('[data-delurge]')).toHaveCount(2);
  expect(await page.evaluate(() => S.urges[todayKey()].map((u) => u.trig))).toEqual(['stres', 'nuda']);
});

// Po usunięciu jedynej ochoty sekcja „Ochoty” znika; fokus ma zostać w „Zapisane dziś”,
// a strona nie może przeskoczyć na górę (przewinięcie zmienia się najwyżej o tyle, o ile skróciła się strona po zniknięciu bloku „Ochoty”).
// Wysokości 560 i 600 px (27.11.2026): z paskiem nad menu przeglądarka (zakotwiczenie przewinięcia) przewijała o 56-76 px więcej, niż skróciła się strona
for (const H of [0, 600, 560]) test('po usunięciu ostatniej ochoty fokus zostaje w „Zapisane dziś”, bez skoku na górę strony' + (H ? ' (wysokość ' + H + ' px)' : ''), async ({ miara, page }) => {
  if (H) await page.setViewportSize({ width: page.viewportSize().width, height: H });
  await zOchotami(miara, page, [{ h: 21, trig: 'nuda', out: 'minela' }]);
  const del = page.locator('[data-delurge="0"]');
  await del.focus();
  await del.evaluate((b) => b.scrollIntoView({ block: 'center' }));
  // Długość treści bez dolnego odstępu, bo komunikat dokłada go na chwilę
  const tresc = () => page.evaluate(() => { const a = document.activeElement; return { y: window.scrollY, h: document.documentElement.scrollHeight - parseFloat(getComputedStyle(document.querySelector('main')).paddingBottom), txt: (a.textContent || '').trim(), tag: a.tagName, gora: a.getBoundingClientRect().top }; });
  const przed = await tresc();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-delurge]')).toHaveCount(0);
  const po = await tresc();
  expect(po.tag).toBe('SUMMARY');
  expect(po.txt.startsWith('Zapisane dziś')).toBe(true);
  // Dalej niż o skrócenie treści tylko wtedy, gdy trzeba odsłonić nagłówek z fokusem: wtedy stoi tuż pod górną krawędzią
  expect(po.gora).toBeGreaterThanOrEqual(0);
  if (Math.abs(przed.y - po.y) > przed.h - po.h + 1) expect(po.gora).toBeLessThanOrEqual(100);
});

// Sposoby na ochotę: przy powodzie widać sposób i czas, dotknięcie powodu startuje odliczanie sposobu.
test('ochota: ekran powodów ze sposobem przy każdym powodzie mieści się w 40 słowach pierwszego widoku', async ({ miara, page }) => {
  await miara.otworz({ tab: 'sos', stan: { sosStep: 'trig' } });
  await expect(page.locator('[data-trig="stres"]')).toContainText('Nazwij myśl, 3 min');
  const n = await miara.slowa();
  expect(n, `słowa w pierwszym widoku: ${n}`).toBeLessThanOrEqual(40);
});

test('ochota: powód „Stres w pracy” od razu startuje odliczanie 3 minut z nazwą sposobu', async ({ miara, page }) => {
  await miara.otworz({ tab: 'sos', stan: { sosStep: 'trig' } });
  await page.locator('[data-trig="stres"]').click();
  await expect(page.locator('#main h2', { hasText: 'Teraz: nazwij myśl' })).toBeVisible();
  await expect(page.locator('#sosclock')).toHaveText(/^(3:00|2:5\d)$/);
  await expect(page.locator('[data-sosstart]')).toHaveCount(0);
  await page.locator('[data-tab="day"]').first().click();
});

// Koniec odliczania: zegar zamienia się w pytanie z odpowiedziami, widocznymi bez przewijania
test('ochota: po 3 minutach zegar zamienia się w pytanie „Jak teraz?” z odpowiedziami w pierwszym widoku', async ({ miara, page }) => {
  await miara.otworz({ tab: 'sos', stan: { sosStep: 'trig', seenNew: {} }, czas: '2026-12-07T13:00:00' });
  await page.locator('[data-trig="stres"]').click();
  await expect(page.locator('#sosclock')).toBeVisible();
  await page.clock.runFor(185000);
  await expect(page.locator('#main h2', { hasText: 'Minęły 3 minuty. Jak teraz?' })).toBeVisible();
  await expect(page.locator('#sosclock')).toHaveCount(0);
  await expect(page.locator('#main h2', { hasText: 'Po przerwie' })).toHaveCount(0);
  // Ostatnia odpowiedź nad dolnym menu i nad komunikatem „Minęły 3 minuty”
  const m = await page.evaluate(() => { const t = (s) => { const e = document.querySelector(s); return e && e.offsetHeight ? e.getBoundingClientRect().top : innerHeight; };
    return { dol: document.querySelector('[data-sosout="inne"]').getBoundingClientRect().bottom, gora: Math.min(innerHeight, t('.tabs'), t('#toast.show')) }; });
  expect(m.dol, `odpowiedź do ${m.dol} px, wolne do ${m.gora} px`).toBeLessThanOrEqual(m.gora);
  await page.locator('[data-sosout="minela"]').click();
  expect(await page.evaluate(() => S.urges[todayKey()].at(-1))).toMatchObject({ trig: 'stres', out: 'minela', way: 'mysl' });
});

test('ochota: koniec odliczania nie przerysowuje ekranu w trakcie pisania planu', async ({ miara, page }) => {
  await miara.otworz({ tab: 'sos', stan: { sosStep: 'trig', seenNew: {} }, czas: '2026-12-07T13:00:00' });
  await page.locator('[data-trig="stres"]').click();
  await page.locator('details[data-fold="sosplan"] summary').click();
  const pole = page.locator('textarea[data-k="ifthen"]');
  await pole.focus();
  await page.clock.runFor(185000);
  await expect(pole).toBeFocused();
  await expect(page.locator('#sosclock')).toHaveText('0:00');
});
