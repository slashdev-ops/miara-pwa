// Cofanie ruchem palca w prawo: cofa o jeden poziom tak samo jak przycisk Wstecz telefonu.
// Chromium dostaje prawdziwy dotyk systemowy, WebKit zdarzenia wskaźnika, bo nie ma takiego wejścia.
// Stałe czasy w przesun() są częścią gestu (tempo, zatrzymanie palca), a nie czekaniem na aplikację.
const { test, expect } = require('./pomocnicze');

const naglowek = (page) => page.locator('body > header h1');
const menu = (page, nazwa) => page.locator('nav.tabs').getByRole('button', { name: nazwa });
const poziom = (page) => page.evaluate(() => navAt());

async function przesun(page, browserName, x, y, dx, dy = 3, { kroki = 10, ms = 16, stop = true } = {}) {
  if (browserName === 'chromium') {
    const c = await page.context().newCDPSession(page), t0 = Date.now() / 1000; let nr = 0;
    const t = (type, px, py) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }], ...(stop ? {} : { timestamp: t0 + nr++ * 0.016 }) });
    await t('touchStart', x, y);
    for (let i = 1; i <= kroki; i++) { await t('touchMove', x + dx * i / kroki, y + dy * i / kroki); await page.waitForTimeout(ms); }
    if (stop) { await page.waitForTimeout(150); await t('touchMove', x + dx, y + dy + 1); await page.waitForTimeout(60); }
    await t('touchEnd');
  } else await page.evaluate(async ([x, y, dx, dy, n, ms, stop]) => {
    const e = document.elementFromPoint(x, y), t0 = performance.now(); let nr = 0;
    // Szybki ruch ma czas zdarzeń co 16 ms, więc tempo gestu nie zależy od obciążenia komputera
    const f = (t, px, py) => { const q = new PointerEvent(t, { bubbles: true, pointerId: 5, isPrimary: true, pointerType: 'touch', clientX: px, clientY: py }); if (!stop) Object.defineProperty(q, 'timeStamp', { value: t0 + nr++ * 16 }); e.dispatchEvent(q); };
    Element.prototype.setPointerCapture = () => {};
    f('pointerdown', x, y);
    for (let i = 1; i <= n; i++) { f('pointermove', x + dx * i / n, y + dy * i / n); await new Promise((r) => setTimeout(r, ms)); }
    if (stop) await new Promise((r) => setTimeout(r, 200));
    f('pointerup', x + dx, y + dy);
  }, [x, y, dx, dy, kroki, ms, stop]);
  await expect(page.locator('html')).not.toHaveAttribute('data-gest');
}

test('ruch w prawo zamyka podekran i wraca do miejsca, z którego osoba wyszła', async ({ miara, page, browserName }) => {
  await miara.otworz({ tab: 'health' });
  const b = page.locator('#main').getByRole('button', { name: /badania/i }).first();
  await b.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => Math.round(scrollY));
  await b.click();
  await expect(naglowek(page)).toHaveText('Moje badania');
  await przesun(page, browserName, 60, 300, 200);
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('health');
  await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(y);
  await expect.poll(() => poziom(page)).toBe(0);
});

test('Wstecz między zakładkami wraca do poprzedniej, a każda jest w drodze tylko raz', async ({ miara, page }) => {
  await miara.otworz({ tab: 'day' });
  for (const n of ['Posiłki', 'Mój dzień', 'Posiłki', 'Trening']) await menu(page, n).click();
  await expect.poll(() => poziom(page)).toBe(2);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('meals');
  await page.goBack();
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('day');
  await expect.poll(() => poziom(page)).toBe(0);
});

test('ruch w prawo wraca do poprzedniej zakładki, a na pierwszym ekranie nic nie robi', async ({ miara, page, browserName }) => {
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Posiłki').click();
  await przesun(page, browserName, 60, 80, 200);
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('day');
  await przesun(page, browserName, 60, 80, 200);
  expect(await page.evaluate(() => S.tab)).toBe('day');
  expect(page.url()).toContain('index.html');
});

test('ruch w prawo najpierw zamyka arkusz', async ({ miara, page, browserName }) => {
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Posiłki').click();
  await page.locator('nav.tabs [data-addsheet="1"]').click();
  const a = page.getByRole('dialog'), r = await a.boundingBox();
  await przesun(page, browserName, 60, r.y + 24, 200);
  await expect(a).toHaveCount(0);
  expect(await page.evaluate(() => S.tab)).toBe('meals');
});

for (const [opis, ...r] of [['krótki', 60, 80, 50, 0, { kroki: 12, ms: 40 }], ['w lewo', 250, 80, -200], ['w pionie', 60, 400, 20, -180]]) {
  test(`ruch ${opis} nie cofa`, async ({ miara, page, browserName }) => {
    await miara.otworz({ tab: 'day' });
    await menu(page, 'Posiłki').click();
    await przesun(page, browserName, ...r);
    expect(await page.evaluate(() => S.tab)).toBe('meals');
  });
}

test('szybkie machnięcie cofa mimo krótkiej drogi, a palec zatrzymany to rezygnacja', async ({ miara, page, browserName }) => {
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Posiłki').click();
  await przesun(page, browserName, 60, 80, 90, 0, { kroki: 3, ms: 0 });
  expect(await page.evaluate(() => S.tab)).toBe('meals');
  await przesun(page, browserName, 60, 80, 90, 0, { kroki: 3, ms: 0, stop: false });
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('day');
});

