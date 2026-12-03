# Roadmap di Ruscello

## Percorso
- [x] Nove livelli in tre capitoli, con obiettivi e tre stelle per livello.
- [x] Testimoni di vittoria e di tutte le stelle verificati con il motore.
- [x] Progressi, tentativi e Quaderno salvati nel browser. Sfida libera sbloccabile.

## Comandi
- [x] Tutorial guidato e posa libera.
- [x] Rotazione con maniglia, rotellina, tastiera e gesto a due dita.
- [x] Annulla/ripeti, anteprima in Web Worker, prova a velocità doppia.

## Matematica
- [x] Coordinate, proiezioni, vettori, percentuali, bilancio e punteggio leggibili in partita.
- [x] Grafici di portata, volume e tentativi con numeri del simulatore.
- [x] Risultato, bilancio visivo, schede del Quaderno e modalità insegnante.

## Presentazione e consegna
- [x] Titolo illustrato, sentiero, HUD responsivo, paesaggio a capitoli, audio e celebrazione.
- [x] Workflow GitHub Pages senza build e documentazione.
- [x] Percorso completo simulato attraverso i comandi della vista, inclusi Quaderno, salvataggio e Sfida libera.
- [x] Script Playwright per il percorso e le tre risoluzioni richieste.
- [ ] Eseguire Playwright e ispezionare gli screenshot a 1280×800, 1920×1080 e 390×844. Validare il gesto a due dita, il layout orizzontale e le prestazioni su un dispositivo scolastico.
- [ ] Creare i commit nel repository. L’ambiente nega la scrittura di `.git/index.lock`.
- [ ] Pubblicare l’aggiornamento. Il workflow è pronto per il ramo `main`.

Convalida locale: `npm test` e `npm run analyze`. Il sandbox nega a `npm start` l’apertura del socket locale. Le route HTTP sono state esercitate in simulazione. Playwright non è installato e Chrome non si avvia in questo ambiente.
