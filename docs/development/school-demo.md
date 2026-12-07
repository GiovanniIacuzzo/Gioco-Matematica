# Provare school-demo su Mac

## Una sola volta

Apri Terminale e clona in una cartella nuova accanto alla copia esistente.

```sh
cd "$HOME/Desktop/Progetti"
git clone --branch school-demo --single-branch https://github.com/GiovanniIacuzzo/Gioco-Matematica.git Gioco-Matematica-school-demo
cd Gioco-Matematica-school-demo
git rev-parse HEAD
source "$HOME/.nvm/nvm.sh"
nvm install
nvm use
npm ci
```

Per una nuova installazione dello SDK. Se esiste già `~/emsdk`,
usa quell'SDK per i comandi install e activate.

```sh
git clone --branch 4.0.10 --depth 1 https://github.com/emscripten-core/emsdk.git "$HOME/emsdk"
"$HOME/emsdk/emsdk" install 4.0.10
"$HOME/emsdk/emsdk" activate 4.0.10
```

Sono richiesti CMake 3.24 o successivo, Python 3 e un compilatore C++20.
Su un Mac dove mancano, installa i Command Line Tools con `xcode-select --install`
e CMake con `brew install cmake` se usi Homebrew.

## A ogni avvio

```sh
cd "$HOME/Desktop/Progetti/Gioco-Matematica-school-demo"
source "$HOME/.nvm/nvm.sh"
nvm use
source "$HOME/emsdk/emsdk_env.sh"
git rev-parse HEAD
npm run doctor
npm run dev:game
```

Apri l'indirizzo stampato nel terminale. Per riprodurre una revisione
specifica nella nuova copia, puoi fare `git switch --detach SHA_COMPLETO`
prima di `npm ci`. Per tornare al ramo usa `git switch school-demo`.

## Produzione e Safari reale

```sh
npm run build:wasm
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

1. Apri **http://127.0.0.1:4173/** in una finestra Safari normale. Apri la
   diga senza scavare. Attendi la sconfitta e verifica che la matematica
   appaia soltanto al termine.
2. Ricomincia. Trascina alla base della terra chiara dalla diga verso la
   discesa, poi apri la diga. Il castoro ottiene il laghetto e il contatore
   mostra **Oggetti 3 / 3**. Con tastiera, porta il focus sulla scena,
   premi Spazio e ripeti Spazio a ogni freccia destra lungo la base.
3. Durante la corrente sposta il cursore del volume e prova **Silenzia**.
   La corrente è udibile dopo il gesto sulla diga, si interrompe al termine
   o al riavvio e rispetta il mute nel tentativo seguente.
4. Ricarica mentre il server è attivo per assicurarti che il servizio offline
   abbia preso il controllo. Chiudi la scheda, interrompi Vite con Ctrl+C,
   riapri lo stesso indirizzo, scava e apri la diga. La partita deve partire
   e consentire il riavvio a server spento.
5. Per provare un aggiornamento, servi una seconda revisione sullo stesso
   indirizzo e porta. Se la vecchia pagina segnala un aggiornamento pronto,
   chiudi tutte le schede del gioco prima di riaprirlo. Un aggiornamento
   incompleto lascia utilizzabile la versione attiva.

WebKit automatizzato nella CI e Safari su macOS sono ambienti distinti.
