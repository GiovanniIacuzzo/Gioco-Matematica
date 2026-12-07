# Piano di implementazione

| Attività | Criterio di accettazione | Stato |
|---|---|---|
| Riprodurre CMake, CTest, npm e validazione | Toolchain ed esiti registrati | CMake riprodotto. Build web verificata con cache alternativa |
| Specificare il modello | Operatori, frontiera e soglie disponibili prima del codice numerico | Completato |
| Implementare e verificare core | Geometria, proiezione, equilibrio, trasporto e bilanci in nativo | Completato per i casi documentati |
| Compilare il medesimo core su Wasm | Stesse misure entro un marcatore e stesse regole | Test predisposto. Emscripten assente |
| Collegare il primo livello | Scavo, apertura, tre raccolte, vittoria, riavvio e rivelazione in browser | Implementato. Percorso e misure verificati nativamente. Browser in attesa |
| Misurare e consegnare | Tempi separati, limiti, verifiche e ZIP sorgente | Misure native e archivio. Tempi web in attesa |
