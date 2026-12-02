// Pasek filtrów Posiłków (30.11.2026, makieta miara-zaznaczenie-filtry.html, wzór paska z listy produktów w sklepie):
// „Filtry (N)” i „Sortuj” przypięte, szybkie filtry przewijane z zanikaniem przy prawej krawędzi, dotknięcie otwiera dolny arkusz.
// Arkusz: fokus na wybranej opcji, wybór zostaje w arkuszu i zmienia „Pokaż N dań”, Esc, Wstecz i ✕ zamykają, fokus wraca na przycisk paska.
const { test, expect } = require('@playwright/test');

async function posilki(page, f) {
  await page.goto('/index.html#demo-pokaz');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate((o) => {
    SHEET = false; FSH = null; S.lite = false; S.guide = { hidden: true, dataOk: true, seenPet: true };
    Object.assign(S.f, o); if (o.kat === undefined) delete S.f.kat; if (o.fo === undefined) delete S.f.fo; S.tab = 'meals'; render();
  }, f || {});
}
const gdzie = (page) => page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.dataset.fsh || a.dataset.kat || a.dataset.fo || a.dataset.type || a.textContent).trim() : 'BODY'; });

test('pasek: Filtry i Sortuj zawsze na ekranie, strona bez przewijania w poziomie, cele 44 px, zanikanie przy prawej krawędzi', async ({ page }) => {
  await posilki(page, { type: 'kolacja', kat: 'ryba', minP: 30 });
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth, sc = document.querySelector('.fscr'), cs = getComputedStyle(sc);
    return { vw, sw: document.documentElement.scrollWidth, pin: [...document.querySelectorAll('.fpin button')].map((b) => b.getBoundingClientRect().right), small: [...document.querySelectorAll('.fbar2 button')].filter((b) => b.getBoundingClientRect().height < 44).length, mask: cs.maskImage || cs.webkitMaskImage || '' };
  });
  expect(r.sw).toBeLessThanOrEqual(r.vw);
  expect(r.pin.length).toBe(2);
  for (const x of r.pin) expect(x).toBeLessThanOrEqual(r.vw);
  expect(r.small).toBe(0);
  expect(r.mask).toContain('gradient');
  await expect(page.locator('.fbar2 [data-fsh="all"]')).toHaveText('Filtry (2)');
  await expect(page.locator('.fbar2 [data-fsh="kat"]')).toHaveClass(/\bon\b/);
});

test('arkusz: Białko otwiera okno z fokusem na wybranej opcji; wybór zostaje w arkuszu i zmienia „Pokaż N”; Esc zamyka, fokus wraca na przycisk', async ({ page }) => {
  await posilki(page, { type: 'kolacja' });
  await page.locator('.fbar2 [data-fsh="kat"]').click();
  const dlg = page.locator('#sheet [role="dialog"]');
  await expect(dlg).toBeVisible();
  await expect(dlg).toHaveAttribute('aria-modal', 'true');
  expect(await gdzie(page)).toBe('all');
  const before = await dlg.locator('.fshf .btn:not(.ghost)').textContent();
  await dlg.locator('[data-kat="ryba"]').click();
  await expect(dlg).toBeVisible();
  expect(await gdzie(page)).toBe('ryba');
  await expect(dlg.locator('[data-kat="ryba"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await dlg.locator('.fshf .btn:not(.ghost)').textContent()).not.toBe(before);
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
  expect(await gdzie(page)).toBe('kat');
  await expect(page.locator('.fbar2 [data-fsh="kat"]')).toContainText('Ryba');
});

test('„Pokaż N dań” zamyka arkusz; liczba nad listą równa N; „Wyczyść” usuwa filtr', async ({ page }) => {
  await posilki(page, { type: 'obiad' });
  await page.locator('.fbar2 [data-fsh="kat"]').click();
  await page.locator('#sheet [data-kat="drob"]').click();
  const go = page.locator('#sheet .fshf .btn:not(.ghost)');
  const n = (await go.textContent()).replace('Pokaż ', '');
  await go.click();
  await expect(page.locator('#sheet [role="dialog"]')).toHaveCount(0);
  await expect(page.locator('.fcnt b')).toHaveText(n);
  await page.locator('.fbar2 [data-fsh="kat"]').click();
  await page.locator('#sheet [data-fshclr="kat"]').click();
  await expect(page.locator('#sheet [data-kat="all"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#sheet .fshx').click();
  await expect(page.locator('.fbar2 [data-fsh="kat"]')).toHaveText('Białko');
});

test('Wstecz zamyka arkusz filtrów i zostaje w Posiłkach; Tab nie wychodzi z arkusza', async ({ page }) => {
  await posilki(page, { type: 'obiad' });
  await page.locator('.fbar2 [data-fsh="pace"]').click();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('#sheet .fshbox')), 'fokus w arkuszu po Tab ' + i).toBe(true);
  }
  await page.goBack();
  await expect(page.locator('#sheet [role="dialog"]')).toHaveCount(0);
  expect(await page.evaluate(() => S.tab)).toBe('meals');
});

test('forma: przy kolacji i przy przekąsce (od Przekąsek 1 i 3: Kanapki, Koktajle) przycisk „Forma” w pasku; „Wszystkie filtry” ma suwaki makro', async ({ page }) => {
  await posilki(page, { type: 'kolacja' });
  await expect(page.locator('.fbar2 [data-fsh="fo"]')).toBeVisible();
  await posilki(page, { type: 'przekaska' });
  await expect(page.locator('.fbar2 [data-fsh="fo"]')).toBeVisible();
  await page.locator('.fbar2 [data-fsh="all"]').click();
  await expect(page.locator('#sheet #makro')).toBeAttached();
  await expect(page.locator('#sheet [data-r="minP"]')).toBeAttached();
});
