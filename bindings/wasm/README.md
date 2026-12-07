# Compilazione WebAssembly

Installare e attivare Emscripten SDK nell'ambiente locale. La toolchain non è inclusa.

```sh
emcmake cmake -S . -B build/wasm -DCMAKE_BUILD_TYPE=Release -DRUSCELLO_BUILD_TESTS=OFF
cmake --build build/wasm
python3 tools/build/copy_wasm.py
npm run dev
```

Il pulsante «Verifica collegamento C++» carica il modulo nel Worker e interroga le capacità.
Anche con il modulo compilato il solutore restituisce NOT_IMPLEMENTED.
Non usare pthreads o fast-math in questo primo profilo. La memoria WebAssembly32 usa
puntatori a 32 bit. Le viste sulla memoria vanno riacquisite dopo chiamate che possono
farla crescere. Stato della verifica di questa toolchain: docs/DELIVERY_CHECKS.md.
