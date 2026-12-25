#!/usr/bin/env bash
# Run from the repository root with Node 24 and Emscripten active.
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v emcmake >/dev/null || ! command -v node >/dev/null; then
  echo 'Attiva Emscripten e Node 24 prima di avviare il collaudo.' >&2
  exit 1
fi
if [[ "$(node -p 'process.versions.node.split(".")[0]')" != 24 ]]; then
  echo 'Serve Node 24. Esegui nvm use dalla radice.' >&2
  exit 1
fi
npm ci
npm run build:wasm
npm test
VITE_STATIC_DEMO=1 npm run build
echo "Apri http://127.0.0.1:8181/ in una finestra privata. Ctrl+C arresta il server."
exec python3 -m http.server 8181 --bind 127.0.0.1 --directory apps/web/dist
