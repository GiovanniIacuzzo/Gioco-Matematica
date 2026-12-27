# Marble Star Challenge

Costruisci una pista con rette, parabole e sinusoidi. Il tutorial introduce la pendenza, la curvatura e i raccordi. Esplora propone 30 sfide. Per giocare segui la [guida generale](../../README.md) oppure usa `npm run dev:marble` per la sola postazione Marble.

## Torneo

Le [cinque prove](../../docs/torneo.md) aggiungono una stella e impongono la raccolta in ordine. Il codice in `web/finals.ts` trasforma una copia della missione, lasciando invariato l’allenamento. Per ogni prova si possono ottenere fino a 80 punti per le stelle principali, 15 per l’efficienza a raccolta completa e 5 per il bonus. Ogni curva oltre il riferimento riduce di 5 punti il premio di efficienza, fino a zero.

Consulta la [specifica del tutorial](../../docs/game/marble-star-challenge.md) per grammatica, modello e verifiche numeriche.

## Regole e modello

I 6 gruppi comprendono rampe, raccordi, parabole, sinusoidi, varchi e molle, doppia pista. Le stelle numerate vanno attraversate in ordine. Un bersaglio preso fuori sequenza richiede un nuovo passaggio. I dischi rossi fermano la pallina che li tocca. Nei livelli doppi l'altra può proseguire. Le barre del tutorial restano solide.

Il piano misura 10 × 10 unità. Ogni pallina usa la stessa dinamica C++ a 240 Hz del tutorial. I due dischi sono indipendenti e attraversano le stesse superfici. Il controllo dei bersagli usa il segmento percorso dal centro in ciascun passo. Gli ostacoli mobili oscillano verticalmente con legge y(t) = y₀ + A sin(3t) e il test usa lo spostamento relativo fra due istanti. Le regole sono valutate dal modulo web nell'ordine pericolo, stelle, trasferimento. Il portale trasferisce la pallina in B con velocità invariata. La molla impone una velocità verticale di +5,5 unità/s. Sono effetti di gioco a uso singolo. Il volo termina alla raccolta completa, all'arresto di tutte le palline, al comando manuale oppure dopo 18 secondi simulati.

## Sviluppo e collaudo

| File | Contenuto |
|---|---|
| `web/main.ts` | Avvio, navigazione e sessioni |
| `web/view.ts`, `web/marble.css` | Comandi e stile |
| `web/editor.ts`, `web/functions.ts` | Editor, parser e campionamento |
| `web/board.ts` | Piano, palline, scie e oggetti |
| `web/levels.ts`, `web/atlas.ts` | Tutorial e banca delle sfide |
| `web/mission.ts`, `web/competition.ts` | Meccaniche, punteggi e classifica |
| `core/`, `wasm/`, `web/engine.ts` | Simulazione e interfaccia WebAssembly |
| `tests/generate.mjs`, `tests/routes.json` | Generazione offline e soluzioni per l'organizzatore |

Dopo la prima compilazione WebAssembly, dalla radice esegui

```sh
npm run test:marble
node games/marble/tests/verify.mjs
cmake --preset native-release
cmake --build --preset native-release --target marble-numerical-tests
ctest --preset native-release -R marble
node tests/integration/marble-wasm.mjs
```

Solo per rigenerare le sfide modifica `tests/generate.mjs` ed esegui `node games/marble/tests/generate.mjs`. Questo riscrive `web/atlas.ts` e `tests/routes.json`. Esegui poi la verifica su tutte le piste. I percorsi di esempio dimostrano che esiste una soluzione. La difficoltà percepita e l'esistenza di scorciatoie vanno valutate con i giocatori.
