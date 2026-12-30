// Każde pole liczby na każdym ekranie: dotknięcie i wpis zastępują liczbę, drugie dotknięcie i wpis też („12” i „7” dają „7”, nie „127”).
// Pola są zbierane z ekranu, więc nowe pole trafia do testu samo. Zachowanie nie zależy od szerokości ani motywu: po jednym projekcie na silnik.
const { test, expect } = require('./pomocnicze');
test.beforeEach(({}, info) => { test.skip(!/-jasny$/.test(info.project.name), 'zachowanie nie zależy od szerokości i motywu'); });

const DOBRZE = '„12”, potem „7”';
// Dotknięcie, wpis, drugie dotknięcie, wpis; zwraca wartości pola po obu wpisach. cel: co dotyka osoba, pole: gdzie trafia wpis
async function dwaWpisy(page, cel, pole) {
  const wpis = async (co, tekst) => {
    await co.click();
    await page.waitForTimeout(60); // WebKit ustawia kursor już po kliknięciu
    await page.keyboard.type(tekst);
    return pole.inputValue();
  };
  const raz = await wpis(cel, '12');
  await page.waitForTimeout(520); // dłużej niż ochrona zaznaczenia (500 ms)
  const dwa = await wpis(pole, '7');
  await page.evaluate(() => document.activeElement.blur());
  return `„${raz}”, potem „${dwa}”`;
}

const POLA = '#main input[inputmode="decimal"],#main input[inputmode="numeric"],#main button.wp-val';
// Ekrany z polami i liczba pól w dniu pisania testu: mniej pól oznacza, że test przestał je widzieć
const EKRANY = [
  { nazwa: 'Mój dzień', tab: 'day', min: 20 },
  { nazwa: 'Posiłki', tab: 'meals', min: 0 },
  { nazwa: 'Trening', tab: 'train', min: 2 },
  { nazwa: 'Zdrowie', tab: 'health', min: 16 },
  { nazwa: 'Badania', tab: 'labs', min: 2 },
  { nazwa: 'Ustawienia', tab: 'set', min: 5 },
  { nazwa: 'ochota „inne”', tab: 'sos', min: 1, stan: { sosStep: 'inne' } },
];
for (const e of EKRANY) test(`pola liczb, dwa dotknięcia z wpisem: ${e.nazwa}`, async ({ miara, page }) => {
  test.setTimeout(120000);
  await miara.otworz({ hash: '', tab: e.tab, gotowe: () => typeof render === 'function' && typeof S === 'object' });
  const pokaz = () => page.evaluate(([t, s]) => {
    S.onb = true; SHEET = false; S.still = true; S.tab = t; Object.assign(S, s); render();
    document.querySelectorAll('#main details').forEach((d) => { d.open = true; });
  }, [e.tab, e.stan || {}]);
  await pokaz();
  const pola = await page.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.checkVisibility() && !x.disabled).map((x) => ({ id: x.id, wiersz: x.tagName === 'BUTTON' })), POLA);
  expect(pola.filter((p) => !p.id), 'pola bez id').toEqual([]);
  expect(pola.length, 'liczba pól').toBeGreaterThanOrEqual(e.min);
  const zle = [];
  for (const p of pola) {
    await pokaz();
    const cel = page.locator(`[id="${p.id}"]`), pole = p.wiersz ? page.locator('.wp-in') : cel;
    const w = await dwaWpisy(page, cel, pole);
    if (w !== DOBRZE) zle.push(`${p.id}: ${w}`);
  }
  expect(zle).toEqual([]);
});

// Serie w trwającym treningu: ciężar i powtórzenia mają własną obsługę, zasada dla osoby jest ta sama.
// Jedno ćwiczenie wystarcza: wszystkie pola serii rysuje ta sama funkcja
for (const osobno of [false, true]) test(`pola liczb, dwa dotknięcia z wpisem: seria w treningu${osobno ? ', każda noga osobno' : ''}`, async ({ miara, page }) => {
  await miara.otworz({ hash: '', gotowe: () => typeof render === 'function' && typeof S === 'object' && S.gym });
  await page.evaluate((nog) => {
    S.onb = true; SHEET = false; S.tips = { train: 1 }; S.still = true; S.tab = 'train';
    S.gym = GYM.fix({ next: 'A', seen: true, ...(nog ? { nog: { legpress: 1 } } : {}) }); render();
  }, osobno);
  await page.locator('#main .gym [data-gymgo]').first().click();
  const pola = await page.locator('#main [data-pole^="legpress|"]').evaluateAll((l) => l.filter((x) => x.checkVisibility()).map((x) => x.dataset.pole));
  expect(pola.length, 'pola serii').toBeGreaterThanOrEqual(osobno ? 4 : 2);
  expect(new Set(pola.map((p) => p.split('|')[2])).size, 'obie nogi').toBe(osobno ? 2 : 1);
  const zle = [];
  for (const p of pola) {
    const pole = page.locator(`#main [data-pole="${p}"]`), w = await dwaWpisy(page, pole, pole);
    if (w !== DOBRZE) zle.push(`${p}: ${w}`);
  }
  expect(zle).toEqual([]);
});
