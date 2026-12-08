# Stato effettivo

| Area | Stato |
|---|---|
| Raccolta | Menu iniziale, nickname squadra e sessione condivisa con ID indipendente; catalogo `ruscello` e `marble-star-challenge` |
| Risultati | Schema v2 per entrambe le partecipazioni, tentativi per livello, migliore valido e totale 0–600; schema Ruscello v1 ancora accettato senza riscrivere i vecchi JSON |
| Finalizzazione | Partecipazione a un gioco conclusa quando tutti i suoi livelli hanno un tentativo valido; sessione squadra finalizzata soltanto dal comando esplicito |
| Salvataggio | localStorage/sessionStorage e invio ritentabile; servizio loopback valida sessione v2 e scrive JSON atomico sotto `results/`; risultati reali esclusi da Git |
| Ruscello | Gameplay, livelli, punteggio e renderer preservati; aggiunte soltanto integrazione menu e registrazione nella sessione condivisa |
| Marble fisica | Core C++20 indipendente, disco traslante, gravità, collisioni finite con segmenti, stelle swept, passo 1/240 s con sottopassi legati allo spostamento; C ABI e Wasm separati |
| Marble funzioni | Parser esplicito senza eval, famiglie lineare/parabola/seno, intervalli chiusi, preview adattiva con errore stimato ≤0,002 m e limite 4096 segmenti |
| Marble livelli | Tre configurazioni con ostacoli fissi e tre percorsi di riferimento verificati dal test nativo; soluzioni, modello e limiti in `docs/game/marble-star-challenge.md` |
| Verifiche locali | Typecheck e build web riusciti; validazione contenuti 3/3; 25 test Node pass, 4 HTTP saltati per `EPERM` del sandbox; CTest 4/4 |
| Rendering Marble | Corretto l'origine Y del canvas; pixel test di curve, stella, pallina, griglia, assi e clip in Chromium/WebKit; tre livelli, resize e DPR 2 controllati in Chrome CI |
| Verifiche Wasm/browser | CI verde su `af64cedb606d7d93ce1a89555f9a5db5421ca3ac` (run 45, retry riuscito); Emscripten 4.0.10, confronto nativo/Wasm, Chromium 159, WebKit 27.2 e PWA/offline |
| Limiti scientifici Marble | Nessuna rotazione, spin, attrito persistente, corpi multipli, ostacoli mobili, pareti di bordo o risolutore esatto per contatti simultanei; collisioni d'intersezione sequenziali e deterministiche |

Il riferimento pubblicato prima di questa iterazione è `da052ca72c6be38db0749504477205ed33a48bae`. Run CI verde [48144595127](https://github.com/GiovanniIacuzzo/Gioco-Matematica/actions/runs/48144595127) sul commit indicato. Safari reale macOS e valutazione visiva umana non eseguiti.
