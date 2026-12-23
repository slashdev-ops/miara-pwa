// Cel sylwetki (23.12.2026): etap, cel i obwody z profilu i własnych pomiarów. Czyste funkcje bez DOM; widok jest w app.js.
// o = {sex: 'k'|'m', cm, kg, a: wiek, w: talia, b: biodra, u: udo, g: waga docelowa, tryb, sposob, wg: własny cel talii,
//      cz: ciąża albo czas po porodzie, lip: lipodemia, tyg: tygodnie z ćwiczeniami na postawę}; null = brak własnej wartości.
// Źródła to klucze SRC z app.js. Progi 8 tygodni i 0,07 to reguły aplikacji, a nie zalecenia medyczne.
(function () {
  const pl = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '');
  const ma = (v) => v != null && v > 0;

  // Obwody modelu 3D w promilach wzrostu dla talii od 0,34 do 0,74 wzrostu, co 0,02 (policzone przez cialo.js, pilnuje tego smoke.js).
  // Dzięki tabeli cel w centymetrach jest widoczny od razu i bez pobierania modelu.
  const MODEL = {
    k: {
      biodra: [538, 539, 540, 542, 555, 576, 597, 618, 638, 659, 680, 701, 722, 738, 739, 740, 741, 742, 743, 743, 744],
      udo: [281, 281, 281, 281, 290, 307, 322, 337, 351, 366, 380, 395, 410, 421, 421, 421, 421, 421, 421, 421, 421],
      ramie: [145, 145, 145, 145, 148, 153, 158, 161, 164, 168, 171, 174, 178, 180, 180, 180, 180, 180, 180, 180, 180],
    },
    m: {
      biodra: [500, 500, 501, 502, 517, 533, 545, 556, 568, 580, 592, 604, 616, 625, 625, 625, 626, 626, 626, 627, 627],
      udo: [280, 280, 280, 280, 297, 310, 313, 316, 319, 322, 325, 328, 331, 334, 334, 334, 334, 334, 334, 334, 334],
      ramie: [156, 156, 156, 156, 164, 171, 175, 179, 184, 188, 192, 196, 199, 202, 202, 202, 202, 202, 202, 202, 202],
    },
  };
  function model(sex, cm, talia) {
    const x = Math.max(0, Math.min(20, (talia / cm - 0.34) / 0.02)), i = Math.min(19, Math.floor(x)), out = { talia };
    for (const n in MODEL[sex]) out[n] = (MODEL[sex][n][i] + (MODEL[sex][n][i + 1] - MODEL[sex][n][i]) * (x - i)) * cm / 1000;
    return out;
  }

  // Bez celu obwodów: poniżej 18 lat obowiązują inne normy (w), a w ciąży i niedługo po porodzie nie odchudzamy (c)
  const stop = (o) => (ma(o.a) && o.a < 18 ? 'w' : o.cz ? 'c' : '');
  const brak = (o) => ['w', 'cm', 'kg'].filter((k) => !ma(o[k]));
  const bmi = (o) => o.kg / (o.cm / 100) ** 2;
  const dolna = (o) => 18.5 * (o.cm / 100) ** 2;
  const low = (o) => ma(o.kg) && ma(o.cm) && bmi(o) < 18.5;
  const wysoka = (o) => o.w / o.cm >= 0.5;
  // Ile kilogramów dzieli od celu z profilu. Brak własnego celu albo cel w talii: bez tej granicy; utrzymanie i przyrost masy: zero
  const mniej = (o) => (o.tryb !== 'redukcja' ? 0 : o.sposob === 'talia' || !ma(o.g) ? Infinity : Math.max(0, o.kg - o.g));

  const etap = (o) => (stop(o) || brak(o).length || low(o) || wysoka(o) ? 'zd' : o.tyg < 8 ? 'po' : 'sy');
  const smak = (o) => ({ masa: 'm', utrzymanie: 'o' })[o.tryb] || 't';
  const tygodni = (n) => (n === 1 ? 'tydzień' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'tygodnie' : 'tygodni');
  function powod(o) {
    if (stop(o) === 'w') return 'Masz mniej niż 18 lat.';
    if (stop(o)) return 'W profilu jest ciąża albo pierwsze miesiące po porodzie.';
    if (low(o)) return `BMI wynosi ${pl(bmi(o))}, czyli mniej niż 18,5.`;
    if (brak(o).length) return 'Brakuje pomiarów, więc Miara nie wie jeszcze, od czego zacząć.';
    if (wysoka(o)) return `Talia ma ${pl(o.w)} cm, a połowa Twojego wzrostu to ${pl(o.cm / 2)} cm.`;
    if (o.tyg < 8) return 'Talia jest poniżej połowy wzrostu. Pora na plecy, barki i głowę.';
    return `Talia jest poniżej połowy wzrostu, a ćwiczenia na postawę są w zapisach już z ${o.tyg} tygodni.`;
  }

  // Rozkład tkanki tłuszczowej z talii i bioder: próg 0,85 i 0,90 z badań, 0,07 poniżej progu to reguła aplikacji
  const TYP = {
    b: ['Głównie brzuch', 'Tłuszcz zbiera się bardziej w pasie niż w biodrach. Taki rozkład częściej idzie w parze z cukrzycą i chorobami serca, więc najważniejsza jest talia.',
      'Mierz talię co 2-4 tygodnie. Przy redukcji maleje całe ciało, a tłuszcz wokół narządów procentowo najszybciej.'],
    u: ['Głównie biodra i uda', 'Tłuszcz zbiera się bardziej w biodrach i udach. Taki rozkład mniej obciąża serce i cukier niż tłuszcz na brzuchu.',
      'Mierz też biodra i uda, bo sama talia nie pokaże całej zmiany. Biodra zostaną szersze od talii także po redukcji.'],
    r: ['Równomiernie', 'Tłuszcz rozkłada się podobnie w pasie, biodrach i udach.', 'Mierz talię i biodra. Przy redukcji maleją podobnie.'],
    l: ['Lipodemia', 'Biodra, uda i łydki są większe niż reszta ciała, a stopy zwykle się nie zmieniają. To nie wynika z jedzenia ani z braku starań.',
      'Lipodemii nie da się dziś usunąć, ale leczenie łagodzi objawy. Prowadzi je lekarz. Przy redukcji nogi maleją podobnie jak reszta ciała, a różnica w kształcie zostaje. Pomaga ruch, zdrowa waga i wyroby uciskowe. Gdy noga nagle puchnie, jest czerwona, gorąca i boli, a do tego masz objawy jak przy grypie, pilnie skontaktuj się z lekarzem.'],
  };
  const TYP_SRC = ['wskbio', 'rozkl', 'utrtl'], LIP_SRC = ['lipred', 'nhslip'];
  const prog = (o) => (o.sex === 'm' ? 0.9 : 0.85);
  function typ(o) {
    if (o.lip && o.sex === 'k') return 'l';
    if (!ma(o.w) || !ma(o.b)) return null;
    const x = o.w / o.b;
    return x >= prog(o) ? 'b' : x < prog(o) - 0.07 ? 'u' : 'r';
  }
  // Cechy dla modelu 3D: ile brzuch wystaje do przodu i o ile pełniejsze są łydki; ile: część, która zostaje w celu
  const cechy = (o, ile = 1) => ({ brzuch: { b: 1, r: 0.75, u: 0.4, l: 0.4 }[typ(o)] ?? 0.75, lydka: typ(o) === 'l' ? 0.13 * ile : 0 });

  // Dzisiejsze obwody: własne pomiary, a gdy ich nie ma, szacunek z modelu (udo przesunięte zgodnie z biodrami)
  function teraz(o) {
    const m = model(o.sex, o.cm, o.w), l = typ(o) === 'l', biodra = ma(o.b) ? o.b : m.biodra;
    return { talia: o.w, biodra, udo: ma(o.u) ? o.u : m.udo + (biodra - m.biodra) * 0.5 + (l ? 2 : 0), ramie: m.ramie * (l ? 1.06 : 1) };
  }
  // Ciało traci tłuszcz w każdej okolicy o podobny ułamek: typ zostaje, a maleje nadwyżka ponad szczupły model.
  // 0,6 kg na każdy centymetr nadwyżki w talii i biodrach pochodzi z dwóch badań kobiet; dla mężczyzn to założenie.
  function nadwyzka(o) {
    const sz = model(o.sex, o.cm, 0.405 * o.cm), cm = teraz(o), t = Math.max(1, cm.talia - sz.talia), b = Math.max(0, cm.biodra - sz.biodra);
    return { sz, cm, t, kg: 0.6 * (t + b) };
  }
  const kgNaTalie = (o, dcm) => { const n = nadwyzka(o); return (dcm * n.kg) / n.t; };
  function tluszcz(o, kg) {
    if (kg <= 0) return { d: { talia: -kg, biodra: -0.83 * kg, udo: -0.54 * kg }, ile: 1 };
    const { sz, cm, t, kg: n } = nadwyzka(o), u = Math.min(0.9, kg / n), d = { talia: -t * u };
    for (const k of ['biodra', 'udo'].concat(typ(o) === 'l' ? ['ramie'] : [])) d[k] = -Math.max(0, cm[k] - sz[k]) * u;
    return { d, ile: 1 - u };
  }
  function czas(kg, wolno, szybko) {
    const a = Math.max(1, Math.round(kg / szybko)), b = Math.max(a + 1, Math.round(kg / wolno));
    return `${a}-${b} ${tygodni(b)}`;
  }

  const RUCH = ['150-300 minut umiarkowanego ruchu tygodniowo.', 'Ćwiczenia siłowe co najmniej 2 dni w tygodniu.'];
  const OBW_SRC = ['obwk', 'obwm'];
  const LEK = '<b>Do lekarza:</b> gdy krzywa jest tylko jedna noga, ustawienie się pogarsza, pojawiło się po urazie albo boli.';

  function bezCelu(o) {
    return stop(o) === 'w'
      ? { d: {}, bez: true, n: 'poniżej 18 lat', c: 'bez celu obwodów', s: ['nhsbmi', 'cdcbmi'],
        t: 'Ciało jeszcze rośnie, a progi wagi i talii w Miarze są dla dorosłych. Dlatego nie pokazujemy tu sylwetki docelowej. Wagę ocenia się wtedy na siatkach dla wieku i płci. Jeśli Cię martwi, porozmawiaj z rodzicem i lekarzem.',
        l: ['Ruch, sen i regularne posiłki są dobre w każdym wieku.', 'Postawę możesz ćwiczyć już teraz.'] }
      : { d: {}, bez: true, n: 'ciąża lub czas po porodzie', c: 'bez celu obwodów', s: ['nhsciaza', 'nhspop'],
        t: 'Brzuch i waga zmieniają się teraz z ważnego powodu, więc Miara nie pokazuje mniejszej talii ani niższej wagi. W ciąży nie próbuj chudnąć. To nie zmniejsza ryzyka powikłań i może nie być bezpieczne.',
        l: ['Jedz różnorodnie i ruszaj się codziennie, o ile lekarz lub położna nie zalecili inaczej.', 'Po porodzie zapytaj o wagę i ćwiczenia na wizycie kontrolnej.', 'Cel obwodów wróci, gdy odznaczysz tę opcję w Ustawieniach.'] };
  }
  const NAZWA = { w: 'talię', cm: 'wzrost', kg: 'wagę' };
  function bezPomiaru(o) {
    const b = brak(o), co = b.map((k) => NAZWA[k]).join(b.length > 2 ? ', ' : ' i ');
    return { d: {}, bez: true, brak: b, n: 'brak pomiaru', c: `najpierw wpisz ${co}`, l: [], s: ['bhfw'],
      t: 'Cel powstaje z Twoich własnych pomiarów. Wartości startowe Miary to nie Twoje ciało, więc nie ma jeszcze czego pokazać.' };
  }

  function zdrowie(o) {
    if (low(o)) {
      const kg = Math.ceil((dolna(o) - o.kg) * 10) / 10;
      return { ...tluszcz(o, -kg), dl: kg, n: `${pl(o.kg)} kg`, c: `co najmniej ${pl(o.kg + kg)} kg`, czas: czas(kg, 0.0025 * o.kg, 0.005 * o.kg), l: [], s: ['ng246', ...OBW_SRC],
        t: 'Najpierw porozmawiaj z lekarzem o przyczynie niskiej wagi. Miara pomoże jeść więcej i trenować siłowo.' };
    }
    const pol = o.cm / 2, n = `talia ${pl(o.w)} cm`, s = ['ng246', 'nhsob', 'who2020'];
    const wlasny = o.tryb === 'redukcja' && o.sposob === 'talia' && ma(o.wg) && o.wg < o.w ? o.wg : null;
    if (o.tryb === 'masa' && wysoka(o)) return { d: {}, n, c: 'przyrost masy, talia pod kontrolą', l: RUCH, s,
      t: `W profilu masz przyrost masy, więc Miara nie rysuje mniejszej talii. Dla zdrowia ważne jest, żeby zeszła poniżej ${pl(pol)} cm, czyli połowy wzrostu. Tryb zmienisz w Ustawieniach.` };
    if (!wlasny && !wysoka(o)) return { d: {}, n, c: 'utrzymać talię', l: RUCH, s, t: `Talia jest już poniżej połowy wzrostu (${pl(pol)} cm). Cel to utrzymać ją i dbać o ruch.` };

    const kc = kgNaTalie(o, o.w - (wlasny || pol - 0.5)), L = mniej(o), zapas = o.kg - dolna(o), gran = Math.min(kc, o.kg * 0.1);
    if (zapas < 0.3) return { d: {}, n, c: 'utrzymać wagę', l: RUCH, s, t: 'Niższa waga dałaby BMI poniżej 18,5, więc Miara nie rysuje mniejszej sylwetki. O talii porozmawiaj z lekarzem.' };
    const profil = L > 0.3 && L < gran, kg = Math.min(profil ? L : gran, zapas), etapowo = kg < kc - 0.3, f = tluszcz(o, kg);
    const t = [];
    if (o.tryb === 'utrzymanie') t.push('W profilu masz utrzymanie wagi, a tu proponujemy mniej kilogramów ze względu na talię. Wybór należy do Ciebie, tryb zmienisz w Ustawieniach.');
    else if (L <= 0.3) t.push(`W profilu masz cel ${pl(o.g)} kg, a tu proponujemy mniej kilogramów ze względu na talię. Wybór należy do Ciebie, cel zmienisz w Ustawieniach.`);
    const cel = wlasny ? `Talia ${pl(wlasny)} cm, czyli Twój cel,` : `Talia poniżej ${pl(pol)} cm, czyli połowy wzrostu,`;
    if (zapas < (profil ? L : gran)) t.push('Większa zmiana dałaby BMI poniżej 18,5, więc Miara jej nie pokazuje. Cel talii ustal z lekarzem.');
    else if (profil) t.push(`Rysunek pokazuje Twój cel z profilu: ${pl(o.g)} kg. ${cel} ${kc > zapas ? 'to dalszy cel, ustal go z lekarzem' : `wymaga około ${Math.round(kc)} kg mniej`}.`);
    else if (etapowo) t.push(`To pierwszy etap: 10% mniej masy ciała. ${cel} to następny.`);
    t.push('Talia mniejsza niż połowa wzrostu to niższe ryzyko chorób serca i cukrzycy.');
    return { ...f, dr: kg, n, c: etapowo ? `talia około ${Math.round(o.w + f.d.talia)} cm` : wlasny ? `talia ${pl(wlasny)} cm` : `talia poniżej ${pl(pol)} cm`, czas: czas(kg, 0.5, 1), t: t.join(' '),
      l: [`Około ${kg < 1 ? pl(kg) : Math.round(kg)} kg mniej, w tempie 0,5-1 kg tygodniowo.`, ...RUCH], s: s.concat(OBW_SRC) };
  }

  // Postawa: „Teraz” to zawsze przykład. n0 i n1: ustawienie nóg teraz i w celu, z i h: przygarbienie pleców i głowy w stopniach
  const POSTAWA = {
    pl: { z: 17, h: 9, n: 'przykład przygarbienia', c: 'wyprost na co dzień', s: ['sheaf', 'kifmeta', 'postbol'],
      t: 'Miara nie mierzy postawy, więc „Teraz” to przykład, a nie Twoje plecy. Rysunek pokazuje prostowanie się, a nie zmianę kręgosłupa.',
      l: ['Wzmacniaj plecy i barki, rozciągaj klatkę piersiową.', 'Ćwicz 3 razy w tygodniu. U osób 60+ pół roku ćwiczeń zmniejszyło zaokrąglenie pleców o około 3°.', 'Często zmieniaj pozycję. Postawa nie musi być przyczyną bólu.'],
      w: '<b>Do lekarza:</b> gdy tracisz wzrost albo plecy zaokrągliły się niedawno.<br><b>112:</b> gdy drętwieją lub słabną obie nogi albo pojawiły się kłopoty z moczem lub stolcem.' },
    sz: { n0: { odstep: 6.5 }, n1: { odstep: 5.5 }, n: 'przykład, 6,5 cm między kolanami', c: 'mocniejsze nogi, kolana nieco bliżej', s: ['szpot', 'mlszpot'], w: LEK,
      t: 'To kolana szpotawe: kostki się stykają, a między kolanami jest przerwa. Ćwiczenia zmniejszyły ją w badaniu z 6,5 do 5,5 cm i zmniejszyły ból. Nogi nie stały się proste, więc rysunek też tego nie pokazuje.',
      l: ['Wzmacniaj uda, pośladki i łydki, ćwicz też równowagę.', 'Przerwę między kolanami mierz na stojąco, ze złączonymi kostkami.', 'Kość prostuje tylko operacja. Rozważa się ją przy dużym skrzywieniu.'] },
    ks: { n0: { doSrodka: 4.5, udo: -10 }, n1: {}, n: 'przykład, kolana uciekają do środka', c: 'kolana nad stopami w ruchu', s: ['kolsro', 'mlkosl'], w: LEK,
      t: 'Rysunek dotyczy ruchu, na przykład przysiadu lub schodów, gdy kolana uciekają do środka. To da się ćwiczyć. Jeśli kolana są koślawe także w spokojnym staniu, ich kształt zwykle zależy od kości i ćwiczenia go nie wyprostują.',
      l: ['Ćwicz przysiad przed lustrem. Kolana prowadź w stronę palców stóp.', 'Wzmacniaj pośladki, tył uda i łydki.', 'W 7 z 10 badań takie ćwiczenia zmniejszyły uciekanie kolan.'] },
    pi: { n0: { udo: -18, skret: 18 }, n1: { skret: 18 }, st: true, n: 'przykład, stopy ustawione na siłę prosto', c: 'kolana do przodu, stopy lekko na zewnątrz', s: ['skrkol', 'skrlecz', 'orthoin'], w: LEK,
      t: 'Dotyczy piszczeli skręconych na zewnątrz. Gdy ustawisz stopy na siłę prosto, skręt przenosi się na kolana i patrzą one do środka. W celu to kolana patrzą do przodu, a stopy zostają pod swoim kątem. Skręt kości jest na obu rysunkach taki sam.',
      l: ['W przysiadzie i marszu patrz na kolana, a nie na równe stopy.', 'Ćwiczenia, buty i wkładki nie odkręcą kości.', 'Gdy piszczele są skręcone do środka, jest odwrotnie. Ustawienie dobierz z fizjoterapeutą.'] },
  };
  function postawa(o, po) {
    const p = { d: {}, ...(Object.hasOwn(POSTAWA, po) ? POSTAWA[po] : POSTAWA.pl) };
    if (stop(o)) p.w = `<b>Zanim zaczniesz ćwiczyć:</b> ${stop(o) === 'c' ? 'zapytaj lekarza, położną albo fizjoterapeutę.' : 'pokaż ten plan rodzicowi, a przy bólu lekarzowi.'}<br>${p.w}`;
    return p;
  }

  const SMAK = { t: 'Mniej tłuszczu', m: 'Więcej mięśni', o: 'Jedno i drugie' };
  // Przy niedowadze i w przyroście masy zostaje tylko „więcej mięśni”
  const smaki = (o) => (low(o) || o.tryb === 'masa' ? ['m'] : ['t', 'm', 'o']);
  function sylwetka(o, sy) {
    const men = o.sex === 'm', co = smaki(o).includes(sy) ? sy : smaki(o).includes(smak(o)) ? smak(o) : 'm';
    const p = { n: 'dzisiejsze obwody', c: SMAK[co].toLowerCase(), d: {} };
    if (co === 't') {
      const talia = Math.max(0, o.w - (o.sposob === 'talia' && ma(o.wg) ? o.wg : 0.4 * o.cm)), kg = Math.min(o.kg * 0.05, o.kg - dolna(o), kgNaTalie(o, talia), mniej(o));
      if (kg < 0.3) Object.assign(p, { c: 'utrzymać wagę', t: o.tryb === 'utrzymanie' ? 'W profilu masz utrzymanie wagi, więc Miara nie rysuje mniejszej sylwetki. Możesz zmienić tryb w Ustawieniach albo wybrać mięśnie.'
        : mniej(o) < 0.3 ? `W profilu masz cel ${pl(o.g)} kg, a ważysz ${pl(o.kg)} kg. Miara nie rysuje więc mniejszej sylwetki. Możesz zmienić cel w Ustawieniach albo wybrać mięśnie.` : 'Dalsze chudnięcie nie jest potrzebne dla zdrowia, więc Miara nie rysuje mniejszej sylwetki.' });
      else Object.assign(p, tluszcz(o, kg), { dr: kg, czas: czas(kg, 0.5, 1), t: `Około ${pl(kg)} kg mniej, czyli najwyżej 5% masy ciała. Wolniejsze tempo lepiej chroni mięśnie.` });
    } else if (co === 'm') Object.assign(p, { mi: 0.3, dl: men ? 1.4 : 0.75, czas: 'kilka miesięcy', d: men ? { talia: 0, biodra: 0.8, udo: 0.7, ramie: 1 } : { talia: 0, biodra: 0.3, udo: 0.5, ramie: 0.4 },
      t: (men ? 'W badaniach mężczyźni zyskiwali średnio 1,5 kg mięśni.' : 'W badaniach osoby z nadwagą zyskiwały średnio 0,8 kg mięśni.') + ' Rozkłada się to na całe ciało, więc zmianę widać powoli.' });
    else Object.assign(p, { mi: 0.3, dl: -0.35, czas: 'kilka miesięcy', d: { talia: Math.min(0, Math.max(-1, 0.4 * o.cm - o.w)), biodra: -0.8, udo: 0.1, ramie: men ? 0.4 : 0.2 },
      t: 'Sam trening siłowy dał osobom z nadwagą średnio 1 kg tłuszczu mniej i 0,8 kg mięśni więcej. Waga prawie stoi, a zmieniają się obwody i siła.' });
    p.l = ['Ćwicz każdą dużą grupę mięśni co najmniej 2 razy w tygodniu.', 'Białko: powyżej około 1,6 g na kg masy ciała korzyść już nie rośnie. Przy chorobie nerek zapytaj lekarza.'].concat(co === 'm' ? [] : ['Unikaj dużego deficytu, ponad 500 kcal dziennie.']);
    p.s = (co === 't' ? OBW_SRC : [men && co === 'm' ? 'miesm' : 'silred']).concat(['schoenfeld', 'morton', 'defmie']);
    return p;
  }

  // Plan do pokazania: n teraz, c cel, t opis, l kroki, s źródła, w ostrzeżenie, d zmiana obwodów w cm, dr ubytek kg,
  // dl zmiana objętości w litrach, mi rysunek mięśni 0-1, bez: bez rysunku i obwodów
  function plan(o, e, wybor) {
    const x = wybor || {};
    if (e === 'po') return postawa(o, x.po);
    if (stop(o)) return bezCelu(o);
    if (brak(o).length) return bezPomiaru(o);
    const p = e === 'sy' ? sylwetka(o, x.sy) : zdrowie(o);
    if (ma(o.g) && o.g < dolna(o)) p.w = 'Waga docelowa z profilu daje BMI poniżej 18,5. Rysunek jej nie pokazuje. Ustal cel z lekarzem lub dietetykiem.';
    return p;
  }
  // Wiersze tabeli: obwód teraz i w celu; szac: szacunek z modelu zamiast pomiaru
  function obwody(o, p) {
    if (p.bez || !Object.keys(p.d).length) return [];
    const cm = teraz(o), mam = { talia: true, biodra: ma(o.b), udo: ma(o.u) };
    return ['talia', 'biodra', 'udo', 'ramie'].filter((n) => n in p.d).map((n) => ({ n, od: cm[n], do: cm[n] + p.d[n], szac: !mam[n] }));
  }
  // Waga teraz, w tym etapie i cel z profilu; t: krok, który pokazuje rysunek
  function droga(o, p) {
    if (!p.dr) return [];
    const e = o.kg - p.dr, L = mniej(o), k = [{ n: 'Teraz', kg: o.kg }];
    if (!(L > 0.3 && L < Infinity) || Math.abs(L - p.dr) > 0.3) k.push({ n: 'Ten etap', kg: Math.round(e * 2) / 2, t: true });
    if (L > 0.3 && L < Infinity) k.push({ n: 'Cel z profilu', kg: o.g, t: k.length === 1 });
    return k;
  }

  globalThis.CEL = { ET: { zd: 'Zdrowie', po: 'Postawa', sy: 'Sylwetka' }, PO: { pl: 'Plecy i głowa', sz: 'Kolana na zewnątrz', ks: 'Kolana do środka', pi: 'Skręcone piszczele' }, SMAK, TYP, TYP_SRC, LIP_SRC,
    pl, model, stop, brak, low, etap, powod, smak, smaki, typ, prog, cechy, teraz, plan, obwody, droga };
})();
