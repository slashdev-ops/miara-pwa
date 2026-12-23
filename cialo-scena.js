// Scena sylwetki (23.12.2026): kształt „Teraz” i „Cel”, przejście między nimi, taśmy z obwodami, kolor zmiany albo kontur.
// Wymaga cialo.js, cialo-siatka.js i cialo-rys.js oraz cel.js; na zewnątrz wychodzi tylko Scena.
(function () {
  const { V3, UP, CIECIE, smooth01, tape, normals, baza, ksztalt, naLitry, zgodny } = CIALO;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const OBWODY = ['klatka', 'ramie', 'talia', 'biodra', 'udo'];
  const NAZWY = { klatka: 'Klatka', ramie: 'Ramię', talia: 'Talia', biodra: 'Biodra', udo: 'Udo' };
  const NA_ZEWNATRZ = 5; // stopa w modelu patrzy 5° na zewnątrz, rzepka prosto

  const mix = (a, b, u) => {
    const o = new Float32Array(a.length);
    for (let i = 0; i < o.length; i++) o[i] = a[i] + (b[i] - a[i]) * u;
    return o;
  };

  // Przekrój jako 48 punktów co równy kąt, żeby taśma mogła płynnie zmieniać długość
  function obrys(m, n) {
    const s = CIECIE[n](m), c = V3.mul(s.h.reduce((a, b) => V3.add(a, b)), 1 / s.h.length);
    const u = V3.norm(V3.cross(Math.abs(s.n[1]) > 0.9 ? [0, 0, 1] : UP, s.n)), w = V3.cross(s.n, u);
    const q = s.h.map((p) => { const d = V3.sub(p, c); return [V3.dot(d, u), V3.dot(d, w)]; }), out = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a);
      let t = 0;
      for (let j = 0; j < q.length; j++) {
        const A = q[j], C = q[(j + 1) % q.length], dx = C[0] - A[0], dy = C[1] - A[1], k = x * dy - y * dx;
        if (Math.abs(k) < 1e-9) continue;
        const tt = (A[0] * dy - A[1] * dx) / k, v = (A[0] * y - A[1] * x) / k;
        if (tt > 0 && v >= -1e-6 && v <= 1 + 1e-6) t = Math.max(t, tt);
      }
      out.push(V3.add(c, V3.add(V3.mul(u, x * t), V3.mul(w, y * t))));
    }
    return { h: out, n: s.n };
  }

  // Przyrost mięśni nigdzie nie zmniejsza ciała, a pas zostaje taki sam jak teraz
  function zachowajPas(a, b) {
    const y = a.j['spine-3'][1];
    for (let i = 0; i < b.P.length; i += 3) {
      const w = Math.exp(-(((a.P[i + 1] - y) / 1.5) ** 4)) * (1 - smooth01(2.1, 2.5, Math.abs(a.P[i])));
      let s = 0;
      for (let q = 0; q < 3; q++) { b.P[i + q] += (a.P[i + q] - b.P[i + q]) * w; s += (b.P[i + q] - a.P[i + q]) * a.N[i + q]; }
      if (s < 0) for (let q = 0; q < 3; q++) b.P[i + q] -= s * a.N[i + q];
    }
  }

  // Strzałki kierunku: wychodzą z rzepki i ze stopy, obracają się razem z nogą
  function punkty(P0, J, sx) {
    const naj = (c, f) => {
      let q = 0, d = -1e9;
      for (let i = 0; i < P0.length; i += 3) {
        if (P0[i] * sx <= 0) continue;
        const v = f(P0[i] * sx - c[0], P0[i + 1] - c[1], P0[i + 2] - c[2]);
        if (v > d) { d = v; q = i; }
      }
      return q;
    };
    const K = J['l-knee'], S = J['l-ankle'];
    const kat = (i, w, y, stopa) => ({ i, y, stopa, a0: Math.atan2(P0[i[0]] - P0[i[1]], P0[i[0] + 2] - P0[i[1] + 2]) - (w * sx * Math.PI) / 180 });
    return [
      kat([naj(K, (x, y, z) => z - 6 * Math.abs(x) - 3 * Math.abs(y)), naj(K, (x, y, z) => -z - 6 * Math.abs(x) - 3 * Math.abs(y))], 0, 0, false),
      kat([naj(S, (x, y, z) => z - 3 * Math.abs(x - 0.1)), naj(S, (x, y, z) => (y > 0.1 ? -99 : -z - 3 * Math.abs(x)))], NA_ZEWNATRZ, 0.25, true),
    ];
  }
  function strzala(P, x) {
    const g = (i) => [P[i], P[i + 1], P[i + 2]], a = g(x.i[0]), b = g(x.i[1]), an = Math.atan2(a[0] - b[0], a[2] - b[2]) - x.a0;
    const d = [Math.sin(an), 0, Math.cos(an)], s = [d[2], 0, -d[0]], o = V3.add(a, V3.add(V3.mul(d, 0.12), [0, x.y, 0]));
    const at = (l, w) => V3.add(o, V3.add(V3.mul(d, l), V3.mul(s, w)));
    const q = [at(0, -0.13), at(0, 0.13), at(1.15, 0.13), at(1.15, -0.13), at(1.15, 0.38), at(1.15, -0.38), at(1.85, 0)];
    return { P: new Float32Array(q.flat()), N: new Float32Array(q.flatMap(() => [-0.35, 0.55, 0.8])), I: new Uint16Array([0, 1, 2, 0, 2, 3, 5, 4, 6]) };
  }

  class Scena {
    // opt: ruch() czy wolno animować, ciemny() czy ciemny motyw, zmiana(u) postęp 0-1, utrata() gdy przeglądarka zabierze WebGL
    constructor(el, opt) {
      this.opt = opt;
      this.el = el;
      el.innerHTML = '<canvas role="img"></canvas><div class="celetyk" aria-hidden="true"></div><div class="celprz" aria-hidden="true" hidden></div>';
      [this.cv, this.et, this.prz] = el.children;
      this.B = new Bryla(this.cv, { after: () => this.podpisy(), still: () => !opt.ruch(), lost: () => { this.stop(); opt.utrata(); } });
      this.pamiec = new Map(); // raz policzony kształt zostaje do ponownego wyboru
      this.pier = [];
      this.strz = [];
      this.u = 1;
    }
    get martwa() { return !!this.B.dead; }
    raz(k, f) {
      if (this.pamiec.size > 16) this.pamiec.clear();
      if (!this.pamiec.has(k)) this.pamiec.set(k, f());
      return this.pamiec.get(k);
    }
    stop() { cancelAnimationFrame(this.af); this.af = 0; }
    zwolnij() { this.stop(); this.B.zwolnij(); }

    // k: {o: dane osoby, p: plan z CEL.plan, e: etap, po: część postawy, tryb: 'k' kolor | 'o' kontur, bok, bliz, opis}
    pokaz(k) {
      const klucz = JSON.stringify([k, this.opt.ciemny()]);
      if (klucz === this.klucz) return this.wynik;
      const widok = this.k && (this.k.bok !== k.bok || this.k.bliz !== k.bliz), tylkoWidok = this.k && JSON.stringify([{ ...this.k, bok: 0, bliz: 0 }]) === JSON.stringify([{ ...k, bok: 0, bliz: 0 }]) && this.ciemny === this.opt.ciemny();
      this.klucz = klucz;
      this.k = k;
      this.ciemny = this.opt.ciemny();
      if (!(widok && tylkoWidok)) this.przygotuj();
      this.cv.setAttribute('aria-label', k.opis);
      this.B.go(this.widok());
      if (!(widok && tylkoWidok)) this.graj();
      return this.wynik;
    }

    przygotuj() {
      this.stop();
      const { o, p, e } = this.k, T = CEL.teraz(o), lip = CEL.typ(o) === 'l', zm = Object.keys(p.d).length ? OBWODY : [];
      const Q = { cm: o.cm, talia: T.talia, biodra: T.biodra, udo: T.udo, ...(lip ? { ramie: T.ramie } : {}) }, osoba = JSON.stringify([o.sex, Q, CEL.typ(o)]);
      const a = this.raz('a' + osoba + JSON.stringify([p.z, p.h, p.n0]), () => ksztalt(o.sex, { ...Q, ...CEL.cechy(o), z: p.z, h: p.h, nogi: p.n0 }));
      const od = { ...a.cm, talia: T.talia, biodra: T.biodra, udo: T.udo }, cel = Object.fromEntries(Object.keys(p.d).map((n) => [n, od[n] + p.d[n]]));
      const b = this.raz('b' + osoba + JSON.stringify([p.d, p.dl, p.mi, p.n1, p.ile]), () => {
        const q = { ...Q, ...CEL.cechy(o, p.ile), ...cel };
        if (p.dl == null) return ksztalt(o.sex, { ...q, nogi: p.n1 });
        const x = naLitry(o.sex, { ...q, miesnie: p.mi || 0 }, a.litry + p.dl);
        if (p.mi && !p.d.talia) zachowajPas(a, x);
        return x;
      });
      if (!zgodny(a, T) || !zgodny(b, { ...T, ...cel })) throw new RangeError('obwody poza zakresem modelu');
      const doo = { ...b.cm, ...cel };
      this.K0 = a;
      this.K1 = b;
      this.odstep = p.n0 && p.n0.odstep ? [p.n0.odstep, p.n1.odstep] : null;
      this.roz = zm.length ? this.roznica(a, b) : null;
      this.et.innerHTML = zm.map((n) => `<div><span>${NAZWY[n]}</span><b></b></div>`).join('');
      this.el.classList.toggle('miary', !!zm.length);
      if (this.B.dead) return;
      if (this.P) this.B.parts = [this.P];
      else this.P = this.B.part({ P: a.P, N: a.N, I: a.I }, { c: [0, 0, 0, 1] });
      const ciemny = this.ciemny, j = a.j, sh = j['l-shoulder'], el = j['l-elbow'];
      this.P.c = [...rgb(ciemny ? '#B9AD9C' : '#E3D3BF'), 1];
      this.P.kolor = this.k.tryb === 'k' && !!this.roz;
      // W trybie koloru jasnoszary strój: na zielonym czerwień i błękit zmiany giną
      this.P.wear = rgb(this.P.kolor ? (ciemny ? '#8F9A95' : '#B9C4BE') : ciemny ? '#3E6B59' : '#2A6552');
      this.P.band = [j['spine-4'][1] + 0.1, j['l-upper-leg'][1] - 1.6, sh[1] + 1.19, sh[0] + 0.12];
      this.P.pacha = [el[0], el[1], (o.sex === 'm' ? 0.74 : 0.62) + Math.max(0, o.w / o.cm - 0.5) * 2.2];
      this.pier = zm.map((n) => {
        const x = { n, a: obrys(a, n), b: obrys(b, n), od: od[n], do: doo[n] };
        x.part = this.B.part(tape(x.a, 0.2), { c: [...rgb('#E9A81F'), 1], plain: true });
        return x;
      });
      this.strz = [];
      if (p.st) {
        const P0 = this.raz('s' + osoba, () => ksztalt(o.sex, { cm: o.cm, talia: o.w })).P;
        this.strz = [1, -1].flatMap((sx) => punkty(P0, j, sx));
        this.strz.forEach((x) => { x.part = this.B.part(strzala(a.P, x), { c: [...rgb(x.stopa ? '#1F63B5' : '#B8322A'), 1], plain: true }); });
      }
      this.kont = null;
      if (this.k.tryb === 'o' || e === 'po') this.kont = this.B.part({ P: a.P, N: a.N, I: a.I }, { c: [...rgb(ciemny ? '#ECAC96' : '#75341F'), 0.5], plain: true, rim: true, hidden: true });
      let lo = 1e9, hi = -1e9;
      for (let i = 1; i < a.P.length; i += 3) { lo = Math.min(lo, a.P[i]); hi = Math.max(hi, a.P[i]); }
      this.srodek = (lo + hi) / 2;
      if (!this.byl) { this.byl = true; this.B.cam = this.widok(); }
      this.wynik = { obwody: zm.map((n) => ({ n, od: od[n], do: doo[n] })), max: this.roz ? this.max : 0, mniej: !!this.roz && this.roz.some((v) => v < -0.15), wiecej: !!this.roz && this.roz.some((v) => v > 0.15) };
    }

    // Przesunięcie skóry w cm wzdłuż normalnej (minus = do środka), skalowane do największej zmiany w tym wyborze
    roznica(a, b) {
      const n = a.P.length / 3, D = new Float32Array(n), k = this.k.o.cm / baza(this.k.o.sex).H, E = a.j['l-elbow'][0] - 0.5;
      let mx = 0;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        D[i] = k * ((b.P[j] - a.P[j]) * a.N[j] + (b.P[j + 1] - a.P[j + 1]) * a.N[j + 1] + (b.P[j + 2] - a.P[j + 2]) * a.N[j + 2]);
        if (Math.abs(a.P[j]) < E) mx = Math.max(mx, Math.abs(D[i]));
      }
      this.max = mx;
      return D.map((v) => Math.max(-1, Math.min(1, v / (mx || 1))));
    }

    widok() {
      const { e, po, bok, bliz } = this.k, w = Math.max(1, 285 / (this.cv.clientWidth || 285)), n = e === 'po' && po !== 'pl', J = this.K0.j, z = bliz && (n || e !== 'po');
      return {
        yaw: bok ? -Math.PI / 2 : n ? 0 : e === 'po' ? -1.15 : -0.55,
        pitch: n && po === 'pi' && !bok ? 0.42 : 0.04,
        dist: (z ? (n ? 21 : 19.5) : 40) * (z && !n ? Math.max(1.35, w) : w), // 1,35: cała głowa w kadrze także w szerszym polu
        t: [0, !z ? this.srodek : n ? (J['l-upper-leg'][1] + J['l-ankle'][1]) / 2 - 0.3 : J['spine-4'][1] + 0.5, z && n ? 0.5 : 0.3],
      };
    }

    // u: 0 teraz, 1 cel; skad: kształt widoczny przed zmianą wyboru ({P, t})
    rysuj(u, skad) {
      this.u = u;
      if (this.B.dead) return;
      const a = skad ? skad.P : this.K0.P, b = skad ? this.K0.P : this.K1.P, t = skad ? skad.t : u;
      const m = { P: mix(a, b, t), I: this.K0.I };
      m.N = normals(m.P, m.I);
      if (this.roz) m.D = this.roz.map((v) => v * (skad ? 0 : u));
      this.teraz = m.P;
      this.B.zmien(this.P, m);
      this.strz.forEach((x) => this.B.zmien(x.part, strzala(m.P, x)));
      this.pier.forEach((x) => {
        const h = x.a.h.map((p, i) => V3.mix(p, x.b.h[i], u));
        this.B.zmien(x.part, tape({ h, n: x.a.n }, 0.2));
        x.p = V3.mul(h.reduce((c, p) => V3.add(c, p)), 1 / h.length);
      });
      if (this.kont) this.kont.hidden = u < 0.02 || !!skad;
      this.B.draw();
      this.opt.zmiana(u);
    }
    ustaw(u) { this.stop(); this.rysuj(u); }

    // Powrót do „Teraz”, krótka pauza, potem dwa szybkie przejścia: powolną zmianę oko gubi
    graj() {
      this.stop();
      if (this.B.dead) return;
      if (!this.opt.ruch()) { this.rysuj(1); return; }
      const start = this.teraz, t0 = performance.now(), W = start ? 400 : 0, STOP = 500, RUCH = 900, T = RUCH + 700, e = (x) => x * x * (3 - 2 * x);
      if (!start) this.rysuj(0);
      const f = (n) => {
        if (!this.cv.isConnected) return;
        const t = Math.max(0, n - t0); // znacznik klatki bywa wcześniejszy niż t0
        if (t < W) this.rysuj(0, { P: start, t: e(Math.max(0, t) / W) });
        else {
          const s = Math.max(0, t - W - STOP);
          this.rysuj(s < T ? e(Math.min(1, s / RUCH)) : s < T + 900 ? 1 - e(Math.min(1, (s - T) / 400)) : e(Math.min(1, (s - T - 900) / RUCH)));
        }
        if (t < W + STOP + 2 * RUCH + 1600) this.af = requestAnimationFrame(f);
      };
      this.af = requestAnimationFrame(f);
    }

    // Podpis obwodu na wysokości taśmy, bez nachodzenia na siebie; liczba między kolanami przy kolanach na zewnątrz
    podpisy() {
      if (!this.K0) return;
      this.prz.hidden = !this.odstep;
      if (this.odstep) {
        const p = this.B.project([0, this.K0.j['l-knee'][1] - 0.9, 0.5]);
        this.prz.textContent = CEL.pl(this.odstep[0] + (this.odstep[1] - this.odstep[0]) * this.u) + ' cm';
        this.prz.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-50%)`;
      }
      if (!this.pier.length || !this.pier.every((x) => x.p)) return;
      let dol = 0;
      this.pier.map((x, i) => [this.et.children[i], this.B.project(x.p)[1], x]).sort((a, b) => a[1] - b[1]).forEach(([el, y, x]) => {
        y = Math.max(y - 20, dol);
        dol = y + 42;
        el.style.transform = `translateY(${y}px)`;
        el.lastChild.textContent = CEL.pl(x.od + (x.do - x.od) * this.u) + ' cm';
      });
    }
  }
  globalThis.Scena = Scena;
})();
