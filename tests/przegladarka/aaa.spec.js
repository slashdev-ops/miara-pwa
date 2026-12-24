// Kontrola WCAG 2.1 AAA: kryteria mierzalne automatycznie na każdym ekranie, w motywie jasnym i ciemnym, przy 390 px.
// 1.4.6 kontrast tekstu 7:1 (duży 4,5:1) liczony z rzeczywistym tłem i przezroczystością; 2.5.5 cele dotyku 44x44
// (wyjątek: link w zdaniu); 2.5.3 nazwa dla czytnika zawiera widoczny podpis; 1.4.8 interlinia akapitu co najmniej 1,5;
// 3.1.4 każdy skrót z ekranu ma objaśnienie w „Skróty na tym ekranie”.
const { test, expect } = require('@playwright/test');
const { bolPelny, celGotowy } = require('./pomocnicze');

test.beforeEach(({}, info) => { test.skip(!/-jasny$/.test(info.project.name), 'szerokość i schemat ustawia sam test'); });

const VIEWS = ['day', 'meals', 'train', 'health', 'set', 'pet', 'intro', 'review', 'sos', 'mob', 'knee', 'nogi', 'bol', 'bol-nerwy', 'cel'];

async function open(page, scheme) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('strona: ' + e.message));
  await page.emulateMedia({ colorScheme: scheme });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('about:blank');
  await page.goto('/index.html#demo-start');
  await page.waitForFunction(() => typeof render === 'function' && typeof S === 'object');
  await page.evaluate(() => { SHEET = false; render(); });
  return errors;
}

const show = async (page, v) => { if (v.startsWith('bol')) return bolPelny(page, v.slice(4)); await page.evaluate((t) => { S.tab = t; render(); window.scrollTo(0, 0); document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); }, v); await celGotowy(page); };

// Pomiar w przeglądarce: zwraca listę naruszeń per kryterium
const audit = (page) => page.evaluate(() => {
  const rgba = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const v = m.map(Number); if (v.length < 4) v.push(1); return v; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
  const bgOf = (el) => { const st = []; for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c && c[3] > 0) { st.push(c); if (c[3] >= 1) break; } }
    let col = (rgba(getComputedStyle(document.body).backgroundColor) || [255, 255, 255]).slice(0, 3);
    for (let i = st.length - 1; i >= 0; i--) { const [r, g, b, a] = st[i]; col = [r * a + col[0] * (1 - a), g * a + col[1] * (1 - a), b * a + col[2] * (1 - a)]; } return col; };
  // przezroczystość elementu i przodków mnoży się z kolorem tekstu
  const alpha = (el) => { let a = 1; for (let e = el; e; e = e.parentElement) a *= +getComputedStyle(e).opacity; return a; };
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
  const lab = (e, t) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '') + ' "' + (t || e.textContent).trim().slice(0, 32) + '"';
  const norm = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const out = { contrast: [], target: [], name: [], lh: [], abbr: [] };
  const roots = [document.getElementById('main'), document.querySelector('nav')].filter(Boolean);
  for (const root of roots) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), seen = new Set();
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const el = n.parentElement; if (!n.data.trim() || !el || seen.has(el) || !vis(el) || el.closest('svg,[aria-hidden="true"]')) continue; seen.add(el);
      const s = getComputedStyle(el), fg = rgba(s.color), bg = bgOf(el), a = fg[3] * alpha(el);
      const c = ratio(fg.slice(0, 3).map((x, i) => x * a + bg[i] * (1 - a)), bg), fs = parseFloat(s.fontSize);
      const large = fs >= 24 || (+s.fontWeight >= 700 && fs >= 18.66);
      if (c < (large ? 4.5 : 7) - 0.005) out.contrast.push(lab(el, n.data) + ' ' + c.toFixed(2));
    }
    for (const p of root.querySelectorAll('p,li,dd')) {
      if (!vis(p) || p.textContent.trim().length < 60) continue;
      const s = getComputedStyle(p), lh = parseFloat(s.lineHeight) / parseFloat(s.fontSize);
      if (!(lh >= 1.495)) out.lh.push(lab(p) + ' ' + (isNaN(lh) ? 'normal' : lh.toFixed(2)));
    }
    for (const e of root.querySelectorAll('button,a[href],input,select,textarea,summary,[role="button"]')) {
      if (!vis(e) || e.closest('[aria-hidden="true"]')) continue;
      const r = e.getBoundingClientRect();
      // wyjątek 2.5.5: link w zdaniu (blok ma co najmniej 20 znaków własnego tekstu poza linkami)
      let inline = false;
      if (e.tagName === 'A') { const blk = e.parentElement; if (blk) { const c = blk.cloneNode(true); c.querySelectorAll('a').forEach((x) => x.remove()); inline = norm(c.textContent).replace(/^źródło\s*/, '').length >= 20; } }
      const boxed = e.tagName === 'INPUT' && /checkbox|radio/.test(e.type) && e.closest('label') && e.closest('label').getBoundingClientRect().height >= 44;
      if (!inline && !boxed && (r.width < 43.5 || r.height < 43.5)) out.target.push(lab(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
      // 2.5.3: widoczny podpis = pierwszy widoczny tekst (bez części ukrytych dla czytnika i bez tekstu tylko dla czytnika)
      let vt = '';
      const al = e.getAttribute('aria-label');
      if (al) { const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let t = tw.nextNode(); t; t = tw.nextNode()) { const pe = t.parentElement; if (!t.data.trim() || pe.closest('[aria-hidden="true"],.sr') || !vis(pe)) continue; vt = norm(t.data); if (vt) break; } }
      if (al && vt && /\p{L}/u.test(vt) && !norm(al).includes(vt)) out.name.push(lab(e) + ' => "' + al + '"');
    }
  }
  const main = document.getElementById('main');
  const gl = main.querySelector('.skroty'), have = new Set(gl ? [...gl.querySelectorAll('dt')].map((d) => d.textContent.trim()) : []);
  const c = main.cloneNode(true); c.querySelectorAll('.skroty,[hidden],script').forEach((x) => x.remove());
  for (const m of new Set(c.textContent.match(/\b(BMI|FFM|MET|WHtR|ECW|TBW|kcal|RPE|BMR|TDEE)\b/g) || [])) if (!have.has(m)) out.abbr.push(m);
  return out;
});

for (const scheme of ['light', 'dark']) {
  test(`AAA na każdym ekranie (${scheme}): kontrast 7:1, cele 44 px, nazwa z podpisem, interlinia 1,5, skróty objaśnione`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = await open(page, scheme);
    const bad = { contrast: [], target: [], name: [], lh: [], abbr: [] };
    for (const v of VIEWS) {
      await show(page, v);
      const r = await audit(page);
      for (const k of Object.keys(bad)) for (const x of r[k]) bad[k].push(v + ': ' + x);
    }
    for (const k of Object.keys(bad)) bad[k] = [...new Set(bad[k])];
    expect.soft(bad.contrast, '1.4.6 kontrast').toEqual([]);
    expect.soft(bad.target, '2.5.5 cele dotyku').toEqual([]);
    expect.soft(bad.name, '2.5.3 nazwa z podpisem').toEqual([]);
    expect.soft(bad.lh, '1.4.8 interlinia').toEqual([]);
    expect.soft(bad.abbr, '3.1.4 skróty').toEqual([]);
    expect(errors).toEqual([]);
  });
}
