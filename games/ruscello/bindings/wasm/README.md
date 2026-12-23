# Compilazione WebAssembly

Installare e attivare Emscripten SDK. Su macOS Homebrew offre `brew install emscripten`.
Dalla radice del progetto:

```sh
emcc --version
emcmake cmake -S . -B build/wasm -DCMAKE_BUILD_TYPE=Release -DRUSCELLO_BUILD_TESTS=OFF
cmake --build build/wasm
python3 tools/build/copy_wasm.py
python3 tools/build/copy_marble_wasm.py
node --experimental-strip-types tests/integration/level.mjs --wasm
node --experimental-strip-types tests/integration/marble-wasm.mjs
npm run dev
```

Il confronto dell'acqua richiede anche il target nativo release. Confronta tutte le
aree regionali dopo ciascun passo con tolleranza pari al peso di un marcatore.
Sul web il Worker carica il modulo ES, possiede l'handle C e trasferisce copie
delle griglie. La build non usa pthreads o fast-math.

Marble Star Challenge ha un target C++ e un modulo Wasm separati. La verifica
integrazione confronta le tre soluzioni di livello con lo stesso core nativo;
controlla stelle raccolte, coordinate e tempo terminali. Le curve campionate
sono la geometria di riferimento sia per il renderer sia per le collisioni.

Per la prova Chrome, lascia Vite in esecuzione e avvia Chrome con un profilo
temporaneo e la porta di debug locale. Esempio macOS:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless \
  --user-data-dir=/tmp/ruscello-browser --remote-debugging-port=9222
```

In un'altra shell esegui `node tests/e2e/browser.mjs`. Il test apre una
scheda locale, verifica sconfitta, riavvio, scavo, vittoria e rivelazione, e
raccoglie i tempi di simulazione, copia e disegno. Se Vite cambia porta,
imposta `RUSCELLO_URL`. Lo stato del collaudo è in
[Controlli della consegna](../../../../docs/DELIVERY_CHECKS.md).
