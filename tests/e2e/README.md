# Collaudo facoltativo del torneo

Il test avvia Chromium con un profilo temporaneo. Verifica le cinque prove di ogni gioco, completa le posizioni di scacchi, ricarica una bozza e controlla la media finale. Usa la demo statica per tenere i dati di prova fuori dalle sessioni reali.

Dalla radice del progetto con Node 24, dipendenze installate ed Emscripten attivo, esegui

```bash
npm run build:wasm
VITE_STATIC_DEMO=1 npm run build
python3 -m http.server 8137 --bind 127.0.0.1 --directory apps/web/dist
```

In un secondo terminale, dalla stessa cartella, installa Playwright in una directory temporanea e avvia il test.

```bash
npm install --prefix build/browser playwright-core@1.66.1
build/browser/node_modules/.bin/playwright-core install chromium
node tests/e2e/tournament.mjs
```

Se hai già Chromium, puoi saltare il download del browser e impostare `CHROMIUM_PATH` sul percorso del suo eseguibile. Ferma il server con Ctrl+C al termine.
