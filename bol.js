// Gdzie boli (24.12.2026): stały opis miejsc wokół kolana, ten sam dla każdej osoby. Czyste dane i tekst notatki, bez DOM.
// Zaznaczenia nie zmieniają opisów i nie są zapisywane; notatka tylko je powtarza. Widok jest w app.js, rysunek w cialo-bol.js.
(function () {
  const PILNE = {
    112: ['noga boli lub puchnie, a do tego brakuje tchu albo boli w klatce', 'noga nagle zrobiła się zimna, blada i drętwa', 'drętwieje krocze, słabną obie nogi albo tracisz kontrolę nad moczem lub stolcem'],
    dzis: ['jedna noga puchnie, pulsuje bólem albo zmienia kolor', 'kolano jest gorące lub czerwone i masz gorączkę', 'nie możesz stanąć na nodze albo zgiąć kolana', 'kolano blokuje się, ucieka, mocno spuchło lub zmieniło kształt', 'ból jest bardzo silny'],
    src: ['nhsknee', 'nhsdvt', 'medzator', 'nhsrwa'],
  };
  // n nazwa, co: co tu jest, w: co może boleć, src: klucze SRC w app.js; miejsce na sylwetce: a odcinek [staw, staw, ułamek],
  // az kierunek od osi nogi w stopniach (0 przód, 90 od zewnątrz, 180 tył, 270 od wewnątrz)
  const M = [
    { id: 'nad', n: 'Nad rzepką', a: ['knee', 'upper-leg', 0.1], az: 0, co: 'Ścięgno, które łączy mięsień z przodu uda z rzepką.', w: ['przeciążone ścięgno, na przykład po bieganiu lub skokach'], src: ['medprzod'] },
    { id: 'rzepka', n: 'Rzepka i wokół niej', a: ['knee', 'ankle', -0.005], az: 0, co: 'Rzepka przesuwa się po kości udowej przy każdym zgięciu kolana. Przed nią leży kaletka, mała poduszeczka z płynem.', w: ['przeciążenie, na przykład gdy ruchu szybko przybyło', 'zużycie chrząstki pod rzepką', 'podrażniona kaletka: po klęczeniu lub uderzeniu, wtedy przód kolana szybko puchnie'], src: ['medprzod', 'aaoskaletka'] },
    { id: 'pod', n: 'Pod rzepką', a: ['knee', 'ankle', 0.12], az: 0, co: 'Ścięgno, które łączy rzepkę z kością piszczelową.', w: ['przeciążone ścięgno: powtarzane bieganie lub skoki', 'u nastolatków: podrażnione miejsce pod rzepką, z obrzękiem'], src: ['nhsknee', 'medprzod'] },
    { id: 'wew', n: 'Od wewnątrz', a: ['knee', 'ankle', 0], az: 275, co: 'Szpara stawu. Jest tu łąkotka, czyli amortyzator kolana, i więzadło boczne.', w: ['uszkodzona łąkotka: po skręcie, a z wiekiem nawet po wstaniu z krzesła', 'naciągnięte więzadło', 'zwyrodnienie stawu: ból i sztywność narastają powoli'], src: ['aaoslakotka', 'medkolano', 'aaoskolano'] },
    { id: 'niz', n: 'Niżej, od wewnątrz', a: ['knee', 'ankle', 0.17], az: 300, co: 'Kaletka pod ścięgnami mięśni uda, 5–8 cm poniżej stawu.', w: ['przeciążenie tej kaletki: ból rośnie na schodach i po długim siedzeniu', 'napięte mięśnie z tyłu uda'], src: ['aaosgesia'] },
    { id: 'zew', n: 'Od zewnątrz', a: ['knee', 'ankle', 0], az: 85, co: 'Pasmo, które biegnie od miednicy do miejsca pod kolanem, oraz druga łąkotka.', w: ['podrażnione pasmo: na początku ból mija po rozgrzaniu, z czasem zostaje', 'uszkodzona łąkotka'], src: ['medpasmo', 'medkolano'] },
    { id: 'tyl', n: 'Z tyłu', a: ['knee', 'ankle', 0], az: 180, co: 'Dół podkolanowy. Płytko pod skórą biegną tu naczynia i nerw do łydki.', w: ['torbiel z płynu stawowego: uczucie pełności lub miękki guzek, czasem gorzej po chodzeniu. Zwykle powstaje przy innym kłopocie z kolanem, na przykład z łąkotką', 'zakrzep żyły daje podobne objawy. Ból z obrzękiem łydki to sprawa na dziś'], src: ['nhsbaker', 'aaosbaker', 'nhsdvt', 'dolpodkol'] },
  ];
  // Skąd jeszcze może iść ból; kam: odległość i obrót kamery, r: wielkość plamy, s zamiast a: punkt na plecach
  const D = [
    { id: 'biodro', n: 'Biodro', a: ['upper-leg', 'knee', 0], az: 25, kam: [20, -0.35], r: 0.8, t: 'Zwyrodnienie biodra zwykle boli w pachwinie lub udzie. Ból może schodzić aż do kolana.', p: 'Powiedz lekarzowi, jeśli boli też pachwina albo trudno schylić się do buta.', src: ['aaosbiodro'] },
    { id: 'plecy', n: 'Plecy', s: 'spine-4', kam: [24, Math.PI], r: 0.8, t: 'Ucisk nerwu w dolnych plecach może dawać ból, pieczenie i mrowienie w nodze. Gdy kanał kręgosłupa jest zwężony, zwykle gorzej jest przy chodzeniu, a lepiej po siadzie lub pochyleniu do przodu.', p: 'Powiedz lekarzowi, jeśli ból idzie od pośladka w dół nogi.', src: ['aaoskanal', 'nhsrwa'] },
    { id: 'nerwy', n: 'Nerwy', a: ['knee', 'ankle', 0.1], az: 105, kam: [9, -1.6], r: 0.45, t: 'Podrażniony nerw może kłuć, strzelać, piec albo drętwieć. Najczęstszą przyczyną uszkodzenia nerwów jest cukrzyca. Nerw obok kolana drażni też częste zakładanie nogi na nogę.', p: 'Samo kłucie nie wskazuje przyczyny. U 91 osób z bólem rzepki zaburzenia czucia były częste i bardzo różne. Gdy kłucie wraca, pokaż to lekarzowi.', src: ['nhsnerwy', 'medstrzalk', 'jensen08', 'nhsmrow'] },
    { id: 'krazenie', n: 'Krążenie', a: ['knee', 'ankle', 0.3], az: 180, kam: [14, Math.PI], r: 0.8, t: 'Gdy tętnice nóg są zwężone, ból pojawia się przy chodzeniu i mija po kilku minutach odpoczynku. Zwykle boli łydka, często w obu nogach.', p: 'O zakrzep żyły łatwiej między innymi w ciąży i 6 tygodni po porodzie, po operacji i po podróży dłuższej niż 4 godziny.', src: ['nhstetnice', 'nhsdvt'] },
  ];
  const TERAZ = {
    l: ['Przez kilka dni mniej obciążaj kolano, na przykład unikaj długiego stania.', 'Zimny okład przez ręcznik, do 20 minut, co 2–3 godziny.', 'Umów lekarza, gdy po kilku tygodniach nie jest lepiej albo gdy kłucie lub drętwienie wraca.'],
    src: ['nhsknee', 'nhsmrow'],
  };
  // Pola notatki; j: jeden wybór w grupie
  const NOT = [
    { n: 'Kiedy boli', o: ['przy chodzeniu', 'po chodzeniu', 'na schodach', 'po długim siedzeniu', 'w nocy'] },
    { n: 'Jak boli', o: ['kłucie', 'pieczenie', 'tępy ból', 'drętwienie lub mrowienie'] },
    { n: 'Od kiedy', j: 1, o: ['kilka dni', 'kilka tygodni', 'dłużej'] },
    { n: 'Co jeszcze', o: ['mija po odpoczynku', 'ostatnio więcej ruchu', 'był uraz', 'bolą też plecy', 'boli też biodro'] },
  ];
  const NOGA = { r: 'prawe kolano', l: 'lewe kolano' };
  // wybor: [{id, s: 'l'|'r'}]; odp: numery odpowiedzi w kolejnych polach
  function tekst(wybor, odp) {
    const w = ['r', 'l'].map((s) => [s, M.filter((m) => wybor.some((x) => x.s === s && x.id === m.id))]).filter(([, L]) => L.length)
      .map(([s, L]) => `Boli ${NOGA[s]}: ${L.map((m) => m.n.toLowerCase()).join(', ')}.`);
    NOT.forEach((g, k) => { const o = [...(odp[k] || [])].sort((a, b) => a - b); if (o.length) w.push(`${g.n}: ${o.map((i) => g.o[i]).join(', ')}.`); });
    return w.join('\n');
  }
  globalThis.BOL = { PILNE, M, D, TERAZ, NOT, NOGA, tekst };
})();
