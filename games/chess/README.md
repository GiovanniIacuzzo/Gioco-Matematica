# Scacco Tattico

Dalla schermata della squadra scegli Tutorial, Esplora o Torneo. Tocca prima il pezzo e poi la destinazione, oppure trascina. I punti indicano case libere, gli anelli indicano catture. Il colore in basso è il tuo. In caso di promozione puoi scegliere tra quattro pezzi.

- Tutorial propone una cattura, una forchetta e un matto sull’ultima traversa.
- Esplora offre 15 posizioni. Le prime tre illustrano l’infilata, lo scacco di scoperta e la forchetta di pedone. Il primo indizio seleziona il pezzo, il secondo mostra la mossa.
- Il torneo sceglie 3 posizioni fra 15 riservate. Vedi [regole e punteggi](../../docs/torneo.md).

Le posizioni sono composizioni originali. Nei problemi di materiale si segue una variante didattica con risposta prestabilita. Nei problemi di matto bisogna dare scacco a ogni mossa. Il test esplora tutte le risposte legali a ogni scacco e verifica che la combinazione sia unica. La difficoltà è una stima basata sulla lunghezza della sequenza.

## Sviluppo

Il file principale è `web/main.ts`. La logica della scacchiera è in `web/engine.mjs`, le posizioni in `web/puzzles.mjs`, la grafica in `web/pieces.mjs` e l’interfaccia in `web/ui.mjs`. La posizione iniziale usa i primi due campi FEN. Tutti gli esercizi iniziano senza diritti di arrocco o presa al varco. Il motore è dedicato ai problemi, non gestisce partite complete. Gli indici del torneo sono definiti in `shared/sprint.ts` con l’offset dei tre tutorial applicato da `shared/cup.ts`. Conservare l’ordine dei puzzle per la riproducibilità.

Eseguire `node --test games/chess/tests/*.test.mjs` con Node 24. Per la sola anteprima locale usare `VITE_STATIC_DEMO=1 npm run dev` dopo `npm ci`. Per l’intera raccolta usare `npm run dev:game` con Emscripten attivo.
