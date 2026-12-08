# Misure riproducibili

Configura e compila con il preset native-release, quindi esegui
`node --experimental-strip-types tests/integration/level.mjs`.
La CLI misura il tempo dei passi senza rendering; la suite include
il confronto con e senza lamina e il caso di scavo a flusso avviato.
Con `--wasm` confronta anche le misure del modulo WebAssembly.

Le prove browser registrano separatamente fisica, copie, attesa dei
messaggi e Canvas. I campioni con configurazione e limiti sono in
[Controlli della consegna](../docs/DELIVERY_CHECKS.md).
