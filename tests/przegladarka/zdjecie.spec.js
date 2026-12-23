// Zdjęcie na stojąco: wybór pliku, punkty, porównanie, usuwanie i kopia. Zdjęcia leżą w osobnej bazie w telefonie (foto.js).
const fs = require('fs');
const { test, expect } = require('./pomocnicze');

const OSOBA = { onb: true, sex: 'K', cm: '168', kg: '78', age: '40', goal: '70', touched: { kg: true, cm: true, age: true, goal: true }, meas: {}, still: true, pet: null };
const otworz = (miara, stan, o) => miara.otworz({ hash: '', gotowe: () => typeof render === 'function' && typeof S === 'object', tab: 'foto', stan: { ...OSOBA, ...stan }, ...o });
// Zdjęcie z aparatu: góra czerwona, dół niebieski; obrot 6 = zapisane bokiem ze znacznikiem EXIF „obróć w prawo”
async function plik(page, { w = 900, h = 1600, obrot = 0 } = {}) {
  const b = Buffer.from(await page.evaluate(([w, h, bok]) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = bok ? h : w; c.height = bok ? w : h;
    if (bok) { g.translate(0, w); g.rotate(-Math.PI / 2); }
    g.fillStyle = '#d02020'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#2040d0'; g.fillRect(0, h / 2, w, h / 2);
    return c.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, [w, h, obrot === 6]), 'base64');
  if (!obrot) return b;
  const tiff = Buffer.from([0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, obrot, 0, 0, 0, 0, 0, 0]), app = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]), n = app.length + 2;
  return Buffer.concat([b.subarray(0, 2), Buffer.from([0xff, 0xe1, n >> 8, n & 255]), app, b.subarray(2)]);
}
const wybierz = async (page, buffer, name = 'a.jpg', mimeType = 'image/jpeg') => page.locator('#foto_plik').setInputFiles({ name, mimeType, buffer });
const baza = (page) => page.evaluate(async () => (await FOTO.baza.lista()).map((z) => ({ ...z, dane: z.dane.byteLength })));
async function dodaj(page, o) { await wybierz(page, await plik(page, o)); await expect(page.locator('#foto_cel')).toBeVisible(); await page.getByRole('button', { name: 'Punkty są dobrze' }).click(); await expect(page.locator('#foto_c1')).toBeVisible(); }
// Zdjęcie sprzed tygodni wpisane do bazy wprost
const dawne = (page, d, dx) => page.evaluate(async ([d, dx]) => {
  const c = document.createElement('canvas'); c.width = 720; c.height = 1040; const b = await new Promise((r) => c.toBlob(r, 'image/jpeg'));
  const pts = FOTO.start('bok', 720, 1040); pts.ucho[0] = pts.bark[0] - dx; await FOTO.baza.dodaj({ id: 'x' + d, widok: 'bok', d, w: 720, h: 1040, pts, dane: await b.arrayBuffer() });
}, [d, dx]);

// Potwierdzenie działa dopiero po chwili, żeby podwójne dotknięcie niczego nie usunęło
const potwierdz = async (page) => { await page.waitForTimeout(700); await page.getByRole('button', { name: 'Tak, usuń na zawsze' }).click(); };

for (const szer of [320, 390]) {
  test(`${szer} px: wejście z Ustawień, zdjęcie, punkty, wynik i powrót`, async ({ miara, page }) => {
    await otworz(miara, {}, { szer, tab: 'set' });
    await page.locator('#fotorow').click();
    await expect(page.locator('#foto_h')).toBeFocused();
    const uklad = async () => {
      expect(await miara.bezPoziomego()).toBe(true);
      expect(await page.evaluate(() => [...document.querySelectorAll('#main .field label')].map((e) => Math.round(e.getBoundingClientRect().left)).filter((x) => x !== 12))).toEqual([]);
      expect(await page.evaluate(() => [...document.querySelectorAll('#main button, #main .plik, #main select')].map((b) => [b.textContent.slice(0, 20), b.getBoundingClientRect().height]).filter(([, h]) => h > 0 && h < 44))).toEqual([]);
    };
    await uklad();
    await expect(page.getByRole('button', { name: '2. Punkty' })).toBeDisabled();
    await wybierz(page, await plik(page));
    await expect(page.locator('#foto_pn')).toHaveText('Czubek głowy');
    await uklad();
    await page.getByRole('button', { name: 'Punkty są dobrze' }).click();
    await expect(page.locator('#main')).toContainText('Głowa przed barkiem');
    await expect(page.locator('#main')).toContainText('To pierwsze zdjęcie. Porównanie pojawi się po następnym.');
    await expect(page.getByRole('button', { name: '3. Wynik' })).toHaveAttribute('aria-current', 'step');
    await uklad();
    await page.getByRole('button', { name: '‹ Ustawienia' }).click();
    await expect(page.locator('#fotorow')).toBeFocused();
  });
}

