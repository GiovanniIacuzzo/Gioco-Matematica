# Struttura e responsabilità

Il browser apre `apps/web/index.html`. Il modulo `apps/web/src/app/bootstrap.ts` mostra il menu e importa dinamicamente il gioco selezionato. I giochi leggono i dati di squadra da `shared/session.ts` e non si importano fra loro.

| Percorso | Responsabilità |
|---|---|
| `apps/web/` | Menu, avvio, configurazione Vite, cache e risorse pubbliche |
| `shared/` | Catalogo, sessione di squadra e registrazione offline |
| [games/marble](../../games/marble/README.md) | Marble Star Challenge |
| [games/interpolation](../../games/interpolation/README.md) | Curve Architect, con il motore fisico di Marble |
| `shared/sprint.ts` | Profili del torneo, selezione delle prove e indicazioni sul tempo |
| [games/chess](../../games/chess/README.md) | Scacco Tattico, motore e grafica SVG |
| `tools/build/` | Avvio dei processi e copia dei moduli compilati |
| `tools/results/` | Verifica e salvataggio dei risultati |
| `tests/` | Contratti comuni, prove di integrazione e browser |
| `assets/` | Inventario delle risorse grafiche |

La build web usa il target `marble_wasm` per Marble e Curve. Scacco Tattico usa TypeScript e SVG. I risultati storici rimangono leggibili dal servizio locale.

Il torneo usa il formato ufficiale v3. Ogni gioco offre cinque prove da 100 punti. Il risultato su 100 è la media dei quindici migliori punteggi per prova (cinque in modalità solo Marble), con zero per le prove mancanti. I dati di allenamento restano separati.
