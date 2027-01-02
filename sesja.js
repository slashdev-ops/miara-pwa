// Ekran siłowni (31.12.2026): zdanie o dzisiejszym dniu, lista ćwiczeń, tabela serii, karta ćwiczenia z modelem ruchu i dolny pasek.
// Reguły progresji są w silownia.js, układ tygodnia w partie.js, model ruchu w ruch.js (pobierany po otwarciu Treningu).
// Funkcje korzystają z globalnych pomocników app.js, które istnieją dopiero w chwili wywołania.

// Trzy punkty techniki: t opis, p miejsce na modelu, u strona, z której pochodzą
const SES_ACE = 'https://www.acefitness.org/resources/everyone/exercise-library/', SES_NASM = 'https://www.nasm.org/resource-center/exercise-library/', SES_WTG = 'https://weighttraining.guide/exercises/';
const SES_T = {
  legpress: { t: ['Plecy i pośladki płasko na oparciu', 'Cała stopa na platformie, na szerokość bioder', 'Kolano na końcu lekko ugięte, bez blokowania'], p: ['ledzwie', 'lstopa', 'lkolano'], u: SES_ACE + '154/seated-leg-press/' },
  dbohp: { t: ['Plecy na oparciu', 'Dłonie do przodu, hantle w górę razem', 'Łokcie zginaj powoli, hantle nie opadają'], p: ['klatka', 'ldlon', 'rlokiec'], u: SES_ACE + '45/seated-shoulder-press/' },
  dbrow: { t: ['Plecy proste, bez zaokrąglania', 'Hantel w stronę pępka', 'W dół powoli'], p: ['plecy', 'ldlon', 'llokiec'], u: SES_ACE + '12/bent-over-row/', ui: 'Źródło: wersja ze sztangą' },
  legcurl: { t: ['Plecy na oparciu', 'Wałek tuż nad kostką', 'Pięta w stronę pośladka, bez szarpania'], p: ['ledzwie', 'lkostka', 'lkolano'], u: SES_NASM + 'single-leg-seated-leg-curl' },
  dbbench: { t: ['Stopy na podłodze', 'Powoli do połowy klatki, bez odbijania', 'Dolne plecy bez wyginania'], p: ['lstopa', 'klatka', 'ledzwie'], u: SES_ACE + '19/chest-press/' },
  calf: { t: ['Palce na platformie', 'Kolana proste przez cały ruch', 'Wracaj powoli'], p: ['lstopa', 'lkolano', 'lkostka'], u: SES_ACE + '294/calf-raise/' },
  curl: { t: ['Tułów prosto', 'Hantle powoli do barków', 'Barki w dole, bez unoszenia'], p: ['klatka', 'ldlon', 'lbark'], u: SES_ACE + '10/hammer-curl/' },
  goblet: { t: ['Hantel przy klatce', 'Klatka w górze, bez pochylania', 'Kolana nie schodzą do środka'], p: ['ldlon', 'glowa', 'lkolano'], u: SES_NASM + 'goblet-squat' },
  lat: { t: ['Uda pod wałkiem', 'Łokcie prosto w dół', 'Bez odchylania tułowia'], p: ['lkolano', 'llokiec', 'plecy'], u: SES_ACE + '158/seated-lat-pulldown/' },
  rdl: { t: ['Biodra w tył', 'Plecy proste', 'Kolana tylko lekko ugięte'], p: ['lbiodro', 'plecy', 'lkolano'], u: SES_NASM + 'dumbbell-romanian-deadlift' },
  legext: { t: ['Uda w całości na siedzisku', 'Kolano na wysokości osi maszyny', 'Biodra nie odrywają się w górze'], p: ['lbiodro', 'lkolano', 'ledzwie'], u: SES_WTG + 'leg-extension/' },
  latraise: { t: ['Tułów lekko pochylony i nieruchomy', 'Łokcie lekko ugięte, do wysokości barków', 'Bez zamachu i opuszczania hantli'], p: ['klatka', 'llokiec', 'ldlon'], u: SES_WTG + 'lateral-raise/' },
  fly: { t: ['Plecy mocno na oparciu', 'Nadgarstki, łokcie i barki na jednej wysokości', 'Wracaj powoli, do lekkiego rozciągania klatki'], p: ['plecy', 'llokiec', 'klatka'], u: SES_WTG + 'machine-fly/' },
  hipthrust: { t: ['Plecy oparte o ławkę, nie przesuwają się', 'Stopy płasko, na szerokość barków', 'Ruch tylko w biodrach, aż do wyprostu'], p: ['plecy', 'lstopa', 'lbiodro'], u: SES_WTG + 'barbell-hip-thrust/' },
  cablerow: { t: ['Kolana prawie proste', 'Łokcie blisko ciała, uchwyt do brzucha', 'Bez bujania tułowiem'], p: ['lkolano', 'llokiec', 'plecy'], u: SES_WTG + 'seated-cable-row/' },
  bulgar: { t: ['Palce tylnej stopy na ławce', 'Klatka w górze, ciężar nad przednią nogą', 'Kolano nie ucieka do środka'], p: ['rstopa', 'klatka', 'lkolano'], u: SES_NASM + 'bulgarian-split-squat' },
  dip: { t: ['Tułów pochylony: więcej pracy dla klatki', 'Łokcie lekko na boki', 'W dół do lekkiego rozciągania barku, nie dalej'], p: ['klatka', 'llokiec', 'lbark'], u: SES_WTG + 'chest-dip/' },
  podciag: { t: ['Dłonie od siebie, kciuk wokół drążka', 'Łokcie prosto w dół', 'Broda do drążka, bez bujania'], p: ['ldlon', 'llokiec', 'glowa'], u: SES_ACE + '191/pull-ups/' },
  allah: { t: ['Dłonie przy skroniach', 'Zwija się tylko brzuch', 'Biodra stoją w miejscu'], p: ['ldlon', 'brzuch', 'lbiodro'], u: SES_WTG + 'kneeling-cable-crunch/' },
};
const SES_STR = ['Lewa', 'Prawa'], SES_BOL = { kolano: 'kolano', bark: 'bark', plecy: 'plecy' }, SES_NOGI = ['legpress', 'legcurl', 'calf'], SES_PK = [15, 30, 45, 60, 90], SES_UMIE = [[0, 'ani razu'], [3, '1 do 4 razy'], [6, '5 do 8 razy'], [10, '9 razy i więcej']];
const SES_NA = { klatka: 'klatkę', plecy: 'plecy', barki: 'barki', biceps: 'biceps', triceps: 'triceps', czworo: 'przód uda', tyl: 'tył uda', posladki: 'pośladki', lydki: 'łydki', brzuch: 'brzuch' };
const sesIk = (d) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SES_IK = { zm: sesIk('<path d="M4 8h15l-4-4M20 16H5l4 4"/>'), ok: sesIk('<path d="M5 12.5l5 5L19.5 7" stroke-width="3"/>'), wst: sesIk('<path d="M15 5l-7 7 7 7"/>'), gr: sesIk('<path d="M8 5l11 7-11 7z"/>'), pa: sesIk('<path d="M8 5v14M16 5v14" stroke-width="3"/>') };

