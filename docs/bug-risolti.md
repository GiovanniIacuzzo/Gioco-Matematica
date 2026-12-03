# Affidabilità · Fase 1

## Sorgente coperta da un tronco

La versione di partenza non contiene un editor né permette al giocatore di spostare la sorgente. In Chromium si riproduce invece un problema visivo concreto posando un tronco orizzontale a circa (100; 179), sopra il nome della sorgente. Il testo perde quasi tutti i suoi pixel chiari. Dopo il sondaggio l’acqua stimata torna a essere nascosta e il punto di ingresso può risultare ancora meno riconoscibile.

La causa osservata è l’ordine dei passaggi nel canvas: i tronchi venivano dipinti sopra le etichette. Rocce ed etichette permanenti sono ora un passaggio separato dalle increspature e restano leggibili anche allo scadere dei cinque secondi. Il test di regressione controlla il canvas prima della posa, dopo la posa e dopo lo spegnimento della sonda.

## Dati e cambio schermata

- Il salvataggio precedente migrava le stelle solo implicitamente e poteva propagare record difettosi alla vista. Lo schema 3 conserva i record validi, normalizza giorni e sonde e preserva i salvataggi di versioni future.
- Il Worker del sondaggio ora ignora anche risposte già accodate dopo la distruzione. L’errore di avvio chiude il Worker ed evita nuovi tentativi inviati a una sonda inutilizzabile.
- Il collaudo interrompe una prova, riapre il livello e controlla che la giornata già spesa resti tale e che il vecchio risultato non apra un dialogo.

## Copertura Chromium

Campagna completa, rotazione con maniglia e con calcolo, attivazione della sonda, input di previsione non valido, avvio, velocità doppia, navigazione tra livelli, annulla/ripeti, Quaderno e ridimensionamento del telefono.

L’editor delle mappe è previsto nella fase 2. Il suo flusso di salvataggio e ricaricamento farà parte dei test di quella fase.

Screenshot a quattro risoluzioni in [prima](screenshots/fase-1/prima/) e [dopo](screenshots/fase-1/dopo/).

## Regressione dell’editor introdotto nella fase 2

Il collaudo Playwright del pannello crea una copia, sposta la sorgente a (92; 250), salva e verifica che la nuova posizione sia nella definizione persistente. Apre poi la mappa risultante dal sentiero. Lo stesso collaudo copre PIN errato e modificato, configurazione, assegnazione stelle, editor, esportazione, conferma di ripristino, modalità lezione e passo singolo dopo il riavvolgimento.
