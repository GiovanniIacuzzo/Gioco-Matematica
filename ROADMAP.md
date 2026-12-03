# Roadmap di Ruscello per la classe

## 1. Difficoltà e conseguenze
- [x] Anteprima qualitativa con sondaggi limitati. Previsione numerica obbligatoria e stella di precisione.
- [x] Tre giornate salvate, sconfitta e nuova variante. Timer di pianificazione opzionale.
- [x] Cedimento, campo allagato, ruota ferma e piena annunciata. Grafico con istante e spiegazione.
- [x] Solver e bot senza accesso al punteggio. Fasce verificate in `npm test` e rapporto in [DIFFICULTY.md](DIFFICULTY.md).

## 2. Mappe e generazione
- [x] Nove geometrie di campagna distinte e area crescente. Sfida libera con anse, isole, rami ciechi, stagni e affluenti.
- [x] Una o due sorgenti, fino a quattro mulini e tre prese, zone interdette, rugosità coerente, due difficoltà e testimoni verificati.
- [ ] Rendere indipendente la struttura portante di ogni livello, ampliando il repertorio delle reti oltre le famiglie attuali. Dare ai bacini regole di rilascio distinte.

## 3. Matematica attiva
- [x] Coordinate da trovare sulla griglia, angolo da calcolare e inserire, percentuale entro una fascia e pesi diversi. Ogni livello richiede una previsione e mostra il calcolo dell’errore.
- [x] Calcolo cooperativo sul bilancio in modalità insegnante. La risposta corretta sblocca una sonda.
- [ ] Estendere il percorso a picchetti di quota, vettori risultanti, probabilità, modelli di svuotamento e unità fisiche.

## 4. Classe
- [x] Codice che ricrea rete e difficoltà. Squadre, ruoli, giornate separate, consegna del turno, classifica e confronto delle previsioni sul dispositivo.
- [x] Prova simulata di due squadre, con salvataggio e risorse indipendenti.

## 5. Ingegneria
- [x] Worker anche per la prova. Il grafico riceve i campioni e la mappa riceve solo lo stato spaziale più recente.
- [x] Modello conservativo opzionale con memoria della portata e sormonto. Test di stabilità, ripetibilità e bilancio.
- [x] Input, camera, dialoghi, rapporti, sentiero e classe separati. Test, controllo difficoltà e Playwright con screenshot configurati nella CI.
- [ ] Misurare i fotogrammi al secondo su hardware scolastico e osservare il fronte di piena nel browser.

## 6. Grafica e dispositivi
- [x] Sentiero illustrato, HUD compatta, coordinate con etichette protette dalle sovrapposizioni, titolo pulito e camera pan/zoom.
- [x] Segnali di pressione, frammenti dopo il cedimento, pioggia, acqua nel campo e suoni distinti.
- [ ] Aggiungere biomi con asset dedicati, in particolare palude, neve e cascate. Controllare le gesture su un tablet reale.

## Consegna
- [x] `npm test`, `npm run difficulty` e `npm run analyze`. Nove livelli vinti con DOM simulato, oltre a tre sconfitte, nuova variante e turni Classe. La simulazione della prova usa un thread separato anche in questi collaudi.
- [ ] Esecuzione della CI e ispezione degli screenshot a 1280×800, 1920×1080 e 390×844. Il sandbox locale non può avviare il server HTTP o Chrome e Playwright non è installato qui.
- [ ] Commit delle fasi. L’ambiente nega la scrittura di `.git/index.lock`. Il workflow di verifica verrà eseguito al push.
