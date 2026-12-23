# Struttura e responsabilità

Il browser apre `apps/web/index.html`. Il modulo `apps/web/src/app/bootstrap.ts` mostra il menu e importa dinamicamente il gioco selezionato. I giochi leggono i dati di squadra da `shared/session.ts` e non si importano fra loro.

| Percorso | Responsabilità |
|---|---|
| `apps/web/` | Menu, avvio, configurazione Vite, cache e risorse pubbliche |
| `shared/` | Catalogo, sessione di squadra e registrazione offline |
| [games/marble](../../games/marble/README.md) | Marble Star Challenge |
| [games/ruscello](../../games/ruscello/README.md) | Ruscello |
| `tools/build/` | Avvio dei processi e copia dei moduli compilati |
| `tools/results/` | Verifica e salvataggio dei risultati |
| `tests/` | Contratti comuni, prove di integrazione e browser |
| `assets/` | Sorgenti e provenienza delle icone della raccolta |

Ogni gioco dichiara i propri target CMake. La radice applica le opzioni comuni e aggiunge le due cartelle. La modalità Marble compila solo il target `marble_wasm`. La distribuzione completa richiede entrambi i motori per la cache offline.

Per mantenere il formato dei dati, le prove di Marble salvano una sessione v2 con Ruscello non giocato. La schermata mostra i 300 punti disponibili in prova. Il formato completo continua a prevedere 600 punti.
