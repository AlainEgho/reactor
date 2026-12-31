import test from 'node:test';
import assert from 'node:assert/strict';
import { MOTORS, HORNS, BANDS, bandRpm, engineBand, crackle, hornLoop } from '../src/motor.js';
const R = 24000, power = (d, f) => { let a = 0, b = 0; const n = d.length, k = Math.round(f * n / R); for (let i = 0; i < n; i++) { const w = 2 * Math.PI * k * i / n; a += d[i] * Math.cos(w); b += d[i] * Math.sin(w); } return Math.hypot(a, b) / n; };
const clean = (d, what) => { let top = 0, step = 0; for (let i = 1; i < d.length; i++) { assert.ok(Number.isFinite(d[i]), what); top = Math.max(top, Math.abs(d[i])); step = Math.max(step, Math.abs(d[i] - d[i - 1])); } assert.ok(top <= 1 && top > .2, `${what} peak ${top}`); return step; };
test('every stretch of engine is clean, repeats without a click and keeps its revs', () => {
  for (const kind of Object.keys(MOTORS)) for (const i of [0, 4, BANDS - 1]) for (const load of [0, 1]) { const want = bandRpm(MOTORS[kind], i), { data: d, rpm } = engineBand(kind, want, load, R, .5), step = clean(d, `${kind} ${want | 0}`); assert.ok(Math.abs(d[0] - d[d.length - 1]) <= step * 1.05, `${kind} seam`); assert.ok(Math.abs(rpm / want - 1) < .13, `${kind} ${want} ${rpm}`); }
});
test('the straight six bangs three times a turn, louder than between the bangs', () => {
  for (const want of [2500, 5000, 8000]) { const { data, rpm } = engineBand('sport', want, 1, R, .5), fire = rpm / 60 * 3; let bangs = 0, others = 0; for (const h of [1, 2, 3]) bangs += power(data, fire * h) ** 2; for (const h of [1 / 6, 1 / 3, 2 / 3, 5 / 6, 7 / 6, 4 / 3]) others += power(data, fire * h) ** 2; assert.ok(bangs > others * 6, `${want}: ${(bangs / others).toFixed(1)}`); }
});
test('horns sound their notes, repeat cleanly, and crackles stay within bounds', () => {
  for (const kind of Object.keys(HORNS)) { const d = hornLoop(kind, R), step = clean(d, kind); assert.ok(Math.abs(d[0] - d[d.length - 1]) <= step * 1.05); for (const [f] of HORNS[kind].notes) assert.ok(power(d, f) > 4 * power(d, f + 13), `${kind} ${f}`); }
  for (const kind of Object.keys(MOTORS)) clean(crackle(kind, R), 'crackle ' + kind);
});
