# Avanzamento

## Secondo minigioco — sviluppo (2026-12-08)

- Conservato il riferimento iniziale: GitHub `main` a
  `ca895c4f89692b2112bb3d03002c9dff86eb8495`; baseline del codice Ruscello
  `55fdefcdad64c58d6f8361cf32eccec2e5bf417a`; workspace clean al commit
  `732bc8451ef03b7bdf25237b3fca0dd5a5affc28`. Branch locale `main` ahead 49
  rispetto all'`origin` di filesystem, che punta al Desktop: non usare quel
  remote per la pubblicazione.
- Implementato menu squadra con sessione v2 e partecipazioni distinte, schema
  risultati v1/v2, service v2 con validazione di punteggi Ruscello/Marble,
  selezione del migliore, avanzamento monotono e immutabilità dopo la
  finalizzazione. Ruscello continua a usare lo stesso contenuto e salva il
  risultato nella sessione comune; completare Ruscello non finalizza la
  squadra.
- Aggiunto `games/marble/core`: C++20 standalone, C ABI e target Emscripten
  indipendente. Il modello è documentato in `docs/game/marble-star-challenge.md`.
  Famiglie/formule, parser limitato, campionatore adattivo e Canvas sono in
  `games/marble/web`; tre livelli hanno soluzioni ripetibili native e relativi
  test di percorso.
- Verifiche locali questa iterazione: `npm run typecheck` pass;
  `npm run validate` pass (contenuti Ruscello 3/3);
  `npm test` pass (25 pass, 4 skipped per `listen EPERM` loopback del
  sandbox); `cmake --build --preset native-release --parallel` pass;
  `ctest --preset native-release` pass (4/4). Il test Marble nativo verifica
  caduta libera analitica, piano, retta inclinata, raggio finito, impatto
  iniziale veloce, raccolta swept, raffinamento dt, tre percorsi con tutte le
  stelle, percorso parziale e errore plausibile.
- Limite locale: `emcmake` assente e browser locale non ancora usato; quindi
  `marble.js/.wasm`, parità nativo/Wasm, gioco nel browser, produzione offline
  e WebKit non sono ancora attribuibili a questa revisione. Workflow CI
  aggiornato per queste verifiche e per i due moduli PWA.
- Prossimo comando: `npm run build`, poi verificare con
  `node --check tests/e2e/marble.mjs`, `node --check tests/e2e/production.mjs`
  e ripassare le modifiche Git prima del commit. Dopo il push usare il nuovo
  run CI per correggere eventuali errori Emscripten/browser.

## Marble Star Challenge — avvio iterazione (2026-12-08)

- Obiettivo: introdurre il secondo minigioco e la raccolta con sessione condivisa, senza modificare i contenuti o la fisica di Ruscello.
- Baseline Git: workspace `/Users/giovanni02/codex-diagnosi/Gioco-Matematica`, branch `main`, HEAD `732bc8451ef03b7bdf25237b3fca0dd5a5affc28`; GitHub `main` di riferimento `ca895c4f89692b2112bb3d03002c9dff86eb8495`; baseline codice precedente `55fdefcdad64c58d6f8361cf32eccec2e5bf417a`. `origin` punta alla copia Desktop e mostra ahead 49: non usarlo per pubblicare. Nessuna modifica utente pendente (`git status` pulito).
- Baseline riprodotta: `npm test` pass (19 pass, 4 skipped perché il sandbox nega bind loopback); `npm run typecheck` pass; `npm run validate` pass (3 livelli); CTest native 3/3 pass; integrazione Ruscello `node --experimental-strip-types tests/integration/level.mjs --wasm` pass (19 casi). CI precedente sul codice Ruscello completata verde, run 48098533585.
- Struttura rilevata: una pagina Ruscello monolitica in `apps/web/src/app/main.ts`; `TeamSession`/`TeamStore` e servizio results sono Ruscello-specifici. Core C++ è in root `core/`; un nuovo target deve restare indipendente da `ruscello_core` e caricarsi soltanto alla selezione Marble.
- Piano dettagliato in `IMPLEMENTATION_PLAN.md`. Prossimo comando: `sed -n '220,520p' apps/web/src/app/main.ts` e ispezione dei protocolli CMake/Wasm e service, quindi definire il contratto condiviso prima di integrare.

## Squadra e salvataggio file locali

- Stato iniziale della sessione: branch locale `main`, workspace senza
  modifiche, HEAD locale `ff9d440`; il riferimento remoto GitHub `main` è
  `c5e8a18c8e059759dfdc3ce263758d9f104c4fcf`. I file locali rappresentano
  lo stesso prodotto già pubblicato; `origin` punta alla copia Desktop
  (non viene usato per il push), la pubblicazione precedente usa il remoto
  GitHub e aggiornamenti compare-and-swap tramite API. Nessuna modifica
  preesistente trovata da sovrascrivere.
