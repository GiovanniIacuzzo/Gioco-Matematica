# Marble Star Challenge

## Installazione su una copia modulare

Ferma Vite con Ctrl+C. Conserva una copia del vecchio modulo se hai personalizzazioni locali. Sostituisci solo la directory `games/marble` con quella dell'archivio. Evita un doppio livello `games/marble/marble`. Non copiare file in `apps/web/public/wasm`.

Nel terminale alla radice della repository, con le dipendenze già installate, esegui

```sh
source "$HOME/emsdk/emsdk_env.sh"
nvm use 24.22.3
npm run dev:marble
```

Apri http://127.0.0.1:5173/. Il comando ricompila il modulo WebAssembly con la nuova funzione per portali e molle. Se il browser mostra la vecchia versione, ricarica senza cache. Il comando `npm run dev:game` prepara entrambi i giochi.

## Prova di orientamento

1. Apri **Tutorial** e mostra la prima rampa. Cambia la pendenza con il cursore. Chiedi alla squadra di prevedere cosa accadrà prima di aggiungere la curva. La linea tratteggiata non fa parte della pista.
2. In **Esplora** scegli una delle 30 sfide. La 2 richiede un cambio di verso, la 11 introduce il vertice, la 21 il portale e la 30 due piste con la stessa geometria per entrambe le palline. Usa la scia per discutere gli errori. La coordinata indicata sul piano riguarda il puntatore. Il centro della pallina passa sopra la curva e può staccarsene.
3. Per competere, apri **Torneo** direttamente dal gioco. Imposta nome della squadra, codice e durata. Esempio con codice ORBITA e 12 minuti. Tutti ricevono le stesse prove 7, 20 e 28. Per un altro turno puoi cambiare codice. Codici diversi possono produrre prove in comune.
4. Si può passare fra le tre prove, anche saltandone una. Il tempo continua in caso di ricarica o uscita. Ritornando si ritrovano la prova, i record e la scadenza. Le piste in modifica e il volo corrente non vengono ripristinati. Scaduto il tempo si registra il punteggio già raggiunto dal volo attivo nel browser. Le prove mai giocate valgono zero.
5. Concludi la gara dal pulsante sotto il lancio oppure attendi la scadenza. Salva il JSON. Sulla stessa postazione usa **Nuova gara** per un'altra squadra. Su più computer raccogli i JSON e importali tramite **Unisci risultati** nella classifica di una gara con lo stesso codice e la stessa durata. Ogni ID è contato una sola volta. Per il riepilogo finale esporta nuovamente la classifica.

## Punteggi e salvataggi

| Percorso | Punti | Dove si salvano |
|---|---|---|
| Tutorial originale | 3 × 100, stelle proporzionali | Sessione comune già esistente e servizio Node |
| Esplora | 30 × 100 | Record per sessione nel browser e download JSON |
| Torneo | 3 × 100 | Gare nel browser e download JSON |

Nelle nuove sfide le stelle ordinarie valgono fino a 80 punti, con arrotondamento per difetto. Il diamante vale 5. Raccogliendo tutte le stelle ordinarie si guadagnano 15 punti di efficienza, meno 5 per ogni curva oltre il riferimento indicato. Il riferimento è un obiettivo di gioco, senza pretesa di ottimalità. Vale il miglior lancio di ogni prova. In caso di parità conta il tempo fra avvio e consegna della gara. Il numero di tentativi non costa punti.

Il menu generale conteggia solo i tre livelli del tutorial. Una volta completati puoi tornare al menu e aprire Esplora o Torneo. La sessione resta attiva fino alla conferma di **Concludi sessione**. Scegli **Nuova squadra** per ricominciare a zero. Per il ripristino rapido consulta la [guida della postazione](../../docs/POSTAZIONE.md).

I dati sono locali all'origine del browser. I nuovi punteggi non vengono scritti automaticamente dal servizio Node in `results/`. La classifica è pensata per un evento assistito. Non verifica l'identità delle squadre e non protegge da modifiche ai file o all'orologio. Importa solo risultati delle postazioni dell'evento. Evita due tornei in contemporanea nello stesso profilo.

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
