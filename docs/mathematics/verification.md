# Verifica numerica prevista

| Caso | Quantità da verificare |
|---|---|
| Operatori su campi regolari | Errore e ordine rispetto alla griglia |
| Proiezione | Divergenza prima/dopo e compatibilità dei bordi |
| Vasca in equilibrio | Velocità spurie e gradiente idrostatico |
| Pareti | Flusso normale e penetrazione |
| Trasporto | Bilancio della quantità di liquido e dipendenza da dt/h |
| Superficie libera | Area, moto e sensibilità alla ricostruzione |
| Native/Wasm | Concordanza entro tolleranze motivate |

Soglie da fissare sulla base della formulazione e delle scale, prima di accettare i risultati.
Nessuna di queste verifiche scientifiche è già superata. I test attuali riguardano contratti.