// Odpowiedzi na dziś i wpisywane liczby tylko w pamięci i tylko tego dnia; ból nie jest nigdzie zapisywany.
// w: liczby przed odhaczeniem { „klucz|seria”: { w, r } }, zap: pytanie o zapas po ostatniej serii, py: ciężar do potwierdzenia
const SES_0 = () => ({ td: '', min: 0, bol: '', ile: 2, wyb: '', karta: '', czemu: false, kat: false, dod: [], pom: [], w: {}, zap: null, py: '', gra: true, gora: 0 });
let SES = SES_0();
function ses() { if (SES.td !== todayKey()) SES = { ...SES_0(), td: todayKey() }; return SES; }
// Reguła Miary: po krótkim śnie i przy średnim samopoczuciu sesja jest krótsza. Czas wybrany przez osobę jest ważniejszy
function sesKrocej() {
  const sen = wpVal('sleep', ((S.meas || {})[todayKey()] || {}).sleep), a = sen > 0 && sen < 300 ? 20 : sen > 0 && sen < 390 ? 30 : Infinity, b = trenSily() === 'srednio' ? 30 : Infinity;
  return a <= b ? { m: a, o: a < Infinity ? `sen trwał ${WF.sleep(sen)}` : '', k: a < Infinity ? `lżej po ${WF.sleep(sen).split(' ').join(String.fromCharCode(160))} snu` : '' } : { m: b, o: 'masz dziś mniej sił', k: 'lżej, bo masz mniej sił' };
}
const sesMin = () => ses().min || Math.min(S.gym.min, sesKrocej().m);
// Ile potrwa sesja: po jednej serii liczone z listy (7 min na początek i 2,5 min na serię, jak w GYM.naCzas)
const sesTrwa = () => (trenSily() === 'mniej' ? Math.min(sesMin(), Math.round((7 + 2.5 * gymLista().reduce((a, x) => a + x.s, 0)) / 5) * 5) : sesMin());
const sesMc = (id) => (GYM.EX[id].mc ? lastM('w') || num(S.kg) || 0 : 0);
const sesJed = (id) => (S.gym.run && S.gym.run.L.some((x) => x[0] === id) ? GYM.jed(S.gym.run, id) : !!(GYM.EX[id].jed || (GYM.EX[id].nog && (S.gym.nog || {})[id])));
const sesK = (id) => (sesJed(id) ? [0, 1] : [null]);
const sesBoli = (id) => !!ses().bol && GYM.EX[id].b === SES.bol, sesOmin = (id) => sesBoli(id) && SES.ile > 3;
const sesHold = (id) => { const r = S.gym.run; return (GYM.EX[id].legs && gymKneeHold()) || (r ? (r.h || []).includes(id) : sesBoli(id)); };
const sesNogi = (id) => (sesJed(id) ? GYM.nogi(S.gym.log, S.gym.run, id) : null);
const sesOst = (id, k) => (S.gym.log[GYM.klucz(id, k)] || []).at(-1);
// Cel ćwiczenia: podpowiedź progresji; przy masie ciała bez historii tyle powtórzeń, ile osoba umie zrobić
function sesCel(id, k, n) {
  const g = GYM.cel(S.gym.log, id, n, k, sesHold(id));
  return g.w == null && GYM.EX[id].mc ? { ...g, w: 0, aim: g.aim.map(() => Math.max(1, (S.gym.umie || {})[id] || 8)) } : g;
}
// Siła do koloru: z historii tej nogi; przy pierwszym treningu z wpisanej serii
const sesSila = (id, k) => GYM.sila(S.gym.log[GYM.klucz(id, k)], sesMc(id)) || GYM.sila(sesZrobione(id, k), sesMc(id));
const sesZrobione = (id, k) => { const Z = (((S.gym.run || {}).s || {})[GYM.klucz(id, k)] || []).filter(Boolean); return Z.length ? [{ s: Z }] : []; };
const sesPoz = (id, w, k) => GYM.poziom(w + sesMc(id), sesSila(id, k));
const sesKol = (x) => (x < 0.5 ? `color-mix(in oklab,var(--h2) ${Math.round(x * 200)}%,var(--h1))` : `color-mix(in oklab,var(--h3) ${Math.round(x * 200 - 100)}%,var(--h2))`);
const sesN = (id) => ((gymLista().find((x) => x.id === id) || {}).s || 3);
// Liczby serii i: zrobiona, wpisana albo plan. Ciężar przechodzi z poprzedniej serii, a po zmianie ciężaru także powtórzenia
function sesWart(id, i, k) {
  const x = GYM.klucz(id, k), z = (((S.gym.run || {}).s || {})[x] || [])[i];
  if (z) return { w: z[0], r: z[1], z: true };
  const g = sesCel(id, k, sesN(id)), d = ses().w[`${x}|${i}`] || {}, p = i ? sesWart(id, i - 1, k) : null, w = d.w != null ? d.w : p ? p.w : g.w == null ? 0 : g.w;
  return { w, r: d.r != null ? d.r : p && w !== g.w ? p.r : g.aim[i] || g.aim.at(-1) || 8, z: false };
}
const sesBrak = (id, v) => (!GYM.EX[id].mc && !(v.w > 0)) || !(v.r > 0);
// Dziś więcej czasu niż w planie: po 2 serie na partie, których dziś brakuje, od najrzadziej ćwiczonej w tygodniu (reguła Miary)
function sesWiecej(D, n) {
  if (!(ses().min > S.gym.min)) return [];
  const W = gymTydz().W, L = [], g = (id) => PARTIE.miesnie(id).g, zaj = new Set(D.flatMap((x) => [...g(x.id), ...(x.z ? g(x.z) : [])]));
  const C = Object.keys(GYM.EX).filter((id) => !sesBoli(id) && !(id === 'legext' && gymKneeHold()) && !(GYM.EX[id].mc && sesUmie(id) < 5) && !D.some((x) => x.id === id || x.z === id)).sort((a, b) => (W[g(a)[0]] || 0) - (W[g(b)[0]] || 0));
  for (const id of C) if (D.length + L.length < n && !g(id).some((m) => zaj.has(m))) { L.push({ id, s: 2, dd: 1 }); g(id).forEach((m) => zaj.add(m)); }
  return L;
}
// Następna seria sesji: [ćwiczenie, numer, noga]; dotknięte ćwiczenie do końca, potem kolejne z listy
function sesNast() { const r = S.gym.run, id = r ? GYM.nast(r, GYM_UI.ex || '') : ''; if (!id) return null; GYM_UI.ex = id; return [id, ...sesNastW(id)]; }
function sesNastW(id) { const n = sesNogi(id), r = S.gym.run; return r ? GYM.seria(r, id, n ? n.sl : 0) : [0, sesJed(id) ? (n ? n.sl : 0) : null]; }

