// Ekran Dzień na kaflach: pierwszy widok, brak przeskoków, wpis w dużym kaflu i najdłuższe dane.
const { test, expect, OSOBA_WRACAJACA } = require('./pomocnicze');

// Poniedziałek: w planie tygodnia jest siłownia
const PON = new Date(2027, 0, 4, 13, 0);
async function dzien(page, o = {}) {
  await page.clock.setFixedTime(o.kiedy || PON);
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof render === 'function' && typeof DZIEN === 'object');
  await page.evaluate(([osoba, set, meas]) => {
    Object.assign(S, { onb: true, tab: 'day', lite: false, focus: false, once: false, trPlan: true, pain: {}, days: {}, guide: osoba, tips: { day: true, health: true, set: true, meals: true, train: true } }, set);
    S.meas = { [nAgo(1)]: { w: '80,2', sleep: '7', steps: '7431' }, [todayKey()]: meas }; SHEET = false; save(); render(); scrollTo(0, 0);
  }, [OSOBA_WRACAJACA, o.set || {}, o.meas || {}]);
  await page.evaluate(() => document.fonts.ready);
}
const miary = (page) => page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(); return { plan: r('#dz_plan').height, kafle: r('.dz-4').top, sy: scrollY }; });

test('pierwszy widok: na 390 × 844 wszystkie kafle nad menu, na 320 × 568 plan i cztery pomiary', async ({ page }) => {
  for (const [w, h, co] of [[390, 844, '.dz-a.maly:last-child'], [390, 664, '.dz-a'], [320, 568, '#dz_glowa']]) {
    await page.setViewportSize({ width: w, height: h });
    await dzien(page);
    const r = await page.evaluate((q) => ({ dol: document.querySelector(q).getBoundingClientRect().bottom, menu: document.querySelector('#tabs').getBoundingClientRect().top }), co);
    expect(r.dol, `${w} × ${h}`).toBeLessThanOrEqual(r.menu);
  }
});

test('zmiana samopoczucia, przerwa, ból głowy i wpis nie przesuwają kafli', async ({ page }) => {
  await dzien(page, { meas: { w: '80', sleep: '7', steps: '5200' } });
  const a = await miary(page);
  const krok = async (nazwa, loc) => { await loc.click(); const b = await miary(page); for (const k of ['plan', 'kafle', 'sy']) expect(Math.abs(b[k] - a[k]), `${nazwa}: ${k}`).toBeLessThanOrEqual(1); };
  for (const s of ['Średnio', 'Słabo', 'Dobrze']) await krok(s, page.getByRole('button', { name: s, exact: true }));
  await krok('przerwa', page.getByRole('button', { name: 'Dziś przerwa' }));
  await expect(page.locator('.dz-t')).toHaveText('Przerwa');
  await krok('powrót', page.getByRole('button', { name: 'Jednak trenuję' }));
  for (const k of ['w', 's', 'k']) await krok(`wpis ${k}`, page.locator(`.dz-m[data-dzw="${k}"]`));
  await krok('zamknięcie', page.getByRole('button', { name: 'Zamknij wpis' }));
  await krok('ból', page.locator('#dz_glowa'));
  await expect(page.locator('.dz-t')).toHaveText('Pauza');
  await expect(page.locator('#dz_glowa')).toBeFocused();
  await krok('cofnięcie bólu', page.locator('#dz_plan [data-painoff]'));
  await expect(page.locator('#dz_glowa')).toBeFocused();
});

test('waga: dotknięcie kafla, wpis klawiaturą, zapis, „Cofnij” i „Gotowe”', async ({ page }) => {
  await dzien(page);
  const kafel = page.locator('.dz-m[data-dzw="w"]');
  await expect(kafel).toContainText('wpisz');
  await kafel.click();
  await page.locator('#m_w').click();
  await page.locator('#wp_in').fill('79,4');
  await page.keyboard.press('Enter');
  await page.locator('#wp_main').click();
  await expect(kafel).toContainText('79,4');
  await expect(page.locator('#wp_main')).toHaveText('✓ Zapisane · Cofnij');
  expect(await page.evaluate(() => S.meas[todayKey()].w)).toBe('79,4');
  await page.clock.setFixedTime(new Date(+PON + 1500));
  await page.locator('#wp_main').click();
  await expect(kafel).toContainText('wpisz');
  await page.locator('#wp_main').click();
  await page.clock.setFixedTime(new Date(+PON + 60000));
  await page.evaluate(() => render());
  await expect(page.locator('#wp_main')).toHaveText('Gotowe');
  await page.locator('#wp_main').click();
  await expect(page.locator('#dz_plan .dz-t')).toHaveText(/min$/);
  await expect(kafel).toBeFocused();
});

test('sen wpisany jako krótki od razu skraca plan, a Trening i menu pokazują tę samą liczbę', async ({ page }) => {
  await dzien(page);
  await page.locator('.dz-m[data-dzw="s"]').click();
  await page.locator('#m_sleep').click();
  await page.locator('#wp_in').fill('4:30');
  await page.keyboard.press('Enter');
  await page.locator('#wp_main').click();
  await page.getByRole('button', { name: 'Zamknij wpis' }).click();
  await expect(page.locator('.dz-t')).toHaveText('20 min');
  await expect(page.locator('nav.tabs [data-m="train"] b')).toHaveText('20 min');
  await page.getByRole('button', { name: 'Zacznij trening' }).click();
  await expect(page.locator('#ses_z')).toContainText('20 minut');
});

test('dzień marszu: „Zapisz marsz” prowadzi do zapisu w Treningu', async ({ page }) => {
  await dzien(page, { kiedy: new Date(2027, 0, 6, 13, 0) });
  await expect(page.locator('.dz-o')).toHaveText('marsz, z twojego planu');
  await page.getByRole('button', { name: 'Zapisz marsz' }).click();
  await expect(page.locator('#tr_dzis')).toBeInViewport();
});

test('najdłuższe dane mieszczą się w kaflach z zapasem, każdy cel dotyku ma 44 px', async ({ page }) => {
  await dzien(page, { meas: { w: '104,3', sleep: '11:55', steps: '20000' }, set: { kg: '140', cm: '200' } });
  const zle = () => page.evaluate(() => {
    const Z = [], R = (e) => e.getBoundingClientRect(), tekst = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    for (const b of document.querySelectorAll('#dzk button, #dz_plan p, #dz_plan .wp-val')) {
      if (!b.getClientRects().length || b.closest('[hidden]')) continue;
      const k = b.closest('.dz-m,.dz-a,.dz-d'), t = tekst(b), o = R(b.matches('button:not(.wp-val)') ? b : k || b);
      if (b.textContent.trim() && (t.right > o.right - 1 || t.left < o.left - 1 || (k && t.right > R(k).right - 2))) Z.push(`tekst: ${b.textContent.trim().slice(0, 30)}`);
      if (b.matches('button') && (R(b).height < 44 || R(b).width < 44)) Z.push(`cel: ${b.textContent.trim().slice(0, 30)} ${Math.round(R(b).width)} × ${Math.round(R(b).height)}`);
    }
    if (document.documentElement.scrollWidth > innerWidth) Z.push('przewijanie w bok');
    return Z;
  });
  expect(await zle()).toEqual([]);
  for (const k of ['w', 's', 'k']) { await page.locator(`.dz-m[data-dzw="${k}"]`).click(); expect(await zle(), k).toEqual([]); }
  await page.getByRole('button', { name: 'Zamknij wpis' }).click();
  await page.locator('#dz_glowa').click();
  expect(await zle(), 'ból').toEqual([]);
});
