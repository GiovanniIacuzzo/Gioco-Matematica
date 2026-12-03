# Ruscello

Una valle da salvare con Nilo, castoro ingegnere. [Gioca su GitHub Pages](https://giovanniiacuzzo.github.io/Gioco-Matematica/)

## Per chi gioca e per chi insegna

Apri **Gioca**, poi **Il mulino è fermo**. Tocca il letto per posare o spostare il tronco. **Ruota** cambia l’angolo, **Camera** lascia inclinare il plastico, **Avvia** fa avanzare l’acqua. Al mulino la barra sale con il volume effettivamente raccolto.

Lo strumento **Asta** misura la quota dell’acqua nel punto toccato. Al campo si possono prendere due misure. Dopo la prima piena il **Modello** ferma la Realtà e proietta la misura in avanti. Cambia l’intervallo di osservazione o l’orizzonte e prova l’acqua fantasma. Torna alla Realtà per agire. Le stelle e il Quaderno salvano le partite riuscite nel browser.

In **Strumenti → Pannello insegnante** il PIN iniziale è **2468**. Si può cambiarlo, sbloccare i luoghi, aprirli in dimostrazione, abilitare il passo singolo e ripristinare un luogo o tutta la valle. Lo stesso accesso rende disponibile il Laboratorio numerico. [Guida di classe](docs/guida-insegnante.md)

## Per chi sviluppa

Servono Node.js 24 (o Node.js 22.15+) e CMake con un compilatore C++17.
La versione pubblicata resta un sito statico.

```bash
npm ci
npm start
npm test
npm run analyze
npm run difficulty
npm run build
```

Per il collaudo browser installa Chromium con `npx playwright install chromium`.
Con il server attivo, `npm run check -- --all-sizes` prova i due esiti di
ciascun livello su desktop, LIM, iPad e telefono. I risultati vanno in
`/tmp/ruscello-playtest`. La CI collauda la build prima di pubblicarla.
Per visualizzare fps e tempi del Worker, aggiungi `?debug=1` all’indirizzo.
[Misure e comandi di prestazione](docs/prestazioni.md)

| Cartella | Responsabilità |
|---|---|
| `engine` | Libreria di flusso C++17, prove native ed Embind. |
| `src/core` | Solutore JavaScript di riferimento e verifiche del Laboratorio. |
| `src/sim` | Worker e protocollo TypeScript strict con buffer trasferibili. |
| `src/content` e `src/game` | Dati validati, geometria rasterizzata, regole ed esiti. |
| `src/render` e `src/ui` | Diorama, input, HUD, salvataggi e Quaderno. |

Il modulo WebAssembly si compila con `emcmake cmake -S engine -B build/wasm`
seguito da `cmake --build build/wasm`. Il modulo verifica anche il bilancio della griglia, mentre le sette partite
usano ancora il solutore di riferimento. Il benchmark nativo si avvia con
`build/native/hydraulic_bench`. [Architettura](docs/architettura.md) · [Modello matematico](docs/modello-matematico.md)
