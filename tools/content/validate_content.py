"""Validate the versioned draft schema, not scientific correctness or playability."""
from pathlib import Path
import json
from jsonschema import Draft202012Validator
ROOT = Path(__file__).resolve().parents[2]
schema = json.loads((ROOT / 'schemas/level.schema.json').read_text())
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
for path in sorted((ROOT / 'content/levels').glob('*.json')):
    validator.validate(json.loads(path.read_text()))
    print(f'Valid draft: {path.name}')