test('zdjęcie zostaje po przeładowaniu, a nic nie trafia do pamięci Miary ani do sieci', async ({ miara, page }) => {
  const wyslane = []; page.on('request', (r) => { if (r.method() !== 'GET') wyslane.push(r.url()); });
  await otworz(miara); await dodaj(page);
  expect(await page.evaluate(() => { save(); return Object.values(localStorage).join('').includes('/9j/') || 'zdjecia' in S; })).toBe(false);
  await otworz(miara);
  await expect(page.locator('#foto_c1')).toBeVisible();
  expect((await baza(page)).length).toBe(1); expect(wyslane).toEqual([]);
});

test('zdjęcie obrócone znacznikiem stoi prosto, jest zmniejszone i nie ma znaczników EXIF', async ({ miara, page }) => {
  await otworz(miara); await dodaj(page, { w: 1500, h: 2000, obrot: 6 });
  const [z] = await baza(page); expect([z.w, z.h]).toEqual([780, 1040]);
  const r = await page.evaluate(async () => {
    const [z] = await FOTO.baza.lista(), b = await createImageBitmap(new Blob([z.dane])), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d'); g.drawImage(b, 0, 0);
    return { gora: [...g.getImageData(390, 60, 1, 1).data], dol: [...g.getImageData(390, 980, 1, 1).data], exif: new TextDecoder('latin1').decode(z.dane).includes('Exif') };
  });
  expect(r.gora[0]).toBeGreaterThan(150); expect(r.dol[2]).toBeGreaterThan(150); expect(r.exif).toBe(false);
});

test('plik, który nie jest zdjęciem: komunikat i brak zapisu', async ({ miara, page }) => {
  await otworz(miara); await wybierz(page, Buffer.from('to nie zdjęcie'), 'a.heic', 'image/heic');
  await expect(page.locator('#foto_blad')).toHaveText('Nie udało się otworzyć tego pliku. Wybierz zdjęcie JPG albo PNG.');
  expect(await baza(page)).toEqual([]);
});

test('punkty: przeciąganie, strzałki z klawiatury, następny i poprzedni punkt', async ({ miara, page }) => {
  await otworz(miara, {}, { szer: 390 }); await wybierz(page, await plik(page));
  const c = page.locator('#foto_cel'); await expect(c).toBeVisible();
  const poz = () => page.evaluate(() => structuredClone(FOTO_UI.szkic.pts)), a = await poz();
  await page.getByRole('button', { name: 'W prawo' }).focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  const b = await poz(); expect(b.top[0]).toBeGreaterThan(a.top[0]); expect(b.top[1]).toBe(a.top[1]);
  await expect(page.getByRole('button', { name: 'W prawo' })).toBeFocused();
  await page.getByRole('button', { name: 'Następny punkt' }).click(); await expect(page.locator('#foto_pn')).toHaveText('Ucho');
  await page.getByRole('button', { name: 'Poprzedni punkt' }).click(); await expect(page.locator('#foto_pn')).toHaveText('Czubek głowy');
  await c.scrollIntoViewIfNeeded(); const r = await c.boundingBox(), k = r.width / (await page.evaluate(() => FOTO_UI.szkic.w)), [x, y] = [r.x + b.dol[0] * k, r.y + b.dol[1] * k];
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 30, y - 20, { steps: 4 }); await page.mouse.up();
  const d = await poz(); expect(d.dol[0] - b.dol[0]).toBeCloseTo(30 / k, -1); expect(d.dol[1] - b.dol[1]).toBeCloseTo(-20 / k, -1);
  await expect(page.locator('#foto_pn')).toHaveText('Podłoga'); expect(await baza(page)).toEqual([]);
});

