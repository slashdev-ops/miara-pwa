// Wybór dania (30.11.2026, makieta miara-posilki-filtry.html): pasek Pora / Rodzaj / Filtry zwija się po wyborze,
// fokus idzie za wyborem (klawiatura i czytnik nie gubią miejsca), objaśnienie pod „i” zamyka Esc, ✕ usuwa filtr bez skoku fokusu na górę.
const { test, expect } = require('@playwright/test');

async function posilki(page, f) {
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate((o) => {
    SHEET = false; S.lite = false; S.guide = { hidden: true, dataOk: true, seenPet: true };
    Object.assign(S.f, o); if (o.kat === undefined) delete S.f.kat; if (o.fo === undefined) delete S.f.fo; MEAL_UI.g = undefined; S.tab = 'meals'; render();
  }, f || {});
}
const gdzie = (page) => page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.dataset.fui || a.dataset.kat || a.dataset.fo || a.dataset.tip || a.dataset.fx || a.textContent).trim() : 'BODY'; });

test('pora, potem białko i forma: grupy zwijają się do paska, fokus idzie za wyborem', async ({ page }) => {
  await posilki(page, { type: 'obiad' });
  await expect(page.locator('#f_pora')).toBeVisible();
  await page.locator('#f_pora [data-type="kolacja"]').click();
  await expect(page.locator('#f_pora')).toBeHidden();
  await expect(page.locator('#f_kat')).toBeVisible();
  expect(await gdzie(page)).toBe('all');
  await page.locator('#f_kat [data-kat="jajka"]').click();
  // Przy kolacji jest rząd „Forma” (Sałatki), więc grupa zostaje otwarta, a fokus przechodzi do formy
  await expect(page.locator('#f_kat')).toBeVisible();
  expect(await gdzie(page)).toBe('all');
  await page.locator('#f_kat [data-fo="salatka"]').click();
  await expect(page.locator('#f_kat')).toBeHidden();
  expect(await gdzie(page)).toBe('kat');
  await expect(page.locator('[data-fui="kat"]')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[data-fui="kat"]')).toContainText('Jajka, Sałatki');
});

// Nagłówek z „i”, pasek i jedna linia pastylek; przed zmianą filtry zajmowały ok. 2000 px (pomiar 29.11.2026).
// Od 360 px pasek i pastylki w jednej linii; przy 320 px mogą się zawinąć, ale nic nie wychodzi poza ekran.
test('zwinięty wybór: najwyżej 200 px nad listą dań, pasek i pastylki w jednej linii, nic poza ekranem', async ({ page }) => {
  const waski = page.viewportSize().width < 360;
  await posilki(page, { type: 'obiad', kat: 'all', chips: { Ryba: -1 }, minP: 30, maxK: 500, sort: 't' });
  const h = await page.evaluate(() => { const a = document.querySelector('.tiph h2').getBoundingClientRect().top, b = document.getElementById('mlist').getBoundingClientRect().top; return b - a; });
  expect(h).toBeLessThanOrEqual(waski ? 300 : 200);
  await expect(page.locator('.fbar')).toBeVisible();
  const rows = await page.evaluate(() => [...document.querySelectorAll('.fbar button')].map((b) => Math.round(b.getBoundingClientRect().top)));
  if (!waski) expect(new Set(rows).size).toBe(1);
  const pills = await page.evaluate(() => [...document.querySelectorAll('.fpills button')].map((b) => Math.round(b.getBoundingClientRect().top)));
  expect(pills.length).toBe(3);
  if (!waski) expect(new Set(pills).size).toBe(1);
  const prawa = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.fbar button, .fpills button')].map((b) => b.getBoundingClientRect().right)) - document.documentElement.clientWidth);
  expect(prawa).toBeLessThanOrEqual(0);
});

test('objaśnienie pod „i”: dotknięcie rozwija, Esc zwija i wraca na przycisk', async ({ page }) => {
  await posilki(page, { type: 'obiad', kat: 'all' });
  const b = page.locator('[data-tip="wybor"]');
  await b.click();
  await expect(page.locator('#tip_wybor')).toBeVisible();
  await expect(b).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#tip_wybor')).toBeHidden();
  await expect(b).toHaveAttribute('aria-expanded', 'false');
  expect(await gdzie(page)).toBe('wybor');
});

test('✕ usuwa filtr, fokus przechodzi na następną pastylkę, a po ostatniej na Filtry', async ({ page }) => {
  await posilki(page, { type: 'obiad', kat: 'all', chips: { Ryba: -1 }, minP: 30 });
  await page.locator('[data-fx="chip:Ryba"]').click();
  await expect(page.locator('[data-fx]')).toHaveCount(1);
  expect(await gdzie(page)).toBe('minP');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-fx]')).toHaveCount(0);
  expect(await gdzie(page)).toBe('sh');
});

test('„Gotowe, zwiń filtry” zwija arkusz i wraca na przycisk Filtry', async ({ page }) => {
  await posilki(page, { type: 'obiad', kat: 'all' });
  await page.locator('.fbar [data-fui="sh"]').click();
  await expect(page.locator('#f_sh')).toBeVisible();
  await page.locator('[data-fui="close"]').click();
  await expect(page.locator('#f_sh')).toBeHidden();
  expect(await gdzie(page)).toBe('sh');
});

// Forma dania (30.11.2026, makieta miara-posilki-forma.html): przy przekąsce bez rzędu „Forma”, więc białko zwija od razu;
// przy śniadaniu oba rzędy mieszczą się bez poziomego przewijania strony, cele dotyku co najmniej 44 px
test('forma: przy przekąsce białko zwija od razu; przy śniadaniu dwa rzędy bez wychodzenia poza ekran', async ({ page }) => {
  await posilki(page, { type: 'przekaska' });
  await page.locator('[data-fui="kat"]').click();
  await expect(page.locator('#f_kat [data-fo]')).toHaveCount(0);
  await page.locator('#f_kat [data-kat="jajka"]').click();
  await expect(page.locator('#f_kat')).toBeHidden();
  expect(await gdzie(page)).toBe('kat');
  await posilki(page, { type: 'sniadanie' });
  await page.locator('#f_pora [data-type="sniadanie"]').click();
  await expect(page.locator('#f_kat [data-fo="owsianka"]')).toBeVisible();
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth - document.documentElement.clientWidth, small: [...document.querySelectorAll('#f_kat button')].filter((b) => b.getBoundingClientRect().height < 44).length }));
  expect(r.sw).toBeLessThanOrEqual(0);
  expect(r.small).toBe(0);
});
