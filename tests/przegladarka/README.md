# Testy w przeglądarce: instrukcja krok po kroku

Testy uruchamiają Miarę w prawdziwych przeglądarkach: Chromium i WebKit (silnik Safari). Każdy test idzie w 6 wariantach: tryb jasny i ciemny, telefon (iPhone 13) i najwęższy ekran 320 px. Testy używają wyłącznie danych pokazowych, nigdy Twoich.

## 1. Przygotowanie (raz, na nowym komputerze)

1. Zainstaluj Node.js w wersji LTS ze strony <https://nodejs.org/>.
2. Otwórz PowerShell w katalogu testów:
   ```powershell
   cd <katalog repozytorium>\tests\przegladarka
   ```
3. Zainstaluj zależności testów:
   ```powershell
   npm ci
   ```
4. Pobierz przeglądarki testowe:
   ```powershell
   npx playwright install chromium webkit
   ```

## 2. Uruchomienie z oknami (domyślnie)

1. W katalogu `tests\przegladarka` wpisz:
   ```powershell
   npx playwright test
   ```
2. Na pulpicie otwierają się okna przeglądarek. Kilka testów idzie naraz, więc okna pojawiają się i znikają.
3. Na końcu w PowerShell zobaczysz wynik, np. `114 passed`. Linia z `failed` oznacza błąd, a nazwa testu mówi, co się nie zgadza.

Chcesz oglądać jeden test po drugim, bez kilku okien naraz:
```powershell
npx playwright test --workers=1
```

## 3. Tryb z odtwarzaniem kroków (najwygodniejszy do oglądania)

1. Wpisz:
   ```powershell
   npx playwright test --ui
   ```
2. Otworzy się okno z listą testów. Kliknij trójkąt przy teście albo przy całym pliku.
3. Po przebiegu kliknij dowolny krok na osi czasu: zobaczysz ekran aplikacji dokładnie w tej chwili.
4. Zamknij okno, gdy skończysz.

## 4. Jak wyłączyć i włączyć okna

| Co chcesz | Jak |
| --- | --- |
| Jedno uruchomienie bez okien | `$env:HEADLESS=1; npx playwright test; Remove-Item Env:HEADLESS` |
| Jedno uruchomienie z oknami | `npx playwright test` (domyślnie) |
| Na stałe bez okien | w `playwright.config.js` zmień `headless: !!process.env.CI \|\| !!process.env.HEADLESS` na `headless: true` |
| Na stałe z oknami (stan obecny) | `headless: !!process.env.CI \|\| !!process.env.HEADLESS` |

W GitHub Actions (CI) testy zawsze idą bez okien: tam nie ma ekranu.

## 5. Tylko wybrane testy

- Tylko jeden wariant, np. telefon w trybie jasnym w Chromium:
  ```powershell
  npx playwright test --project=chromium-jasny
  ```
- Tylko testy, których nazwa zawiera dane słowo:
  ```powershell
  npx playwright test -g "dymek"
  ```

## 6. Raport ze zrzutami

1. Po przebiegu wpisz:
   ```powershell
   npx playwright show-report
   ```
2. W przeglądarce otworzy się raport z ostatniego przebiegu: lista testów, czasy i, przy teście z błędem, zrzut ekranu i ślad kroków.
3. Raport z GitHuba, gdy test nie przejdzie: w pull requeście otwórz zakładkę **Checks**, wybierz przebieg **CI**, a na dole strony w **Artifacts** pobierz `raport-przegladarka`.

## 7. Test dymny (bez przeglądarki, kilka sekund)

Szybki test logiki i treści ekranów w Node.js, bez instalowania przeglądarek. Uruchamiaj go po każdej zmianie, przed testami w przeglądarce.

1. W katalogu głównym repozytorium wpisz:
   ```powershell
   node tests/smoke.js
   ```
2. Ostatnia linia to wynik, np. `WYNIK: 1364 OK, 0 BLAD`. Linie `BLAD` mówią, który test nie przeszedł.
3. Daty i pory dnia sprawdź też w strefie UTC (jak w GitHub Actions):
   ```powershell
   $env:TZ='UTC'; node tests/smoke.js; Remove-Item Env:TZ
   ```

## 8. Sprawdzenie na Linuksie (jak w CI)

