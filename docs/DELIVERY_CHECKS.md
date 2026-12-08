# Controlli della consegna

## Collaudo locale iniziale

Ambiente del 7 dicembre 2026: MacBook Air Apple M2, 8 GB, arm64, macOS 26.5.1,
AppleClang 21, CMake 4.5.1, Node 24.7.0. Simulazione a thread singolo. Test del
livello da 64 × 36 celle con passo 1/120 s e 520 marcatori iniziali.

| Area | Comando o procedura eseguita | Risultato |
|---|---|---|
| Baseline | `cmake --preset native-debug`, build, `ctest --preset native-debug` | Scaffold 2/2 passati |
| Contratti e memoria | CTest con i preset native-debug, native-release e native-asan | 3/3 in ogni profilo. ASan e UBSan senza segnalazioni nei casi eseguiti |
| Operatori | `ctest --preset native-release -V` | Divergenza esatta all'interno per il campo lineare, rapporto errore Laplaciano 3,872 tra risoluzioni 32 e 64 |
| Pressione | Proiezione in vasca piena anisotropa | Divergenza massima post-proiezione 1,97 × 10⁻⁷ s⁻¹ |
| Idrostatica | Vasca ferma per 60 passi | Marcatori entro 10⁻⁷ m dalle posizioni iniziali, divergenza entro 10⁻⁷ s⁻¹ |
| Trasporto | Rilascio per 300 passi presso un ostacolo | Area pesata 4 m² per tutto il test, zero marcatori nei solidi, divergenza massima 8,86 × 10⁻⁸ s⁻¹ |
| Regole | `npm test` | 4/4, inclusi pennello e vittoria all'ultimo passo |
| Livello nativo | `node --experimental-strip-types tests/integration/level.mjs` | Con scavo al fondo, vittoria al passo 519 (4,325 s), tre oggetti, 1,1015625 m² nel laghetto. Senza scavo, sconfitta al passo 720, nessun oggetto e 0 m² |
| Contenuti | `npm run validate` | JSON Schema v2 e limiti dei rettangoli superati |
| Web | `npm run build` | TypeScript strict e bundle app/Worker compilati con TypeScript 5.9.3 e Vite 7.3.8 dalla cache, in ambiente di verifica isolato |
| Wasm | `emcmake cmake -S . -B build/wasm -DCMAKE_BUILD_TYPE=Release -DRUSCELLO_BUILD_TESTS=OFF` | `emcmake` mancante. Nessun binario prodotto, parità da verificare |
| Browser | Chrome headless e `node tests/e2e/browser.mjs` | Chrome termina con codice 134. La connessione DevTools locale a 9222 è negata con EPERM. Partita, riavvio, rivelazione e resa visiva ancora da provare in browser |

`npm ci` con il lockfile originale non ha avuto accesso al registro. La copia
locale della cache non conteneva Vite 6.4.1. Il lockfile è rimasto la configurazione di riferimento e la build con quelle versioni è passata sul runner.

## Tempi

Un campione release su M2 ha impiegato circa 396 ms per 720 passi a terreno
intatto e 366 ms per 720 passi con scavo, rispettivamente 0,55 e 0,51 ms per
passo. La misura conta solo `Simulation::advance`. Per confrontare i due
tentativi sullo stesso orizzonte la CLI continua anche oltre il passo di
vittoria. La misura esclude regioni, UI, copie, Worker e rendering.

Il browser registra in console tempo cumulativo dei passi Wasm, copia delle
maschere, disegno Canvas e latenza complessiva delle richieste. Round trip
include calcolo, regole, copie e attesa: non è una misura del solo
trasferimento. Le misure web del runner sono riportate sotto. Il frame rate effettivo non è stato misurato.

## Limiti aperti

L'occupazione visiva ha risoluzione di griglia e l'area pesata dei marcatori
è distinta dalla superficie occupata. Errore della superficie, convergenza
del solutore completo e prestazioni su altri dispositivi restano da
caratterizzare. Illustrazioni procedurali provvisorie. Audio, offline e PWA
rimangono fuori dalla versione corrente.

## Verifica su GitHub Actions della 0.1.0

Il [run 47840418005](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/47840418005)
è riuscito sul commit `2e7b87b`. Ambiente GitHub-hosted Ubuntu 24.04 x86-64,
immagine 20261129.29.1, GNU 13.3.0, Node 24.22.3, Emscripten 4.0.10 e
Chrome headless 158.0.8127.88. Il modello esatto della CPU del runner non
è stato rilevato. Finestra Chrome configurata a 1280 × 950.

