# Strategie automatiche

`npm run difficulty` ripete i confronti. Ogni riga usa la configurazione
pubblicata, una politica deterministica per ciascuna alternativa e 24
tentativi con mosse o tempi pseudo-casuali riproducibili. I test
impongono al massimo 3 vittorie casuali su 24 per luogo.

| Luogo | Azione e informazione usata | Nulla | Subito | A vista | Caso | Matematica |
|---|---|---:|---:|---:|---:|---:|
| Il mulino è fermo | Trova la sezione più profonda dopo la ruota e devia il flusso di traverso | 0/1 | 0/1 | 0/1 | 1/24 | 1/1 |
| Leggere il ruscello | Confronta la salita delle due aste prima di usare la presa a corsa limitata | 0/1 | 0/1 | 0/1 | 1/24 | 1/1 |
| La prima piena | Apre lo scarico a durata limitata quando la pendenza indica il fronte in arrivo | 0/1 | 0/1 | 0/1 | 1/24 | 1/1 |
| Quanto in fretta? | Stima il tempo alla riva e conta il ritardo della paratoia | 0/1 | 0/1 | 0/1 | 0/24 | 1/1 |
| Secante e tangente | Riduce l’intervallo di osservazione e tiene conto della riserva | 0/1 | 0/1 | 0/1 | 0/24 | 1/1 |
| La tangente inganna | Ricalcola la stima mentre cresce la velocità di salita | 0/1 | 0/1 | 0/1 | 0/24 | 1/1 |
| Il picco | Prevede quando la salita si spegne e anticipa l’apertura | 0/1 | 0/1 | 0/1 | 1/24 | 1/1 |

«A vista» agisce all’85% della quota limite o, al mulino, vicino alla
ruota a metà turno. Al campo, aspetta la barra senza leggere le aste.
Queste prove confrontano strategie dichiarate sui livelli di oggi.
Non misurano il comportamento degli studenti o la difficoltà su mappe
alternative.