Długość ekranów i zawijanie tekstu zależą od fontów systemu: na Ubuntu w CI tekst jest szerszy niż na Windows. Po zmianie układu uruchom testy w obrazie Playwright dla Linuksa (wymaga Docker Desktop):

```sh
sh tests/przegladarka/linux.sh
sh tests/przegladarka/linux.sh ochoty.spec.js --project=webkit-320
```

Bez argumentów skrypt uruchamia testy długości ekranów przy 320 px. Wersja obrazu jest brana z zainstalowanego `@playwright/test`. CI używa tego samego obrazu, przypiętego do skrótu w `ci.yml`: po podbiciu wersji pakietu zmień tam wersję i skrót w obu zadaniach. Po podbiciu wersji stary obraz zostaje na dysku: `USUN_STARE=1 sh tests/przegladarka/linux.sh` usuwa inne wersje.

## 9. Jak napisać nowy test

Wspólne kroki są w `pomocnicze.js` (ich testy: `pomocnicze.spec.js`). Fikstura `miara` otwiera aplikację z danymi pokazu i po każdym teście sprawdza, że strona nie zgłosiła błędu.

```js
const { test, expect, OSOBA_NOWA } = require('./pomocnicze');

test('Trening: karta tygodnia bez przewijania w poziomie', async ({ miara, page }) => {
  await miara.otworz({ tab: 'train' });
  await expect(page.locator('#main .trweek')).toBeVisible();
  expect(await miara.bezPoziomego()).toBe(true);
});
```

| Krok | Co robi |
| --- | --- |
| `miara.otworz({ tab, guide, stan, czas, hash, szer, wys, motyw, konsola })` | otwiera scenariusz pokazu (`hash`, domyślnie `#demo-pokaz`), ustawia ekran (`tab`), samouczek (`guide`: `OSOBA_WRACAJACA` domyślnie albo `OSOBA_NOWA`), pola stanu (`stan`, np. `{ sosStep: 'trig' }`), stały zegar (`czas`, np. `'2026-12-07T13:00:00'`), rozmiar okna i motyw |
| `miara.slowa(nagłówek)` | liczba słów w pierwszym widoku bez banera pokazu i zwiniętych sekcji; z nagłówkiem tylko nad nim |
| `miara.bezPoziomego()` | `true`, gdy strona nie przewija się w poziomie |
| `miara.bledy` | lista błędów strony; test, który celowo wywołuje błąd, czyści ją sam |

Zasady:

- Najpierw test, który nie przechodzi, potem zmiana w aplikacji. Sprawdź, że test nie przechodzi z właściwego powodu.
- Treść zależna od pory dnia: ustaw `czas`, inaczej wynik zmienia się w ciągu dnia.
- Testy idą w 6 projektach. Test tylko dla jednego rozmiaru: `test.skip(page.viewportSize().width !== 320, 'tylko 320 px')`.
- Starsze pliki mają własne `open()`; przy zmianie takiego pliku przenieś go na `pomocnicze.js`.
- Przed wysłaniem: `npx playwright test <pliki> --retries=0 --fail-on-flaky-tests`. Test, który przechodzi dopiero za drugim razem, jest błędem.

## 10. Gdy coś nie działa

| Objaw | Co zrobić |
| --- | --- |
| `Executable doesn't exist` | Przeglądarki nie są pobrane: wróć do kroku 1.4. |
| Krok „Probny start przegladarki” w CI kończy się błędem | Przeglądarka nie wstaje. Sprawdź, czy wersja obrazu w `ci.yml` jest równa wersji `@playwright/test` w `package.json` (pilnuje tego test dymny). |
| `No tests found` | Jesteś w złym katalogu: przejdź do `tests\przegladarka`. |
| Port 8805 zajęty | Zamknij poprzedni przebieg testów (okno PowerShell) i uruchom ponownie. |
| `Test timeout of 60000ms exceeded` albo `ERR_ABORTED` w wielu testach naraz | Komputer jest obciążony (inne programy, kontenery). Uruchom tylko te testy ponownie z `--last-failed --workers=4`; jeśli przechodzą, przyczyną było obciążenie. |
| Test przechodzi na Windows, a nie przechodzi w CI | Różnica fontów: sprawdź go przez `linux.sh` (punkt 8). |
