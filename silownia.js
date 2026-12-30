// Siłownia z progresją (22.12.2026): plan sesji, kolejność serii, podpowiedź ciężaru i naprawa zapisanych danych.
// Od 24.12.2026 lista ćwiczeń przychodzi z planu tygodnia (partie.js), a sesje mają litery A-D.
// Czyste funkcje bez DOM; widok i zapis są w app.js. Reguły aplikacji na podstawie ACSM 2009 (zakres 8-12, wzrost 2-10%),
// Iversen 2021 (krótka sesja) i Singer 2024 (przerwa 90 s).
(function () {
  // eq: m maszyna, c wyciąg, d jedna hantla, d2 dwie hantle, b masa ciała; legs: ćwiczenie na nogi (hamulec kolana)
  // nog: można liczyć każdą nogę osobno, jed: zawsze osobno; mc: ciężar to kilogramy dodane do masy ciała; b: staw albo część ciała,
  // przy której bólu Miara nie dokłada ciężaru (reguła Miary); in: druga nazwa
  const EX = {
    legpress: { n: 'Wyciskanie nogami na maszynie', eq: 'm', legs: true, b: 'kolano', nog: 1 },
    goblet: { n: 'Przysiad z hantlą przy klatce', eq: 'd', legs: true, b: 'kolano' },
    dbbench: { n: 'Wyciskanie hantli na ławce', eq: 'd2', legs: false, b: 'bark' },
    dbrow: { n: 'Wiosłowanie hantlem', eq: 'd', legs: false, b: 'plecy' },
    dbohp: { n: 'Wyciskanie hantli nad głowę', eq: 'd2', legs: false, b: 'bark' },
    lat: { n: 'Ściąganie drążka wyciągu', eq: 'c', legs: false },
    rdl: { n: 'Martwy ciąg rumuński z hantlami', eq: 'd2', legs: true, b: 'plecy' },
    hipthrust: { n: 'Unoszenie bioder z oparciem na ławce', eq: 'm', legs: true },
    cablerow: { n: 'Wiosłowanie siedząc na wyciągu', eq: 'c', legs: false, b: 'plecy' },
    curl: { n: 'Uginanie ramion z hantlami', eq: 'd2', legs: false },
    pushdown: { n: 'Prostowanie ramion na wyciągu', eq: 'c', legs: false },
    calf: { n: 'Wspięcia na palce na maszynie, stojąc', eq: 'm', legs: true, nog: 1 },
    fly: { n: 'Rozpiętki na maszynie', eq: 'm', legs: false, b: 'bark' },
    legcurl: { n: 'Uginanie nóg siedząc na maszynie', eq: 'm', legs: true, b: 'kolano', nog: 1 },
    abd: { n: 'Odwodzenie nóg na maszynie', eq: 'm', legs: true },
    latraise: { n: 'Unoszenie hantli bokiem', eq: 'd2', legs: false, b: 'bark' },
    ohext: { n: 'Prostowanie ramion nad głową na wyciągu', eq: 'c', legs: false, b: 'bark' },
    legext: { n: 'Prostowanie nóg siedząc na maszynie', eq: 'm', legs: true, b: 'kolano', nog: 1 },
    bulgar: { n: 'Przysiad bułgarski', eq: 'd2', legs: true, b: 'kolano', nog: 1, jed: 1 },
    dip: { n: 'Dipy na poręczach', eq: 'b', legs: false, b: 'bark', mc: 1 },
    podciag: { n: 'Podciąganie', eq: 'b', legs: false, b: 'bark', mc: 1 },
    allah: { n: 'Brzuszki z linką', in: 'allahy', eq: 'c', legs: false, b: 'plecy' },
  };
  // Przeszkody z planem „jeśli, to”: n nazwa, j początek zdania, o dwie odpowiedzi, k numer odpowiedzi, która oznacza krótszą sesję
  const PRZ = {
    zmecz: { n: 'Zmęczenie', j: 'Jeśli znów będę mieć mało sił', o: ['zrobię krótszą sesję', 'odpocznę i wrócę następnego dnia'], k: 0 },
    czas: { n: 'Brak czasu', j: 'Jeśli znów zabraknie czasu', o: ['zrobię po jednej serii każdego ćwiczenia', 'przełożę sesję na następny dzień'], k: 0 },
    stres: { n: 'Stres', j: 'Jeśli dzień znów będzie napięty', o: ['przejdę się 10 minut i wtedy zdecyduję', 'zrobię tylko pierwsze ćwiczenie'] },
    chec: { n: 'Brak chęci', j: 'Jeśli znów nie będzie mi się chciało', o: ['zrobię pierwsze ćwiczenie i wtedy zdecyduję', 'umówię się z kimś na trening'] },
  };
  const REPS = [8, 12], REST = 90, KEEP = 12, MINS = [30, 45, 60], LIT = ['A', 'B', 'C', 'D'], PARTIE = ['barki', 'klatka', 'plecy', 'ramiona', 'posladki', 'uda', 'lydki'];
  // Sesje sprzed planu tygodnia: tylko do dokończenia sesji zapisanej bez listy ćwiczeń
  const DAWNA = {
    A: ['legpress', 'dbbench', 'dbrow', 'rdl', 'lat', 'curl', 'pushdown'],
    B: ['goblet', 'dbohp', 'lat', 'hipthrust', 'cablerow', 'calf'],
  };
  const step = (id) => (EX[id] && (EX[id].eq === 'd' || EX[id].eq === 'd2') ? 1 : 2.5);
  const r1 = (x) => Math.round(x * 10) / 10, znane = (id) => typeof id === 'string' && Object.hasOwn(EX, id);

  // Klucz serii: ćwiczenie albo ćwiczenie i noga (0 lewa, 1 prawa), np. „legpress:l”
  const klucz = (id, k) => (k == null ? id : `${id}:${'lp'[k]}`), klId = (x) => {
    const m = /^([a-z]+\d?)(:[lp])?$/.exec(x);
    return m && znane(m[1]) && (!m[2] || EX[m[1]].nog) ? m[1] : '';
  };
  // Siła szacowana z serii (kg na jedno powtórzenie): ciężar razy 1 + powtórzenia / 30; zapas to powtórzenia, które jeszcze zostały
  const moc = (w, r, zapas) => w * (1 + (r + (zapas || 0)) / 30);
  // Najlepsza seria ostatniej sesji; dod: masa ciała w ćwiczeniach, w których też jest dźwigana. 0 = brak historii
  const sila = (hist, dod) => ((hist || []).at(-1) ? Math.max(...hist.at(-1).s.map((x) => moc(x[0] + (dod || 0), x[1], x[2]))) : 0);
  // Obciążenie 0-1 do koloru mięśni: 40% własnej siły to najjaśniejszy, 95% najmocniejszy; bez historii środek (reguła Miary)
  const poziom = (w, s) => (s > 0 ? Math.max(0.06, Math.min(1, (w / s - 0.4) / 0.55)) : 0.5);
  // Siła lewej i prawej nogi; z trwającej sesji, a przed pierwszą serią z ostatniej. sl: słabsza, pr: ile % mocniejszej
  function nogi(log, r, id) {
    const [a, b] = [0, 1].map((k) => { const x = klucz(id, k), S = r && ((r.s || {})[x] || []).filter(Boolean); return S && S.length ? sila([{ s: S }]) : sila(log[x]); });
    if (!a || !b) return null;
    const pr = Math.round(Math.min(a, b) / Math.max(a, b) * 100);
    return { a, b, sl: a <= b ? 0 : 1, pr, rowne: pr >= 95 };
  }

  // Podwójna progresja: górna granica we wszystkich seriach (co najmniej tyle, ile w planie) → +krok, inaczej ten sam ciężar
  // i celuj o 1 powtórzenie więcej w każdej serii. hold (hamulec kolana) zatrzymuje wzrost.
  // Krótsza sesja (jedna seria) nie podnosi ciężaru, a przy tym samym ciężarze cel bierzemy z pełnej sesji przed nią (reguła Miary).
  function suggest(hist, sets, hold, id) {
    const H = Array.isArray(hist) ? hist : [], top = (e) => Math.max(...e.s.map((x) => x[0])), n = sets || 3, jedna = (e) => !!(e && e.s && e.s.length === 1);
    let last = H.length ? H[H.length - 1] : null;
    const prev = H[H.length - 2];
    if (jedna(last) && prev && prev.s && prev.s.length > 1 && top(prev) === top(last)) last = prev;
    if (!last || !last.s || !last.s.length) return { w: null, up: false, hold: false, aim: Array(n).fill(REPS[0]) };
    const w = top(last), full = last.s.length >= Math.max(n, 2) && last.s.every((x) => x[1] >= REPS[1]);
    if (full && !hold) return { w: r1(w + step(id)), up: true, hold: false, aim: Array(n).fill(REPS[0]) };
    return { w, up: false, hold: !!(full && hold), aim: Array.from({ length: n }, (_, i) => (last.s[i] ? Math.min(REPS[1], last.s[i][1] + 1) : REPS[0])) };
  }
  // Cel jednej nogi: słabsza dokłada jak zwykle, mocniejsza czeka na swoim ciężarze, aż nogi się zrównają (reguła Miary)
  function cel(log, id, n, k, hold) {
    const g = suggest(log[klucz(id, k)], n, hold, id), q = k == null ? null : nogi(log, null, id);
    if (!q || q.rowne || k === q.sl || g.w == null) return g;
    const S = log[klucz(id, k)].at(-1).s;
    return { w: Math.max(...S.map((x) => x[0])), up: false, hold: false, czeka: true, aim: Array.from({ length: n }, (_, i) => Math.min(REPS[1], (S[i] || S.at(-1))[1])) };
  }
  // Ćwiczenia na dziś: [długość planu, ile z niego]; około 7,5 minuty na ćwiczenie i 7 minut rozgrzewki (reguła Miary)
  const naCzas = (min) => { const m = min >= 53 ? 60 : min >= 38 ? 45 : 30; return [m, Math.max(1, Math.min({ 30: 3, 45: 5, 60: 7 }[m], Math.round((min - 7) / 7.5)))]; };
  const okSet = (x) => Array.isArray(x) && typeof x[0] === 'number' && x[0] >= 0 && x[0] <= 500 && Number.isInteger(x[1]) && x[1] >= 0 && x[1] <= 100;
  const okDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const seria1 = (x) => (Number.isInteger(x[2]) && x[2] >= 0 && x[2] <= 3 ? [r1(x[0]), x[1], x[2]] : [r1(x[0]), x[1]]);
  const sets = (L) => (Array.isArray(L) ? L.filter(okSet).map(seria1) : []);
  // Naprawa przy wczytaniu i imporcie kopii: wartości domyślne, zakresy, znane ćwiczenia, historia do 12 wpisów.
  // prio: partie wybrane przez osobę, null = propozycja Miary; run.L: lista ćwiczeń i serii tej sesji (dawnej sesji bez listy dopisuje ją fix)
  // zam: { z planu: [na co, dzień, stała] }; dzień '' = na stałe, inaczej tylko tego dnia (stała: zamiana, która wraca później)
  // run: z { teraz: z planu } zamienione ćwiczenia sesji, p koniec przerwy (ms, 0 = brak), pd długość przerwy w sekundach
  function fix(g) {
    const o = g && typeof g === 'object' ? g : {}, log = {};
    Object.keys(o.log && typeof o.log === 'object' ? o.log : {}).forEach((id) => {
      if (!klId(id) || !Array.isArray(o.log[id])) return;
      const L = o.log[id].filter((e) => e && okDay(e.d)).map((e) => ({ d: e.d, s: sets(e.s) })).filter((e) => e.s.length).slice(-KEEP);
      if (L.length) log[id] = L;
    });
    let run = null;
    const r = o.run;
    let L = r && Array.isArray(r.L) ? r.L.filter((x, i, a) => Array.isArray(x) && Object.hasOwn(EX, x[0]) && a.findIndex((y) => y && y[0] === x[0]) === i).slice(0, 10).map((x) => [x[0], x[1] === 1 || x[1] === 2 ? x[1] : 3].concat(EX[x[0]].jed || (EX[x[0]].nog && x[2] === 1) ? [1] : [])) : [];
    if (r && typeof r === 'object' && okDay(r.d) && (L.length ? LIT.includes(r.ses) : Object.hasOwn(DAWNA, r.ses))) {
      const s = {}, z = {}, min = Number.isInteger(r.min) && r.min >= 10 && r.min <= 90 ? r.min : 45;
      if (!L.length) L = DAWNA[r.ses].slice(0, { 30: 3, 45: 5, 60: 7 }[MINS.includes(min) ? min : 45]).map((id) => [id, r.sets === 2 ? 2 : 3]);
      for (const [id, , j] of L) {
        for (const x of j ? [klucz(id, 0), klucz(id, 1)] : [id]) {
          const S = r.s && Array.isArray(r.s[x]) && Object.hasOwn(r.s, x) ? r.s[x].map((q) => (okSet(q) ? seria1(q) : null)) : []; // null: seria pominięta w kolejności
          while (S.length && !S.at(-1)) S.pop();
          if (S.length) s[x] = S;
        }
        const od = r.z && Object.hasOwn(r.z, id) ? r.z[id] : '';
        if (od !== id && znane(od)) z[id] = od;
      }
      run = { d: r.d, ses: r.ses, min, L, z, p: r.p > 0 && Number.isFinite(r.p) ? r.p : 0, pd: Number.isInteger(r.pd) && r.pd > 0 && r.pd <= 900 ? r.pd : REST, t0: typeof r.t0 === 'number' ? r.t0 : 0, s };
      const h = Array.isArray(r.h) ? r.h.filter((id) => L.some((x) => x[0] === id)) : []; // ćwiczenia bez dokładania w tej sesji
      if (h.length) run.h = h;
    }
    // plany: odpowiedź „jeśli, to” dla przeszkody (numer z PRZ); nic więcej o przeszkodach nie jest zapisywane
    const plany = Object.fromEntries(Object.keys(PRZ).filter((k) => o.plany && Object.hasOwn(o.plany, k) && (o.plany[k] === 0 || o.plany[k] === 1)).map((k) => [k, o.plany[k]]));
    const zam = {};
    Object.keys(o.zam && typeof o.zam === 'object' ? o.zam : {}).forEach((id) => {
      const x = o.zam[id];
      if (!znane(id) || !Array.isArray(x) || !znane(x[0]) || !(x[1] === '' || okDay(x[1]))) return;
      const st = x[1] && znane(x[2]) && x[2] !== id && x[2] !== x[0] ? x[2] : '';
      if (x[0] !== id || st) zam[id] = st ? [x[0], x[1], st] : [x[0], x[1]];
    });
    // nog: ćwiczenia liczone na każdą nogę osobno; umie: ile razy osoba zrobi ćwiczenie z masą ciała
    const wyb = (x, ok) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([id, v]) => znane(id) && ok(id, v)));
    const nog = wyb(o.nog, (id, v) => v === 1 && EX[id].nog), umie = wyb(o.umie, (id, v) => EX[id].mc && Number.isInteger(v) && v >= 0 && v <= 50);
    const dni = [2, 3, 4].includes(o.dni) ? o.dni : 3, prio = Array.isArray(o.prio) ? [...new Set(o.prio)].filter((p) => PARTIE.includes(p)).slice(0, 2) : null;
    return { min: MINS.includes(o.min) ? o.min : 45, dni, prio, next: LIT.indexOf(o.next) < dni && LIT.includes(o.next) ? o.next : 'A', log, run, seen: o.seen === true, plany, zam, nog, umie };
  }
  // Zamiana tylko na dziś znika, a stała (gdy była) wraca
  function bezDnia(g, id) {
    const st = g.zam[id][2];
    if (st) g.zam[id] = [st, '']; else delete g.zam[id];
  }
  // Zamiany, które dziś działają: st na stałe, dz tylko dziś. kolano: po bólu kolana bez prostowania nóg na maszynie (reguła Miary)
  function zamiany(zam, dzis, kolano) {
    const w = { st: {}, dz: {} }, ok = (t) => t && !(kolano && t === 'legext');
    for (const [id, [na, d, st]] of Object.entries(zam || {})) {
      if (d === dzis && ok(na)) w.dz[id] = na;
      const s = d ? st : na;
      if (ok(s)) w.st[id] = s;
    }
    return w;
  }
  // Liczba zrobionych i wszystkich serii sesji
  const jed = (r, id) => !!(r.L.find((x) => x[0] === id) || [])[2], klucze = (r, id) => (jed(r, id) ? [klucz(id, 0), klucz(id, 1)] : [id]);
  const ma = (r, x, i) => !!((r.s || {})[x] || [])[i];
  // Zrobione serie ćwiczenia: przy osobnych nogach seria liczy się po obu
  function zrob(r, id) {
    const K = klucze(r, id), n = Math.max(0, ...K.map((x) => ((r.s || {})[x] || []).length));
    let c = 0;
    for (let i = 0; i < n; i++) if (K.every((x) => ma(r, x, i))) c++;
    return c;
  }
  // Pierwsza niezrobiona seria ćwiczenia: [numer, noga albo null]; słabsza noga zaczyna. null = komplet
  function seria(r, id, sl) {
    const n = (r.L.find((x) => x[0] === id) || [])[1] || 0, K = jed(r, id) ? (sl === 1 ? [1, 0] : [0, 1]) : [null];
    for (let i = 0; i < n; i++) for (const k of K) if (!ma(r, klucz(id, k), i)) return [i, k];
    return null;
  }
  const ile = (r) => [r.L.reduce((a, [id]) => a + zrob(r, id), 0), r.L.reduce((a, x) => a + x[1], 0)];
  // Co dalej: bieżące ćwiczenie do kompletu serii, potem zaczęte, potem pierwsze bez kompletu; '' = wszystko zrobione
  function nast(r, id) {
    const B = r.L.filter((x) => zrob(r, x[0]) < x[1]).map((x) => x[0]);
    return B.includes(id) ? id : B.find((x) => klucze(r, x).some((k) => ((r.s || {})[k] || []).length)) || B[0] || '';
  }
  // Seria na tle tej samej serii poprzednio: większy ciężar (kg) albo więcej powtórzeń (p); w innym razie nic
  function roznica(hist, i, x) {
    const last = (hist || []).at(-1), o = last && last.s[i];
    if (!o) return null;
    return x[0] > o[0] ? { kg: r1(x[0] - o[0]) } : x[0] === o[0] && x[1] > o[1] ? { p: x[1] - o[1] } : null;
  }
  // Serie do zapisu: lewa i prawa noga to jedna seria, także zaczęta
  function serii(r) {
    const M = {};
    for (const [x, S] of Object.entries(r.s || {})) { const id = klId(x), n = (S || []).filter(Boolean).length; M[id] = Math.max(M[id] || 0, n); }
    return Object.values(M).reduce((a, n) => a + n, 0);
  }
  // Zakończenie sesji: serie do historii z datą sesji; przy co najmniej jednej serii następna litera tygodnia, po ostatniej znów A
  function commit(g) {
    const r = g.run;
    g.run = null;
    if (!r) return 0;
    const n = serii(r);
    Object.keys(r.s || {}).forEach((id) => {
      const s = (r.s[id] || []).filter(Boolean);
      if (!s.length) return;
      g.log[id] = (g.log[id] || []).concat([{ d: r.d, s: s.map((x) => x.slice()) }]).slice(-KEEP);
    });
    if (n) {
      g.next = LIT[(LIT.indexOf(r.ses) + 1) % (g.dni || 3)];
      Object.keys(g.zam || {}).forEach((id) => { if (g.zam[id][1]) bezDnia(g, id); });
    }
    return n;
  }
  // Dni od ostatniej sesji w historii, null bez historii. Od WROC dni Miara wita po przerwie (reguła Miary)
  const WROC = 10;
  function przerwa(log, dzis) {
    const d = Object.values(log || {}).flat().map((e) => e.d).sort().pop();
    return d ? Math.round((Date.parse(dzis) - Date.parse(d)) / 864e5) : null;
  }
  globalThis.GYM = { PRZ, WROC, przerwa, EX, REPS, REST, MINS, LIT, step, suggest, fix, commit, bezDnia, zamiany, ile, nast, roznica, klucz, moc, sila, poziom, nogi, cel, naCzas, jed, klucze, zrob, seria, serii };
})();
