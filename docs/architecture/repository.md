# Struttura e responsabilità

| Cartella | Ruolo |
|---|---|
| core | Matematica e geometria C++ |
| bindings | API C, WebAssembly e wrapper TypeScript |
| apps/web | Interfaccia, regole, renderer, Worker |
| apps/sim-cli | Esecuzione nativa senza grafica |
| content | Tre livelli v3 e materiali di riferimento |
| assets | Sorgenti e risorse ottimizzate |
| schemas | Contratti dei dati |
| tests | Contratti, integrazione e prova browser |
| benchmarks | Riferimenti per misure riproducibili |
| tools | Script di build, validazione e servizio locale dei risultati |
| results | JSON runtime per sessione; ignorata da Git e non inclusa nei sorgenti |
| docs | Specifiche e decisioni |

Griglia, differenze finite, pressione e trasferimento particellare sono
moduli interni, coordinati da Simulation. La [revisione delle dipendenze](dependency-review.md) documenta la rimozione dei segnaposto.
Le interfacce pubbliche sono in core/include/ruscello.

Il contratto generico usa gli identificatori riservati `ruscello`, `game-02`,
`game-03` e `game-04`. Sono implementati soltanto dati, regole e schermate di
Ruscello. Il servizio locale accetta soltanto risultati Ruscello.
