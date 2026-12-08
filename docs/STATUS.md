# Stato effettivo

| Area | Stato |
|---|---|
| Fisica | Core C++20 MAC/PIC-FLIP, Eulero 2D incomprimibile inviscido, gravità e proiezione pressione; misura del volume pesato eseguita nel core |
| Livelli | Tre livelli verticali con acqua iniziale limitata; terreno scavabile e ostacoli fissi in tutti. Il terzo include tre contorni mobili deterministici |
| Calibrazione | L1 e L2: 1,21875 m² (312 marcatori); L3 stessa misura. Soglia bacino 1 m²; massimo 70 punti acqua senza arrotondare deficit |
| Ostacoli mobili | ABI v6; ID stabili, traiettorie triangolari e tuple compatte nel Worker. Sono pareti ideali prescritte e tangenziali, non corpi accoppiati |
| Squadra | Sessione indipendente dal nickname, storico tentativi, miglior valido per livello, totale 0–300, progressione anche con esito parziale |
| Salvataggio | Snapshot versione 1 in localStorage/outbox; servizio Node loopback scrive atomicamente un JSON per sessione in `results/`. File runtime esclusi da Git |
| Finalizzazione | Dopo un tentativo valido del livello 3 e almeno un tentativo valido per livello, risultato congelato; rigiocare richiede nuova squadra |
| Didattica | Tre pannelli distinti a fine tentativo, con misure del core e formule facoltative |
| Rendering e input | Aspetto approvato preservato; acqua dai marcatori, scavo circolare durante planning e running |
| Verifiche | Sul commit `55fdefc`: CI verde, CTest 3/3, 23 test, 19 scenari nativi/Wasm, vittoria completa con JSON 300/300, PWA Chromium e WebKit 27.2 |
| Limiti di verifica | La shell locale non ha Emscripten e nega bind loopback; ricompilazione Wasm, API HTTP end-to-end, browser e PWA sono stati collaudati sul runner CI |
| Limiti scientifici | Pareti a facce intere, moto tangenziale imposto e passo fisso; nessuna viscosità, tensione superficiale, parete a spessore finito o dinamica di corpo libero |

Report aggiornato in `docs/PROGRESS.md`; modello e risultati delle paratie in `docs/mathematics/sliding-screen.md`.
