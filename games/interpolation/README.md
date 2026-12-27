# Curve Architect

Costruisci la pista interpolando i nodi. Il gioco usa il motore WebAssembly di Marble. Per avviarlo segui la [guida generale](../../README.md#avvio-locale) e scegli Curve Architect nel menu.

Il [torneo](../../docs/torneo.md) comprende cinque prove. `web/finals.ts` aggiunge un bersaglio per pista. Le modalità Tutorial ed Esplora mantengono le configurazioni di `web/levels.ts`.

## In classe

Clicca per aggiungere un nodo, trascinalo per spostarlo. I triangoli rossi sono vincoli fissi. Le ascisse devono essere diverse. Per inserire un punto tramite coordinate, premi + se c'è già una selezione. Canc o clic destro elimina un nodo. Cmd+Z annulla. Spazio lancia. R interrompe mantenendo i nodi. Da capo ripristina la configurazione iniziale.

Raccogli le stelle e raggiungi i doppi anelli. Le barre fanno rimbalzare la pallina, le zone con una croce la fermano. Nelle piste doppie la pallina blu raccoglie le stelle dorate e quella rosa le stelle rosa. Il punteggio assegna 60 punti proporzionali alle stelle, 15 per gli arrivi e un bonus a percorso completo pari a 25 / (1 + 0,25 × nodi liberi in eccesso). I nodi fissi sono gratuiti. La soluzione di riferimento è verificata, senza garanzia di minimalità.

Per mostrare l'effetto Runge scegli Esplora, sfida 21, Verso i bordi. Prova prima sette nodi uniformi, poi sette nodi di Chebyshev. Confronta la partenza e lo scarto dalla traccia verde.

## Sviluppo

I componenti visivi riutilizzabili sono in shared/track. Livelli, interpolazione, comandi e tornei di Curve Architect restano in games/interpolation. Dalla radice esegui npm test e npm run build. I percorsi di riferimento sono in tests/routes.json nella cartella del gioco. Il generatore tests/generate.mjs va eseguito dalla cartella del gioco e riscrive web/levels.ts e tests/routes.json.
