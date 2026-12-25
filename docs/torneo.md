# Torneo di matematica • Prova locale

Apri una finestra privata nuova per separare i dati di prova dalle sessioni precedenti. Nel terminale dalla radice del progetto, con nvm, CMake, Python 3 ed Emscripten già installati, esegui

```bash
source "$HOME/emsdk/emsdk_env.sh"
nvm install
nvm use
bash tools/prova-torneo.sh
```

Lo script installa le dipendenze del progetto, compila i motori, esegue i test e prepara la demo statica con verifica TypeScript. Apri [la demo locale](http://127.0.0.1:8181/) dopo la compilazione. Questa prova conserva i risultati nel browser e non pubblica nulla. Per testare anche il servizio di salvataggio, arresta il server con Ctrl+C e usa `npm run dev:game` sulla porta 5173.

## Scegli la durata prima di creare la squadra

| Profilo | Minuti per gioco | Prova 1 | Prova 2 | Prova 3 | Totale massimo |
|---|---:|---:|---:|---:|---:|
| Sprint | 5 | 1 min 15 s | 1 min 40 s | 2 min 05 s | 15 min |
| Standard | 8 | 2 min | 2 min 40 s | 3 min 20 s | 24 min |
| Avanzato | 10 | 2 min 30 s | 3 min 20 s | 4 min 10 s | 30 min |

I tempi per prova sono suggerimenti. Il cronometro è unico per minigioco. Parte alla conferma e continua anche se la pagina viene chiusa. Le pause tra giochi sono libere. La consegna anticipata è definitiva. Un lancio ancora in corso alla scadenza non assegna punti.

Inizia con **SFIDA**, 8 minuti. In Marble si passa da una parabola ai raccordi e alle onde. In Curve si lavora con vincoli, oscillazioni e due piste. In Hydro si passa da un bacino alla divisione del flusso e alle paratie. Confronta soltanto squadre con lo stesso codice, durata e versione. Le combinazioni sono selezionate in base alla complessità delle operazioni. I tempi effettivi vanno misurati con la classe.

## Collaudo prima dell'evento

1. Crea una squadra e verifica il tempo nella schermata di avvio. Il cronometro deve partire solo quando confermi.
2. In ciascun gioco crea un progetto, cambia prova e torna indietro. Verifica curve, nodi o canali. La cronologia di annullamento si azzera. Ricaricando la pagina si mantengono i record e la scadenza, non i progetti.
3. Prova a migliorare un risultato. Un punteggio inferiore deve lasciare invariato il record. Apri il riepilogo e annulla una consegna con prove mancanti.
4. In una partita da 5 minuti controlla gli ultimi 60 e 30 secondi e la consegna automatica. Ripeti su telefono in verticale e in orizzontale.
5. Concludi i tre giochi, esporta il JSON e verifica la media delle nove prove. Crea una seconda squadra con lo stesso codice e la stessa durata e confronta i livelli.
6. Durante una prova con i ragazzi annota per ogni minigioco il tempo al primo risultato e quante squadre arrivano a tentare la terza prova. Se molte si fermano prima, controlla quali azioni fanno perdere più tempo.

## Punteggio di Hydro

Nei nuovi tornei, con A punti acqua su 50, il fattore di precisione è A/50. Senza allagamenti la sicurezza vale 10 volte questo fattore, arrotondato all'intero più vicino. Con tutte le stelle anche il bonus costo è moltiplicato per lo stesso fattore e arrotondato per difetto. Un allagamento annulla entrambi i bonus. Per 100 punti restano necessari tutti gli obiettivi e il rispetto del costo ideale. Tutorial, Esplora e sessioni da 6, 12 o 18 minuti mantengono le regole precedenti.
