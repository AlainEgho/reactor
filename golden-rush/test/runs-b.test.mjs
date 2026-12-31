import test from 'node:test';
import assert from 'node:assert/strict';
import { drive } from './runs.mjs';
import { Run } from '../src/run.js';
import { Traffic } from '../src/traffic.js';
import { dice } from '../src/paths.js';
test('the same seed gives the same run', () => { const a = drive(4, { limit: 60 }), b = drive(4, { limit: 60 }); assert.equal(a.points, b.points); assert.ok(!a.bad); });
test('it gets harder with distance', () => {
  assert.ok(new Run({ far: 20000 }).level > .85); assert.equal(new Run().level, 0); const n = level => { const T = new Traffic({ level, rand: dice(5) }); T.fill(0, 30, { first: true }); return T.cars.length; }; assert.ok(n(1) > n(0) * 1.25);
  const all = [5, 6].map(s => drive(s, { far: 20000 })); console.log('   late in a run: ' + all.map(r => `${Math.round(r.far)} m ${r.state}`).join(', ')); assert.ok(all.every(r => !r.bad));
});
