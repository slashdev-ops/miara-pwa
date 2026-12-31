// Cofanie ruchem palca w prawo. Działa tak samo jak Wstecz telefonu: po puszczeniu palca wywołuje history.back(), a poziomami
// (arkusz, temat, podekran, poprzednia zakładka) zarządza nawigacja w app.js. Plik pilnuje samego ruchu i obrazu pod palcem:
// pod przesuwanym ekranem widać poprzedni, zapamiętany przy zmianie ekranu razem z miejscem przewinięcia.
// Pierwszeństwo mają: przewijanie w pionie, listy przewijane w bok, pola, suwaki, rysunki i gest krawędzi systemu.
const GEST = (() => {
  const PROG = 12, KRAWEDZ = 30, ILE = 6; // px do rozpoznania ruchu, px od krawędzi z gestem systemu, liczba pamiętanych ekranów
  const OMIJAJ = 'input,textarea,select,canvas,nav,[role="slider"],.wp-sq,.wp-chg,.toast,.tourw';
  const EKRANY = new Map(); // klucz ekranu -> { naglowek, tresc, tab, waski, y }
  let ekran = '', przewiniecie = 0; // bieżący ekran i jego ostatnie przewinięcie
  let g = null; // trwający ruch palca
  let czeka = false, odKrawedzi = false, doKiedy = 0, bezKliku = 0, zegar = 0;
  const korzen = () => document.documentElement, el = (id) => document.getElementById(id);
  const bezRuchu = () => korzen().dataset.still === '1' || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const powiekszona = () => !!window.visualViewport && window.visualViewport.scale > 1.01;

  // Wywoływane na początku render(): gdy zmienia się ekran, odchodzący zostaje w pamięci
  function zapamietaj(nowy) {
    if (nowy === ekran || typeof document === 'undefined' || !document.body || typeof window === 'undefined' || !window.addEventListener) return;
    const m = el('main'), h = document.querySelector && document.querySelector('body > header');
    if (ekran && m && h && m.innerHTML) {
      EKRANY.delete(ekran);
      EKRANY.set(ekran, { naglowek: h.innerHTML, tresc: m.innerHTML, tab: ekran.split(':')[0], waski: document.body.classList.contains('hrestop'), y: przewiniecie });
      if (EKRANY.size > ILE) EKRANY.delete(EKRANY.keys().next().value);
    }
    if (g || czeka) { g = null; czeka = false; sprzatnij(); }
    ekran = nowy; przewiniecie = 0;
  }
  const miejsce = (klucz) => (EKRANY.has(klucz) ? EKRANY.get(klucz).y : null);

  // Warstwy: .pod (poprzedni ekran), .podt (tło przesuwanego ekranu), nagłówek i treść nad nimi
  function podloz(klucz) {
    const e = EKRANY.get(klucz), p = document.createElement('div'), t = document.createElement('div');
    p.className = 'pod' + (e && e.waski ? ' hrestop' : ''); p.inert = true; p.setAttribute('inert', ''); p.setAttribute('aria-hidden', 'true');
    if (e) {
      p.innerHTML = `<header>${e.naglowek}</header><main>${e.tresc}</main>`;
      p.querySelectorAll('[id]').forEach((x) => { if (!/^(ses_|helpres)/.test(x.id)) x.removeAttribute('id'); }); // zostają nazwy, od których zależą style
      const m = p.querySelector('main'); m.id = 'main'; m.dataset.tab = e.tab;
    }
    t.className = 'podt'; el('main').after(p, t);
    if (e) p.scrollTop = e.y;
  }
  const warstwy = () => (g && g.arkusz ? [document.querySelector('#sheet .sheetbox')] : [document.querySelector('body > header'), el('main'), document.querySelector('.podt')]).filter(Boolean);
  function przesun(px) { for (const w of warstwy()) w.style.transform = px ? `translateX(${px}px)` : ''; }
  // Pasek sesji siłowni jest przypięty do ekranu, a przesuwana treść zmieniłaby jego punkt odniesienia: na czas ruchu stoi w tym samym miejscu względem treści
  function przypnij() {
    const d = document.querySelector('#main #ses_dol'); if (!d) return;
    const r = d.getBoundingClientRect(), m = el('main').getBoundingClientRect();
    Object.assign(d.style, { position: 'absolute', top: r.top - m.top + 'px', bottom: 'auto', left: r.left - m.left + 'px', right: 'auto', width: r.width + 'px' });
  }
  function sprzatnij() {
    clearTimeout(zegar); delete korzen().dataset.gest; delete korzen().dataset.gestk;
    document.querySelectorAll('.pod,.podt').forEach((x) => x.remove());
    for (const w of [document.querySelector('body > header'), el('main'), document.querySelector('#sheet .sheetbox')]) if (w) w.style.transform = '';
    const d = document.querySelector('#main #ses_dol'); if (d) for (const k of ['position', 'top', 'bottom', 'left', 'right', 'width']) d.style[k] = '';
  }

  const wBok = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) if (x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true; return false; };
  function start(e) {
    bezKliku = 0;
    if (g || czeka || !e.isPrimary || e.button || e.pointerType === 'mouse' || korzen().dataset.gest || powiekszona() || !navMozna()) return;
    if (!e.target.closest || e.target.closest(OMIJAJ) || wBok(e.target)) return;
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, on: false, slad: [[e.clientX, e.timeStamp]] };
  }
  function ruch(e) {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) {
      if (dx < -PROG || (Math.abs(dy) > PROG && Math.abs(dy) > Math.abs(dx))) { g = null; return; }
      if (dx < PROG || dx < Math.abs(dy) * 1.3) return;
      g.on = true; g.arkusz = sheetAny();
      try { korzen().setPointerCapture(g.id); } catch (_) { /* palec już puszczony */ }
      korzen().dataset.gest = '1';
      if (!bezRuchu() && !g.arkusz) { podloz(navPoprzedni()); przypnij(); }
    }
    g.dx = Math.max(0, dx); g.slad.push([e.clientX, e.timeStamp]);
    if (!bezRuchu()) przesun(g.dx);
  }
  function koniec(e) {
    if (!g || e.pointerId !== g.id) return;
    if (!g.on) { g = null; return; }
    bezKliku = Date.now() + 350;
    // Prędkość z ostatnich 100 ms: palec zatrzymany przed puszczeniem oznacza rezygnację
    const S1 = g.slad.filter((q) => e.timeStamp - q[1] <= 100), v = S1.length > 1 ? (S1[S1.length - 1][0] - S1[0][0]) / Math.max(1, e.timeStamp - S1[0][1]) : 0;
    const w = korzen().clientWidth, tak = e.type === 'pointerup' && (g.dx > w * 0.35 || (v > 0.3 && g.dx > 30)), brzeg = g.x < KRAWEDZ;
    const dalej = () => {
      clearTimeout(zegar); g = null;
      if (!tak) { sprzatnij(); return; }
      czeka = true; odKrawedzi = brzeg; zegar = setTimeout(() => { czeka = false; sprzatnij(); }, 800);
      if (navAt() > 0) history.back(); else { czeka = false; navUp(); navSync(); sprzatnij(); }
    };
    if (bezRuchu()) { dalej(); return; }
    korzen().dataset.gestk = '1'; przesun(tak ? w : 0.01); zegar = setTimeout(dalej, 230);
  }

  // popstate: true = drugie cofnięcie z tego samego ruchu (system też rozpoznał gest krawędzi), nawigacja ma je pominąć
  function podwojne() {
    if (czeka) { czeka = false; doKiedy = odKrawedzi ? Infinity : 0; return false; }
    if (g) { g = null; sprzatnij(); return false; }
    if (Date.now() < doKiedy) { doKiedy = 0; return true; }
    return false;
  }

  if (typeof window !== 'undefined' && window.addEventListener && typeof document !== 'undefined' && document.documentElement) {
    document.addEventListener('pointerdown', start); document.addEventListener('pointermove', ruch);
    document.addEventListener('pointerup', koniec); document.addEventListener('pointercancel', koniec);
    document.addEventListener('click', (e) => { if (Date.now() < bezKliku) { bezKliku = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    window.addEventListener('scroll', () => { if (!korzen().dataset.gest) przewiniecie = window.scrollY; }, { passive: true });
    // Strona powiększona palcami: ruch w bok przesuwa ją jak zwykle
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (powiekszona()) korzen().dataset.zoom = '1'; else delete korzen().dataset.zoom; });
  }
  // Po narysowaniu poprzedniego ekranu: sprzątanie i sekunda na spóźnione cofnięcie systemu
  function cofniete() { sprzatnij(); if (doKiedy) doKiedy = Date.now() + 1000; }
  return { zapamietaj, miejsce, podwojne, cofniete };
})();
