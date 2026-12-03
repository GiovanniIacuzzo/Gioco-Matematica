# Ruscello

Un’avventura di matematica per la scuola superiore. Devia l’acqua con i tronchi, guarda come cambiano le misure e porta acqua ai mulini.

## Giocare

Dopo la pubblicazione, il gioco si apre dal browser su [GitHub Pages](https://giovanniacuzzo.github.io/Gioco-Matematica/). Gli studenti possono usare il sito statico senza installare nulla. I progressi sono salvati nel browser usato per giocare.

- Seleziona **Gioca** e apri il primo livello sul sentiero.
- Tocca o clicca sulla mappa per posare un tronco. Trascinalo per spostarlo. Usa la maniglia, la rotellina, due dita o **Q/E** per ruotare il tronco selezionato. Sulla mappa, le frecce muovono il cursore, **Invio** posa o seleziona e **Alt + frecce** sposta il tronco.
- **Griglia** e **Vettori** aggiungono misure sulla mappa. La formula sopra la mappa e la spiegazione sotto cambiano con la partita.
- Avvia la prova e segui la portata o il volume sui grafici. La prova dura 12 secondi simulati. Il pulsante **Velocità ×2** accelera la riproduzione.
- Le stelle premiano l’obiettivo, il punteggio alto e il risparmio di tronchi. Il **Quaderno** conserva le schede sbloccate con le misure di una prova vinta. La modalità insegnante sul sentiero mostra gli argomenti e le domande per la classe.
- Completando il secondo capitolo si sblocca **Sfida libera**. Il seed si trova nelle impostazioni avanzate.

## Sviluppo locale

Usa Node.js 22 o successivo. Il progetto non richiede pacchetti esterni per il gioco.

```bash
npm test
npm run analyze
npm start
```

Apri [http://localhost:8000](http://localhost:8000). Se la porta è occupata, usa `npm start -- 8001`.

I test riproducono l’intero percorso, le tre stelle di ogni livello, la ripetibilità dei seed, il bilancio e la formattazione. Per il collaudo visivo facoltativo, usa `node tools/browser-check.mjs` mentre il server è avviato con Playwright e Chromium disponibili. Se Playwright è installato fuori dal progetto, imposta `PLAYWRIGHT_MODULE` al percorso del modulo `playwright/index.mjs`. Gli screenshot vanno in `/tmp/ruscello-screenshots` o nella cartella indicata da `RUSCELLO_SCREENSHOTS`.

## Pubblicazione su GitHub Pages

Nel repository GitHub apri **Settings → Pages**, imposta **Source → GitHub Actions**, poi esegui il workflow **Pubblica Ruscello su GitHub Pages** oppure aggiorna il ramo `main`. Il workflow verifica il gioco e pubblica `index.html` e `src/` con tutti i percorsi relativi alla cartella del repository.

## Motore e apprendimento

Il terreno è discretizzato in celle quadrate da 10 unità di mappa. Ogni cella accumula un volume. La portata tra celle dipende dalla differenza tra le superfici libere e dalla parte del lato in comune lasciata libera dai tronchi. Il posizionamento è continuo. Il motore avanza in passi di 0,05 s, limita gli scambi all’acqua disponibile e conserva il bilancio tra sorgente, mulini, presa e accumulo nel ruscello.

Il modello trascura inerzia, sormonto dei tronchi e allagamento delle sponde. Sfumature, schiuma e vortice della presa sono effetti della vista. Le ruote usano le portate dell’ultimo passo. Il grafico di portata usa il valore effettivo di ciascun passo e la somma delle aree dei rettangoli dà il volume nel modello discreto.

Il punteggio somma i volumi pesati, con coefficienti 1 per il mulino vicino, 3 per il lontano e −1 per la presa. La quota percentuale didattica usa come denominatore l’acqua consegnata ai due mulini. La fase di calibrazione di Sfida libera prova più disposizioni in un Web Worker, confronta i risultati entro il budget e conserva un seed di riserva.

Vedi [ROADMAP.md](ROADMAP.md) per i collaudi, [DECISIONS.md](DECISIONS.md) per le scelte di prodotto e [CREDITS.md](CREDITS.md) per gli asset.
