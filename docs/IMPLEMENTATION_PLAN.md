# Piano di implementazione

| Attività | Criterio di accettazione | Stato |
|---|---|---|
| Ricostruire dipendenze e stato Git | Verificare CMake, import, worker, contenuti, test e CI prima della pulizia; preservare il lavoro | Completato. Motivazioni in `architecture/dependency-review.md` |
| Ridurre duplicazioni e segnaposto | Conservare i moduli attivi, rimuovere soltanto i file inerti e documentare le risorse originali | Completato nel commit `9024a9e` remoto |
| Separare le responsabilità frontend | Nickname, archivio, navigazione, input, vista e sessione con test di contratto | Completato |
| Identità e risultati locali | Nickname Unicode facoltativo, preferenze, archivio versionato idempotente, classifiche per livello/regole, cancellazione esplicita | Completato e testato in Node e produzione browser |
| Scavo in simulazione | Lotto atomico al confine del passo, soli terreni editabili, continuità del tratto, bilancio del liquido e invalidazione della quiete | Completato in core C, nativo, Wasm e Worker |
| Suono | Sintesi originale, guadagno smussato in base alla velocità, feedback, volume/mute e rilascio risorse | Implementato; grafo osservato nel browser. Ascolto qualitativo umano ancora da fare |
| PWA, aggiornamento e compatibilità | Offline da cache di produzione, rifiuto di coppie JS/Wasm miste, update e Chromium/WebKit | Il run 480657 ha rivelato due fragilità nei test browser, corrette sul commit `905c532`; verifica in corso |
| Consegna verificata | Native release/sanitizer, tredici casi nativo/Wasm, test frontend, contenuti, audit e browser sulla stessa revisione | Tutto tranne il run completo Chromium/WebKit sul commit `905c532`; esiti in `DELIVERY_CHECKS.md` |

## Criteri mantenuti

- Il core C++20 resta autonomo dal browser e autorevole per solidi, fluido,
  misure e raccolta. TypeScript coordina regole e presentazione.
- Lo scavo rimuove soltanto celle autorizzate e si applica prima di un passo.
  Il renderer attende la geometria confermata dal core.
- La quiete considera velocità dei marcatori, persistenza simulata, coda
  di input e ostacoli periodici. Scavo e conclusione manuale sono ordinati
  nel Worker per sessione.
- Nessun errore numerico o abbandono è registrato come risultato valido.
- I dati dei giocatori restano nel browser e non sono versionati.

## Prossimo passo

Leggere il risultato del workflow [48066470289](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48066470289).
Se passa, completare il report, verificare il commit documentale su `main`
e annotare i limiti manuali. Se fallisce, usare i log del job per correggere
la causa e rilanciare prima della consegna. Safari reale, ascolto su
altoparlanti e prova su telefono restano verifiche sul dispositivo.
