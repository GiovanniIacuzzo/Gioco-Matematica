# Revisione delle dipendenze

CMake e CTest compilano foundation, simulation, MAC, operatori,
trasferimento particellare e pressione. La lamina è inclusa da MAC.
Rimossi i file senza implementazione nelle cartelle geometry,
free_surface, diagnostics, measurements e time, e la coppia boundary
segnaposto. I rispettivi calcoli restano nei moduli attivi. Rimossa
l'opzione Eigen anticipatoria: il solutore CG usa l'implementazione
interna e la libreria standard.

Vite e il Worker importano grafica, input, controllo partita e audio.
L'artwork Canvas è attivo. I PNG delle icone sono copiati da public,
referenziati dal manifest PWA e generabili dallo script Python in
assets/source/ui. Il manifest delle risorse documenta entrambe le
coppie. Rimosse le cartelle preparatorie senza risorse e lo script
che controllava soltanto la vecchia lista vuota.

Il Worker carica dinamicamente il wrapper Wasm e il binario abbinato.
Sono mantenuti toolchain, copia del binario, service worker, fixture di
partita, CLI nativa, contratti C/Wasm e verifiche su GitHub Actions.
Rimosso il benchmark che terminava senza eseguire il solutore.
Le misure sono accessibili con la CLI e lo script di integrazione.
I JSON dei livelli sono usati sia dal gioco sia dal collaudo; riferimenti
scientifici, materiale e dizionario di riferimento restano documenti.
