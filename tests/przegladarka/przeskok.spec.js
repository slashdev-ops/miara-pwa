// Koniec okna „Cofnij” zmienia sam napis przycisku. Treść ekranu nie może się wtedy przesunąć: nic nie zostało dotknięte,
// więc osoba, która właśnie sięga do następnej rzeczy, trafiłaby obok.
const { test, expect } = require('./pomocnicze');

const CZAS = '2026-12-07T13:00:00';
const otworz = async (miara, page, o) => {
  await miara.otworz({ czas: CZAS, ...o });
  await page.evaluate(() => { S.toastLen = 'std'; S.days[todayKey()] = []; });
  if (o.przed) await page.evaluate(o.przed);
  await page.evaluate(() => document.fonts.ready.then(() => { render(); window.scrollTo(0, 0); }));
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 10000);
};
const spokoj = (page) => page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => null))));
// Położenie każdego widocznego elementu ekranu, niezależnie od przewinięcia; bez wnętrza grafik, bo zwierzak się rusza
const zapamietaj = (page) => page.evaluate(() => {
  const gora = (e) => e.getBoundingClientRect().top + scrollY;
  window.przedKoncem = [...document.querySelectorAll('#main *')].filter((e) => e.checkVisibility() && !e.ownerSVGElement).map((e) => [e, gora(e)]);
  return window.przedKoncem.length;
});
const przesuniete = (page) => page.evaluate(() => window.przedKoncem
  .map(([e, y]) => ({ e, o: e.isConnected ? Math.round(e.getBoundingClientRect().top + scrollY - y) : null }))
  .filter((x) => x.o === null || Math.abs(x.o) > 1)
  .map((x) => `${x.e.tagName.toLowerCase()} „${x.e.textContent.trim().slice(0, 30)}” o ${x.o} px`).slice(0, 3));

const EKRANY = [
  { nazwa: 'Posiłki, plan dnia', tab: 'meals', btn: '.prow [data-addmeal]' },
  { nazwa: 'Posiłki w Skupieniu', tab: 'meals', btn: '.prow [data-addmeal]', przed: () => { S.focus = true; } },
  { nazwa: 'Posiłki, lista dań', tab: 'meals', btn: '#mlist [data-addmeal]', przed: () => { render(); open.add(filtered()[0].m.id); } },
  { nazwa: 'przepis', tab: 'recipe', btn: '[data-addmeal]', przed: () => { S.recipe = 'o1'; } },
  { nazwa: 'zamówione', tab: 'meals', btn: '[data-ordsave]', przed: () => { S.ord = { add: {} }; OPEN_F.add('zamowione'); } },
  { nazwa: 'Trening', tab: 'train', btn: '[data-addtrain]', przed: () => { S.tr.min = '45'; S.tr.cat = 'silownia'; } },
  { nazwa: 'Mój dzień, według planu', tab: 'day', btn: '[data-dayplan]', przed: () => { S.once = true; } },
];
for (const e of EKRANY) test(`koniec okna „Cofnij” nie przesuwa ekranu: ${e.nazwa}`, async ({ miara, page }) => {
  await otworz(miara, page, e);
  const btn = page.locator('#main ' + e.btn).first(), napis = btn.locator('.act-l');
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(napis).toContainText('Cofnij');
  await spokoj(page);
  expect(await zapamietaj(page)).toBeGreaterThan(10);
  await page.clock.runFor(6000);
  await expect(napis).not.toContainText('Cofnij');
  await spokoj(page);
  expect(await przesuniete(page)).toEqual([]);
});
