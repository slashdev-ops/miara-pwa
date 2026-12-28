// Wspólne kroki testów w przeglądarce. Użycie w pliku testu:
//   const { test, expect } = require('./pomocnicze');
//   test('nazwa', async ({ miara, page }) => { await miara.otworz({ tab: 'train' }); ... });
// Fikstura `miara` zbiera błędy strony; po każdym teście lista błędów musi być pusta.
const { test: base, expect } = require('@playwright/test');

// Osoba wracająca: bez samouczka, z danymi i poznanym towarzyszem (najczęstszy stan w testach ekranów).
const OSOBA_WRACAJACA = { hidden: true, dataOk: true, seenPet: true };
const OSOBA_NOWA = { hidden: false, dataOk: false, seenPet: false };

// Otwiera Miarę z danymi pokazu.
// o.hash      scenariusz danych, domyślnie '#demo-pokaz'
// o.tab       ekran do pokazania ('day', 'meals', 'train', 'sos', ...)
// o.guide     stan samouczka (OSOBA_WRACAJACA, OSOBA_NOWA albo własny obiekt; null = jak w scenariuszu)
// o.stan      pola stanu S nadpisane przed rysowaniem, np. { sosStep: 'trig' }
// o.czas      stały zegar strony od wczytania, np. '2026-12-07T13:00:00'
// o.szer, o.wys  rozmiar okna; bez nich rozmiar z projektu
// o.motyw     'light' albo 'dark'; bez niego motyw z projektu
// o.konsola   true: błędy konsoli też trafiają do listy błędów
// o.gotowe    funkcja na stronie, na którą czekamy po wczytaniu; domyślnie dane pokazu wczytane (S.onb)
async function otworz(page, bledy, o = {}) {
  const { hash = '#demo-pokaz', tab = null, guide = OSOBA_WRACAJACA, stan = null, czas = null, szer = null, wys = 844, motyw = null, konsola = false } = o;
  if (konsola) page.on('console', (m) => { if (m.type() === 'error') bledy.push('konsola: ' + m.text()); });
  if (motyw) await page.emulateMedia({ colorScheme: motyw });
  if (szer) await page.setViewportSize({ width: szer, height: wys });
  await page.goto('about:blank');
  if (czas) await page.clock.install({ time: new Date(czas) });
  await page.goto('/index.html' + hash);
  await page.waitForFunction(o.gotowe || (() => typeof render === 'function' && typeof S === 'object' && S.onb));
  await page.evaluate(([t, g, s]) => {
    SHEET = false; S.lite = false; S.focus = false;
    if (g) S.guide = g;
    if (s) Object.assign(S, s);
    if (t) S.tab = t;
    render(); window.scrollTo(0, 0);
  }, [tab, guide, stan]);
}

// Słowa (litery i liczby) w #main widoczne w pierwszym widoku, bez banera pokazu i bez treści zwiniętych sekcji.
// doNaglowka: liczy tylko tekst nad pierwszym nagłówkiem h2 zaczynającym się od tego napisu.
const slowa = (page, doNaglowka) => page.evaluate((nag) => {
  const main = document.getElementById('main'), w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); let n = 0;
  const h = nag ? [...main.querySelectorAll('h2')].find((x) => x.textContent.startsWith(nag)) : null, lim = h ? h.getBoundingClientRect().top : innerHeight;
  while (w.nextNode()) {
    const t = w.currentNode, r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(), el = t.parentElement;
    if (b.height && b.top < lim && b.bottom > 0 && el.closest('details:not([open]) > :not(summary)') === null && !el.closest('.note.demo')) n += (t.textContent.match(/[\p{L}\p{N}]+/gu) || []).length;
  }
  return n;
}, doNaglowka || null);

const bezPoziomego = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

const test = base.extend({
  miara: async ({ page }, use) => {
    const bledy = [];
    page.on('pageerror', (e) => bledy.push('strona: ' + e.message));
    await use({ bledy, otworz: (o) => otworz(page, bledy, o), slowa: (nag) => slowa(page, nag), bezPoziomego: () => bezPoziomego(page) });
    expect(bledy, 'błędy strony w czasie testu').toEqual([]);
  },
});

// Ekran „Cel sylwetki” dociąga model 3D; widok jest kompletny dopiero po jego wczytaniu (albo gdy brakuje pomiarów)
const celGotowy = (page) => page.waitForFunction(() => S.tab !== 'cel' || !celNow().rys || !['', 'wczytuje'].includes(CEL_UI.stan), null, { timeout: 15000 });

// „Gdzie boli?” z każdą częścią naraz: pilna lista rozwinięta, wszystkie miejsca, kości i notatka albo inne źródło bólu (dalej)
const bolPelny = async (page, dalej = '') => {
  await page.evaluate(() => { S.tab = 'nogi'; NOGI_UI = 'bol'; Object.assign(BOL_UI, { noga: 'r', on: new Set(BOL.M.map((m) => 'r_' + m.id)), notka: true, kosci: true }); render(); window.scrollTo(0, 0); });
  await page.waitForFunction(() => BOL_UI.stan, null, { timeout: 20000 });
  await page.evaluate((d) => { BOL_UI.dalej = d; render(); document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); }, dalej);
};

module.exports = { bolPelny, celGotowy, test, expect, OSOBA_WRACAJACA, OSOBA_NOWA };
