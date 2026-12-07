# Ruscello — repository preliminare

Versione **0.0.1-scaffold**. Base modulare per un puzzle 2D sull'acqua.
Questa consegna NON contiene ancora un gioco completo né un solutore di fluidi.
La pagina web è un pannello di avvio del progetto, non una simulazione dimostrativa.

## Inizia da qui

1. Leggi `docs/STATUS.md` e `docs/architecture/repository.md`.
2. Esegui i controlli C++ descritti sotto.
3. Avvia la pagina web e consulta `docs/ROADMAP.md`.
4. Completa la specifica matematica prima di implementare la fisica.

## C++ nativo

Richiede CMake >= 3.24 e un compilatore C++20.

```sh
cmake --preset native-debug
cmake --build --preset native-debug
ctest --preset native-debug
./build/native-debug/apps/sim-cli/ruscello-sim --status
```

Su Windows l'eseguibile avrà estensione `.exe`; con generatori multi-configurazione
può trovarsi nella sottocartella `Debug`. I preset usano un generatore a configurazione
singola. Consulta `docs/development/build.md` per la configurazione manuale.

## Applicazione web

Richiede Node.js >= 22.12 e npm. Dalla radice:

```sh
npm ci
npm run typecheck
npm test
npm run dev
```

Apri l'indirizzo stampato da Vite. `npm run build` genera `apps/web/dist`.
L'applicazione si avvia anche senza WebAssembly: segnala esplicitamente l'assenza del motore.
La compilazione WebAssembly è descritta in `bindings/wasm/README.md`.

## Stato e confini

- Implementati: configurazioni di build, validazione della configurazione, ciclo di vita
  della simulazione, API C, wrapper TypeScript, Worker, pannello web, controlli di base.
- Pianificati: solutore PIC/FLIP, pressione, viscosità, terreno scavabile, renderer del
  liquido, gameplay completo, asset definitivi, PWA e verifiche scientifiche.
- `advance()` restituisce `not_implemented`: il tempo non avanza e nessuna acqua fittizia
  viene presentata come soluzione di equazioni differenziali.
- Eigen è predisposto come dipendenza opzionale, non richiesto per compilare lo scheletro.

I file `.hpp`/`.cpp` dei moduli futuri contengono contratti iniziali e punti di ingresso
documentati; non sono algoritmi numerici già completati.

## Documentazione

- `docs/architecture/`: dipendenze, protocolli e struttura.
- `docs/mathematics/`: modello candidato e specifiche da completare.
- `docs/game/`, `docs/art/`, `docs/education/`: gioco, stile e rivelazione matematica.
- `docs/verification/`: controlli infrastrutturali e futura verifica numerica.
- `docs/DELIVERY_CHECKS.md`: controlli realmente eseguiti sulla consegna.

Licenza del progetto da decidere prima della pubblicazione; vedere `LICENSE_POLICY.md`.