test('pole tekstu i lista przewijana w bok mają pierwszeństwo', async ({ miara, page, browserName }) => {
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Posiłki').click();
  for (const q of ['#main .fscr, #main .qstrip', '#main input:not([type=checkbox])']) {
    const e = page.locator(q).filter({ visible: true }).first();
    if (!(await e.count())) continue;
    await e.scrollIntoViewIfNeeded();
    const r = await e.boundingBox();
    await przesun(page, browserName, r.x + 30, r.y + r.height / 2, Math.min(200, r.width), 0);
    expect(await page.evaluate(() => S.tab), q).toBe('meals');
  }
});

test('gest systemu tuż po własnym nie cofa drugi raz', async ({ miara, page, browserName }) => {
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Posiłki').click();
  await menu(page, 'Trening').click();
  await page.clock.setFixedTime(new Date()); // „tuż po” także wtedy, gdy komputer jest obciążony
  // system cofa w tej samej chwili, gdy palec od krawędzi zostaje puszczony
  await page.evaluate(() => addEventListener('popstate', () => { setTimeout(() => history.back(), 30); }, { once: true }));
  await przesun(page, browserName, 8, 80, 230);
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('meals');
  await page.waitForTimeout(400); // drugie cofnięcie musiałoby zdążyć zadziałać
  expect(await page.evaluate(() => S.tab)).toBe('meals');
  await expect.poll(() => poziom(page)).toBe(1);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('day');
});

test('w trakcie ruchu widać poprzedni ekran, a po nim nic nie zostaje', async ({ miara, page, browserName }) => {
  test.skip(browserName !== 'chromium', 'WebKit w Playwright nie ma dotyku systemowego');
  await miara.otworz({ tab: 'health' });
  await page.locator('#main').getByRole('button', { name: /badania/i }).first().click();
  const c = await page.context().newCDPSession(page), t = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y: 300 }] });
  await t('touchStart', 40);
  for (let x = 60; x <= 200; x += 14) await t('touchMove', x);
  await expect(page.locator('.pod')).toContainText(/badania/i);
  await expect(page.locator('.pod')).toHaveAttribute('inert', '');
  expect(await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth]), 'przesunięty ekran nie poszerza strony').toEqual(await page.evaluate(() => Array(2).fill(document.documentElement.clientWidth)));
  await t('touchEnd');
  await expect(page.locator('.pod')).toHaveCount(0);
  expect(await page.evaluate(() => document.getElementById('main').style.transform)).toBe('');
});

test('przy powiększeniu strony palcami ruch w bok przesuwa stronę, a nie cofa', async ({ miara, page, browserName }) => {
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Posiłki').click();
  await page.evaluate(() => { Object.defineProperty(visualViewport, 'scale', { configurable: true, get: () => 2 }); visualViewport.dispatchEvent(new Event('resize')); });
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('main')).touchAction)).toBe('manipulation');
  await przesun(page, browserName, 60, 80, 200);
  expect(await page.evaluate(() => S.tab)).toBe('meals');
});

test('ograniczenie ruchu: cofa bez przesuwania ekranu', async ({ miara, page, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Posiłki').click();
  await page.evaluate(() => { globalThis.RUCH = 0; new MutationObserver(() => { if (document.getElementById('main').style.transform) RUCH++; }).observe(document.getElementById('main'), { attributes: true }); });
  await przesun(page, browserName, 60, 80, 200);
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('day');
  expect(await page.evaluate(() => RUCH)).toBe(0);
});

test('w sesji siłowni dolny pasek nie skacze w czasie ruchu', async ({ miara, page, browserName }) => {
  test.skip(browserName !== 'chromium', 'WebKit w Playwright nie ma dotyku systemowego');
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Trening').click();
  await page.locator('[data-gymgo]').first().click();
  const pasek = page.locator('#ses_dol'), y = async () => Math.round((await pasek.boundingBox()).y), przed = await y();
  const c = await page.context().newCDPSession(page), t = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y: 60 }] });
  await t('touchStart', 40);
  for (let x = 60; x <= 144; x += 14) await t('touchMove', x);
  await expect(page.locator('.pod')).toHaveCount(1);
  expect(await y()).toBe(przed);
  await page.waitForTimeout(150); // palec stoi: rezygnacja
  await t('touchMove', 120); await page.waitForTimeout(120); await t('touchEnd');
  await expect(page.locator('.pod')).toHaveCount(0);
  expect(await y()).toBe(przed);
});

test('z karty ćwiczenia ruch w prawo wraca do sesji, z sesji do Treningu, a potem do poprzedniej zakładki', async ({ miara, page, browserName }) => {
  await miara.otworz({ tab: 'day' });
  await menu(page, 'Trening').click();
  await page.locator('[data-gymgo]').first().click();
  await page.locator('#main [data-skarta]').first().click();
  await expect(page.locator('#ses_dol')).toContainText('Wróć do serii');
  await przesun(page, browserName, 60, 60, 200);
  await expect(page.getByRole('button', { name: 'Wróć do Treningu' })).toBeVisible();
  await przesun(page, browserName, 60, 60, 200);
  await expect(page.locator('[data-gymgo]').first()).toBeVisible();
  expect(await page.evaluate(() => [S.tab, !!S.gym.run])).toEqual(['train', true]); // sesja trwa dalej
  await przesun(page, browserName, 60, 60, 200);
  await expect.poll(() => page.evaluate(() => S.tab)).toBe('day');
  await expect.poll(() => poziom(page)).toBe(0);
});
