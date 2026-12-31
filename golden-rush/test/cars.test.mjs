// Every vehicle is built from its recipe and measured against the numbers the game collides with.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, NAMES } from '../src/kinds.js';
import { makeCar, makeWheel, makeExtra, STYLES, EXTRAS, COLOURS } from '../src/cars.js';

const bad = g => { for (const [n, a] of Object.entries(g.attributes)) for (const v of a.array) if (!Number.isFinite(v)) return n; return null; };
const size = g => { g.computeBoundingBox(); const b = g.boundingBox; return { len: b.max.z - b.min.z, wid: b.max.x - b.min.x, hgt: b.max.y, low: b.min.y, mid: (b.max.z + b.min.z) / 2 }; };

for (const kind of NAMES) test(`vehicle: ${kind} has its stated size, wheels and colours`, () => {
  const K = KINDS[kind], near = makeCar(kind), far = makeCar(kind, true), nose = Math.min(...near.wheels.map(w => w[1] - w[2])), tail = Math.max(...near.wheels.map(w => w[1] + w[2])); // a motorbike's wheels are its ends
  for (const [name, c] of [['near', near], ['far', far]]) {
    assert.equal(bad(c.geometry), null, `${name}: broken number`); const s = size(c.geometry), b = c.geometry.boundingBox, z0 = Math.min(b.min.z, nose), z1 = Math.max(b.max.z, tail), near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${name} ${what}: built ${a.toFixed(2)}, stated ${b}`);
    near(z1 - z0, K.len, .3, 'length'); near(s.hgt, K.hgt, .16, 'height'); near((z0 + z1) / 2, 0, .15, 'middle'); assert.ok(s.low > -.08, `${name}: under the road ${s.low}`); // the dark disc behind a wheel dips a little into the asphalt
    assert.ok(s.wid >= K.wid - .15 && s.wid <= K.wid + .55, `${name} width with mirrors: built ${s.wid.toFixed(2)}, stated ${K.wid}`);
  }
  const count = c => (c.geometry.index?.count ?? c.geometry.attributes.position.count) / 3; assert.ok(count(far) < count(near), 'the far model is simpler');
  assert.ok(near.wheels.length >= (kind === 'bike' ? 2 : 4)); assert.ok(near.wheels.some(w => w[5]), 'something steers');
  for (const [x, z, r, , style] of near.wheels) { assert.ok(STYLES.includes(style)); assert.ok(r > .25 && r < .6); assert.ok(Math.abs(x) <= K.wid / 2 && Math.abs(z) + r <= K.len / 2 + .05, `wheel inside the body ${x} ${z}`); }
  assert.ok(COLOURS[kind]?.length && COLOURS[kind].every(c => /^#[0-9a-f]{6}$/i.test(c)));
});
test('wheels and roof loads build', () => {
  for (const s of STYLES) for (const far of [false, true]) { const g = makeWheel(s, far), b = size(g); assert.equal(bad(g), null); assert.ok(Math.abs(b.len - 2) < .1 && b.wid < 1.25, `${s} ${b.len} ${b.wid}`); }
  for (const w of new Set(Object.values(EXTRAS).flat().map(e => e[0]))) assert.equal(bad(makeExtra(w)), null);
});
