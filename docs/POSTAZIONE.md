# Postazione di orientamento

## Installazione su macOS

Questo aggiornamento si applica alla repository modulare con Marble Star Challenge già aggiornato alle 30 sfide. Conserva una copia delle personalizzazioni locali. Ferma il server con Ctrl+C. Nella radice del progetto, dove si trova package.json, esegui i comandi seguenti se lo ZIP è in Download.

```sh
unzip -o "$HOME/Downloads/Marble-Postazione.zip"
source "$HOME/emsdk/emsdk_env.sh"
nvm use 24.22.3
npm run dev:marble
```

Se Safari ha già estratto l'archivio, puoi usare `ditto "$HOME/Downloads/Marble-Postazione" .` al posto del comando unzip, verificando prima che la cartella contenga apps, docs, games, shared e tests. Il comando unisce le directory. Evita di sostituire intere cartelle nel Finder.

## Durante l'evento

| Situazione | Azione |
|---|---|
| Tutorial terminato | Torna al menu e scegli Esplora o Torneo. Il punteggio del tutorial è definitivo. |
| Arriva un altro gruppo | Usa Cambia squadra e conferma. La sessione viene chiusa e archiviata. |
| Vuoi mostrare il riepilogo | Usa Concludi sessione e conferma. Premi Nuova squadra quando vuoi passare al turno successivo. |
| Vuoi riprovare con la stessa squadra | Premi Ripristina e scegli Ricarica la squadra attuale. Riprendi dal menu. |
| La partita si è bloccata | Premi ⌥ + ⇧ + R su Mac o Alt + Maiusc + R su Windows e Linux. Premi Invio per archiviare e tornare alla schermata iniziale oppure Esc per annullare. |
| La scheda non risponde | Chiudila e apri http://127.0.0.1:5173/?ripristino=1 nello stesso browser e profilo. Se il server è fermo riavvialo prima. |
| Il browser non può salvare | Dal pannello Ripristina esporta la copia locale. Per continuare su una finestra privata crea una nuova squadra. Esporta i suoi risultati prima di chiuderla. |

Il ripristino rapido interrompe la prova corrente. Conserva i risultati già registrati. Una gara incompleta non viene inserita in classifica. Per assegnare i punti di una gara usa prima **Concludi e registra** in Torneo. Il cronometro continua se ricarichi la squadra attuale. Non utilizzare due schede di gioco attive contemporaneamente.

## Dati e verifiche

Mantieni lo stesso browser, profilo, indirizzo e porta. localhost e 127.0.0.1 hanno archivi separati. Anche la sessione attiva di dev:marble è separata da quella di dev:game.

I risultati comuni salvati dal servizio restano in results/practice/ o results/. Le sessioni archiviate in attesa di invio vengono ritentate quando l'app è aperta nella modalità corrispondente. Esplorazione e Torneo restano nel browser. Il comando **Esporta copia locale** produce un JSON di emergenza che può includere più squadre. Conserva il file con cura. Per riunire le classifiche continua a usare l'esportazione della singola gara in Torneo.

Controlli disponibili dalla radice con Node 24 e dipendenze installate:

```sh
npm test
npm run build
```
