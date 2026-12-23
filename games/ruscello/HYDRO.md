# Hydro Challenge

Aggiornamento per Gioco-Matematica, commit 969d572. Estrai lo ZIP nella radice mantenendo i percorsi interni e sostituendo i file omonimi. Se hai modifiche locali sugli stessi file confrontale prima di estrarre. Non servono nuove dipendenze.

## Avvio

Con Emscripten 4.0.10 già attivo, dalla radice esegui

    nvm use 24.22.3
    npm run dev:game

Apri http://127.0.0.1:5173/ e crea la squadra. Se il terminale non trova emcmake, esegui prima source "$HOME/emsdk/emsdk_env.sh". Il comando ricompila i motori e avvia il servizio risultati sulla porta 4174.

## Una prova di orientamento

1. Apri Tutorial. Trascina la pala da sotto la diga gialla fino all'uscita inferiore passando per le tre stelle. Premi Apri la diga.
2. Guarda i quattro contatori e chiedi dove siano finiti i litri che mancano nel bacino. Dopo la prova apri Come scorre l’acqua? per vedere il grafico e la portata media.
3. Premi Riprova. Prova a ridurre l'area scavata. Il costo è misurato in celle, con un'unità per ogni cella rimossa e una per ogni cella di barriera.
4. Nella terza guida scava due percorsi uguali sotto la diga. Poi prova a restringerne uno. La simmetria delle aperture e la geometria a valle influenzano insieme le quantità.
5. In Esplora, tutte le 30 mappe sono selezionabili. Dalla sfida 16 si possono tracciare argini, usare un divisore o regolare l'apertura. Dalla 21 si aggiungono paratie mobili e ritardo di apertura. Il tempo della simulazione decorre anche prima che si apra la valvola.

Le fasce rosa sono zone di scarico. Le aree circolari rosse devono restare asciutte. Le rocce grigie sono fisse. Le barriere e i divisori si disegnano per trascinamento. La pala rimuove anche le barriere. Il progetto è bloccato dall'avvio della simulazione fino a Riparti. Da capo ripristina la mappa, Annulla torna indietro di un'operazione.

Spazio apre la diga, R riparte mantenendo il progetto, Cmd/Ctrl Z annulla. Con il campo a fuoco usa frecce e Invio per agire sulla griglia. Il ripristino comune si apre con Option + Maiusc + R sul Mac. Invio conferma. In alternativa apri http://127.0.0.1:5173/?ripristino=1.

## Punti e squadre

Il risultato usa i volumi alla fine della simulazione. Un singolo bacino richiede un minimo. Più bacini hanno intervalli di tolleranza indicati dalle fasce verdi. Gli scarti oltre la tolleranza riducono i 50 punti della distribuzione in proporzione alla somma dei minimi richiesti. Le stelle valgono 20 punti in totale. Servono almeno 2 L contemporaneamente nell'area di ogni stella. La sicurezza vale 10 punti quando si raggiungono tutti i volumi senza bagnare le zone protette. Con tutti gli obiettivi raggiunti si aggiungono fino a 20 punti di efficienza, in proporzione al rapporto fra costo di riferimento e costo effettivo. Il costo di riferimento è verificato, senza garanzia di minimalità.

Come negli altri giochi, il tutorial salva il miglior risultato di ciascun livello fino alla conclusione di tutte e tre le prove. Allora il totale diventa definitivo. Il tutorial contribuisce per 300 punti su 900. Archivio e servizio results mantengono l'identificatore ruscello e distinguono le regole hydro-v2. Un tutorial della vecchia versione già avviato si conclude con il gioco precedente. Crea una nuova squadra per provare le nuove guide.

Esplora e Torneo salvano i record separatamente nel browser. In torneo usa lo stesso codice e la stessa durata per tutte le squadre. Tre mappe, una per fascia di difficoltà. Il tempo continua anche uscendo dalla mappa. La pausa e i suggerimenti sono disabilitati. A parità di punti precede chi ha speso meno. Concludi gara salva il risultato nella classifica locale. Esporta JSON permette di unire le classifiche Hydro da più postazioni.

## Modello e controlli

Il motore C++/WebAssembly usa una griglia di 36 × 36 celle da 12,5 cm di lato. Il calcolo è bidimensionale. Una profondità convenzionale di 6,4 cm associa 1 L a una cella inizialmente piena. Le 400 particelle hanno un peso di 0,25 L ciascuna. I litri sono un modello didattico, senza calibrazione sperimentale. La simulazione procede a passi fissi di 1/240 s. Ogni quattro passi si misurano volumi, stelle e aree protette. Il grafico registra un campione ogni 0,05 s. Le frecce illustrano gli spostamenti di un sottoinsieme delle particelle. Le perdite indicano l'acqua presente nelle aree di scarico al momento della lettura.

Dopo la compilazione dei binari, esegui npm test oppure node --test games/ruscello/tests/hydro.test.mjs per verificare tutte le mappe. Senza il binario di Ruscello la verifica fisica viene saltata. Il controllo completo può richiedere qualche minuto. npm run build verifica i tipi e crea la distribuzione web.

Le mappe sono in web/hydro/levels.ts e i percorsi di riferimento in tests/hydro-routes.json. Il generatore facoltativo tests/calibrate.mjs va eseguito dalla cartella games/ruscello solo durante la progettazione dei livelli. Rigenera entrambi i file e ne sostituisce il contenuto.
