# Torneo di matematica • Prova locale

Apri una finestra privata nuova per separare i dati di prova dalle sessioni precedenti. Nel terminale dalla radice del progetto, con nvm, CMake, Python 3 ed Emscripten già installati, esegui

```bash
source "$HOME/emsdk/emsdk_env.sh"
nvm install
nvm use
bash tools/prova-torneo.sh
```

Lo script installa le dipendenze del progetto, compila il motore di Marble, esegue i test e prepara la demo statica con verifica TypeScript. Apri [la demo locale](http://127.0.0.1:8181/) dopo la compilazione. Questa prova conserva i risultati nel browser e non pubblica nulla. Per testare anche il servizio di salvataggio, arresta il server con Ctrl+C e usa `npm run dev:game` sulla porta 5173.

## Scegli la durata prima di creare la squadra

| Minuti per gioco | P1 | P2 | P3 | P4 | P5 | Tre giochi |
|---|---:|---:|---:|---:|---:|---:|
| 5 | 0:36 | 0:48 | 1:00 | 1:12 | 1:24 | 15 min |
| 8 | 0:58 | 1:16 | 1:36 | 1:56 | 2:14 | 24 min |
| 10 | 1:12 | 1:36 | 2:00 | 2:24 | 2:48 | 30 min |

I tempi suggeriti in minuti e secondi lasciano più spazio alle prove finali. Il timer è unico per gioco. Parte alla conferma e continua anche se la pagina viene chiusa. Le pause tra giochi sono libere. La consegna anticipata è definitiva. Un lancio ancora in corso alla scadenza non assegna punti.

Inizia con il codice **SFIDA** e 8 minuti. Confronta squadre con lo stesso codice, durata e versione. Per ogni prova conta il miglior risultato, fino a 100 punti. Ogni gioco vale fino a 500 punti. Il voto finale su 100 è la somma dei quindici record divisa per quindici, arrotondata a un decimale. Le prove mancanti valgono zero.

## Le sfide

- **Marble Star Challenge** richiede di raccogliere le stelle in ordine, con un passaggio aggiuntivo lungo la traiettoria. Nelle piste doppie controlla quale tratto spetta a ogni biglia.
- **Curve Architect** aggiunge una stella per pista. Regola i nodi per raggiungerla mantenendo la precisione sul resto della curva. L’obiettivo sul numero di nodi rimane invariato.
- **Scacco Tattico** prevede Conquista, Attacco, Strategia, Combinazione e Previsione. Nelle prime quattro prove il rivale risponde automaticamente. A 5 minuti si affrontano quattro tattiche di materiale e un matto in due. A 8 e 10 minuti la quarta prova è un matto in due e la quinta un matto in tre.

Nella quinta prova di scacchi prevedi l’intera sequenza con entrambi i colori. Dai scacco a ogni tuo turno. Inserisci anche le difese del rivale, poi premi **Esegui piano**. Puoi cambiare prova e correggere la bozza senza penalità. Il tempo di conferma determina la validità della risposta, anche se la riproduzione finisce dopo la scadenza.

Ogni prova vale 100 punti. Il punteggio è la percentuale arrotondata delle mosse proprie corrette consecutive, meno 5 punti per errore fino a 25 punti di penalità, con minimo zero. Il record non scende. Le mosse illegali non pesano. Una mossa legale sbagliata riporta all’inizio della prova. Nella quinta prova conta la parte corretta del piano consegnato fino al primo errore, anche se è una risposta avversaria. Ogni piano errato costa una sola penalità. Riparti non azzera gli errori. Il miglior punteggio è conservato anche tornando al menu. La classifica locale usa il tempo impiegato come spareggio.

## Collaudo prima dell’evento

Concludi ed esporta le gare precedenti prima di aggiornare. Le nuove sessioni locali usano le chiavi `matematica:cup:v4` e `marble:cup:v2`. Le vecchie gare da tre prove restano separate.

1. Crea una squadra e avvia una gara. Cambia prova, torna indietro e verifica il progetto. Ricaricando la pagina controlla i record e la scadenza.
2. Prova a migliorare un risultato. Un punteggio inferiore deve lasciare invariato il record. Annulla una consegna con prove mancanti.
3. Controlla gli avvisi a 60 e 30 secondi e la consegna automatica. Ripeti su telefono.
4. Concludi i tre giochi, esporta il JSON e verifica la media delle quindici prove. Confronta i livelli con una seconda squadra a parità di codice e durata.
5. Durante la prova in classe annota quanto tempo resta quando i ragazzi aprono la quinta sfida. Se pochi riescono a tentarla passa a 10 minuti. Se la maggior parte finisce in anticipo prova il profilo da 5 minuti.