- Piano per la nuova iterazione registrato in `IMPLEMENTATION_PLAN.md`.
- Modello esistente osservato: C++ ABI v5, una sola paratia mobile; ogni
  livello inizia con lo stesso rettangolo 14×8 celle. Con griglia 36×64 e
  dominio 4,5×8 m, una cella pesa 0,015625 m² e l'area iniziale nominale
  è 1,75 m². Da confermare con `Engine.area` reale per ciascun livello.
- `session.ts` assegna 70 punti all'acqua in `floor(70*min(1, peak/1m²))`
  e 10 a oggetto. Risultati correnti sono record singoli nella localStorage,
  non sessioni multi-livello. Mancano ancora `results/`, servizio Node e
  schema di sessione squadra.
- Prossimo: verificare core/API e schema della paratia mobile; poi misurare
  con il CLI l'area rappresentata, il peso dei marcatori e le portate di
  soluzioni/controlli prima di scegliere nuove geometrie o soglie.

- Origine locale pulita su main, commit 8ddb5c9. Il workspace assegnato era vuoto. Copia di lavoro creata con git clone locale senza hardlink perché l'originale sul Desktop è fuori dal workspace scrivibile.
- Letti AGENTS, README, stato, roadmap, consegna, architettura e specifiche matematiche. Confermati i segnaposto numerici e l'assenza del solutore.
- Prossimo passo: riprodurre le build e verificare la disponibilità di Emscripten.

- Build nativa iniziale con AppleClang 21 riuscita, CTest 2/2. I moduli vuoti generano avvisi ranlib coerenti con lo scaffold.
- DNS del sandbox indisponibile per registry.npmjs.org e github.com. Emscripten assente dal PATH.
- Specifica inviscida MAC/PIC-FLIP completata prima dell'implementazione. Prossimo passo: griglia, geometria e proiezione.

- Core C++20 e API C v2 implementati. Profilo native-release, CTest 3/3: proiezione chiusa 1,97e−7 s⁻¹, equilibrio entro soglie per 60 passi, rilascio 300 passi con area 4 m² e divergenza massima 8,86e−8 s⁻¹.
- Il lockfile originale non è disponibile nella cache npm. Si tenta un ambiente di verifica isolato. Prossimo passo: livello e collegamento Wasm.

- Livello v2, Worker, grafica Canvas provvisoria e rivelazione post-partita
  implementati. La CLI in modalità trace alimenta la prova delle regole TypeScript.
- `node --experimental-strip-types tests/integration/level.mjs`: a terra intatta
  sconfitta al passo 720. Con scavo a quota 22 di griglia, vittoria a 519 con
  tre oggetti e 1,1015625 m² nel laghetto.
- `npm test` 4/4, validazione schema v2 riuscita. Bundle verificato con i pacchetti
  offline Vite 7.3.8 e TypeScript 5.9.3. Versioni fissate dal lockfile indisponibili
  senza rete.
- Blocco: `emcmake` assente, rete del sandbox negata, Chrome headless esce con 134,
  collegamento DevTools locale negato con EPERM. Nessuna prova browser conclusa.
- Ripresa da una shell locale con rete e Chrome funzionante. Eseguire
  `brew install emscripten` e `npm ci`, poi il comando
  `emcmake cmake -S . -B build/wasm -DCMAKE_BUILD_TYPE=Release -DRUSCELLO_BUILD_TESTS=OFF`.
  Eseguire `cmake --build build/wasm` e `python3 tools/build/copy_wasm.py`.
  Quindi eseguire `node --experimental-strip-types tests/integration/level.mjs --wasm`,
  avviare Vite e Chrome e completare `node tests/e2e/browser.mjs` come da
  `bindings/wasm/README.md`. Registrare esiti, tempi web e resa visiva in DELIVERY_CHECKS.
- Copia di lavoro locale in `/Users/giovanni02/codex-diagnosi/Gioco-Matematica`.
  Archivio sorgenti nel workspace padre. Nessun push o pubblicazione.

## Collaudo della prima versione su GitHub

- Aggiunto il workflow `Verify playable level` per build nativa, lockfile npm,
  Emscripten 4.0.10, confronto dei risultati e due tentativi in Chrome. Il runner
  usa un server locale per il collaudo.
- La shell della sessione non risolve github.com e non può scrivere nel prefisso
  Homebrew. Verificare su GitHub l'esito del workflow dopo il trasferimento.

- Trasferiti i sorgenti su GitHub tramite il connettore, perché Git HTTPS
  dalla shell era bloccato. `main` aggiornato in fast-forward.
