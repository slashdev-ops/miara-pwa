// Wejście B (makieta miara-wejscie.html, wybór 01.12.2026): u osoby wracającej paski ekranu startowego lecą w paski makro wyniku H,
// paski się wypełniają, liczba dolicza (tylko pierwsze wejście dnia), zwierzak się pojawia, reszta ekranu wchodzi warstwami;
// po wejściu liczba jest prawdziwa, nic nie jest ukryte, bez przewijania w poziomie. Przy ograniczonym ruchu treść od razu.
// Nowa osoba: plansza powitania bez nagłówka aplikacji, po wejściu bez przenoszenia fokusu (bez ramki), przyciski z obrysem przy klawiaturze.
const { test, expect } = require('@playwright/test');

const back = (page, extra) => page.addInitScript((x) => {
  if (sessionStorage.getItem('zz')) return; sessionStorage.setItem('zz', '1');
  localStorage.setItem('talerz-trening-v1', JSON.stringify(Object.assign({ onb: true, lite: false, tab: 'day', guide: { hidden: true, dataOk: true, seenPet: true } }, x || {})));
}, extra || {});

test('wejście B: paski startowe lecą w paski makro, wynik się składa, potem cały ekran widoczny z prawdziwą liczbą', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await back(page);
  // zapis zmian ekranu startowego od początku ładowania (w WebKit strona bywa gotowa dopiero po zniknięciu ekranu startowego)
  await page.addInitScript(() => { window.__sp = { res: false, w: [] }; document.addEventListener('DOMContentLoaded', () => { const sp = document.getElementById('splash'); if (!sp) return;
    new MutationObserver(() => { if (sp.classList.contains('to-res')) window.__sp.res = true; const w = [...sp.querySelectorAll('.stripes i')].map((s) => s.style.width); if (w.every((x) => /px$/.test(x))) window.__sp.w = w; }).observe(sp, { attributes: true, subtree: true }); }); });
  await page.goto('/index.html');
  await expect.poll(() => page.evaluate(() => window.__sp.res), { timeout: 3000 }).toBe(true);
  // paski startowe w trakcie przelotu dostały szerokość pasków makro (FLIP)
  await expect.poll(() => page.evaluate(() => window.__sp.w.length), { timeout: 3000 }).toBe(4);
  await expect(page.locator('#splash')).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator('#main .hres')).toHaveClass(/grow/);
  await page.waitForTimeout(900);
  const big = await page.locator('#main .hres .hbig').textContent(), lab = await page.locator('#main .hres .hkc').getAttribute('aria-label');
  expect(lab).toContain(big.trim());
  expect(await page.evaluate(() => [...document.querySelectorAll('#main > *')].filter((e) => getComputedStyle(e).opacity !== '1').length)).toBe(0);
  expect(await page.evaluate(() => document.body.classList.contains('entering'))).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('wejście B: drugie wejście tego samego dnia bez doliczania (liczba od razu prawdziwa)', async ({ page }) => {
  await back(page, { inDay: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10) });
  await page.goto('/index.html');
  await expect(page.locator('#main .hres')).toHaveCount(1);
  const vals = [];
  for (let i = 0; i < 6; i++) { vals.push((await page.locator('#main .hres .hbig').textContent()).trim()); await page.waitForTimeout(100); }
  expect(new Set(vals).size).toBe(1);
});

test('wejście B przy ograniczonym ruchu: bez przelotu i doliczania, treść od razu', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' }), page = await ctx.newPage();
  await back(page);
  await page.goto('/index.html');
  await expect(page.locator('#splash')).toHaveCount(0, { timeout: 1500 });
  const lab = await page.locator('#main .hres .hkc').getAttribute('aria-label'), big = (await page.locator('#main .hres .hbig').textContent()).trim();
  expect(lab).toContain(big);
  expect(await page.evaluate(() => [...document.querySelectorAll('#main > *')].filter((e) => getComputedStyle(e).opacity !== '1').length)).toBe(0);
  await ctx.close();
});

test('nowa osoba: plansza powitania bez nagłówka aplikacji, „Pomiń” na górze, po wejściu żadna ramka fokusu (zgłoszenie 01.12)', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('#splash')).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator('#wh')).toBeVisible();
  expect(await page.evaluate(() => document.querySelectorAll(':focus-visible').length)).toBe(0);
  expect((await page.locator('header').boundingBox()).height).toBeLessThanOrEqual(1);
  await expect(page.locator('header h1')).toHaveText('Wprowadzenie');
  const sk = await page.getByRole('button', { name: 'Pomiń' }).boundingBox();
  expect(sk.y).toBeLessThanOrEqual(80);
  // przycisk nadal ma obrys fokusu z klawiatury
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => { const a = document.activeElement; return a.tagName === 'BUTTON' ? getComputedStyle(a).outlineStyle : 'brak'; })).not.toBe('none');
});

// Zgłoszenie 02.12.2026: szybkie stuknięcie innej zakładki zaraz po otwarciu zostawiało paski startowe (position: fixed) nad treścią przez ok. 1 s,
// bo przelot szedł do pasków makro zmierzonych przed przerysowaniem. Teraz przelot tylko do pasków, które nadal są na ekranie; inaczej zwykłe przenikanie.
test('wejście B: zmiana zakładki przed przelotem: paski startowe nie lecą do nieistniejących pasków i nie zostają nad treścią', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await back(page);
  await page.addInitScript(() => { window.__fx = 0; document.addEventListener('DOMContentLoaded', () => { const sp = document.getElementById('splash'), t = document.querySelector('#tabs [data-tab="train"]'); if (!sp || !t) return;
    new MutationObserver(() => { if ([...sp.querySelectorAll('.stripes i')].some((s) => s.style.position === 'fixed')) window.__fx++; }).observe(sp, { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    t.click(); }); });
  await page.goto('/index.html');
  await expect(page.locator('#splash')).toHaveCount(0, { timeout: 3000 });
  expect(await page.evaluate(() => S.tab)).toBe('train');
  expect(await page.evaluate(() => window.__fx)).toBe(0);
  expect(errors).toEqual([]);
});
