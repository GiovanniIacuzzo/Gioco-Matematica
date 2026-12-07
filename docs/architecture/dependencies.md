# Dipendenze consentite

| Componente | Può dipendere da | Non può dipendere da |
|---|---|---|
| core | libreria standard, algebra lineare interna | browser, asset, punteggi |
| bindings C | core | interfaccia web |
| bindings Wasm | bindings C, Emscripten | renderer |
| sim-cli | core | browser |
| game | misure fisiche pubbliche, contenuti | matrici interne del solutore |
| rendering | istantanee e asset | modifica dello stato fisico |

Il core è l'unico proprietario della geometria fisica. Il gioco decide se uno scavo
è consentito; il core applica la geometria. Il renderer disegna lo stato restituito.
