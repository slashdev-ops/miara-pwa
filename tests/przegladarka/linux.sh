#!/bin/sh
# Testy w przeglądarce w obrazie Playwright dla Linuksa (Ubuntu, fonty DejaVu) - tak jak w CI na ubuntu-latest.
# Długość ekranów i zawijanie tekstu zależą od fontów systemu, więc zmiany układu sprawdzaj też tutaj.
# Wymaga Docker Desktop (Windows, macOS) albo Dockera (Linux) i zależności po `npm ci` w tym katalogu.
#
# Użycie (z dowolnego katalogu):
#   sh tests/przegladarka/linux.sh                      testy długości ekranów w projektach 320 px
#   sh tests/przegladarka/linux.sh ochoty.spec.js --project=webkit-320
#   USUN_STARE=1 sh tests/przegladarka/linux.sh         po przebiegu usuwa inne wersje obrazu (ok. 2 GB każda)
TU=$(cd "$(dirname "$0")" && { pwd -W 2>/dev/null || pwd; })
# pwd -W (Git Bash na Windows) daje ścieżkę D:/..., którą Docker Desktop montuje bez zmian
REPO=$(cd "$TU/../.." && { pwd -W 2>/dev/null || pwd; })
WERSJA=$(node -p "require('$TU/node_modules/@playwright/test/package.json').version") || { echo "brak node_modules: uruchom npm ci w tests/przegladarka"; exit 1; }
# Wersja obrazu musi być równa wersji @playwright/test, inaczej Playwright nie znajdzie przeglądarek
OBRAZ="mcr.microsoft.com/playwright:v$WERSJA-noble"
if [ $# -eq 0 ]; then
  for f in miara.spec.js ochoty.spec.js pomoc-start.spec.js powitanie.spec.js przestronny.spec.js zdrowie-ustawienia.spec.js; do
    [ -f "$TU/$f" ] && set -- "$@" "$f"
  done
  set -- "$@" --project=chromium-320 --project=webkit-320
fi
# --ipc=host: Chromium bez niego może zabraknąć pamięci; --init: poprawne zamykanie procesów w kontenerze
# CI=1: bez okien i z własnym serwerem testów; wyniki w kontenerze, żeby nie mieszać ich z przebiegami na Windows
MSYS_NO_PATHCONV=1 docker run --rm --init --ipc=host -e CI=1 -v "$REPO:/repo" -w /repo/tests/przegladarka "$OBRAZ" \
  npx playwright test "$@" --retries=0 --fail-on-flaky-tests --reporter=line --output=/tmp/wyniki
WYNIK=$?
if [ "${USUN_STARE:-0}" = 1 ]; then
  docker images mcr.microsoft.com/playwright --format '{{.Repository}}:{{.Tag}}' | grep -vxF "$OBRAZ" | while read -r stary; do
    echo "usuwam stary obraz $stary"; docker rmi "$stary" >/dev/null
  done
fi
exit $WYNIK
