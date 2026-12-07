# Criteri di verifica

- Equilibrio in vasca piatta, dopo 60 passi: spostamento dei marcatori inferiore
  a 1e−7 m e massimo di divergenza post-proiezione inferiore a 1e−7 s⁻¹.
- Rottura diga: divergenza L2 residua coerente con dt per la soglia CG, nessun
  marcatore in un solido, area pesata totale invariata. L'area occupata è distinta.
- Operatori: differenze esatte sui campi lineari, discretizzazione anisotropa
  e compatibilità di una componente chiusa. Per il Laplaciano interno su
  sin(x) sin(y), dimezzando il passo da 1/32 a 1/64 ci si aspetta un rapporto
  degli errori massimi vicino a quattro. La soglia [3,8, 4,2] include lo
  spostamento dei centri campionati. Il confronto nativo/Wasm è separato.