- Il primo run ha verificato la parità nativo/Wasm ma evidenziato un tratto
  di scavo incompleto con eventi ravvicinati. Corretto il completamento del
  tratto al rilascio del puntatore e aggiunto un controllo del suolo nel test.
- Run GitHub Actions 47840418005 riuscito sul commit `2e7b87b`. Verificati
  lockfile, compilazione, parità Wasm/native, sconfitta, riavvio, vittoria e
  rivelazione in Chrome. Tempi cumulativi in `DELIVERY_CHECKS.md`.
- Prossimo collaudo facoltativo su browser o dispositivo differente:
  `npm run preview` dopo la build, poi prova manuale di mouse, tocco e tastiera.

## Dimostrazione scolastica

- Desktop su `8ddb5c9` con `.gitignore` modificato. Il riferimento locale
  `origin/main` e GitHub puntano a `5e2cb44`. Il lavoro procede su
  `school-demo` nel workspace scrivibile, creato dal riferimento remoto
  già scaricato. La cartella Desktop è fuori dal perimetro scrivibile.
- macOS 26.5.1 arm64, Node 24.7.0 (Homebrew), npm 11.5.1, CMake 4.5.1,
  AppleClang 21, Python 3.12.2. nvm presente senza installazioni Node al
  percorso predefinito. `.nvmrc` e CI fissati alla 24.22.3 già usata
  sul runner. Emscripten 4.0.10 mantenuto come riferimento.
- `npm audit --json` tentato: ENOTFOUND sul registro. Vite è una dipendenza
  diretta, aggiornata da 6.4.1 a 7.3.8 con lockfile rigenerato in cache.
  L'advisory high GHSA-p9ff-h696-f583 comprende 6.4.1. Il successivo
  GHSA-p4f5-76q4-ffq7 è corretto da Vite 7.3.8. Verifica audit completa in CI.
- `npm ci --offline --cache /tmp/ruscello-npm --no-audit`, 5 test, build
  web e regressione ZIP riusciti. Doctor e build Wasm identificano SDK
  assente. Prossimo incremento: audio, scena, service worker e casi numerici.

- Livello ritoccato, con profilo dell'acqua limitato alla maschera fisica,
  arte originale separata, audio attivato dall'interazione e volume.
  Implementata PWA con cache per versione, manifest e icone originali.
- Prove del canale da 0,125 m alle due risoluzioni superate, senza marcatori
  nei solidi. I passi respinti ora distinguono pressione e limite di trasporto.
  Il passo rifiutato dal limite conserva tempo e marcatori.
- Con Node 24.7.0: npm ci offline, typecheck, 7/7 test, schema e bundle
  riusciti. Test cache simulata e fixture del bundle confermano che la
  versione di cache dipende anche dagli artefatti Wasm.
- La revisione scolastica non è stata trasferita a GitHub. Collo di
  bottiglia: npm audit senza rete, emcmake assente e CDP locale negato.
  Ripresa in una shell normale: `npm audit --json`, `npm run build:wasm`,
  prova `level.mjs --wasm`, poi Chrome con `RUSCELLO_OFFLINE=1` e Safari.
  Comandi completi in README e bindings/wasm/README.md.

## Pubblicazione school-demo

- I commit locali `b2fd0da`, `59abb6c`, `665ea08` sono stati trasferiti
  in tre commit con alberi identici tramite GitHub. Revisione iniziale remota
  `225bc5b35ba68e19baa7c085c2bb8d8f74d3ef5c`. Configurato upstream
  `github/school-demo` per il ramo locale. Il fetch Git dalla sandbox è
  ancora bloccato dal DNS locale, perciò la copia locale conserva gli SHA originali.
- Revisione remota `2df07fb0346e951d978339f8d97466bc3fe03190`, workflow
  47846651997 riuscito con npm ci, audit (zero advisory), typecheck,
  contenuti, C++, WebAssembly reale, parità, Chrome e riapertura offline.
- Incrementi successivi: percorso WebAssembly identificato dal contenuto,
  integrità della cache, test su due build reali, mute, riflessi e
  animazione a moto ridotto di sistema, canvas HiDPI, ulteriore prova del
  passo nativo su ostacolo, avvisi in caso di aggiornamento incompleto.
- Il run 47847025243 sul commit `49bda2a` ha superato anche la prova di
  produzione in Chromium e WebKit 27.2: riapertura offline, vittoria da
  tastiera, riavvio touch, grafo audio reale e sostituzione di due cache con
  rifiuto di una risposta Wasm vecchia nel percorso della nuova build.
- È disponibile `docs/development/school-demo.md` per clone separato,
  controllo dello SHA, avvio reale e prova manuale in Safari su macOS.
