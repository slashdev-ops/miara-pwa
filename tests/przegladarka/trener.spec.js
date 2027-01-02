// Trener mentalny w sekcji siłowni: „Jak dziś z siłami?”, krótsza sesja, plan „jeśli, to”, telefony wsparcia.
// Układ przy szerokości projektu, fokus po każdej odpowiedzi (WCAG 2.4.3), zapis samego planu, usunięcie z „Cofnij”.
const { test, expect } = require('./pomocnicze');

const CZAS = '2026-12-08T13:00:00';
const LOG = { legpress: [{ d: '2026-12-04', s: [[80, 10], [80, 10], [80, 9]] }] };
const otworz = async (miara, page, gym) => {
  // dane własne, nie pokaz: pokaz nie zapisuje, a testy sprawdzają stan po przeładowaniu
  await page.clock.install({ time: new Date(CZAS) });
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.gym);
  await page.evaluate((g) => {
    SHEET = false; S.onb = true; S.tab = 'train'; S.tips = { train: 1 }; S.lite = false; S.focus = false; S.knee = { start: '', sessions: [], morning: {}, days: [2, 4, 6], tmpPain: null, tmpCramp: null };
    S.gym = GYM.fix(Object.assign({ min: 45, dni: 3, next: 'B', seen: true }, g)); save(); render(); window.scrollTo(0, 0);
  }, gym || { log: LOG });
};
const slowo = (page) => page.locator('#main [data-swyb="sily"]');
const sily = async (page, k) => { if (await slowo(page).getAttribute('aria-expanded') !== 'true') await slowo(page).click(); await page.locator(`#main .trens [data-sily="${k}"]`).click(); };
const cele = async (page) => expect(await page.evaluate(() => [...document.querySelectorAll('#main .gym :is(button, a, summary)')].filter((e) => e.offsetHeight && !e.closest('.srcl')).map((e) => [e.textContent.trim().slice(0, 30), Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]).filter((x) => x[1] < 44 || x[2] < 44))).toEqual([]);
// ✓ zaznaczenia nie wchodzi na napis, napis nie wychodzi poza kafelek
const kafelki = async (page) => expect(await page.evaluate(() => [...document.querySelectorAll('#main .gym :is(.trens, .trenc) .chip')].map((t) => {
  const b = t.getBoundingClientRect(), L = [], w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const r = document.createRange(); r.selectNodeContents(w.currentNode); L.push(...r.getClientRects()); }
  return [t.textContent, L.some((x) => x.right > b.right - 15 && x.top < b.top + 17), L.some((x) => x.left < b.left || x.right > b.right), L.length];
}).filter((x) => x[1] || x[2] || x[3] > 1))).toEqual([]);

test('Cztery odpowiedzi po dotknięciu słowa w zdaniu, „Zaczynam” dalej w górnej połowie ekranu', async ({ miara, page }) => {
  await otworz(miara, page);
  await page.setViewportSize({ width: page.viewportSize().width, height: 844 });
  const go = await page.locator('#main [data-gymgo]').first().boundingBox();
  expect(go.y + go.height).toBeLessThanOrEqual(422);
  await slowo(page).click(); await expect(slowo(page)).toBeFocused(); await expect(page.locator('#main .trens button')).toHaveCount(4);
  await cele(page);
  expect(await miara.bezPoziomego()).toBe(true);
});

test('„Mniej siły”: krótsza sesja, fokus na słowie, sesja z jedną serią przetrwa przeładowanie', async ({ miara, page }) => {
  await otworz(miara, page);
  await sily(page, 'mniej');
  await expect(slowo(page)).toBeFocused();
  await expect(slowo(page)).toHaveText('mniej siły');
  await expect(page.locator('#sr')).toHaveText('Krótsza sesja, po jednej serii');
  await page.locator('#main .gym [data-gymgo]').click();
  await expect(page.locator('#main .scw').first().locator('.sg1[id]')).toHaveCount(1);
  await page.reload();
  await page.waitForFunction(() => typeof S === 'object' && S.gym);
  expect(await page.evaluate(() => S.gym.run.L.every((x) => x[1] === 1))).toBe(true);
});

test('„Dziś nie dam rady”: wybór planu, fokus na planie, po przeładowaniu plan od razu; usunięcie cofa „Cofnij”', async ({ miara, page }) => {
  await otworz(miara, page);
  await sily(page, 'nie');
  await expect(page.locator('#main [data-gymgo]')).toHaveCount(0);
  await kafelki(page); await cele(page);
  await page.locator('#main [data-przesz="stres"]').click();
  await expect(page.locator('#main [data-przesz="stres"]')).toBeFocused();
  await cele(page);
  await page.locator('#main [data-planw="0"]').click();
  await expect(page.locator('#tren_p')).toBeFocused();
  await expect(page.locator('#tren_p')).toContainText('to przejdę się 10 minut i wtedy zdecyduję.');
  expect(await miara.bezPoziomego()).toBe(true);
  await page.reload();
  await page.waitForFunction(() => typeof S === 'object' && S.gym);
  await page.evaluate(() => { SHEET = false; S.tab = 'train'; render(); });
  await sily(page, 'nie');
  await expect(page.locator('#tren_p')).toContainText('to przejdę się 10 minut i wtedy zdecyduję.');
  await page.locator('#main [data-przesz="stres"]').click();
  await page.locator('#main [data-planz]').click();
  await expect(page.locator('#main [data-planw="0"]')).toBeFocused();
  await page.locator('#main [data-planx]').click();
  expect(await page.evaluate(() => S.gym.plany)).toEqual({});
  await page.locator('#toast [data-undo]').click();
  expect(await page.evaluate(() => S.gym.plany)).toEqual({ stres: 0 });
});

test('Plan z krótszą sesją: jedno dotknięcie prowadzi do niej i przenosi fokus', async ({ miara, page }) => {
  await otworz(miara, page, { log: LOG, plany: { zmecz: 0 } });
  await sily(page, 'nie');
  const k = page.locator('#main').getByRole('button', { name: 'Pokaż krótszą sesję' });
  expect(Math.abs((await k.boundingBox()).x - (await page.locator('#tren_p').boundingBox()).x), 'przycisk równo z planem').toBeLessThanOrEqual(1);
  await k.click();
  await expect(slowo(page)).toBeFocused();
  await expect(slowo(page)).toHaveText('mniej siły');
  await expect(slowo(page)).toBeInViewport();
});

test('Telefony wsparcia: trzy numery z odnośnikiem tel:, cele 44 px, bez przewijania w bok', async ({ miara, page }) => {
  await otworz(miara, page);
  await page.locator('#fold_trenpomoc > summary').click();
  const a = page.locator('#fold_trenpomoc a');
  await expect(a).toHaveCount(3);
  expect(await a.evaluateAll((L) => L.map((x) => x.getAttribute('href')))).toEqual(['tel:800702222', 'tel:116111', 'tel:112']);
  // cały numer w sekcji: zwijana część ucina to, co z niej wystaje, więc przewijanie w bok tego nie pokaże
  expect(await a.evaluateAll((L) => L.map((x) => { const r = document.createRange(); r.selectNodeContents(x); return Math.round(x.closest('.trentel').getBoundingClientRect().right - r.getBoundingClientRect().right); }))).toEqual([0, 0, 0]);
  await cele(page);
  expect(await miara.bezPoziomego()).toBe(true);
});
