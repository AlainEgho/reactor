import test from 'node:test';
import assert from 'node:assert/strict';
import { surfaces, tiled, layers, cells, LAYER } from '../src/maps.js';
test('noise stays within 0..1 and joins up at the edges', () => { for (const f of [tiled(6, 9, 3), layers(4, 4, 5, 4)]) for (let i = 0; i < 40; i++) { const t = i / 40, v = f(t, .3); assert.ok(v >= 0 && v <= 1); assert.ok(Math.abs(f(0, t) - f(1, t)) < 1e-6 && Math.abs(f(t, 0) - f(t, 1)) < 1e-6); } const c = cells(8, 3); for (let i = 0; i < 20; i++) assert.ok(Math.abs(c(0, i / 20)[0] - c(1, i / 20)[0]) < 1e-6); });
test('every surface layer is flat on average, has relief, and its roughness varies', () => {
  const { data, size, count } = surfaces(128); assert.equal(count, Object.keys(LAYER).length); assert.equal(data.length, size * size * 4 * count);
  for (let l = 0; l < count; l++) { const n = size * size, m = [0, 0, 0, 0], v = [0, 0, 0, 0]; for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) m[c] += data[(l * n + i) * 4 + c] / n; for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) v[c] += (data[(l * n + i) * 4 + c] - m[c]) ** 2 / n; assert.ok(Math.abs(m[0] - 127) < 4 && Math.abs(m[1] - 127) < 4, `layer ${l} leans ${m}`); assert.ok(v[0] > 4 && v[2] > 4 && v[3] > 4, `layer ${l} varies ${v}`); }
});