- Il run 47847490872 su `f3e4b91` ha verificato anche la scena HiDPI,
  l'avviso di aggiornamento incompleto e il caso numerico con ostacolo.
  Le misure di consegna basate su orologi di due contesti sono state
  sostituite con una stima del round trip al netto del lavoro del Worker.
- Dopo il timeout WebKit del run 47848410177, il service worker chiama
  `clients.claim()` dopo l'attivazione e il test usa una normale
  riapertura. Il run 47849273560 sul commit
  `86fd42af62f935ac772d0a7d5a7550fd70489c84` è riuscito, inclusi update
  incompleto, partita touch offline e audit a zero advisory.
- Prossimo collaudo manuale: avvio sul Mac dell'utente, prova in Safari reale
  e ascolto da altoparlanti, seguendo `docs/development/school-demo.md`.

## Iterazione verticale su main

- Integrato il ramo scolastico già collaudato. La copia di lavoro era
  pulita. Il main locale precedente e quello remoto avevano lo stesso
  albero. Le copie esterne al workspace non sono state modificate.
- SDK 4.0.10 già presente. Build Wasm locale riuscita con cache SDK
  trasferita in una cartella scrivibile. Chrome locale continua a
  terminare con codice 134 e Vite locale non può aprire il socket
  loopback (EPERM). E2E affidato al runner GitHub.
- Livello 9:16, pala circolare, API v3, ricostruzione grafica dai
  marcatori e cinque scenari nativi/Wasm verificati direttamente.
- Main remoto aggiornato in fast-forward tramite il connettore GitHub.
  Revisione di gioco collaudata `fe029a61ef294f08efe5579e9cff5a615b6b1db1`,
  run 48018863697 riuscito. Verifiche release, ASan/UBSan, parità,
  desktop, touch verticale e PWA concluse. Misure in DELIVERY_CHECKS.
- Prossimo riscontro utile: confronto visivo manuale in Safari su Mac,
  soprattutto al bordo della roccia centrale e dopo il riavvio.

## Campagna 0.2.0 su main

- Layout con comandi a sinistra, scena al centro e matematica finale
  a destra, senza indicatori sopra il terreno. Su mobile ordine verticale.
- Pala regolabile, punteggio a massimo trattenuto, arresto manuale e
  quiete da velocità dei marcatori. Livello 2 con due percorsi riusciti.
  Livello 3 con lamina a spessore nullo nelle facce del core, priva di
  arresto automatico.
- Release, API C v4, dodici casi nativo/Wasm, typecheck, undici test
  Node e validazione dei tre JSON riusciti in locale. Il vero collaudo
  browser continua sul runner, dato il blocco del loopback locale.
- Run 48023898800 su `5a9d26d97ce305c7c85c344ff25efc2611bfcf2a`
  riuscito in Chrome e su produzione Chromium/WebKit. Registrati numeri
  delle vittorie e prova PWA. Conservati i campioni aggregati dello
  scavo e normalizzata la precisione dello slider ai limiti.

## Rifinitura locale 0.3

- Verificati CMake, import, caricamento dinamico Wasm, script, PWA e CI.
  Rimossi solo segnaposto tracciati. Grafica e asset attivi conservati.
- ABI v5. Scavo verificato in nativo: lotto atomico, roccia protetta,
  104 celle rimosse al passo 115, bilancio pesato invariato a 1,75 m².
- Interfaccia divisa in vista, navigazione, sessione del giocatore,
  input e storage. Il browser conserva i dati locali per tentativo.
- Prossimo riscontro: prove GitHub Actions della revisione completa.

- Sullo SHA remoto `a561d3fc58aa00b5ed65b28e95869e3159958505`, il run
  48029749181 ha superato audit, build Wasm/parità e partita in Chrome;
  il test di produzione si è fermato in WebKit prima della prova audio,
  perché una pagina riaperta non era ancora controllata dal service worker.
- Corretto il test: se il worker è attivo ma WebKit non ha ancora preso
  controllo della nuova pagina, il test aspetta `navigator.serviceWorker.ready`,
  ricarica e richiede comunque un controller prima di procedere. Non salta
  le verifiche di cache/offline. Commit remoto `98413945c3a0a5ebd5d264172ed919524709b094`;
  run 48065739913 in corso. Audit npm sul runner riuscito.
- Verifica locale sul codice: `npm test` 15/15, typecheck, contenuti 3/3,
  build web, CTest Release 3/3 e tredici scenari nativo/Wasm riusciti. Il caso
  di scavo in corsa rimuove 104 celle al passo 115; area pesata 1,75 m²
  invariata nella prova e vittoria a 1,58984375 m² con tutti gli oggetti.
