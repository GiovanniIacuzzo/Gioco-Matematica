# Strategia dei controlli

- `core-contract` e `c-api-contract` verificano ciclo di vita, argomenti, maschere,
  accesso ai buffer e monotonia del tempo. Il preset native-asan aggiunge ASan/UBSan.
- `core-numerical` separa operatori, proiezione, equilibrio e rilascio.
- `npm test` controlla il contenuto v2 e le transizioni delle regole TypeScript.
- `tests/integration/level.mjs` applica le stesse regole su misure regionali
  prodotte dal core nativo passo per passo. Con `--wasm` confronta le due build.
- `tests/e2e/browser.mjs` richiede il binario Wasm e Chrome. Verifica
  l'interazione e misura calcolo, copie, round trip e disegno separatamente.
