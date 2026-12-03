# Ruscello

Un’avventura di matematica per la scuola superiore. Devia l’acqua con i tronchi, guarda come cambiano le misure e porta acqua ai mulini.

## Giocare

Dopo la pubblicazione, il gioco si apre dal browser su [GitHub Pages](https://giovanniiacuzzo.github.io/Gioco-Matematica/). Gli studenti possono usare il sito statico senza installare nulla. I progressi sono salvati nel browser usato per giocare.

- Apri **Strumenti → Archivio dei mulini** e scegli un livello. La mappa parte asciutta. Con **Sonda** scegli un’area e scopri per cinque secondi la direzione e la profondità approssimative. I sondaggi sono limitati.
- Tocca o clicca per posare un tronco. Trascinalo per spostarlo. Usa maniglia, rotellina, due dita sul tronco o **Q/E** per ruotarlo. Nel livello degli angoli scrivi invece l’inclinazione calcolata.
- Trascina un punto vuoto per spostare la mappa. Allarga o stringi due dita fuori dai tronchi per lo zoom. I pulsanti sotto la scena fanno la stessa cosa. Con la tastiera, le frecce muovono il cursore, **Invio** posa o seleziona e **Alt + frecce** sposta il tronco.
- Prima della prova scrivi la previsione del gruppo. Alla fine puoi confrontare valore previsto e misurato e vedere errore assoluto e relativo. I tre riconoscimenti premiano il traguardo, il punteggio alto e la previsione precisa. Se il valore misurato è zero, si usa il margine minimo indicato e l’errore relativo non è definito per una previsione diversa da zero.
- Hai tre giornate per variante. Una prova avviata costa una giornata, anche se lasci la schermata. A giornate esaurite puoi ricominciare con una variante geometrica. Il conto alla rovescia di pianificazione (60 s) è facoltativo e allo scadere blocca i tronchi. La prova dura fino a 12 s simulati e si può riprodurre al doppio della velocità.
- Leggi il **Bollettino** quando compare. Indica se aspettarti una piena, quale dislivello fa cedere un tronco, dove può esondare l’acqua e quale portata serve alla ruota.
- Il **Quaderno** conserva le misure di una prova vinta. La modalità insegnante aggiunge domande e un calcolo cooperativo sul risultato. Con una risposta corretta si ottiene una sonda in più per la variante.
- Completando il secondo capitolo si sblocca **Sfida libera**, con reti a isola, stagni, anse e affluenti. Le impostazioni avanzate permettono di ricaricare un seed in difficoltà media o alta.

### Modalità Classe

Apri **Strumenti → Apri classe**. Genera o inserisci un codice, scrivi i nomi delle squadre e prepara la classe. Ogni squadra riceve la stessa rete e le stesse condizioni ma ha giornate e sondaggi propri. Il codice si può ricopiare su altri dispositivi. La classifica è locale sul dispositivo e ordina traguardo, punteggio ed errore assoluto. Confronta i grafici dei tentativi e delle previsioni quando le squadre hanno consegnato i turni.

## Sviluppo locale

Usa Node.js 22 o successivo. Il progetto non richiede pacchetti esterni per il gioco.

```bash
npm test
npm run analyze
npm run difficulty
npm start
```

Il comando stampa l’indirizzo locale e apre il browser da un terminale interattivo. Se la porta richiesta è occupata, ne seleziona una libera. Usa `RUSCELLO_NO_OPEN=1 npm start` per il solo server.

I test riproducono l’intero percorso, le tre stelle di ogni livello, la ripetibilità dei seed, il bilancio, gli incidenti, il codice condiviso e la formattazione. Il [rapporto di difficoltà](DIFFICULTY.md) contiene i risultati per ogni livello. Per il collaudo visivo facoltativo, usa `node tools/browser-check.mjs` mentre il server è avviato con Playwright e Chromium disponibili. Se Playwright è installato fuori dal progetto, imposta `PLAYWRIGHT_MODULE` al percorso del modulo `playwright/index.mjs`. Gli screenshot vanno in `/tmp/ruscello-screenshots` o nella cartella indicata da `RUSCELLO_SCREENSHOTS`.

## Pubblicazione su GitHub Pages

Nel repository GitHub apri **Settings → Pages**, imposta **Source → GitHub Actions**, poi esegui il workflow **Pubblica Ruscello su GitHub Pages** oppure aggiorna il ramo `main`. Il workflow verifica il gioco e pubblica `index.html` e `src/` con tutti i percorsi relativi alla cartella del repository.

## Motore e apprendimento

Il terreno è discretizzato in celle quadrate da 10 unità di mappa. Ogni cella accumula un volume. La portata tra celle dipende dalla differenza tra le superfici libere e dalla parte del lato in comune lasciata libera dai tronchi. Il posizionamento è continuo. Il motore avanza in passi di 0,05 s, limita gli scambi all’acqua disponibile e conserva il bilancio tra sorgente, mulini, presa e accumulo nel ruscello.

Il modello usa una rete di celle, con uno o due ingressi e prelievi a capacità limitata. In modalità alta, una frazione della portata del passo precedente rimane nel nuovo passo. Quando la superficie supera l’altezza assegnata al tronco, si apre una frazione aggiuntiva della faccia. Questa approssimazione resta conservativa e rappresenta il ritardo degli scambi, senza risolvere le equazioni complete delle onde. Il campo allagato è una destinazione del bilancio. Sfumature, schiuma e vortice della presa sono effetti della vista. Le ruote usano le portate dell’ultimo passo. Il grafico di portata usa il valore effettivo di ciascun passo e la somma delle aree dei rettangoli dà il volume nel modello discreto.

Il punteggio somma i volumi pesati, con i coefficienti dichiarati nel livello. La mappa introduttiva usa 1 per il vicino, 3 per il lontano e −1 per la presa. La quota percentuale didattica usa come denominatore l’acqua consegnata ai due mulini. La fase di calibrazione di Sfida libera prova più disposizioni in un Web Worker, confronta i risultati entro il budget e conserva un seed di riserva.

Vedi [ROADMAP.md](ROADMAP.md) per i collaudi, [DECISIONS.md](DECISIONS.md) per le scelte di prodotto e [CREDITS.md](CREDITS.md) per gli asset.

## Pannello insegnante

Apri **Strumenti → Pannello insegnante**. Il PIN iniziale è **2468** e può essere cambiato con un PIN di 4–8 cifre. Il PIN protegge l’accesso dall’uso accidentale sul dispositivo condiviso. I dati sono locali al browser e non richiedono un account.

Il pannello modifica giornate, durata del timer, aiuti, livello di approfondimento, domanda e tolleranza. Puoi indicare una risposta di riferimento. Il risultato la distingue dalla misura prodotta dal modello. Puoi anche assegnare stelle, aprire un livello già bloccato, modificare una scheda e ripristinare separatamente dati e punteggi. I ripristini e le importazioni di configurazione richiedono conferma.

In **Editor mappa** scegli una mappa, seleziona la sorgente o un’uscita e spostala col puntatore o con le coordinate. I raccordi del letto seguono il punto spostato. Salva la mappa con un nome per trovarla sul sentiero dopo aver ricaricato la pagina. **Esporta JSON** conserva sul file configurazione, mappe, Quaderno e progressi.

La modalità lezione è separata dai progressi degli studenti. Durante la dimostrazione consente pausa, un passo del simulatore, velocità ridotta e riavvolgimento all’inizio della stessa prova. Nei livelli della campagna può sovrapporre una disposizione verificata. Per mostrare una mappa personale senza una soluzione automatica basta aprirla dal pannello.

## Laboratorio numerico

Apri **Strumenti → Apri il Laboratorio**. Puoi cambiare il passo del bacino di Eulero, il numero di celle della diffusione, provare un passo fuori soglia, controllare il lago a riposo e confrontare tre discretizzazioni davanti a un tronco obliquo. **Verifiche** ricalcola gli ordini di convergenza con quattro raffinamenti. Il [rapporto numerico](docs/laboratorio-numerico.md) documenta ipotesi e limiti. I livelli precedenti mantengono le proprie regole e il modello usato per calibrarli.

## Il viaggio del modellista

**Gioca** apre la mappa 3D con 22 tappe in sei capitoli, dalle ipotesi alla difesa del villaggio. Il ciclo della modellistica resta in alto e indica l’operazione che stai svolgendo. Ogni tappa dispone di tentativi limitati e fino a tre aiuti. Le risposte verificate entrano nel Quaderno. Il menu **Strumenti** raccoglie Laboratorio, Classe, Pannello insegnante e Archivio dei mulini.

Nel finale, usa il parametro K scelto con le misure di calibrazione, sposta il tronco e moltiplica l’area del riquadro per la profondità media del modello semplice e inserisci la tua previsione in m³. La verifica usa il modello di Saint-Venant. Per vincere devono tornare sia il progetto (volume entro il limite) sia la previsione (entro il margine). La [guida per l’insegnante](docs/guida-insegnante.md) raccoglie prerequisiti, domande, soluzioni e condizioni di sconfitta.

Il titolo e il progetto finale includono un **diorama 3D**. Trascina il plastico o usa le frecce per inclinarlo. Attiva la **Lente del modellista** e tocca una cella, oppure premi Invio, per leggere profondità, quota della superficie e velocità. Su dispositivi senza WebGL resta la planimetria. [Guida di stile](docs/stile.md)
