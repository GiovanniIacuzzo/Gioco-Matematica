# Orologio e rendering

La partita consuma campioni da 0,125 s nel Worker con un accumulatore
alimentato da `performance.now()`. Il passo CFL interno è distinto dal
campione visualizzato. In pausa, l’orologio resta fermo. Lo stesso ciclo
gestisce velocità ×1, ×2 e ×4. Il browser riceve al più un fotogramma per
sveglia del Worker, anche quando il Worker recupera più campioni.

La geometria dell’acqua conserva gli attributi tra stati della stessa griglia.
Si interpolano quota e profondità. Il materiale calcola le normali visive
senza ricalcolo lato CPU. Le frecce condividono una mesh istanziata. Le
decorazioni fisse condividono una geometria per materiale. Il limite
del rapporto pixel si abbassa al crescere dei fotogrammi lenti.

Con `?debug=1` il gioco espone fps, picco, costo per campione da 0,125 s e
numero di celle. `node tools/performance-check.mjs` controlla orologio,
pausa e velocità e stampa i tempi. `RUSCELLO_REFERENCE_PERF=1` applica la
soglia di 33 ms in una postazione di riferimento.

Su Chromium locale a 1280 × 800 per il mulino, un campione di 2,52 s reali
ha avanzato 2,50 s simulati, a 59,6 fps con picco 33,4 ms. La sonda del
Worker mostrava 3,2 ms per campione in quel punto. Il picco supera la soglia
richiesta e la misura su hardware scolastico resta aperta.

Una seconda misura, durante la matrice di screenshot e video, ha dato
2,50 s simulati in 2,52 s reali, 58 fps medi e 50 ms di picco. I due
campioni mostrano che la cadenza simulata resta regolare anche quando
il rendering perde qualche fotogramma.

## Profilo prima di «Sette giorni alla piena»

Trace Chrome DevTools avviata via CDP da Playwright, al mulino, su Apple M2.
Il massimo callback del timer osservato era 27,8 ms e una raccolta minore
arrivava a 23,6 ms. Nessun evento singolo superava 33 ms nel campione.
Il profilo mostra pause della raccolta e lavoro a raffiche del timer.
Da solo non dimostra l’origine di ogni fotogramma lento.

Nella valle nuova il Worker avanza a campioni da 20 s simulati. Il renderer
aggiorna gli attributi esistenti, interpola la profondità nello shader e
usa istanze per gli alberi e per le case. La risoluzione di disegno scende
quando la frequenza cala. Lo scambio numerico tra celle entrambe
asciutte vale esattamente zero e viene saltato.

## Misura della valle nuova

Su Apple M2, Chromium headless, campione di 7 s durante il Giorno 1.
Prima del secondo intervento, la griglia grafica del fondo da 320 × 160
e il passaggio dell’acqua su tutta la griglia, anche a secco, saturavano
il disegno. La trace non mostrava compiti JavaScript abbastanza lunghi
da spiegare da soli i fotogrammi da 66–133 ms. Il Worker aveva avanzato
420 s simulati in entrambi i campioni.

L’intervento riduce il fondo grafico a 160 × 80, disattiva il multisampling
e aggiorna soltanto l’intervallo di indici dei triangoli intorno alle celle
bagnate, riusando lo stesso buffer. Con rasterizzazione software parte
da una risoluzione di disegno ridotta. La geometria, il materiale e gli
attributi rimangono allocati tra i fotogrammi.

| Profilo Chromium | Prima | Dopo | 95º percentile dopo | Picco dopo |
|---|---:|---:|---:|---:|
| Desktop 1280 × 800 | 17,3 fps | 59,9 fps | 16,7 ms | 33,4 ms |
| Vista iPad emulata 1024 × 768 | 18,8 fps | 59,9 fps | 16,7 ms | 33,4 ms |

La misura iPad usa il Mac con vista e touch emulati. Il profilo è
riproducibile con `node tools/seven-days-profile.mjs`, che salva le trace
apribili nel pannello Performance. I valori descrivono il campione, non
garantiscono la frequenza su altri dispositivi o per tutta la partita.
