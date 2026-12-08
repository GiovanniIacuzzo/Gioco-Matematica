# Limiti dichiarati

- Eulero 2D inviscido con gravità. Aria statica a pressione uniforme,
  nessuna capillarità, erosione o interazione dinamica con il castoro.
- La lamina scorrevole è a spessore nullo con moto tangenziale prescritto.
  La punta subcella e il lavoro di una paratia con moto normale restano fuori dal modello.
- Pareti a gradini. Le celle con marcatori approssimano la superficie a
  risoluzione di griglia. La diffusione PIC e le collisioni per asse
  possono alterare quantità di moto ed energia.
- L'area pesata resta invariata nel caso di rilascio verificato. L'area
  della maschera occupata può variare quando i marcatori si addensano o si
  diradano. Nessuna risemina o ricostruzione subcella.
- La consistenza dell'operatore interno è verificata separatamente.
  Convergenza dell'intero metodo, accuratezza della superficie e stabilità
  su configurazioni generiche restano da caratterizzare.
- La garanzia del passo è un controllo del limite di trasporto e del
  residuo. In caso di errore il gioco mostra un messaggio e permette il
  riavvio.