// ---------- Przed sesją: jedno zdanie zamiast formularza ----------
const sesSl = (k, t) => `<button class="sl" data-swyb="${k}" aria-expanded="${ses().wyb === k}">${t}</button>`;
const sesOpc = (k, x, O) => (ses().wyb === k ? `<div class="opc" role="group">${O.map(([q, n]) => `<button data-sopc="${k}" data-v="${q}" aria-pressed="${String(x) === String(q)}">${n}</button>`).join('')}</div>` : '');
const sesOs = (id, x, lo, hi, Q, et, krok) => { const p = (q) => (q - lo) / (hi - lo) * 100; return `<div class="sslo" style="--ile:${p(x)}%"><input type="range" id="${id}" min="${lo}" max="${hi}" step="${krok}" value="${x}" aria-label="${et}">${Q.map((q) => `<span style="left:${p(q)}%" aria-hidden="true">${q}</span>`).join('')}</div>`; };
function sesZdanie() {
  const s = ses(), si = trenSily();
  return `<p class="szd" id="ses_z">Mam ${sesSl('czas', sesMin() + ' minut')}, ${sesSl('sily', si === 'srednio' ? 'czuję się średnio' : si === 'mniej' ? 'mniej siły' : si === 'nie' ? 'dziś nie dam rady' : 'jestem w formie')} i ${s.bol ? `boli mnie ${sesSl('bol', SES_BOL[s.bol])}, ${sesSl('ile', s.ile + ' na 10')}` : sesSl('bol', 'nic nie boli')}.</p>`
    + (!s.min && si !== 'nie' && sesKrocej().m < S.gym.min ? `<p class="small muted gymp">Krócej, bo ${sesKrocej().o}. Dotknij liczby minut, jeśli chcesz inaczej.</p>` : '')
    + (s.wyb === 'czas' ? sesOs('ses_min', sesMin(), 10, 90, SES_PK, 'Ile mam czasu, w minutach', 5) : '')
    + (s.wyb === 'sily' ? `<div class="opc trens" role="group">${[['dobrze', 'jestem w formie'], ['srednio', 'czuję się średnio'], ['mniej', 'mniej siły'], ['nie', 'dziś nie dam rady']].map(([k, n]) => `<button data-sily="${k}" aria-pressed="${(si || 'dobrze') === k}">${n}</button>`).join('')}</div>` : '')
    + sesOpc('bol', s.bol, [['', 'nic nie boli'], ...Object.entries(SES_BOL)]) + (s.wyb === 'ile' && s.bol ? sesOs('ses_ile', s.ile, 0, 10, [0, 3, 5, 10], 'Jak mocno boli, od 0 do 10', 1) : '')
    + (s.bol ? `<p class="gymp">${s.ile > 3 ? 'Ćwiczenia, które obciążają to miejsce, dziś pomijam.' : 'Ćwicz bez dokładania ciężaru.'} Gdy ból przekroczy 3 na 10, przerwij (granica to reguła Miary). Nowy, mocny albo powracający ból pokaż lekarzowi lub fizjoterapeucie.</p>${srcHtml(['silber07'])}` : '');
}
const sesNowe = (x) => sesK(x.id).every((k) => !sesOst(x.id, k));
function sesCzemu(L) {
  const up = L.filter((x) => sesK(x.id).some((k) => sesCel(x.id, k, x.s).up)).length, T = gymTydz(), m = trMode(), n = SES_NOGI.map((id) => [id, sesNogi(id)]).find((x) => x[1] && !x[1].rowne), start = L.every(sesNowe);
  const w = [['Cel', { redukcja: 'Redukcja. Ciężary pomagają zachować mięśnie, gdy chudniesz.', masa: 'Więcej mięśni.', utrzymanie: 'Utrzymanie siły i mięśni.' }[m]], ['Tydzień', `${S.gym.dni} dni po ${S.gym.min} min. ${gymPrio().length ? 'Więcej serii: ' + partL(gymPrio()) + '.' : 'Całe ciało po równo.'}${T.brak.length ? ' Bez minimum: ' + miesL(T.brak) + '.' : ''}`],
    ['Ciężary', start ? 'Ustali je pierwszy trening.' : `Z ostatniego treningu: ${up || 'żaden'} w górę, ${L.length - up} bez zmian.`], ...(n ? [['Nogi', `${SES_STR[n[1].sl]} słabsza: ${n[1].pr}% siły drugiej. <button class="lk" data-skarta="${n[0]}">Zobacz plan</button>`]] : []),
    ['Dziś', ses().bol ? (SES.ile > 3 ? 'Bez ćwiczeń na bolące miejsce.' : 'Bez dokładania w ćwiczeniach na bolące miejsce.') : trenSily() === 'mniej' ? `Mniej siły: po jednej serii, bez dokładania, około ${sesTrwa()} min.` : !ses().min && sesKrocej().m < S.gym.min ? `Krócej, bo ${sesKrocej().o}.` : 'Bez zmian.'], ['Zdrowie', 'Chorób i leków plan nie bierze pod uwagę. Zapytaj lekarza, czego unikać.']];
  return `<dl class="sef">${w.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
}
// Powód przy nazwie: przyrost, cel powtórzeń albo siła nóg
function sesPowod(x) {
  const id = x.id, E = GYM.EX[id], n = sesNogi(id);
  if (n) return n.rowne ? 'Nogi równe' : `${SES_STR[n.sl]} ma ${n.pr}% siły ${n.sl ? 'lewej' : 'prawej'}`;
  const g = sesCel(id, sesJed(id) ? 0 : null, x.s), o = sesOst(id, sesJed(id) ? 0 : null);
  if (!o) return E.mc ? 'Masa ciała' : 'Pierwszy raz';
  const a = E.mc ? (g.w ? `+${gymKg(g.w)}` : 'Masa ciała') : gymKg(g.w), ost = o.s.map((q) => q[1]).join(', ');
  return g.up ? `${a} ↑<span class="sr">, więcej niż ostatnio</span>, ostatnio ${ost} powt.` : g.hold || (sesHold(id) && Math.min(...o.s.map((q) => q[1])) >= 12) ? `${a}, bez dokładania przez ból` : `${a} × ${g.aim[0]}, ostatnio ${ost}`;
}
const sesMini = (id, W) => `<canvas class="smi" width="128" height="128" aria-hidden="true" data-mini="${id}" data-ob="${W.map((w, q) => Math.round(sesPoz(id, w, sesJed(id) ? q : null) * 8) / 8).join()}"></canvas>`;
const sesObc = (id, i) => sesK(id).map((k) => sesWart(id, i, k).w || (sesOst(id, k) || { s: [[0]] }).s[0][0]);
function sesWiersz(x) {
  const id = x.id, o = gymOrg(x), r = S.gym.run, E = GYM.EX[id], n = r ? sesNastW(id) : [0], wolne = !r || !sesK(id).some((k) => sesZrobione(id, k).length), otw = GYM_UI.zm === o, zm = wolne && !x.dd && !SES.dod.includes(id);
  return `<div class="scw" id="scw_${id}" data-gymex="${id}"><div class="shd"><button class="sna" data-skarta="${id}">${sesMini(id, sesObc(id, n ? n[0] : x.s - 1))}<span><b>${esc(E.n)}</b><small>${sesPowod(x)}${x.z ? ` · ${gymZm().st[o] === id ? 'Twoja zamiana' : 'zamiana na dziś'}` : ''}${x.prio ? ' · do rozbudowy' : ''}${x.dd ? ' · dodatkowo na dziś' : ''}${x.s === 1 ? ' · 1 seria' : ''}</small><span class="sr">. Jak wykonać</span></span></button>${zm ? `<button class="siko" data-gymzm="${o}" aria-label="Zamień: ${esc(E.n)}" aria-expanded="${otw}">${SES_IK.zm}</button>` : ''}</div>${otw && zm ? `<div class="szm">${gymZamHtml(x)}</div>` : ''}${r ? sesTabela(x) : ''}</div>`;
}
function sesListaHtml() {
  const r = S.gym.run;
  if (r) { const [n, w] = GYM.ile(r); return `<p class="gymgo"><button class="btn" data-gymgo="1">${n < w ? `Wróć do sesji, seria ${n + 1} z ${w}` : 'Wróć do sesji i zakończ'}</button></p>`; }
  const d = GYM.przerwa(S.gym.log, todayKey()), wita = d != null && d >= GYM.WROC ? `<p class="gymp">Dobrze Cię widzieć. Zaczynasz od sesji ${S.gym.next}, bez nadrabiania.</p>` : '';
  if (trenSily() === 'nie') return wita + sesZdanie() + trenNie();
  const L = gymLista(), n = L.reduce((a, x) => a + x.s, 0), kr = trenSily() === 'mniej';
  return wita + sesZdanie()
    + (L.length ? `<p class="gymgo"><button class="sgo" data-gymgo="1"${kr ? ' data-gymkr="1"' : ''}><span>${kr ? 'Zaczynam krótszą' : 'Zaczynam'}</span><i>${SES_IK.gr}</i></button></p>` : '<p class="gymp">Dziś nie zostało żadne ćwiczenie. Odpocznij albo dodaj inne.</p>')
    + `<div class="sw2"><span class="muted">${gymIle(L.length)}, ${partSerie(n)}</span><button class="lk" data-sczemu="1" aria-expanded="${ses().czemu}">Dlaczego tak?</button></div>${SES.czemu ? sesCzemu(L) : ''}${gymUwagi()}`
    + (L.length && L.every(sesNowe) ? '<p class="small muted gymp">Za pierwszym razem dobierz ciężar na 8 powtórzeń.</p>' : '')
    + (kr ? `<p class="small muted gymp">Jedna seria z tym samym ciężarem: na początku treningów siła od tego rośnie, później się utrzymuje. Gdy głowa jest zmęczona, robi się zwykle mniej powtórzeń.</p>${srcHtml(['zmgl26', 'mindaw24', 'spiering21'])}` : '')
    + L.map(sesWiersz).join('') + sesKatalog();
}

// ---------- Dobór ćwiczenia na dziś (reguły Miary): ból, siła na pełne powtórzenia, czas, różnica nóg, postęp ----------
const sesUmie = (id) => { const o = sesOst(id, null); return o ? Math.max(...o.s.map((x) => x[1])) : (S.gym.umie || {})[id] || 0; };
function sesOcena(id) {
  const E = GYM.EX[id], m = PARTIE.miesnie(id), L = gymLista(), w = L.some((x) => x.id === id), za = [], g = m.g[0]; let p = 0;
  if (sesOmin(id)) return { p: -9, za, nie: 'Omijam, bo boli miejsce, które to ćwiczenie obciąża' };
  if (id === 'legext' && gymKneeHold()) return { p: -9, za, nie: 'Omijam po bólu kolana' };
  if (E.mc && sesUmie(id) < 5) return { p: -5, za, nie: 'Na razie za trudne: potrzebne 5 powtórzeń z rzędu' };
  if (!w && sesBoli(id)) return { p: -3, za, nie: 'Nic nowego na bolące miejsce' };
  const nr = SES_NOGI.map((q) => GYM.nogi(S.gym.log, S.gym.run, q)).find((q) => q && !q.rowne);
  if (sesJed(id) && nr) { p += 2; za.push('Każda noga dźwiga sama, więc mocniejsza nie wyręcza słabszej'); }
  if (sesMin() <= 30 && m.g.length + m.p.length > 1) { p += 2; za.push(`Masz ${sesMin()} minut, a tu naraz pracuje: ${miesL([...m.g, ...m.p])}`); }
  if (E.eq === 'm' && trenSily() === 'mniej') { p += 2; za.push('Maszyna prowadzi ruch: dobra na słabszy dzień'); }
  if (E.mc) { p += 1.5; za.push('Masz już siłę na pełne powtórzenia'); }
  if (sesK(id).some((k) => sesOst(id, k) && sesCel(id, k, sesN(id)).up)) { p += 1; za.push(`Ostatnio 12 powtórzeń w każdej serii, więc dokładasz ${gymKg(GYM.step(id))}`); }
  const W = gymTydz().W[g], sam = !L.some((x) => x.id !== id && PARTIE.miesnie(x.id).g.includes(g));
  za.push(W ? `${sam ? 'Jedyne' : 'Kolejne'} dziś na ${SES_NA[g]} (${partSerie(W)} w tygodniu)` : `Plan nie ma innego ćwiczenia na ${SES_NA[g]}`);
  return { p, za };
}
const sesPow = (id) => { const o = sesOcena(id); return o.nie || o.za[0]; };
// Do dodania: wszystko, czego nie ma dziś na liście, najlepsze na początku
const sesInne = () => { const L = gymLista().flatMap((x) => [x.id, gymOrg(x)]); return Object.keys(GYM.EX).filter((id) => !L.includes(id)).map((id) => [id, sesOcena(id).p]).sort((a, b) => b[1] - a[1]).map((x) => x[0]); };
const sesNazwa = (id) => `${esc(GYM.EX[id].n)}${GYM.EX[id].in ? ` (${GYM.EX[id].in})` : ''}`;
function sesKatalog() {
  return `<p class="gymp"><button class="lk" data-skat="1" aria-expanded="${ses().kat}">Dodaj ćwiczenie</button></p>` + (SES.kat ? sesInne().map((id) => `<div class="shd"><button class="sna" data-skarta="${id}">${sesMini(id, [0])}<span><b>${sesNazwa(id)}</b><small>${sesPow(id)}</small></span></button></div>`).join('') : '');
}
// Powody są zwinięte po pierwszym przeczytaniu (S.seenNew.czemu), wybór zostaje w OPEN_F
function sesDlaczego(id) {
  const o = sesOcena(id), L = gymLista(), x = L.find((q) => q.id === id), Z = (x ? gymZamien(x) : PARTIE.zamienniki(id).filter((q) => !L.some((y) => y.id === q))).map((q) => [q, sesOcena(q)]).sort((a, b) => b[1].p - a[1].p), lep = Z[0] && Z[0][1].p > o.p ? Z[0][0] : '', wolne = x && !x.dd && !SES.dod.includes(id) && !sesK(id).some((k) => sesZrobione(id, k).length), mc = [id, ...Z.map((q) => q[0])].filter((q) => GYM.EX[q].mc && !sesOst(q, null));
  const t = o.nie ? 'Dziś nie to ćwiczenie' : lep ? `Lepsze dziś: ${GYM.EX[lep].n.toLowerCase()}` : 'Dlaczego to ćwiczenie dziś';
  return fold('sesdl', t, `<ul class="spo">${(o.nie ? [o.nie] : o.za.slice(0, 3)).map((q) => `<li>${q}</li>`).join('')}</ul>${mc.map((q) => `<p class="szd sma">${q === 'dip' ? 'Dipy robię' : 'Podciągam się'} ${sesSl('u_' + q, (SES_UMIE.find((u) => u[0] === ((S.gym.umie || {})[q] || 0)) || SES_UMIE[0])[1])}.</p>${sesOpc('u_' + q, (S.gym.umie || {})[q] || 0, SES_UMIE)}`).join('')}`
    + (Z.length ? `<h3>Zamiast tego</h3>${Z.map(([q, c]) => { const na = wolne && !c.nie; return `<button class="zmo" ${na ? `data-zna="${q}" data-zza="${gymOrg(x)}"` : `data-skarta="${q}"`}><b>${sesNazwa(q)}</b><span class="small muted">${c.nie || (c.za.length > 1 ? c.za[0] : 'Te same mięśnie, równie dobry wybór')}</span></button>`; }).join('')}` : '')
    + `<p class="small muted">Maszyny i wolne ciężary budują mięśnie podobnie, więc wybór zależy od Twojego czasu, bólu, siły i nóg. To reguły Miary.</p>${srcHtml(['haugen23'])}`);
}

// ---------- Trwająca sesja: tabela serii ----------
function sesPole(id, i, k, d, v) {
  const E = GYM.EX[id], n = v[d], mc = d === 'w' && E.mc;
  return `<input class="sin" data-pole="${id}|${i}|${k == null ? '' : k}|${d}" inputmode="${d === 'w' ? 'decimal' : 'numeric'}" enterkeyhint="${d === 'w' ? 'next' : 'done'}" autocomplete="off" aria-label="Seria ${i + 1}${k == null ? '' : ', ' + SES_STR[k].toLowerCase() + ' noga'}, ${d === 'w' ? (mc ? 'dodatkowe kg' : E.eq === 'd' || E.eq === 'd2' ? 'ciężar jednej hantli w kg' : 'ciężar w kg') : 'powtórzenia'}" value="${n || mc ? fmt1(n) : ''}" placeholder="?"${d === 'w' ? ` style="--k:${sesKol(sesPoz(id, v.w, k))}"` : ''}>`;
}
const sesOstTxt = (id, k, i) => { const o = sesOst(id, k), x = o && o.s[i]; return x ? (GYM.EX[id].mc && !x[0] ? `${x[1]} razy` : gymPara(x)) : ''; };
function sesTabela(x) {
  const id = x.id, r = S.gym.run, J = sesJed(id), te = sesNast(), g = sesNogi(id), E = GYM.EX[id];
  const gl = J ? `<div class="sg2 sgl"><span></span>${[0, 1].map((k) => `<span><b>${SES_STR[k]}</b> ${sesOstTxt(id, k, 0)}</span>`).join('')}</div>` : `<div class="sg1 sgl"><span></span><span>ostatnio</span><span>${E.mc ? '+ kg' : 'kg'}</span><span>powt.</span><span></span></div>`;
  const wiersz = (i) => `<div class="${J ? 'sg2' : 'sg1'}" id="sr_${id}_${i}"><span class="muted small">${i + 1}</span>${J ? '' : `<span class="muted small sost">${sesOstTxt(id, null, i) || '–'}</span>`}${sesK(id).map((k) => { const v = sesWart(id, i, k), t = te && te[0] === id && te[1] === i && te[2] === k; return `<div class="sst${v.z ? ' zr' : ''}${t ? ' te' : ''}">${sesPole(id, i, k, 'w', v)}${sesPole(id, i, k, 'r', v)}<button class="spt" data-sok="${id}|${i}|${k == null ? '' : k}" aria-pressed="${v.z}" aria-label="Seria ${i + 1}${k == null ? '' : ', ' + SES_STR[k].toLowerCase()} zrobiona">${SES_IK.ok}</button></div>`; }).join('')}</div>`;
  const ile = Math.max(x.s, ...GYM.klucze(r, id).map((q) => (r.s[q] || []).length));
  return `<div class="stb">${gl}${Array.from({ length: ile }, (_, i) => wiersz(i)).join('')}</div>${g && !g.rowne ? `<button class="spor" data-skarta="${id}" aria-label="Porównanie siły nóg">${sesPaski(g)}</button>` : ''}`;
}
const sesPaski = (g) => { const mx = Math.max(g.a, g.b); return `<span class="spas">${[g.a, g.b].map((x, k) => `<span style="--ile:${Math.round(x / mx * 1000) / 10}%"><b>${SES_STR[k]}</b><b>${Math.round(x)} kg</b></span>`).join('')}</span>`; };
function sesRunHtml() {
  const r = S.gym.run, [n, w] = GYM.ile(r), m = Math.max(0, Math.round((Date.now() - r.t0) / 6e4)), kon = !sesNast();
  return `<section class="gymrun" aria-labelledby="gym_s"><div class="stop"><button class="siko" data-gymlist="1" aria-label="Wróć do Treningu">${SES_IK.wst}</button><p><b id="gym_s">Sesja ${r.ses}</b> <span class="small muted">${m} min, ${n} z ${w}<span class="sr"> serii</span></span></p><button class="lk" data-gymend="1">Zakończ</button></div>`
    + (kon ? `<div class="gympod"><h3 id="gym_ex" tabindex="-1">Wszystkie serie zrobione</h3><p>Zakończenie zapisze trening w dniu i serie w historii.${gymWiecej()}</p></div>` : '') + gymLista().map(sesWiersz).join('') + sesKatalog()
    + (gymLista().some((x) => !GYM.EX[x.id].mc && sesNowe(x)) ? '<p class="small gymp">Na start: ciężar, z którym zrobisz 8 powtórzeń i zostaną 1-2 w zapasie.</p>' : '') + '<p class="small muted gymp">Kończ serię z 1-2 powtórzeniami w zapasie: do upadku nie trzeba.</p></section>' + sesDol();
}

// ---------- Karta ćwiczenia ----------
function sesKartaHtml(id) {
  const E = GYM.EX[id], T = SES_T[id], K = sesK(id), J = K.length > 1, r = S.gym.run, L = gymLista(), w = L.some((x) => x.id === id), n = r && w ? sesNastW(id) : null, i = n ? n[0] : 0, wolne = !K.some((k) => sesZrobione(id, k).length);
  const suwak = (k) => { const si = sesSila(id, k), v = sesWart(id, i, k), st = GYM.step(id), mx = E.mc ? 40 : si ? Math.floor(si * 1.02 / st) * st : 100, mn = E.mc ? 0 : si ? Math.min(v.w || mx, Math.ceil(si * 0.4 / st) * st) : st;
    return `<div class="sob" style="--k:${sesKol(sesPoz(id, v.w, k))}"><p class="sw2"><b>${J ? SES_STR[k] + ' ' : ''}${E.mc ? 'Dodatkowo ' : ''}<output id="ses_ow${k || 0}">${v.w || E.mc ? fmt1(v.w) : '?'}</output> kg</b><span class="small muted" id="ses_op${k || 0}">${sesProc(id, v.w, k)}</span></p><input type="range" class="szar" data-ssw="${id}|${i}|${k == null ? '' : k}" min="${mn}" max="${Math.max(mx, v.w)}" step="${st}" value="${v.w || mn}" aria-label="Ciężar${J ? ', ' + SES_STR[k].toLowerCase() + ' noga' : ''}, kg"></div>`; };
  return `<article class="ska"><div class="smod"><div id="ses_sc"><p class="small muted" role="status">Wczytuję model…</p></div>${T ? T.t.map((t, q) => `<button class="spk" data-spk="${q}" aria-label="${t}" hidden>${q + 1}</button>`).join('') : ''}<button class="siko swst" data-swst="1" aria-label="Wróć do listy">${SES_IK.wst}</button><button class="siko sgra" data-sgra="1" aria-label="${ses().gra ? 'Zatrzymaj ruch' : 'Pokaż ruch'}">${SES.gra ? SES_IK.pa : SES_IK.gr}</button></div>`
    + `<h2 class="ska_h" id="ses_h" tabindex="-1">${sesNazwa(id)}</h2><p class="small" id="mies_o">${miesOpis([id])}</p>${w ? '' : `<p><button class="swl" data-sdod="${id}">Dodaj do treningu</button></p>`}`
    + (T ? `<ol class="skr">${T.t.map((t, q) => `<li id="ses_k${q}"><b>${q + 1}</b><span>${t}</span></li>`).join('')}</ol>` : '<p class="small">Nie mam jeszcze sprawdzonych wskazówek do tego ćwiczenia. Model pokazuje sam ruch.</p>')
    + (E.nog && !E.jed ? `<p class="szd sma">Ćwiczę ${sesSl('nog', J ? 'każdą nogą osobno' : 'obiema nogami')}.</p>${sesOpc('nog', J ? 1 : 0, wolne ? [[0, 'obiema nogami'], [1, 'każdą nogą osobno']] : [])}${ses().wyb === 'nog' && !wolne ? '<p class="small">To ćwiczenie jest już zaczęte. Zmienisz to przed następną sesją.</p>' : ''}` : '')
    + K.map(suwak).join('') + (J ? `<p id="ses_rn">${sesRowno(id, i)}</p>${fold('sesrn', 'Czy noga z mniejszym ciężarem trenuje gorzej?', `<p>Nie, jeśli seria jest dla niej tak samo ciężka. W 21 badaniach mięśnie rosły podobnie przy małym i dużym ciężarze, gdy serie trwały do końca sił. Kolor na modelu liczę od siły każdej nogi, więc podobny kolor to podobny wysiłek.</p>${srcHtml(['lekko17'])}`)}` : '')
    + sesDlaczego(id) + (E.nog ? sesSilaHtml(id) : '')
    + `<div class="sw2">${T ? `<a class="lk" href="${T.u}" target="_blank" rel="noopener">${T.ui || 'Źródło techniki'}</a>` : '<span></span>'}${w && wolne && L.length > 1 ? `<button class="lk" data-spom="${id}">Pomiń dziś</button>` : ''}</div></article>${r ? sesDol() : ''}`;
}
const sesProc = (id, w, k) => { const s = sesSila(id, k); return s && (w || GYM.EX[id].mc) ? `${Math.round((w + sesMc(id)) / s * 100)}% ${k == null ? 'Twojej' : 'jej'} siły` : 'siłę policzę po pierwszej serii'; };
// Wysiłek każdej nogi względem jej własnej siły, zapas po ostatniej serii i następny krok
function sesRowno(id, i) {
  const n = sesN(id), s = [0, 1].map((k) => sesSila(id, k)); if (!s[0] || !s[1]) return 'Zrób pierwszy trening każdą nogą osobno, a porównam ich siłę.';
  const w = [0, 1].map((k) => sesWart(id, i, k).w), p = w.map((x, k) => Math.round(x / s[k] * 100)), c = [0, 1].map((k) => sesCel(id, k, n)), g = GYM.nogi(S.gym.log, S.gym.run, id), m = p[0] > p[1] ? 0 : 1, kg = (x) => `${fmt1(x)}&nbsp;kg`;
  if (Math.abs(p[0] - p[1]) > 5) return `<b>${SES_STR[m]} ma teraz ciężej:</b> ${p[m]}% swojej siły, a ${SES_STR[1 - m].toLowerCase()} ${p[1 - m]}%. Na dziś pasuje: lewa ${kg(c[0].w)}, prawa ${kg(c[1].w)}.`;
  const z = [0, 1].map((k) => { const S1 = (sesZrobione(id, k)[0] || sesOst(id, k) || { s: [] }).s.at(-1); return S1 && S1[2]; }), zt = (x) => (x === 3 ? '3 lub więcej' : x);
  if (z[0] != null && z[1] != null && Math.abs(z[0] - z[1]) > 1) { const l = z[0] > z[1] ? 0 : 1; return `<b>${SES_STR[l]} miała lżej:</b> skończyła z zapasem ${zt(z[l])}, a ${SES_STR[1 - l].toLowerCase()} ${zt(z[1 - l])}. Następnym razem zrób ${l ? 'prawą' : 'lewą'} więcej powtórzeń, do 1-2 w zapasie.`; }
  const krok = (k) => (c[k].up ? `${SES_STR[k]}: dziś już ${kg(c[k].w)}` : `${SES_STR[k]}: 12 powtórzeń, potem ${kg(Math.round((c[k].w + GYM.step(id)) * 10) / 10)}`);
  return `<b>Obie nogi mają podobnie ciężko${w[0] === w[1] ? '' : ', choć kilogramy są inne'}.</b> ${sesHold(id) ? 'Dziś bez dokładania.' : `Następny krok. ${g.rowne ? `${krok(0)}. ${krok(1)}` : `${krok(g.sl)}. ${SES_STR[1 - g.sl]} czeka na ${kg(c[1 - g.sl].w)}`}.`}`;
}
function sesSilaHtml(id) {
  const g = GYM.nogi(S.gym.log, S.gym.run, id); if (!g) return '';
  const D = [0, 1].map((k) => (S.gym.log[GYM.klucz(id, k)] || []).slice(-5).map((e) => [e.d, GYM.sila([e])])), H = D[0].filter((x) => D[1].some((y) => y[0] === x[0])).map((x) => [x[0], x[1], D[1].find((y) => y[0] === x[0])[1]]), slb = g.sl ? 'prawą' : 'lewą', ma = SES_NOGI.every((q) => (S.gym.nog || {})[q]);
  const al = H.flatMap((h) => [h[1], h[2]]), lo = Math.min(...al) - 3, hi = Math.max(...al) + 3, X = (i) => 8 + i * 290 / (H.length - 1), Y = (v) => 92 - (v - lo) / (hi - lo) * 84, li = (k) => H.map((h, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(h[k])}`).join(''), kon = (k) => Y(H.at(-1)[k]) + 5 + (Math.abs(Y(H.at(-1)[1]) - Y(H.at(-1)[2])) < 16 ? (H.at(-1)[k] >= H.at(-1)[3 - k] ? -8 : 8) : 0);
  return `<div class="ssi"><h3>${g.rowne ? 'Nogi są równe' : `${SES_STR[g.sl]} ma ${g.pr}% siły ${g.sl ? 'lewej' : 'prawej'}`}</h3>${sesPaski(g)}`
    + (H.length > 1 ? `<svg viewBox="0 0 366 100" width="100%" role="img" aria-label="Siła w ostatnich treningach. Lewa: ${H.map((h) => Math.round(h[1])).join(', ')} kg. Prawa: ${H.map((h) => Math.round(h[2])).join(', ')} kg."><path d="${li(2)}" class="sl2"/><path d="${li(1)}" class="sl1"/>${[1, 2].map((k) => `<text x="${X(H.length - 1) + 8}" y="${kon(k)}">${SES_STR[k - 1]}</text>`).join('')}</svg>` : '')
    + (g.rowne ? '' : `<h3>Jak wzmocnić ${slb}</h3><ol class="skr"><li><b>1</b><span>${SES_STR[g.sl]} zaczyna każdą serię. W badaniu młodych piłkarzy dało to lepsze wyniki skoków niż start od mocniejszej.</span></li><li><b>2</b><span>Na początek bez dodatkowych serii. Podwójna liczba dla słabszej nogi dała w tym badaniu lepszy wynik tylko w jednym z testów.</span></li><li><b>3</b><span>Osobno każdą nogą: wyciskanie (przód uda), uginanie (tył uda), wspięcia (łydka).</span></li></ol>${ma ? '<p><b>Plan włączony.</b> Te trzy ćwiczenia liczą każdą nogę osobno.</p>' : `<p><button class="swl" data-splan="1">Włącz plan na ${slb}</button></p>`}<p class="small muted">Ćwiczenie osobno pokazuje, czy słabsza noga nadąża. Szybszego wyrównania nie obiecuję: w małym badaniu (31 osób) nie wyrównywało lepiej niż ćwiczenie obiema naraz.</p><p class="small muted">Słabsza noga boli albo różnica pojawiła się nagle? Najpierw fizjoterapeuta. Siła to szacunek z serii, nie test.</p>`)
    + srcHtml(['noga21', 'nogi23']) + '</div>';
}

