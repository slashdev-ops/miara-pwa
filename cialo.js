// Sylwetka z obwodów (23.12.2026): siatka z cialo-siatka.js dopasowana do centymetrów. Czyste obliczenia bez DOM.
// Wczytywane dopiero na ekranie „Cel sylwetki” (cialoLoad w app.js); na zewnątrz wychodzi tylko CIALO.
(function () {
  const V3 = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(...a),
    norm: (a) => V3.mul(a, 1 / (Math.hypot(...a) || 1)),
    mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  };
  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;

  function normals(P, T) {
    const N = new Float32Array(P.length);
    for (let i = 0; i < T.length; i += 3) {
      const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3];
      const ux = P[b] - P[a],
        uy = P[b + 1] - P[a + 1],
        uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a],
        vy = P[c + 1] - P[a + 1],
        vz = P[c + 2] - P[a + 2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const k of [a, b, c]) for (let j = 0; j < 3; j++) N[k + j] += n[j];
    }
    for (let i = 0; i < N.length; i += 3) {
      const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
      N[i] /= l;
      N[i + 1] /= l;
      N[i + 2] /= l;
    }
    return N;
  }

  // Przekrój siatki płaszczyzną: obrys, na którym naprawdę leży napięta taśma (otoczka wypukła przekroju).
  function slice(m, c, n, reach, keep = () => true) {
    const { P, I } = m,
      u = V3.norm(V3.cross(Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], n)),
      w = V3.cross(n, u),
      pts = [];
    const at = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const strona = new Uint8Array(P.length / 3);
    for (let i = 0; i < strona.length; i++) strona[i] = (P[i * 3] - c[0]) * n[0] + (P[i * 3 + 1] - c[1]) * n[1] + (P[i * 3 + 2] - c[2]) * n[2] < 0 ? 1 : 0;
    for (let i = 0; i < I.length; i += 3) {
      // większość trójkątów leży po jednej stronie płaszczyzny: odpadają bez tworzenia tablic
      const over = strona[I[i]];
      if (over === strona[I[i + 1]] && over === strona[I[i + 2]]) continue;
      const t = [at(I[i]), at(I[i + 1]), at(I[i + 2])],
        d = t.map((p) => V3.dot(V3.sub(p, c), n));
      for (let k = 0; k < 3; k++) {
        const a = d[k],
          b = d[(k + 1) % 3];
        if (a < 0 === b < 0) continue;
        const p = V3.sub(V3.mix(t[k], t[(k + 1) % 3], a / (a - b)), c);
        if (V3.len(p) < reach && keep(V3.add(p, c))) pts.push([V3.dot(p, u), V3.dot(p, w)]);
      }
    }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (L) => {
      const h = [];
      for (const p of L) {
        while (h.length > 1) {
          const [a, b] = h.slice(-2);
          if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) h.pop();
          else break;
        }
        h.push(p);
      }
      return h.slice(0, -1);
    };
    const h = [...half(pts), ...half([...pts].reverse())];
    let len = 0;
    h.forEach((p, i) => {
      const q = h[(i + 1) % h.length];
      len += Math.hypot(p[0] - q[0], p[1] - q[1]);
    });
    return { h: h.map((p) => V3.add(c, V3.add(V3.mul(u, p[0]), V3.mul(w, p[1])))), len, n, c };
  }

  function tape(s, hgt, off = 0.06) {
    const k = s.h.length,
      P = [],
      N = [],
      I = [],
      mid = V3.mul(
        s.h.reduce((a, b) => V3.add(a, b)),
        1 / k,
      );
    s.h.forEach((p) => {
      const o = V3.norm(V3.sub(p, mid)),
        b = V3.add(p, V3.mul(o, off));
      for (const e of [-1, 1]) {
        P.push(...V3.add(b, V3.mul(s.n, (e * hgt) / 2)));
        N.push(...o);
      }
    });
    for (let i = 0; i < k; i++) {
      const a = i * 2,
        b = ((i + 1) % k) * 2;
      I.push(a, b, a + 1, b, b + 1, a + 1);
    }
    return { P: new Float32Array(P), N: new Float32Array(N), I: new Uint16Array(I) };
  }

  // Kształt z obwodów: siatka jest dopasowywana tak, żeby przekroje w talii, biodrach i udzie miały zadane centymetry.
  const KS = {};
  function baza(sex) {
    if (KS[sex]) return KS[sex];
    const s = SIATKA[sex],
      q = new Uint16Array(bytes(SIATKA.f)),
      T = [];
    for (let i = 0; i < q.length; i += 4) {
      T.push(q[i], q[i + 1], q[i + 2]);
      if (q[i + 3] !== q[i + 2]) T.push(q[i], q[i + 2], q[i + 3]);
    }
    const D = {};
    for (const k in s.d) D[k] = Float32Array.from(new Int8Array(bytes(s.d[k].p)), (v) => v / s.d[k].k);
    const P = Float32Array.from(new Int16Array(bytes(s.p)), (v) => v / s.k);
    let lo = 1e9,
      hi = -1e9;
    for (let i = 1; i < P.length; i += 3) {
      lo = Math.min(lo, P[i]);
      hi = Math.max(hi, P[i]);
    }
    return (KS[sex] = { P, D, I: new Uint16Array(T), s, H: hi - lo });
  }
  const smooth01 = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const UP = [0, 1, 0];
  // Przekroje jak przy mierzeniu taśmą: talia w połowie między żebrem a biodrem, biodra w najszerszym miejscu, udo i ramię w połowie
  const CIECIE = {
    klatka: (m) => {
      const S = m.j['l-shoulder'],
        D = V3.sub(m.j['l-elbow'], S),
        L = V3.dot(D, D); // bez ramion: punkty blisko osi ramienia odpadają
      return slice(m, [0, m.j['spine-1'][1] - 0.35, 0.2], UP, 2.3, (p) => {
        const v = V3.sub([Math.abs(p[0]), p[1], p[2]], S),
          u = V3.dot(v, D) / L;
        return !(u > 0.22 && V3.len(V3.sub(v, V3.mul(D, u))) < 0.75);
      });
    },
    talia: (m) => slice(m, [0, m.j['spine-3'][1], 0.3], UP, 2.9),
    biodra: (m) => slice(m, [0, m.j['l-upper-leg'][1] - 0.15, 0.1], UP, 2.6),
    udo: (m) => {
      const a = m.j['l-upper-leg'],
        b = m.j['l-knee'];
      return slice(m, V3.mix(a, b, 0.4), V3.norm(V3.sub(a, b)), 1.7, (p) => p[0] > 0.04);
    },
    ramie: (m) => {
      const a = m.j['l-shoulder'],
        b = m.j['l-elbow'];
      return slice(m, V3.mix(a, b, 0.5), V3.norm(V3.sub(a, b)), 1);
    },
  };
  function objetosc(P, I) {
    let v = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3,
        b = I[i + 1] * 3,
        c = I[i + 2] * 3;
      v +=
        P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) -
        P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) +
        P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
    }
    return Math.abs(v / 6);
  }
  // o: {cm: wzrost, talia, biodra?, udo?, ramie? (cm; brak = z modelu), miesnie: 0-1 (rysunek mięśni i klatka), brzuch: 0-1 (ile wystaje do przodu), lydka: pogrubienie łydek, masa: zmiana ogólnej masy modelu, z i h: przygarbienie pleców i głowy w stopniach}
  function ksztalt(sex, o) {
    const b = baza(sex),
      g = b.s.g,
      H = b.H,
      wh = o.talia / o.cm,
      mi = o.miesnie || 0;
    let k = wh > g[0] ? Math.min(3.2, (wh - g[0]) / (g.w - g[0])) : -Math.min(1.1, (g[0] - wh) / (g[0] - g.c));
    k += o.masa || 0;
    const W = k >= 0 ? b.D.w : b.D.c,
      ak = Math.abs(k),
      J = {};
    const dw = b.s.d[k >= 0 ? 'w' : 'c'].j,
      dm = b.s.d.m.j;
    for (const n in b.s.j) J[n] = b.s.j[n].map((v, i) => v + (dw[n]?.[i] || 0) * ak + (dm[n]?.[i] || 0) * mi);
    const P0 = new Float32Array(b.P.length),
      kn = b.s.j['l-knee'],
      ko = b.s.j['l-ankle'],
      dn = dw['l-knee'] || [0, 0, 0],
      dk = dw['l-ankle'] || [0, 0, 0];
    for (let i = 0; i < P0.length; i += 3) {
      // cała sylwetka zmienia się razem z masą; łydki słabiej, bo w badaniach prawie się nie zmieniają
      const y = b.P[i + 1],
        c = y < kn[1] ? 0.35 + 0.65 * smooth01(kn[1] - 0.9, kn[1], y) : 1,
        t = Math.max(0, Math.min(1, (kn[1] - y) / (kn[1] - ko[1]))),
        sx = Math.sign(b.P[i]);
      for (let a = 0; a < 3; a++) {
        const w = W[i + a],
          j = a === 1 ? w : (dn[a] + (dk[a] - dn[a]) * t) * (a ? 1 : sx);
        P0[i + a] = b.P[i + a] + (j + (w - j) * c) * ak + b.D.m[i + a] * mi;
      }
    }
    const m = { P: P0, I: b.I, j: J },
      cel = { talia: o.talia, biodra: o.biodra, udo: o.udo, ramie: o.ramie },
      f = { talia: 0, biodra: 0, udo: 0, ramie: 0 },
      S = J['l-shoulder'],
      E = J['l-elbow'],
      RD = V3.sub(E, S),
      RL = V3.dot(RD, RD);
    const yt = J['spine-3'][1],
      yb = J['l-upper-leg'][1] - 0.15,
      A = J['l-upper-leg'],
      K = J['l-knee'],
      yu = A[1] + (K[1] - A[1]) * 0.4,
      ex = J['l-elbow'][0],
      przod = sex === 'm' ? 0.3 : 0.55;
    const brz = Math.max(0, wh - 0.47) * (sex === 'm' ? 5 : 3.2) * (o.brzuch ?? 1); // przy większej talii brzuch wychodzi do przodu; obwód wyrównuje potem dopasowanie
    if (brz)
      for (let i = 0; i < P0.length; i += 3) {
        const dy = P0[i + 1] - yt + 0.1,
          z = P0[i + 2];
        if (Math.abs(P0[i]) < 2.2 && z > -0.2)
          P0[i + 2] +=
            brz *
            Math.exp(-((dy / (dy > 0 ? 1.15 : 0.8)) ** 2)) *
            smooth01(-0.2, 0.9, z) *
            (1 - 0.55 * smooth01(0.5, 1.7, Math.abs(P0[i])));
      }
    // Lipodemia: pełniejsze łydki aż do kostek, stopy bez zmian (łagodny mankiet nad kostką)
    if (o.lydka) {
      const q = J['l-knee'],
        w = J['l-ankle'];
      for (let i = 0; i < P0.length; i += 3) {
        const t = (q[1] - P0[i + 1]) / (q[1] - w[1]);
        if (t < -0.25 || t > 1) continue;
        const e = 1 + o.lydka * smooth01(-0.25, 0.2, t) * (1 - smooth01(0.86, 1, t)) * (1 + 0.6 * smooth01(0.45, 0.85, t)),
          sx = Math.sign(P0[i]),
          cx = (q[0] + (w[0] - q[0]) * t) * sx,
          cz = q[2] + (w[2] - q[2]) * t;
        P0[i] = cx + (P0[i] - cx) * e;
        P0[i + 2] = cz + (P0[i + 2] - cz) * e;
      }
    }
    const mierz = (n) => (CIECIE[n](m).len / H) * o.cm;
    for (let krok = 0; krok < 6; krok++) {
      let zle = 0;
      for (const n in cel)
        if (cel[n]) {
          const r = cel[n] / mierz(n) - 1;
          f[n] += r * (n === 'talia' ? 1.35 : 1);
          zle = Math.max(zle, Math.abs(r));
        }
      if (zle < 0.003) break;
      const P = (m.P = new Float32Array(P0));
      for (let i = 0; i < P.length; i += 3) {
        let x = P[i],
          y = P[i + 1],
          z = P[i + 2];
        const ax = Math.abs(x),
          sx = Math.sign(x);
        const v = [ax - S[0], y - S[1], z - S[2]],
          u = V3.dot(v, RD) / RL,
          r = V3.len(V3.sub(v, V3.mul(RD, u)));
        if (u > 0 && u < 1.05 && r < 0.95 && ax > S[0] - 0.1) {
          const q = 1 + f.ramie * smooth01(0.05, 0.4, u) * (1 - smooth01(0.7, 1.05, u)),
            a = [S[0] + RD[0] * u, S[1] + RD[1] * u, S[2] + RD[2] * u];
          P[i] = sx * (a[0] + (ax - a[0]) * q);
          P[i + 1] = a[1] + (y - a[1]) * q;
          P[i + 2] = a[2] + (z - a[2]) * q;
          continue;
        }
        if (y > yt + 2.6 || y < K[1]) continue;
        const tul = 1 - smooth01(ex - 1.1, ex - 0.5, ax);
        if (!tul) continue;
        const gt = Math.exp(-(((y - yt + 0.15) / (y > yt ? 0.95 : 0.85)) ** 2)) * tul,
          gb = Math.exp(-(((y - yb) / 0.8) ** 2)) * tul,
          gu = Math.exp(-(((y - yu) / 0.95) ** 2)) * smooth01(A[1] + 0.1, A[1] - 0.6, y) * tul;
        const fr = f.talia < 0 ? 1 : przod + (1.25 - przod) * smooth01(-0.5, 1, z),
          s = 1 + f.biodra * gb,
          ty = f.talia * gt * fr;
        x *= s + ty;
        z = 0.1 + (z - 0.1) * (s + ty * (f.talia > 0 ? 1.25 : 1));
        if (gu) {
          const t = (y - A[1]) / (K[1] - A[1]),
            cx = (A[0] + (K[0] - A[0]) * t) * Math.sign(x),
            cz = A[2] + (K[2] - A[2]) * t,
            q = 1 + f.udo * gu;
          x = cx + (x - cx) * q;
          z = cz + (z - cz) * q;
        }
        P[i] = x;
        P[i + 2] = z;
      }
    }
    m.cm = Object.fromEntries(Object.keys(CIECIE).map((n) => [n, mierz(n)]));
    m.litry = (objetosc(m.P, m.I) * (o.cm / H) ** 3) / 1000;
    if (o.z || o.h) garb(m.P, J, ((o.z || 0) * Math.PI) / 180, ((o.h || 0) * Math.PI) / 180);
    if (o.nogi) nogi(m.P, J, o.nogi, H / o.cm);
    m.N = normals(m.P, b.I);
    return m;
  }
  // Kształt o objętości większej lub mniejszej o dl litrów: przyrost rozkłada się na całe ciało, a obwody z o zostają
  // Dopasowanie udaje się tylko w zakresie siatki; poza nim talia albo biodra odbiegają o wiele centymetrów lub powstają NaN
  const zgodny = (k, o) => Math.abs(k.cm.talia - o.talia) <= 1.5 && Math.abs(k.cm.biodra - o.biodra) <= 1.5 && k.P.every(Number.isFinite);
  function naLitry(sex, o, litry) {
    let a = 0,
      b = 0.4,
      A = ksztalt(sex, { ...o, masa: a }),
      B = ksztalt(sex, { ...o, masa: b });
    for (let i = 0; i < 3 && Math.abs(B.litry - litry) > 0.08 && Math.abs(B.litry - A.litry) > 0.01; i++) {
      const c = Math.max(-1, Math.min(1.5, b + ((litry - B.litry) * (b - a)) / (B.litry - A.litry)));
      a = b;
      A = B;
      b = c;
      B = ksztalt(sex, { ...o, masa: b });
    }
    return B;
  }
  // Ustawienie nóg. odstep: cm między kolanami przy złączonych kostkach; doSrodka: o ile cm kolana schodzą do środka; udo, skret: obrót całej nogi i skręt samej piszczeli w stopniach (plus = na zewnątrz)
  function nogi(P, J, o, cm) {
    const A = J['l-upper-leg'],
      K = J['l-knee'],
      S = J['l-ankle'],
      rad = Math.PI / 180;
    let ik = 9,
      is = 9;
    for (let i = 0; i < P.length; i += 3)
      if (P[i] > 0) {
        if (Math.abs(P[i + 1] - K[1]) < 0.25) ik = Math.min(ik, P[i]);
        if (Math.abs(P[i + 1] - S[1]) < 0.2) is = Math.min(is, P[i]);
      }
    const dk = o.odstep != null ? (o.odstep * cm) / 2 - ik : -(o.doSrodka || 0) * cm,
      ds = o.odstep != null ? 0.03 - is : 0,
      H1 = A[1] + 0.1;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2],
        ax = Math.abs(x),
        sx = Math.sign(x) || 1;
      if (y > H1 || (ax > A[0] + 1.35 && y > A[1] - 2.6)) continue; // dłonie zostają
      const u = Math.max(0, Math.min(1, (H1 - y) / (H1 - K[1]))),
        l = Math.max(0, Math.min(1, (K[1] - y) / (K[1] - S[1]))),
        e = u * u * (3 - 2 * u);
      const cx = y > K[1] ? A[0] + (K[0] - A[0]) * u : K[0] + (S[0] - K[0]) * l,
        cz = y > K[1] ? A[2] + (K[2] - A[2]) * u : K[2] + (S[2] - K[2]) * l;
      const a = ((o.udo || 0) * smooth01(0, 0.55, u) + (o.skret || 0) * l) * rad,
        c = Math.cos(a),
        s = Math.sin(a),
        vx = ax - cx,
        vz = z - cz,
        p = l ? dk + (ds - dk) * l * l * (3 - 2 * l) : dk * e;
      P[i] = sx * Math.max(ax < 0.02 ? 0 : 0.015, cx + vx * c + vz * s + p);
      P[i + 2] = cz + vz * c - vx * s;
    }
  }
  function garb(P, J, z, h) {
    // zgięcie górnej części pleców do przodu, barki za nim, głowa wysunięta i podniesiona
    const y0 = J['spine-2'][1] - 0.2,
      y1 = J['spine-1'][1] + 0.5,
      L = y1 - y0,
      ys = J['l-shoulder'][1],
      N = 24,
      A = [];
    let y = y0,
      zz = 0;
    for (let i = 0; i <= N; i++) {
      const t = (z * i) / N;
      A.push([y, zz, t]);
      y += (Math.cos(t) * L) / N;
      zz += (Math.sin(t) * L) / N;
    }
    const at = (v) => {
      const u = Math.max(0, Math.min(1, (v - y0) / L)) * N,
        i = Math.min(N - 1, Math.floor(u)),
        f = u - i;
      return A[i].map((c, k) => c + (A[i + 1][k] - c) * f);
    };
    const yn = J.neck[1] - 0.1,
      zp = 0.05,
      sh = at(ys);
    const move = (x, v, d) => {
      let c = at(v),
        over = v > y1 ? v - y1 : v < y0 ? v - y0 : 0,
        t = c[2];
      if (v < y0) t = 0;
      let p = [c[0] + over * Math.cos(t) - (d - zp) * Math.sin(t), c[1] + over * Math.sin(t) + (d - zp) * Math.cos(t) + zp];
      const arm = smooth01(1.25, 2.1, Math.abs(x)); // ręka jedzie za barkiem i dalej zwisa
      if (arm) {
        const q = [sh[0] + (v - ys), sh[1] + d + 0.12 * Math.sin(z) * 4];
        p = [p[0] + (q[0] - p[0]) * arm, p[1] + (q[1] - p[1]) * arm];
      }
      return p;
    };
    const n0 = move(0, yn, zp),
      back = -(z * 0.95); // głowa wraca do poziomu wzroku, a szyja idzie do przodu
    for (let i = 0; i < P.length; i += 3) {
      let q = move(P[i], P[i + 1], P[i + 2]);
      const u = Math.abs(P[i]) < 1.3 ? smooth01(yn - 0.15, yn + 0.75, P[i + 1]) : 0;
      if (u) {
        const r = back * u,
          a = q[0] - n0[0],
          b = q[1] - n0[1];
        q = [n0[0] + a * Math.cos(r) - b * Math.sin(r), n0[1] + a * Math.sin(r) + b * Math.cos(r) + Math.sin(h) * u];
      }
      P[i + 1] = q[0];
      P[i + 2] = q[1];
    }
  }

  globalThis.CIALO = { V3, UP, CIECIE, smooth01, slice, tape, normals, baza, objetosc, ksztalt, naLitry, zgodny, nogi };
})();
