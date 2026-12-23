// Testy silnika kształtu (cialo.js, cialo-siatka.js, cialo-rys.js): obwody, objętość, ustawienie nóg, nazwy globalne.
// Uruchomienie: node tests/cialo.js; smoke.js woła te same testy.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), PLIKI = ['cialo-siatka.js', 'cialo.js', 'cialo-rys.js'];

function testy(check) {
  const brak = PLIKI.filter((f) => !fs.existsSync(path.join(root, f)));
  check('sylwetka 3D: są pliki silnika', !brak.length, brak.join(', '));
  if (brak.length) return;
  const box = vm.createContext({ atob }), przed = new Set(Object.keys(box));
  PLIKI.forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box, { filename: f }));
  const nowe = Object.keys(box).filter((k) => !przed.has(k)).sort().join();
  check('sylwetka 3D: jedyne nowe nazwy globalne to Bryla, CIALO i SIATKA', nowe === 'Bryla,CIALO,SIATKA'
    && ['V3', 'KS', 'nogi', 'slice'].every((n) => vm.runInContext(`typeof ${n}`, box) === 'undefined'), nowe);
  check('sylwetka 3D: siatka podaje licencję CC0', fs.readFileSync(path.join(root, 'cialo-siatka.js'), 'utf8').slice(0, 300).includes('CC0'));

  const C = box.CIALO, OB = [[66, 92], [86, 104], [104, 114]];
  const zg = (sex, cm, talia, biodra) => { try { return C.zgodny(C.ksztalt(sex, { cm, talia, biodra }), { talia, biodra }); } catch (_) { return false; } };
  check('sylwetka 3D: obwody poza zakresem modelu są rozpoznane, duże w zakresie przechodzą', zg('m', 175, 134, 134) && zg('k', 165, 128, 135)
    && ![['m', 175, 148, 140], ['k', 165, 142, 145], ['k', 165, 120, 165], ['m', 180, 186, 105]].some((x) => zg(...x)));
  for (const [sex, cm] of [['k', 168], ['m', 180]]) {
    const m = OB.map(([talia, biodra]) => C.ksztalt(sex, { cm, talia, biodra }));
    check(`sylwetka 3D (${sex}): talia i biodra zgodne z pomiarem do 0,5 cm`,
      m.every((x, i) => Math.abs(x.cm.talia - OB[i][0]) <= 0.5 && Math.abs(x.cm.biodra - OB[i][1]) <= 0.5), JSON.stringify(m.map((x) => [x.cm.talia, x.cm.biodra].map((v) => +v.toFixed(2)))));
    check(`sylwetka 3D (${sex}): siatka bez pustych liczb`, m.every((x) => x.P.every(Number.isFinite) && x.N.every(Number.isFinite)));
    const v = [80, 90, 100].map((talia) => C.ksztalt(sex, { cm, talia, biodra: 104, udo: 58 }).litry);
    check(`sylwetka 3D (${sex}): większa talia to większa objętość`, v[0] < v[1] && v[1] < v[2], v.map((x) => x.toFixed(1)).join(' < '));
    const a = C.ksztalt(sex, { cm, talia: 82 }), b = C.naLitry(sex, { cm, talia: 82 }, a.litry + 1);
    check(`sylwetka 3D (${sex}): objętość większa o litr przy tej samej talii`, Math.abs(b.litry - a.litry - 1) < 0.15 && Math.abs(b.cm.talia - 82) <= 0.5, (b.litry - a.litry).toFixed(2));
    const przerwa = (odstep) => {
      const x = C.ksztalt(sex, { cm, talia: 80, nogi: { odstep } }), y = x.j['l-knee'][1]; let q = 9, lo = 1e9, hi = -1e9;
      for (let i = 0; i < x.P.length; i += 3) { lo = Math.min(lo, x.P[i + 1]); hi = Math.max(hi, x.P[i + 1]); if (x.P[i] > 0 && Math.abs(x.P[i + 1] - y) < 0.25) q = Math.min(q, x.P[i]); }
      return q * 2 * cm / (hi - lo);
    };
    const p = [6.5, 5.5].map(przerwa);
    check(`sylwetka 3D (${sex}): przerwa między kolanami 6,5 i 5,5 cm do 0,1 cm`, Math.abs(p[0] - 6.5) <= 0.1 && Math.abs(p[1] - 5.5) <= 0.1, p.map((x) => x.toFixed(2)).join(', '));
  }
}
module.exports = testy;
if (require.main === module) {
  let zle = 0;
  testy((n, ok, info) => { if (!ok) zle++; console.log((ok ? 'OK   ' : 'BLAD ') + n + (info ? ' -> ' + info : '')); });
  process.exit(zle ? 1 : 0);
}