- `npm ci`, test TypeScript, build e CTest Release nativi, e build web con
  TypeScript 5.7.3 e Vite 6.4.1 superati.
- Modulo Wasm compilato e verificato in Node. Tutte le aree regionali dei
  due tentativi concordano a ogni passo entro un marcatore, pari a
  0,00390625 m². L'esito delle regole coincide.
- Il collaudo Chrome ha usato il modulo effettivo. Ha verificato sconfitta
  a terreno intatto, riavvio, trascinamento, vittoria con tre oggetti e
  rivelazione visibile soltanto quando il tentativo è concluso.

| Tentativo | Passi Wasm | Copia delle maschere | Rendering Canvas | Round trip Worker | Batch |
|---|---:|---:|---:|---:|---:|
| Terreno intatto | 540,3 ms | 5,6 ms | 136,1 ms | 617,9 ms | 361 |
| Passaggio scavato | 342,7 ms | 4,2 ms | 96,0 ms | 390,1 ms | 260 |

Tempi cumulativi per tentativo su un singolo run. La colonna dei passi
misura solo il lavoro Wasm, mentre round trip include anche quel lavoro
e non va sommato. Rendering misura il codice Canvas lato applicazione.
La prova è headless e non comprende valutazione estetica o compatibilità
con altri browser e dispositivi.

## Revisione locale per la dimostrazione scolastica

Copia Desktop su `8ddb5c9` con `.gitignore` modificato e riferimento remoto
già scaricato a `5e2cb44`. Il ramo `school-demo` parte dall'ultimo commit
remoto verificato. L'eseguibile `/usr/local/bin/node` restituisce 21.0.0.
La sessione seleziona invece il Node 24.7.0 di Homebrew, senza installazioni
globali aggiuntive.

| Controllo | Esito sulla revisione |
|---|---|
| `npm ci --offline --cache /tmp/ruscello-npm --no-audit` | Riuscito con il lockfile aggiornato su macOS arm64 |
| `npm audit --json` prima e dopo l'aggiornamento | Tentato, endpoint indisponibile per ENOTFOUND. Impossibile confermare l'intero albero dei soli advisory attivi |
| `npm run typecheck`, `npm test`, `npm run validate`, `npm run build` | Riusciti, 7/7 test Node. Controllati anche ZIP e copia della coppia Wasm |
| Release nativo e ASan/UBSan | CTest 3/3 nei due profili |
| Prova del livello con regole TypeScript | Vittoria al passo 519 con 1,1015625 m² e tre oggetti. Sconfitta senza scavo |
| Canale da 0,125 m dopo 3 s | 4 m² di marcatori in entrambe le griglie. A valle 1,23438 m² con una riga di celle e 1,48438 m² con due. Area occupata totale 4,15625 e 4,01562 m² |
| Limite di trasporto | Passo troppo grande respinto, tempo e marcatore controllato invariati. Passo ridotto riuscito |
| Cache offline | Test installazione, aggiornamento interrotto, attivazione e risposte offline con cache simulata. Due build isolate con fixture verificano inventario Worker/Wasm e cambio di revisione |
| Doctor e avvio | L'assenza di emcmake viene segnalata e `dev:game` non avvia Vite |
| Wasm reale e parità | Da ripetere su questa revisione. Emscripten assente in sessione |
| Chrome e Safari/WebKit | Chrome headless termina con codice 134 e CDP locale restituisce EPERM. Rilevato Safari 26.5, prova di gioco non eseguita |
| Audio e PWA nel browser | Implementati. Ascolto, ricarica offline col motore reale e prove su dispositivo restano da eseguire |

