# Curve Architect nella raccolta

Aggiornamento per Gioco-Matematica, basato sul commit c90fe2e. Lo ZIP include il modulo completo e i file modificati per il menu, l'interfaccia condivisa, le sessioni, il servizio risultati e i test. Mantieni i percorsi dello ZIP. Se hai modificato i file comuni in locale, confrontali prima di sovrascriverli. Il vecchio menu.patch non serve più e non deve essere applicato.

## Prova locale su Mac

Chiudi gli eventuali server aperti con Ctrl+C. Dalla radice della repository, con lo ZIP nella cartella Download, esegui

    unzip -o ~/Downloads/Curve-Architect-Integrato.zip
    nvm use 24.22.3
    node games/interpolation/start.mjs

Apri http://127.0.0.1:5173/ e crea la squadra una volta sola. Questo comando avvia la raccolta completa e il servizio di salvataggio sulla porta 4174. Usa i binari di Marble già presenti in apps/web/public/wasm. Se mancano le dipendenze esegui npm ci. Il comando dev:marble resta dedicato a Marble.

## Flusso di gioco

- Dal menu scegli Tutorial, Esplora o Torneo in Curve Architect. La freccia in alto a sinistra riporta alla stessa squadra. La squadra si cambia e la sessione si conclude dal menu generale.
- Il tutorial assegna fino a 300 punti, arrotondati all'intero per ciascuna prova. Come in Marble, il gioco conserva il miglior punteggio per ogni livello finché tutti e tre hanno un tentativo concluso. A quel punto il tutorial è definitivo. Esplora e Torneo restano disponibili.
- Esplora apre la selezione delle 30 piste in sei gruppi. Puoi scegliere anche la trentesima subito. Il contorno indica la pista corrente e le caselle verdi mostrano i record. Le frecce ai lati del numero cambiano livello. Riapri Esplora per tornare alla griglia.
- Per un torneo confrontabile usa lo stesso codice e la stessa durata. Tre sfide, 6, 12 o 18 minuti. Il timer continua anche tornando al menu. Classifica · Concludi gara apre il riepilogo. La pausa è disattivata in gara.
- La scorciatoia Option + Maiusc + R apre il ripristino comune. Invio conferma. Se necessario apri http://127.0.0.1:5173/?ripristino=1 per accedere al pannello della postazione.

## In classe

Clicca per aggiungere un nodo, trascinalo per spostarlo. I triangoli rossi sono vincoli fissi. Le ascisse devono essere diverse. Per inserire un punto tramite coordinate, premi + se c'è già una selezione. Canc o clic destro elimina un nodo. Cmd+Z annulla. Spazio lancia. R interrompe mantenendo i nodi. Da capo ripristina la configurazione iniziale.

Raccogli le stelle e raggiungi i doppi anelli. Le barre fanno rimbalzare la pallina, le zone con una croce la fermano. Nelle piste doppie la pallina blu raccoglie le stelle dorate e quella rosa le stelle rosa. Il punteggio assegna 60 punti proporzionali alle stelle, 15 per gli arrivi e un bonus a percorso completo pari a 25 / (1 + 0,25 × nodi liberi in eccesso). I nodi fissi sono gratuiti. La soluzione di riferimento è verificata, senza garanzia di minimalità.

Per mostrare l'effetto Runge scegli Esplora, sfida 21, Verso i bordi. Prova prima sette nodi uniformi, poi sette nodi di Chebyshev. Confronta la partenza e lo scarto dalla traccia verde.

## Dati e sviluppo

Le nuove sessioni della raccolta valgono 900 punti, 300 per gioco. Le precedenti sessioni attive vengono aggiornate al salvataggio. Quelle già chiuse restano su 600. I tentativi del tutorial sono nel file di sessione in results/. I record di esplorazione e le classifiche restano nel browser. I dati della vecchia prova autonoma sulla porta 5175 restano separati. Puoi importare le classifiche dei tornei da un JSON esportato con la versione precedente in Torneo, Classifica e risultati, Importa.

I componenti visivi riutilizzabili sono in shared/track. Livelli, interpolazione, comandi e tornei di Curve Architect restano in games/interpolation. Dalla radice esegui npm test e npm run build. I percorsi di riferimento sono in tests/routes.json nella cartella del gioco. Il generatore tests/generate.mjs va eseguito dalla cartella del gioco e riscrive web/levels.ts e tests/routes.json.
