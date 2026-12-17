// Testy wspólnych kroków z pomocnicze.js: otwarcie z danymi pokazu, stan ekranu, liczenie słów, przewijanie w poziomie, zbieranie błędów strony.
const { test, expect } = require('./pomocnicze');

test('otworz: dane pokazu, wybrany ekran i stan, strona na górze', async ({ miara, page }) => {
  await miara.otworz({ tab: 'sos', stan: { sosStep: 'trig' } });
  await expect(page.locator('[data-trig="stres"]')).toBeVisible();
  expect(await page.evaluate(() => [S.tab, S.onb, scrollY])).toEqual(['sos', true, 0]);
});

test('otworz: stały zegar ustawia datę strony', async ({ miara, page }) => {
  await miara.otworz({ czas: '2026-12-07T13:00:00' });
  expect(await page.evaluate(() => todayKey())).toBe('2026-12-07');
});

test('slowa: liczy słowa pierwszego widoku bez banera pokazu i zwiniętej treści', async ({ miara, page }) => {
  await miara.otworz({ tab: 'sos', stan: { sosStep: 'trig' } });
  const n = await miara.slowa();
  expect(n).toBeGreaterThan(5);
  await page.evaluate(() => { document.getElementById('main').innerHTML = '<p>jedno dwa 3</p><details><summary>cztery</summary><p>ukryte słowa</p></details>'; });
  expect(await miara.slowa()).toBe(4);
});

test('bezPoziomego: strona nie przewija się w poziomie', async ({ miara }) => {
  await miara.otworz({ tab: 'train' });
  expect(await miara.bezPoziomego()).toBe(true);
});

test('bledy: błąd strony trafia do listy (sprawdzana po każdym teście)', async ({ miara, page }) => {
  await miara.otworz();
  await page.evaluate(() => setTimeout(() => { throw new Error('próba'); }));
  await expect.poll(() => miara.bledy.length).toBe(1);
  miara.bledy.length = 0; // błąd celowy: lista wyczyszczona, żeby sprawdzenie po teście przeszło
});
