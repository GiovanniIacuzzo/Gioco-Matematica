import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('source archive keeps build tools and excludes generated wasm and builds', () => {
  assert.match(readFileSync('tools/package_source.py','utf8'),/['\"]results['\"]/);
  const dir = mkdtempSync(join(tmpdir(), 'ruscello-package-'));
  try {
    const archive = join(dir, 'source.zip');
    execFileSync('python3', ['tools/package_source.py', archive]);
    const listing = execFileSync('python3', ['-c',
      'import sys, zipfile; print("\\n".join(zipfile.ZipFile(sys.argv[1]).namelist()))', archive],
      {encoding: 'utf8'}).trim().split('\n');
    assert.ok(listing.includes("Gioco-Matematica/tools/results/service.mjs"));
    assert.ok(!listing.some(path => path.startsWith("Gioco-Matematica/results/")));
    for (const file of ['copy_wasm.py', 'copy_marble_wasm.py', 'game.mjs'])
      assert.ok(listing.includes(`Gioco-Matematica/tools/build/${file}`), file);
    assert.ok(!listing.some(path => /^Gioco-Matematica\/(?:build|node_modules)\//.test(path)));
    assert.ok(!listing.some(path => /^Gioco-Matematica\/apps\/web\/public\/wasm\/ruscello\./.test(path)));
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('Wasm copy validates the pair before changing the destination', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ruscello-copy-'));
  try {
    const tools = join(dir, 'tools/build');
    const source = join(dir, 'build/wasm/games/ruscello/bindings/wasm');
    const destination = join(dir, 'apps/web/public/wasm');
    mkdirSync(tools, {recursive: true});
    mkdirSync(source, {recursive: true});
    const script = join(tools, 'copy_wasm.py');
    copyFileSync('tools/build/copy_wasm.py', script);
    writeFileSync(join(source, 'ruscello.js'), 'fixture JS');
    assert.throws(() => execFileSync('python3', [script], {stdio: 'pipe'}), /ruscello\.wasm/);
    writeFileSync(join(source, 'ruscello.wasm'), 'fixture Wasm');
    execFileSync('python3', [script]);
    assert.equal(readFileSync(join(destination, 'ruscello.js'), 'utf8'), 'fixture JS');
    assert.equal(readFileSync(join(destination, 'ruscello.wasm'), 'utf8'), 'fixture Wasm');
    rmSync(join(source, 'ruscello.wasm'));
    writeFileSync(join(source, 'ruscello.js'), 'new incomplete build');
    assert.throws(() => execFileSync('python3', [script], {stdio: 'pipe'}), /ruscello\.wasm/);
    assert.equal(readFileSync(join(destination, 'ruscello.js'), 'utf8'), 'fixture JS');
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('Marble Wasm copy validates its independent module before copying',()=>{
  const dir=mkdtempSync(join(tmpdir(),'marble-copy-'));
  try{
    const tools=join(dir,'tools/build'),source=join(dir,'build/wasm/games/marble/wasm'),destination=join(dir,'apps/web/public/wasm');
    mkdirSync(tools,{recursive:true});mkdirSync(source,{recursive:true});
    const script=join(tools,'copy_marble_wasm.py');copyFileSync('tools/build/copy_marble_wasm.py',script);
    writeFileSync(join(source,'marble.js'),'marble fixture JS');
    assert.throws(()=>execFileSync('python3',[script],{stdio:'pipe'}),/marble\.wasm/);
    writeFileSync(join(source,'marble.wasm'),'marble fixture Wasm');execFileSync('python3',[script]);
    assert.equal(readFileSync(join(destination,'marble.js'),'utf8'),'marble fixture JS');
    assert.equal(readFileSync(join(destination,'marble.wasm'),'utf8'),'marble fixture Wasm');
  }finally{rmSync(dir,{recursive:true,force:true});}
});
