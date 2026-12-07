"""Validate level structure and grid bounds."""
from pathlib import Path
import json
from jsonschema import Draft202012Validator
ROOT = Path(__file__).resolve().parents[2]
schema = json.loads((ROOT / 'schemas/level.schema.json').read_text())
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
for path in sorted((ROOT / 'content/levels').glob('*.json')):
    level = json.loads(path.read_text())
    validator.validate(level)
    nx, ny = level['domain']['nx'], level['domain']['ny']
    regions = level['terrain'] + [level[key] for key in ('diggable', 'dam', 'initialWater')]
    regions += [item['region'] for item in level['collectibles']] + [level['target']['region']]
    for left, bottom, right, top in regions:
        if not (0 <= left < right <= nx and 0 <= bottom < top <= ny):
            raise ValueError(f'{path.name}: rectangle outside domain or empty')
    print(f'Valid level: {path.name}')
