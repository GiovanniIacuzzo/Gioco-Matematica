"""Package source only; reject absolute/archive traversal paths by construction."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import argparse

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('output', type=Path, help='Destination ZIP outside the repository')
args = parser.parse_args()
output = args.output.resolve()
if output.is_relative_to(root):
    raise SystemExit('Choose an output path outside the repository.')
excluded = {'node_modules', 'dist', '.git', '__pycache__', 'Google-Locale', '.firebase', 'Hosting-Preview'}
sources = []
for path in sorted(root.rglob('*')):
    relative = path.relative_to(root)
    if (not path.is_file() or path.is_symlink() or relative.parts[0] in {'build', 'results'}
            or any(p in excluded for p in relative.parts)):
        continue
    if path.name.startswith('.env') or path.suffix.lower() in {'.pem','.key','.p12','.pfx'} or path.suffix in {'.pyc', '.log'} or path.name in {'.DS_Store', '.env'}:
        continue
    if relative.parts[:4] == ('apps', 'web', 'public', 'wasm') and path.name != 'README.md':
        continue
    sources.append((path, relative))
output.parent.mkdir(parents=True, exist_ok=True)
with ZipFile(output, 'w', compression=ZIP_DEFLATED) as archive:
    for path, relative in sources:
        archive.write(path, Path('Gioco-Matematica') / relative)
with ZipFile(output) as archive:
    bad = archive.testzip()
    if bad:
        raise SystemExit(f'Corrupt member: {bad}')
print(f'{output.name}: {len(sources)} files, {output.stat().st_size} bytes; CRC verified.')