// ---------- Dolny pasek: bieżąca seria, przerwa albo koniec; pierścień pokazuje postęp ----------
function sesDol() { return '<div id="ses_dol"><div id="ses_zap" role="group" aria-label="Zapas powtórzeń"></div><button id="gym_done" data-sdal="1"><i id="ses_pi"></i><span><b id="ses_oa"></b><small id="ses_oc"></small></span></button><button class="btn ghost small" id="ses_30" data-przd="1" aria-label="+30 s przerwy" hidden>+30 s</button></div>'; }
function sesDolRys() {
  const b = document.getElementById('gym_done'), r = S.gym.run; if (!b || !r || !b.style || !b.style.setProperty) return;
  const n = sesNast(), t = r.p - Date.now(), [z, w] = GYM.ile(r), $ = (i) => document.getElementById(i); let a, c = '', p = z / Math.max(1, w), ik = 'ok', k = '';
  if (SES.karta) { a = 'Wróć do serii'; ik = 'wst'; } else if (SES.py) { const [id, i, q] = sesCz(SES.py); a = `Na pewno ${gymKg(sesWart(id, i, q).w)}?`; c = 'dotknij, by potwierdzić'; k = 'py'; } else if (!n) a = 'Zakończ trening';
  else if (t > 0) { a = przFmt(t); c = 'pomiń przerwę'; p = 1 - t / (r.pd * 1000); } else { const v = sesWart(...n), E = GYM.EX[n[0]]; a = E.mc && !v.w ? `${v.r} ${gymOdm(v.r, 'raz', 'razy', 'razy')}` : v.w ? `${E.mc ? '+' : ''}${gymKg(v.w)} × ${v.r}` : 'Wpisz ciężar'; c = `${n[2] == null ? E.n : SES_STR[n[2]].toLowerCase() + ' noga'}, seria ${n[1] + 1}${r.p && t > -PRZ_WIDAC ? ', koniec przerwy' : ''}`; }
  const u = (e, x) => { if (e.textContent !== x) e.textContent = x; }; u($('ses_oa'), a); u($('ses_oc'), c); b.className = k; $('ses_pi').style.setProperty('--ile', Math.round(Math.max(0, Math.min(1, p)) * 1000) / 10 + '%');
  if ($('ses_pi').dataset.ik !== ik) { $('ses_pi').dataset.ik = ik; $('ses_pi').innerHTML = SES_IK[ik]; }
  $('ses_30').hidden = !(t > 0 && n && !SES.karta && !SES.py);
  const q = SES.zap && !SES.karta ? `<span>${SES.zap.k == null ? 'Ile' : SES_STR[SES.zap.k] + ': ile'} jeszcze dasz radę?</span>${[0, 1, 2, 3].map((x) => `<button data-szap="${x}" aria-label="${x === 3 ? '3 lub więcej' : x} w zapasie">${x === 3 ? '3+' : x}</button>`).join('')}` : ''; if ($('ses_zap').dataset.h !== q) { $('ses_zap').dataset.h = q; $('ses_zap').innerHTML = q; }
}
// Koniec przerwy jest zapisany w sesji, więc odliczanie przeżywa zamknięcie aplikacji
let PRZ_T = 0;
const PRZ_WIDAC = 3e5, przFmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function przTick() {
  clearInterval(PRZ_T); PRZ_T = 0; sesDolRys(); const r = S.gym.run; if (!r || r.p <= Date.now() || typeof document === 'undefined') return;
  PRZ_T = setInterval(() => {
    const q = S.gym.run, t = q ? q.p - Date.now() : 0, el = document.getElementById('gym_done'); if (!q || !el || !q.p) { clearInterval(PRZ_T); PRZ_T = 0; return; }
    if (t <= 0) { clearInterval(PRZ_T); PRZ_T = 0; if (document.activeElement && document.activeElement.id === 'ses_30') dopFocus('#gym_done'); sesMow('Koniec przerwy, zaczynaj serię'); if (t > -3000) { buzz(); dzwGraj(); } }
    sesDolRys();
  }, 500);
}
const sesMow = (t) => { const e = document.getElementById('sr'); if (e) e.textContent = t; };

