# Decisioni

- Il percorso ha tre capitoli. Ogni livello usa uno strumento matematico collegato ai dati della prova e la vittoria dipende da ciò che succede all’acqua.
- Il punteggio resta quello del motore. Le stelle premiano obiettivo base, obiettivo alto e parsimonia. Si possono ottenere in prove diverse.
- Gli assi della mappa seguono il canvas: origine in alto a sinistra e Y crescente verso il basso. Gli angoli positivi si leggono in senso orario.
- La prima sfida insegna a puntare sul piano cartesiano con una tolleranza su ciascun asse. In seguito il motore premia inclinazione, quota di acqua al mulino lontano, limite di cattura e accumulo.
- La percentuale confronta le consegne effettive ai due mulini. Il bilancio tiene separate le consegne, la presa e l’acqua rimasta.
- Il grafico di portata disegna un rettangolo per ogni passo. Le schede di portata e volume conservano tutti i campioni della prova, così si può ritrovare la stessa area.
- Il sentiero usa geometrie fissate da testimoni del simulatore per garantire la progressione. La generazione casuale è disponibile dalla Sfida libera. Il seed è visibile nelle impostazioni avanzate.
- L’anteprima invia al Web Worker una sola simulazione alla volta e conserva la richiesta più recente durante il trascinamento. La prova principale avanza per passi fissi, indipendentemente da ×1 o ×2.
- Su schermi stretti la mappa mantiene una scala leggibile e scorre orizzontalmente. In orizzontale a bassa altezza la scena si compatta e conserva i comandi sovrapposti.
- Il sito usa moduli ES, caratteri di sistema e disegno procedurale. L’audio è opzionale e parte solo dopo aver premuto il relativo pulsante.

## Uso in gruppo e difficoltà

- In pianificazione si vedono geometria e indizi locali. Il Worker restituisce solo classi di profondità e otto direzioni, senza il punteggio simulato. Una sonda dura cinque secondi e una modifica dei tronchi la spegne.
- Una variante concede tre giornate e da tre a cinque sondaggi in base al capitolo. Una giornata è spesa quando la previsione viene confermata e parte l’acqua. Giornate, sondaggi e timer facoltativo sono salvati.
- Il terzo riconoscimento premia una previsione entro il 15%, con un margine assoluto minimo dichiarato. Il confronto usa il risultato firmato e il suo valore assoluto come denominatore. Le vecchie stelle per risparmio di tronchi vengono azzerate, lasciando intatte le altre.
- Per cambiare la mappa dopo una sconfitta senza mutare la difficoltà idraulica si usano riflessioni e traslazioni di celle. La campagna usa nove geometrie distinte. La Sfida libera sceglie fra famiglie che includono anelli, stagni, meandri e rami ciechi.
- Il cedimento usa la differenza di superficie libera ai lati delle facce bloccate. L’acqua traboccata viene conteggiata nel campo e non sparisce. Piena e soglie sono annunciate, e il grafico indica l’istante del primo incidente decisivo.
- In Classe il codice contiene una versione del generatore, la difficoltà e il seed. Le squadre condividono la rete e tengono giornate separate. La classifica confronta prima il traguardo, poi il punteggio e infine l’errore assoluto. Rimane locale e non richiede account.
- Il modello con memoria della portata e sormonto è attivo nella difficoltà alta della Sfida libera. Il percorso mantiene le condizioni usate per calibrare le soglie. Il Worker della prova restituisce i valori del grafico e l’ultimo fotogramma, così il browser non ricalcola una griglia per ogni campione del grafico.
- Su touch, trascinamento nel vuoto per spostare la camera, trascinamento sul tronco per riposarlo, due dita con partenza sul tronco per ruotarlo, due dita nel vuoto per inquadrare.

## Il viaggio del modellista · Fase 1

- Il nome e il rilievo della sorgente vengono disegnati come riferimenti permanenti sopra gli ostacoli. Il sondaggio controlla la visibilità dell’acqua simulata, senza poter cancellare il riferimento geografico.
- Lo schema 3 mantiene la chiave di archiviazione già usata. Migra singoli record, protegge i dati validi dagli errori vicini e lascia intatto un salvataggio scritto da una versione futura.
- Playwright è uno strumento di collaudo installato fuori dal gioco. Gli screenshot di ogni fase usano gli stessi quattro formati e la riduzione del movimento per rendere il confronto ripetibile.

## Il viaggio del modellista · Fase 2

