# Confronto tra esecuzione nativa e WebAssembly

Con gli [strumenti del progetto](../../README.md#avvio-locale) attivi, esegui dalla radice

```bash
npm run build:wasm
cmake --preset native-release
cmake --build --preset native-release
ctest --preset native-release
node tests/integration/marble-wasm.mjs
```

Il confronto verifica lo stato dopo 60 passi e l’esito delle tre piste del tutorial.
Le differenze finali di tempo e posizione sono misure diagnostiche.
