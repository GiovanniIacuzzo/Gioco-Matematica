"""Validate level structure and grid bounds."""
from pathlib import Path
import json
from jsonschema import Draft202012Validator
ROOT = Path(__file__).resolve().parents[2]
schema = json.loads((ROOT / 'games/ruscello/schemas/level.schema.json').read_text())
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
for path in sorted((ROOT / 'games/ruscello/content/levels').glob('*.json')):
    level = json.loads(path.read_text())
    validator.validate(level)
    nx, ny = level['domain']['nx'], level['domain']['ny']
    regions = level['terrain'] + [level[key] for key in ('diggable', 'dam', 'initialWater')]
    regions += [item['region'] for item in level['collectibles']] + [level['target']['region']]
    for left, bottom, right, top in regions:
        if not (0 <= left < right <= nx and 0 <= bottom < top <= ny):
            raise ValueError(f'{path.name}: rectangle outside domain or empty')
    fixed = set()
    for left,bottom,right,top in level['terrain']:
        for y in range(bottom,top):
            for x in range(left,right): fixed.add((x,y))
    ids = []
    swept = {}
    for obstacle in level['movingObstacles']:
        oid,row,left,width,travel = (obstacle[k] for k in ('id','row','left','width','travel'))
        if (row <= 1 or row >= ny-1 or left <= 0 or
            left + travel + width >= nx-1 or obstacle['phaseSteps'] >= 2*travel or
            obstacle['interval'] < 1/120):
            raise ValueError(f'{path.name}: invalid moving obstacle trajectory')
        ids.append(oid)
        interval = (left,left+travel+width)
        if any(fixed_cell in fixed for x in range(interval[0],interval[1])
               for fixed_cell in ((x,row-1),(x,row))):
            raise ValueError(f'{path.name}: moving obstacle crosses fixed terrain')
        previous = swept.get(row)
        if previous and interval[0] < previous[1] and previous[0] < interval[1]:
            raise ValueError(f'{path.name}: moving obstacles overlap on row {row}')
        swept[row] = interval
    if ids != sorted(set(ids)):
        raise ValueError(f'{path.name}: moving obstacle IDs must be unique and increasing')
    print(f'Valid level: {path.name}')
