// Próbny start przeglądarki przed testami (CI): uruchamia silnik, otwiera stronę i sprawdza, że skrypt na niej działa.
// Użycie: node start.js chromium|webkit. Kod 0 = przeglądarka działa, 1 = nie działa, 2 = zły argument.
const pw = require('@playwright/test');

(async () => {
  const silnik = process.argv[2];
  if (!['chromium', 'webkit'].includes(silnik)) {
    console.error('Uzycie: node start.js chromium|webkit');
    process.exit(2);
  }
  let b;
  try {
    b = await pw[silnik].launch({ headless: true, timeout: 60000 });
    const p = await b.newPage();
    await p.setContent('<p id="x">start</p>');
    const t = await p.evaluate(() => document.getElementById('x').textContent);
    if (t !== 'start') throw new Error('strona nie zwrocila oczekiwanego tekstu');
    console.log(`${silnik} ${b.version()}: przegladarka dziala`);
  } catch (e) {
    console.error(e.message);
    console.log(`::error::Przegladarka ${silnik} nie startuje. Najczesciej brakuje bibliotek systemowych: sprawdz krok "Biblioteki systemowe" i uruchom zadanie ponownie.`);
    process.exitCode = 1;
  } finally {
    if (b) await b.close();
  }
})();
