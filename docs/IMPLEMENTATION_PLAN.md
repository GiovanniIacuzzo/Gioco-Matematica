# Piano di implementazione

| Attività | Criterio di accettazione | Stato |
|---|---|---|
| Riprodurre CMake, CTest, npm e validazione | Toolchain ed esiti registrati | CMake riprodotto. Lockfile e build web verificati sul runner |
| Specificare il modello | Operatori, frontiera e soglie disponibili prima del codice numerico | Completato |
| Implementare e verificare core | Geometria, proiezione, equilibrio, trasporto e bilanci in nativo | Completato per i casi documentati |
| Compilare il medesimo core su Wasm | Stesse misure entro un marcatore e stesse regole | Superato sul runner con Emscripten 4.0.10 |
| Collegare il primo livello | Scavo, apertura, tre raccolte, vittoria, riavvio e rivelazione in browser | Superato in nativo e in Chrome headless |
| Misurare e consegnare | Tempi separati, limiti, verifiche e ZIP sorgente | Misure native e web registrate. Archivio pronto |
