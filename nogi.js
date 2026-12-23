// Nogi (23.12.2026): biblioteka tematów o nogach. Stała treść, ta sama dla każdej osoby: bez pytań o objawy, doboru i zapisu.
// Czyste dane bez DOM; widok jest w app.js. Dawki opisują badania i wytyczne ze src (klucze SRC w app.js).
// Pierwszy sposób w każdym temacie ma najmocniejsze dowody spośród wymienionych.
(function () {
  const RED = ['obrzęk i ból jednej łydki lub uda', 'nie możesz stanąć na nodze albo przejść kilku kroków', 'gorący, czerwony staw albo gorączka',
    'trzask, blokada stawu lub zmiana kształtu po urazie', 'cukrzyca lub brak czucia, a na stopie rana albo ciepły obrzęk'];
  // n nazwa w spisie, t tytuł, o opis, stop kiedy do specjalisty, acts sposoby (n nazwa, how opis, dose dawka, by skąd dawka, gdy nie z badań), note co wiadomo, src źródła
  const P = {
    kola: { n: 'Kolano', t: 'Kolano: ćwiczenia i wkładki', o: 'Ból z przodu kolana często pojawia się na schodach, w przysiadzie i po długim siedzeniu.',
      stop: 'kolano się blokuje, ucieka, puchnie albo jest gorące: jeszcze dziś. Brak poprawy po kilku tygodniach: planowo. Po rekonstrukcji ACL ćwiczenia dobiera fizjoterapeuta.',
      acts: [{ n: 'Wzmacnianie bioder i kolan', how: 'Unoszenie nogi w bok i prostowanie kolana.', dose: '3 serie po 15, 3 razy w tygodniu' },
        { n: 'Mniej schodów i głębokich przysiadów', how: 'Przez kilka tygodni, potem stopniowy powrót.', dose: '' },
        { n: 'Gotowa wkładka do buta', how: 'Może poprawić sprawność, nie sam ból.', dose: '' }],
      note: 'Ćwiczenia bioder i kolan to pierwszy wybór w przewodniku z 65 badań. Pewność dowodów jest niska.', src: ['neal24', 'hong23', 'chen22', 'nhsknee'] },
    achi: { n: 'Achilles i łydka', t: 'Achilles: ćwiczenia i podpiętki', o: 'Przeciążone ścięgno Achillesa zwykle boli przy ruchu i przy uciśnięciu palcami.',
      stop: 'obrzęk i ból jednej łydki albo trzask i brak siły do wspięcia na palce: jeszcze dziś. Z dusznością lub bólem w klatce piersiowej: 112. Ból nie słabnie mimo ćwiczeń: planowo.',
      acts: [{ n: 'Wzmacnianie łydki', how: 'Wspięcia na palce, powoli w dół.', dose: '3 serie po 15 na stopniu, 2 razy dziennie' },
        { n: 'Ruch bez pełnej przerwy', how: 'Mniej biegania i skoków, co tydzień trochę więcej.', dose: '' },
        { n: 'Podpiętki w butach', how: 'Podnoszą piętę i odciążają ścięgno.', dose: '' }],
      note: 'Wytyczne zalecają wzmacnianie przez co najmniej 12 tygodni. Wyniki są jednak różne: w badaniu z 2021 r. podpiętki dały lepszy wynik niż ćwiczenia, a w badaniu z 2026 r. ćwiczenia w domu bez nadzoru nie były lepsze od pozornych.', src: ['devos21', 'rabusin19', 'rabusin21', 'janssen26', 'silber07', 'bourke25'] },
    kost: { n: 'Kostka', t: 'Kostka: stabilizator i równowaga', o: 'Po skręceniu kostka łatwiej skręca się ponownie.',
      stop: 'świeży uraz i nie da się przejść kilku kroków: jeszcze dziś. Ból dłużej niż 2 tygodnie: planowo.',
      acts: [{ n: 'Stabilizator podczas sportu', how: 'Zakładany na trening i mecz.', dose: '' },
        { n: 'Trening równowagi', how: 'Stanie na jednej nodze, potem na miękkim podłożu, blisko ściany.', dose: 'do 30 minut, 3 razy w tygodniu' }],
      note: 'W przeglądzie badań stabilizator ma mocne dowody, a trening równowagi umiarkowane. W badaniu 522 sportowców po skręceniu kostka skręciła się ponownie u 22% osób ćwiczących w domu i u 33% bez tego treningu.', src: ['doherty17', 'hupperets09', 'nhssprain'] },
    piet: { n: 'Pięta i podeszwa', t: 'Pięta: ćwiczenia i buty', o: 'Przeciążona podeszwa stopy zwykle boli najmocniej przy pierwszych krokach rano.',
      stop: 'silny ból po urazie, rana na stopie albo ciepły obrzęk: jeszcze dziś. Cukrzyca, drętwienie albo brak poprawy po 2 tygodniach: w najbliższych dniach.',
      acts: [{ n: 'Rozciąganie podeszwy stopy', how: 'Stopa na kolanie, palce przyciągnięte do siebie.', dose: '20 razy po 10 s na stopę', by: 'Zalecenie AAOS' },
        { n: 'Wspięcia z ręcznikiem pod palcami', how: 'Na jednej nodze: powoli w górę, 2 s przerwy, powoli w dół.', dose: 'co drugi dzień' },
        { n: 'Buty z amortyzacją', how: 'Zamiast chodzenia boso po twardym.', dose: '' }],
      note: 'Rozciąganie podeszwy miało duży krótkoterminowy efekt na ból pierwszych kroków. W jednym badaniu wspięcia dały po 3 miesiącach lepszy wynik niż rozciąganie, a po roku różnicy nie było.', src: ['morrissey21', 'aaospf', 'rathleff15', 'nhsheel'] },
    palu: { n: 'Duży palec', t: 'Duży palec: ćwiczenia i buty', o: 'Duży palec może odchylać się w stronę pozostałych.',
      stop: 'rana na stopie przy cukrzycy lub braku czucia: jeszcze dziś. Ból utrudnia chodzenie: planowo.',
      acts: [{ n: 'Ćwiczenia z separatorem palców', how: 'Odwodzenie dużego palca, chwytanie palcami, rozciąganie łydki.', dose: '' },
        { n: 'Szerokie buty na niskim obcasie', how: 'Palce leżą w nich swobodnie.', dose: '' }],
      note: 'Ćwiczenia mogą zmniejszyć ból, a kształt palca zmienia się mało i niepewnie. Badania są małe. W jednym z nich program obejmował też mobilizację stopy, więc nie wiadomo, co pomogło. Szerokie buty zaleca brytyjska służba zdrowia (NHS).', src: ['abdalbary18', 'zhu26', 'nhsbunion'] },
  };
  globalThis.NOGI = { RED, P };
})();
