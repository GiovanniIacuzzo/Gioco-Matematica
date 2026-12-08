# Ostacoli mobili prescritti

Il livello 3 usa una collezione ordinata di segmenti orizzontali a spessore
nullo, identificati da ID stabili. Ciascun segmento resta sulla propria riga
di facce MAC e trasla lungo x con una traiettoria triangolare deterministica.
Le versioni delle traiettorie sono `prescribed-triangle-v1`; seed e parametri
sono registrati con il tentativo. I periodi di avanzamento sono 0,40 s,
0,75 s e 0,40 s. Per corsa `travel` in celle e passo orizzontale `h_x`, la
velocità tangenziale fra gli aggiornamenti è `h_x / interval`; le inversioni
sono istantanee. Gli aggiornamenti della maschera avvengono al confine del
passo numerico `dt=1/120 s`.

La normale del segmento è verticale e la traslazione è tangenziale. La
condizione di impermeabilità relativa
`(u - u_parete) · n = 0` diventa quindi `v=0` sulle facce coperte: il
solutore blocca quelle facce e la proiezione non consente flusso normale.
L'interpolazione dei marcatori non attraversa i segmenti; la collisione
limita il moto normale. Non vengono creati o rimossi marcatori quando una
faccia è coperta o liberata. La misura globale resta costante a 312 marcatori
per i primi due livelli (1,21875 m² pesati) e allo stesso valore per il
terzo.

È un contorno rigido con traiettoria imposta, non un corpo libero accoppiato.
La parete non riceve reazione, non viene risolta la sua dinamica e non si
modellano attrito viscoso o lavoro tangenziale trasferito al fluido. Poiché
il moto prescritto è tangenziale e la condizione è inviscida, il modello non
aggiunge lavoro normale della parete. Gli spostamenti subcella e la punta
mobile non sono risolti: le facce intere cambiano stato ai tempi discreti.

Gli ID devono essere unici e crescenti. Il core accetta al massimo otto
segmenti; rifiuta sovrapposizioni delle traiettorie sulla stessa riga e
intersezioni con pareti fisse. La validazione contenuti controlla lo stesso
inviluppo e richiede `interval >= dt`; non più di un nuovo spostamento di
cella avviene in un singolo passo. Segmenti su righe diverse possono
interagire attraverso lo stesso fluido, ma i rispettivi contorni non sono
accoppiati fra loro.

## Verifica riproducibile

Sul percorso `route`, il core trattiene al massimo 1,05859375 m²; con la
stessa geometria scavata e senza paratie il massimo è 1,05078125 m². Sul
percorso alternativo, le paratie riducono la misura da 1,06640625 a
0,9609375 m², mantenendo raccolti tutti e tre gli oggetti: il punteggio passa
da 100 a 97. La differenza deriva dalle facce fisiche attive nel tempo, non
da animazioni. La rimozione indiscriminata della terra raggiunge soltanto 54
punti con gli stessi ostacoli.

Il confronto nativo/Wasm controlla a ogni passo aree regionali, velocità,
divergenza e tuple `(id,riga,posizione,larghezza)`. Il bilancio pesato
globale rimane esattamente invariato nei tracciati verificati. La verifica
non dimostra convergenza al limite di griglia né accuratezza per una parete
continua: queste restano limitazioni della discretizzazione attuale.
