// Powroty: skrót „Dodaj” pokazuje pole nad dolnym paskiem, trwająca sesja siłowni otwiera się po powrocie do aplikacji,
// Wstecz telefonu cofa o jeden ekran, a komunikaty i nowości nie przeszkadzają (WCAG 2.4.3, 2.4.11).
const { test, expect } = require('@playwright/test');

async function open(page, o = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.goto('about:blank');
  await page.goto('/index.html');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate((o) => { SHEET = false; S.onb = true; S.wel = null; S.lite = false; S.focus = false; S.guide = { hidden: true, dataOk: true, seenPet: true }; S.updToast = true; S.tab = 'day'; S.gym = { min: 30, next: 'A', log: {}, run: null, seen: true }; Object.assign(S, o); save(); render(); scrollTo(0, 0); }, o);
  return errors;
}
const ready = (page) => page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
const tab = (page) => page.evaluate(() => S.tab);

for (const id of ['m_w', 'm_sleep', 'm_steps']) {
  test(`Dodaj → ${id}: pole jest widoczne nad dolnym paskiem i ma fokus`, async ({ page }) => {
    const errors = await open(page);
    await page.locator('nav.tabs [data-addsheet="1"]').click();
    await page.locator(`#sheet [data-nav="day#${id}"]`).click();
    await expect.poll(() => page.evaluate((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.top >= 0 && r.bottom <= document.getElementById('tabs').getBoundingClientRect().top; }, id)).toBe(true);
    await page.waitForTimeout(700); // pozycja zostaje po zakończeniu powrotu w historii
    expect(await page.evaluate((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.top >= 0 && r.bottom <= document.getElementById('tabs').getBoundingClientRect().top, document.activeElement.id]; }, id)).toEqual([true, id]);
    expect(errors).toEqual([]);
  });
}

test('trwająca siłownia: po ponownym otwarciu od razu bieżąca seria', async ({ page }) => {
  const errors = await open(page, { tab: 'train' });
  await page.locator('[data-gymgo]').first().click();
  for (let i = 0; i < 2; i++) { await page.locator(`[data-pole="legpress|${i}||w"]`).fill('40'); await page.locator('#gym_done').click(); }
  await page.reload();
  await ready(page);
  expect(await page.evaluate(() => [S.tab, S.gym.run.s.legpress.length])).toEqual(['train', 2]);
  await expect(page.locator('#gym_done')).toBeVisible();
  await expect(page.locator('#main .tip')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Wstecz telefonu: temat → spis Nogi → Trening, potem historia jest pusta', async ({ page }) => {
  const errors = await open(page, { tab: 'train' });
  await page.locator('#main [data-tab="nogi"]').click();
  await page.locator('[data-nogia="piet"]').first().click();
  await page.goBack();
  await expect(page.locator('[data-nogia="piet"]').first()).toBeVisible();
  expect(await tab(page)).toBe('nogi');
  await page.goBack();
  await expect.poll(() => tab(page)).toBe('train');
  expect(await page.evaluate(() => (history.state && history.state.miaraNav) || 0)).toBe(0);
  expect(errors).toEqual([]);
});

test('przyciski „Wróć” w aplikacji zdejmują wpisy z historii; Wstecz z badań wraca do Zdrowia', async ({ page }) => {
  const errors = await open(page, { tab: 'train' });
  await page.locator('#main [data-tab="nogi"]').click();
  await page.locator('[data-nogia="kola"]').first().click();
  await page.locator('[data-nogib]').click();
  await page.locator('#main [data-tab="train"]').first().click();
  await expect.poll(() => page.evaluate(() => (history.state && history.state.miaraNav) || 0)).toBe(0);
  await page.evaluate(() => { S.tab = 'health'; render(); });
  await page.locator('#main [data-tab="labs"]').first().click();
  await page.goBack();
  await expect.poll(() => tab(page)).toBe('health');
  expect(errors).toEqual([]);
});

test('Wstecz zamyka kalendarz, a z arkusza na podekranie wraca najpierw do podekranu', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#main [data-cal]').click();
  await expect(page.locator('#sheet [role="dialog"]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#sheet [role="dialog"]')).toHaveCount(0);
  expect(await tab(page)).toBe('day');
  await page.evaluate(() => { S.tab = 'mob'; render(); });
  await page.locator('nav.tabs [data-addsheet="1"]').click();
  await page.goBack();
  await expect(page.locator('#sheet [role="dialog"]')).toHaveCount(0);
  expect(await tab(page)).toBe('mob');
  await page.goBack();
  await expect.poll(() => tab(page)).toBe('day');
  expect(errors).toEqual([]);
});

