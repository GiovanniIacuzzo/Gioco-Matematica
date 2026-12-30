import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import test from 'node:test';
import { parse } from 'es-module-lexer/js';
function dependencies(source) {
  return parse(source)[0]
    .map((entry) => entry.specifier)
    .filter((name) => typeof name === 'string');
}
test('module checks include TypeScript types, re-exports and lazy imports', () => {
  assert.deepEqual(
    dependencies("import type { Foo } from './a'; export * from './b'; import('./c'); // import './ignored'"),
    ['./a', './b', './c'],
  );
});

test('game imports stay within their own module or shared services', () => {
  for (const game of ['marble', 'interpolation', 'chess']) {
    const root = resolve('games', game);
    const allowed = [root, resolve('shared')];
    for (const name of readdirSync(root, { recursive: true })) {
      if (!name.endsWith('.ts') && !(game === 'chess' && name.endsWith('.mjs'))) continue;
      const file = join(root, name);
      for (const fileName of dependencies(readFileSync(file, 'utf8'))) {
        if (!fileName.startsWith('.')) continue;
        const target = resolve(file, '..', fileName);
        assert.ok(
          allowed.some((dir) => target.startsWith(dir + sep)),
          `${relative('.', file)} imports ${fileName} outside its module`,
        );
      }
    }
  }
});
