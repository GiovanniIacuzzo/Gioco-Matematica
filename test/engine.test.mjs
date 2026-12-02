import assert from "node:assert/strict";
import test from "node:test";
import { faceOpening } from "../src/core/geometry.mjs";
import { createGame } from "../src/core/game.mjs";
import { compileLevel } from "../src/core/level.mjs";
import { createSimulation, runSimulation } from "../src/core/simulation.mjs";
import { firstLevel } from "../src/levels/first.mjs";

const level = compileLevel(firstLevel);
const log = (x, y, angle = Math.PI / 2) => ({ ...level.log, x, y, angle });
const near = log(340, 258);
const intake = log(505, 150);

test("Il terreno è compilato in celle, con quote e facce isolate dalla definizione", () => {
  const definition = structuredClone(firstLevel);
  const compiled = compileLevel(definition);
  const { grid } = compiled;
  assert.equal(grid.bed.length, grid.cols * grid.rows);
  assert.ok(grid.bed.includes(null));
  assert.ok(grid.bed.some(Number.isFinite));
  assert.ok(grid.faces.every(({ from, to }) => grid.bed[from] !== null && grid.bed[to] !== null));
  definition.terrain[0].from.bed = -100;
  assert.deepEqual(grid, level.grid);
  definition.source.x = -1;
  assert.throws(() => compileLevel(definition), RangeError);
});

test("Ogni disposizione conserva 240 unità e calcola il punteggio dai volumi", () => {
  for (const placement of [[], [near], [intake], [near, intake], [log(340, 258, 0)]]) {
    const simulation = createSimulation(level, placement);
    let lastCaptured = 0;
    while (simulation.advance()) {
      const state = simulation.snapshot();
      const [nearMill, farMill] = state.mills;
      const [capture] = state.enemies;
      assert.ok(Math.abs(state.balanceError) < 1e-9);
      assert.ok(state.spatial.depth.every((depth) => Number.isFinite(depth) && depth >= 0));
      assert.ok(state.spatial.flowX.every(Number.isFinite) && state.spatial.flowY.every(Number.isFinite));
      const captureDelta = capture.volume - lastCaptured;
      assert.ok(captureDelta >= 0 && captureDelta <= 6 * level.step + 1e-12);
      lastCaptured = capture.volume;
      assert.equal(state.score, nearMill.volume + 3 * farMill.volume - capture.volume);
    }
    const result = simulation.snapshot();
    assert.equal(result.time, 12);
    assert.equal(result.injected, 240);
    assert.equal(result.done, true);
    assert.equal(simulation.advance(), false);
    assert.deepEqual(simulation.snapshot(), result);
  }
});

test("Lo spostamento continuo, la rotazione e le dimensioni cambiano il flusso", () => {
  const baseline = runSimulation(level);
  const across = runSimulation(level, [near]);
  const along = runSimulation(level, [log(340, 258, 0)]);
  const shifted = runSimulation(level, [log(340.2, 258.35)]);
  const shorter = runSimulation(level, [{ ...near, length: 32 }]);
  const diverted = runSimulation(level, [intake]);

  assert.ok(baseline.mills[0].volume > 50);
  assert.ok(along.mills[0].volume > across.mills[0].volume + 30);
  assert.ok(shorter.mills[0].volume > across.mills[0].volume + 5);
  assert.ok(diverted.enemies[0].volume < baseline.enemies[0].volume / 4);
  assert.ok(diverted.mills[1].volume > baseline.mills[1].volume);
  const changed = (a, b) => a.some((value, i) => Math.abs(value - b[i]) > 1e-8);
  assert.ok(changed(across.spatial.depth, shifted.spatial.depth));
  assert.ok(changed(across.spatial.flowX, shifted.spatial.flowX));
  assert.ok(changed(across.spatial.flowY, along.spatial.flowY));
  const result = runSimulation(level, [near, intake]);
  assert.deepEqual(result, runSimulation(level, [near, intake]));
  assert.deepEqual(result, runSimulation(level, [intake, near]));
  assert.deepEqual(baseline, runSimulation(level, [log(750, 222)]));
});

test("I rettangoli fuori mappa, sovrapposti o non finiti vengono rifiutati", () => {
  for (const placement of [[log(20, 20)], [log(20, 200, 0)], [log(NaN, 200)], [log(100, 100, Infinity)],
    [{ ...near, width: 0 }], [near, { ...near, x: 345 }], [near, intake, log(750, 222)]]) {
    assert.throws(() => createSimulation(level, placement), RangeError);
  }

  const game = createGame(level);
  assert.equal(game.addLog(340.2, 258.35), "");
  assert.equal(game.addLog(505, 150), "");
  assert.match(game.addLog(750, 222), /già usato/);
  const previous = game.placement();
  assert.match(game.moveLog(0, 505, 150), /sovrapporsi/);
  assert.match(game.moveLog(0, 340, 15), /dentro la mappa/);
  assert.match(game.rotateLog(0, NaN), /non valida/);
  assert.deepEqual(game.placement(), previous);
  assert.equal(game.moveLog(0, 23.5, 200.6), "");
  assert.match(game.rotateLog(0, 0), /dentro la mappa/);
  assert.equal(game.placement()[0].angle, Math.PI / 2);
  assert.equal(game.removeLog(0), "");
  assert.deepEqual(game.placement(), [intake]);
});

test("Due tronchi a contatto coprono una sola volta la parte comune di una faccia", () => {
  const face = { x: 100, y: 100, dx: 0, dy: 10 };
  const left = { ...log(95, 105, 0), length: 10, width: 4 };
  const right = { ...left, x: 105 };
  assert.ok(Math.abs(faceOpening([left, right], face) - 0.6) < 1e-12);
  assert.doesNotThrow(() => createSimulation(level, [left, right]));
});

test("La prova blocca gli interventi, riparte asciutta e il reset conserva i tronchi", () => {
  const game = createGame(level);
  assert.equal(game.addLog(near.x, near.y), "");
  assert.equal(game.rotateLog(0, 0), "");
  const placement = game.placement();
  placement[0].x = -1;
  assert.equal(game.placement()[0].x, near.x);
  game.start();
  assert.equal(game.result().injected, 0);
  game.advance();
  game.start();
  assert.equal(game.result().injected, level.step * level.source.rate);
  for (const error of [game.addLog(505, 150), game.moveLog(0, 200, 220), game.rotateLog(0, 1), game.removeLog(0)]) {
    assert.match(error, /in corso/);
  }
  for (let i = 1; i < level.steps; i += 1) game.advance();
  assert.equal(game.phase(), "finished");
  assert.deepEqual(game.result(), game.preview());
  game.start();
  assert.equal(game.result().injected, 0);
  game.reset();
  assert.equal(game.phase(), "planning");
  assert.equal(game.result(), null);
  assert.deepEqual(game.placement(), [log(340, 258, 0)]);
});
