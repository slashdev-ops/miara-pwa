// Model 3D wykonujący ćwiczenie (30.12.2026): szkielet dla siatki z cialo.js, kinematyka odwrotna rąk i nóg, prosty sprzęt i punkty kluczowe.
// Wymaga cialo.js, cialo-siatka.js, cialo-rys.js i cialo-partie.js (maski mięśni). Na zewnątrz: RUCH.POZY i RUCH.Scena.
(function () {
  const { V3, ksztalt, smooth01, normals } = CIALO, { sub, add, mul, dot, cross, len, norm, mix } = V3, RAD = Math.PI / 180;
  // Macierze 3x3 zapisane kolumnami: [x, y, z]
  const mv = (m, v) => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
  const mm = (a, b) => b.map((k) => mv(a, k)), tr = (m) => [0, 1, 2].map((i) => [m[0][i], m[1][i], m[2][i]]);
  const rama = (d, o) => { const a = norm(d), c = norm(cross(a, o)), b = cross(c, a); return [a, b, c]; }; // oś kości i oś zawiasu
  const obrot = (d0, o0, d1, o1) => mm(rama(d1, o1), tr(rama(d0, o0)));
  const pochyl = (deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
  const lus = (v) => [-v[0], v[1], v[2]];

  // Kości: 0 tułów, potem lewa i prawa strona: ramię, przedramię, palce, udo, podudzie, stopa
  const K = { tul: 0, ram: 1, prz: 2, pal: 3, udo: 4, pod: 5, sto: 6 };
  function wagi(m) {
    const { P, I, j } = m, n = P.length / 3, S = j['l-shoulder'], E = j['l-elbow'], H = j['l-hand'], A = j['l-upper-leg'], C = j['l-knee'], G = j['l-ankle'], d1 = norm(sub(E, S)), d2 = norm(sub(H, E)), L1 = len(sub(E, S)), pol = norm(add(d1, d2)), L2 = len(sub(H, E));
    const et = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const p = [Math.abs(P[i * 3]), P[i * 3 + 1], P[i * 3 + 2]], v = sub(p, S), u = dot(v, d1), r = len(sub(v, mul(d1, u))), e = sub(p, E), h = dot(e, d2), st = P[i * 3] < 0 ? 6 : 0;
      if ((u > 0.42 * L1 && r < 1) || (u > 0.1 && r < 1.1 && p[0] > S[0] + 0.45) || p[0] > S[0] + 1.3) et[i] = st + (dot(e, pol) < 0 ? K.ram : h < L2 + 0.35 ? K.prz : K.pal);
      else if (p[1] < A[1] - 0.25 - 0.5 * (1 - Math.min(1, p[0] / A[0]))) et[i] = st + (p[1] < G[1] + 0.15 ? K.sto : p[1] < C[1] ? K.pod : K.udo);
    }
    // Kierunek wewnętrznej strony dłoni: najcieńszy wymiar palców
    const pa = [], sr = [0, 0, 0]; for (let i = 0; i < n; i++) if (et[i] === K.pal) { const q = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; pa.push(q); for (let a = 0; a < 3; a++) sr[a] += q[a]; } for (let a = 0; a < 3; a++) sr[a] /= pa.length;
    let wn = [0, -1, 0], bm = 1e9; for (let a = 0; a < 40; a++) for (let b = 0; b < 40; b++) { const f = a / 40 * Math.PI, g = b / 40 * Math.PI, v = [Math.sin(f) * Math.cos(g), Math.cos(f), Math.sin(f) * Math.sin(g)]; let q = 0; for (let i = 0; i < pa.length; i += 6) { const c = pa[i], d = (c[0] - sr[0]) * v[0] + (c[1] - sr[1]) * v[1] + (c[2] - sr[2]) * v[2]; q += d * d; } if (q < bm) { bm = q; wn = v; } } if (wn[1] > 0) wn = mul(wn, -1);
    // Tułów dzieli się na miednicę (0), odcinek lędźwiowy (13) i klatkę z głową (14). Etykiety wygładzone po siatce: przy stawach skóra należy do dwóch kości
    const s = Array.from({ length: n }, () => new Set()); for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { s[I[i + a]].add(I[i + b]); s[I[i + b]].add(I[i + a]); }
    const od = new Uint32Array(n + 1), sa = []; s.forEach((q, i) => { sa.push(...q); od[i + 1] = sa.length; });
    const S13 = Uint32Array.from(sa, (x) => x * 13); let W = new Float32Array(n * 13), X = new Float32Array(n * 13); for (let i = 0; i < n; i++) W[i * 13 + et[i]] = 1;
    for (let t = 0; t < 12; t++) { for (let i = 0; i < n; i++) { const c = od[i + 1] - od[i] || 1; for (let k = 0; k < 13; k++) { let q = 0; for (let e = od[i]; e < od[i + 1]; e++) q += W[S13[e] + k]; X[i * 13 + k] = 0.4 * W[i * 13 + k] + 0.6 * q / c; } } [W, X] = [X, W]; }
    const ix = [], wa = [], po = new Uint32Array(n + 1); for (let i = 0; i < n; i++) { let q = 0; for (let k = 0; k < 13; k++) if (W[i * 13 + k] > 0.02) q += W[i * 13 + k]; for (let k = 0; k < 13; k++) if (W[i * 13 + k] > 0.02) { const w = W[i * 13 + k] / q; if (k) { ix.push(k); wa.push(w); } else { const y = P[i * 3 + 1], a = smooth01(0.9, 3, y), b = smooth01(2.7, 4.9, y); for (const [c, v] of [[0, 1 - a], [13, a - b], [14, b]]) if (v > 0.01) { ix.push(c); wa.push(w * v); } } } po[i + 1] = ix.length; }
    return { ix, wa, po, wn };
  }
  // Dwie kości do celu: staw pośredni po stronie bieguna
  function ik(a, c, l1, l2, bie) {
    let d = sub(c, a), L = len(d); const mx = (l1 + l2) * 0.998; if (L > mx) { c = add(a, mul(d, mx / L)); d = sub(c, a); L = mx; }
    const n = mul(d, 1 / L), x = (L * L + l1 * l1 - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let b = sub(bie, mul(n, dot(bie, n))); b = norm(b);
    return { s: add(add(a, mul(n, x)), mul(b, h)), c, n, b };
  }

  // Sprzęt: b pudełko [środek, wymiary, pochylenie], w walec [środek, oś, promień, długość]
  function bryly(L) {
    const P = [], I = [], pu = (p) => P.push(...p) / 3 - 1;
    for (const x of L) if (x.b) {
      const [c, w, k = 0] = x.b, R = pochyl(k), g = Math.min(0.16, ...w.map((q) => q / 2.2)), at = (a, b, d) => add(c, mv(R, [a * w[0] / 2, b * w[1] / 2, d * w[2] / 2])); void g;
      for (const [o, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const e = [0, 0, 0]; e[o] = s; e[u] = a * s; e[v] = b; return pu(at(...e)); }); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    } else {
      const [c, o, r, l] = x.w, a = norm(o), u = norm(cross(a, Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(a, u), N = 20, kr = (e) => Array.from({ length: N }, (_, i) => add(add(c, mul(a, e * l / 2)), add(mul(u, r * Math.cos(i / N * 2 * Math.PI)), mul(v, r * Math.sin(i / N * 2 * Math.PI)))));
      const A = kr(-1), B = kr(1), a1 = A.map(pu), b1 = B.map(pu), a2 = A.map(pu), b2 = B.map(pu); for (let i = 0; i < N; i++) { const k = (i + 1) % N; I.push(a1[i], b1[k], b1[i], a1[i], a1[k], b1[k]); if (i > 1) I.push(a2[0], a2[i - 1], a2[i], b2[0], b2[i], b2[i - 1]); }
    }
    const p = new Float32Array(P), i = new Uint16Array(I); return { P: p, N: normals(p, i), I: i };
  }
  const l = (a, b, t) => a + (b - a) * t, dir = (d) => [0, Math.sin(d * RAD), Math.cos(d * RAD)], X = [1, 0, 0];
  // m: poduszka albo ciężar (ciemny); bez m: rama (jasna). Skala modelu: 1 jednostka to około 10 cm
  const pud = (c, w, k, m) => ({ b: [c, w, k], m }), wal = (c, o, r, d, m) => ({ w: [c, o, r, d], m }), pret = (a, b, r = 0.2, m) => wal(mix(a, b, 0.5), sub(b, a), r, len(sub(b, a)), m), para = (f) => [f(1), f(-1)];
  const hantel = (c, o) => [wal(c, o, 0.15, 1.5), wal(add(c, mul(norm(o), 0.8)), o, 0.6, 0.55, 1), wal(add(c, mul(norm(o), -0.8)), o, 0.6, 0.55, 1)], hantle = (r, o) => [...hantel(r, o), ...hantel(lus(r), lus(o))];
  const STOJ = { st: [1.35, 0.72, 0], kn: [0.15, 0, 1] }, siad = (hy, k) => ({ h: [0, hy, 0], k, st: [1.5, 0.72, 4.3], kn: [0.1, 1, 0.6] });
  const lawka = (z0, z1, y, x = 0) => [pud([x, y - 0.25, (z0 + z1) / 2], [2.5, 0.5, z1 - z0], 0, 1), ...[z0 + 1, z1 - 1].flatMap((q) => [pret([x, y - 0.5, q], [x, 0.2, q]), pret([x - 1.3, 0.2, q], [x + 1.3, 0.2, q])]), pret([x, 0.6, z0 + 1], [x, 0.6, z1 - 1], 0.15)];
  // Suwnica skośna 45 stopni: szyny, wózek z płytą i krążkami, oparcie odchylone o 50 stopni
  const SH = [0, 2.7, 0], u45 = dir(45), SK = add(SH, mul(dir(50), 8.35)), noga2 = { st: [-1.5, 0.72, 4.9], kn: [-0.1, 1, 0.4], sd: [0, -1, 0], sp: [0, 0, 1] };
  function suwnica(pl) {
    const w = dir(135), top = add(SK, mul(u45, 3)), dol = add(top, mul(u45, -(top[1] - 0.3) / u45[1])), g = dir(140), t = dir(230);
    return [pud(pl, [4.6, 4, 0.35], -45), ...para((s) => pret([s * 2.7, dol[1], dol[2]], [s * 2.7, top[1], top[2]], 0.2)), ...para((s) => pret([s * 2.7, top[1], top[2]], [s * 2.7, 0.2, top[2] + 0.4], 0.2)), ...para((s) => pret([s * 2.7, 0.2, dol[2]], [s * 2.7, 0.2, top[2] + 0.4], 0.2)), pret([-2.7, top[1], top[2]], [2.7, top[1], top[2]], 0.2), pret([-2.7, 0.2, -1], [2.7, 0.2, -1]),
      wal(add(pl, mul(u45, 0.8)), X, 0.16, 8.4), ...para((s) => wal(add(add(pl, mul(u45, 0.8)), [s * 3.7, 0, 0]), X, 1.7, 0.6, 1)), pud(add(SH, add(mul(g, 3.9), mul(t, 1.35))), [2.7, 7.6, 0.5], -50, 1), pud(add(SH, [0, -1.25, 0.75]), [2.7, 0.5, 2.6], -14, 1), pret([0, 1.2, 0.6], [0, 0.2, 0.6], 0.3), pret(add(SH, add(mul(g, 5), mul(t, 1.6))), [0, 0.2, -5.2], 0.2), pret([0, 0.2, -5.2], [0, 0.2, 0.6], 0.2)];
  }
  const naSuw = { h: SH, k: -50, kn: [0.14, 1, -0.4], rk: [2.55, 3.1, 0.7], lo: [0.5, -0.2, -1] };
  // Wyciąg: słup ze stosem ciężarów i górnym kółkiem; y to wysokość stosu, z miejsce słupa, zk miejsce linki
  const wyciag = (z0, zk, y, h = 17.6) => [...para((s) => pret([s * 1.15, 0.2, z0], [s * 1.15, h, z0], 0.22)), pret([-1.15, h, z0], [1.15, h, z0], 0.22), pret([0, h, z0], [0, h, zk], 0.22), wal([0, h - 0.4, zk], X, 0.55, 0.3, 1), pud([0, 1.9 + y, z0], [1.7, 3, 0.9], 0, 1), pret([0, 3.4 + y, z0], [0, h, z0], 0.06), pret([-2, 0.2, z0], [2, 0.2, z0], 0.22)];
  // Pozycja dla t od 0 (początek) do 1 (koniec). h biodra, k pochylenie tułowia, zg zgięcie kręgosłupa, st kostki, sd podeszwa, sp palce stopy, kn kierunek kolana, rk dłonie (rkT: względem klatki), lo kierunek łokcia. R: strona prawa, gdy inna. rz: sprzęt
  const POZY = {
    legpress: { cam: [1.05, 0.08], sr: [0, 5.2, 0.8], od: 37, p: (t, j) => { const q = add(SK, mul(u45, l(-2.9, 0, t))), pl = add(q, add(mul(u45, 0.92), mul(dir(135), 0.5))); return { ...naSuw, st: [1.25, q[1], q[2]], sd: u45, sp: dir(135), R: j ? noga2 : null, rz: suwnica(pl) }; } },
    calf: { cam: [1.1, 0.04], sr: [0, 8.6, 0], od: 43, p: (t, j) => { const f = l(-16, 34, t), sp = dir(-f), sd = dir(-90 - f), st = sub([1.15, 1.2, 1.3], add(mul(sd, 0.72), mul(sp, 1.45))), y = st[1] - 0.72, b = 15.2 + y; return { st, sd, sp, kn: [0.1, 0, 1], h: [0, 9.12 + y, l(-0.35, 0.1, t)], k: 2, rk: [2.5, b - 1, 1.2], lo: [0.8, -1, 0.3], R: j ? { st: [-1.2, st[1] + 2.2, -2.6], kn: [-0.1, 0, 1], sd: dir(-150), sp: dir(-60) } : null, rz: [pud([0, 0.6, 1.9], [4.6, 1.2, 1.8], 0, 1), ...para((s) => pud([s * 1.75, b - 0.55, 0.1], [1.1, 0.5, 2.2], 0, 1)), ...para((s) => pret([s * 1.75, b - 0.45, 1], [s * 1.75, b - 0.45, 4.2], 0.18)), pret([-1.75, b - 0.45, 4.2], [1.75, b - 0.45, 4.2], 0.2), ...para((s) => pret([s * 0.9, 0.2, 4.6], [s * 0.9, 17.4, 4.6], 0.22)), pret([-0.9, 17.4, 4.6], [0.9, 17.4, 4.6], 0.22), pud([0, 2.4 + y, 4.9], [1.5, 3, 0.9], 0, 1), ...para((s) => pret([s * 2, 0.2, 0.6], [s * 2, 0.2, 5], 0.2))] }; } },
    legcurl: { cam: [1.05, 0.1], sr: [0, 5.8, 2], od: 36, p: (t, j) => masz(l(-6, -98, t), j, -1) },
    legext: { cam: [1.05, 0.1], sr: [0, 5.8, 2], od: 36, p: (t, j) => masz(l(-92, -8, t), j, 1) },
    goblet: { cam: [0.7, 0.05], sr: [0, 7.6, 0], od: 38, p: (t) => { const u = 1 - t, k = l(2, 17, u), H = [0, l(9, 4.5, u), l(-0.1, -2.1, u)], kl = add(H, mv(pochyl(k), [0, 4.3, 1.75])); return { st: [2.05, 0.72, 0], sp: norm([0.4, 0, 1]), h: H, k, kn: [0.62, 0, 1], rk: add(kl, [0.5, 0.35, 0.05]), lo: [0.35, -1, 0.1], rz: hantel(add(kl, [0, -0.35, 0.1]), [0, 1, 0]) }; } },
    bulgar: { cam: [1.15, 0.06], sr: [0, 7.9, -1.2], od: 41, p: (t) => { const u = 1 - t, H = [0, l(8.75, 5.35, u), l(-0.2, -1.2, u)], k = l(6, 14, u), b = add(H, mv(pochyl(k), [2.3, 4.67, 0.25])), r = [2.45, b[1] - 4.95, b[2] + 0.3]; return { h: H, k, st: [1.2, 0.72, 1.7], kn: [0.12, 0, 1], rk: r, lo: [0.4, 0, -1], R: { st: [-1.1, 4.75, -4.6], kn: [0, -1, 0.45], sd: norm([0, 1, -0.25]), sp: norm([0, -0.25, -1]) }, rz: [...hantle(r, [0, 0, 1]), pud([0, 3.95, -5.6], [7, 0.5, 2.5], 0, 1), ...para((s) => pret([s * 2.6, 3.7, -5.6], [s * 2.6, 0.2, -5.6])), ...para((s) => pret([s * 2.6, 0.2, -6.8], [s * 2.6, 0.2, -4.4]))] }; } },
    rdl: { cam: [1.15, 0.05], sr: [0, 8.1, 0.2], od: 40, p: (t) => { const u = 1 - t, k = l(3, 72, u), H = [0, l(9.05, 8.5, u), l(-0.1, -2.1, u)], b = add(H, mv(pochyl(k), [1.9, 4.67, 0.25])), r = [2.05, b[1] - 4.85, l(b[2] + 0.6, 1.5, u)]; return { ...STOJ, h: H, k, rk: r, lo: [0.6, 0, -1], rz: hantle(r, X) }; } },
    dbrow: { cam: [1.1, 0.1], sr: [0.3, 6.3, 1], od: 33, p: (t) => { const k = 76, H = [0, 8.75, -1.6], b = add(H, mv(pochyl(k), [1.9, 4.67, 0.25])), r = mix([2.05, b[1] - 4.8, b[2]], [2.25, b[1] - 1.5, b[2] - 2.6], t); return { h: H, k, st: [2.1, 0.72, -1.2], kn: [0.15, 0, 1], rk: r, lo: [0.3, 1, -0.6], R: { st: [-1.2, 4.95, -5.6], kn: [0, -1, 0.35], sd: [0, 0.35, -1], sp: norm([0, -1, -0.45]), rk: [-1.7, 4.85, 3.5], lo: [-0.6, 0, -1] }, rz: [...hantel(r, [0, 0, 1]), ...lawka(-6, 4.8, 4.25, -1.4)] }; } },
    dbohp: { cam: [0.5, 0.02], sr: [0, 7.6, 0], od: 38, p: (t) => { const r = mix([3.45, 10.5, 0.3], [1.6, 14.15, 0], t); return { ...siad(4.6, -8), rk: r, lo: [1, -0.8, 0.15], rz: [...hantle(add(r, [0, 0.35, 0.2]), X), pud([0, 3.2, 0.5], [2.5, 0.5, 3.2], 0, 1), pud([0, 7.2, -1.95], [2.5, 6.6, 0.5], -8, 1), pret([0, 3, 0.4], [0, 0.2, 1.4]), pret([0, 3, 0.2], [0, 0.2, -2.6]), pret([0, 5.4, -1.9], [0, 0.2, -2.6]), pret([-1.4, 0.2, 1.4], [1.4, 0.2, 1.4]), pret([-1.4, 0.2, -2.6], [1.4, 0.2, -2.6])] }; } },
    dbbench: { cam: [0.8, 0.28], sr: [0, 5.4, -2], od: 31, p: (t) => lez(mix([3.6, 6.8, -3.9], [1.7, 10.1, -4.4], t), [1, -0.7, 0.35]) },
    dip: { cam: [0.95, 0.03], sr: [0, 9.6, -0.3], od: 45, p: (t) => { const u = 1 - t, k = l(14, 30, u), sh = [0, l(15.1, 12.35, u), l(0.5, 1.5, u)], H = sub(sh, mv(pochyl(k), [0, 4.67, 0.25])), n = (s) => add(H, [s * 0.75, -6.3, l(-3.6, -3.2, t)]); return { h: H, k, st: n(1), kn: [0.12, 0, 1], sd: dir(-155), sp: dir(-75), R: { st: add(n(-1), [0.5, -0.2, -0.7]), kn: [-0.12, 0, 1], sd: dir(-155), sp: dir(-75) }, rk: [2.75, 10.2, 0.3], lo: [0.45, 0.25, -1], rz: [...para((s) => pret([s * 2.75, 10, -3.6], [s * 2.75, 10, 2.4], 0.19)), ...para((s) => pret([s * 2.75, 10, -3.6], [s * 2.75, 0.2, -3.6], 0.25)), pret([-2.75, 8.6, -3.6], [2.75, 8.6, -3.6], 0.2), ...para((s) => pret([s * 2.75, 0.2, -5], [s * 2.75, 0.2, 2.6], 0.25)), pret([-2.75, 0.2, -5], [2.75, 0.2, -5], 0.25)] }; } },
    fly: { cam: [0.55, 0.16], sr: [0, 7.4, 0.6], od: 40, p: (t) => { const a = l(4, 80, t) * RAD, r = [1.95 + 4.5 * Math.cos(a), 9.1, 0.1 + 4.5 * Math.sin(a)]; return { ...siad(4.6, -6), rk: r, lo: [0.5, -0.12, -1], rz: [pud([0, 3.45, 0.5], [2.5, 0.5, 3.2], 0, 1), pud([0, 7.4, -1.85], [2.5, 6.6, 0.5], -6, 1), pret([0, 3.2, 0.4], [0, 0.2, 0.4], 0.28), pret([0, 0.2, -3.2], [0, 0.2, 2], 0.22), pret([-2.6, 0.2, -3.2], [2.6, 0.2, -3.2], 0.22), ...para((s) => pret([s * 1.95, 0.2, -3.2], [s * 1.95, 13.6, -3.2], 0.24)), pret([-1.95, 13.6, -3.2], [1.95, 13.6, -3.2], 0.24), ...para((s) => { const g = [s * r[0], 13, r[2]]; return pret([s * 1.95, 13, -0.4], g, 0.2); }), ...para((s) => pret([s * 1.95, 13.4, -3.2], [s * 1.95, 13, -0.4], 0.2)), ...para((s) => pret([s * r[0], 13, r[2]], [s * r[0], 8.2, r[2]], 0.2)), ...para((s) => wal([s * r[0], 9.1, r[2]], [0, 1, 0], 0.3, 1.5, 1))] }; } },
    curl: { cam: [0.75, 0.04], sr: [0, 8.2, 0], od: 38, p: (t) => { const a = l(-84, 52, t) * RAD, r = add([2.15, 11.4, -0.1], [0.15, 2.58 * Math.sin(a), 2.58 * Math.cos(a)]); return { ...STOJ, h: [0, 9.1, -0.1], k: 0, rk: r, lo: [0.05, -0.6, -1], rz: hantle(r, X) }; } },
    latraise: { cam: [0.35, 0.02], sr: [0, 8.2, 0], od: 38, p: (t) => { const a = l(-78, 0, t) * RAD, r = [1.95 + 4.85 * Math.cos(a), 13.6 + 4.85 * Math.sin(a), 0.7]; return { ...STOJ, h: [0, 9.1, -0.1], k: 4, rk: r, lo: [0.3, 0.2, -1], rz: hantle(r, [0, 0, 1]) }; } },
    lat: { cam: [2.25, 0.05], sr: [0, 8.2, 1.4], od: 42, p: (t) => { const r = mix([3.6, 13.8, 0.9], [3.5, 9.9, 1.2], t), g = add(r, [0, 0, 0]); return { ...siad(4.6, l(-6, -14, t)), rk: r, lo: [0.7, -1, -0.15], rz: [wal([0, g[1], g[2]], X, 0.15, 8.6), ...para((s) => pret([s * 4.3, g[1], g[2]], [s * 5, g[1] - 0.6, g[2]], 0.15)), pret([0, g[1], g[2]], [0, 17.2, g[2]], 0.06), ...wyciag(5.6, g[2], l(0, 3.9, t)), pud([0, 3.2, 0.3], [2.4, 0.5, 2.8], 0, 1), pret([0, 3, 0.3], [0, 0.2, 0.3], 0.25), pret([0, 0.2, -1.4], [0, 0.2, 5.6], 0.22), wal([0, 6.15, 2.5], X, 0.5, 4.6, 1), pret([0, 6.15, 2.5], [0, 6.15, 5.6], 0.18)] }; } },
    podciag: { cam: [2.6, 0.02], sr: [0, 10.2, 0], od: 47, p: (t) => { const sh = l(12.75, 16.1, t), k = l(2, -8, t), H = sub([0, sh, l(0, -0.75, t)], mv(pochyl(k), [0, 4.67, 0.25])); return { h: H, k, st: add(H, [0.5, -5.7, -4.6]), kn: [0.1, 0, 1], sd: dir(-155), sp: dir(-75), R: { st: add(H, [-0.1, -5.9, -5.3]), kn: [-0.1, 0, 1], sd: dir(-155), sp: dir(-75) }, rk: [3.1, 17.45, 0.1], lo: [0.75, -1, 0.15], rz: [wal([0, 17.5, 0.1], X, 0.18, 10.4), ...para((s) => pret([s * 5.2, 17.5, 0.1], [s * 5.2, 0.2, 0.1], 0.27)), ...para((s) => pret([s * 5.2, 0.2, -2.6], [s * 5.2, 0.2, 2.8], 0.27)), pret([-5.2, 0.2, 2.8], [5.2, 0.2, 2.8], 0.22)] }; } },
    pushdown: { cam: [1.1, 0.03], sr: [0, 8.8, 1.2], od: 43, p: (t) => { const a = l(28, -78, t) * RAD, r = add([1.75, 11.3, 0.1], [-0.35, 2.6 * Math.sin(a), 2.6 * Math.cos(a)]); return { ...STOJ, h: [0, 9.1, -0.4], k: 6, rk: r, lo: [0.12, -0.7, -1], rz: [wal([0, r[1], r[2]], X, 0.16, 3.6, 1), pret([0, r[1], r[2]], [0, 17.2, 2.9], 0.06), ...wyciag(5.6, 2.9, l(0, 3.6, t))] }; } },
    ohext: { cam: [1.25, 0.03], sr: [0, 9, -1.4], od: 46, p: (t) => { const r = mix([0.75, 14.5, -0.9], [0.75, 17.4, 4.1], t); return { ...STOJ, h: [0, 8.9, -0.2], k: 20, st: [1.35, 0.72, 1.4], R: { st: [-1.35, 0.72, -1.7] }, rk: r, lo: [0.35, 0.9, 1], rz: [wal([0, r[1], r[2]], X, 0.16, 2.6, 1), pret([0, r[1], r[2]], [0, 17.2, -4.2], 0.06), ...wyciag(-6.6, -4.2, l(0, 3.6, t))] }; } },
    cablerow: { cam: [1.15, 0.08], sr: [0, 5.4, 3], od: 41, p: (t) => { const r = mix([0.45, 6.4, 5.3], [0.6, 5.1, 1.75], t); return { h: [0, 3.1, 0], k: l(14, -4, t), st: [1.05, 2.5, 7.5], kn: [0.12, 1, 0], sd: norm([0, -0.25, 1]), sp: norm([0, 1, 0.25]), rk: r, lo: [0.35, -0.6, -1], rz: [pud([0, 2.05, 1.2], [2.5, 0.5, 6.4], 0, 1), ...[-1, 3.4].map((z) => pret([0, 1.5, z], [0, 0.2, z], 0.25)), pret([0, 0.2, -1.6], [0, 0.2, 10.2], 0.22), pud([0, 2.4, 8.4], [4.2, 3.2, 0.35], 14), wal([0, r[1], r[2]], X, 0.17, 1.6, 1), pret([0, r[1], r[2]], [0, 3.9, 9.6], 0.06), wal([0, 3.7, 9.7], X, 0.5, 0.3, 1), ...wyciag(10.4, 9.9, l(0, 3.6, t), 14)] }; } },
    hipthrust: { cam: [1.05, 0.08], sr: [0, 4, -1], od: 36, p: (t) => { const k = l(-52, -90, t), S = [0, 5.15, -4.6], H = sub(S, mv(pochyl(k), [0, 4.67, 0.25])), g = add(H, [0, l(1.15, 1.45, t), l(1.05, 0.15, t)]); return { h: H, k, zg: l(14, 0, t), st: [1.75, 0.72, 4], kn: [0.12, 1, 0.5], rk: add(g, [2.5, 0.1, 0]), lo: [1, 0.1, -0.6], rz: [wal(g, X, 0.16, 13), ...para((s) => wal(add(g, [s * 5.4, 0, 0]), X, 1.9, 0.5, 1)), wal(g, X, 0.42, 3, 1), pud([0, 3.95, -5.6], [7.5, 0.6, 2.6], 0, 1), ...para((s) => pret([s * 2.8, 3.7, -5.6], [s * 2.8, 0.2, -5.6])), ...para((s) => pret([s * 2.8, 0.2, -6.8], [s * 2.8, 0.2, -4.4]))] }; } },
    abd: { cam: [0.42, 0.14], sr: [0, 5.8, 1], od: 37, p: (t) => { const x = l(0.95, 3.5, t); return { h: [0, 4.6, -0.3], k: -12, st: [x + 0.1, 0.95, 4], kn: [l(0.02, 0.62, t), 1, 0.5], rk: [2.1, 4.2, 0.9], lo: [0.6, 0, -1], rz: (g) => [pud([0, 3.5, 0.7], [2.7, 0.5, 4.2], 0, 1), pud([0, 7, -2.5], [2.6, 6.6, 0.5], -12, 1), pret([0, 3, 0.4], [0, 0.2, 0.4], 0.3), pret([0, 6.4, -2.7], [0, 0.2, -3.4], 0.22), pret([0, 0.2, -3.4], [0, 0.2, 5], 0.25), pret([-2, 0.2, -3.4], [2, 0.2, -3.4], 0.25), ...para((s) => { const q = g[s > 0 ? 'lkolano' : 'rkolano'], c = add(q, [s * 0.85, 0.1, -0.7]); return pud(c, [0.45, 1.5, 2.2], 0, 1); }), ...para((s) => { const q = g[s > 0 ? 'lkolano' : 'rkolano'], c = add(q, [s * 1.15, -0.5, -0.7]); return pret(c, [s * 1.4, 1.2, 0.6], 0.2); }), pret([-1.4, 1.2, 0.6], [1.4, 1.2, 0.6], 0.22)] }; } },
    allah: { cam: [1.2, 0.05], sr: [0, 5.6, 0.6], od: 37, p: (t) => ({ h: [0, 4, -1.75], k: 34, zg: l(-10, 74, t), st: [1.1, 0.7, -4.3], kn: [0.1, -1, 0.9], sd: norm([0, 1, -0.12]), sp: norm([0, -0.12, -1]), rkT: [1.25, 7.55, 1.35], lo: [0.25, -1, 0.9], rz: (g) => { const w = [0, Math.max(g.ldlon[1], g.rdlon[1]) + 2.1, l(3.1, 3.4, t)]; return [...[g.ldlon, g.rdlon].flatMap((d) => [pret(d, w, 0.13, 1), wal(d, sub(w, d), 0.3, 0.5, 1)]), pret(w, [0, 17.2, 3.6], 0.06), ...wyciag(6.4, 3.6, l(0, 3.4, t)), pud([0, 0.08, -1.6], [5, 0.16, 7.6], 0, 1)]; } }) },
  };
  // Najczęstszy błąd w ćwiczeniu, do pokazu oceny ruchu; bez wpisu: pół ruchu
  const BLAD = {
    goblet: (p, t, j) => ({ ...p(t, j), kn: [-0.12, 0, 1] }), bulgar: (p, t, j) => ({ ...p(t, j), kn: [-0.4, 0, 1] }), legpress: (p, t, j) => p(t * 1.12, j), dip: (p, t, j) => p(t * 1.5 - 0.5, j),
    rdl: (p, t, j) => { const q = p(t, j); return { ...q, h: add(q.h, [0, -2.2 * (1 - t), 0.6 * (1 - t)]), rk: add(q.rk, [0, -1.6 * (1 - t), 0]), rz: hantle(add(q.rk, [0, -1.6 * (1 - t), 0]), X) }; },
    curl: (p, t, j) => { const q = p(t, j); return { ...q, k: -17 * t }; }, allah: (p, t, j) => { const q = p(t, j); return { ...q, h: add(q.h, [0, -1.3 * t, -1.1 * t]) }; },
  };
  const poza = (id, t, j, blad) => (blad ? (BLAD[id] || ((p, u, k) => p(u * 0.55, k)))(POZY[id].p, t, j) : POZY[id].p(t, j));
  // Maszyna siedząca: poduszka z ramieniem obraca się wokół osi w kolanie
  function masz(a, j, str) {
    const k = [1.35, 5.1, 3.9], an = add(k, mul(dir(a), 4.36)), pr = add(k, add(mul(dir(a), 3.75), mul(dir(a + 90), str * 0.85))), spo = [1.35, 5.1 + 4.36 * Math.sin(-80 * RAD), 3.9 + 4.36 * Math.cos(-80 * RAD)], os = [2.75, 5.1, 3.9];
    return { h: [0, 5.1, -0.3], k: -14, st: an, sd: dir(a), sp: dir(a + 78), kn: [0, 1, 0.01], rk: [2.1, 4.5, 0.9], lo: [0.6, 0, -1], R: j ? { st: lus(spo), sd: dir(-80), sp: dir(-2), kn: [0, 1, 0.01] } : null, rz: [pud([0, 3.75, 1.1], [2.7, 0.5, 4.8], 0, 1), pud([0, 7.5, -2.45], [2.6, 6.4, 0.5], -14, 1), pret([0, 3.5, 0.6], [0, 0.2, 0.6], 0.3), pret([0, 0.2, -3.6], [0, 0.2, 3.4], 0.25), pret([-1.8, 0.2, 3.4], [1.8, 0.2, 3.4], 0.25), pret([-1.8, 0.2, -3.6], [1.8, 0.2, -3.6], 0.25), pret([0, 7, -2.7], [0, 0.2, -3.6], 0.22), ...para((s) => pret([s * 1.9, 3.7, 0.9], [s * 2.3, 4.5, 0.9], 0.17)),
      pret([0, 3.6, 3.2], [2.75, 3.6, 3.4], 0.2), pret([2.75, 3.6, 3.4], os, 0.2), wal(os, X, 0.5, 0.45, 1), pret(os, [2.75, pr[1], pr[2]], 0.2), wal([j ? 1.55 : 0, pr[1], pr[2]], X, 0.42, j ? 2.4 : 5.5, 1), ...(str < 0 ? [wal([0, 6.4, 2.9], X, 0.45, 4.4, 1), pret([2.2, 6.4, 2.9], [2.75, 6.4, 2.9], 0.18), pret([2.75, 6.4, 2.9], os, 0.18)] : [])] };
  }
  function lez(r, lo) { return { h: [0, 4.75, 0.2], k: -90, st: [2, 0.72, 2.6], kn: [0.2, 1, 0.6], rk: r, lo, rz: [...hantle(r, X), ...lawka(-7.4, 1.9, 3.7)] }; }

  // Model osoby w trzech krokach (kształt, kości, mięśnie), żeby strona odpowiadała na dotyk także w trakcie przygotowania
  const MOD = {};
  function kroki(o) {
    const k = JSON.stringify(o), m = (MOD[k] ||= {});
    return [() => m.P || Object.assign(m, ksztalt(o.sex, { cm: o.cm, talia: o.w, miesnie: 0.35 })), () => (m.W ||= wagi(m)), () => (m.M ||= ScenaPartii.maski(m))];
  }
  const model = (o) => { kroki(o).forEach((f) => f()); return MOD[JSON.stringify(o)]; };
  function ustaw(m, q, P) {
    const { j, W } = m, g = (n) => j['l-' + n], H0 = [0, g('upper-leg')[1], g('upper-leg')[2]], T = pochyl(q.k), T1 = pochyl(q.k + (q.zg || 0) / 2), T2 = pochyl(q.k + (q.zg || 0)), P1 = [0, 1.9, 0.1], P2 = [0, 3.7, 0.1], B = [{ R: T, a: H0, b: q.h }], pkt = {};
    const naT = (v) => add(q.h, mv(T, sub(v, H0))), b1 = naT(P1), naL = (v) => add(b1, mv(T1, sub(v, P1))), b2 = naL(P2), naG = (v) => add(b2, mv(T2, sub(v, P2)));
    for (const s of [0, 1]) {
      const z = s ? lus : (v) => v, Q = s ? { ...q, st: lus(q.st), rk: q.rk && lus(q.rk), kn: lus(q.kn), lo: q.lo && lus(q.lo), ...(q.R || {}) } : { ...q }, J = (n) => z(g(n)), S = J('shoulder'), E = J('elbow'), D = J('hand'), A = J('upper-leg'), C = J('knee'), G = J('ankle'), nm = s ? 'r' : 'l'; if (q.rkT) Object.assign(Q, { rk: naG(z(q.rkT)), lo: mv(T2, z(q.lo)) });
      const sw = naG(S), ra = ik(sw, Q.rk || naG(D), len(sub(E, S)), len(sub(D, E)), Q.lo || [0, 0, -1]), o0 = cross(sub(E, S), sub(D, E)), o1 = cross(sub(ra.s, sw), sub(ra.c, ra.s));
      const R1 = obrot(sub(E, S), o0, sub(ra.s, sw), len(o1) > 0.05 ? o1 : cross(ra.b, ra.n)), R2 = obrot(sub(D, E), o0, sub(ra.c, ra.s), len(o1) > 0.05 ? o1 : cross(ra.b, ra.n));
      const pal = add(D, mul(norm(sub(D, E)), 0.35)), d2 = norm(sub(D, E)), zg = norm(cross(d2, z(m.W.wn))), za = (x) => { const c = Math.cos(x), n = Math.sin(x), [a, b, d] = zg; return [[c + a * a * (1 - c), b * a * (1 - c) + d * n, d * a * (1 - c) - b * n], [a * b * (1 - c) - d * n, c + b * b * (1 - c), d * b * (1 - c) + a * n], [a * d * (1 - c) + b * n, b * d * (1 - c) - a * n, c + d * d * (1 - c)]]; };
      const aw = naT(A), no = ik(aw, Q.st, len(sub(C, A)), len(sub(G, C)), Q.kn), x = [1, 0, 0], ox = norm(cross(no.b, no.n)), os = ox[0] < 0 ? mul(ox, -1) : ox;
      const U = obrot(sub(C, A), x, sub(no.s, aw), os), Y = obrot(sub(G, C), x, sub(no.c, no.s), os), sd = Q.sd || [0, -1, 0], sp = Q.sp || [0, 0, 1], F = obrot([0, -1, 0], [0, 0, 1], sd, sp);
      const dl = add(ra.c, mv(R2, sub(pal, D)));
      B.push({ R: R1, a: S, b: sw }, { R: R2, a: E, b: ra.s }, { R: mm(R2, za(1.75)), a: pal, b: dl }, { R: U, a: A, b: aw }, { R: Y, a: C, b: no.s }, { R: F, a: G, b: no.c });
      Object.assign(pkt, { [nm + 'bark']: sw, [nm + 'lokiec']: ra.s, [nm + 'dlon']: ra.c, [nm + 'biodro']: aw, [nm + 'kolano']: no.s, [nm + 'kostka']: no.c, [nm + 'stopa']: add(no.c, add(mul(norm(sd), 0.5), mul(norm(sp), 1.3))) });
    }
    B.push({ R: T1, a: P1, b: b1 }, { R: T2, a: P2, b: b2 });
    if (P) {
    const { ix, wa, po } = W, src = m.P, t = B.map(({ R, a, b }) => { const c = sub(b, mv(R, a)); return [...R[0], ...R[1], ...R[2], ...c]; });
    for (let i = 0, n = po.length - 1; i < n; i++) { const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2]; let a = 0, b = 0, c = 0; for (let e = po[i]; e < po[i + 1]; e++) { const w = wa[e], r = t[ix[e]]; a += w * (r[0] * x + r[3] * y + r[6] * z + r[9]); b += w * (r[1] * x + r[4] * y + r[7] * z + r[10]); c += w * (r[2] * x + r[5] * y + r[8] * z + r[11]); } P[i * 3] = a; P[i * 3 + 1] = b; P[i * 3 + 2] = c; }
    }
    pkt.ledzwie = naL([0, j['spine-4'][1], j['spine-4'][2] - 0.75]); pkt.plecy = naG([0, j['spine-1'][1], j['spine-1'][2] - 0.75]); pkt.klatka = naG([0, j['spine-1'][1] - 0.3, 1.3]); pkt.glowa = naG(j.head); pkt.brzuch = naL([0, 2.7, 1.3]);
    return pkt;
  }

  class Scena {
    // opt: ciemny(), ramp() trzy kolory obciążenia, utrata(), po(sc) po każdej klatce
    constructor(cv, opt) { this.opt = opt; this.B = new Bryla(cv, { lost: () => opt.utrata?.(), after: () => opt.po?.(this) }); this.t = 0; }
    get martwa() { return this.B.dead; }
    zwolnij() { this.stop(); this.B.zwolnij(); }
    // ob: obciążenie strony lewej i prawej 0-1; wagi: {mięsień: 0-1}; jed: wersja na jedną nogę
    ustaw(os, id, W, ob, jed) {
      const m = (this.m = model(os)), n = m.P.length / 3, D = new Float32Array(n); this.id = id; this.jed = jed; this.poza = POZY[id];
      for (const [k, w] of Object.entries(W)) for (let i = 0; i < n; i++) { const q = m.P[i * 3] >= 0 ? ob[0] : ob[1]; D[i] = Math.max(D[i], m.M[k][i] * (w === 1 ? q : q * 0.5)); }
      const c = this.opt.ciemny(), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), j = m.j, sh = j['l-shoulder'], el = j['l-elbow'];
      this.P ||= new Float32Array(m.P.length); this.mesh = { P: this.P, N: m.N, I: m.I, D, Q: m.P }; this.B.ramp = this.opt.ramp().flatMap(rgb);
      if (!this.cz) { this.cz = this.B.part({ P: this.P, N: m.N, I: m.I }, { c: [0, 0, 0, 1] }); for (const k of ['rz', 'pd']) this[k] = this.B.part(bryly([{ b: [[0, 0, 0], [1, 1, 1]] }]), { c: [0, 0, 0, 1], plain: 1 }); }
      Object.assign(this.cz, { kolor: true, c: [...rgb(c ? '#C9BCAA' : '#E6D8C6'), 1], wear: rgb(c ? '#7C8590' : '#AEB6BF'), band: [j['spine-4'][1] + 0.1, j['l-upper-leg'][1] - 1.6, sh[1] + 1.19, sh[0] + 0.12], pacha: [el[0], el[1], 0.86] }); this.rz.c = [...rgb(c ? '#77818C' : '#A9B2BB'), 1]; this.pd.c = [...rgb(c ? '#3A424B' : '#4C555F'), 1];
      const [y, p] = this.poza.cam; if (this.byl !== id) this.B.cam = { yaw: -y, pitch: p, dist: this.poza.od * (this.dal || 1), t: this.poza.sr }; this.byl = id; this.klatka(this.t);
    }
    klatka(t) {
      if (this.martwa) return; this.t = t; const q = poza(this.id, t, this.jed, this.blad); this.pkt = ustaw(this.m, q, this.P); this.mesh.N = normals(this.P, this.m.I); this.B.zmien(this.cz, this.mesh); const L = (typeof q.rz === 'function' ? q.rz(this.pkt) : q.rz || []).filter(Boolean); this.B.zmien(this.rz, bryly(L.filter((x) => !x.m)), true); this.B.zmien(this.pd, bryly(L.filter((x) => x.m)), true); this.B.draw();
    }
    // Wolno w dół, chwila, w górę: 4 sekundy na powtórzenie; na wolnym telefonie rzadsze klatki
    graj() { this.stop(); const f0 = performance.now() - (this.faza || 0); const f = (n) => { this.faza = n - f0; const x = (this.faza % 4200) / 4200; this.opt.runda?.(Math.floor(this.faza / 4200), this); const t = x < 0.32 ? smooth01(0, 0.32, x) : x < 0.42 ? 1 : 1 - smooth01(0.42, 0.92, x); const dt = n - (this.kl || n); this.kl = n; if (n - (this.ost || 0) > Math.max(30, Math.min(250, dt * 2.5))) { this.ost = n; this.klatka(t); } this.af = requestAnimationFrame(f); }; this.gra = true; this.af = requestAnimationFrame(f); }
    stop() { this.gra = false; cancelAnimationFrame(this.af); }
    gdzie(k) { return this.B.project(this.pkt[k]); }
  }
  globalThis.RUCH = { POZY, Scena, model, kroki, punkty: (os, id, t, jed, blad) => { const m = model(os); return ustaw(m, poza(id, t, jed, blad), null); } };
})();
