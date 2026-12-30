// Sylwetka z mięśniami (24.12.2026): widok z przodu i z tyłu, kolor na wybranych partiach albo mięśniach ćwiczenia, dotknięcie wybiera partię.
// Wymaga cialo.js, cialo-siatka.js i cialo-rys.js; na zewnątrz wychodzi tylko ScenaPartii.
(function () {
  const { V3, smooth01, ksztalt } = CIALO, PARTIE = ['barki', 'klatka', 'plecy', 'ramiona', 'posladki', 'uda', 'lydki'];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), okno = (x, a, b, c, d) => smooth01(a, b, x) * (1 - smooth01(c, d, x));

  // Które wierzchołki należą do partii: z położenia stawów i kierunku skóry (nz: przód albo tył ciała)
  function maski(m) {
    const n = m.P.length / 3, M = Object.fromEntries(PARTIE.map((k) => [k, new Float32Array(n)])), J = m.j, S = J['l-shoulder'], R = V3.sub(J['l-elbow'], S), L = V3.dot(R, R);
    const hip = J['l-upper-leg'][1], kn = J['l-knee'][1], an = J['l-ankle'][1], s1 = J['spine-1'][1], s2 = J['spine-2'][1];
    for (let i = 0; i < n; i++) {
      const ax = Math.abs(m.P[i * 3]), y = m.P[i * 3 + 1], nz = m.N[i * 3 + 2], v = [ax - S[0], y - S[1], m.P[i * 3 + 2] - S[2]], u = V3.dot(v, R) / L, r = V3.len(V3.sub(v, V3.mul(R, u)));
      const ram = ax > S[0] - 0.35 && r < 1.05 && u > -0.35 && u < 1.1, reka = ram ? smooth01(-0.05, 0.15, u) : 0;
      if (ram) { M.ramiona[i] = okno(u, 0.3, 0.42, 0.85, 0.98); M.barki[i] = okno(u, -0.3, -0.12, 0.26, 0.4); }
      if ((ram && u > 0.3) || ax > S[0] + 0.5) continue;
      M.klatka[i] = okno(y, s2 + 0.5, s2 + 0.9, s1 + 0.55, s1 + 0.95) * smooth01(0.05, 0.4, nz) * (1 - reka);
      M.plecy[i] = okno(y, s2 - 0.7, s2 - 0.2, s1 + 0.7, s1 + 1.2) * smooth01(0.05, 0.4, -nz) * (1 - reka);
      M.posladki[i] = okno(y, hip - 1.1, hip - 0.7, hip + 0.75, hip + 1.15) * smooth01(0, 0.35, -nz);
      M.uda[i] = ax < 2.6 ? okno(y, kn + 0.45, kn + 0.8, hip - 1, hip - 0.5) : 0;
      M.lydki[i] = okno(y, an + 1.3, an + 1.8, kn - 0.7, kn - 0.3) * smooth01(-0.6, 0.1, -nz);
    }
    // Przód i tył ramienia oraz uda: z kierunku skóry
    for (const [k, z, s] of [['czworo', 'uda', 1], ['tyl', 'uda', -1], ['biceps', 'ramiona', 1], ['triceps', 'ramiona', -1]]) M[k] = M[z].map((v, i) => v * smooth01(-0.1, 0.35, s * m.N[i * 3 + 2]));
    M.brzuch = new Float32Array(n); for (let i = 0; i < n; i++) { const x = Math.abs(m.P[i * 3]), y = m.P[i * 3 + 1], ow = (rx, a, b) => 1 - smooth01(0.8, 1.06, Math.hypot(x / rx, (y - (a + b) / 2) / ((b - a) / 2))); if (x < 2.4) M.brzuch[i] = ow(2.1, hip - 0.2, s2 + 1.1) * smooth01(0.1, 0.5, m.N[i * 3 + 2]); M.plecy[i] *= ow(3, s2 - 1.4, s1 + 1.8); }
    return M;
  }

  class ScenaPartii {
    // opt: ciemny() czy ciemny motyw, wybor(partia) po dotknięciu (bez niego rysunek tylko pokazuje), utrata() gdy przeglądarka zabierze WebGL
    constructor(el, opt) {
      this.opt = opt;
      el.innerHTML = '<canvas role="img"></canvas><canvas role="img"></canvas><span aria-hidden="true">Przód</span><span aria-hidden="true">Tył</span>';
      this.B = [...el.querySelectorAll('canvas')].map((cv) => new Bryla(cv, { tap: (h) => this.dotkniecie(h), lost: () => opt.utrata() }));
    }
    get martwa() { return this.B.some((b) => b.dead); }
    zwolnij() { this.B.forEach((b) => b.zwolnij()); }
    dotkniecie(h) {
      if (!h || !this.opt.wybor) return;
      const P = this.K.P;
      let b = 0, d = 1e9;
      for (let i = 0; i < P.length; i += 3) { const q = (P[i] - h.p[0]) ** 2 + (P[i + 1] - h.p[1]) ** 2 + (P[i + 2] - h.p[2]) ** 2; if (q < d) { d = q; b = i / 3; } }
      const k = PARTIE.reduce((x, y) => (this.M[y][b] > this.M[x][b] ? y : x));
      if (this.M[k][b] > 0.25) this.opt.wybor(k);
    }
    // o: {sex, cm, w}; prio: lista partii albo wagi {mięsień: 0-1}, mniejsza waga to jaśniejszy kolor; opis dla czytnika ekranu
    pokaz(o, prio, opis) {
      const klucz = JSON.stringify(o);
      if (this.klucz !== klucz) {
        const K = ksztalt(o.sex, { cm: o.cm, talia: o.w, miesnie: 0.15 });
        if (!K.P.every(Number.isFinite) || Math.abs(K.cm.talia - o.w) > 1.5) throw new RangeError('obwody poza zakresem modelu');
        this.klucz = klucz; this.K = K; this.M = maski(K);
      }
      const { P, N, I, j } = this.K, D = new Float32Array(P.length / 3), sh = j['l-shoulder'], el = j['l-elbow'], c = this.opt.ciemny();
      for (const [k, w] of Array.isArray(prio) ? prio.map((x) => [x, 1]) : Object.entries(prio)) for (let i = 0; i < D.length; i++) D[i] = Math.max(D[i], w * this.M[k][i]);
      let lo = 1e9, hi = -1e9;
      for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
      this.B.forEach((b, i) => {
        const m = { P, N, I, D }, p = b.parts[0] || b.part(m, { c: [0, 0, 0, 1] });
        b.zmien(p, m);
        p.kolor = true; p.c = [...rgb(c ? '#B9AD9C' : '#E3D3BF'), 1]; p.wear = rgb(c ? '#8F9A95' : '#B9C4BE');
        p.band = [j['spine-4'][1] + 0.1, j['l-upper-leg'][1] - 1.6, sh[1] + 1.19, sh[0] + 0.12];
        p.pacha = [el[0], el[1], (o.sex === 'm' ? 0.74 : 0.62) + Math.max(0, o.w / o.cm - 0.5) * 2.2];
        b.cam = { yaw: b.byl ? b.cam.yaw : i ? Math.PI : 0, pitch: 0.03, dist: 39 * Math.max(1, 175 / (b.cv.clientWidth || 175)), t: [0, (lo + hi) / 2, 0.2] };
        b.byl = true; // obrócona palcem zostaje obrócona po wyborze partii
        b.cv.setAttribute('aria-label', `Sylwetka z ${i ? 'tyłu' : 'przodu'}. ${opis}`);
        b.draw();
      });
    }
  }
  ScenaPartii.maski = maski;
  globalThis.ScenaPartii = ScenaPartii;
})();
