# Controlli della consegna

Data: 7 dicembre 2026. Versione: 0.0.1-scaffold.

## Eseguiti con esito positivo

| Controllo | Esito |
|---|---|
| Configurazione e build CMake native-debug | Completate, GNU C/C++ 14.2.0, CMake 4.5.1 |
| CTest: core-contract e c-api-contract | 2/2 superati |
| Build native-asan | Completata |
| AddressSanitizer/UBSan, leak detection disattivata | 2/2 test superati |
| CLI `ruscello-sim --status` | JSON coerente: solverAvailable=false, timeSeconds=0 |
| TypeScript strict | Nessun errore |
| Build web Vite | Completata, inclusa compilazione del Worker |
| Test Node sui contenuti preliminari | 2/2 superati |
| Validazione JSON Schema del livello draft | Superata |
| Controllo inventario asset | Vuoto, coerentemente con lo stato preliminare |

Node.js usato: 24.22.3. TypeScript: 5.7.3. Vite: 6.4.1.

## Limiti della verifica

- LeakSanitizer non può operare nell'ambiente di esecuzione utilizzato: il primo tentativo
  si è interrotto per questa limitazione. AddressSanitizer/UBSan sono stati quindi eseguiti
  con `ASAN_OPTIONS=detect_leaks=0`. Il rilevamento delle perdite resta da eseguire localmente.
- Emscripten non è disponibile: compilazione WebAssembly e collegamento effettivo C++/browser
  sono predisposti ma non verificati. Non sono inclusi file `.wasm` precompilati.
- Verifica visiva e interazione nel browser non completate: il browser locale non era
  funzionante e il download del browser di test non era accessibile. Build web e controllo
  statico sono passati, ma non sostituiscono un test del browser.
- Nessuna verifica scientifica: il solutore fisico non esiste ancora.
- Nessuna misura di frame rate o correttezza dei livelli: il gioco non è ancora implementato.
- GitHub Actions è configurato, ma non è stato eseguito su un repository remoto.

Le dipendenze installate e gli output di build sono esclusi dallo ZIP. Riprodurre la build
con i comandi del README. Questo report descrive esclusivamente i controlli reali effettuati.
