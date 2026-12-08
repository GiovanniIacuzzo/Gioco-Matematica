# Piano di implementazione

| Attività | Criterio di accettazione | Stato |
|---|---|---|
| Riprodurre CMake, CTest, npm e validazione | Toolchain ed esiti registrati | CMake riprodotto. Lockfile e build web verificati sul runner |
| Specificare il modello | Operatori, frontiera e soglie disponibili prima del codice numerico | Completato |
| Implementare e verificare core | Geometria, proiezione, equilibrio, trasporto e bilanci in nativo | Completato per i casi documentati |
| Compilare il medesimo core su Wasm | Stesse misure entro un marcatore e stesse regole | Superato sul runner con Emscripten 4.0.10 |
| Collegare il primo livello | Scavo, apertura, tre raccolte, vittoria, riavvio e rivelazione in browser | Superato in nativo e in Chrome headless |
| Misurare e consegnare | Tempi separati, limiti, verifiche e ZIP sorgente | Misure native e web registrate. Archivio pronto |

## Incrementi per la dimostrazione scolastica

| Incremento | Accettazione |
|---|---|
| Copia e avvio | Base remota verificata, modifiche del Desktop preservate, regressione ZIP, diagnostica e build fail-fast |
| Toolchain | Node 24 e SDK dichiarati, lockfile riproducibile, esiti dell'audit documentati |
| Livello | Impatto grafico, input accessibile, audio attivato dall'utente, rivelazione a fine tentativo |
| Offline | Precache atomico e aggiornamento versionato comprendono Worker e Wasm |
| Verifica | Casi numerici stretti, test offline, build e report distinguono il collaudo attuale dalla 0.1.0 |

La regressione ZIP, il preflight della coppia Wasm, npm ci dalla cache, i
test frontend e i casi nativi sono passati. La generazione della cache
di produzione è verificata con fixture, inclusa la revisione dopo modifica.
Rimangono il verdetto di audit remoto e il collaudo browser della revisione
con WebAssembly reale. Vedere DELIVERY_CHECKS per i risultati distinti.

## Iterazione verticale

Livello 36 × 64 con geometria provata contro cinque percorsi, piantina
visiva dal core, pala circolare e API v3 per marcatori. Accettazione:
parità nativo/Wasm, controllo guadagni e costi del renderer su Chrome,
scavo touch e aggiornamento PWA su produzione Chromium/WebKit.

## Tre livelli e conclusione

Ordine di consegna: interfaccia a tre aree, pala regolabile, punteggio e
quiete fisica, livello con rocce, lamina scorrevole, collaudo su tre livelli
in nativo/Wasm e browser. Per la lamina verificare prima impermeabilità
sulla faccia e assenza di perdita dei marcatori.

## Rifinitura locale

Verifica dipendenze prima di rimuovere i segnaposto. Separazione pannello,
input, identità, navigazione e archivio. ABI v5 per scavo monotono e
controllato. Verifiche native e Wasm su bilancio, ostacoli e nuova quiete,
più browser per nickname, classifica, navigazione e gioco offline.
