# Stile di Ruscello · Il viaggio del modellista

Il gioco si presenta come un banco da lavoro davanti a un plastico. La scena tridimensionale usa forme solide semplici, luce calda e superfici opache. L’acqua è distinta dal terreno anche senza il colore: ha riflessi, una superficie continua e un bordo che segue il campo delle altezze.

## Colori e gerarchia

- Blu petrolio e ardesia per simulazione, grafici e navigazione.
- Carta chiara per la domanda, i dati e i calcoli alla mano.
- Pesca per azioni principali e riferimenti da tenere a vista.
- Turchese per il passaggio attivo del ciclo e le direzioni del flusso. Il colore è accompagnato da testo, bordi o frecce.

I titoli usano Space Grotesk. Le istruzioni e le etichette usano DM Sans. Le formule del Laboratorio e del Viaggio sono composte con KaTeX e includono MathML. I grafici riportano unità, legenda e una descrizione accessibile.

## Diorama e lente

Il campo del modello è una griglia di valori h e z. Il plastico interpola la quota η = z + h per mostrare la superficie. La scala verticale del plastico è 1,18 volte quella orizzontale. Lo shader crea riflessi, caustiche, trasparenza e schiuma con luce e velocità, senza spostare i vertici usati per leggere la quota.

La **Lente del modellista** rende visibili griglia e frecce e mette in evidenza la condizione al contorno. Toccare una cella o premere Invio mostra h, η, u e v. Frecce e trascinamento inclinano il plastico. Con WebGL non disponibile resta la planimetria.

## Personaggio, animazioni e adattamento

Nilo è un castoro disegnato per Ruscello. Introduce il metodo e compare con gli aiuti, in aggiunta alle istruzioni testuali. I capitoli hanno pittogrammi originali che anticipano l’oggetto matematico.

La domanda precede la figura sullo schermo stretto. Sul desktop e sulla LIM rimangono affiancate. Le azioni e gli stati sono distinguibili anche da tastiera. Con la riduzione del movimento sono disattivate le transizioni e le increspature animate.


## Mappa del viaggio

Il plastico è lo stesso della copertina, con sei indicatori numerati dalla
sorgente al villaggio. I pulsanti dei luoghi riportano i nomi e lo stato in
chiaro. Il pulsante caldo apre la prossima tappa. Nilo introduce una
interazione alla volta. Gli strumenti di servizio restano nel menu.

Nel progetto del villaggio il pulsante «Sposta il tronco» assegna il tocco alla
posa e «Torna alla camera» ripristina il movimento del plastico. La lente
assegna il tocco alla misura. In tutti e tre i casi i controlli accessibili da
tastiera rimangono disponibili quando la partita li consente.