- Il run 48065739913 ha superato audit e Wasm ma ha fallito prima del test
  di produzione: il campione pixel del test Chrome era sul bordo della cella,
  quindi la rasterizzazione poteva osservare terra adiacente intatta. Il
  test ora campiona il centro della cella attraversata.
- Commit remoto `905c5320922441b9a8b3dd790cda4ecd08da44b1` contiene entrambe
  le correzioni esclusivamente di test; run 48066470289 concluso verde.
  Ha superato audit (zero advisory), `npm ci`, test, convalida contenuti,
  CTest, Emscripten 4.0.10, confronto nativo/Wasm, Chrome completo e build
  di produzione con Chromium 159 e WebKit 27.2.
- Sul trascinamento durante il moto: 52 celle confermate, 152 tick con
  input attivo, 159 passi fisici e 162 frame. Riusciti anche vittoria,
  sconfitta, riavvio, passaggio indietro/avanti, nickname, archivio
  idempotente, cambio giocatore, audio, cache offline e aggiornamento misto.
- Verifica completata sul Mac fisico non disponibile in questa sessione:
  ascolto qualitativo dell'audio, Safari reale e telefono reale. Il run
  automatizzato usa WebKit 27.2 su Ubuntu, non Safari macOS.
- Report, stato, roadmap, indice e piano sono stati pubblicati su `main`
  nel commit documentale `587d51f153990c08c1af9567eb9d9bbe882b6f8d`.
  Il riferimento di `main` è stato verificato via API GitHub.
- Il run 48067578224 del commit documentale ha audit riuscito e al momento
  non ha ancora terminato il job produzione. Il commit di gioco
  `905c5320922441b9a8b3dd790cda4ecd08da44b1`, con lo stesso codice e gli
  stessi test, ha invece il workflow completo 48066470289 riuscito.
- Prossime verifiche manuali sul Mac: ascolto con altoparlanti, Safari
  reale e prova su telefono. La procedura è in `development/school-demo.md`.

## Sessione squadra e calibrazione 0.4 — 2026-12-08

- Branch locale `main`, worktree iniziale pulito e uguale al remoto prima
  dell'intervento. Nessun file `results/` preesistente è stato toccato.
- Il core ora espone ABI v6 e una lista di ostacoli mobili con ID. Il terzo
  livello usa tre segmenti con ritmi 0,40/0,75/0,40 s e fasi 5/3/11;
  pressione, trasporto e rendering consumano la stessa geometria.
- Acqua iniziale misurata dal core: 312 marcatori × 0,00390625 m² =
  1,21875 m² per livello. Soglia bacino 1 m². Il punteggio usa il floor
  dell'acqua e non premia arrotondamenti. Il controllo totale del terreno
  non supera 54/100 in nessun livello.
- Scenari CLI, a passo 1/120 s per 6 s: L1 canale 100, variante 100,
  tracciato imperfetto 20, errato 0, rimozione totale 52. L2 deviazione 100,
  varco interno 97, percorso L1 10, errato 0, totale 35. L3 percorso
  riproducibile 100 a 1,05859375 m²; alternativo 97 a 0,9609375 m²;
  errato 0; totale 54. Senza paratie lo stesso alternativo raggiunge
  100 a 1,06640625 m²: la traiettoria mobile cambia quindi il risultato
  di 3 punti e circa 0,10547 m² in questo caso.
- Prova di scavo live L1: 104 celle applicate al confine del passo 115
  (0,95833 s simulati); il tracciato raggiunge 1,0625 m² e vince. Il conteggio
  globale pesato resta costante.
- Implementati session ID UUID separati dal nickname, storico tentativi,
  migliore risultato per livello, totale su 300, progressione parziale,
  finalizzazione una sola volta e recupero dei tentativi interrotti come
  abbandonati. Le spiegazioni finali ora differiscono per livello e usano
  le misure del core.
- Aggiunti schema sessione v1, fixture sintetica e server Node locale. Il
  server accetta solo loopback/origini previste, usa ID UUID per i nomi,
  valida i punteggi, scrive con file temporaneo + rename e rifiuta modifiche
  a revisioni finalizzate. `npm run dev:game` e `npm run preview:game`
  avviano sia l'app sia il servizio; `results/` è ignorata da Git.
- Verifiche locali: typecheck riuscito; CTest nativo 3/3; validazione livelli
  3/3; 19 test contrattuali riusciti. Quattro test HTTP sono saltati perché
  il sandbox non consente `listen(127.0.0.1)`; il job CI esegue questi stessi
  test HTTP e il browser per confermare la scrittura effettiva.
- Build Wasm con Emscripten 4.0.10 e confronto nativo/Wasm completati su tutti
  gli scenari, con tolleranza massima un'area marcatore e misure velocità/
  divergenza; nessuna discrepanza di outcome. Il primo comando ha fallito
  perché la cache SDK preinstallata è fuori dall'area scrivibile. Riuscito
  usando EM_CACHE="$PWD/build/emscripten-cache" npm run build:wasm.
