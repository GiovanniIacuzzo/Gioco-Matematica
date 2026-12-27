# Scacco Tattico

Il giocatore vede sempre il proprio colore in basso. Si gioca con due tocchi o trascinando. I punti indicano destinazioni libere e gli anelli indicano catture. Il selettore di promozione offre donna, torre, alfiere e cavallo.

## In classe

- **Tutorial** comprende tre posizioni introduttive. Usa Indizio e poi Mostra mossa.
- **Esplora** propone 30 posizioni raggruppate in sei capitoli. Tocca il nome del capitolo per aprire il selettore. Il livello 30 permette di provare la pianificazione della finale.
- **Torneo** sceglie cinque prove da un insieme di 22 posizioni riservate. Vedi le [regole](../../docs/torneo.md).
- **Disegna** abilita cerchi e frecce. Tocca una casa o trascina tra due case. Usa il pallino per cambiare colore e Muovi per tornare ai pezzi. Il tasto destro disegna anche in modalità di gioco. Ripetere il segno lo rimuove.
- **Audio** attiva un breve effetto di mossa. Il gioco parte in silenzio.
- **Classifica** confronta i risultati di scacchi consegnati nello stesso browser per codice e durata. Il CSV della raccolta rimane disponibile nel menu.

Il saldo è il materiale del proprio colore meno quello dell’avversario. Donna 9, torre 5, alfiere e cavallo 3, pedone 1. Il guadagno è la variazione del saldo dalla posizione iniziale. Questi valori non misurano la sicurezza del re o la qualità strategica di una posizione.

## Regole e limiti

Le posizioni usano i primi due campi della FEN. Non ci sono diritti iniziali di arrocco o presa al varco. Le combinazioni di materiale seguono una variante didattica prestabilita, con obiettivo specifico. L’avversario può avere altre risposte legali. Alcune prove di gara riprendono uno schema studiato a colori o colonne invertiti. Il motore analizza le difese dei matti a scacchi consecutivi e in allenamento mostra una risposta quando disponibile. Non valuta partite complete.

L’allenamento e la bozza sono locali. Nessun dato di allenamento entra nel voto. Al rientro si ricostruisce la posizione dai codici delle mosse e si ripristinano selezione della prova, errori, segni e piano. Le mosse completate del giocatore includono l’eventuale risposta automatica anche se si ricarica durante l’animazione. Il file ufficiale contiene i risultati e la scadenza, non il piano. I dati del browser possono essere cancellati o modificati da chi usa il dispositivo. Usare una sola scheda per postazione.

## Manutenzione

- `web/engine.ts` genera mosse legali ed esplora le difese. `web/match.ts` controlla stato, punteggi e bozze.
- `web/puzzles.ts` definisce le posizioni con ID stabili, obiettivo esplicito, sequenza UCI e spiegazione. Per aggiungere una gara assegnare una chiave permanente in `shared/chessSlots.ts` e usare il nome negli insiemi di `shared/sprint.ts`.
- `web/board.ts` gestisce pezzi, gesti, animazioni e segni. `web/ui.ts` governa le modalità. `web/main.ts` collega i servizi comuni. `web/preview.ts` serve alla demo autonoma.
- Con Node 24, eseguire `node --test games/chess/tests/*.test.mjs`. Dopo `npm ci`, usare `VITE_STATIC_DEMO=1 npm run dev` per provare gli scacchi o `npm run dev:game` con Emscripten per l’intera raccolta.