- Il pannello usa un PIN locale modificabile. L’apertura in modalità lezione crea una sessione dimostrativa separata, che non spende le giornate degli studenti e non assegna loro stelle.
- I testi e le risposte personalizzati sono dati, mai codice HTML. Un riferimento del docente compare accanto al risultato idraulico effettivo, senza sostituire i volumi o il punteggio del motore.
- L’editor parte da una copia dichiarativa. Lo spostamento di una sorgente o di un’uscita aggiorna i raccordi con la stessa coordinata. Il motore valida la mappa prima del salvataggio.
- Le soluzioni visibili in lezione derivano da disposizioni già provate nel simulatore. Una mappa personale può essere aperta anche senza una soluzione didattica predefinita.

## Il viaggio del modellista · Fase 3

- I nuovi modelli sono riproducibili nel Laboratorio prima di essere usati nella nuova campagna. Saint-Venant usa Rusanov, ricostruzione idrostatica, passo CFL e smorzamento semi-implicito per Manning, senza riduzione proporzionale dei deflussi.
- La parete ha flusso di massa normale nullo sulla parte di faccia coperta. Il modello stazionario P1 rimuove invece il rettangolo dal dominio e triangola il vero contorno. Il confronto mostra anche DF e VF sulla stessa geometria.
- Gli ordini sono misurati rispetto a soluzioni note. Il residuo del sistema lineare è riportato separatamente dall’errore contro la soluzione esatta.

## Il viaggio del modellista · Fase 4

- Il viaggio in sei capitoli è l’ingresso principale. Le vecchie sfide idrauliche restano un archivio giocabile, così i salvataggi scolastici precedenti mantengono significato.
- Ogni tappa evidenzia un passaggio del ciclo. Le figure della derivata, dell’integrale e dell’ODE usano gli stessi numeri del problema. Nel teorema fondamentale, la figura del volume compare dopo la scelta.
- I dati di calibrazione sono letture simulate di Saint-Venant, dichiarate come tali. Il progetto usa la diffusione su fondo piatto per pianificare e Saint-Venant con fondo e attrito per verificare. La sconfitta distingue previsione errata e superamento del limite del villaggio.

## Il viaggio del modellista · Fase 5

- Una previsione vuota o malformata non spende tentativi. Dopo una risposta valida compare sempre il calcolo svolto. Un altro tentativo apre la variante successiva e conserva il conto; esaurito il budget si riparte da una variante nuova.
- Sul telefono la domanda precede la figura. L’unità e il margine numerico restano accanto al campo e i tre aiuti si sbloccano nell’ordine concetto, formula, impostazione.
- La durata configurata dal docente vale anche nel viaggio. Lo scadere del tempo chiude il tentativo e apre la spiegazione. La modalità dimostrazione resta senza timer.

## Il viaggio del modellista · Fase 6

- Il viaggio e il titolo adottano un plastico tridimensionale e una nuova palette ardesia, turchese e carta chiara. Le sfide precedenti conservano la mappa 2D per compatibilità.
- La superficie del plastico viene interpolata da z+h del simulatore, con ingrandimento verticale dichiarato. Le animazioni dello shader sono luminose e non cambiano la geometria o i dati numerici.
- Three.js, KaTeX e i caratteri sono fissati e inclusi nei file statici. La Lente visualizza griglia, flusso e condizione e legge una cella dal plastico. Se manca WebGL resta la planimetria.

## Unificazione del percorso

- Il titolo ha un solo invito a giocare. Gli strumenti per insegnanti e l’archivio dei mulini restano accessibili dal menu durante la migrazione delle missioni. La mappa seleziona il primo capitolo con una tappa da completare e offre un ingresso diretto a quella tappa.
- Il plastico della mappa riusa il campo calcolato con Saint-Venant e mostra sei indicatori numerati. I pulsanti associati hanno etichette leggibili da tastiera e riportano stato e progressi. Nilo introduce camera, lente e percorso con tre suggerimenti.
- Ogni errore consuma un tentativo. Il successo lo conserva. Il progetto finale mostra area e profondità media del modello semplificato, così lo studente ricava il volume. Nel caso instabile di Eulero i due grafici usano scale separate per conservare la leggibilità.
- Il server parte dalla porta richiesta e affida al sistema la scelta di una porta libera se è occupata. Da un terminale interattivo apre il browser, con una variabile esplicita per i collaudi automatici.
- In Laboratorio, le prove di parete e lago usano lo stesso plastico misurabile del percorso e mantengono le proiezioni numeriche per confrontare i campi e usare il sito senza WebGL.
- Il progetto del villaggio separa l’orientamento della camera, la misura con la lente e la posa del tronco in tre azioni esplicite. I cursori danno accesso alla stessa geometria da tastiera.

