import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('source archive keeps build tools and excludes generated wasm and builds', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ruscello-package-'));
  try {
    const archive = join(dir, 'source.zip');
    execFileSync('python3', ['tools/package_source.py', archive]);
    const listing = execFileSync('python3', ['-c',
      'import sys, zipfile; print("\\n".join(zipfile.ZipFile(sys.argv[1]).namelist()))', archive],
      {encoding: 'utf8'}).trim().split('\n');
    for (const file of ['copy_wasm.py', 'game.mjs'])
      assert.ok(listing.includes(`ruscello/tools/build/${file}`), file);
    assert.ok(!listing.some(path => /^ruscello\/(?:build|node_modules)\//.test(path)));
    assert.ok(!listing.some(path => /^ruscello\/apps\/web\/public\/wasm\/ruscello\./.test(path)));
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
