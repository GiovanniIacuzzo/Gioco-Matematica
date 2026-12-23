import { Flight, points } from '../web/mission.ts';
import { compileFormula, sampleCurve, joinNearbyCurveEndpoints } from '../web/functions.ts';
import { atlas } from '../web/atlas.ts';
import routes from './routes.json' with { type: 'json' };
import assert from 'node:assert/strict';
const url = new URL('../../../apps/web/public/wasm/marble.js', import.meta.url).href;
assert.equal(atlas.length, 30);
let failed = 0;
for (const [i, m] of atlas.entries()) {
  const curves = joinNearbyCurveEndpoints(
    routes[i].map(([f, l, r], k) => sampleCurve(String(k), compileFormula(f), l, r)),
  );
  assert.ok(curves.length <= m.maxCurves);
  for (const test of [curves, []]) {
    const f = await Flight.create(m, test, url);
    while (f.running) f.step();
    const result = points(f.hit, test.length, m.par);
    if (!test.length) assert.equal(result.total, 0, m.title);
    else if (result.total !== 100 || ((m.portal || m.spring) && !f.used)) {
      console.error(m.title, f.hit, f.stopped, result);
      failed++;
    }
    f.dispose();
  }
}
assert.equal(failed, 0);
console.log('30/30 solutions at 100 points, 30/30 empty boards at 0.');
