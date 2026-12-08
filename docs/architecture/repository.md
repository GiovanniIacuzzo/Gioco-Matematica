# Struttura e responsabilità

| Cartella | Ruolo |
|---|---|
| core | Matematica e geometria C++ |
| bindings | API C, WebAssembly e wrapper TypeScript |
| apps/web | Interfaccia, regole, renderer, Worker |
| apps/sim-cli | Esecuzione nativa senza grafica |
| content | Tre livelli v2 e materiali di riferimento |
| assets | Sorgenti e risorse ottimizzate |
| schemas | Contratti dei dati |
| tests | Contratti, integrazione e prova browser |
| benchmarks | Riferimenti per misure riproducibili |
| tools | Script di supporto |
| docs | Specifiche e decisioni |

Griglia, differenze finite, pressione e trasferimento particellare sono
moduli interni, coordinati da Simulation. La [revisione delle dipendenze](dependency-review.md) documenta la rimozione dei segnaposto.
Le interfacce pubbliche sono in core/include/ruscello.
