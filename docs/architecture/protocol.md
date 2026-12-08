# Contratti e protocollo

L'API C v2 espone reset, creazione di pareti, campionamento dell'acqua, passo,
misure regionali e maschere. Un solo proprietario distrugge l'handle nativo.
Il Worker mantiene l'handle Wasm per la durata della pagina. Il browser
rilascia il modulo quando il Worker viene terminato. Il reset riusa l'handle.

Le maschere C sono viste in prestito fino al reset o alla distruzione, con
indici row-major a partire dal basso. Le viste Wasm si riacquisiscono dopo
le chiamate che possono crescere la memoria. I buffer dei messaggi sono
copie trasferibili, senza puntatori nel thread grafico.

Il client mantiene una sola richiesta in corso e usa un ID crescente.
Invia inizializzazione, reset, scavo, apertura e batch fino a sei passi.
Il Worker ricostruisce le maschere dal core e applica le regole a ogni
sottopasso. L'interfaccia privilegia eventuali comandi di riavvio e
completa lo scavo in coda prima di aprire la diga.

I passi rifiutati lasciano invariati marcatori e tempo. La divergenza
dell'API C è NaN finché nessun passo è completato. La misura temporale del
Worker comprende separatamente i passi e le copie delle maschere. La
latenza dei messaggi comprende anche l'attesa, le misure e le regole.

## Istantanee verticali e API C v3

L'istantanea passa la maschera solida autorevole e le coordinate x,y
intercalate in un buffer Float32, in metri. L'API C copia in memoria
fornita dal chiamante e rifiuta buffer insufficienti. Il Worker
riutilizza memoria lineare Wasm e trasferisce la copia con transfer list.
L'ordinamento dei marcatori è stabile fino al reset. La maschera
occupata resta nel core e serve solo alla misura finale, non al disegno.
Il renderer interpola soltanto istantanee successive in fase running,
scartando il riferimento precedente al riavvio e ai cambi di fase.

API C v4 inoltre configura una lamina a traiettoria prescritta e riporta
la colonna attiva e le velocità RMS e massima dei marcatori. Un reset
ricrea griglia e tentativo per il livello passato dal client. Punteggio
e quiete aggiornano lo stato a ogni sottopasso, indipendentemente dalla
frequenza di rendering. Il vincolo del contorno mobile è in
`docs/mathematics/sliding-screen.md`. ABI v6 trasferisce una collezione di
ostacoli con ID; snapshot C e Worker trasportano tuple compatte
`(id,row,left,width)` in un buffer `Uint32Array`, mai oggetti per particella.

API v6 autorizza celle scavabili in configurazione e rimuove lotti
monotoni di indici. La revisione cresce solo quando cambia la maschera.
Una richiesta porta un identificatore di sessione oltre al numero di
messaggio. Il thread UI raggruppa i segmenti in un insieme ordinato
limitato alla griglia. Il Worker applica il lotto prima del batch di
passi. Una conclusione manuale applica i lotti già accettati e
congela al confine, senza un ulteriore passo. La quiete è candidata
nel Worker e viene confermata con una richiesta distinta soltanto
quando non ci sono lotti pendenti o un trascinamento attivo. Un
lotto effettivo azzera la quiete e impone 0,6 s di reazione simulata
prima di ricominciare a contarla.