// ---------- Zapis serii ----------
const sesCz = (t) => { const [id, i, k, d] = String(t).split('|'); return [id, +i, k === '' || k == null ? null : +k, d]; };
function sesUstaw(id, i, k, d, x) {
  const r = S.gym.run, q = GYM.klucz(id, k), z = r && (r.s[q] || [])[i];
  if (z) { if (d === 'w' ? x > 0 || GYM.EX[id].mc : x > 0) { const n = z.slice(); n[d === 'w' ? 0 : 1] = x; r.s[q][i] = n; save(); } } else ses().w[`${q}|${i}`] = { ...(SES.w[`${q}|${i}`] || {}), [d]: x };
  if (d === 'w') for (let j = i; j < sesN(id); j++) { const e = document.querySelector(`[data-pole="${id}|${j}|${k == null ? '' : k}|w"]`), v = sesWart(id, j, k); if (!e) continue; e.style.setProperty('--k', sesKol(sesPoz(id, v.w, k))); if (j > i && !v.z) e.value = v.w ? fmt1(v.w) : ''; }
  SES.py = ''; sesDolRys();
}
function sesZaznacz(id, i, k) {
  const r = S.gym.run; if (!r || !r.L.some((x) => x[0] === id)) return true;
  const q = GYM.klucz(id, k), v = sesWart(id, i, k), S1 = (r.s[q] = r.s[q] || []), pole = (d) => `[data-pole="${id}|${i}|${k == null ? '' : k}|${d}"]`;
  if (v.z) { SES.w[`${q}|${i}`] = { w: v.w, r: v.r }; S1[i] = null; while (S1.length && !S1.at(-1)) S1.pop(); if (!S1.length) delete r.s[q]; r.p = 0; SES.zap = null; GYM_UI.ex = id; save(); render(); dopFocus(`[data-sok="${id}|${i}|${k == null ? '' : k}"]`); sesMow('Seria cofnięta. Liczby zostały w polach.'); return true; }
  if (!S1.length) delete r.s[q];
  if (sesBrak(id, v)) { const w = !GYM.EX[id].mc && !(v.w > 0); toast(w ? 'Wpisz ciężar w kg, od 0,5 do 500' : 'Wpisz liczbę powtórzeń'); const e = document.querySelector(pole(w ? 'w' : 'r')); if (e && e === document.activeElement) sesPusto(e); else dopFocus(pole(w ? 'w' : 'r')); return true; }
  const o = i ? sesWart(id, i - 1, k).w : (sesOst(id, k) || { s: [[0]] }).s[0][0], kl = `${id}|${i}|${k == null ? '' : k}`;
  if (SES.py !== kl && o && Math.abs(v.w - o) >= 5 && (v.w >= o * 1.5 || v.w <= o / 2)) { SES.py = kl; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); sesDolRys(); sesMow(`Na pewno ${gymKg(v.w)}?`); return true; }
  SES.py = ''; dzwGotow(); const T = (r.s[q] = r.s[q] || []); while (T.length < i) T.push(null); T[i] = [Math.round(v.w * 10) / 10, v.r]; delete SES.w[`${q}|${i}`];
  GYM_UI.zm = ''; const cala = GYM.klucze(r, id).every((x) => (r.s[x] || [])[i]), n = GYM.nast(r, id); GYM_UI.ex = n; r.pd = GYM.REST; r.p = n && cala ? Date.now() + GYM.REST * 1000 : 0;
  SES.zap = i === sesN(id) - 1 ? { id, i, k } : null; save(); render(); sesMow('Seria zapisana'); dopFocus('#gym_done'); sesPokaz(n !== id); return true;
}
// Bieżąca seria widoczna nad paskiem; nowe ćwiczenie od nazwy
function sesPokaz(nowe) {
  const n = sesNast(); if (!n || typeof document.querySelector !== 'function') return; const e = document.getElementById(nowe ? 'scw_' + n[0] : `sr_${n[0]}_${n[1]}`);
  if (e && e.scrollIntoView) e.scrollIntoView({ block: nowe ? 'start' : 'nearest' });
}
function sesStart(d) {
  const L = gymLista(); if (!L.length) return; const s = ses(), min = +d.gymmn || sesMin(), hold = L.filter((x) => sesBoli(x.id)).map((x) => x.id); gymUiReset();
  S.gym.run = { d: todayKey(), ses: S.gym.next, min, L: L.map((x) => (sesJed(x.id) ? [x.id, d.gymkr ? 1 : x.s, 1] : [x.id, d.gymkr ? 1 : x.s])), z: Object.fromEntries(L.filter((x) => x.z).map((x) => [x.id, x.z])), p: 0, pd: GYM.REST, t0: Date.now(), s: {}, ...(hold.length ? { h: hold } : {}) };
  Object.assign(s, { karta: '', wyb: '', czemu: false, kat: false, zap: null, py: '' }); TREN_UI = TREN_0(); gymUtrwal();
}
// Podpowiedź na następny raz, po zapisaniu sesji
function sesNastepnym(r) {
  const w = r.L.filter(([id]) => GYM.klucze(r, id).some((x) => (r.s[x] || []).length)).map(([id, s]) => { const T = GYM.klucze(r, id).map((x, k) => { const g = GYM.cel(S.gym.log, id, s, r.L.find((y) => y[0] === id)[2] ? k : null, (r.h || []).includes(id) || (GYM.EX[id].legs && gymKneeHold())); return g.w == null ? '' : `${GYM.klucze(r, id).length > 1 ? SES_STR[k][0] + ' ' : GYM.EX[id].mc ? '+' : ''}${gymKg(g.w)}${g.up ? ' ↑' : ''}`; }).filter(Boolean); return `<li><span>${esc(GYM.EX[id].n)}</span><b>${T.join('<br>')}</b></li>`; });
  return w.length ? `<p class="gymp"><b>Następnym razem</b></p><ul class="sna2">${w.join('')}</ul>` : '';
}

