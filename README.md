# Ruscello

Gioco matematico da browser. Piazza fino a due o tre tronchi secondo la mappa, osserva come cambia la corrente e misura quanta acqua raggiunge i mulini. La mappa in pixel art mostra il ruscello dall’alto.

## Avvio

Serve Node.js 22 o successivo. Apri il terminale nella cartella estratta e lancia:

```bash
node --version
npm test
npm run analyze
npm start
```

Apri [http://localhost:8000](http://localhost:8000). Il terminale resta aperto mentre giochi. Fermalo con Ctrl+C. Se la porta 8000 è già in uso, esegui `npm start -- 8001` e apri [http://localhost:8001](http://localhost:8001). Il progetto non ha pacchetti esterni da installare.

- `npm test` verifica ripetibilità, bilancio a ogni passo, punteggio, validità dei tronchi e risposta geometrica del flusso.
- `npm run analyze` mostra il confronto idraulico sulla mappa di riferimento e la calibrazione di più seed. Usa `npm run analyze -- ardesia ansa` per scegliere i seed.
- `npm start` serve il gioco sul computer locale.

«Nuova mappa» genera un ruscello e mostra il seed accettato. Per ripetere una sfida, inserisci il seed e premi «Carica seed», oppure apri l’indirizzo con il parametro `?seed=`. La verifica avviene in un Web Worker. La mappa visibile resta giocabile durante l’attesa.

Fai clic su un punto libero per posare un tronco verticale. Clicca su un tronco per selezionarlo e trascinalo per spostarlo. Puoi usare anche il modulo sotto la mappa per posare o modificare un tronco con coordinate decimali e per rimuoverlo. Le coordinate partono dall’angolo in alto a sinistra. A 0° il tronco è orizzontale, a 90° è verticale. Il rettangolo deve rimanere interamente nella mappa e i tronchi non possono sovrapporsi. Puoi posarli sulle sponde asciutte.

Prova **ardesia** per una sfida a due tronchi in cui un buon primo intervento può bastare. Prova **ansa** per una mappa con un affluente in più verso la presa e un budget di tre tronchi. Vince qualsiasi disposizione il cui punteggio a fine prova raggiunge l’obiettivo esposto.

Il contorno verde indica una posizione valida, quello corallo con una croce indica una posizione non valida. L’anteprima colora l’acqua in base alla profondità e orienta le scie secondo la corrente alla fine di una prova simulata con la disposizione corrente. «Avvia prova» riparte dal bacino asciutto e blocca le modifiche per 12 secondi. «Azzera prova» conserva i tronchi e torna all’anteprima. «Ripeti prova» riparte con gli stessi tronchi.

## Come lavorare con Codex

Quando il progetto è nel tuo repository GitHub, aprilo in Codex e assegna un solo risultato verificabile per sessione. Le istruzioni in `AGENTS.md` valgono già per le modifiche successive. Puoi usare richieste brevi come questa:

> Migliora la visualizzazione del flusso al bivio e intorno alla presa. Voglio capire a colpo d’occhio cosa cambia quando sposto un tronco.

Codex può fare la modifica, eseguire le verifiche e riportarti come provarla. Il controllo finale da parte tua è giocare una prova in browser. Se qualcosa non ti convince, descrivi che cosa ti aspettavi e che cosa hai visto.

## Generazione e difficoltà

Il seed determina posizioni, orientamento, curve e larghezze. Alcune mappe hanno un canale aggiuntivo dalla biforcazione del ramo largo verso la presa. Il simulatore verifica che ciascun mulino riceva almeno 2 unità con la mappa vuota e prova rettangoli a posizioni e angoli diversi in più tratti distinti. Questi campioni servono a calibrare la sfida. Il giocatore può continuare a posare i tronchi a coordinate continue.

Una mappa media deve migliorare di almeno 9 punti con un tronco e di altri 5 con una coppia in tratti distinti, con un guadagno complessivo di almeno 20. Si concede un terzo tronco solo quando una terna agisce su tre tratti distinti e batte la coppia migliore provata di almeno 10 punti. L’obiettivo è il punteggio senza tronchi più il 72% (due tronchi) o l’80% (tre tronchi) del divario rispetto al miglior risultato provato entro il budget, arrotondato per difetto. La ricerca campiona alcune disposizioni e il massimo globale potrebbe essere più alto.

La generazione prova al massimo quattro varianti deterministiche del seed. Se nessuna passa i controlli, carica la riserva verificata `ardesia` e mostra quel seed anche nell’indirizzo.

## Moduli

- `src/levels/first.mjs` dichiara la mappa di riferimento e i parametri della prova. `src/levels/generated.mjs` genera e calibra le sfide.
- `src/core/level.mjs` convalida la definizione e calcola celle attive, quote, lati di scambio e zone di immissione e prelievo.
- `src/core/geometry.mjs` convalida i rettangoli orientati e calcola le frazioni di lato coperte.
- `src/core/simulation.mjs` integra il flusso e restituisce bilancio, punteggio e campi spaziali.
- `src/core/game.mjs` applica il budget del livello e gestisce gli interventi e il ciclo della prova.
- `src/web/` gestisce l’interazione e disegna il terreno e l’acqua. Le rocce sulle sponde sono decorative.

## Modello idraulico

Il terreno è l’unione di segmenti a estremità arrotondate, ciascuno con raggio e quote agli estremi. Il motore campiona il fondo al centro delle celle quadrate da 10 unità di mappa. La quota varia linearmente lungo ogni segmento e in una sovrapposizione prevale la quota più bassa. Le celle fuori dal letto sono impermeabili. Sorgente e uscite operano nelle celle del letto il cui centro ricade nelle rispettive zone circolari.

Ogni cella attiva conserva un volume. La profondità è il volume diviso per l’area idraulica della cella, espressa in unità di gioco. A ogni passo di 0,05 secondi si immette l’acqua, si applicano i prelievi e poi si calcolano gli scambi bidirezionali attraverso i lati condivisi. La portata richiesta è proporzionale alla differenza tra le superfici libere (quota più profondità) e alla frazione libera del lato. La frazione libera si ottiene intersecando il segmento del lato con i rettangoli orientati dei tronchi. Se le richieste superano il volume di una cella, i suoi deflussi vengono ridotti proporzionalmente. Gli scambi vengono applicati simultaneamente.

I tronchi operano a coordinate continue. La griglia approssima il contorno delle sponde e la corrente sulle quattro direzioni dei lati. Spostamenti piccoli possono lasciare uguale un lato completamente libero o coperto. I tronchi agiscono come barriere verticali senza sormonto e riducono la sola apertura delle facce, lasciando invariata la capacità di accumulo delle celle. Il modello è diffusivo e trascura inerzia, vortici e allagamento delle sponde.

Lo snapshot espone `spatial` con `cols`, `rows`, `cellSize` e tre array numerici per righe, dall’alto a sinistra. `depth` indica la profondità. `flowX` e `flowY` sono le componenti di portata dell’ultimo passo, ottenute mediando i contributi firmati delle due facce opposte per asse. X cresce verso destra e Y verso il basso. Il vettore indica la direzione locale e ha unità di volume al secondo. Le celle fuori dal letto hanno profondità e portata pari a zero. Il campo `rate` di ciascuna uscita indica il prelievo dell’ultimo passo e guida ruote e vortice. Le increspature e la schiuma sono effetti della vista.

Il bilancio della prova è dato da acqua iniettata = acqua consegnata ai mulini + acqua catturata + acqua rimasta. Il mulino vicino assegna 1 punto per unità, il lontano 3 e la presa sottrae 1 punto per unità catturata. La prova inietta 240 unità in 12 secondi.
