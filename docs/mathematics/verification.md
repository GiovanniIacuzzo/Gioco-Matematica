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

## Apertura stretta

Una paratia attraversa la griglia salvo un'apertura di 0,125 m sul fondo.
Il test parte da 4 m² di marcatori e confronta 32 × 24 e 64 × 48 celle.
Il passo è 1/120 s sulla griglia grossolana e 1/240 s sulla raffinata.
Si verificano passaggio positivo, area pesata totale e assenza di marcatori
nei solidi. Dopo 3 s l'area ricevuta oltre la paratia è rispettivamente
1,23438 e 1,48438 m². L'area occupata è rispettivamente 4,15625 e 4,01562 m².
Questi due calcoli combinano variazioni di passo e griglia e non isolano
l'ordine del metodo o l'errore vicino alle pareti.

Il core segnala separatamente mancata convergenza di pressione e violazione
del limite di trasporto. Un test con gravità artificiale esercita il
secondo caso, controlla il mancato avanzamento e ripete con passo minore.

## Ostacolo e passo a griglia fissata

Con un ostacolo rettangolare ancorato al fondo e la griglia 32 × 24,
l'acqua mantiene 4 m² di area pesata nei due test
di tre secondi. Oltre l'ostacolo si misurano 1,59375 m² con passo
1/120 s e 1,53125 m² con passo 1/240 s. Si verifica il passaggio e
l'assenza di marcatori nel solido. La differenza a griglia fissata
misura la sensibilità al passo in questo caso e non dimostra l'ordine
di convergenza del modello.