// ---------- Kliknięcia i wpisywanie; true = obsłużone ----------
function sesOtworz(id) { const s = ses(); if (!s.karta) s.gora = typeof scrollY === 'number' ? scrollY : 0; s.karta = id; s.wyb = ''; s.gra = !silStill(); GYM_UI.zm = ''; if (!(S.seenNew || {}).czemu) { OPEN_F.add('fold_sesdl'); OPEN_F.add('sesdl'); S.seenNew = Object.assign({}, S.seenNew, { czemu: true }); save(); } else OPEN_F.delete('sesdl'); render(); window.scrollTo(0, 0); dopFocus('#ses_h'); return true; }
function sesWroc(f) { const id = SES.karta; SES.karta = ''; SES.wyb = ''; render(); window.scrollTo(0, SES.gora); dopFocus(f || `[data-skarta="${id}"]`); return true; }
function sesKlik(d, b) {
  const s = ses(), r = S.gym.run, po = (f, t) => { renderKeep(b); if (f) dopFocus(f); if (t) sesMow(t); return true; };
  if (d.skarta) return Object.hasOwn(GYM.EX, d.skarta) ? sesOtworz(d.skarta) : true;
  if (d.swst) return sesWroc();
  if (d.swyb) { s.wyb = s.wyb === d.swyb ? '' : d.swyb; return po(`[data-swyb="${d.swyb}"]`); }
  if (d.sczemu) { s.czemu = !s.czemu; return po('[data-sczemu]'); }
  if (d.skat) { s.kat = !s.kat; return po('[data-skat]'); }
  if (d.sopc) {
    const v = d.v, k = d.sopc;
    if (k === 'bol' && !r && (v === '' || Object.hasOwn(SES_BOL, v))) { s.bol = v; s.ile = 2; s.wyb = v ? 'ile' : ''; return po(`[data-swyb="${v ? 'ile' : 'bol'}"]`); }
    if (k === 'nog') { const id = s.karta, x = r && r.L.find((q) => q[0] === id); if (!GYM.EX[id].nog || sesK(id).some((q) => sesZrobione(id, q).length)) return true; const N = { ...S.gym.nog }; if (v === '1') N[id] = 1; else delete N[id]; S.gym.nog = N; if (x) { x.length = 2; if (v === '1') x.push(1); } s.wyb = ''; save(); return po('[data-swyb="nog"]'); }
    if (k.startsWith('u_') && GYM.EX[k.slice(2)] && GYM.EX[k.slice(2)].mc) { S.gym.umie = { ...S.gym.umie, [k.slice(2)]: +v }; s.wyb = ''; save(); return po(`[data-swyb="${k}"]`); }
    return true;
  }
  if (d.sdod) { const id = d.sdod; if (!Object.hasOwn(GYM.EX, id) || gymLista().some((x) => x.id === id)) return true; s.pom = s.pom.filter((x) => x !== id); if (r) { if (r.L.length > 9) { toast('W jednej sesji mieści się 10 ćwiczeń'); return true; } r.L.push(sesJed(id) ? [id, trenSily() === 'mniej' ? 1 : 3, 1] : [id, 3]); save(); } else s.dod = [...s.dod, id]; s.kat = false; sesWroc(`#scw_${id} .sna`); sesMow('Dodane na koniec: ' + GYM.EX[id].n); return true; }
  if (d.spom) { const id = d.spom, x = gymLista().find((q) => q.id === id); if (!x || gymLista().length < 2 || sesK(id).some((k) => sesZrobione(id, k).length)) return true; if (r) { undoable(`Pominięte dziś: ${GYM.EX[id].n}`); r.L = r.L.filter((q) => q[0] !== id); delete r.z[id]; GYM_UI.ex = null; save(); } else { s.dod = s.dod.filter((q) => q !== id); s.pom = [...s.pom, id]; } sesWroc('[data-skarta]'); sesMow('Pominięte. Wróci w następnym treningu.'); return true; }
  if (d.splan) { S.gym.nog = { ...S.gym.nog, ...Object.fromEntries(SES_NOGI.map((id) => [id, 1])) }; if (r) for (const x of r.L) if (SES_NOGI.includes(x[0]) && !x[2] && !(r.s[x[0]] || []).length) x.push(1); save(); return po('#ses_h', 'Wyciskanie, uginanie i wspięcia liczą teraz każdą nogę osobno'); }
  if (d.sgra) { s.gra = !s.gra; b.innerHTML = s.gra ? SES_IK.pa : SES_IK.gr; b.setAttribute('aria-label', s.gra ? 'Zatrzymaj ruch' : 'Pokaż ruch'); const m = SES_M.sc; if (m) { if (s.gra) m.graj(); else m.stop(); } return true; }
  if (d.spk) { document.querySelectorAll('.spk,.skr li').forEach((e) => e.classList.remove('wsk')); b.classList.add('wsk'); const e = document.getElementById('ses_k' + d.spk); if (e) { e.classList.add('wsk'); sesMow(e.textContent); } return true; }
  if (d.sok) { sesZaznacz(...sesCz(d.sok).slice(0, 3)); return true; }
  if (d.szap && s.zap && r) { const { id, i, k } = s.zap, x = (r.s[GYM.klucz(id, k)] || [])[i]; if (x && +d.szap <= 3) { x[2] = +d.szap; save(); } s.zap = null; sesDolRys(); dopFocus('#gym_done'); return true; }
  if (d.sdal && r) {
    if (s.karta) return sesWroc();
    if (s.py) { sesZaznacz(...sesCz(s.py).slice(0, 3)); return true; }
    const a = document.activeElement; if (a && a.dataset && a.dataset.pole) { const [id, i, k] = sesCz(a.dataset.pole); if (!sesWart(id, i, k).z) { sesZaznacz(id, i, k); return true; } a.blur(); return true; }
    const n = sesNast(); if (!n) { gymEnd(); save(); render(); window.scrollTo(0, 0); dopFocus('#gym_h'); return true; }
    if (r.p > Date.now()) { r.p = 0; s.zap = null; save(); przTick(); dopFocus('#gym_done'); sesMow('Przerwa pominięta'); return true; }
    sesZaznacz(...n); return true;
  }
  return false;
}
// Pola serii: dotknięte pole jest puste, a poprzednia liczba wraca, gdy nic nie wpisano. Przesunięcie palca w bok zmienia liczbę
let SES_ST = 0, SES_C = null;
const sesPl = (t) => !!(t && t.dataset && t.dataset.pole);
function sesPusto(t) { const q = sesCz(t.dataset.pole); sesUstaw(...q, SES_ST); t.placeholder = SES_ST ? fmt1(SES_ST) : '?'; t.value = ''; }
function sesWpis(t) {
  const q = sesCz(t.dataset.pole), d = q[3], x = t.value === '' ? SES_ST : /^\d{1,3}([.,]\d{0,2})?$/.test(t.value.trim()) ? num(t.value) : 0; sesUstaw(...q, d === 'w' ? (x <= 500 ? Math.round(x * 10) / 10 : 0) : x <= 100 ? Math.floor(x) : 0);
}
function sesSuwak(t) {
  if (t.dataset.ssw) {
    const [id, i, k] = sesCz(t.dataset.ssw), w = +t.value, q = k || 0; sesUstaw(id, i, k, 'w', w); document.getElementById('ses_ow' + q).textContent = fmt1(w); document.getElementById('ses_op' + q).textContent = sesProc(id, w, k); t.closest('.sob').style.setProperty('--k', sesKol(sesPoz(id, w, k)));
    const e = document.getElementById('ses_rn'); if (e) e.innerHTML = sesRowno(id, i); sesScena(); return true;
  }
  if (t.id === 'ses_min' || t.id === 'ses_ile') {
    let x = +t.value; if (t.id === 'ses_min') { const b = SES_PK.reduce((a, q) => (Math.abs(q - x) < Math.abs(a - x) ? q : a)); if (Math.abs(b - x) <= 5) x = b; if (x === sesMin()) { t.value = x; return true; } ses().min = x; } else ses().ile = x;
    renderKeep(t); dopFocus('#' + t.id); return true;
  }
  return false;
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('focusin', (e) => { const t = e.target; if (!sesPl(t)) return; const [id, i, k, d] = sesCz(t.dataset.pole); SES_ST = sesWart(id, i, k)[d]; sesPusto(t); });
  document.addEventListener('focusout', (e) => { const t = e.target; if (!sesPl(t) || !S.gym.run) return; const [id, i, k, d] = sesCz(t.dataset.pole), v = sesWart(id, i, k)[d]; t.value = v || (d === 'w' && GYM.EX[id].mc) ? fmt1(v) : ''; });
  // Drugie dotknięcie aktywnego pola też je czyści; dotknięcie paska nie zamyka klawiatury przed zapisem
  document.addEventListener('mousedown', (e) => { const t = e.target; if (sesPl(t) && t === document.activeElement) { e.preventDefault(); sesPusto(t); } else if (sesPl(document.activeElement) && t.closest && t.closest('#ses_dol,.spt')) e.preventDefault(); });
  document.addEventListener('keydown', (e) => { const t = e.target; if (!sesPl(t) || e.key !== 'Enter') return; e.preventDefault(); const [id, i, k, d] = sesCz(t.dataset.pole); if (d === 'w') dopFocus(`[data-pole="${id}|${i}|${k == null ? '' : k}|r"]`); else if (sesWart(id, i, k).z) t.blur(); else sesZaznacz(id, i, k); });
  document.addEventListener('pointerdown', (e) => { const t = e.target; SES_C = null; if (sesPl(t) && t !== document.activeElement) { const [id, i, k, d] = sesCz(t.dataset.pole); SES_C = { t, id, i, k, d, x0: e.clientX, x: e.clientX, ts: e.timeStamp, v: sesWart(id, i, k)[d], r: false }; } });
  document.addEventListener('pointermove', (e) => {
    const c = SES_C; if (!c) return; if (!c.r) { if (Math.abs(e.clientX - c.x0) < 8) return; c.r = true; c.x = e.clientX; c.ts = e.timeStamp; try { c.t.setPointerCapture(e.pointerId); } catch (_) { /* palec już puszczony */ } return; }
    const dx = e.clientX - c.x, q = Math.abs(dx) / Math.max(1, e.timeStamp - c.ts), st = c.d === 'w' ? GYM.step(c.id) : 1; c.x = e.clientX; c.ts = e.timeStamp;
    c.v = Math.max(st, Math.min(c.d === 'w' ? 500 : 50, c.v + dx / 14 * st * (q < 0.2 ? 0.5 : q < 0.8 ? 1 : 2.5))); const x = Math.round(c.v / st) * st; c.t.value = fmt1(x); sesUstaw(c.id, c.i, c.k, c.d, x);
  });
  const pusc = () => { if (SES_C && SES_C.r) setTimeout(() => { SES_C = null; }, 0); else SES_C = null; }; document.addEventListener('pointerup', pusc); document.addEventListener('pointercancel', pusc);
  document.addEventListener('click', (e) => { if (SES_C && SES_C.r) { e.preventDefault(); e.stopPropagation(); } }, true);
}
// Pasek stoi nad klawiaturą telefonu: visualViewport mówi, ile ekranu zasłania
if (typeof window !== 'undefined' && window.visualViewport && window.visualViewport.addEventListener) {
  const f = () => { const v = window.visualViewport, k = Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)); document.documentElement.style.setProperty('--kb', (v.scale > 1.05 ? 0 : k) + 'px'); if (k > 80 && sesPl(document.activeElement)) document.activeElement.scrollIntoView({ block: 'center' }); };
  window.visualViewport.addEventListener('resize', f); window.visualViewport.addEventListener('scroll', f);
}

