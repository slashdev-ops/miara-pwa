// „Wczytaj z zegarka” czyta plik ze skrótu w iPhonie (rodzaj; start; czas; kalorie),
// treningi czekają na górze Treningu na „Dodaj” albo „Pomiń”. Plik tylko w przeglądarce, bez wysyłki.
const { test, expect } = require('@playwright/test');

const key = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
async function open(page, zegOn = true) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object' && S.onb);
  await page.evaluate((on) => { SHEET = false; S.lite = false; S.focus = false; S.zegOn = on; S.zeg = []; S.zegSeen = []; S.guide = { hidden: true, dataOk: true, seenPet: true }; S.tab = 'train'; render(); scrollTo(0, 0); }, zegOn);
  return errors;
}

test('Wczytaj z zegarka: plik z 2 treningami, oba czekają na górze; Dodaj zapisuje w dniu, Pomiń usuwa; cele 44 px, bez przewijania w poziomie', async ({ page }) => {
  const errors = await open(page), k = key();
  await expect(page.locator('label[for="zeg_file"]')).toHaveText('Wczytaj z zegarka');
  await page.setInputFiles('#zeg_file', { name: 'treningi.txt', mimeType: 'text/plain', buffer: Buffer.from(`Rodzaj;Start;Czas;Energia\nPool Swim;${k} 07:10;38 min;412 kcal\nRunning;${k} 18:05;0:31:40;355\n`) });
  const box = page.locator('#main .zegp');
  await expect(box.locator('.zegr')).toHaveCount(2);
  await expect(box).toContainText('Pływanie, 38 min');
  const sizes = await page.evaluate(() => [...document.querySelectorAll('#main .zegp button, label[for="zeg_file"]')].map((b) => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  for (const s of sizes) expect(s).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await box.locator('[data-zegadd="0"]').click();
  const e = await page.evaluate((k) => (S.days[k] || []).find((x) => x.src === 'zegarek'), k);
  expect(e && [e.label, e.min, e.gross, e.at]).toEqual(['Pływanie', 38, 412, '07:10']);
  await page.locator('#main [data-zegskip="0"]').click();
  await expect(page.locator('#main .zegp')).toHaveCount(0);
  expect(await page.evaluate(() => S.zegSeen.length)).toBe(2);
  expect(errors).toEqual([]);
});

test('Zegarek wyłączony: w Treningu nie ma „Wczytaj z zegarka”; w „Więcej ustawień” przełącznik i instrukcja skrótu', async ({ page }) => {
  const errors = await open(page, false);
  await expect(page.locator('#zeg_file')).toHaveCount(0);
  await page.evaluate(() => { S.tab = 'set'; render(); });
  await expect(page.locator('#zegOn')).toBeHidden();
  await page.locator('#main details[data-fold="set_more"] > summary').click();
  await expect(page.locator('#zegOn')).toBeVisible();
  await page.locator('[data-fold="zegskrot"] > summary').click();
  await expect(page.locator('.zegol li')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('Pomoc → „Pokaż” przy treningach z zegarka otwiera „Więcej ustawień” z przełącznikiem w widoku', async ({ page }) => {
  const errors = await open(page, false);
  await page.evaluate(() => { S.tab = 'help'; render(); });
  await page.locator('#help_q').fill('zegarka pliku');
  await page.locator('#main button[data-nav="set#zegarek#set_more"]').first().click();
  await expect(page.locator('#main details[data-fold="set_more"]')).toHaveAttribute('open', '');
  await expect(page.locator('#zegarek')).toBeInViewport();
  expect(errors).toEqual([]);
});
