# Ruscello · Sette giorni alla piena

Nilo sa che fra sette giorni arriverà una grande piena. Nella stessa valle
imparerai a leggere l’acqua e a prevederne la salita. Sono disponibili i primi
due giorni. [Gioca su GitHub Pages](https://giovanniiacuzzo.github.io/Gioco-Matematica/)

- **Osservare.** Pianta un’asta al ponte e una al villaggio. Suona la campana
  entro i 60 minuti simulati prima che l’onda raggiunga la tacca gialla.
- **La pendenza.** Guarda il piano della tangente a 20 minuti. Chiudi la
  paratoia in anticipo e conserva la riserva. Dopo la vittoria prova il
  temporale che accelera.
- Puoi fermare il tempo e agire in pausa. A velocità normale, un secondo
  reale vale un minuto simulato. Una prova completa dura circa 2 min e 14 s.

## Avvio e collaudo

Usa Node.js 24 oppure 22.15+ e un compilatore C++17 con CMake per le verifiche native.

```bash
npm ci
npm start
npm test
npm run build
```

Per registrare i collaudi, installa Chromium con `npx playwright install chromium`
e usa `RUSCELLO_URL=http://127.0.0.1:8000 node tools/seven-days-video.mjs`, con
FFmpeg disponibile. Le clip sono accelerate dopo la registrazione. Le decisioni
della prova vengono prese in tempo reale con attese di reazione esplicite.

Il Worker usa il solutore Saint-Venant JavaScript su 160 × 80 celle. Il modulo
C++/WASM rimane verificato separatamente. La campagna precedente è conservata
in `archivio.html`, fuori dalla navigazione principale. [Architettura](docs/architettura.md) · [Prestazioni](docs/prestazioni.md)
