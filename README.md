# Giochi di squadra

## Avvio della postazione

Da una cartella estratta, con nvm, Python 3, CMake ≥ 3.24 ed Emscripten 4.0.10 già installati, apri il terminale nella directory che contiene `package.json`.

```sh
source "$HOME/emsdk/emsdk_env.sh"
nvm install
nvm use
npm ci
npm run dev:game
```

Apri [la postazione](http://127.0.0.1:5173/) in una sola scheda. Scegli un nome di fantasia, guarda le tre anteprime e apri un tutorial. Se esiste già una sessione, la pagina mostra direttamente i progressi o il risultato. **Come si gioca** riapre le anteprime.

Dopo la prima installazione bastano l’attivazione di Emscripten, `nvm use 24.22.3` e `npm run dev:game`. Per provare il solo Marble usa `npm run dev:marble`, con memoria separata e risultati in `results/practice/`.

## Dove lavorare

- [Marble](games/marble/README.md) contiene il gioco, il motore e i test specifici.
- [Curve Architect](games/interpolation/web/main.ts) gestisce le sfide di interpolazione.
- [Hydro Challenge](games/ruscello/web/hydro/main.ts) mantiene simulazione, livelli e interfaccia.
- [Avvio web](apps/web/src/app/bootstrap.ts) gestisce menu e caricamento.
- [Struttura](docs/architecture/repository.md) descrive i servizi condivisi.

## Punteggio e chiusura

Marble Star Challenge, Curve Architect e Hydro Challenge hanno tre prove di tutorial ciascuno. Ogni prova vale da 0 a 100. Vale il miglior tentativo concluso prima della chiusura del tutorial, che avviene quando tutte e tre le prove hanno un risultato. Uno zero è una prova svolta. Un trattino indica una prova mancante. Esplora e Torneo restano separati.

Il voto è la somma dei nove punteggi divisa per nove, arrotondata a un decimale solo alla fine. Per esempio, 720 punti complessivi danno 80/100. Ogni gioco pesa un terzo. Alla nona prova la sessione si chiude automaticamente. **Concludi sessione** e **Cambia squadra** chiudono anche le sessioni incomplete, marcate come parziali, contando le prove mancanti come zero. Per fare una pausa basta tornare al menu o ricaricare.

## Salvataggio e recupero

- Ogni tentativo registrato viene salvato nel browser. Riapri lo stesso indirizzo nello stesso profilo per riprendere. Un lancio ancora in corso e le modifiche alla pista non confermate possono andare persi.
- **Salvato su questo computer** indica la conferma del servizio Node. Il file è in `results/<sessionId>.json` e la revisione precedente è in `results/.previous/`. La variabile `RUSCELLO_RESULTS_DIR` può cambiare la destinazione. Il campo `result.score100` contiene il voto. I campi `total` e `maximum` conservano i punti grezzi. Le vecchie sessioni chiuse da sei prove mantengono il proprio denominatore.
- Se vedi **Invio in attesa**, lascia aperta la pagina. Il menu riprova automaticamente e offre **Sincronizza**. Se il browser segnala spazio esaurito o un conflitto, scarica subito una copia prima di uscire.
- **Ripristina** oppure **⌥ + ⇧ + R** apre il pannello di emergenza. Scegli **Ricarica la squadra attuale** per continuare. **Archivia e cambia squadra** chiude invece la sessione.
- **Scarica risultato** esporta il JSON di una squadra. Su una postazione senza squadra corrente apri **Gestisci postazione → Apri una sessione · JSON** e seleziona questo file o il JSON in `results/`. Il servizio deve essere attivo. Un risultato definitivo resta in sola lettura. Una revisione superata non sostituisce una più recente.
- **Gestisci postazione** esporta anche il CSV delle squadre presenti nel browser e l’archivio JSON del browser per consultazione. Per conservare i dati dell’evento copia la cartella dei risultati su un altro supporto. Il servizio è locale e non sincronizza computer diversi. Verifica la coerenza dei punteggi dichiarati con le misure ricevute senza rieseguire la simulazione.

## Ruscello originale e sessioni precedenti

Le partite già avviate con il vecchio tutorial di Ruscello possono completarlo. Le squadre nuove trovano Hydro Challenge.

Puzzle 2D verticale in tre livelli. Scava, apri la diga e guida l'acqua
verso il castoro passando per i tre oggetti. La pala è regolabile.
L'acqua vale fino a 70 punti in base al massimo trattenuto nel laghetto,
gli oggetti valgono 10 punti ciascuno. Raggiungi la soglia e raccogli
i tre oggetti, poi premi **Termina gioco** o attendi la quiete nei
livelli con ostacoli fissi. La matematica appare a fine tentativo.

La versione 0.4.0 registra una sessione di squadra con un tentativo
migliore per livello e totale su 300. I risultati restano sul dispositivo;
il servizio Node locale crea anche un JSON in results/ quando è disponibile.
Scegli un nickname per giocare. La matematica appare solo dopo ogni tentativo.
L'ABI C/Wasm v6 protegge la geometria fissa e trasferisce più ostacoli
mobili identificati. Vedere [Regole e livelli](docs/game/design.md)
e [Controlli della consegna](docs/DELIVERY_CHECKS.md).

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

La versione Node 24.22.3 è fissata in `.nvmrc` e usata in CI. Da una shell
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
l'anteprima dell'interfaccia con i comandi della partita disabilitati.

Apri l’indirizzo stampato da Vite. In Hydro Challenge scava i canali, apri la diga e controlla i volumi nei bacini.

Per una prova della build di produzione, genera il motore con `npm run build:wasm`, esegui
`npm run build` e servi `apps/web/dist` con `npm run preview:game`. Apri il gioco
online una volta e ricarica dopo l'installazione della cache. Le nuove
versioni si attivano quando le schede della vecchia versione vengono chiuse.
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
