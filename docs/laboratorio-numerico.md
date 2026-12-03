# Laboratorio numerico

Il Laboratorio è separato dal bilanciamento della campagna precedente. I suoi calcoli girano in un Web Worker con array numerici a doppia precisione.

## Acque basse

Lo stato medio di una cella è (h, hu, hv). La superficie è η = h + z. Il flusso di Rusanov attraverso una faccia usa le altezze idrostatiche ricostruite rispetto a max(z<sub>L</sub>, z<sub>R</sub>). Si applica un unico flusso di massa con segno opposto fra le celle adiacenti e una correzione di pressione distinta sui due lati. La correzione ripristina l’equilibrio su un fondo a gradini. Il termine di Manning viene applicato come smorzamento semi-implicito della quantità di moto.

Un tronco è un rettangolo orientato. Nella discretizzazione a volumi finiti di Saint-Venant si interseca il rettangolo con ogni faccia. Sulla frazione coperta si impone flusso di massa normale nullo e si conserva la spinta normale della parete. Sulla frazione aperta si usa il flusso ordinario. La configurazione è un’approssimazione su griglia cartesiana della parete obliqua. Nel problema stazionario P1, invece, il rettangolo è escluso dal dominio e i lati sono rappresentati dalla mesh.

Per il passo automatico si usa Δt ≤ 0,40/(αₓ/Δx + αᵧ/Δy) con α = |u| + √(gh) nella direzione associata. Non si tagliano i flussi in base al volume residuo. Se il passo manuale genera altezze incompatibili, il Laboratorio segnala l’instabilità all’istante del tentativo. La soglia a secco rimuove soltanto quantità di moto numericamente trascurabile. È considerato il modello di acque basse, quindi sono escluse stratificazione verticale e forme d’onda dispersive.

Riferimenti primari per lo schema e per i problemi di Riemann. [Audusse e altri, ricostruzione idrostatica](https://epubs.siam.org/doi/abs/10.1137/S1064827503431090) · [Clawpack, problemi di Riemann delle acque basse](https://www.clawpack.org/riemann_book/html/Shallow_water.html)

## ODE, diffusione e stazionario

- Il bacino usa Eulero esplicito, con scarico lineare o a radice quadrata. Con portata costante e scarico lineare si può confrontare con l’esponenziale esatto.
- La diffusione 1D usa flussi fra medie di cella oppure differenze centrali. Su griglia uniforme gli aggiornamenti coincidono. I bordi sono a flusso nullo e la gaussiana di riferimento ha code trascurabili ai bordi alla durata considerata.
- Il modello 2D stazionario usa η imposta a sinistra e a destra, e flusso normale nullo agli altri bordi e all’ostacolo. Negli elementi finiti si risolve il sistema sparso di Poisson senza sorgente con gradiente coniugato precondizionato. Il Laboratorio confronta la geometria P1 con differenze finite a scalini e volumi finiti con apertura parziale delle facce. Il residuo del sistema misura il completamento del calcolo, mentre l’errore contro una soluzione esatta misura l’accuratezza del modello discreto.

## Risultati riproducibili

Gli ordini sotto si misurano sull’ultimo raddoppio di risoluzione, con p = log(E grosso/E fine)/log(2). I risultati completi si ricalcolano in **Laboratorio → Verifiche**.

| Verifica | Ultima coppia di risoluzioni | Ordine osservato |
|---|---|---:|
| Bacino / esponenziale | Δt 0,05 → 0,025 s | 0,979 |
| Diffusione / gaussiana | 256 → 512 celle | 2,005 |
| Diga / Ritter | 320 → 640 celle | 0,672 |
| P1 / soluzione armonica esatta | 32 → 64 celle longitudinali | 1,993 |

La rottura di diga contiene un fronte asciutto e discontinuità nella derivata. L’ordine osservato è empirico su quei raffinamenti. Il test indipendente del lago a riposo usa fondo irregolare e zone asciutte, impone che la variazione massima di h e il momento restino sotto 10⁻¹⁴. I residui di massa del benchmark di Ritter restano sotto 4×10⁻¹⁵ m³.