// ---------- Model ruchu: miniatury i karta. Bez sieci albo WebGL zostaje sam opis ----------
let SES_F = null;
const sesF = () => SES_F || (SES_F = [...PARTIE_F, ['ruch.js', 'RUCH']]);
const SES_RAMPA = ['#ffd08a', '#ff7a2f', '#c4163a'], SES_M = { sc: null, el: null, mi: null, gotowe: {}, stan: '', kol: 0 };
// Osoba niepełnoletnia widzi ruch na przykładowej postaci, nie na własnych wymiarach
const sesOs3 = () => (partDzieci() ? { sex: rysOs().sex, cm: 165, w: 78 } : rysOs());
const sesCiemny = () => matchMedia('(prefers-color-scheme:dark)').matches, sesOpt = (o) => ({ ciemny: sesCiemny, ramp: () => SES_RAMPA, ...o });
function sesMount() {
  if (typeof document === 'undefined' || !document.querySelectorAll || !document.createElement || !globalThis.HTMLCanvasElement) return;
  const M = SES_M, mini = [...document.querySelectorAll('canvas[data-mini]')], k = document.getElementById('ses_sc'); if (M.sc && !k) M.sc.stop(); if (!mini.length && !k) return;
  if (M.stan === 'brak') return sesBezModelu(); if (M.stan !== 'jest') { if (M.stan === 'czeka') return; M.stan = 'czeka'; cialoLoad(sesF()).then((ok) => { if (!ok) { M.stan = ''; sesBezModelu(true); return; } sesKroki([...RUCH.kroki(sesOs3()), sesMini0], () => { M.stan = M.stan === 'brak' ? 'brak' : 'jest'; sesMount(); }); }); return; }
  sesScena(); clearTimeout(M.kol); const nast = () => { const c = mini.shift(); if (!c) return; if (c.isConnected && !sesMiniRys(c)) return; M.kol = setTimeout(nast, 0); }; M.kol = setTimeout(nast, 0);
}
// Przygotowanie w osobnych krokach: między nimi strona odpowiada na dotyk
function sesKroki(L, po) { const f = L.shift(); setTimeout(() => { if (S.tab !== 'train') { SES_M.stan = ''; return; } if (!f) return po(); try { f(); } catch (_) { SES_M.stan = 'brak'; L.length = 0; } sesKroki(L, po); }, 16); }
// Jedna ukryta scena rysuje wszystkie miniatury
function sesMini0() {
  const M = SES_M; if (M.mi && !M.mi.martwa) return; const e = document.createElement('canvas'); e.className = 'sukr'; document.body.append(e); M.mi = new RUCH.Scena(e, sesOpt({})); M.mi.dal = 1.12; if (M.mi.martwa) throw new Error('webgl');
}
function sesBezModelu(siec) { const k = document.getElementById('ses_sc'); if (k) k.innerHTML = `<p class="small muted">${siec ? 'Model wymaga internetu przy pierwszym otwarciu.' : 'Ten telefon nie pokaże modelu 3D.'} Opis ruchu jest niżej.</p>`; }
function sesMiniRys(c) {
  const id = c.dataset.mini, J = sesJed(id), k = [id, c.dataset.ob, J, sesCiemny(), JSON.stringify(sesOs3())].join(), M = SES_M; let z = M.gotowe[k];
  if (!z) try {
    sesMini0();
    const o = c.dataset.ob.split(',').map(Number); M.mi.t = id === 'allah' ? 0.45 : ['rdl', 'goblet', 'bulgar', 'dip', 'legpress', 'legext', 'fly', 'cablerow'].includes(id) ? 0.25 : 0.6; M.mi.byl = ''; M.mi.ustaw(sesOs3(), id, PARTIE.wagi([id]), [o[0], o[1] == null ? o[0] : o[1]], J);
    z = M.gotowe[k] = document.createElement('canvas'); z.width = z.height = 128; z.getContext('2d').drawImage(M.mi.B.cv, 0, 0, 128, 128);
  } catch (_) { M.stan = 'brak'; sesBezModelu(); return false; }
  const x = c.getContext('2d'); x.clearRect(0, 0, 128, 128); x.drawImage(z, 0, 0); c.dataset.jest = '1'; return true;
}
function sesScena() {
  const k = document.getElementById('ses_sc'), M = SES_M, id = SES.karta; if (!k || !id || M.stan !== 'jest') return;
  try {
    if (!M.sc || M.sc.martwa) { M.el = document.createElement('canvas'); M.el.setAttribute('role', 'img'); k.replaceChildren(M.el); M.sc = new RUCH.Scena(M.el, sesOpt({ po: sesPunkty, utrata: () => { M.sc = null; } })); if (M.sc.martwa) throw new Error('webgl'); } else if (M.el.parentNode !== k) k.replaceChildren(M.el);
    M.el.setAttribute('aria-label', `${GYM.EX[id].n}: ruch na modelu. ${miesOpis([id])}`); const o = sesK(id).map((q) => { const r = S.gym.run && sesNastW(id); return sesPoz(id, sesWart(id, r ? r[0] : 0, q).w || (sesOst(id, q) || { s: [[0]] }).s[0][0], q); });
    if (M.sc.id !== id) M.sc.faza = 0; M.sc.ustaw(sesOs3(), id, PARTIE.wagi([id]), [o[0], o[1] == null ? o[0] : o[1]], sesJed(id)); if (SES.gra) { if (!M.sc.gra) M.sc.graj(); } else M.sc.stop();
  } catch (_) { M.sc = null; M.stan = 'brak'; sesBezModelu(); }
}
// Numery stoją przy stawach i ruszają się razem z nimi; gdy dwa wypadną blisko, drugi się odsuwa
function sesPunkty(q) {
  const T = SES_T[SES.karta]; if (!T || !q.pkt) return; const w = q.B.cv.clientWidth, h = q.B.cv.clientHeight, Z = [];
  T.p.forEach((k, i) => { const e = document.querySelector(`.spk[data-spk="${i}"]`); if (!e) return; let [x, y] = q.gdzie(k); x = Math.max(22, Math.min(w - 22, x)); y = Math.max(22, Math.min(h - 22, y)); for (const [a, b] of Z) if (Math.hypot(a - x, b - y) < 44) y = b + (y >= b ? 44 : -44); Z.push([x, y]); e.hidden = false; e.style.transform = `translate(${x - 22}px,${y - 22}px)`; });
}
// Wyjście z Treningu: karta się zamyka, a pamięć graficzna jest zwalniana
function sesClose() { SES.karta = ''; SES.wyb = ''; clearTimeout(SES_M.kol); for (const k of ['sc', 'mi']) { const m = SES_M[k]; if (m) { try { m.zwolnij(); } catch (_) { /* kontekst już zamknięty */ } if (k === 'mi' && m.B && m.B.cv) m.B.cv.remove(); SES_M[k] = null; } } }
