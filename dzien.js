// Ekran Dzień na kaflach: plan na dziś, cztery pomiary, następny posiłek, Ochota i Przegląd tygodnia.
// Czas treningu pochodzi z Treningu (sesMin w sesja.js), więc Dzień, menu i Trening pokazują tę samą liczbę.
// Układ dotyczy dzisiejszego dnia. Pierwsze kroki, widok prosty i uzupełnianie poprzednich dni rysuje app.js.
const DZIEN = (() => {
  const NB = String.fromCharCode(160), r1 = (v) => Math.round(v * 10) / 10;
  // Nazwa ruchu z planu tygodnia: [fragment nazwy w planie, podpis, przycisk]
  const RUCH = [['marsz', 'marsz', 'Zapisz marsz'], ['pływanie', 'pływanie', 'Zapisz pływanie'], ['interwały', 'interwały', 'Zapisz interwały']];
  const BIER = { sniadanie: 'śniadanie', obiad: 'obiad', kolacja: 'kolację' }, MIAN = { sniadanie: 'śniadanie', obiad: 'obiad', kolacja: 'kolacja' };
  const STANY = [['dobrze', 'Dobrze'], ['srednio', 'Średnio'], ['mniej', 'Słabo']];
  const ID = { m_w: 'w', m_sleep: 's', m_steps: 'k' };
  // Otwarty wiersz wpisu: 'w' waga, 's' sen, 'k' kroki; tylko w pamięci
  let WPIS = '';
  // Wiersz w kaflu istnieje tylko tam, gdzie są kafle; w innych układach karta wpisów zostaje w Pomiarach dnia
  const otwarty = () => (S.lite || S.once || guideActive() || pastOn() ? '' : WPIS);
  const otworz = (id) => { WPIS = ID[id] || ''; if (WPIS) WPISY.odblokuj('wp', todayKey(), WPIS); };
  const zamknij = () => { WPIS = ''; };

  // ---------- Plan na dziś ----------
  // st: stan, t: wielki napis, o: podpis, min: minuty do zrobienia, [n, co]: przycisk i dokąd prowadzi
  function plan() {
    const k = todayKey(), ruch = ((S.days || {})[k] || []).filter(isMove), p = TR_PLAN[trWd(k)], bezPlanu = S.trPlan === false, sil = bezPlanu || trKind(p) === 'sil';
    if (S.gym.run) return { st: 'trwa', t: `${sesMin()}${NB}min`, o: 'sesja trwa', min: sesMin(), n: 'Wróć do sesji', co: 'data-tab="train"' };
    if (painAt(k)) return { st: 'bol', t: 'Pauza', o: 'wracasz, gdy ból minie', min: 0 };
    if (ruch.length) {
      const m = ruch.reduce((a, e) => a + num(e.min), 0), nazwa = ruch.length > 1 ? 'ruch łącznie' : ruch[0].gym ? 'siłownia' : String(ruch[0].label || 'trening').split(/[:,]/)[0].trim().toLowerCase();
      return { st: 'zrobiony', t: 'Zrobione', o: `${nazwa}, ${fmt(m)}${NB}min`, min: 0, n: 'Zobacz trening', co: 'data-tab="train"' };
    }
    if (trenSily() === 'nie') return { st: 'przerwa', t: 'Przerwa', o: 'odpocznij, plan poczeka', min: 0, n: 'Jednak trenuję', co: 'data-sily="nie"' };
    if (gymKneeDay()) return { st: 'kolano', t: 'Kolano', o: 'dziś sesja z programu', min: 0, n: 'Zacznij sesję', co: 'data-tab="knee"' };
    if (!sil && !trPlanMin(p)) return { st: 'wolne', t: 'Wolne', o: 'w planie jest odpoczynek', min: 0, n: 'Jednak trenuję', co: 'data-tab="train"' };
    const r = RUCH.find(([n]) => p.n.toLowerCase().includes(n)) || ['', 'ruch', 'Zapisz ruch'], g = sesKrocej(), slabo = trenSily() === 'mniej';
    const pelne = sil ? S.gym.min : trPlanMin(p), wlasny = sil && ses().min, min = sil ? sesTrwa() : Math.min(pelne, g.m, slabo ? 20 : Infinity);
    const o = sil && slabo ? 'po jednej serii' : wlasny ? (wlasny === pelne ? 'całe ciało, z twojego planu' : 'tyle czasu masz dziś')
      : min < pelne ? (slabo && min < g.m ? 'lżej, bo masz mało sił' : g.k) : sil ? (bezPlanu ? 'siłownia, całe ciało' : 'całe ciało, z twojego planu') : `${r[1]}, z twojego planu`;
    return { st: 'plan', t: `${min}${NB}min`, o, min, sil, n: sil ? 'Zacznij trening' : r[2], co: sil ? 'data-tab="train"' : 'data-nav="train#tr_dzis"' };
  }

  // ---------- Rysunki z danych ----------
  const pomiar = (f) => wpVal(f, ((S.meas || {})[todayKey()] || {})[f]);
  const LUNA = 'M14 1a13 13 0 1 0 0 26a13 13 0 1 0 0-26z';
  const RYS = {
    // Linia wagi z ostatnich ważeń; przy jednym ważeniu sama kropka
    w: () => { const q = lastKeys(30).reverse().map((x) => wpVal('w', ((S.meas || {})[x] || {}).w)).filter((x) => x != null).slice(-10), a = Math.min(...q), z = Math.max(...q), y = (v) => r1(7 + (z - v) / Math.max(0.8, z - a) * 21), x = (i) => r1(4 + i * 39 / Math.max(1, q.length - 1));
      return q.length > 1 ? `<path class="l" d="M${q.map((v, i) => `${x(i)} ${y(v)}`).join('L')}"/><circle class="p" cx="${x(q.length - 1)}" cy="${y(q.at(-1))}" r="3.6"/>` : '<path class="t" d="M4 24h40"/><circle class="p" cx="24" cy="24" r="3.6"/>'; },
    // Tarcza wypełnia się do 8 godzin snu
    s: () => { const u = Math.min(1, (pomiar('sleep') || 0) / 480), k = r1(Math.abs(1 - 2 * u) * 13); return `<g transform="translate(10 4)"><path class="c" d="${LUNA}"/>${u > 0.02 ? `<path class="j" d="M14 1a13 13 0 0 1 0 26a${k} 13 0 0 ${u > 0.5 ? 1 : 0} 0-26z"/>` : ''}</g>`; },
    // Jeden słupek to 2000 kroków
    k: () => [0, 1, 2, 3, 4].map((i) => `<rect class="${(pomiar('steps') || 0) >= (i + 1) * 2000 ? 'a' : 'c'}" x="${r1(1 + i * 9.6)}" y="${24 - i * 5}" width="7.6" height="${10 + i * 5}" rx="1.5"/>`).join(''),
    b: () => '<path class="j" d="M13 31a9 9 0 0 1-1-17.900a12 12 0 0 1 22.500-2.600a10.300 10.300 0 0 1 1.500 20.500z"/>',
  };
  // Pierścień: udział białka, tłuszczu i węglowodanów w celu dnia, a pusta część to kalorie, które zostały
  function pierscien(E, G) {
    const O = 2 * Math.PI * 15, L = [['mB', E.p * 4], ['mT', E.f * 9], ['mW', E.c * 4]], suma = L.reduce((a, [, v]) => a + v, 0), ile = G.k > 0 ? Math.min(1, E.k / G.k) : 0;
    let s = 0;
    return `<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="to" cx="18" cy="18" r="15"/><g transform="rotate(-90 18 18)">${suma > 0 ? L.map(([c, v]) => { const l = v / suma * ile * O, q = `<circle cx="18" cy="18" r="15" style="stroke:var(--${c})" stroke-dasharray="${r1(Math.max(0, l - 1))} ${r1(O)}" stroke-dashoffset="${r1(-s)}"/>`; s += l; return q; }).join('') : ''}</g></svg>`;
  }
  function kalorie() {
    const G = dayGoals(), E = dayEat(), g = Math.round(G.k), e = Math.round(E.k), over = e > g, v = fmt(over ? e : g - e);
    return `<button class="dz-k" data-today="1" aria-label="${over ? `Zjedzone ${v} z ${fmt(g)} kcal, cel dnia osiągnięty` : `Zostaje ${v} z ${fmt(g)} kcal`}. Pokaż szczegóły dnia">${pierscien(E, G)}<b>${v}</b><span>kcal ${over ? 'zjedzone' : 'zostało'}</span></button>`;
  }

  // ---------- Duży kafel ----------
  // Wpis zajmuje cały kafel: wielka liczba jest wtedy wpisywaną wartością, a kafel zachowuje wysokość
  function wpis() {
    const R = wpSpec(WPIS), k = todayKey();
    return `<div class="dz-w">${WPISY.card({ scope: 'wp', day: k, title: R.label, rows: [{ ...R, extra: undefined, copy: false }], api: { ...WP_API, gotowe } })}<button class="dz-x" data-dzw="${WPIS}" aria-label="Zamknij wpis"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  }
  function gotowe() { const k = WPIS; WPIS = ''; render(); dopFocus(`.dz-m[data-dzw="${k}"]`); }
  // Dzień z bólem głowy: ta sama treść i te same przyciski co w innych układach, bez powtarzania nagłówka
  function bol() {
    const p = painAt(todayKey()), b = (f, n, t) => `<button class="btn small${p[f] ? '' : ' ghost'}" ${n} aria-pressed="${!!p[f]}">${t}</button>`;
    return `<div class="dz-b"><p>Dziś bez celu deficytu: jedz regularnie i pij wodę.</p><div class="dz-g trzy">${b('aura', 'data-painaura="1"', 'Była aura')}${b('med', 'data-painmed="1"', 'Lek przyjęty')}<button class="btn ghost small" data-painoff="1" data-fok="#dz_glowa">Cofnij</button></div></div>`;
  }
  function panel(P) {
    if (P.st === 'bol') return bol();
    const b = (kl = '') => `<button class="btn${kl}" ${P.co}>${P.n}</button>`;
    if (P.st !== 'plan') return `<div class="dz-g jeden">${b(['przerwa', 'wolne', 'zrobiony'].includes(P.st) ? ' ghost' : '')}</div>${painAt(todayKey()) ? bol() : ''}`;
    const s = trenSily() || 'dobrze';
    return `<div class="dz-s" role="group" aria-labelledby="dz_cz"><span id="dz_cz">Czuję się</span>${STANY.map(([v, n]) => `<button data-sily="${v}" aria-pressed="${s === v}">${n}</button>`).join('')}</div><div class="dz-g">${b()}<button class="btn ghost" data-sily="nie">Dziś przerwa</button></div>`;
  }

  // ---------- Kafle ----------
  const WAR = { w: ['Waga', 'waga', () => { const v = pomiar('w'); return v == null ? '' : `${WF.w(v)}${NB}kg`; }], s: ['Sen', 'sen', () => { const v = pomiar('sleep'); return v == null ? '' : WF.sleep(v).replace(/(\d) (h|min)/g, `$1${NB}$2`); }], k: ['Kroki', 'kroki', () => { const v = pomiar('steps'); return v ? WF.k(v) : ''; }] };
  const svg = (k) => `<svg viewBox="0 0 48 36" aria-hidden="true">${RYS[k]()}</svg>`;
  function war(k) {
    const [N, n, f] = WAR[k], v = f();
    return `<button class="dz-m" data-dzw="${k}" aria-expanded="${WPIS === k}" aria-label="${N}: ${v || 'brak wpisu'}. ${v ? 'Zmień' : 'Wpisz'}">${svg(k)}<small>${n}</small><b>${v || 'wpisz'}</b></button>`;
  }
  // Identyfikator jest ten sam przed zapisem bólu i po nim, więc fokus zostaje na kaflu
  function glowa() {
    const p = painAt(todayKey());
    return `<div class="dz-o1" id="painrow"><button class="dz-m" id="dz_glowa" data-fok="#dz_glowa" ${p ? 'data-painoff="1" aria-label="Głowa: boli. Cofnij wpis"' : 'data-pain="today" aria-label="Głowa: nie boli. Zapisz ból głowy"'}>${svg('b')}<small>głowa</small><b>${p ? 'boli' : 'nie boli'}</b></button></div>`;
  }
  function posilek() {
    const P = MENU.posilki(), L = P.pory.map((p) => MIAN[p]), ile = L.length > 1 ? 'są zapisane' : 'jest zapisane';
    const o = !P.nastepny && P.zjedzone ? 'wszystkie są zapisane' : L.length ? `${L.join(' i ')} ${ile}` : 'z planu albo własny';
    return `<button class="dz-a" data-tab="meals"><svg viewBox="0 0 28 28" aria-hidden="true"><circle class="to" cx="14" cy="14" r="11"/>${L.length ? `<circle class="a" cx="14" cy="14" r="${[0, 3.4, 5.6, 7.6][Math.min(3, L.length)]}"/>` : ''}</svg><span><b>${P.nastepny ? `Zapisz ${BIER[P.nastepny]}` : 'Posiłki'}</b><small>${o}</small></span><i aria-hidden="true">›</i></button>`;
  }
  function tydzien() {
    const n = lastKeys(7).filter((x) => ((S.days || {})[x] || []).length || ['w', 'sleep', 'steps'].some((f) => num(((S.meas || {})[x] || {})[f]) > 0) || painAt(x)).length;
    return n === 7 ? 'masz wpis z każdego dnia' : n ? `masz wpisy z${NB}${n}${NB}${n === 1 ? 'dnia' : 'dni'}` : 'podsumowanie siedmiu dni';
  }
  const maly = (tab, n, o) => `<button class="dz-a maly" data-tab="${tab}"><span><b>${n}</b><small>${o}</small></span></button>`;
  function html() {
    const P = plan();
    return `<section class="dzk" id="dzk" aria-label="Plan na dziś">${dzHtml()}<div class="dz-d" id="dz_plan">${WPIS ? wpis() : `<p class="dz-t">${P.t.replace(NB, ' ')}</p><p class="dz-o">${P.o}</p>${kalorie()}<div class="dz-p">${panel(P)}</div>`}</div>`
      + `<div class="dz-4">${war('w')}${war('s')}${war('k')}${glowa()}</div><div class="dz-4">${posilek()}${maly('sos', 'Ochota', 'gdy ciągnie cię do przekąsek')}${maly('review', 'Przegląd tygodnia', tydzien())}</div></section>`;
  }

  // Dotknięcie kafla otwiera wpis w dużym kaflu, drugie go zamyka. Fokus idzie na wartość albo wraca na kafel
  function klik(d, b) {
    if (!d.dzw || !['w', 's', 'k'].includes(d.dzw)) return false;
    WPIS = WPIS === d.dzw ? '' : d.dzw;
    if (WPIS) WPISY.odblokuj('wp', todayKey(), WPIS);
    renderKeep(b);
    dopFocus(WPIS ? `#dz_plan .wp-val` : `.dz-m[data-dzw="${d.dzw}"]`);
    return true;
  }
  return { html, plan, klik, otwarty, otworz, zamknij };
})();