- Non ancora collaudati qui browser, PWA e API HTTP end-to-end: il sandbox
  impedisce l'ascolto loopback. Prossimo passo: completare build web e test
  locali senza rete, commit locale, push fast-forward su `main`, quindi
  controllare CI sullo SHA esatto e correggere eventuali regressioni.

### Riepilogo pre-push

- `npm ci --ignore-scripts --offline` riuscito dall'hash cache; npm ha riportato 0 vulnerabilità con i metadati disponibili. La richiesta separata `npm audit --json` non ha raggiunto il registro (`ENOTFOUND registry.npmjs.org`), quindi l'audit remoto resta da ripetere.
- Riconfermati typecheck, bundle web, CTest 3/3, validazione contenuti e 19 scenari di integrazione sia nativi sia sul modulo Wasm ABI v6 presente nel workspace; risultati e misure corrispondono.
- La shell corrente non trova `emcc`/`emcmake`: un nuovo `npm run build:wasm` termina correttamente con istruzioni di attivazione. La CI esegue un'installazione pulita di Emscripten 4.0.10 e ricostruisce il modulo prima dell'E2E.
- I quattro test HTTP locali sono saltati per `listen(127.0.0.1): EPERM`; browser, scrittura end-to-end in cartella temporanea e aggiornamento PWA vanno confermati dalla CI sul commit pubblicato.

### Verifica CI della sessione 0.4

- Push iniziale: `446a1c12992af11eb9123f705b523e93afc073c0`; run 48088814357.
  Audit GitHub riuscito, zero vulnerabilità ad alta gravità. CI ha eseguito
  `npm ci` (23/23 test, inclusi i quattro test HTTP), CTest, contenuti,
  Emscripten 4.0.10 e parità nativo/Wasm su tutti gli scenari.
- Il test browser ha rilevato che il pannello finale di squadra nascondeva
  la curiosità del livello 3 e la nota sulle paratie. Corretto mantenendo
  contemporaneamente visibili spiegazione del livello e totale di squadra;
  l'E2E ora verifica titolo e contenuto della curiosità finale. Da ripetere
  sul nuovo SHA: gioco completo, scrittura JSON e PWA Chromium/WebKit.
- La seconda CI (run 48089465391) ha confermato pannello squadra e
  spiegazione del livello 3 visibili insieme, poi ha rilevato un'attesa
  errata del test: nello scenario vengono conclusi quattro tentativi
  (uno perso e tre vittorie), non cinque. Corretto il numero atteso anche
  nelle prove offline; il prodotto conserva lo storico senza creare un
  tentativo artificiale al riavvio di una partita già terminata.
- La ripetizione del run 48090089824 ha superato la partita completa,
  pannello finale con curiosità L3, sessione e quattro record. Nel test
  offline il Worker era attivo ma la pagina non era ancora controllata:
  ora il collaudo attende esplicitamente `navigator.serviceWorker.controller`
  prima di togliere la rete. L'offline continua a verificare la ricarica
  effettiva senza connessione e l'uso del Wasm dalla cache.
- La terza CI sullo SHA `7c96666` ha passato le verifiche di core/Wasm,
  ma una nuova acquisizione E2E ha mancato il pixel di scavo subito dopo
  `scrollIntoView`. Il test ora attende due frame prima di misurare il
  rettangolo del Canvas e generare le coordinate del trascinamento; resta
  obbligatoria la conferma del terreno modificato.
- La CI 28 (`48097725129`) ha completato la partita ma non ha caricato il
  core dopo la ricarica offline: il test si aspettava un livello nuovo dopo
  una sessione già finalizzata. Ora il recupero verifica il riepilogo
  immutabile della squadra; per provare realmente Worker e Wasm offline
  crea poi una nuova squadra dalla sessione completata. Al riavvio finale
  senza stato fisico, la UI mostra il risultato e non una curiosità vuota.

### Consegna finale campagna squadra 0.4

- Codice verificato su `55fdefcdad64c58d6f8361cf32eccec2e5bf417a`, commit
  pubblicato su `main`; run [48098533585](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48098533585)
  verde. Build Node 24.22.3 ed Emscripten 4.0.10; audit senza advisory.
- CI: `npm ci`, typecheck, 23/23 test (HTTP inclusi), validazione dei tre
  livelli, CTest 3/3, 19 scenari nativi e Wasm con parità, partita Chrome e
  test production in Chromium 158 e WebKit 27.2.
