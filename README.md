# Matematica in gioco

Tre giochi a squadre per sperimentare con funzioni, interpolazione e strategia. [Guida alla prova locale del torneo](docs/torneo.md).

## Avvio della postazione

Da una cartella estratta, con nvm, Python 3, CMake ≥ 3.24 ed Emscripten 4.0.10 già installati, apri il terminale nella directory che contiene `package.json`.

```sh
source "$HOME/emsdk/emsdk_env.sh"
nvm install
nvm use
npm ci
npm run dev:game
```

Apri [la postazione](http://127.0.0.1:5173/) in una sola scheda. Scegli un nome di fantasia, guarda le tre anteprime e scegli il torneo o l’allenamento. Se esiste già una sessione, la pagina mostra direttamente i progressi o il risultato. **Come si gioca** riapre le anteprime.

Dopo la prima installazione bastano l’attivazione di Emscripten, `nvm use 24.22.3` e `npm run dev:game`. Per provare il solo Marble usa `npm run dev:marble`, con memoria separata e risultati in `results/practice/`.

## Dove lavorare

- [Marble](games/marble/README.md) contiene il gioco, il motore e i test specifici.
- [Curve Architect](games/interpolation/web/main.ts) gestisce le sfide di interpolazione.
- [Scacco Tattico](games/chess/README.md) propone combinazioni di scacchi su una scacchiera 2D.
- [Avvio web](apps/web/src/app/bootstrap.ts) gestisce menu e caricamento.
- [Struttura](docs/architecture/repository.md) descrive i servizi condivisi.

## Torneo ufficiale

Dal menu iniziale apri **Codice e durata**. Scegli 5, 8 (predefinito) o 10 minuti per gioco, per un massimo di 15, 24 o 30 minuti di gara complessivi, oltre alle pause fra i giochi. Usa lo stesso codice e la stessa durata per tutte le squadre. Cambia codice per variare le prove.

Tutorial ed Esplora sono allenamenti. I loro dati locali non entrano nel voto o nel file ufficiale. Una squadra può disputare una gara per ciascun gioco, in qualunque ordine. Il timer parte alla conferma nel minigioco. La gara comprende cinque prove selezionate in base al codice, al gioco e alla durata. Le gare precedenti restano separate. Concludile ed esportale prima di aggiornare. Puoi cambiare prova e riprovare finché resta tempo. Vale il miglior risultato concluso entro il limite.

Il tempo continua tornando al menu, ricaricando o chiudendo la pagina. Alla riapertura una gara scaduta viene consegnata. Per consegnare prima usa il pulsante in fondo ai comandi di gioco. Le prove mancanti valgono zero. Cambiando prova nella stessa pagina si mantengono curve, nodi e posizioni di scacchi. Uscendo o ricaricando si perdono i progetti temporanei. Le consegne sono definitive. **Concludi sessione** e **Cambia squadra** chiudono anche la gara in corso.

Il risultato di ogni minigioco è la media delle sue cinque prove. Il voto finale è la somma dei quindici punteggi divisa per quindici e arrotondata a un decimale. La terza consegna chiude la sessione. Le prove mancanti si distinguono da uno zero effettivo nel JSON e nel riepilogo. La modalità di sviluppo del solo Marble considera cinque prove.

## Salvataggio e recupero

- In locale, avvia il servizio con `npm run dev:game`. Il browser conserva i progressi. La conferma **Salvato su questo computer** indica che il servizio ha risposto per la revisione inviata.
- Ogni gara avviata aggiorna il file di squadra `results/<sessionId>.json`. La revisione precedente è in `results/.previous/`. Il formato 3 conserva codice, durata, orari, cinque migliori punteggi per gioco e riepilogo. Il voto finale è `result.score100`. I tre voti sono in `result.games`. I file dei tutorial delle versioni precedenti rimangono separati e non vengono convertiti.
- **Gestisci postazione → Esporta punteggi** produce un CSV con le sessioni che hanno avviato almeno un torneo nel browser, distinguendo quelle in corso, parziali e complete. Per confrontare i voti filtra per codice, durata e stato. **Scarica risultato** produce il JSON ufficiale della squadra. L’archivio completo del browser è una copia tecnica distinta.
- Il menu ritenta gli invii pendenti. In caso di conflitto o spazio insufficiente scarica una copia prima di uscire. Per recuperare una squadra su un browser libero usa **Gestisci postazione → Apri una sessione** e seleziona il suo JSON. I risultati chiusi restano definitivi. Per riprendere una sessione attiva su un altro computer evita di chiuderla sulla postazione originale e verifica che gli orologi siano allineati.
- **Ripristina** oppure **⌥ + ⇧ + R** apre il pannello di emergenza. Scegli **Ricarica la squadra attuale** per continuare. Un lancio ancora in corso e gli interventi sulla pista non confermati possono andare persi.
- La postazione è pensata per attività supervisionate. Il servizio verifica formato, intervalli, progressione e totali. Le misure e l’orologio dipendono dal dispositivo dei partecipanti. Non è previsto un sistema di certificazione delle gare remote.

## Demo per telefono e GitHub Pages

1. Verifica la versione in locale prima di pubblicare. Tieni i risultati delle squadre fuori dal commit.
2. Dopo il push del workflow sul ramo principale, apri **Settings → Pages → Build and deployment → Source** e scegli **GitHub Actions**. Verifica che il sito possa essere reso pubblico.
3. In **Actions → Matematica in gioco - Demo Pages** seleziona **Run workflow** sul ramo principale. Il workflow compila il motore di Marble, esegue i test e pubblica solo `apps/web/dist`. Il link effettivo appare nel job di deploy.
4. Per distribuire la versione verificata crea una release, per esempio `v0.5.0-rc.1`, sul commit testato. La pubblicazione di una release rilancia il deploy. Un normale push lascia la demo invariata. Per tornare alla versione precedente avvia il workflow sul relativo tag che contiene il workflow.
5. Le relatrici possono aprire il link, creare una squadra e giocare. Per installare la web app, su iPhone usa Safari e la voce **Aggiungi alla schermata Home** nel menu di condivisione. Su Android usa il menu di Chrome. Dopo il primo caricamento online, attendi il completamento della cache e ricarica. Per ricevere un aggiornamento chiudi tutte le schede del gioco e riaprilo.

La demo statica usa solo la memoria del browser. Un cambio di dispositivo o di profilo, oppure la cancellazione dei dati del sito, può rendere inaccessibili i risultati. Chiedi alle relatrici il JSON scaricato se desideri vedere il punteggio. Il sito non contatta il servizio Node e non include la cartella dei risultati.

Per provare localmente lo stesso pacchetto della demo, esegui questi comandi in una shell con Emscripten attivo e usa un indirizzo distinto dalla postazione con servizio Node.

```sh
npm run build:wasm
VITE_STATIC_DEMO=1 npm run build
python3 -m http.server 8181 --bind 127.0.0.1 --directory apps/web/dist
```

Apri [la demo locale](http://127.0.0.1:8181/).

## Core nativo

Installa CMake ≥ 3.24 e un compilatore C++20. Dalla radice:

```sh
cmake --preset native-release
cmake --build --preset native-release
ctest --preset native-release
./build/native-release/games/ruscello/sim-cli/ruscello-sim --status
node --experimental-strip-types tests/integration/level.mjs
./build/native-release/games/marble/tests/marble-numerical-tests
```

L'ultimo comando richiede Node.js 24. Riproduce un tentativo con
terreno intatto e uno con passaggio scavato, applicando le regole del gioco
alle misure del core nativo. Su Windows vedere [Compilazione](docs/development/build.md).

## Gioco in locale

Per provare `main` in una cartella separata, clona il repository con
`git clone --branch main https://github.com/GiovanniIacuzzo/Gioco-Matematica.git Gioco-Matematica-verticale`.
Il [collaudo scolastico precedente](docs/development/school-demo.md) resta documentato.

La versione Node 24.22.3 è fissata in `.nvmrc` mentre la demo usa Node 24. Da una shell
con nvm già caricato, nella radice:

```sh
nvm install
nvm use
npm ci
```

Per una nuova installazione dell'SDK nella home su macOS:

```sh
git clone --branch 4.0.10 --depth 1 https://github.com/emscripten-core/emsdk.git "$HOME/emsdk"
"$HOME/emsdk/emsdk" install 4.0.10
"$HOME/emsdk/emsdk" activate 4.0.10
```

Se la cartella esiste già, esegui `install` e `activate` dall'SDK esistente.
Nella shell che userai per il gioco:

```sh
source "$HOME/emsdk/emsdk_env.sh"
npm run doctor
npm run dev:game
```

`dev:game` ricompila Wasm in modo incrementale prima di servire l'app su
loopback. `npm run build:wasm` genera solo il motore. `npm run dev` apre
l’anteprima. Scacco Tattico funziona anche senza WebAssembly.

Apri l’indirizzo stampato da Vite. In Scacco Tattico seleziona un pezzo e la casa di arrivo oppure trascinalo.

Per una prova della build di produzione, genera il motore con `npm run build:wasm`, esegui
`npm run build` e servi `apps/web/dist` con `npm run preview:game`.
I JSON sono scritti in `<radice-progetto>/results/`; senza servizio il gioco
conserva una coda locale e mostra che il salvataggio è in attesa.
Vedere [Dimostrazione in classe](docs/education/reveal.md).
Per la parità numerica e il collaudo con Chrome vedere [WebAssembly](games/ruscello/bindings/wasm/README.md).

## Documentazione

- [Stato](docs/STATUS.md), [piano](docs/IMPLEMENTATION_PLAN.md), [avanzamento](docs/PROGRESS.md) e [roadmap](docs/ROADMAP.md)
- [Contratti tra core e browser](docs/architecture/protocol.md)
- [Modello matematico](docs/mathematics/model.md) e [limiti](docs/mathematics/limitations.md)
- [Provenienza delle illustrazioni](assets/licenses/README.md)

La licenza del progetto è ancora da definire. Vedere [Politica di licenza](LICENSE_POLICY.md).
