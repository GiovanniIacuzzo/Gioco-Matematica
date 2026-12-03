# Il modello matematico di Ruscello

La profondità è (h) in metri, il fondo (z) in metri, la quota della
superficie (eta=z+h) e la velocità orizzontale (mathbf u) in m/s.
Il modello assume acqua incomprimibile, pressione idrostatica e scala
orizzontale maggiore della profondità. La portata per metro di larghezza
è (hmathbf u).

```math
\partial_t h+\nabla\cdot(h\mathbf u)=0
\qquad
\partial_t(h\mathbf u)+\nabla\cdot
\left(h\mathbf u\otimes\mathbf u+\tfrac12 gh^2 I\right)
=-gh\nabla z-gn^2\frac{\lVert\mathbf u\rVert}{h^{4/3}}h\mathbf u.
```

## Solutore C++ e WebAssembly

La libreria `engine` avanza medie di cella su una griglia cartesiana. Il
flusso HLLC risolve le onde longitudinali e il contatto trasversale. La massa
uscita da una cella entra nella vicina con segno opposto. La ricostruzione
idrostatica usa il massimo dei due fondi alla faccia e corregge le forze di
pressione dal lato di ciascuna cella. In una parete parziale, solo la frazione
aperta scambia massa, mentre la parte chiusa esercita pressione. Il limitatore
MUSCL minmod ricostruisce quota e velocità e si riduce a costante in prossimità
di celle asciutte o facce ostruite. SSP-RK2 integra il termine di flusso. Il
passo si limita con CFL e con la quantità estraibile alle uscite. Due
mezzi passi di attrito di Manning usano lo smorzamento razionale a profondità
fissata. [Audusse et al.](https://epubs.siam.org/doi/10.1137/S1064827503431090)

Le condizioni esterne implementate sono parete, periodicità, uscita libera
con portata non negativa, portata prescritta, stramazzo libero e paratoia
con carico a valle. Le ultime due sono leggi semplificate. Il bilancio di
contorno viene integrato sui due stadi, con segno positivo in ingresso. Il
chiamante può aggiornare la portata prescritta nel tempo. La prova nativa
di ordine misura un caso regolare su fondo piatto. Non stabilisce l’ordine
vicino a shock, ostacoli o linee di riva.

## Risultati riproducibili

`npm test` controlla il lago a riposo asciutto/bagnato, Ritter, Stoker,
Thacker, il bilancio di contorno, simmetria e ripetibilità binaria della
stessa esecuzione. Il determinismo binario è verificato entro lo stesso
eseguibile, non confrontando due compilatori o architetture.

| Prova | Risultato misurato |
|---|---:|
| Onda trasversa regolare, errore L¹ con 64 celle | 6,031 × 10⁻⁴ |
| Onda trasversa regolare, errore L¹ con 128 celle | 1,678 × 10⁻⁴ |
| Onda trasversa regolare, errore L¹ con 256 celle | 4,480 × 10⁻⁵ |
| Ordine osservato, 128 → 256 | 1,905 |
| Stoker, errore integrato di profondità | 0,00797 m² |
| Thacker, errore integrato di profondità | 0,00301 m³ |

![Errore integrato su tre raffinamenti](convergenza-nativa.svg)

Eseguire `build/native/hydraulic_bench` dopo `npm test`. La prova Release
locale su griglia 128 × 64 ha misurato **0,93 ms per passo CFL**, circa **1.075
passi/s** e **8,81 milioni di celle aggiornate/s**, con residuo di massa
(2,22·10^{-16},mathrm{m^3}). La misura comprende i due stadi numerici,
esclude serializzazione e disegno.

## Realtà e Modello nel browser

Il porting nativo è compilato e verificato anche con Embind. La **Realtà
dei sette livelli** usa ancora il riferimento JavaScript Rusanov di primo
ordine su 56 × 28 celle, la configurazione con cui sono tarati gli obiettivi.
Il passaggio al nuovo motore richiede una nuova validazione dei livelli.

Il **Modello locale** usa una retta. La velocità stimata (widehat s) è il
rapporto fra due letture della stessa asta. Il piano traslucido indica la
quota prevista (widehateta(t)=eta_*+(t-t_*)widehat s) in prossimità
dell’asta. La stessa relazione traccia la retta sul grafico. Il campo della
Realtà resta fermo e leggibile sotto il piano.

La prova separata di **chiusura su griglia grossa** usa lo stesso
riferimento JavaScript della Realtà, con 28 × 14 celle, in un secondo
Worker. Medie su blocchi 2 × 2 conservano massa e quantità di moto al
cambio di griglia. Il calcolo parte dallo stato presente, usa l’ora presente
dell’idrogramma e chiude l’ingresso solo nell’esperimento.

## Letture

- Randall J. LeVeque, *Finite Volume Methods for Hyperbolic Problems*. [Cambridge University Press](https://www.cambridge.org/core/books/finite-volume-methods-for-hyperbolic-problems/97D5D1ACB1926DA1D4D52EAD6909E2B9)
- Eleuterio F. Toro, *Riemann Solvers and Numerical Methods for Fluid Dynamics*. [Springer](https://link.springer.com/book/10.1007/b79761)
- Emmanuel Audusse et al., *A Fast and Stable Well-Balanced Scheme with Hydrostatic Reconstruction for Shallow Water Flows*, 2004. [SIAM](https://epubs.siam.org/doi/10.1137/S1064827503431090)
