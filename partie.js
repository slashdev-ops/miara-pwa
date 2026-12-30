// Plan siłowy pod sylwetkę: porównanie obwodów i układanie tygodnia na siłowni. Czyste funkcje bez DOM, testowane w tests/smoke.js.
// Liczby serii (9 albo 12 dla wybranych partii, co najmniej 3 dla dużych) i próg propozycji to reguły Miary.
(function () {
  // Typowy obwód (cm) przy tym samym wzroście i talii: b0 + b1 * wzrost + b2 * talia; ostatnia liczba to rozrzut reszty.
  // Policzone z ANSUR II: 4082 mężczyzn i 1986 kobiet, 17-58 lat, personel wojskowy USA (https://www.openlab.psu.edu/datasets/ansur2/).
  const NORMA = {
    m: { barki: [41.851, 0.234, 0.372, 4.22], klatka: [26.856, 0.084, 0.683, 4.01], ramiona: [11.664, 0.027, 0.207, 2.54], posladki: [15.266, 0.184, 0.578, 3.49], uda: [9.684, 0.075, 0.422, 3.26], lydki: [12.737, 0.054, 0.181, 2.07] },
    k: { barki: [29.178, 0.284, 0.318, 3.46], ramiona: [4.849, 0.038, 0.228, 1.99], posladki: [13.13, 0.243, 0.574, 4.26], uda: [5.476, 0.131, 0.405, 3.54], lydki: [8.445, 0.1, 0.146, 2.27] },
  };
  const ZAKRES = { m: { cm: [160, 192], w: [72, 120] }, k: { cm: [148, 179], w: [66, 112] } }, WIEK = [18, 58], CWIARTKA = 0.674;
  const N = { barki: 'Barki', klatka: 'Klatka', plecy: 'Plecy', ramiona: 'Ramiona', posladki: 'Pośladki', uda: 'Uda', lydki: 'Łydki' };
  const M = { barki: ['barki'], klatka: ['klatka'], plecy: ['plecy'], ramiona: ['biceps', 'triceps'], posladki: ['posladki'], uda: ['czworo', 'tyl'], lydki: ['lydki'] };
  const MN = { klatka: 'Klatka', plecy: 'Plecy', barki: 'Barki', biceps: 'Biceps', triceps: 'Triceps', czworo: 'Przód uda', tyl: 'Tył uda', posladki: 'Pośladki', lydki: 'Łydki' };
  // Mięśnie w ćwiczeniu: 1 = seria bezpośrednia, 0,5 = pośrednia. Nazwy ćwiczeń są w silownia.js
  const EX = {
    legpress: { czworo: 1, posladki: 0.5 }, goblet: { czworo: 1, posladki: 0.5 }, rdl: { tyl: 1, posladki: 0.5 }, hipthrust: { posladki: 1, tyl: 0.5 },
    dbbench: { klatka: 1, triceps: 0.5 }, dbrow: { plecy: 1, biceps: 0.5 }, lat: { plecy: 1, biceps: 0.5 }, cablerow: { plecy: 1, biceps: 0.5 }, dbohp: { barki: 1, triceps: 0.5 },
    fly: { klatka: 1 }, legcurl: { tyl: 1 }, abd: { posladki: 1 }, latraise: { barki: 1 }, curl: { biceps: 1 }, ohext: { triceps: 1 }, calf: { lydki: 1 },
  };
  // Ćwiczenia tylko do wyboru przy zamianie: Miara sama nie układa z nich planu
  const OPCJE = { legext: { czworo: 1 }, pushdown: { triceps: 1 }, bulgar: { czworo: 1, posladki: 1 }, dip: { klatka: 1, triceps: 1, barki: 0.5 }, podciag: { plecy: 1, biceps: 0.5 }, allah: { brzuch: 1 } };
  // Kolejność w sesji: duże ćwiczenia wcześniej
  const KOL = { legpress: 1, goblet: 1, rdl: 2, hipthrust: 2, dbbench: 3, dbohp: 3, dbrow: 4, lat: 4, cablerow: 4, fly: 5, legcurl: 5, abd: 5, latraise: 6, curl: 6, ohext: 6, calf: 6 };
  const ILE = { 30: 3, 45: 5, 60: 7 }, DNI = [2, 3, 4], DUZE = ['klatka', 'plecy', 'czworo', 'tyl', 'posladki'], CEL = { redukcja: 9, masa: 12, utrzymanie: 9 };
  const glowne = (id) => Object.keys(EX[id]).filter((m) => EX[id][m] === 1);

  // Wagi mięśni w ćwiczeniach (najwyższa z podanych) oraz podział na główne (g) i pomocnicze (p)
  function wagi(ids) {
    const W = {};
    for (const id of ids) for (const [m, w] of Object.entries(EX[id] || OPCJE[id] || {})) W[m] = Math.max(W[m] || 0, w);
    return W;
  }
  function miesnie(...ids) {
    const W = wagi(ids), L = Object.keys(W);
    return { g: L.filter((m) => W[m] === 1), p: L.filter((m) => W[m] < 1) };
  }

  // Zamiana ćwiczenia (reguła Miary): zamiennik ma te same mięśnie główne
  const zamienniki = (id) => Object.keys({ ...EX, ...OPCJE }).filter((x) => x !== id && miesnie(x).g.join() === miesnie(id).g.join());
  // L: ćwiczenia dnia, zam: { z planu: na co }. Klucz to zawsze ćwiczenie z planu (z), także po wcześniejszej zamianie.
  // Bez zmiany, gdy zamiennik jest już w tym dniu albo ćwiczy co innego
  function zamien(L, zam) {
    const out = L.map((x) => ({ ...x }));
    out.forEach((x, i) => {
      const o = x.z || x.id, t = zam && Object.hasOwn(zam, o) ? zam[o] : null;
      if (!t || t === x.id || (t !== o && !zamienniki(o).includes(t)) || out.some((y) => y.id === t)) return;
      out[i] = { ...x, id: t, z: o };
      if (t === o) delete out[i].z;
    });
    return out;
  }

  // Obwody na tle osób o tym samym wzroście i talii; z = null, gdy nie porównujemy
  function zakres(o) {
    const Z = ZAKRES[o.sex], w = (v, [a, b]) => v >= a && v <= b;
    return !!Z && w(o.cm, Z.cm) && w(o.w, Z.w) && w(o.a, WIEK);
  }
  function porownaj(o) {
    const da = zakres(o), ob = o.ob || {};
    return Object.keys(N).map((p) => {
      const n = da && NORMA[o.sex][p], v = ob[p] > 0 ? ob[p] : null;
      if (!da || !n || !v || (o.lip && ['posladki', 'uda', 'lydki'].includes(p))) return { p, v, od: null, do: null, z: null };
      const s = n[0] + n[1] * o.cm + n[2] * o.w;
      return { p, v, od: s - CWIARTKA * n[3], do: s + CWIARTKA * n[3], z: (v - s) / n[3] };
    });
  }
  const propozycja = (o) => porownaj(o).filter((x) => x.z != null && x.z < -CWIARTKA).sort((a, b) => a.z - b.z).slice(0, 2).map((x) => x.p);

  // Układ tygodnia: po jednym ćwiczeniu na dzień, w kółko; wygrywa to, które najbardziej zmniejsza brak serii.
  // Wynik: dni [{id, s serie, prio}], W serie na mięsień, brak (duże mięśnie bez minimum), brakP (wybrane z małą liczbą serii)
  function tydzien(o) {
    const dni = DNI.includes(o.dni) ? o.dni : 3, min = ILE[o.min] ? o.min : 45, tryb = CEL[o.tryb] ? o.tryb : 'redukcja', ile = ILE[min], starszy = o.a > WIEK[1];
    const prio = [...new Set(o.prio || [])].filter((p) => Object.hasOwn(N, p)).slice(0, ile * dni >= 10 ? 2 : 1), P = prio.flatMap((p) => M[p]);
    const D = Array.from({ length: dni }, () => []), W = Object.fromEntries(Object.keys(MN).map((m) => [m, 0])), uz = {}, lekko = tryb === 'utrzymanie' && !starszy, minimum = lekko ? 2 : 3;
    const wyb = (id) => glowne(id).some((m) => P.includes(m)), serie = (id) => (lekko && !wyb(id) ? 2 : 3);
    const cel = (m) => (P.includes(m) ? CEL[tryb] : DUZE.includes(m) ? 6 : 4), dniM = (m) => D.filter((L) => L.some((id) => EX[id][m] === 1)).length;
    const zysk = (id) => {
      let s = 0, dwa = 0;
      for (const [m, v] of Object.entries(EX[id])) {
        const d = v * serie(id), brakMin = DUZE.includes(m) ? Math.max(0, 3 - W[m]) : 0;
        s += 3 * Math.min(d, brakMin) + (P.includes(m) ? 1.6 : 1) * Math.min(d, Math.max(0, cel(m) - W[m]));
        if (v === 1 && P.includes(m) && dniM(m) < 2) dwa += 2.5; // wybrana partia ma trafić do co najmniej dwóch dni
      }
      return s / serie(id) + dwa;
    };
    for (let k = 0; k < ile; k++) {
      for (let d = 0; d < dni; d++) {
        const wDniu = (m) => D[d].filter((id) => EX[id][m] === 1).length;
        let best = null, bz = 0;
        for (const id of Object.keys(EX)) {
          const gl = glowne(id);
          if (D[d].includes(id) || (uz[id] || 0) >= (id === 'calf' ? 3 : 2) || gl.some((m) => wDniu(m) >= 2)) continue;
          const z = zysk(id) - 0.7 * gl.reduce((s, m) => s + wDniu(m), 0) - 0.15 * (uz[id] || 0);
          if (z > bz + 1e-9) { bz = z; best = id; }
        }
        if (!best) continue;
        D[d].push(best); uz[best] = (uz[best] || 0) + 1;
        for (const m of Object.keys(EX[best])) W[m] += EX[best][m] * serie(best);
      }
    }
    // o.zam: stałe zamiany osoby; serie na mięsień liczone z ćwiczeń po zamianie
    const plan = D.map((L) => zamien(L.sort((a, b) => wyb(b) - wyb(a) || KOL[a] - KOL[b]).map((id) => ({ id, s: serie(id), prio: wyb(id) })), o.zam));
    for (const m of Object.keys(W)) W[m] = plan.flat().reduce((s, x) => s + (wagi([x.id])[m] || 0) * x.s, 0);
    return {
      dni: plan,
      W, P, prio, min, brak: DUZE.filter((m) => W[m] < minimum), brakP: P.filter((m) => W[m] < CEL[tryb] - 3),
    };
  }
  // Najkrótszy czas, który daje ten sam tydzień: po spełnieniu celu serii dłuższa sesja nie dokłada ćwiczeń
  function wystarczy(o) {
    const cel = JSON.stringify(tydzien(o).dni), krocej = Object.keys(ILE).map(Number).filter((m) => m < o.min).sort((a, b) => a - b);
    return krocej.find((min) => JSON.stringify(tydzien({ ...o, min }).dni) === cel) || o.min;
  }
  globalThis.PARTIE = { N, M, MN, EX, DNI, wagi, miesnie, zamienniki, zamien, zakres, porownaj, propozycja, tydzien, wystarczy };
})();
