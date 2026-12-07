# Struttura e responsabilità

| Cartella | Ruolo |
|---|---|
| core | Matematica e geometria C++ |
| bindings | API C, WebAssembly e wrapper TypeScript |
| apps/web | Interfaccia, regole, renderer, Worker |
| apps/sim-cli | Esecuzione nativa senza grafica |
| content | Livello v2, materiali, configurazioni e testi |
| assets | Sorgenti e risorse ottimizzate |
| schemas | Contratti dei dati |
| tests | Contratti, integrazione e prova browser |
| benchmarks | Strumenti e riferimenti per misure riproducibili |
| tools | Script di supporto |
| docs | Specifiche e decisioni |

Griglia, differenze finite, pressione e trasferimento particellare sono
moduli interni, coordinati da Simulation. I file segnaposto originali
dei restanti moduli restano nel repository come punti di estensione.
Le interfacce pubbliche sono in core/include/ruscello.
