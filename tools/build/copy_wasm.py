"""Install the complete Emscripten module and binary in the web public directory."""
from pathlib import Path
from shutil import copy2
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[2]
source = root / 'build/wasm/games/ruscello/bindings/wasm'
destination = root / 'apps/web/public/wasm'
names = ('ruscello.js', 'ruscello.wasm')
missing = [str(source / name) for name in names
           if not (source / name).is_file() or (source / name).stat().st_size == 0]
if missing:
    raise SystemExit('Artefatti Wasm mancanti o vuoti: ' + ', '.join(missing))

destination.mkdir(parents=True, exist_ok=True)
with TemporaryDirectory(dir=destination) as staging:
    for name in names:
        copy2(source / name, Path(staging) / name)
    for name in names:
        (Path(staging) / name).replace(destination / name)
