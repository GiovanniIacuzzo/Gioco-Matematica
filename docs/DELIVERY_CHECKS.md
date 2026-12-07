# Controlli della consegna

## Collaudo locale iniziale

Ambiente del 7 dicembre 2026: MacBook Air Apple M2, 8 GB, arm64, macOS 26.5.1,
AppleClang 21, CMake 4.5.1, Node 24.7.0. Simulazione a thread singolo. Test del
livello da 64 × 36 celle con passo 1/120 s e 520 marcatori iniziali.

| Area | Comando o procedura eseguita | Risultato |
|---|---|---|
| Baseline | `cmake --preset native-debug`, build, `ctest --preset native-debug` | Scaffold 2/2 passati |
| Contratti e memoria | CTest con i preset native-debug, native-release e native-asan | 3/3 in ogni profilo. ASan e UBSan senza segnalazioni nei casi eseguiti |
| Operatori | `ctest --preset native-release -V` | Divergenza esatta all'interno per il campo lineare, rapporto errore Laplaciano 3,872 tra risoluzioni 32 e 64 |
| Pressione | Proiezione in vasca piena anisotropa | Divergenza massima post-proiezione 1,97 × 10⁻⁷ s⁻¹ |
| Idrostatica | Vasca ferma per 60 passi | Marcatori entro 10⁻⁷ m dalle posizioni iniziali, divergenza entro 10⁻⁷ s⁻¹ |
| Trasporto | Rilascio per 300 passi presso un ostacolo | Area pesata 4 m² per tutto il test, zero marcatori nei solidi, divergenza massima 8,86 × 10⁻⁸ s⁻¹ |
| Regole | `npm test` | 4/4, inclusi pennello e vittoria all'ultimo passo |
| Livello nativo | `node --experimental-strip-types tests/integration/level.mjs` | Con scavo al fondo, vittoria al passo 519 (4,325 s), tre oggetti, 1,1015625 m² nel laghetto. Senza scavo, sconfitta al passo 720, nessun oggetto e 0 m² |
| Contenuti | `npm run validate` | JSON Schema v2 e limiti dei rettangoli superati |
| Web | `npm run build` | TypeScript strict e bundle app/Worker compilati con TypeScript 5.9.3 e Vite 7.3.8 dalla cache, in ambiente di verifica isolato |
| Wasm | `emcmake cmake -S . -B build/wasm -DCMAKE_BUILD_TYPE=Release -DRUSCELLO_BUILD_TESTS=OFF` | `emcmake` mancante. Nessun binario prodotto, parità da verificare |
| Browser | Chrome headless e `node tests/e2e/browser.mjs` | Chrome termina con codice 134. La connessione DevTools locale a 9222 è negata con EPERM. Partita, riavvio, rivelazione e resa visiva ancora da provare in browser |

`npm ci` con il lockfile originale non ha avuto accesso al registro. La copia
locale della cache non conteneva Vite 6.4.1. Il lockfile è rimasto la configurazione di riferimento e la build con quelle versioni è passata sul runner.

## Tempi

Un campione release su M2 ha impiegato circa 396 ms per 720 passi a terreno
intatto e 366 ms per 720 passi con scavo, rispettivamente 0,55 e 0,51 ms per
passo. La misura conta solo `Simulation::advance`. Per confrontare i due
tentativi sullo stesso orizzonte la CLI continua anche oltre il passo di
vittoria. La misura esclude regioni, UI, copie, Worker e rendering.

Il browser registra in console tempo cumulativo dei passi Wasm, copia delle
maschere, disegno Canvas e latenza complessiva delle richieste. Round trip
include calcolo, regole, copie e attesa: non è una misura del solo
trasferimento. Le misure web del runner sono riportate sotto. Il frame rate effettivo non è stato misurato.

## Limiti aperti

L'occupazione visiva ha risoluzione di griglia e l'area pesata dei marcatori
è distinta dalla superficie occupata. Errore della superficie, convergenza
del solutore completo e prestazioni su altri dispositivi restano da
caratterizzare. Illustrazioni procedurali provvisorie. Audio, offline e PWA
rimangono fuori dalla versione corrente.

## Verifica su GitHub Actions della 0.1.0

Il [run 47840418005](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/47840418005)
è riuscito sul commit `2e7b87b`. Ambiente GitHub-hosted Ubuntu 24.04 x86-64,
immagine 20261129.29.1, GNU 13.3.0, Node 24.22.3, Emscripten 4.0.10 e
Chrome headless 158.0.8127.88. Il modello esatto della CPU del runner non
è stato rilevato. Finestra Chrome configurata a 1280 × 950.

- `npm ci`, test TypeScript, build e CTest Release nativi, e build web con
  TypeScript 5.7.3 e Vite 6.4.1 superati.
- Modulo Wasm compilato e verificato in Node. Tutte le aree regionali dei
  due tentativi concordano a ogni passo entro un marcatore, pari a
  0,00390625 m². L'esito delle regole coincide.
- Il collaudo Chrome ha usato il modulo effettivo. Ha verificato sconfitta
  a terreno intatto, riavvio, trascinamento, vittoria con tre oggetti e
  rivelazione visibile soltanto quando il tentativo è concluso.

| Tentativo | Passi Wasm | Copia delle maschere | Rendering Canvas | Round trip Worker | Batch |
|---|---:|---:|---:|---:|---:|
| Terreno intatto | 540,3 ms | 5,6 ms | 136,1 ms | 617,9 ms | 361 |
| Passaggio scavato | 342,7 ms | 4,2 ms | 96,0 ms | 390,1 ms | 260 |

Tempi cumulativi per tentativo su un singolo run. La colonna dei passi
misura solo il lavoro Wasm, mentre round trip include anche quel lavoro
e non va sommato. Rendering misura il codice Canvas lato applicazione.
La prova è headless e non comprende valutazione estetica o compatibilità
con altri browser e dispositivi.
