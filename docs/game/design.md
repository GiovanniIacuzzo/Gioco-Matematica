# Il primo ruscello

Livello laterale da 64 × 36 celle. Durante la pianificazione un pennello
di cinque celle per lato rimuove solo le celle autorizzate del terrapieno.
L'apertura toglie la diga, blocca lo scavo e fa partire il tempo fisico.

Ghianda, foglia e pigna si raccolgono al primo ingresso di un marcatore
nella rispettiva regione. Per vincere servono tutti gli oggetti e almeno
1,1 m² di acqua nel laghetto entro 720 sottopassi a 120 Hz. La vittoria
prevale se l'obiettivo è raggiunto all'ultimo passo. La partita si ferma
alla vittoria o allo scadere dei sei secondi fisici.

Il contenuto v2 in `content/levels/01-first-stream.json` descrive rettangoli
semiaperti di celle e misura del bersaglio. Il core possiede la geometria
risultante. Il renderer riceve le maschere e colloca gli oggetti sopra
le regioni che rappresentano. Il riavvio ricrea la geometria iniziale.