- Chrome ha chiuso la campagna 300/300. Il servizio Node ha scritto un solo
  JSON finale in `RUSCELLO_RESULTS_DIR` temporanea; la distinta sessione
  offline è stata conservata separatamente. La pagina conclusa ricaricata
  offline ha mostrato il risultato, consentito una nuova squadra e caricato
  il core dalla cache; nickname e cancellazione esplicita sono stati provati.
- Chromium e WebKit hanno verificato asset, aggiornamento atomico JS/Wasm,
  offline, audio, mute, tastiera e touch. Safari macOS e ascolto umano non
  sono stati eseguiti. La shell locale continua a negare bind loopback e non
  ha Emscripten; la CI ha coperto entrambe le dipendenze.
- Residui: nessun punteggio anti-cheat perché la simulazione è client-side;
  i giochi 2–4 hanno solo ID e schema, non codice; risultati di squadre reali
  si creano soltanto sul computer locale in `<radice-progetto>/results/`.

## Secondo minigioco — ultima verifica locale

- Baseline GitHub `main`: `ca895c4f89692b2112bb3d03002c9dff86eb8495`; tree iniziale locale identico `758d03868fa48ebd5c9a04bec4b83eb8a5f445e0`; nessuna modifica utente locale allo start.
- Core Marble C++20 indipendente, C ABI/Wasm, parser senza `eval`, preview a geometria condivisa, disco a raggio finito, tre livelli con ostacoli fissi e raccolta swept delle stelle. Soluzioni, modello e limiti in `docs/game/marble-star-challenge.md`.
- Menu e sessione condivisa configurati per massimo 600 punti. Corretto il flusso Ruscello per non creare due record-sessioni paralleli: la sessione condivisa è autorevole nelle nuove partite, i record legacy non vengono rimossi e il servizio continua ad accettare schema v1.
- Test finale locale: typecheck riuscito; contenuti 3/3; `npm test` 25 passati, 4 saltati per `listen(127.0.0.1): EPERM`; CTest 4/4; build web riuscita; `node --check` per test browser/Wasm e `git diff --check` riusciti.
- `npm run doctor`: Node 24.7.0 (atteso `.nvmrc` 24.22.3), CMake 4.5.1, Python 3.12.2, clang 21; `emcc`/`emcmake` assenti. Il bundle locale pertanto non comprende il nuovo Wasm e non prova il gioco reale.
- `npm audit --json` fallito per DNS del registro npm (`ENOTFOUND registry.npmjs.org`); verificare il job audit su GitHub.
- Prima di dichiarare completato: eseguire sul commit pubblicato la CI con Emscripten 4.0.10, test HTTP, parità nativo/Wasm, partita Chrome dei due giochi, scrittura JSON e PWA Chromium/WebKit. Correggere e ripubblicare qualsiasi errore sul nuovo SHA.

### Verifica della revisione pubblicata

- Sul run precedente `48125781630` la suite completa e l'audit passavano, ma
  l'E2E offline controllava la spiegazione matematica subito dopo che il
  punteggio aveva raggiunto 100: il punteggio è disponibile prima che quiete
  fisica o uscita dal dominio concludano il tentativo. Il test è stato corretto
  aspettando il pannello effettivamente visibile, senza cambiare il gioco.
- Commit pubblicato su `main`: `e5f70142d18a0afbf307d7cde88c334f5a15caeb`.
  Run [48127907444](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48127907444)
  completato con entrambi i job verdi: npm audit zero advisory; 29/29 test
  Node (inclusi i quattro HTTP), typecheck, validazione, CTest 4/4, core
  Ruscello e Marble, Wasm reale e partite complete.
- Chrome ha completato Ruscello e tutti i livelli Marble, finalizzando una sola
  sessione condivisa 600/600; il servizio ha confermato un unico JSON. La prova
  production ha verificato aggiornamento completo/incompleto, riapertura
  offline con Marble Wasm, acqua e scavo touch e audio Ruscello in Chromium 159
  e WebKit 27.2.
- Il confronto nativo/Wasm coincide allo checkpoint iniziale (Δstato
  `2.84e−15`) e negli esiti stelle/perdita in tutti e tre i percorsi. A fine
  traiettoria collision-rich la differenza di posizione è rispettivamente
  `0.0393 m`, `2.08 m`, `0.0461 m`; i contatti ripetuti amplificano differenze
  floating point. Non viene dichiarata equivalenza delle traiettorie complete.
- La correzione di attesa del test è stata committata come `e5f7014`; typecheck,
  `npm test` locale (25 pass, 4 skip `EPERM` loopback), CTest 4/4 e
  `git diff --check` sono stati ripetuti. Il sandbox locale continua a non
  poter eseguire il servizio HTTP o avere Emscripten; CI ha eseguito entrambi.