test('drugie zdjęcie: „Porównaj”, mała różnica jako błąd zdjęcia, duża z kierunkiem, wybór wcześniejszego zdjęcia', async ({ miara, page }) => {
  await otworz(miara); await dawne(page, '2026-09-01', 150); await dawne(page, '2026-10-01', 45); await dawne(page, '2026-11-01', 40); await otworz(miara);
  await expect(page.getByRole('button', { name: '3. Porównaj' })).toBeVisible();
  await expect(page.locator('#foto_wyn')).toContainText('Głowa jest mniej wysunięta do przodu.');
  await page.locator('#foto_z').selectOption('x2026-10-01');
  await expect(page.locator('#foto_wyn')).toContainText('może być błędem zdjęcia');
  await expect(page.locator('#foto_c0')).toHaveAttribute('aria-label', /Zdjęcie: /);
  await page.getByRole('button', { name: 'Z przodu' }).click();
  await expect(page.locator('#foto_plik')).toBeAttached();
});

test('usuwanie wymaga potwierdzenia; „Usuń wszystkie zdjęcia” czyści bazę', async ({ miara, page }) => {
  await otworz(miara); for (const d of ['2026-09-01', '2026-10-01', '2026-11-01']) await dawne(page, d, 40); await otworz(miara);
  await page.getByRole('button', { name: 'Usuń te zdjęcia' }).click();
  await expect(page.locator('#foto_us')).toHaveText('Tego nie da się cofnąć.'); expect((await baza(page)).length).toBe(3);
  await potwierdz(page);
  await expect.poll(async () => (await baza(page)).map((z) => z.id)).toEqual(['x2026-10-01']);
  await dawne(page, '2026-12-01', 40); await dawne(page, '2026-12-02', 40); await otworz(miara);
  await page.getByRole('button', { name: 'Usuń wszystkie zdjęcia' }).click(); await potwierdz(page);
  await expect.poll(async () => (await baza(page)).length).toBe(0);
  await expect(page.locator('#foto_blad')).toHaveText('Zdjęcia usunięte.');
});

test('nieudany zapis: komunikat, zdjęcie zostaje do ponowienia, stan Miary bez zmian', async ({ miara, page }) => {
  await otworz(miara); await wybierz(page, await plik(page)); await expect(page.locator('#foto_cel')).toBeVisible();
  const przed = await page.evaluate(() => { FOTO.baza.dodaj = () => Promise.reject(new Error('QuotaExceededError')); return JSON.stringify(S); });
  await page.getByRole('button', { name: 'Punkty są dobrze' }).click();
  await expect(page.locator('#foto_blad')).toHaveText('Nie udało się zapisać zdjęcia. Sprawdź wolne miejsce w telefonie.');
  await expect(page.locator('#foto_cel')).toBeVisible(); expect(await page.evaluate(() => JSON.stringify(S))).toBe(przed);
});

test('kopia: bez zgody nie ma zdjęć, ze zgodą plik je zawiera i odtwarza; kopia do przeglądu nigdy', async ({ miara, page }) => {
  await otworz(miara); await dodaj(page);
  const zapisz = async () => { const [d] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => bkExport())]); return fs.readFileSync(await d.path(), 'utf8'); };
  expect(JSON.parse(await zapisz()).zdjecia).toBeUndefined();
  await page.evaluate(() => { S.tab = 'foto'; render(); }); await page.getByLabel('Dołączaj zdjęcia do kopii danych').check();
  await expect(page.locator('#main')).toContainText('Zdjęcia trafią do pliku kopii.');
  const txt = await zapisz(); expect(JSON.parse(txt).zdjecia.length).toBe(1);
  expect(await page.evaluate(() => bkBuild(false).includes('zdjecia') || bkBuild(true).includes('fotoKopia'))).toBe(false);
  expect(JSON.parse(await (async () => { await page.evaluate(() => { S.bkNoHealth = true; }); return zapisz(); })()).zdjecia).toBeUndefined();
  await page.evaluate(() => FOTO.baza.wyczysc());
  await page.evaluate((t) => { BK_PENDING = bkParse(t); S.tab = 'set'; render(); }, txt);
  await expect(page.locator('#main')).toContainText('1 zdjęcie');
  await page.locator('[data-bkapply]').click();
  await expect.poll(async () => (await baza(page)).map((z) => [z.widok, z.w, z.h])).toEqual([['bok', 585, 1040]]);
});

