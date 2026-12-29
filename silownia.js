// Siłownia z progresją (22.12.2026): plan sesji, kolejność serii, podpowiedź ciężaru i naprawa zapisanych danych.
// Od 24.12.2026 lista ćwiczeń przychodzi z planu tygodnia (partie.js), a sesje mają litery A-D.
// Czyste funkcje bez DOM; widok i zapis są w app.js. Reguły aplikacji na podstawie ACSM 2009 (zakres 8-12, wzrost 2-10%),
// Iversen 2021 i Zhang 2025 (krótka sesja, superserie par przeciwnych mięśni), Singer 2024 (przerwa 90 s).
(function () {
  // eq: m maszyna, c wyciąg, d jedna hantla, d2 dwie hantle; legs: ćwiczenie na nogi (hamulec kolana)
  const EX = {
    legpress: { n: 'Wyciskanie nogami na maszynie', eq: 'm', legs: true },
    goblet: { n: 'Przysiad z hantlą przy klatce', eq: 'd', legs: true },
    dbbench: { n: 'Wyciskanie hantli na ławce', eq: 'd2', legs: false },
    dbrow: { n: 'Wiosłowanie hantlem', eq: 'd', legs: false },
    dbohp: { n: 'Wyciskanie hantli nad głowę', eq: 'd2', legs: false },
    lat: { n: 'Ściąganie drążka wyciągu', eq: 'c', legs: false },
    rdl: { n: 'Martwy ciąg rumuński z hantlami', eq: 'd2', legs: true },
    hipthrust: { n: 'Unoszenie bioder z oparciem na ławce', eq: 'm', legs: true },
    cablerow: { n: 'Wiosłowanie siedząc na wyciągu', eq: 'c', legs: false },
    curl: { n: 'Uginanie ramion z hantlami', eq: 'd2', legs: false },
    pushdown: { n: 'Prostowanie ramion na wyciągu', eq: 'c', legs: false },
    calf: { n: 'Wspięcia na palce na maszynie, stojąc', eq: 'm', legs: true },
    fly: { n: 'Rozpiętki na maszynie', eq: 'm', legs: false },
    legcurl: { n: 'Uginanie nóg siedząc na maszynie', eq: 'm', legs: true },
    abd: { n: 'Odwodzenie nóg na maszynie', eq: 'm', legs: true },
    latraise: { n: 'Unoszenie hantli bokiem', eq: 'd2', legs: false },
    ohext: { n: 'Prostowanie ramion nad głową na wyciągu', eq: 'c', legs: false },
  };
  // Przeszkody z planem „jeśli, to”: n nazwa, j początek zdania, o dwie odpowiedzi, k numer odpowiedzi, która oznacza krótszą sesję
  const PRZ = {
    zmecz: { n: 'Zmęczenie', j: 'Jeśli znów będę mieć mało sił', o: ['zrobię krótszą sesję', 'odpocznę i wrócę następnego dnia'], k: 0 },
    czas: { n: 'Brak czasu', j: 'Jeśli znów zabraknie czasu', o: ['zrobię po jednej serii każdego ćwiczenia', 'przełożę sesję na następny dzień'], k: 0 },
    stres: { n: 'Stres', j: 'Jeśli dzień znów będzie napięty', o: ['przejdę się 10 minut i wtedy zdecyduję', 'zrobię tylko pierwsze ćwiczenie'] },
    chec: { n: 'Brak chęci', j: 'Jeśli znów nie będzie mi się chciało', o: ['zrobię pierwsze ćwiczenie i wtedy zdecyduję', 'umówię się z kimś na trening'] },
  };
  const REPS = [8, 12], REST = 90, KEEP = 12, MINS = [30, 45, 60], LIT = ['A', 'B', 'C', 'D'], PARTIE = ['barki', 'klatka', 'plecy', 'ramiona', 'posladki', 'uda', 'lydki'];
  // Dawne sesje z superseriami: tylko do dokończenia sesji rozpoczętej przed planem tygodnia
  const BLK = {
    A: [['legpress'], ['dbbench', 'dbrow'], ['rdl', 'lat'], ['curl', 'pushdown']],
    B: [['goblet'], ['dbohp', 'lat'], ['hipthrust', 'cablerow'], ['calf']],
  };
  const SETS = { redukcja: 3, masa: 3, utrzymanie: 2 };
  const step = (id) => (EX[id] && (EX[id].eq === 'd' || EX[id].eq === 'd2') ? 1 : 2.5);
  const r1 = (x) => Math.round(x * 10) / 10;

  // Sesja: blocks to ćwiczenia w kolejności (dawne sesje mają też pary), sets to liczba serii każdego ćwiczenia
  const plan = (L, ses, min) => ({ ses, min, sets: Object.fromEntries(L.map((x) => [x.id, x.s])), blocks: L.map((x) => [x.id]) });
  function stary(ses, min, mode, n) {
    const s = BLK[ses] ? ses : 'A', m = MINS.includes(min) ? min : 45, blocks = BLK[s].slice(0, MINS.indexOf(m) + 2).map((b) => b.slice());
    return { ses: s, min: m, sets: Object.fromEntries(blocks.flat().map((id) => [id, n || SETS[mode] || 3])), blocks };
  }
  // Pojedyncze: seria, przerwa. Para: runda po rundzie (A1, A2, przerwa)
  function order(p) {
    const out = [];
    p.blocks.forEach((b, blk) => { for (let set = 1; set <= p.sets[b[0]]; set++) b.forEach((ex, j) => out.push({ ex, set, blk, rest: j === b.length - 1 })); });
    return out;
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
  const okSet = (x) => Array.isArray(x) && typeof x[0] === 'number' && x[0] >= 0 && x[0] <= 500 && Number.isInteger(x[1]) && x[1] >= 0 && x[1] <= 100;
  const okDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const sets = (L) => (Array.isArray(L) ? L.filter(okSet).map((x) => [r1(x[0]), x[1]]) : []);
  // Naprawa przy wczytaniu i imporcie kopii: wartości domyślne, zakresy, znane ćwiczenia, historia do 12 wpisów.
  // prio: partie wybrane przez osobę, null = propozycja Miary; run.L: lista ćwiczeń i serii tej sesji, null = dawna sesja A lub B
  function fix(g) {
    const o = g && typeof g === 'object' ? g : {}, log = {};
    Object.keys(o.log && typeof o.log === 'object' ? o.log : {}).forEach((id) => {
      if (!EX[id] || !Array.isArray(o.log[id])) return;
      const L = o.log[id].filter((e) => e && okDay(e.d)).map((e) => ({ d: e.d, s: sets(e.s) })).filter((e) => e.s.length).slice(-KEEP);
      if (L.length) log[id] = L;
    });
    let run = null;
    const r = o.run;
    const L = r && Array.isArray(r.L) ? r.L.filter((x, i, a) => Array.isArray(x) && Object.hasOwn(EX, x[0]) && a.findIndex((y) => y && y[0] === x[0]) === i).slice(0, 7).map((x) => [x[0], x[1] === 1 || x[1] === 2 ? x[1] : 3]) : [];
    if (r && typeof r === 'object' && okDay(r.d) && (L.length ? LIT.includes(r.ses) : Object.hasOwn(BLK, r.ses))) {
      const s = {};
      Object.keys(r.s && typeof r.s === 'object' ? r.s : {}).forEach((id) => { if (EX[id]) { const L = sets(r.s[id]); if (L.length) s[id] = L; } });
      run = { d: r.d, ses: r.ses, min: MINS.includes(r.min) ? r.min : 45, L: L.length ? L : null, sets: r.sets === 2 || r.sets === 3 ? r.sets : null, t0: typeof r.t0 === 'number' ? r.t0 : 0, i: Number.isInteger(r.i) && r.i >= 0 ? r.i : 0, s };
    }
    // plany: odpowiedź „jeśli, to” dla przeszkody (numer z PRZ); nic więcej o przeszkodach nie jest zapisywane
    const plany = Object.fromEntries(Object.keys(PRZ).filter((k) => o.plany && Object.hasOwn(o.plany, k) && (o.plany[k] === 0 || o.plany[k] === 1)).map((k) => [k, o.plany[k]]));
    const dni = [2, 3, 4].includes(o.dni) ? o.dni : 3, prio = Array.isArray(o.prio) ? [...new Set(o.prio)].filter((p) => PARTIE.includes(p)).slice(0, 2) : null;
    return { min: MINS.includes(o.min) ? o.min : 45, dni, prio, next: LIT.indexOf(o.next) < dni && LIT.includes(o.next) ? o.next : 'A', log, run, seen: o.seen === true, plany };
  }
  // Zakończenie sesji: serie do historii z datą sesji; przy co najmniej jednej serii następna litera tygodnia, po ostatniej znów A
  function commit(g) {
    const r = g.run;
    g.run = null;
    if (!r) return 0;
    let n = 0;
    Object.keys(r.s || {}).forEach((id) => {
      const s = r.s[id];
      if (!s || !s.length) return;
      n += s.length;
      g.log[id] = (g.log[id] || []).concat([{ d: r.d, s: s.map((x) => x.slice()) }]).slice(-KEEP);
    });
    if (n) g.next = LIT[(LIT.indexOf(r.ses) + 1) % (g.dni || 3)];
    return n;
  }
  // Dni od ostatniej sesji w historii, null bez historii. Od WROC dni Miara wita po przerwie (reguła Miary)
  const WROC = 10;
  function przerwa(log, dzis) {
    const d = Object.values(log || {}).flat().map((e) => e.d).sort().pop();
    return d ? Math.round((Date.parse(dzis) - Date.parse(d)) / 864e5) : null;
  }
  globalThis.GYM = { PRZ, WROC, przerwa, EX, REPS, REST, MINS, LIT, step, plan, stary, order, suggest, fix, commit };
})();
