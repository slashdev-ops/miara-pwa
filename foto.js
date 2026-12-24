// Zdjęcie na stojąco: punkty ustawia osoba, Miara liczy z nich odległości i porównuje własne zdjęcia tej osoby.
// Bez rozpoznawania i ocen. Zdjęcia leżą w osobnej bazie IndexedDB w telefonie, poza zapisem Miary (localStorage).
// Miary i zdania są czystymi funkcjami (tests/smoke.js); obraz i baza działają tylko w przeglądarce (tests/przegladarka/zdjecie.spec.js).
const FOTO = (() => {
  const W = 720, H = 1040, MAX = 1040; // układ konturu i największy bok zapisanego zdjęcia (px)
  const PKT = {
    bok: [['top', 'Czubek głowy', 'Najwyższy punkt, bez włosów'], ['ucho', 'Ucho', 'Mały płatek przed otworem ucha'], ['kark', 'Kark', 'Wystający kręg u nasady szyi'], ['bark', 'Bark', 'Środek barku z boku'], ['dol', 'Podłoga', 'Miejsce, gdzie stoi pięta']],
    przod: [['top', 'Czubek głowy', 'Najwyższy punkt, bez włosów'], ['b1', 'Bark po lewej', 'Kostny szczyt barku, lewa strona zdjęcia'], ['b2', 'Bark po prawej', 'Kostny szczyt barku, prawa strona zdjęcia'], ['k1', 'Kolano po lewej', 'Wewnętrzny brzeg kolana'], ['k2', 'Kolano po prawej', 'Wewnętrzny brzeg kolana'], ['dol', 'Podłoga', 'Między piętami']],
  };
  const TEL = ['Oprzyj telefon pionowo na wysokości bioder, około 3 metry od siebie.', 'Ustaw samowyzwalacz w aparacie albo poproś kogoś o zdjęcie.'], NAST = 'Następnym razem ustaw telefon w tym samym miejscu.';
  const JAK = {
    bok: [...TEL, 'Stań bokiem, w dopasowanym stroju. Długie włosy zepnij.', 'Zrób kilka kroków w miejscu i stań tak, jak zwykle. Nie prostuj się specjalnie.', NAST],
    przod: [...TEL, 'Stań przodem, boso, w krótkich spodenkach.', 'Złącz kostki i rozluźnij ręce. Kolana i stopy skieruj do przodu.', NAST],
  };
  // Obrys postaci i położenie punktów startowych w układzie 720 x 1040 (z modelu MakeHuman, licencja CC0)
  const KON = {
    bok: 'M328 132L345 132L363 139L374 150L381 168L377 192L365 207L365 231L370 245L386 268L390 295L385 332L371 372L367 413L373 439L401 486L402 513L395 535L376 559L371 572L367 629L361 660L361 677L375 716L379 756L375 796L362 852L365 907L355 915L294 915L267 913L260 909L260 903L295 894L316 880L278 884L270 882L267 877L309 861L323 851L332 838L324 767L323 718L306 683L294 609L294 562L304 502L291 458L279 469L270 487L270 470L257 490L254 487L261 471L244 488L242 484L246 479L245 471L229 483L226 482L235 459L217 478L214 480L210 477L229 449L209 465L204 467L202 464L222 440L244 422L267 412L292 389L292 331L306 298L330 259L330 254L320 232L298 229L284 195L292 184L294 161L303 145L314 136L327 133Z',
    przod: 'M354 127L370 128L385 138L391 150L393 177L399 180L397 198L388 203L381 217L384 245L397 256L441 266L458 280L506 347L536 375L585 432L599 454L607 482L604 485L597 479L595 470L587 467L583 454L571 442L566 441L557 449L560 430L505 392L439 322L434 319L431 321L415 370L413 405L429 446L433 473L445 510L446 539L441 570L423 624L417 658L419 683L425 704L425 729L419 756L393 817L383 854L388 885L397 902L387 911L368 911L364 914L351 911L338 913L322 903L332 882L336 856L326 818L299 753L294 727L294 704L301 671L300 642L280 577L273 539L274 509L284 482L290 445L306 406L304 370L291 337L289 322L286 319L282 321L213 393L163 426L159 430L163 449L158 448L153 441L148 442L136 454L133 466L126 469L121 480L112 485L116 464L133 433L183 375L211 349L259 282L280 265L317 258L333 247L338 237L338 218L331 203L322 197L320 180L326 177L326 160L333 139L340 132L353 128Z',
  };
  const WZOR = {
    bok: { top: [339, 133], ucho: [345, 179], kark: [375, 257], bark: [349, 277], dol: [360, 915] },
    przod: { top: [360, 128], b1: [279, 267], b2: [441, 267], k1: [353, 675], k2: [367, 675], dol: [360, 898] },
  };
  const pl = (v) => String(Math.round(v * 10) / 10).replace('.', ','), jed = (v, j) => pl(Math.abs(v)) + (j === '°' ? '°' : ' cm') + (v < 0 ? ' za barkiem' : ''); // ujemna może być tylko głowa względem barku
  const skala = (p, cm) => cm / Math.max(1, p.dol[1] - p.top[1]);

  // Odległość ucha od barku w stronę, w którą patrzy osoba (ucho leży przed karkiem); ujemna, gdy ucho jest za barkiem
  const przed = (p) => (p.ucho[0] - p.bark[0]) * (Math.sign(p.ucho[0] - p.kark[0]) || 1);

  // Próg: poniżej niego różnica może być błędem zdjęcia (reguła aplikacji, ostrożniejsza niż błąd pomiaru w badaniach)
  const MIARY = {
    bok: [
      { n: 'Głowa przed barkiem', j: 'cm', prog: 2, f: (p, s) => przed(p) * s, mn: 'Głowa jest mniej wysunięta do przodu.', wi: 'Głowa jest bardziej wysunięta do przodu.' },
      { n: 'Kąt głowy', j: '°', prog: 5, f: (p) => Math.atan2(p.kark[1] - p.ucho[1], Math.abs(p.kark[0] - p.ucho[0])) * 180 / Math.PI, mn: 'Głowa jest bardziej wysunięta.', wi: 'Głowa jest wyżej i mniej wysunięta.' }],
    przod: [
      { n: 'Różnica wysokości barków', j: 'cm', prog: 2, f: (p, s) => Math.abs(p.b1[1] - p.b2[1]) * s, mn: 'Barki są na bardziej równej wysokości.', wi: 'Barki różnią się bardziej.' },
      { n: 'Przerwa między kolanami', j: 'cm', prog: 2, f: (p, s) => Math.abs(p.k2[0] - p.k1[0]) * s, mn: 'Kolana są bliżej siebie.', wi: 'Kolana są dalej od siebie.', d: ' Zmierz przerwę miarką.' }],
  };
  const miary = (widok, pts, cm) => MIARY[widok].map((m) => ({ n: m.n, j: m.j, v: Math.round(m.f(pts, skala(pts, cm)) * 10) / 10, prog: m.prog }));
  function zdanie(widok, i, a, b) {
    const m = MIARY[widok][i], r = Math.round((b - a) * 10) / 10, ile = jed(Math.abs(r), m.j);
    return Math.abs(r) < m.prog ? `Różnica ${ile} może być błędem zdjęcia.${m.d || ''}` : `${r < 0 ? m.mn : m.wi} Różnica: ${ile}.`;
  }
  // Punkty startowe z konturu, wpasowane w zdjęcie o dowolnych proporcjach
  function start(widok, w, h) {
    const k = Math.min(w / W, h / H), o = {};
    for (const [n, [x, y]] of Object.entries(WZOR[widok])) o[n] = [w / 2 + (x - W / 2) * k, h / 2 + (y - H / 2) * k];
    return o;
  }

  // ---- Obraz: odczyt pliku, zmniejszenie i zapis jako JPEG bez znaczników (także bez miejsca zrobienia zdjęcia)
  // Starsza przeglądarka może nie znać opcji obrotu i zgłasza TypeError: wtedy druga próba bez niej
  async function wczytaj(plik) {
    const b = await createImageBitmap(plik, { imageOrientation: 'from-image' }).catch((e) => { if (e instanceof TypeError) return createImageBitmap(plik); throw e; }), k = Math.min(1, MAX / b.height, MAX / b.width), w = Math.round(b.width * k), h = Math.round(b.height * k), c = document.createElement('canvas');
    c.width = w; c.height = h; c.getContext('2d').drawImage(b, 0, 0, w, h); b.close();
    const p = await new Promise((r) => { c.toBlob(r, 'image/jpeg', 0.88); }); if (!p) throw new Error('jpeg');
    return { w, h, dane: await p.arrayBuffer() };
  }
  const obraz = (z) => createImageBitmap(new Blob([z.dane], { type: 'image/jpeg' }));

  // ---- Rysowanie: linie mają białą obwódkę, żeby było je widać na każdym tle
  function linie(g, p, widok, s) {
    const L = (a, b, kol, przer) => { for (const [c, gr] of [['#fff', 7], [kol, 3.5]]) { g.strokeStyle = c; g.lineWidth = gr * s; g.setLineDash(przer ? [14 * s, 9 * s] : []); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } g.setLineDash([]); };
    if (widok === 'bok') { L([p.bark[0], p.top[1] - 20 * s], [p.bark[0], p.dol[1]], '#1A61C7', true); L(p.kark, p.ucho, '#A3245F'); L([p.ucho[0], p.ucho[1]], [p.bark[0], p.ucho[1]], '#1A61C7'); return; }
    L([p.b1[0] - 30 * s, p.b1[1]], [p.b2[0] + 30 * s, p.b1[1]], '#1A61C7', true); L(p.b1, p.b2, '#A3245F'); L(p.k1, p.k2, '#A3245F');
  }
  // Zdjęcie z punktami; lupa pokazuje miejsce pod palcem w przeciwnym górnym rogu
  function rysujPunkty(c, img, z, akt, lupa) {
    const g = c.getContext('2d'), s = Math.max(z.w / W, z.h / H); g.drawImage(img, 0, 0, z.w, z.h); linie(g, z.pts, z.widok, s);
    PKT[z.widok].forEach(([k], i) => { const [x, y] = z.pts[k], a = i === akt; g.beginPath(); g.arc(x, y, (a ? 17 : 10) * s, 0, 7); g.fillStyle = a ? '#F2B632' : '#fff'; g.fill(); g.lineWidth = 4 * s; g.strokeStyle = '#1C2621'; g.stroke(); if (a) { g.beginPath(); g.arc(x, y, 3 * s, 0, 7); g.fillStyle = '#1C2621'; g.fill(); } });
    if (!lupa) return;
    const [x, y] = z.pts[PKT[z.widok][akt][0]], R = Math.min(130 * s, z.w * 0.2), lx = x > z.w / 2 ? R + 16 * s : z.w - R - 16 * s, ly = R + 16 * s, kr = 26 * s;
    g.save(); g.beginPath(); g.arc(lx, ly, R, 0, 7); g.clip(); g.fillStyle = '#ccc'; g.fillRect(lx - R, ly - R, 2 * R, 2 * R); g.drawImage(img, x - R / 3, y - R / 3, 2 * R / 3, 2 * R / 3, lx - R, ly - R, 2 * R, 2 * R); g.restore();
    g.strokeStyle = '#1C2621'; g.lineWidth = 5 * s; g.beginPath(); g.arc(lx, ly, R, 0, 7); g.stroke();
    g.lineWidth = 3 * s; g.strokeStyle = '#A3245F'; g.beginPath(); g.moveTo(lx - kr, ly); g.lineTo(lx + kr, ly); g.moveTo(lx, ly - kr); g.lineTo(lx, ly + kr); g.stroke();
  }
  // Porównanie: czubek głowy i podłoga każdego zdjęcia na tych samych wysokościach (pole 360 x 620)
  function rysujObok(c, img, z) {
    const g = c.getContext('2d'), p = z.pts, k = 530 / Math.max(1, p.dol[1] - p.top[1]), o = z.widok === 'bok' ? p.bark[0] : (p.b1[0] + p.b2[0]) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#D9DDD3'; g.fillRect(0, 0, 360, 620); g.setTransform(k, 0, 0, k, 180 - o * k, 50 - p.top[1] * k); g.drawImage(img, 0, 0, z.w, z.h); linie(g, p, z.widok, 0.8 / k);
  }

  // ---- Baza zdjęć: jeden wpis {id, widok, d, w, h, pts, dane}, dane to ArrayBuffer z JPEG
  const tx = (tryb, fn) => new Promise((res, rej) => {
    const o = indexedDB.open('miara-zdjecia', 1); o.onupgradeneeded = () => o.result.createObjectStore('z', { keyPath: 'id' }); o.onerror = () => rej(o.error);
    o.onsuccess = () => { const db = o.result; try { const t = db.transaction('z', tryb), r = fn(t.objectStore('z')); t.oncomplete = () => { db.close(); res(r && r.result); }; t.onabort = t.onerror = () => { db.close(); rej(t.error || (r && r.error)); }; } catch (e) { db.close(); rej(e); } };
  });
  const baza = {
    dodaj: (z) => tx('readwrite', (s) => { s.put(z); }),
    lista: (widok) => tx('readonly', (s) => s.getAll()).then((L) => L.filter((z) => !widok || z.widok === widok).sort((a, b) => (a.d + a.id < b.d + b.id ? -1 : 1))),
    usun: (id) => tx('readwrite', (s) => { s.delete(id); }),
    wyczysc: () => tx('readwrite', (s) => { s.clear(); }),
  };

  // ---- Kopia w pliku: zdjęcia jako tekst base64. Przy wczytaniu wpis z błędem jest pomijany
  const doB64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const zB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer;
  const doKopii = () => baza.lista().then((L) => L.map((z) => ({ ...z, dane: doB64(z.dane) })));
  const dobry = (z) => !!z && typeof z === 'object' && typeof z.id === 'string' && /^[\w-]{1,40}$/.test(z.id) && Object.hasOwn(PKT, z.widok) && /^\d{4}-\d\d-\d\d$/.test(z.d) && [z.w, z.h].every((v) => Number.isInteger(v) && v > 0 && v <= MAX)
    && !!z.pts && PKT[z.widok].every(([k]) => Array.isArray(z.pts[k]) && z.pts[k].length === 2 && z.pts[k].every(Number.isFinite)) && typeof z.dane === 'string' && z.dane.startsWith('/9j/') && z.dane.length < 4e6;
  // Rozmiar z nagłówka JPEG, bez otwierania obrazu: plik z zawyżonym rozmiarem mógłby zająć całą pamięć telefonu
  function rozmiar(buf) {
    const u = new Uint8Array(buf);
    for (let i = 2; i + 9 < u.length && u[i] === 0xff;) {
      const m = u[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [u[i + 7] * 256 + u[i + 8], u[i + 5] * 256 + u[i + 6]];
      i += 2 + u[i + 2] * 256 + u[i + 3];
    }
    return [0, 0];
  }
  // Wynik: n zdjęć z kopii, które są teraz w telefonie, i dodane (identyfikatory nowych). Zdjęcie już zapisane zostaje bez zmian
  async function zKopii(L) {
    const jest = new Set((await baza.lista().catch(() => [])).map((z) => z.id)), dodane = []; let n = 0;
    for (const z of Array.isArray(L) ? L.slice(0, 300) : []) {
      if (!dobry(z)) continue;
      if (jest.has(z.id)) { n++; continue; }
      try {
        const w = { id: z.id, widok: z.widok, d: z.d, w: z.w, h: z.h, pts: Object.fromEntries(PKT[z.widok].map(([k]) => [k, z.pts[k]])), dane: zB64(z.dane) }, [sz, wy] = rozmiar(w.dane);
        if (sz !== w.w || wy !== w.h) continue;
        (await obraz(w)).close(); await baza.dodaj(w); jest.add(w.id); dodane.push(w.id); n++;
      } catch (_) { /* uszkodzony obraz albo brak miejsca: pozostałe zdjęcia wczytują się dalej */ }
    }
    return { n, dodane };
  }
  return { PKT, JAK, KON, miary, zdanie, jed, start, wczytaj, obraz, rysujPunkty, rysujObok, baza, doKopii, zKopii };
})();
