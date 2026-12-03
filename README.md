# Ruscello

Una valle da salvare con Nilo, castoro ingegnere. [Gioca su GitHub Pages](https://giovanniiacuzzo.github.io/Gioco-Matematica/)

## Per chi gioca e per chi insegna

Apri **Gioca**, poi **Il mulino è fermo**. Tocca il letto per posare o spostare il tronco. **Ruota** cambia l’angolo, **Camera** lascia inclinare il plastico, **Avvia** fa avanzare l’acqua. Al mulino la barra sale con il volume effettivamente raccolto.

Lo strumento **Asta** misura la quota dell’acqua nel punto toccato. Al campo si possono prendere due misure. Dopo la prima piena il **Modello** ferma la Realtà e proietta la misura in avanti. Cambia l’intervallo di osservazione o l’orizzonte e prova l’acqua fantasma. Torna alla Realtà per agire. Le stelle e il Quaderno salvano le partite riuscite nel browser.

In **Strumenti → Pannello insegnante** il PIN iniziale è **2468**. Si può cambiarlo, sbloccare i luoghi, aprirli in dimostrazione, abilitare il passo singolo e ripristinare un luogo o tutta la valle. Lo stesso accesso rende disponibile il Laboratorio numerico. [Guida di classe](docs/guida-insegnante.md)

## Per chi sviluppa

Node.js 22 o successivo. Il gioco è statico. Three.js e KaTeX sono inclusi e il browser non scarica dipendenze da CDN.

```bash
npm start
npm test
npm run analyze
```

Per registrare i collaudi, installa Playwright in un percorso separato, esegui `npx playwright install chromium` e passa il percorso a `PLAYWRIGHT_MODULE`. Con il server attivo, `npm run check` scrive video e schermate in `/tmp/ruscello-playtest`. Le stesse registrazioni sono artifact del workflow di verifica.

`src/core/saint-venant.mjs` è il solutore conservativo. `src/core/valley.mjs` aggiunge terreno, eventi, controlli, misure e condizioni d’esito. `src/levels/valley.mjs` contiene le sette schede dichiarative delle partite. Il Worker invia campi e serie temporali al diorama. I modelli didattici e le verifiche di convergenza del Laboratorio restano indipendenti. [Design del gioco](docs/game-design.md) · [Verifiche numeriche](docs/laboratorio-numerico.md)
