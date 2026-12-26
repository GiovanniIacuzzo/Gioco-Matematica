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

| Profilo | Minuti per gioco | Prova 1 | Prova 2 | Prova 3 | Totale massimo |
|---|---:|---:|---:|---:|---:|
| Sprint | 5 | 1 min 15 s | 1 min 40 s | 2 min 05 s | 15 min |
| Standard | 8 | 2 min | 2 min 40 s | 3 min 20 s | 24 min |
| Avanzato | 10 | 2 min 30 s | 3 min 20 s | 4 min 10 s | 30 min |

I tempi per prova sono suggerimenti. Il cronometro è unico per minigioco. Parte alla conferma e continua anche se la pagina viene chiusa. Le pause tra giochi sono libere. La consegna anticipata è definitiva. Un lancio ancora in corso alla scadenza non assegna punti.

Inizia con **SFIDA**, 8 minuti. In Marble si passa da una parabola ai raccordi e alle onde. In Curve si lavora con vincoli, oscillazioni e due piste. In Scacco Tattico si cercano matti in due e tre mosse. Confronta soltanto squadre con lo stesso codice, durata e versione. Le combinazioni sono selezionate in base alla complessità delle operazioni. I tempi effettivi vanno misurati con la classe.

## Collaudo prima dell'evento

1. Crea una squadra e verifica il tempo nella schermata di avvio. Il cronometro deve partire solo quando confermi.
2. In ciascun gioco crea un progetto, cambia prova e torna indietro. Verifica curve, nodi o posizioni. La cronologia di annullamento si azzera. Ricaricando la pagina si mantengono i record e la scadenza, non i progetti.
3. Prova a migliorare un risultato. Un punteggio inferiore deve lasciare invariato il record. Apri il riepilogo e annulla una consegna con prove mancanti.
4. In una partita da 5 minuti controlla gli ultimi 60 e 30 secondi e la consegna automatica. Ripeti su telefono in verticale e in orizzontale.
5. Concludi i tre giochi, esporta il JSON e verifica la media delle nove prove. Crea una seconda squadra con lo stesso codice e la stessa durata e confronta i livelli.
6. Durante una prova con i ragazzi annota per ogni minigioco il tempo al primo risultato e quante squadre arrivano a tentare la terza prova. Se molte si fermano prima, controlla quali azioni fanno perdere più tempo.

## Scacco Tattico

Il profilo da 5 minuti prevede matti in 1, 2 e 3 mosse. Quello da 8 minuti propone 2, 2 e 3 mosse. Quello da 10 minuti propone 2, 3 e 3 mosse. La consegna richiede scacco a ogni mossa. Il giocatore muove dal lato in basso.

Una sequenza di tre mosse assegna 33, 67 e 100 punti cumulativi. Una mossa legale sbagliata riporta alla posizione iniziale della prova e conserva il record. Una destinazione illegale non conta come tentativo. Si può cambiare prova tra due turni. Dopo una ricarica restano i record e la scadenza, le posizioni ricominciano da capo.

La raccolta usa la chiave locale matematica:cup:v2. Esportare i risultati precedenti dalla vecchia versione prima del cambio. Le gare della versione con Hydro rimangono separate e vanno concluse con la versione precedente.