## La valle di Nilo

- Il percorso precedente lascia il posto a sette partite nel diorama e un solo solutore idraulico. I punteggi dei quiz e dell’archivio non equivalgono alle nuove stelle. I vecchi dati restano nel browser e il PIN personalizzato migra.
- Per la Realtà si usano 56×28 volumi finiti con passo CFL. La Realtà avanza per campioni di 0,125 s simulati, rallentati per lasciare il tempo di leggere la scena. I volumi di mulino, campo e riserva provengono dal bilancio della sorgente e dei prelievi, non dal tempo dell’interfaccia.
- Il primo Modello proietta una pendenza all’indietro su una finestra scelta. Nel caso della chiusura ipotizza che la salita duri ancora 0,75 s e poi si fermi. È un’approssimazione dichiarata. L’acqua fantasma visualizza quella variazione intorno all’asta e non è una simulazione 2D indipendente.
- La prima piena sblocca il Modello anche se il villaggio si allaga. Le stelle danno valore al successo e all’uso misurato degli interventi. I video dettagliati restano nei risultati della CI.

## Architettura e porting numerico

- Le mappe sono tre heightmap in unità di 10⁻⁸ m, ricavate dalle geometrie già tarate. I livelli descrivono idrogrammi, componenti e obiettivi come dati convalidati all’avvio. Le prove automatizzate verificano che le disposizioni note continuino a riuscire.
- Il Worker TypeScript è il primo confine strict. Trasferisce quattro buffer Float32 per la scena. La precisione Float64 del riferimento e il bilancio restano nella simulazione. La migrazione strict della UI e il riuso dei buffer rimangono in roadmap.
- Il modulo C++ usa CMake, doctest ed Embind. Il primo modulo numerico verificato è la faccia idrostatica con HLLC. Il gioco usa ancora lo schema JavaScript a volumi finiti di primo ordine durante la validazione del porting.
- Pages riusa la build prodotta dalla verifica. L’installazione delle dipendenze riguarda sviluppo e CI, mentre il gioco pubblicato resta statico.
- La lente distingue il piano della proiezione locale da una simulazione spaziale esplicita. Il piano usa lo stesso valore della retta. La griglia grossa usa il riferimento della partita in un Worker separato e applica soltanto lì la chiusura ipotetica.
- Il porting C++ include griglia, flussi, SSP-RK2, contorni e benchmark. Si mantiene il riferimento JavaScript nelle partite finché il backend WASM e la taratura della valle non superano un collaudo congiunto.
- Il tempo di gioco avanza nel Worker a ×1, ×2 o ×4. Le registrazioni dei test usano il passo singolo per riprodurre le mosse a istanti esatti e un collaudo distinto verifica le tre velocità reali.
- La geometria live conserva attributi e indici finché non cambia la griglia. Il software di riferimento per i limiti FPS deve essere misurato in una postazione fissata. I runner condivisi registrano i tempi e verificano l’orologio.
- La presa del campo e lo scarico della prima piena hanno una corsa limitata. Le paratoie applicano le manovre dopo un ritardo dichiarato. Il picco utile è la prima entrata nella fascia di pendenza bassa dopo una salita, entro una finestra definita.
- Il confronto automatico usa mappe fisse e 24 estrazioni riproducibili separate dai bot deterministici. Il resoconto della partita esplicita la grandezza osservata e annota sul grafico l’istante dell’intervento o della sconfitta.
- La CI prova entrambi gli esiti su quattro formati e registra i video desktop. Le prove tattili usano Chromium con touch emulato e includono un tocco proiettato sul vero oggetto 3D della paratoia.

## Sette giorni alla piena

- Terreno comune in metri e orologio predefinito da 60 secondi simulati per secondo reale. La simulazione usa il riferimento Saint-Venant JavaScript. I due giorni cambiano forzante e obiettivo, mantenendo la geometria.
- Si conserva la vecchia campagna in una pagina d’archivio fuori dalla navigazione principale. Le sedi suggerite per le aste sono scorciatoie accessibili, oltre alla posa libera nel plastico.
- Il profilo ha separato l’orologio dal costo del disegno. Il terreno grafico usa la risoluzione della simulazione e l’acqua aggiorna l’intervallo di indici delle zone bagnate. In modalità software la risoluzione iniziale scende prima della correzione adattiva.
- Le quattro clip documentano prove a velocità normale. La compressione accelera solo la riproduzione, conservando l’ordine delle manovre e il riepilogo finale.
