# Compilazione

C++20, CMake >=3.24, Make per i preset Unix. La prima build non scarica dipendenze.
Configurazione manuale portabile:

```sh
cmake -S . -B build/manual -DCMAKE_BUILD_TYPE=Debug
cmake --build build/manual --config Debug
ctest --test-dir build/manual -C Debug --output-on-failure
```

Il solutore usa la libreria standard C++.
Gli strumenti Python richiedono `python3 -m pip install -r tools/requirements.txt`.
Il progetto web usa `npm ci`; non sostituire automaticamente le versioni nel lockfile.
Build native-debug e native-release condividono il codice; native-asan aggiunge controlli
memoria con compilatori compatibili. Il codice non imposta fast-math.