test('komunikat nie zasłania ostatniego przycisku na końcu strony', async ({ page }) => {
  const errors = await open(page, { tab: 'visit' });
  await page.evaluate(() => { toast('Komunikat z przyciskiem', { act: 'tab', arg: 'pet', label: 'Wybierz' }); });
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const r = await page.evaluate(() => { const b = [...document.querySelectorAll('#main button')].filter((e) => e.offsetHeight).at(-1).getBoundingClientRect(); return document.getElementById('toast').getBoundingClientRect().top - b.bottom; });
  expect(r).toBeGreaterThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('„Zapisz kopię” i „Gotuję to dziś” nie gubią fokusu: kopia zostaje na przycisku, przepis przechodzi do „Zjem”', async ({ page }) => {
  const errors = await open(page, { tab: 'set' });
  const dl = page.waitForEvent('download');
  await page.locator('[data-bkexp]').click();
  await dl;
  await expect(page.locator('[data-bkexp]')).toBeFocused();
  // Danie spoza planu na dziś: danie z planu nie ma przycisku „Gotuję to dziś”, a plan zależy od dnia tygodnia.
  const id = await page.evaluate(() => { const m = MEALS.find((x) => x.id.startsWith('o') && !planIds().includes(x.id)); S.recipe = m.id; S.recipeBack = 'meals'; S.tab = 'recipe'; render(); return m.id; });
  await page.locator('[data-cook]').click();
  await expect(page.locator(`#main [data-addmeal="${id}"]`)).toBeFocused();
  expect(errors).toEqual([]);
});

test('Szybki wpis: opis ma odstęp od krawędzi; Ochota: strzałki przy prawej krawędzi', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { OPEN_F.add('szybki'); render(); });
  const p = page.locator('#main details[data-fold="szybki"] > p', { hasText: 'Wpis przybliżony' });
  expect(await p.evaluate((e) => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft))).toBeGreaterThanOrEqual(12);
  await page.evaluate(() => { S.tab = 'sos'; S.sosStep = 'trig'; render(); });
  const x = await page.locator('[data-trig] .val').evaluateAll((L) => L.map((e) => Math.round(e.getBoundingClientRect().right)));
  expect(new Set(x).size).toBe(1);
  expect(errors).toEqual([]);
});

