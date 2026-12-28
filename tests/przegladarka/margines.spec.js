// Jeden boczny margines w całej aplikacji: zmienna --mb (12 px). Tytuł i treść zaczynają się na tej samej krawędzi,
// a żaden tekst nie podchodzi bliżej brzegu ekranu. Paski przewijane w bok mogą sięgać brzegu.
const { test, expect, bolPelny, celGotowy } = require('./pomocnicze');

const EKRANY = ['day', 'meals', 'train', 'health', 'set', 'help', 'cel', 'nogi', 'bol', 'bol-nerwy', 'foto', 'sos', 'labs', 'visit', 'review', 'krok', 'import', 'recipe', 'knee', 'mob', 'impact', 'challenge', 'pet', 'intro'];
const krawedzie = (page) => page.evaluate(() => {
  const m = document.getElementById('main'), W = document.documentElement.clientWidth, w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT), lewe = [], blisko = [];
  const przewijany = (e) => { for (; e && e !== m; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false; };
  while (w.nextNode()) {
    const t = w.currentNode, e = t.parentElement; if (!t.textContent.trim() || !e.checkVisibility() || e.closest('.sr, svg') || przewijany(e)) continue;
    const r = document.createRange(); r.selectNodeContents(t);
    for (const q of r.getClientRects()) {
      if (q.width < 4 || q.right < 0 || q.left > W) continue;
      lewe.push(Math.round(q.left)); if (q.left < 11.5 || q.right > W - 11.5) blisko.push(`${t.textContent.trim().slice(0, 30)}: ${Math.round(q.left)}-${Math.round(W - q.right)}`);
    }
  }
  // Tam, gdzie nagłówkiem jest wynik dnia (hrestop), zwykły tytuł jest tylko dla czytnika ekranu
  const g = document.querySelector('header'), h = g.querySelector('h1').getBoundingClientRect();
  // Podpis nad przyciskami albo listą stoi na tej samej krawędzi co one, bez własnego wcięcia
  const wciete = [...m.querySelectorAll('p, h3')].filter((e) => e.checkVisibility() && e.nextElementSibling && e.nextElementSibling.matches('.chips, .seg, .panel') && parseFloat(getComputedStyle(e).marginLeft) > 0).map((e) => e.textContent.trim().slice(0, 30));
  // Ramka z tekstem na całą szerokość ma odstęp z obu stron, niezależnie od tego, gdzie łamie się wiersz
  const ciasne = [...m.querySelectorAll('*')].filter((e) => { if (!e.checkVisibility() || e.closest('.sr, svg, button') || przewijany(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false; const c = getComputedStyle(e), q = e.getBoundingClientRect(); return /block|flex|grid|list-item/.test(c.display) && (q.left + parseFloat(c.paddingLeft) < 11.5 || q.right - parseFloat(c.paddingRight) > W - 11.5); }).map((e) => `${e.className || e.tagName}: ${e.textContent.trim().slice(0, 30)}`);
  return { ciasne, wciete, tytul: g.getBoundingClientRect().width > 1 ? Math.round(h.left) : null, tresc: Math.min(...lewe), blisko, bok: document.documentElement.scrollWidth - W };
});

for (const szer of [320, 390]) {
  test(`${szer} px: tytuł i treść na krawędzi 12 px na każdym ekranie`, async ({ miara, page }) => {
    test.slow(); // 24 ekrany w jednym teście, trzy z modelem 3D
    await miara.otworz({ tab: 'day', szer, stan: { still: true } });
    const zle = [];
    for (const tab of EKRANY) {
      if (tab.startsWith('bol')) await bolPelny(page, tab.slice(4));
      else await page.evaluate((t) => { S.tab = t; render(); window.scrollTo(0, 0); }, tab);
      if (tab === 'cel') await celGotowy(page);
      const k = await krawedzie(page);
      if ((k.tytul !== null && k.tytul !== 12 && tab !== 'intro') || k.tresc !== 12 || k.blisko.length || k.wciete.length || k.ciasne.length || k.bok > 0) zle.push({ tab, ...k });
    }
    expect(zle).toEqual([]);
  });
}
