# Matematica in gioco

**Italiano** · [English](README.en.md)

[**Gioca nel browser**](https://giovanniiacuzzo.github.io/Gioco-Matematica/) · [Lezione di 15 minuti](#lezione-di-15-minuti) · [Avvio locale](#avvio-locale) · [Segnala un problema](https://github.com/GiovanniIacuzzo/Gioco-Matematica/issues/new)

Una pallina manca l’ultima stella. Conviene alzare tutta la rampa o cambiarne l’inclinazione?

**Matematica in gioco** raccoglie tre minigiochi per sperimentare con le funzioni, l’interpolazione e la logica. Si può giocare da soli, in famiglia o a squadre. Ogni tentativo offre un’occasione per fare una previsione, verificarla e spiegare cosa si è imparato.

## Prima partita

Per giocare bastano un browser aggiornato e una connessione al primo avvio. Puoi usare un computer, un tablet o uno smartphone. Non servono un account GitHub o conoscenze di programmazione.

1. [Apri il gioco](https://giovanniiacuzzo.github.io/Gioco-Matematica/) in una sola scheda. Inserisci un nome di fantasia, anche se giochi da solo, e premi **Inizia**.
2. Premi **Scegli il gioco** e apri **Tutorial** sotto *Marble Star Challenge*. In *La prima rampa* modifica la retta e lancia la pallina.
3. Prosegui con **Esplora** per scegliere un livello. Quando la squadra è pronta, **Torneo a tempo** avvia la procedura di gara. Il cronometro parte alla conferma.

**Per una lezione senza rete**, apri prima il gioco online sul dispositivo che userai, attendi il caricamento e ricarica la pagina. Disattiva la connessione e prova ad aprire il livello scelto nello stesso browser. La disponibilità offline dipende dalla memoria del browser. Evita la navigazione privata e conserva il link nei preferiti.

## I giochi e la matematica

### Marble Star Challenge

**Costruisci una pista con il grafico di una funzione.** La pallina deve raccogliere le stelle evitando gli ostacoli. Può anche staccarsi dalla pista, perciò la forma del grafico e la traiettoria della pallina possono essere diverse.

Nella retta $y=mx+q$, aumentare $q$ di una unità alza ogni punto di una unità. Aumentare $m$ di $0{,}1$ alza la pista di $0{,}2$ in $x=2$ e di $0{,}8$ in $x=8$. Se la prima stella è già a portata di mano e l’ultima è troppo in alto, quale modifica proveresti?

### Curve Architect

**Scegli i punti attraverso cui deve passare la pista.** Questi punti si chiamano *nodi*. L’interpolazione costruisce una curva che li attraversa. La sfida è raccogliere le stelle usando i nodi con criterio.

Con $n$ nodi di ascisse distinte esiste un unico polinomio di grado al più $n-1$ che passa per tutti. Spostare un nodo può modificare il grafico anche molto lontano. Con i **segmenti**, invece, cambiano solo i tratti adiacenti. La **spline cubica naturale** raccorda polinomi cubici mantenendo continue le prime due derivate.

*Prova con gli stessi nodi.* Confronta i tre metodi nel terzo livello del tutorial, *Cambio di passo*. Quale pista oscilla di più vicino ai bordi? Aggiungere un punto migliora sempre il risultato?

### Scacco Tattico

**Risolvi una posizione di scacchi.** Seleziona un pezzo e la casa di arrivo oppure trascinalo. Le prime combinazioni insegnano a guadagnare materiale. Nella prova finale del torneo inserisci anche le risposte dell’avversario e premi **Esegui piano**.

Il legame con la matematica è nel ragionamento per casi. Per dimostrare un matto forzato in due devi trovare una prima mossa tale che, **per ogni** difesa legale, **esista** una tua risposta che dia matto. La risposta può cambiare da un ramo all’altro. Il gioco ti chiede di inserire una sequenza. Riesci a spiegare anche le alternative?

## Lezione di 15 minuti

Per una classe di quinta superiore basta anche un solo computer collegato al proiettore. Apri *La prima rampa* e dividi la classe in coppie.

| Tempo | Attività |
|---|---|
| 0–3 min | Fai un lancio. Chiedi a ogni coppia di individuare la prima stella mancata e annotare se la pallina passa sopra o sotto. |
| 3–8 min | Una persona propone una modifica a $m$ o a $q$. L’altra disegna la nuova retta prima del lancio. Poi si scambiano i ruoli. |
| 8–12 min | Prova due proposte sullo schermo. Confronta il punto in cui passa la retta con quello in cui passa la pallina. |
| 12–15 min | Chiedi come inclinare la retta mantenendo fisso un punto $(x_0,y_0)$. Verificate insieme la relazione $q=y_0-mx_0$. |

## Torneo a squadre

Prima di creare le squadre, apri **Codice e durata**. Imposta lo stesso codice, ad esempio `SFIDA`, e la stessa durata su ogni dispositivo. Il codice seleziona le prove. Ogni postazione conserva i propri risultati.

| Durata per gioco | Tempo massimo per tre giochi, pause escluse |
|---|---|
| 5 min | 15 min |
| **8 min** (predefinita) | **24 min** |
| 10 min | 30 min |

Il ramo `main` prevede **cinque prove per gioco**. La [demo pubblica](https://giovanniiacuzzo.github.io/Gioco-Matematica/) viene aggiornata separatamente. Prima di confrontare le squadre verifica in **Come si gioca** che tutte le postazioni mostrino lo stesso numero di prove.

- Un solo timer copre le cinque prove di ciascun gioco. Puoi cambiare prova e riprovare. Il tempo continua a scorrere anche se chiudi la pagina.
- Conta il miglior risultato di ogni prova, fino a 100 punti. Le prove mancanti valgono zero. Il voto su 100 è la media dei 15 risultati, arrotondata a un decimale. Tutorial ed Esplora sono esclusi.
- La consegna è definitiva. **Cambia squadra** e **Concludi sessione** chiudono anche la gara in corso. [Regole e collaudo del torneo](docs/torneo.md).

<details><summary><strong>Salvare, esportare e recuperare i risultati</strong></summary>

Nella demo i dati restano nel browser. Prima di cancellarli o cambiare computer, usa **Scarica risultato** per salvare il file JSON della squadra. Per una tabella apribile in un foglio di calcolo scegli **Gestisci postazione → Esporta punteggi** su ogni dispositivo e raccogli i CSV.

Per recuperare una squadra scegli **Gestisci postazione → Apri una sessione** su una postazione libera e seleziona il JSON della squadra. L’archivio completo del browser ha un formato diverso. Se la pagina si blocca usa **Ripristina → Ricarica la squadra attuale**. Potresti perdere il tentativo in corso.

Con `npm run dev:game` il servizio locale salva anche `results/<sessionId>.json` e conserva la revisione precedente in `results/.previous/`. Il voto è nel campo `result.score100`. Tieni i dati delle squadre fuori da Git.

</details>

## Avvio locale

Per giocare su un altro computer puoi semplicemente aprire [la demo](https://giovanniiacuzzo.github.io/Gioco-Matematica/). Segui i passaggi qui sotto se vuoi eseguire il codice di `main`, modificare i giochi o salvare i risultati anche su disco.

### 1. Prepara il computer

I comandi usano il Terminale di macOS o Linux. Su Windows usa [Ubuntu con WSL](https://learn.microsoft.com/it-it/windows/wsl/install) ed esegui tutti i passaggi nella finestra di Ubuntu.

Servono [Git](https://git-scm.com/downloads), [Python 3](https://www.python.org/downloads/), [CMake](https://cmake.org/download/) 3.24 o successivo, un compilatore C++20, Make e [nvm](https://github.com/nvm-sh/nvm#installing-and-updating) per installare la versione di Node.js prevista dal progetto. Dopo aver installato nvm riapri il terminale.

- **macOS** — `xcode-select --install` installa gli strumenti da riga di comando di Apple, inclusi Git, Make e Clang. Installa anche CMake e verifica che `cmake --version` funzioni nel terminale.
- **Ubuntu 24.04 / WSL** — `sudo apt update && sudo apt install -y git python3 cmake build-essential curl` installa gli strumenti di base. Installa nvm separatamente.

### 2. Scarica il progetto

```bash
cd "$HOME"
git clone https://github.com/GiovanniIacuzzo/Gioco-Matematica.git
cd Gioco-Matematica
```

Puoi anche [scaricare i sorgenti in formato ZIP](https://github.com/GiovanniIacuzzo/Gioco-Matematica/archive/refs/heads/main.zip). In questo caso salta i tre comandi precedenti, estrai l’archivio e apri il terminale nella cartella che contiene `package.json`. Lo ZIP contiene i sorgenti da compilare. Il doppio clic su `index.html` da solo non avvia il gioco.

### 3. Installa gli strumenti del progetto

Esegui questi comandi una sola volta. Emscripten compila il motore C++ di Marble in WebAssembly per il browser. Se hai già `$HOME/emsdk`, salta la riga `git clone` qui sotto.

```bash
nvm install
nvm use
npm ci
git clone --branch 4.0.10 --depth 1 https://github.com/emscripten-core/emsdk.git "$HOME/emsdk"
"$HOME/emsdk/emsdk" install 4.0.10
"$HOME/emsdk/emsdk" activate 4.0.10
```

### 4. Avvia i giochi

Dalla cartella del progetto, al primo avvio e ogni volta che riapri il terminale, esegui il blocco seguente. Se hai usato Git, torna nella cartella con `cd "$HOME/Gioco-Matematica"`.

```bash
source "$HOME/emsdk/emsdk_env.sh"
nvm use
npm run doctor
npm run dev:game
```

Apri [http://127.0.0.1:5173/](http://127.0.0.1:5173/) sullo stesso computer. Lascia il terminale aperto mentre giochi. Premi **Ctrl+C** nel terminale per fermare il servizio.

**Se qualcosa va storto**, controlla l’output di `npm run doctor`. Se manca `emcmake`, verifica il percorso di `emsdk_env.sh`. Se Node è diverso dalla versione 24, esegui `nvm install` e `nvm use` nella cartella del progetto. Se la porta 5173 è occupata, arresta la precedente istanza del gioco.

## Autore e motivazione

Sono **Giovanni Giuseppe Iacuzzo**, dottorando in Matematica e Intelligenza Artificiale all’Università degli Studi di Enna “Kore”. Mi occupo di modellazione matematica e ottimizzazione. Ho ideato e sviluppato *Matematica in gioco* per gli incontri di orientamento con le classi quinte delle scuole superiori.

Volevo che, davanti a una formula, uno studente avesse un motivo per chiedersi «Che cosa succede se cambio questo valore?». Quando una pallina sfiora una stella, quella domanda nasce spontaneamente. Il momento che mi interessa di più è quello prima del secondo lancio, quando la squadra deve mettersi d’accordo su cosa cambiare e perché.

[GitHub](https://github.com/GiovanniIacuzzo) · [ORCID](https://orcid.org/0009-0006-9560-1563) · [giovanni.iacuzzo@unikore.it](mailto:giovanni.iacuzzo@unikore.it)

## Segnalazioni e contributi

**Hai trovato un problema?** [Apri una segnalazione su GitHub](https://github.com/GiovanniIacuzzo/Gioco-Matematica/issues/new) oppure [scrivimi](mailto:giovanni.iacuzzo@unikore.it). Indica gioco, livello, dispositivo, browser, passaggi per riprodurre il problema, risultato atteso e risultato osservato. Per il torneo aggiungi codice e durata. Oscura i dati degli studenti nelle immagini.

**Vuoi proporre una correzione?** Crea un [fork](https://github.com/GiovanniIacuzzo/Gioco-Matematica/fork), clona la tua copia e crea un ramo dedicato con `git switch -c fix/nome-correzione`. Dopo aver configurato gli strumenti, esegui i controlli dalla radice del progetto.

```bash
npm run build:wasm
npm test
npm run build
```

Invia il ramo al tuo fork e [apri una pull request](https://github.com/GiovanniIacuzzo/Gioco-Matematica/compare) verso `main`. Descrivi il problema, la modifica e come l’hai verificata. Per le modifiche didattiche indica anche l’effetto che hai osservato durante il gioco.

### Guida al codice

| Area | Dove iniziare |
|---|---|
| Interfaccia e servizi condivisi | [Menu e avvio](apps/web/src/app/bootstrap.ts) · [Architettura](docs/architecture/repository.md) |
| Minigiochi | [Marble e motore fisico](games/marble/README.md) · [Interpolazione](games/interpolation/web/math.ts) · [Scacchi](games/chess/README.md) |
| Torneo e pubblicazione | [Gare e punteggi](shared/cup.ts) · [Selezione delle prove](shared/sprint.ts) · [GitHub Pages](.github/workflows/torneo-pages.yml) |

## Licenza

Copyright © 2026 Giovanni Giuseppe Iacuzzo.

Il codice, la documentazione e le risorse grafiche originali di *Matematica in gioco* sono distribuiti con [licenza MIT](LICENSE). Puoi usare, modificare e ridistribuire il progetto anche per scopi commerciali. Conserva l’avviso di copyright e il testo della licenza nelle copie o nelle parti sostanziali che distribuisci.

Le [componenti di terze parti](THIRD_PARTY_NOTICES.md) mantengono le rispettive licenze.

## Edizione con accesso Google

La demo pubblica su Pages è indipendente dalla versione con autenticazione. Per riprodurre la seconda in locale consulta [Collaudo Google](docs/google.md). Prima di aggiornare esporta i risultati della vecchia versione. Le due modalità non condividono automaticamente le partite.
