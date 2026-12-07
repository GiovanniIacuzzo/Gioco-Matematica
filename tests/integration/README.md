# Integrazione

Costruire il core con il preset native-release ed eseguire
`node --experimental-strip-types tests/integration/level.mjs`.
La prova usa le stesse regioni e regole del livello web. Passare `--wasm`
dopo aver generato il modulo Emscripten per confrontare le aree passo per passo.
