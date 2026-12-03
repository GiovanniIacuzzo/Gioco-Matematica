# Regressioni controllate nella valle

- Le azioni e il tempo di gioco sono separati dal risolutore. Posare un tronco cambia solo le aperture delle facce. Il bilancio resta conservato.
- Aprire la lente sospende gli avanzamenti della partita. L’acqua fantasma non scrive campi nel Worker della Realtà.
- Cambiare luogo chiude il Worker e interrompe clock, replay e fantasma. Il primo fotogramma usa lo stato iniziale del luogo.
- Gli esiti vengono confrontati con una traccia riproducibile, incluso il replay della sconfitta. I grafici mostrano il livello ai punti in cui sono posate le aste.
- I testi e i controlli principali funzionano a 390 px. La vista adotta un’inclinazione più alta sui telefoni e usa una planimetria se WebGL2 è assente.

## Collaudo della valle in tempo reale

- Il tempo avanza nel Worker con ×1, ×2 e ×4. Pausa e ripresa non creano due orologi. Il test misura tempo reale e simulato e verifica che la pausa fermi il contatore.
- Le prove spaziali chiudono il loro Worker quando cambi vista. Uscire durante un calcolo o a metà turno non riapre il dialogo di risultato.
- La paratoia risponde a un tocco sul plastico e mantiene il pulsante come alternativa. Il ritardo è visibile sul pulsante durante il movimento.
- Il Quaderno conserva il calcolo e il grafico dopo il ricaricamento. Il ripristino di un luogo rimuove la relativa scheda. Il collaudo prova PIN errato e corretto, sblocco, passo singolo e rotazione dello schermo.
- La sola build che ha superato lint, test nativi e WASM, strategie, Playwright e controllo dell’orologio viene passata a Pages.