- Restano non svolti: Safari macOS reale e valutazione umana dell'audio. La
  prova WebKit è automatizzata e non sostituisce Safari. Il risultato CI va
  letto al link sopra sullo SHA indicato; per gli ulteriori aggiornamenti
  documentali controllare il run del commit successivo.

## Correzione del grafico Marble

- Baseline verificata: `main` puntava a
  `da052ca72c6be38db0749504477205ed33a48bae`; worktree locale pulito e run 40/41
  CI verdi. La causa era l'origine trasformata impostata su `oy` anziché sul
  fondo del grafico. Con y invertita, i punti a y positivo venivano disegnati
  sopra il canvas.
- `draw()` ora trasla all'origine inferiore `oy + size`, conserva `oy` per il
  bordo alto, limita il disegno al quadrato fisico 0–10 e orienta la stella con
  una trasformazione locale. Le etichette degli assi sono disegnate dopo il
  ripristino del contesto, quindi restano diritte. DPR segue sia il resize sia
  la variazione della media query `resolution`.
- Aggiunti test raster browser: verifica di griglia, prima stella, pallina,
  anteprima, curva aggiunta, simbolo della stella, etichette x/y; verifica del
  margine e clipping con canvas non quadrato e curva y=11. Chrome emula DPR 2,
  ridimensiona il viewport e controlla i contenuti in tutti e tre i livelli;
  Chromium e WebKit controllano anche la pallina dopo l'avvio nel test PWA.
- La prima run (42) ha scoperto una doppia dichiarazione `const` nel contesto
  CDP del test, dopo che i pixel principali erano passati. Il test è stato
  corretto con scope locali e la run 43 è verde. La run 44 sul commit finale
  `b332144dc9574e5451392cd1237a180266941752` è verde, inclusi i controlli pixel
  Chromium/WebKit e l'audit.
- Localmente: `npm run typecheck`, `npm run build`, `npm test` (25 pass, 4 skip
  per `listen EPERM` loopback), `node --check` dei due E2E e `git diff --check`
  riusciti. La shell non dispone di `emcmake` e non consente il browser loopback;
  Wasm e browser reali sono stati verificati sul runner CI.
- Non sono state modificate fisica, livelli, punteggi o Ruscello. La verifica
  è automatizzata su browser headless; non è stata fatta un'ispezione umana
  diretta delle schermate né una prova Safari macOS.
- Il commit documentale corrente `af64cedb606d7d93ce1a89555f9a5db5421ca3ac`
  ha una run CI verde [48144595127](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48144595127)
  al retry del job `playable`: l'esecuzione iniziale era uscita con codice 7
  nello script E2E Ruscello senza stack o messaggio applicativo, prima di
  avviare Marble. Il retry sullo stesso SHA ha passato partita, pixel test,
  Chromium/WebKit, PWA e audit; i log hanno confermato entrambe le sessioni
  E2E di produzione. Non sono stati modificati test o timeout per il retry.

## Grafico Marble chiaro

- Segnalazione dell'utente: dopo la correzione geometrica il grafico risultava
  ancora invisibile all'uso. Ispezione del codice `main` (`bb01a509`): il
  renderer disegnava su fondo blu scuro, con griglia bianca quasi trasparente,
  curva iniziale giallo chiaro e pallina quasi bianca. I controlli pixel della
  revisione precedente provavano che il contenuto esisteva, non che avesse
  contrasto sufficiente per questa presentazione.
- La scena e la pagina Marble ora hanno fondo bianco; griglia e assi sono
  grigi, le tre curve hanno colori ambra/verde/viola, le stelle dorate con
  contorno e la pallina blu. Il canvas conserva proporzioni e trasformazione
  fisica/coordinate; CSS e palette non cambiano simulazione o livelli.
- I test raster ora richiedono anche pixel bianchi del fondo e verificano i
  nuovi intervalli di colore, oltre a curva, stella, pallina, griglia, simbolo
  e assi. La prova Chromium copre tre livelli, resize, DPR 2, canvas non
  quadrato e clipping; Chromium/WebKit verificano il primo livello in
  produzione offline.
- In locale superati typecheck, build web, 25 test Node (4 skip `EPERM` socket),
  sintassi E2E e diff check. Run [48160694734](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48160694734)
  verde sul commit `4b52db9f477e2b666e57304c8d1d79fd66abdbeb`: CI ha compilato
  Wasm, completato i test, aperto Marble dal menu e verificato la rasterizzazione
  bianca/ad alto contrasto in Chromium e WebKit.
- Non ho un browser interattivo collegato a questa sessione per un'ispezione
  umana diretta. Il controllo visivo riportato è automatizzato sui pixel; Safari
  macOS non è stato provato. Nessuna modifica a fisica, livelli, punteggi o
  Ruscello.
