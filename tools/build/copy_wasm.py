"""Install generated Wasm and ES module in the web public directory."""
from pathlib import Path
from shutil import copy2

root = Path(__file__).resolve().parents[2]
for name in ('ruscello.js', 'ruscello.wasm'):
    copy2(root / 'build/wasm/bindings/wasm' / name, root / 'apps/web/public/wasm' / name)
