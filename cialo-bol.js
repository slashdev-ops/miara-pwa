// „Gdzie boli?”: sylwetka ze zbliżeniem na kolano, numery miejsc, plamy zaznaczeń i kości na życzenie.
// Wymaga cialo.js, cialo-siatka.js, cialo-rys.js i bol.js; na zewnątrz wychodzą ScenaBolu, punktyBolu i dopasujKosci.
(function () {
  const { V3, ksztalt, normals } = CIALO;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const znak = (s) => (s === 'r' ? -1 : 1); // lewa noga ma w modelu x > 0
  const NOGA = { l: 'Lewe kolano', r: 'Prawe kolano' };

  // Sylwetka neutralna: od osoby zależy tylko płeć, nigdy jej pomiary
  const WZOR = { k: { cm: 168, talia: 78, miesnie: 0.15 }, m: { cm: 180, talia: 86, miesnie: 0.15 } };
  const gotowe = {};
  const sylwetka = (sex) => (gotowe[sex] ||= ksztalt(sex, WZOR[sex]));

  // Punkt na skórze: od osi między stawami a[0] i a[1] w stronę kąta az (0 przód, 90 na zewnątrz, 180 tył);
  // miejsce z polem s to punkt na plecach na wysokości stawu
  function punktyBolu(m, s, lista) {
    const sg = znak(s), skora = Object.assign(Object.create(Bryla.prototype), { parts: [{ m }] });
    return lista.map((q) => {
      const az = (q.az * Math.PI) / 180, d = q.s ? [0, 0, -1] : [Math.sin(az) * sg, 0, Math.cos(az)];
      const c = q.s ? [0, m.j[q.s][1], 0] : V3.mix(m.j[`${s}-${q.a[0]}`], m.j[`${s}-${q.a[1]}`], q.a[2]);
      skora.only = q.s ? null : [sg, m.j['l-upper-leg'][1] + 1]; // druga noga nie zasłania
      return { id: q.id, p: skora.onSkin(c, d, 3)?.p, d };
    });
  }

  // Kości są z jednej nogi: przesunięcie według biodra, kolana i kostki, a prawa noga to odbicie
  function dopasujKosci(K, J, s) {
    const bajty = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer, q = new Int16Array(bajty(K.p)), f = new Uint16Array(bajty(K.f));
    const [B, G, S] = ['l-upper-leg', 'l-knee', 'l-ankle'].map((n) => ({ y: K.j[n][1], d: V3.sub(J[n], K.j[n]) })), P = new Float32Array(q.length);
    for (let i = 0; i < q.length; i += 3) {
      const y = q[i + 1] / K.k, [a, b] = y > G.y ? [B, G] : [G, S], u = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y))), d = V3.mix(a.d, b.d, u);
      for (let e = 0; e < 3; e++) P[i + e] = q[i + e] / K.k + d[e];
      if (s === 'r') P[i] = -P[i];
    }
    const I = s === 'r' ? f.map((_, i) => f[i - (i % 3) + [0, 2, 1][i % 3]]) : f;
    return { P, I, N: normals(P, I) };
  }

  class ScenaBolu {
    // opt: ruch() czy wolno animować, ciemny(), wybor(id) dotknięte miejsce, noga(s) dotknięte kolano, utrata()
    constructor(el, opt) {
      this.opt = opt;
      const b = (v, n) => `<button data-bolwidok="${v}">${n}</button>`;
      el.innerHTML = `<canvas role="img"></canvas><div class="bolkr" aria-hidden="true"></div><div class="bolca">${b('cala', 'Cała sylwetka')}</div><div class="bolob" role="group" aria-label="Obróć sylwetkę">${b('przod', 'Przód')}${b('bok', 'Bok')}${b('tyl', 'Tył')}</div>`;
      [this.cv, this.kr, this.ca, this.ob] = el.children;
      this.kr.innerHTML = BOL.M.map((_, i) => `<i>${i + 1}</i>`).join('');
      this.B = new Bryla(this.cv, { tap: (h) => this.dotyk(h), after: () => this.numery(), still: () => !opt.ruch(), lost: () => opt.utrata(), hot: rgb('#C23A1C') });
      this.k = null;
      this.cala = false;
    }
    static sylwetka(sex) { return sylwetka(sex); }
    get martwa() { return !!this.B.dead; }
    zwolnij() { this.B.zwolnij(); }
    get blisko() { return !!this.k.noga && !this.k.dalej && !this.cala; }

    // k: {sex, noga: ''|'l'|'r', on: ['l_tyl'], dalej: id innego źródła, kosci, obrot: id miejsca do pokazania}
    pokaz(k) {
      const p = this.k, B = this.B;
      if (B.dead) return;
      this.k = k;
      if (!p || p.sex !== k.sex) this.cialo(k.sex);
      const nowy = !p || p.sex !== k.sex, zmiana = nowy || p.noga !== k.noga || p.dalej !== k.dalej;
      const kosci = k.kosci && !!p && !p.kosci && this.cala; // kości widać tylko przy kolanie
      if (zmiana || k.obrot || kosci) this.cala = false;
      if (k.noga && (nowy || p.noga !== k.noga)) this.pkt = punktyBolu(this.m, k.noga, BOL.M);
      const cel = this.kadr(zmiana);
      if (nowy) B.cam = { ...B.cam, ...cel };
      else if (zmiana || k.obrot || kosci) B.go(cel);
      this.odswiez();
    }
    cialo(sex) {
      const m = (this.m = sylwetka(sex)), J = m.j, B = this.B;
      let lo = 1e9, hi = -1e9;
      for (let i = 1; i < m.P.length; i += 3) { lo = Math.min(lo, m.P[i]); hi = Math.max(hi, m.P[i]); }
      this.srodek = [0, (lo + hi) / 2, 0.6];
      B.parts = [];
      this.kosc = {};
      B.part(m, { c: [0, 0, 0, 1], band: [J['spine-4'][1] + 0.1, J['l-upper-leg'][1] - 1.6, J['l-shoulder'][1] + 1.19, J['l-shoulder'][0] + 0.12], pacha: [J['l-elbow'][0], J['l-elbow'][1], sex === 'm' ? 0.74 : 0.62] });
      B.cam = { yaw: -0.25, pitch: 0.03, dist: 38, t: this.srodek };
    }
    kadr(zmiana) {
      const { noga, dalej, obrot } = this.k, sg = znak(noga), kol = this.m.j[noga + '-knee'];
      if (!noga || this.cala) return { yaw: -0.25, pitch: 0.03, dist: 38, t: this.srodek };
      if (dalej) {
        const q = BOL.D.find((x) => x.id === dalej), p = punktyBolu(this.m, noga, [q])[0].p, [dist, yaw] = q.kam;
        return { dist, pitch: 0.03, yaw: yaw < 3 ? yaw * sg : yaw, t: p ? V3.mix(p, kol, dalej === 'nerwy' ? 0.5 : 0.45) : kol };
      }
      const o = { dist: 6.4, pitch: 0.05, t: V3.add(kol, [0, -0.12, 0]) }, d = obrot && this.pkt[BOL.M.findIndex((x) => x.id === obrot)]?.d;
      return d ? { ...o, yaw: -Math.atan2(d[0], d[2]) + 0.2 * sg } : zmiana ? { ...o, yaw: -0.35 * sg } : o;
    }
    // Kolory, plamy i części według wyboru; kamera zostaje
    odswiez() {
      const { noga, on, dalej, kosci } = this.k, B = this.B, J = this.m.j, bl = this.blisko, ciemny = this.opt.ciemny(), kk = bl && kosci && globalThis.KOSCI;
      const cialo = B.parts[0];
      cialo.c = [...rgb(ciemny ? '#B9AD9C' : '#E3D3BF'), kk ? 0.38 : 1];
      cialo.wear = rgb(ciemny ? '#3E6B59' : '#2A6552');
      B.only = bl ? [znak(noga), J['l-upper-leg'][1] - 0.4] : null;
      if (kk && !this.kosc[noga]) this.kosc[noga] = B.part(dopasujKosci(KOSCI, J, noga), { c: [...rgb('#F4EBD6'), 1], plain: true });
      for (const s in this.kosc) this.kosc[s].hidden = !(kk && s === noga);
      const plamy = () => on.flatMap((x) => { const s = x[0], p = punktyBolu(this.m, s, BOL.M.filter((m) => m.id === x.slice(2)))[0]?.p; return p && s === noga ? [{ p, r: 0.42 }] : []; }), kolano = (s) => ({ p: J[s + '-knee'], r: 1.25 });
      const q = dalej && BOL.D.find((x) => x.id === dalej), qp = q && punktyBolu(this.m, noga, [q])[0].p;
      B.spots = !noga ? ['l', 'r'].map(kolano) : q ? [...(qp ? [{ p: qp, r: q.r }] : []), ...(this.cala || q.kam[0] > 15 ? [kolano(noga)] : [])] : this.cala ? [...new Set(on.map((x) => x[0]))].map(kolano) : plamy();
      this.kr.hidden = !bl;
      [...this.kr.children].forEach((e, i) => e.classList.toggle('on', on.includes(noga + '_' + BOL.M[i].id)));
      this.ob.hidden = this.ca.hidden = !noga;
      this.ca.firstChild.textContent = this.cala ? 'Pokaż kolano' : 'Cała sylwetka';
      const L = noga ? BOL.M.filter((m) => on.includes(noga + '_' + m.id)).map((m) => m.n.toLowerCase()) : [];
      this.cv.setAttribute('aria-label', noga ? `${NOGA[noga]} na sylwetce. ${q ? 'Zaznaczone: ' + q.n.toLowerCase() : L.length ? 'Zaznaczone: ' + L.join(', ') : 'Nic nie zaznaczono'}.` : 'Sylwetka z zaznaczonymi kolanami. Kolano wybierzesz też przyciskami.');
      B.draw();
    }
    obroc(v) {
      if (this.B.dead || !this.k?.noga) return;
      if (v === 'cala') {
        // Z innego źródła bólu ten przycisk też pokazuje całe ciało; drugie użycie wraca do kolana
        this.cala = !this.cala;
        this.B.go(this.kadr(true));
        this.odswiez();
      } else if (v === 'przod' || v === 'bok' || v === 'tyl') this.B.go({ yaw: { przod: 0, bok: (-Math.PI / 2) * znak(this.k.noga), tyl: Math.PI }[v], pitch: 0.05 });
    }
    dotyk(h) {
      if (!h || !this.k) return;
      if (this.blisko) {
        const [d, i] = this.pkt.map((x, n) => [x.p ? V3.len(V3.sub(x.p, h.p)) : 9, n]).sort((a, b) => a[0] - b[0])[0];
        if (d < 0.75) this.opt.wybor(BOL.M[i].id);
        return;
      }
      const s = h.p[0] > 0 ? 'l' : 'r';
      if (V3.len(V3.sub(h.p, this.m.j[s + '-knee'])) > 1.9) return;
      if (this.cala && s === this.k.noga && !this.k.dalej) this.obroc('cala');
      else this.opt.noga(s);
    }
    // Numer stoi na swoim miejscu, gdy jest ono zwrócone do patrzącego i nie zasłaniają go przyciski
    numery() {
      if (!this.k || !this.blisko || !this.pkt) return;
      const w = this.cv.clientWidth, h = this.cv.clientHeight;
      this.pkt.forEach((x, i) => {
        const e = this.kr.children[i], [a, b] = x.p ? this.B.project(x.p) : [-99, -99];
        e.style.transform = `translate(${a - 13}px,${b - 13}px)`;
        e.style.visibility = this.B.facing(x.d) > 0.2 && a > 14 && a < w - 14 && b > 14 && b < h - 72 ? '' : 'hidden';
      });
    }
  }
  Object.assign(globalThis, { ScenaBolu, punktyBolu, dopasujKosci });
})();