test('uszkodzone zdjęcia w kopii są pomijane', async ({ miara, page }) => {
  await otworz(miara);
  const n = await page.evaluate(() => FOTO.zKopii([null, { id: 'a' }, { id: 'b', widok: 'tyl', d: '2026-01-01', w: 10, h: 10, pts: {}, dane: '/9j/' }, { id: '<b>', widok: 'bok', d: '<i>', w: 720, h: 1040, pts: FOTO.start('bok', 720, 1040), dane: '/9j/AAAA' }]));
  expect(n).toEqual({ n: 0, dodane: [] }); expect(await baza(page)).toEqual([]);
});

test('bez własnego wzrostu, bez wieku i poniżej 18 lat: wyjaśnienie zamiast wyboru zdjęcia; w pokazie bez zapisu', async ({ miara, page }) => {
  await otworz(miara, { touched: { kg: true, age: true } }); await expect(page.locator('#main')).toContainText('Wpisz wzrost'); await expect(page.locator('#foto_plik')).toHaveCount(0);
  await otworz(miara, { age: '16' }); await expect(page.locator('#main')).toContainText('od 18 lat'); await expect(page.locator('#foto_plik')).toHaveCount(0);
  await miara.otworz({ tab: 'foto' }); await expect(page.locator('#main')).toContainText('W pokazie zdjęcia są wyłączone.');
});

test('podwójne dotknięcie „Usuń” nie usuwa zdjęć', async ({ miara, page }) => {
  await otworz(miara); await dawne(page, '2026-09-01', 40); await otworz(miara);
  await page.getByRole('button', { name: 'Usuń to zdjęcie' }).dblclick();
  await expect(page.locator('#foto_us')).toHaveText('Tego nie da się cofnąć.'); await page.waitForTimeout(300);
  expect((await baza(page)).length).toBe(1);
});

test('krok 3 w trakcie zaznaczania pokazuje zapisane zdjęcia i niczego nie zapisuje; szkic czeka w kroku 2', async ({ miara, page }) => {
  await otworz(miara); await wybierz(page, await plik(page)); await expect(page.locator('#foto_cel')).toBeVisible();
  await expect(page.getByRole('button', { name: '3. Wynik' })).toBeDisabled();
  await dawne(page, '2026-09-01', 40); await otworz(miara);
  await page.getByRole('button', { name: '2. Punkty' }).click(); await page.getByRole('button', { name: '3. Wynik' }).click();
  await expect(page.locator('#foto_szkic')).toHaveCount(0);
  await page.getByRole('button', { name: 'Dodaj nowe zdjęcie' }).click(); await wybierz(page, await plik(page)); await expect(page.locator('#foto_cel')).toBeVisible();
  await page.getByRole('button', { name: '3. Wynik' }).click();
  await expect(page.locator('#foto_szkic')).toHaveText('Punkty nie są jeszcze zapisane. Wróć do kroku 2 i wybierz „Punkty są dobrze”.');
  expect((await baza(page)).map((z) => z.id)).toEqual(['x2026-09-01']);
  await page.getByRole('button', { name: '2. Punkty' }).click(); await page.getByRole('button', { name: 'Punkty są dobrze' }).click();
  await expect(page.getByRole('button', { name: '3. Porównaj' })).toHaveAttribute('aria-current', 'step'); expect((await baza(page)).length).toBe(2);
});

