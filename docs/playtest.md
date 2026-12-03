# Collaudo · La valle di Nilo

Le registrazioni Playwright sono nell’artifact `ruscello-playtest`. Ogni coppia
mostra una partita riuscita, una persa e il replay decisivo della sconfitta.
Le vittorie usano azioni dell’interfaccia. I test del motore riproducono gli
stessi istanti, controllano il bilancio e preservano i confronti numerici.

| Luogo | Obiettivo visibile entro 5 s | Primo riscontro | Sconfitta e replay | Matematica utile | Momento di scoperta | Verifica visiva |
|---|---|---|---|---|---|---|
| Il mulino è fermo | Ruota e farina | Dopo la posa il ramo laterale alimenta la ruota | Sacco incompleto | Un volume si raccoglie nel tempo | La posizione sposta l’acqua dove serve | Plastico, ruota, barra |
| Leggere il ruscello | Due campi e due prese | L’asta registra appena entra acqua | Il ramo lento consegna troppo poco | Confrontare tempi e livelli nello stesso grafico | Il ramo che sale prima rende utile aprire la presa | Terreno biforcato, aste, curve |
| La prima piena | Indicatore del villaggio | La piena raggiunge l’asta e scatta l’avviso | Riva superata, con istante e misura | Il livello presente indica il pericolo ma lascia aperta la previsione | Il Modello si sblocca dopo il primo fronte | Acqua in salita, quota rossa |
| Quanto in fretta? | Riserva e riva | La linea fantasma collega due misure a un futuro | Troppa acqua o riserva insufficiente | La pendenza dà un anticipo per la chiusura | Due livelli uguali possono salire con velocità diverse | Fantasma, asta, paratoia |
| Secante e tangente | Riserva e bordo | Le bandierine si avvicinano e la stima cambia | Una chiusura tardiva fa oltrepassare la riva | A 3 s la stima recente vede il superamento che la finestra lunga sottostima | Due pendenze diverse sulla stessa curva | Doppia previsione e limiti |
| La tangente inganna | Villaggio, riserva e riva | La stima cambia man mano che arriva la piena | Il fronte accelera e supera la riva | Aggiornare una previsione locale mentre cambia la velocità | Una retta utile ora può ingannare più avanti | Campo reale e campo fantasma |
| Il picco | Villaggio, scarico e farina | La pendenza si appiattisce mentre passa il fronte | Apertura fuori picco o livello finale troppo alto | Il picco si riconosce dalla salita che si spegne | Il punto più alto non è quello della salita più veloce | Asta, scarico, confronto finale |

La tabella registra i riscontri dell’autore e quelli riproducibili nel browser.
La comprensione entro cinque secondi, l’effetto «aha» e la durata tipica
restano da convalidare osservando studenti. La qualità automatica riduce la
risoluzione di disegno con fotogrammi lenti. I 60 fps su hardware scolastico
restano da misurare sui dispositivi reali.