test('sekcje w sekcjach: na telefonie nic nie wychodzi poza krawędź ekranu', async ({ page }) => {
  const errors = await open(page);
  for (const t of ['day', 'meals', 'train', 'health', 'set', 'help', 'sos', 'visit', 'labs']) {
    const bad = await page.evaluate((t) => {
      S.tab = t; render();
      for (let i = 0; i < 4; i++) document.querySelectorAll('#main details').forEach((d) => { d.open = true; });
      return [...document.querySelectorAll('#main :is(details, summary, .panel, .field, .note, p, li, h2, h3)')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.qstrip') && (r.left < -1 || r.right > innerWidth + 1); })
        .map((e) => `${e.tagName}.${e.className} ${e.closest('details')?.dataset.fold}: ${e.textContent.slice(0, 40)}`);
    }, t);
    expect(bad.slice(0, 5), t).toEqual([]);
    const edge = await page.evaluate(() => [...document.querySelectorAll('#main :is(.btn, .chip, .seg button)')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.qstrip') && (r.left < 8 || r.right > innerWidth - 8); })
      .map((e) => `${e.className} ${e.closest('details')?.dataset.fold}: ${e.textContent.slice(0, 40)}`));
    expect(edge.slice(0, 8), t + ': przyciski przy krawędzi').toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('po przeładowaniu w podekranie albo z arkuszem jedno Wstecz wychodzi z aplikacji', async ({ page }) => {
  await open(page, { tab: 'train' });
  for (let i = 0; i < 2; i++) {
    await page.locator('nav.tabs [data-addsheet="1"]').click();
    await expect(page.locator('#sheet_t')).toBeVisible();
    await page.reload();
    await ready(page);
    await expect.poll(() => page.evaluate(() => navAt())).toBe(0);
  }
  await page.goBack();
  await expect.poll(() => page.url()).toBe('about:blank');
});

test('skrót z ikony przy otwartym arkuszu na podekranie: Dzień, jedno Wstecz wychodzi z aplikacji', async ({ page }) => {
  await open(page, { tab: 'train' });
  await page.locator('#main [data-tab="nogi"]').click();
  await page.locator('nav.tabs [data-addsheet="1"]').click();
  await expect(page.locator('#sheet_t')).toBeVisible();
  await page.evaluate(() => { location.hash = '#dodaj-waga'; });
  await expect.poll(() => page.evaluate(() => [S.tab, navAt(), document.activeElement.id].join())).toBe('day,0,m_w');
  await page.goBack();
  await expect.poll(() => page.url()).toBe('about:blank');
});

test('nowa osoba od czystej pamięci: własne dane, bez komunikatu i znaczków o nowościach po ponownym otwarciu', async ({ page }) => {
  await page.goto('/index.html');
  await ready(page);
  await page.locator('[data-welskip]').click();
  await page.locator('[data-weldane]').click();
  for (let i = 0; i < 3; i++) await page.locator('#main .panel').getByRole('button', { name: /więcej/ }).nth(i).click();
  await page.locator('[data-introdone="ok"]').click();
  await page.reload();
  await ready(page);
  expect(await page.evaluate(() => [S.updToast, NOWE_K.every((k) => S.seenNew[k])])).toEqual([true, true]);
  await expect(page.locator('#toast.show')).toHaveCount(0);
});

test('powtórzone powitanie: Wstecz wraca do aplikacji, prosty widok zostaje', async ({ page }) => {
  const errors = await open(page, { tab: 'set', lite: true, focus: true, touched: { kg: true, cm: true, age: true, goal: true } });
  await page.evaluate(() => { S.introStep = 0; S.wel = 0; S.tab = 'intro'; render(); });
  await page.goBack();
  await expect.poll(() => tab(page)).toBe('set');
  await page.evaluate(() => { S.wel = null; S.tab = 'intro'; render(); });
  await page.locator('[data-introdone="ok"]').click();
  expect(await page.evaluate(() => [S.lite, S.focus])).toEqual([true, true]);
  expect(errors).toEqual([]);
});

test('sesja siłowni przy otwarciu: w Skupieniu też od razu, porzucona 10 h temu już nie', async ({ page }) => {
  await open(page, { tab: 'train' });
  await page.locator('[data-gymgo]').first().click();
  await page.evaluate(() => { S.lite = true; S.focus = true; save(); });
  await page.reload();
  await ready(page);
  expect(await tab(page)).toBe('train');
  await page.evaluate(() => { S.lite = false; S.focus = false; S.gym.run.t0 = Date.now() - 10 * 36e5; S.gym.run.d = todayKey(); save(); });
  await page.reload();
  await ready(page);
  expect(await page.evaluate(() => [S.tab, !!S.gym.run])).toEqual(['meals', true]);
});

test('zniknięcie komunikatu nie przesuwa strony pod palcem', async ({ page }) => {
  await open(page);
  const y = await page.evaluate(async () => {
    toast('Zapisano'); scrollTo(0, 1e6); await new Promise((r) => setTimeout(r, 100)); const a = scrollY;
    toastHide(); await new Promise((r) => setTimeout(r, 100)); return scrollY - a;
  });
  expect(y).toBe(0);
});
