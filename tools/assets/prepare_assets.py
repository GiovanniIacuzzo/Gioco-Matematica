"""Validate asset inventory only; no image conversion is implemented yet."""
from pathlib import Path
import json
ROOT = Path(__file__).resolve().parents[2]
manifest = json.loads((ROOT / 'assets/manifests/assets.json').read_text())
if manifest != {'schemaVersion': 1, 'assets': []}:
    raise SystemExit('Asset processing is not implemented. Define and validate the full manifest schema first.')
print('Empty asset inventory confirmed. No assets generated.')
