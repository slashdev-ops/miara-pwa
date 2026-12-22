// Siłownia z progresją (22.12.2026): plan sesji, kolejność serii, podpowiedź ciężaru i naprawa zapisanych danych.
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
    calf: { n: 'Wspięcia na palce na maszynie', eq: 'm', legs: true },
  };
  const REPS = [8, 12], REST = 90, KEEP = 12, MINS = [30, 45, 60];
  const BLK = {
    A: [['legpress'], ['dbbench', 'dbrow'], ['rdl', 'lat'], ['curl', 'pushdown']],
    B: [['goblet'], ['dbohp', 'lat'], ['hipthrust', 'cablerow'], ['calf']],
  };
  const SETS = { redukcja: 3, masa: 3, utrzymanie: 2 };
  const step = (id) => (EX[id] && (EX[id].eq === 'd' || EX[id].eq === 'd2') ? 1 : 2.5);
  const r1 = (x) => Math.round(x * 10) / 10;

  function plan(ses, min, mode) {
    const s = BLK[ses] ? ses : 'A', m = MINS.includes(min) ? min : 45;
    return { ses: s, min: m, sets: SETS[mode] || 3, blocks: BLK[s].slice(0, MINS.indexOf(m) + 2).map((b) => b.slice()) };
  }
  // Para: runda po rundzie (A1, A2, przerwa); pojedyncze: seria, przerwa
  function order(p) {
    const out = [];
    p.blocks.forEach((b, blk) => { for (let set = 1; set <= p.sets; set++) b.forEach((ex, j) => out.push({ ex, set, blk, rest: j === b.length - 1 })); });
    return out;
  }
  // Podwójna progresja: górna granica we wszystkich seriach (co najmniej tyle, ile w planie) → +krok, inaczej ten sam ciężar
  // i celuj o 1 powtórzenie więcej w każdej serii. hold (hamulec kolana) zatrzymuje wzrost.
  function suggest(hist, sets, hold, id) {
    const last = Array.isArray(hist) && hist.length ? hist[hist.length - 1] : null, n = sets || 3;
    if (!last || !last.s || !last.s.length) return { w: null, up: false, hold: false, aim: Array(n).fill(REPS[0]) };
    const w = Math.max(...last.s.map((x) => x[0])), full = last.s.length >= n && last.s.every((x) => x[1] >= REPS[1]);
    if (full && !hold) return { w: r1(w + step(id)), up: true, hold: false, aim: Array(n).fill(REPS[0]) };
    return { w, up: false, hold: !!(full && hold), aim: Array.from({ length: n }, (_, i) => (last.s[i] ? Math.min(REPS[1], last.s[i][1] + 1) : REPS[0])) };
  }
  const okSet = (x) => Array.isArray(x) && typeof x[0] === 'number' && x[0] >= 0 && x[0] <= 500 && Number.isInteger(x[1]) && x[1] >= 0 && x[1] <= 100;
  const okDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const sets = (L) => (Array.isArray(L) ? L.filter(okSet).map((x) => [r1(x[0]), x[1]]) : []);
  // Naprawa przy wczytaniu i imporcie kopii: wartości domyślne, zakresy, znane ćwiczenia, historia do 12 wpisów
  function fix(g) {
    const o = g && typeof g === 'object' ? g : {}, log = {};
    Object.keys(o.log && typeof o.log === 'object' ? o.log : {}).forEach((id) => {
      if (!EX[id] || !Array.isArray(o.log[id])) return;
      const L = o.log[id].filter((e) => e && okDay(e.d)).map((e) => ({ d: e.d, s: sets(e.s) })).filter((e) => e.s.length).slice(-KEEP);
      if (L.length) log[id] = L;
    });
    let run = null;
    const r = o.run;
    if (r && typeof r === 'object' && BLK[r.ses] && okDay(r.d)) {
      const s = {};
      Object.keys(r.s && typeof r.s === 'object' ? r.s : {}).forEach((id) => { if (EX[id]) { const L = sets(r.s[id]); if (L.length) s[id] = L; } });
      run = { d: r.d, ses: r.ses, min: MINS.includes(r.min) ? r.min : 45, sets: r.sets === 2 || r.sets === 3 ? r.sets : null, t0: typeof r.t0 === 'number' ? r.t0 : 0, i: Number.isInteger(r.i) && r.i >= 0 ? r.i : 0, s };
    }
    return { min: MINS.includes(o.min) ? o.min : 45, next: BLK[o.next] ? o.next : 'A', log, run, seen: o.seen === true };
  }
  // Zakończenie sesji: serie do historii z datą sesji; przy co najmniej jednej serii następna sesja to druga z pary A/B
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
    if (n) g.next = r.ses === 'A' ? 'B' : 'A';
    return n;
  }
  globalThis.GYM = { EX, REPS, REST, MINS, step, plan, order, suggest, fix, commit };
})();