La catena confermata per l'advisory high è `ruscello → vite@6.4.1`, dipendenza
diretta di sviluppo. L'aggiornamento a 7.3.8 supera anche la soglia del
successivo advisory critico relativo a Vite 7. L'ID del warning originale
non era nel log fornito. [Advisory high](https://github.com/advisories/GHSA-p9ff-h696-f583) · [Advisory critico](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7)

Il nuovo codice misura calcolo, copia, consegna dei buffer dal Worker al
gestore del messaggio e disegno Canvas. La consegna include attesa e
scheduling, e il round trip include anche calcolo e copia. Le misure Chrome
precedenti sono della 0.1.0, non della revisione scolastica. Le prove del
canale mostrano sensibilità a griglia e passo, senza stabilire un ordine di
convergenza dell'interfaccia.

## Collaudo della revisione school-demo pubblicata

La prima pubblicazione è `225bc5b35ba68e19baa7c085c2bb8d8f74d3ef5c`.
I tre commit locali sono stati replicati via GitHub API con somme degli
alberi identiche. Il ramo remoto `main` resta su `5e2cb44`.

Con [run 47846651997](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/47846651997)
sul commit `2df07fb` si è stabilita la baseline reale. Il primo collaudo
esteso su due browser è il
[run 47847025243](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/47847025243),
sul commit `49bda2a`. Il
[run 47847741403](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/47847741403)
sul commit `458e98b` ha aggiunto e superato lo scavo touch su viewport da 390 px.

Ambiente CI Ubuntu 24.04 x86-64, Node 24.22.3 ed Emscripten 4.0.10. Chrome
headless installato sul runner e Playwright 1.65.2 con Chromium e WebKit 27.2.
Il test di produzione usa due build e un server locale che consegna
intenzionalmente i byte Wasm della prima build sotto l'URL della seconda.
L'integrità impedisce l'attivazione, la cache precedente resta utilizzabile
e la versione completa si attiva dopo la chiusura della vecchia pagina.
Il test ricarica offline e gioca con il modulo reale. I controlli audio
osservano il grafo Web Audio reale (ripresa del contesto, avvio e stop,
variazione del guadagno, mute e persistenza durante il riavvio del livello).

La prova numerica aggiuntiva percorre un ostacolo con la stessa griglia e
due passi temporali, mantenendo distinte area pesata e area occupata. CTest
locale Release e ASan/UBSan superati, 3/3 in entrambi i profili.

**Verifica manuale aperta:** Safari reale su macOS e ascolto da altoparlanti.
Vedere [Prova su Mac](development/school-demo.md).

### Revisione consigliata

[Run 47849273560](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/47849273560)
su `86fd42af62f935ac772d0a7d5a7550fd70489c84`: job playable e audit riusciti.
Sono passati npm ci, typecheck, 7 test Node, validazione, CTest 3/3,
Wasm reale, parità con il core nativo, bundle di produzione, Chrome e le prove
estese in Chromium e WebKit. `npm audit --json --audit-level=high` ha
riportato 0 advisory totali. Il run 47848410177 precedente aveva rilevato
un timeout intermittente di WebKit dopo un reload. La revisione consigliata
prende in carico i client all'attivazione, senza forzare l'attivazione
mentre la versione precedente è ancora in uso.

Campioni cumulativi in millisecondi per la partita vinta nel run riuscito:

| Browser e percorso | Fisica Wasm | Copia maschere | Messaggi e attesa | Canvas |
|---|---:|---:|---:|---:|
| Chrome, trascinamento | 386,2 | 4,7 | 54,4 | 134,1 |
| Chromium Playwright, touch offline 390 px | 328,5 | 4,3 | 44,9 | 109,6 |
| WebKit Playwright, touch offline 390 px | 389 | 6 | 870 | 255 |

I messaggi e l'attesa sono stimati sottraendo dal round trip la durata del
lavoro nel Worker. Comprendono entrambe le direzioni e lo scheduling.
Questi campioni dipendono da browser, risoluzione dei timer e carico del
runner. Non sono un benchmark hardware né una misura del frame rate.

## Livello verticale su main

La griglia passa da 64 × 36 a 36 × 64 celle, quindi mantiene lo stesso
numero di celle e il passo spaziale di 0,125 m. La riserva contiene
448 marcatori anziché 520. L'API C v3 esporta coordinate Float32 in
ordine stabile. Una risposta di avanzamento contiene 3.584 byte di
coordinate e 2.304 byte di maschera solida, per 5.888 byte complessivi
nei buffer trasferiti, esclusi i metadati del messaggio.

**Esiti nativi, confermati in Wasm** entro un marcatore per ogni misura
regionale a ogni passo. Tutti gli scenari mantengono 1,75 m² pesati
nei 720 passi campionati.

| Scenario | Esito | Oggetti | Area al termine della partita | Picco a 6 s di prova |
|---|---|---:|---:|---:|
| Terreno intatto | Sconfitta | 0 | 0 m² | 0 m² |
| Canale guidato | Vittoria al passo 230 | 3 | 1,0078125 m² | 1,58984375 m² |
| Canale alternativo | Vittoria al passo 236 | 3 | 1,00390625 m² | 1,59765625 m² |
| Sequenza di tocchi | Vittoria al passo 230 | 3 | 1,0078125 m² | 1,58984375 m² |
| Canale verso cavità sinistra | Sconfitta | 0 | 0 m² | 0 m² |
| Rimozione totale della terra | Sconfitta | 3 | 0,4921875 m² | 0,4921875 m² |

Il picco della prova può superare quello di partita perché la CLI
completa l'orizzonte di misura dopo il primo passo vincente. La
rimozione totale lascia scorrere parte del getto nella cavità
sinistra e disperde il resto attorno alla paratia. La prova finale
misura 1,109375 m² nella cavità sinistra a 6 s. La condizione di
vittoria richiede almeno 1 m² nel bacino del castoro. Nessuna penalità
dipende dall'area scavata.

Il renderer precedente colorava la maschera MAC cella per cella.
Il nuovo ricostruisce un campo da un kernel compatto su quattro
campioni per cella per asse e usa l'alpha del campo come contorno.
Sono stati preferiti questo campo e la combinazione di contributi
a cerchi indipendenti, per evitare una superficie granulare senza
aggiungere marcatori o soluzioni di pressione. Il supporto non può
oltrepassare una cella solida o tagliare l'angolo di una roccia. La
composizione è ritagliata sulla maschera aperta. La banda del contorno
approssima la superficie e può estendersi a un campione vicino a un
marcatore. Le misure e la raccolta restano nel core.

In locale sono passati CTest Release e ASan/UBSan (3/3), build Wasm
Emscripten 4.0.10, confronto dei sei scenari, validazione e otto test
Node. L'avvio locale per osservazione è stato tentato. Chrome headless
esce con 134 e il server Vite riceve EPERM sul socket loopback. Il
collaudo interattivo automatico usa browser reali headless in CI.
La revisione estetica manuale prima/dopo resta aperta.

Il [run 48018863697](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48018863697)
sul commit `fe029a61ef294f08efe5579e9cff5a615b6b1db1` è riuscito.
Chrome ha verificato rapporto 9:16, scavo rapido, modifica della
superficie visibile, sconfitta, riavvio e vittoria. Chromium e WebKit
automatizzati hanno giocato offline a 390 px con tocchi e hanno
verificato il ricambio PWA fra due build con coppie JS/Wasm distinte.
Il contenuto incompatibile è stato respinto e il nuovo precache integro
ha consentito una partita offline.

Campioni cumulativi di una partita vinta in Ubuntu 24.04 x86-64 su
GitHub Actions, Node 24.22.3, Emscripten 4.0.10. Chrome headless e
Playwright 1.65.2 con Chromium e WebKit. Il tempo dei messaggi include
attesa e scheduling, mentre la misura Canvas include ricostruzione e
disegno lato applicazione. WebKit ha granularità dei timer più grossolana.

| Prova | Fisica Wasm | Copia | Messaggi e attesa | Rendering | Fotogrammi | Byte trasferiti |
|---|---:|---:|---:|---:|---:|---:|
| Chrome, trascinamento | 165,3 ms | 1,7 ms | 203 ms | 113,2 ms | 117 | 683.008 |
| Chromium, touch offline | 153,9 ms | 1,5 ms | 156,9 ms | 89,3 ms | 117 | 683.008 |
| WebKit, touch offline | 163 ms | sotto la granularità | 387 ms | 105 ms | 123 | 718.336 |

Il costo applicativo medio di ricostruzione e rendering nel campione
Chrome è 0,97 ms per disegno. I tempi dipendono dal runner e non
misurano presentazione GPU o frame rate su dispositivi reali.

## Campagna 0.2.0

Prove locali su Apple M2 arm64 con CMake, AppleClang, Node ed Emscripten
4.0.10. CTest Release 3/3. Le prove del core verificano proiezione con
velocità normale zero, blocco del trasporto, apertura delle facce
liberate e traiettoria periodica della lamina. Gli scenari completi
controllano a ogni passo che nessun marcatore sia in una cella solida
o fuori dal dominio e che l'area pesata sia 1,75 m².

| Livello | Caso | Esito e punteggio | Picco trattenuto |
|---|---|---|---:|
| Il primo ruscello | Canale guidato | Vittoria 100 | 1,590 m² |
| Il primo ruscello | Diga aperta senza scavo | Sconfitta per quiete, 0 | 0 m² |
| Il primo ruscello | Terra rimossa ovunque | Sconfitta, 64 | 0,492 m² |
| Tra le rocce | Via esterna / varco interno | Vittoria 100 in entrambi | 1,496 / 1,434 m² |
| Tra le rocce | Canale del primo livello | Sconfitta per quiete, 10 | 0 m² |
| La paratia scorrevole | Canale guidato | Vittoria manuale, 100 | 1,492 m² |
| La paratia scorrevole | Fondo cieco | Sconfitta manuale, 0 | 0 m² |

Il limite di 720 passi è l'orizzonte del test numerico. La partita non
ha questo limite. I percorsi senza arresto automatico sono chiusi nel
test a fine campione con le regole del comando manuale. Il confronto
nativo/Wasm controlla dodici tentativi, aree a ogni passo entro il peso
di un marcatore, velocità RMS e massima entro 10⁻⁸ m/s e posa della
lamina identica. I percorsi sono riproducibili in `tests/integration/level.mjs`.

Una misura locale sul livello 3 e sullo stesso percorso, per 720 passi
nativi, ha rilevato 373,9 ms con e 350,0 ms senza lamina, circa +6,8%.
Conta soltanto `Simulation::advance`. La differenza include il costo
computazionale e la risposta fisica modificata dalla lamina.

Il [run 48023898800](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48023898800)
sul commit `5a9d26d97ce305c7c85c344ff25efc2611bfcf2a` è riuscito.
Su Chrome headless sono passati sconfitta per quiete, controllo della
pala minima e massima, persistenza al reset, scavo rapido, vittoria nei
tre livelli, progressione con score azzerato, conclusione manuale e
pannello finale. Prima dell'arresto con 100 punti il pannello resta
nascosto. Il canvas mantiene le proprie dimensioni dopo la rivelazione.
Su Chromium e WebKit automatizzati sono riusciti anche scavo touch a
390 px, riapertura offline, riavvio e ricambio della coppia JS/Wasm.
ASan/UBSan locale 3/3. I primi run Chrome avevano dato timeout sullo
scavo o sul punteggio. Il test definitivo usa campioni sparsi su frame
distinti, mentre il gioco conserva anche i campioni aggregati dal browser.

Tempi cumulativi delle vittorie Chrome, in millisecondi, Ubuntu 24.04
x86-64 su GitHub Actions. I tentativi hanno lunghezze differenti.

| Livello | Fisica Wasm | Copia | Messaggistica e attesa | Rendering |
|---|---:|---:|---:|---:|
| 1 | 219,4 | 1,9 | 255,6 | 140,9 |
| 2 | 316,5 | 3,6 | 344,4 | 208,9 |
| 3 | 327,0 | 3,3 | 319,5 | 227,5 |

Sono tempi di un solo run, non di una misura GPU, e i numeri relativi
alla messaggistica comprendono attesa e scheduling. La comparazione
misurata a percorso e numero di passi costanti è quella nativa sopra.
Safari reale e valutazione visiva manuale non sono stati eseguiti.

## Rifinitura 0.3.0

- CTest locale Release e ASan/UBSan 3/3. Il contratto C v5 rifiuta
  atomicamente un lotto che contiene una roccia, accetta una cella
  autorizzata, rende innocua la ripetizione del lotto e verifica il
  bilancio al passo successivo.
- Tredici scenari nativo/Wasm. Nel nuovo caso, 104 celle vengono
  liberate al passo 115. Fino a quel momento il laghetto non riceve
  acqua. Poi il tentativo raggiunge 1,58984375 m² nel bacino e tutti
  gli oggetti. Area pesata totale 1,75 m² durante la prova, nessun
  marcatore nativo in un solido o fuori dal dominio. Parità delle
  misure regionali entro il peso di un marcatore.
- Quindici test Node e convalida dei tre livelli. Includono dati locali
  malformati, indisponibilità e quota, salvataggio idempotente, separazione
  per regole e livello, reset degli input e quiete dopo lo scavo.
- Diecimila segmenti sovrapposti su una piccola regione hanno richiesto
  circa 30–34 ms in Node su Apple M2. L'insieme dei corrispondenti indici
  unici è rimasto sotto 100 celle. È una prova della deduplicazione,
  non un benchmark del dispositivo di input o del browser.
- Il [run 48028647240](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48028647240)
  su `87f62bbe5cbbfb3e1c761b41cc0bf969c4f4c5cc` ha registrato 104 celle
  applicate e 155 batch inviati mentre il puntatore era in cattura
  durante il flusso. Il collaudo ha vinto, cambiato livello, abbandonato
  su conferma e verificato che riapertura offline, cambio di nome e
  cancellazione esplicita abbiano l'effetto previsto sullo storage.

L'archivio è composto da una chiave per tentativo con UUID, nickname,
livello, versione di regole, componenti, raccolta, esito, motivo e data
ISO. I dati sconosciuti o malformati sono ignorati dalla classifica e
non causano un blocco. La cancellazione rimuove le chiavi dei risultati
di tutte le versioni e conserva le preferenze.

### Revisione di integrazione finale

- Sul commit `a561d3fc58aa00b5ed65b28e95869e3159958505`, run
  [48029749181](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48029749181):
  audit, build WebAssembly e confronto nativo/Wasm riusciti. Chrome ha
  superato partita, controlli, audio, cambio di versione e riapertura
  offline. La fase WebKit si è fermata prima dell'audio: dopo la prima
  navigazione il service worker risultava attivo ma la nuova pagina
  restava non controllata per 30 s.
- Corretta la precondizione del collaudo: in assenza di controller il test
  attende che la registrazione sia pronta, ricarica una volta e richiede
  ancora un controller. Le prove successive continuano a usare rete offline
  e cache di produzione reali.
- Il run [48065739913](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48065739913)
  sul commit `98413945c3a0a5ebd5d264172ed919524709b094` ha superato audit,
  Wasm/parità, ma ha fallito nell'E2E Chrome prima del test di produzione.
  Il test campionava esattamente sul bordo di una cella, rendendo il pixel
  dipendente dalla rasterizzazione. Ora campiona il centro della cella.
- Commit `905c5320922441b9a8b3dd790cda4ecd08da44b1` include questa correzione
  e il fallback di navigazione del test WebKit. Il run
  [48066470289](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48066470289)
  è riuscito interamente. Il report audit sul runner Ubuntu 24.04 ha
  rilevato zero vulnerabilità (`npm audit --json`).
- Sul codice locale dopo la modifica del test: build web, 15 test Node,
  convalida dei tre livelli, CTest Release 3/3 e tredici scenari nativo/Wasm
  passati. La vittoria verificata sul primo livello conserva 1,58984375 m²
  nel bacino e raccoglie tre oggetti. Safari reale e ascolto umano non sono
  stati eseguiti.

### Baseline completata su `905c532`

Run [48066470289](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48066470289),
commit `905c5320922441b9a8b3dd790cda4ecd08da44b1`, Ubuntu 24.04 x86-64,
Node 24.22.3 ed Emscripten 4.0.10. Tutti i job sono riusciti:
`npm ci`, typecheck, 15 test Node, validazione dei tre livelli, CTest
Release 3/3, integrazione nativa, build WebAssembly e confronto, gioco
completo, test PWA in Chromium 159 e WebKit 27.2, audit zero advisory.

L'E2E Chrome ha verificato nickname trattato come testo, classifica locale,
tutti i livelli, ritorno al livello 2, matematica nascosta prima della fine,
input durante la simulazione e conclusione. Nel tratto con scavo attivo:
52 celle applicate in 152 tick di trascinamento, 159 tick fisici e 162
frame. In quella partita i costi cumulativi sono stati 269,1 ms di fisica,
3,4 ms di copie, 463,4 ms di consegna/scheduling e 187,6 ms di rendering;
936192 byte trasferiti. La consegna include attese del browser e non è
tempo puro di trasferimento.

La prova PWA di produzione, in entrambi i motori, ha caricato online,
riaperto e vinto offline con Wasm, ha ripristinato il nickname e le
preferenze, verificato volume/mute e respinto una coppia di aggiornamento
mista prima di attivare e usare la coppia completa. L'audio è stato
osservato tramite nodi Web Audio reali: texture da 19 e 13 secondi,
transizioni di guadagno, mute, stop, riavvio e segnale di esito. Questa è
una verifica funzionale del grafo, non una valutazione umana della qualità
sonora.

Tempi cumulativi delle partite production E2E, in ms, stesso runner
Ubuntu 24.04 x86-64; sono campioni singoli con lunghezza partita diversa.

| Browser | Tentativo | Fisica | Copie | Consegna/scheduling | Rendering | Passi | Frame |
|---|---|---:|---:|---:|---:|---:|---:|
| Chromium 159 | online | 249,0 | 3,8 | 436,9 | 194,9 | 195 | 197 |
| Chromium 159 | offline | 154,0 | 1,2 | 256,7 | 114,5 | 113 | 115 |
| WebKit 27.2 | online | 295 | 12 | 1609 | 401 | 190 | 194 |
| WebKit 27.2 | offline | 189 | 6 | 907 | 177 | 115 | 121 |

Sono misure di un runner condiviso, non confronti di prestazione tra
browser né misure su Mac. Safari reale, ascolto con altoparlanti e prova
su telefono non sono stati eseguiti. La prova manuale è descritta in
[`development/school-demo.md`](development/school-demo.md).

## Aggiornamento campagna 0.4

La revisione corrente aumenta a tre i contorni mobili e aggiunge sessione
di squadra e servizio JSON locale. I risultati numerici e la calibrazione
sono in `PROGRESS.md` e `mathematics/sliding-screen.md`.

- Eseguiti localmente: typecheck, CTest nativo 3/3, validazione contenuti,
  scenari nativi e Wasm con ABI v6 e confronto per ogni livello/scenario.
- Test unitari del contratto sessione e scrittura atomica eseguiti. I quattro
  test HTTP sono saltati qui perché il sandbox nega bind loopback; devono
  risultare attivi nella CI.
- Build del frontend e partita browser di questa revisione devono essere
  verificate sullo SHA corrente dalla CI. Non vengono attribuiti a questa
  revisione i precedenti risultati browser/PWA.

### Baseline completata 0.4 — codice `55fdefc`

Run [48098533585](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48098533585),
revisione `55fdefcdad64c58d6f8361cf32eccec2e5bf417a`, GitHub Actions
Ubuntu 24.04, Node 24.22.3 ed Emscripten 4.0.10. Tutti i job sono riusciti:
`npm ci`, typecheck, 23 test (inclusi i quattro test HTTP), contenuti 3/3,
CTest 3/3, 19 scenari nativi e Wasm, build WebAssembly e confronto,
partita completa Chrome, audit senza vulnerabilità e prove PWA in Chromium
158 e WebKit 27.2.

La partita Chrome ha completato tre livelli con 100 punti ciascuno. Il
servizio locale ha scritto esattamente un risultato finale verificato
(300/300) nella directory temporanea di CI; la seconda sessione generata
per la prova offline è rimasta separata. Il browser ha ricaricato il
risultato concluso offline, avviato una nuova squadra, eseguito il core
Wasm dalla cache, cambiato nickname e cancellato i risultati solo dopo
comando esplicito.

Le prove di produzione Chromium e WebKit hanno verificato caricamento
online, aggiornamento tra due versioni, rifiuto della coppia incompleta,
riapertura offline con Wasm, input tastiera e touch, audio dopo gesto,
volume e mute. La misura combina suite automatica, browser headless e
server Node su runner Linux; non è una prova Safari macOS né un ascolto
umano. In locale restano negati socket loopback e disponibilità Emscripten.

### Marble Star Challenge — revisione corrente

- Baseline: `ca895c4f89692b2112bb3d03002c9dff86eb8495`, tree `758d03868fa48ebd5c9a04bec4b83eb8a5f445e0`.
- In locale: typecheck/build web, contenuti 3/3, 25 test Node passati, quattro test HTTP saltati per `EPERM`, CTest 4/4 e controlli di sintassi E2E passati.
- Non verificabili in questa shell: HTTP del servizio (`listen EPERM`) e compilazione locale Emscripten; entrambi sono stati verificati nel runner, vedi il rapporto sul run `48127907444` sotto.
- L'audit locale non ha raggiunto il registry (`ENOTFOUND registry.npmjs.org`); l'audit sul runner GitHub ha riportato zero advisory.

## Verifica finale Marble Star Challenge

Sul commit `e5f70142d18a0afbf307d7cde88c334f5a15caeb`, il run
[48127907444](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48127907444)
è terminato con job `playable` e `audit` riusciti. Ambiente GitHub Actions
Ubuntu 24.04 x86-64, Node 24.22.3, Emscripten 4.0.10; audit npm: zero
vulnerabilità. `npm ci`, typecheck, test e validazione contenuti superati;
29/29 test Node (quattro test HTTP inclusi) e CTest Release 4/4.

La build compila entrambi i core Wasm. I test nativi/Wasm Marble hanno raccolto
le tre stelle e concordato su perdita in tutti i tre scenari; lo stato ai
primi 60 tick differisce di `2.84e−15`. Le traiettorie finali con collisioni
ripetute sono sensibili alle differenze floating point: Δpos finale L1 `0.0393
m`, L2 `2.08 m`, L3 `0.0461 m`; questa suite non dimostra equivalenza
step-by-step dopo la divergenza dei contatti.

Chrome ha completato le tre partite di Marble e verificato con il servizio
locale Node una sessione condivisa finalizzata una sola volta a 600/600 con
un solo file JSON. In produzione, Chromium 159 e WebKit 27.2 hanno verificato
primo caricamento, update misto rifiutato, update completo, cache/offline,
riapertura con il vero core Marble Wasm, scavo touch e audio di Ruscello.
Campioni cumulativi Ruscello (ms): Chromium, tentativi online/offline,
fisica `422/379`, copia `4/4`, consegna+scheduling `470/707`, Canvas `301/353`;
WebKit `474/449`, `5/3`, `1476/1974`, `522/401`. Le misure sono singoli run
su runner condiviso e non confronti di prestazione fra browser.

Il test offline è stato corretto per attendere la conclusione effettiva del
tentativo prima di aspettarsi la curiosità; il punteggio di 100 viene mostrato
durante la simulazione. La correzione è coperta dal run sopra. Safari reale su
macOS, ascolto umano e prova su telefono non sono stati eseguiti. Il servizio
HTTP non è avviabile nel sandbox locale (`listen EPERM`), perciò la scrittura
effettiva è stata verificata sul runner in una directory temporanea, non sui
risultati reali delle squadre.

## Palette bianca ad alto contrasto Marble

L'utente ha riferito che il grafico restava difficile da vedere. Sul commit
precedente il codice disegnava su un canvas navy, con griglia e colori chiari
poco distinguibili. La trasformazione era già corretta e pixel testavano la
presenza degli oggetti: mancava un controllo del fondo bianco e del contrasto.

Sul commit `4b52db9f477e2b666e57304c8d1d79fd66abdbeb`, il run
[48160694734](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48160694734)
è verde. La scena usa fondo bianco, griglia/assi grigi, curve ambra, verde e
viola, stelle dorate contornate e pallina blu. Le coordinate e il core fisico
sono invariati. I test ora richiedono fondo bianco e campionano i nuovi colori
senza confrontare screenshot completi.

E2E Chromium: pixel dei tre livelli, resize, DPR 2, grafico non quadrato,
clipping del tratto fuori dominio, simbolo e label. Chromium 159 e WebKit 27.2:
Marble aperto dal menu in produzione offline, griglia/stella/anteprima/pallina,
curva aggiunta e pallina dopo l'avvio. Suite in CI, build Wasm e test completi
verdi; localmente typecheck, build web, 25 test Node e controlli di sintassi
passati, quattro test HTTP saltati per `EPERM` del sandbox.

La sessione non dispone di browser interattivo per una valutazione umana della
schermata; questa verifica usa pixel reali del Canvas in browser headless. Se
una PWA installata mostra ancora la vecchia palette, chiuderla e riaprirla
online per attivare la nuova cache/versione. Safari macOS non è stato provato.

## Regressione rendering Marble

Il codice del commit `b332144dc9574e5451392cd1237a180266941752`, incluso
nell'HEAD documentale `af64cedb606d7d93ce1a89555f9a5db5421ca3ac`, è verificato
dal run [48144595127](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48144595127)
(retry riuscito, entrambi i job verdi). Il test E2E controlla i pixel del canvas in tutti i
tre livelli Chromium: griglia, stella attesa, pallina, anteprima, curva fisica
aggiunta, simbolo orientato e testi degli assi. A DPR 2 il test cambia il
viewport e verifica un canvas non quadrato, il margine superiore e il clipping
di una curva costante y=11 fuori dal dominio. Misura il backing store rispetto
alle dimensioni CSS anziché confrontare screenshot esatti. In Chromium e
WebKit il test di produzione controlla anche contenuti prima del lancio,
curva aggiunta e posizione visibile della pallina dopo l'avvio.

La prima run della correzione, `48141758531`, ha passato i pixel test Chrome
ma trovato una doppia dichiarazione globale nel test CDP; il test è stato
isolato in scope e la run `48142357350` è passata. È poi stata aggiunta la
prova pixel in WebKit e verificata nella run 44. La prima esecuzione della
successiva run 45 si è interrotta con exit 7 nello script E2E Ruscello, senza
diagnostica e prima di Marble; il retry ha passato entrambi gli E2E in tutti
e due i browser. Il rendering nuovo
supera dunque controlli automatici in Chromium 159 e WebKit 27.2. Non è stato
possibile fare un confronto visivo manuale in questa sessione; Safari macOS
reale non è stato provato.

Localmente la compilazione TypeScript/web, 25 test Node, sintassi E2E e
`git diff --check` sono passati. Quattro test HTTP sono saltati perché il
sandbox rifiuta `listen(127.0.0.1)`; Emscripten non è installato localmente.
La CI sul runner ha compilato i moduli Wasm e completato E2E/PWA. Nessun test
fisico o benchmark aggiuntivo è stato introdotto in questa iterazione.