test('zmiana ustawienia porzuca szkic; zmiana w czasie otwierania pliku nie zmienia ustawienia zdjęcia', async ({ miara, page }) => {
  await otworz(miara); await wybierz(page, await plik(page)); await expect(page.locator('#foto_cel')).toBeVisible();
  await page.getByRole('button', { name: '1. Zdjęcie' }).click(); await page.getByRole('button', { name: 'Z przodu' }).click();
  await expect(page.getByRole('button', { name: '2. Punkty' })).toBeDisabled();
  await page.evaluate(() => { const w = FOTO.wczytaj; FOTO.wczytaj = async (f) => { const o = await w(f); await new Promise((r) => { window.dalej = r; }); return o; }; });
  await wybierz(page, await plik(page)); await page.waitForFunction(() => !!window.dalej);
  await page.getByRole('button', { name: 'Z boku' }).click(); await page.evaluate(() => window.dalej());
  await expect(page.locator('#foto_cel')).toBeVisible(); expect(await page.evaluate(() => [FOTO_UI.szkic.widok, FOTO_UI.w])).toEqual(['przod', 'przod']);
});

test('bez wieku albo wzrostu zapisane zdjęcia nadal można usunąć', async ({ miara, page }) => {
  await otworz(miara); await dawne(page, '2026-09-01', 40);
  await otworz(miara, { age: '16' }); await expect(page.locator('#foto_ile')).toHaveText('W tym telefonie są zapisane zdjęcia: 1.');
  await page.getByRole('button', { name: 'Usuń wszystkie zdjęcia' }).click(); await potwierdz(page);
  await expect.poll(async () => (await baza(page)).length).toBe(0); await expect(page.locator('#foto_ile')).toHaveCount(0);
});

test('wczytanie kopii: „Cofnij” przywraca poprzednie dane i usuwa tylko dodane zdjęcia, własne punkty zostają', async ({ miara, page }) => {
  await otworz(miara); await dawne(page, '2026-09-01', 40); await dawne(page, '2026-10-01', 40);
  await page.evaluate(async () => {
    const zdjecia = await FOTO.doKopii(), k = JSON.parse(bkBuild(false)); k.data.kg = '91'; k.zdjecia = [...zdjecia, { id: 'zly' }];
    await FOTO.baza.usun('x2026-10-01'); const [z] = await FOTO.baza.lista(); z.pts.ucho[0] = 111; await FOTO.baza.dodaj(z);
    BK_PENDING = bkParse(JSON.stringify(k)); S.tab = 'set'; render();
  });
  await page.locator('[data-bkapply]').click();
  await expect(page.locator('#toast')).toContainText('Wczytano 2 z 3 zdjęć'); expect((await baza(page)).map((z) => [z.id, z.pts.ucho[0] === 111])).toEqual([['x2026-09-01', true], ['x2026-10-01', false]]);
  expect(await page.evaluate(() => S.kg)).toBe('91');
  await page.getByRole('button', { name: 'Cofnij' }).click();
  await expect.poll(() => page.evaluate(() => S.kg)).toBe('78'); await expect.poll(async () => (await baza(page)).map((z) => z.id)).toEqual(['x2026-09-01']);
});

test('kopia z innym rozmiarem obrazu niż podany jest odrzucana przed odczytem obrazu', async ({ miara, page }) => {
  await otworz(miara); await dawne(page, '2026-09-01', 40);
  const r = await page.evaluate(async () => { const [z] = await FOTO.doKopii(); await FOTO.baza.wyczysc(); let odczyty = 0; const c = window.createImageBitmap; window.createImageBitmap = (...a) => { odczyty++; return c(...a); }; return { ...(await FOTO.zKopii([{ ...z, w: 700 }])), odczyty }; });
  expect(r).toEqual({ n: 0, dodane: [], odczyty: 0 });
});

test('przeglądarka bez opcji obrotu zdjęcia: plik otwiera się drugą próbą', async ({ miara, page }) => {
  await otworz(miara); await page.evaluate(() => { const c = window.createImageBitmap; window.createImageBitmap = (b, o) => (o ? Promise.reject(new TypeError('imageOrientation')) : c(b)); });
  await wybierz(page, await plik(page)); await expect(page.locator('#foto_cel')).toBeVisible();
});
