# Ruscello

Puzzle 2D a un livello. Scava nella terra chiara, apri la diga e porta
l'acqua al laghetto. La corrente raccoglie ghianda, foglia e pigna. La
spiegazione matematica appare al termine del tentativo.

La simulazione inviscida MAC/PIC-FLIP è verificata in nativo. Il
collegamento WebAssembly e la partita in browser attendono la verifica
descritta in [Controlli della consegna](docs/DELIVERY_CHECKS.md).

## Core nativo

Installa CMake ≥ 3.24 e un compilatore C++20. Dalla radice:

```sh
cmake --preset native-release
cmake --build --preset native-release
ctest --preset native-release
./build/native-release/apps/sim-cli/ruscello-sim --status
node --experimental-strip-types tests/integration/level.mjs
```

L'ultimo comando richiede Node.js ≥ 22.12. Riproduce un tentativo con
terreno intatto e uno con passaggio scavato, applicando le regole del gioco
alle misure del core nativo. Su Windows vedere [Compilazione](docs/development/build.md).

## Gioco in locale

Servono Node.js ≥ 22.12, npm, Emscripten, CMake e Python 3. Attiva il tuo
SDK Emscripten o installalo su macOS con `brew install emscripten`.

```sh
npm ci
emcmake cmake -S . -B build/wasm -DCMAKE_BUILD_TYPE=Release -DRUSCELLO_BUILD_TESTS=OFF
cmake --build build/wasm
python3 tools/build/copy_wasm.py
npm run dev
```

Apri l'indirizzo stampato da Vite. Con mouse o tocco trascina lungo la base
della terra chiara, dalla diga verso la discesa. Con la tastiera porta il
focus sulla scena, sposta il cursore con le frecce e scava con Spazio. Premi
**Apri la diga** e osserva la corrente. **Ricomincia** ripristina il livello.

`npm run build` crea `apps/web/dist`. `npm run preview` la serve localmente.
Per la parità numerica e il collaudo con Chrome vedere [WebAssembly](bindings/wasm/README.md).

## Documentazione

- [Stato](docs/STATUS.md), [piano](docs/IMPLEMENTATION_PLAN.md), [avanzamento](docs/PROGRESS.md) e [roadmap](docs/ROADMAP.md)
- [Contratti tra core e browser](docs/architecture/protocol.md)
- [Modello matematico](docs/mathematics/model.md) e [limiti](docs/mathematics/limitations.md)
- [Provenienza delle illustrazioni](assets/licenses/README.md)

La licenza del progetto è ancora da definire. Vedere [Politica di licenza](LICENSE_POLICY.md).

Per ricreare lo ZIP dei sorgenti, esegui `python3 tools/package_source.py ../Gioco-Matematica-sorgenti.zip`.
