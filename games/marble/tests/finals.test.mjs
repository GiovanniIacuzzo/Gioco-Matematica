import test from 'node:test';
import assert from 'node:assert/strict';
import { Flight, points } from '../web/mission.ts';
import { compileFormula, sampleCurve, joinNearbyCurveEndpoints } from '../web/functions.ts';
import { atlas } from '../web/atlas.ts';
import { tournamentMission } from '../web/finals.ts';
import routes from './routes.json' with { type: 'json' };
const url = new URL('../../../apps/web/public/wasm/marble.js', import.meta.url).href;
test('Every competition track has a reachable additional star and a full-score route', async () => {
  for (const [i, m] of atlas.entries()) {
    const t = tournamentMission(m);
    assert.equal(t.stars.length, m.stars.length + 1);
    const curves = joinNearbyCurveEndpoints(
      routes[i].map(([f, l, r], k) => sampleCurve(String(k), compileFormula(f), l, r)),
    );
    const f = await Flight.create(t, curves, url);
    try {
      while (f.running) f.step();
      assert.equal(points(f.hit, curves.length, t.par).total, 100, m.id + ' ' + f.hit);
    } finally {
      f.dispose();
    }
  }
});
