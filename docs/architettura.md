# Architettura di Ruscello

```mermaid
flowchart TD
  UI["src/ui · controlli, HUD e Quaderno"] --> Client["src/sim · client e protocollo"]
  UI --> View["src/render · scena Three.js"]
  UI --> Content["src/content · dati validati"]
  Client --> Worker["src/sim · Web Worker"]
  Worker --> Game["src/game · strutture, pericoli, sensori e obiettivi"]
  Game --> Content
  Game --> Engine["engine · C++17 / WebAssembly"]
  Engine -. "riferimento durante la migrazione" .- Reference["src/core · solutore e verifiche JavaScript"]
```

Il solutore riceve griglia, stato conservativo, condizioni al contorno e passo
temporale. Restituisce acqua, quantità di moto e bilancio. Eventi, stelle,
risorse e bilancio del livello sono responsabilità della partita. La partita
compone una geometria e sorgenti a partire dai dati validati, senza conoscere
i nomi dei capitoli o delle schermate.

Il Worker possiede l’orologio e lo stato autorevole. Il client invia comandi
tipizzati e riceve campioni a frequenza distinta dal passo numerico. I buffer
inviati alla scena appartengono al destinatario dopo il trasferimento. La
vista interpola i campioni e non modifica la simulazione. La proiezione
lineare dell’asta e un eventuale modello spaziale restano esperimenti separati.

La migrazione è incrementale. Il riferimento JavaScript resta disponibile
finché il porting C++ non supera la verifica numerica e il collaudo dei sette
luoghi. Gli ingressi nuovi sono TypeScript strict. I moduli JavaScript
preesistenti entrano attraverso contratti espliciti durante il trasferimento.
