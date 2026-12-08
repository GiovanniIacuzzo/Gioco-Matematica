# Il primo ruscello

La riserva è in cima a una griglia di 36 × 64 celle (4,5 × 8 m).
Il terrapieno tra diga e bacino è quasi interamente scavabile. Le
rocce grigie, le pareti e la separazione fra le due cavità sono fisse.
Il fondo sinistro può trattenere acqua lontano dal castoro. La
paratia centrale devia il getto nei due lati se manca un canale.

Prima dell'apertura si scava con una pala di raggio regolabile, fino a 0,32 m.
Un gesto rimuove le celle editabili i cui centri ricadono entro il
raggio del segmento. I bordi illustrati rispettano la stessa maschera
che il core usa per le collisioni. Si può continuare a scavare durante il flusso.

Un percorso di esempio parte dal centro della diga, piega verso la
ghianda e aggira a destra la roccia centrale. Passa per foglia e pigna
e poi raggiunge il laghetto. Si può passare più a destra e rientrare
nella parte bassa. I percorsi di test sono in
`tests/fixtures/vertical-routes.mjs`.

Le regioni dei tre oggetti sono rettangoli semiaperti. Un oggetto è
raccolto quando entra nella sua regione almeno un marcatore.
Si vince raccogliendoli tutti e portando almeno 1 m² di area pesata
nel laghetto prima della conclusione del tentativo.

## Campagna e conclusione

Il primo livello conserva la configurazione verticale. Il secondo
aggiunge rocce e sposta il bersaglio della foglia: la traccia del primo
si interrompe. Sono verificati sia il percorso a destra sia il varco
interno. Il terzo introduce una lamina orizzontale di 0,5 m con
corsa di 0,625 m e spostamento di una faccia ogni 0,15 s. La traccia
tratteggiata mostra la corsa prima dell'apertura.

La pala varia da 0,20 a 0,32 m di raggio. Anche un tratto minimo
parallelo alla griglia attraversa più celle da 0,125 m. La misura
rimane in metri e la preferenza sopravvive al riavvio del livello.

Il punteggio mostra il parziale corrente e vale al massimo 100.
L'acqua vale fino a 70 punti, in proporzione al massimo d'area
trattenuta nel laghetto fino alla soglia del livello. Ogni oggetto
vale 10 punti una sola volta. Riempire e svuotare ripetutamente il
bacino non somma la stessa acqua. Si vince con soglia raggiunta e tre
oggetti al momento della conclusione, che non scatta alla soglia.

Il giocatore può fermare il tentativo. Nei livelli privi di sorgenti
attive e ostacoli mobili, la quiete automatica richiede almeno 2 s
dall'apertura e poi 1,25 s simulati consecutivi con velocità RMS dei
marcatori sotto 0,045 m/s e velocità massima sotto 0,12 m/s. La prima
soglia equivale a meno di mezza cella al secondo, la seconda intercetta
anche pochi marcatori in moto a circa una cella al secondo. Un solo
superamento azzera la persistenza. La lamina periodica esclude l'arresto
automatico. Gli errori fisici sono esposti come errori, con riavvio.

## Uso durante il flusso

Si può scavare prima e dopo l'apertura. La pala funziona con il
medesimo raggio fisico su mouse, touch e tastiera. Il tratto viene
raggruppato per celle e applicato prima del prossimo passo. Il
terreno visibile cambia dopo la risposta del core. Lo scavo effettivo
azzera la quiete e concede 0,6 s di reazione simulata prima del nuovo
conteggio. Concludendo manualmente si applicano gli input già accolti
e si congela senza un altro passo fisico.

Il nickname viene memorizzato soltanto se si sceglie di ricordarlo.
Le preferenze restano sul dispositivo. I record sono versionati per
tentativo e la classifica usa solo gli esiti validi del livello e della
versione di regole corrente. Si ordina per punteggio decrescente, data
crescente e identificatore. Un abbandono o un errore resta distinto
dai risultati validi. La cancellazione è esplicita e lascia intatte
le preferenze.
