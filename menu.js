// Dolne menu: pięć miejsc, a pod nazwami krótkie dopiski z danych na dziś. Bieżące miejsce jest kaflem w kolorze ekranu.
// Przyciski powstają raz, potem zmienia się tylko ich treść, więc fokus zostaje na miejscu. Dane czyta z app.js dopiero przy rysowaniu.
// Ustawienia: mKm plan i wpisy, mKcal kalorie, mWaga, mTalia, mZyw ikony z danych, mZaw także zrobione.
const MENU = (() => {
  const PORY = ['sniadanie', 'obiad', 'kolacja'], PORA = { sniadanie: 'śniadanie', obiad: 'obiad', kolacja: 'kolacja' }, PROMIENI = 7, RUCH = [['marsz', 'marsz'], ['pływanie', 'basen'], ['interwały', 'interwały']];
  // Liczby włącza osoba, bo widzi je też ktoś obok. Na telefonie węższym niż 375 px mieści się jedna, w tej kolejności
  const LICZBY = ['mKcal', 'mWaga', 'mTalia'];
  const waski = () => typeof innerWidth === 'number' && innerWidth < 375;
  const pokazuje = (k) => !!S[k] && !(waski() && LICZBY.slice(0, LICZBY.indexOf(k)).some((q) => S[q]));
  const r = (v) => Math.round(v * 10) / 10;
  const odmiana = (n, a, b, c) => (n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);

  // ---------- Dane: zawsze dzisiejsze, także gdy osoba uzupełnia wczorajszy dzień ----------
  const wpisyDnia = () => (S.days || {})[todayKey()] || [];
  const pomiary = () => (S.meas || {})[todayKey()] || {};
  function posilki() {
    const P = wpisyDnia().filter((e) => e.kind === 'm'), pora = (e) => (MEALS.find((m) => m.id === e.id) || {}).t;
    // Ta sama zasada co „polecane teraz” w Posiłkach: wpis bez pory (szybki, zamówiony) jej nie zajmuje, a po trzech posiłkach nic nie czeka.
    // Pominiętej pory menu nie wypomina: pyta o bieżącą albo następną
    const wolne = P.length >= PORY.length ? [] : PORY.filter((p) => !P.some((e) => pora(e) === p));
    return { zjedzone: P.length, pory: PORY.filter((p) => P.some((e) => pora(e) === p)), nastepny: wolne.find((p) => PORY.indexOf(p) >= PORY.indexOf(slotNow())) || '' };
  }
  function trening() {
    const T = wpisyDnia().filter(isMove), p = TR_PLAN[trWd(todayKey())], m = S.trPlan === false ? 0 : trPlanMin(p);
    if (T.length) return { zrobiony: true, min: T.reduce((a, e) => a + num(e.min), 0) };
    // W dzień siłowni obowiązuje długość sesji, którą osoba wybrała w Treningu. W inny dzień dopisek nazywa ruch, bo ekran otwiera się na siłowni
    const sil = trKind(p) === 'sil';
    const D = !m || S.lite ? null : DZIEN.plan();
    if (D && D.st === 'przerwa') return { zrobiony: false, przerwa: true, min: 0, co: '', sil };
    return { zrobiony: false, min: D && D.min ? D.min : m, co: sil ? 'siłownia' : RUCH.find(([n]) => p.n.toLowerCase().includes(n))?.[1] || '', sil };
  }
  const wpisow = () => wpisyDnia().length + ['w', 'sleep', 'steps'].filter((k) => num(pomiary()[k]) > 0).length + (painAt(todayKey()) ? 1 : 0);
  const zostaloKcal = () => (pastOn() ? 0 : Math.round(dayGoals().k) - Math.round(dayEat().k));
  const ostatni = (k) => num(pomiary()[k]) || num((lastMeasK(k, todayKey()) || [])[1]);

  // ---------- Ikony: kontur, a wypełnienie znaczy „zapisane” ----------
  const TALERZE = [[[8.5, 16]], [[8.5, 16], [4.2, 12]], [[9.1, 16], [4.8, 12], [1.2, 7]], [[10.4, 17], [7, 13.5], [3.6, 10], [.2, 6.5]]];
  const sztanga = (n) => `<path class="k" d="M1.5 14h25"/>${n ? TALERZE[n - 1].map(([x, h], i) => [x, 28 - x].map((q) => `<path class="ta" style="--i:${i}" d="M${r(q)} ${r(14 - h / 2)}v${h}" stroke-width="${[3.4, 3, 2.6, 2.2][n - 1]}"/>`).join('')).join('') : '<path class="k" d="M8 11v6M20 11v6"/>'}`;
  const talerz = (n) => `<circle class="k" cx="14" cy="14" r="8.8"/>${n ? `<circle class="luk" cx="14" cy="14" r="${[0, 2.8, 4.5, 6.1][Math.min(3, n)]}"/>` : ''}<path class="k" d="M-1.5 4.5v5.5a2 2 0 0 0 4 0V4.5M.5 11.5v12M27.5 23.5v-19c-2.2 1.5-3 4-3 8.5h3"/>`;
  const slonce = (n) => `<path class="k" d="M8 20.5a6 6 0 0 1 12 0M2 25h24"/>${Array.from({ length: Math.min(PROMIENI, n) }, (_, i) => { const a = Math.PI * (1 - (i + 1) / (Math.min(PROMIENI, n) + 1)), p = (q) => `${r(14 + q * Math.cos(a))} ${r(20.5 - q * Math.sin(a))}`; return `<path class="k pr" style="--i:${i}" d="M${p(10)}L${p(13.5)}"/>`; }).join('')}`;
  const osoba = '<circle class="k" cx="14" cy="8.2" r="4.4"/><path class="k" d="M4.5 24.8c0-5.4 3.7-8 9.5-8s9.5 2.6 9.5 8z"/>';
  const ZROBIONE = '<g class="ok" transform="translate(36 20.5)"><circle r="6.8"/><path d="M-3.1.3l2.2 2.2 4-4.5"/></g>';
  const ileTalerzy = (min) => (!min ? 0 : min >= 60 ? 4 : min >= 45 ? 3 : min >= 30 ? 2 : 1);

  // ---------- Opis menu: z niego powstaje i pierwsze rysowanie, i każda zmiana ----------
  // Dopisek: [tekst, dla czytnika, czy widać bez „Pokazuj też zrobione”]
  function opis() {
    const bezDopiskow = !!(S.lite || S.focus || painAt(todayKey())), P = posilki(), T = trening(), n = wpisow(), zyw = S.mZyw !== false, km = S.mKm !== false;
    const kcal = pokazuje('mKcal') ? zostaloKcal() : 0, waga = pokazuje('mWaga') ? ostatni('w') : 0, talia = pokazuje('mTalia') ? ostatni('waist') : 0, wpisy = `${n} ${odmiana(n, 'wpis', 'wpisy', 'wpisów')}`, wPlanie = ['w planie', T.co && `${T.co},`, T.min, 'min'].filter(Boolean).join(' ');
    const DOP = {
      meals: kcal > 0 ? [`zostało ${fmt(kcal)} kcal`, `zostało ${fmt(kcal)} kcal`, true] : !km ? null : P.nastepny ? [PORA[P.nastepny], `następny posiłek: ${PORA[P.nastepny]}`, true] : P.zjedzone ? ['zapisane', 'posiłki zapisane', false] : null,
      train: !km ? null : T.przerwa ? ['przerwa', 'dziś przerwa', true] : T.zrobiony ? ['zrobiony', `zrobiony, ${T.min} min`, false] : T.min ? [T.sil || !T.co ? `${T.min} min` : T.co, wPlanie, true] : null,
      day: waga ? [`waga ${fmt1(waga)} kg`, `waga ${fmt1(waga)} kg`, true] : km && n ? [wpisy, wpisy, false] : null,
      ja: talia ? [`talia ${fmt1(talia)} cm`, `talia ${fmt1(talia)} cm`, true] : null,
    };
    // Czytnik słyszy to, co widać: dopisek, a bez niego znaczenie ikony
    const IKONA = { meals: P.zjedzone ? `${P.zjedzone} ${odmiana(P.zjedzone, 'posiłek zapisany', 'posiłki zapisane', 'posiłków zapisanych')}` : '', train: T.przerwa ? 'dziś przerwa' : T.zrobiony ? `zrobiony, ${T.min} min` : T.min ? wPlanie : '', day: n ? wpisy : '', ja: '' };
    const RYS = { meals: zyw ? talerz(P.zjedzone) + (P.zjedzone && !P.nastepny ? ZROBIONE : '') : talerz(1), train: zyw ? sztanga(ileTalerzy(T.min)) + (T.zrobiony ? ZROBIONE : '') : sztanga(2), day: slonce(zyw ? n : PROMIENI), ja: osoba };
    const ja = S.jaTab === 'set' ? 'set' : 'health', tu = (k) => (k === 'ja' ? JA.includes(S.tab) : S.tab === k);
    return [['meals', 'meals', 'Posiłki', 'Posiłki'], ['train', 'train', 'Trening', 'Trening'], null, ['day', 'day', 'Mój dzień', 'Dzień'], ['ja', ja, 'Ja: Zdrowie i Ustawienia', 'Ja']].map((w) => {
      if (!w) return { dodaj: true };
      const [k, tab, nazwa, podpis] = w, d = !bezDopiskow && DOP[k] && (DOP[k][2] || S.mZaw) ? DOP[k] : null;
      return { k, tab, podpis, dopisek: d ? d[0] : '', nazwa: [nazwa, ...new Set([d && d[1], zyw && IKONA[k]].filter(Boolean))].join(', '), ikona: RYS[k], tu: tu(k) };
    });
  }

  const SVG = (k, w) => `<svg class="${k}" viewBox="0 0 28 28" fill="none" aria-hidden="true">${w}</svg>`;
  const html = (M) => `<span class="kaf" aria-hidden="true"></span>${M.map((m) => (m.dodaj
    ? `<button class="add${SHEET ? ' on' : ''}" data-addsheet="1" aria-label="Dodaj wpis" aria-haspopup="dialog" aria-expanded="${SHEET}"><i>${SVG('plus', '<path d="M14 5v18M5 14h18"/>')}</i><span class="l">Dodaj</span></button>`
    : `<button class="${m.tu ? 'on' : ''}" data-m="${m.k}" data-tab="${m.tab}" aria-label="${m.nazwa}"${m.tu ? ' aria-current="page"' : ''}>${SVG('zn', m.ikona)}<span class="l">${m.podpis}</span><b>${m.dopisek}</b></button>`)).join('')}`;

  let bylo = '';
  const atr = (e, a, v) => { if (e.getAttribute(a) !== v) e.setAttribute(a, v); };
  function zmien(nav, M) {
    for (const m of M) {
      if (m.dodaj) { const b = nav.querySelector('.add'); b.classList.toggle('on', SHEET); atr(b, 'aria-expanded', String(SHEET)); continue; }
      const b = nav.querySelector(`[data-m="${m.k}"]`), zn = b.querySelector('.zn'), d = b.querySelector('b');
      b.classList.toggle('on', m.tu); atr(b, 'data-tab', m.tab); atr(b, 'aria-label', m.nazwa);
      if (m.tu) atr(b, 'aria-current', 'page'); else b.removeAttribute('aria-current');
      if (zn.dataset.rys !== m.ikona) { zn.dataset.rys = m.ikona; zn.innerHTML = m.ikona; }
      if (d.textContent !== m.dopisek) d.textContent = m.dopisek;
    }
  }
  // Kafel stoi dokładnie pod bieżącym miejscem; po zmianie miejsca ikona ożywa jeden raz
  function ustawKafel(nav) {
    const a = nav.querySelector('[aria-current]'), k = nav.querySelector('.kaf'); nav.classList.toggle('bez', !a); if (!a) { bylo = ''; return; }
    k.style.setProperty('--x', `${a.offsetLeft}px`); k.style.setProperty('--k', `${a.offsetWidth}px`);
    if (bylo && bylo !== a.dataset.m && !silStill()) for (const e of [a, k]) { e.classList.remove('gra'); void e.offsetWidth; e.classList.add('gra'); }
    bylo = a.dataset.m;
  }
  function rysuj(nav) {
    const M = opis(), jest = typeof nav.querySelector === 'function' && nav.querySelector('.kaf');
    if (jest) zmien(nav, M); else nav.innerHTML = html(M);
    if (typeof nav.querySelector !== 'function' || !nav.dataset || !nav.querySelector('.kaf')) return;
    // Szersza kolumna i mniejsze pismo dla włączonych liczb, a na wąskim telefonie mniejsze pismo także dla „12 wpisów”
    nav.dataset.szer = M.some((m) => m.dopisek) ? LICZBY.filter(pokazuje).map((k) => k[1]).join('') || (waski() && S.mZaw ? 'Z' : '') : '';
    ustawKafel(nav);
  }

  // Ustawienia: na wąskim telefonie włączenie jednej liczby wyłącza pozostałe, bo mieści się jedna
  const POLA = [['mKm', 'Plan i wpisy', 'następny posiłek i dzisiejszy trening'], ['mKcal', 'Kalorie', 'ile zostało na dziś, zamiast nazwy posiłku'], ['mWaga', 'Waga', 'może ją zobaczyć osoba obok'], ['mTalia', 'Talia', 'może ją zobaczyć osoba obok'], ['mZaw', 'Pokazuj też zrobione', 'zapisane posiłki, zrobiony trening i liczba wpisów'], ['mZyw', 'Ikony pokazują dane', 'talerz się zapełnia, sztanga ma tyle talerzy, ile trwa trening, a słońce ma promień za każdy wpis']];
  const ustawienia = () => `<h2 id="menu_dop">Menu na dole</h2><div class="panel">${POLA.map(([k, n, o]) => `<div class="field"><label for="${k}">${n}<span class="small muted mopis">${o}</span></label><input type="checkbox" class="switch" id="${k}" data-k="${k}" ${(['mKm', 'mZyw'].includes(k) ? S[k] !== false : S[k]) ? 'checked' : ''}></div>`).join('')}</div>${waski() ? '<p class="small muted">Na tym telefonie mieści się jedna liczba: kalorie, waga albo talia.</p>' : ''}<p class="small muted">Przy bólu głowy, w widoku prostym i w Skupieniu menu pokazuje same ikony i nazwy.</p>`;
  const wlaczono = (k) => { if (waski() && LICZBY.includes(k)) LICZBY.forEach((q) => { if (q !== k) S[q] = false; }); };
  if (typeof addEventListener === 'function') addEventListener('resize', () => { const n = document.getElementById('tabs'); if (n && n.querySelector && n.querySelector('.kaf')) rysuj(n); });
  return { rysuj, opis, ustawienia, wlaczono, posilki };
})();
