# Struttura e responsabilità

| Cartella | Ruolo |
|---|---|
| core | Matematica e geometria C++ |
| bindings | API C, WebAssembly e wrapper TypeScript |
| apps/web | Interfaccia, regole, renderer, Worker |
| apps/sim-cli | Esecuzione nativa senza grafica |
| content | Livelli draft, materiali, configurazioni e testi |
| assets | Sorgenti e risorse ottimizzate |
| schemas | Contratti dei dati |
| tests | Contratti e future integrazioni |
| benchmarks | Misure riproducibili, non ancora disponibili |
| tools | Script di supporto |
| docs | Specifiche e decisioni |

I moduli numerici interni hanno ciascuno header, sorgente e README; sono compilati nello
stesso target ma restano separati per responsabilità. Le interfacce pubbliche sono in
core/include/ruscello. Nessun modulo numerico segnaposto restituisce risultati fittizi.
