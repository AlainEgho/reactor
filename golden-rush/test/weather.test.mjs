import test from 'node:test';
import assert from 'node:assert/strict';
import { Weather } from '../src/weather.js';
const run = (w, sec, sun = 10) => { let rained = 0, wet = 0; for (let t = 0; t < sec; t += .05) { w.step(.05, sun - t * .11); rained += w.rain > .3 ? .05 : 0; wet = Math.max(wet, w.wet); } return { rained, wet }; };
const made = (hour, mode) => { const w = new Weather(); w.reset(hour, mode); return w; };
test('rain off: never a drop and a dry road, whatever the hour', () => { for (const hour of ['day', 'golden', 'sunset', 'night']) { const r = run(made(hour, 'off'), 400); assert.equal(r.rained, 0); assert.equal(r.wet, 0); } });
test('rain now and then: some of the time, not all of it', () => { const r = run(made('golden', 'showers'), 400); assert.ok(r.rained > 60 && r.rained < 300, `${r.rained.toFixed(0)} s of 400`); });
test('rain all the time: from the first second to the last', () => { const w = made('day', 'always'); assert.ok(w.rain > .9 && w.wet > .8); assert.ok(run(w, 300).rained > 299); });
test('changed during a run: it stops and dries within 15 seconds, or starts within 5', () => { const w = made('night', 'always'); w.choose('off'); run(w, 15); assert.equal(w.wet, 0); assert.equal(w.rain, 0); w.choose('always'); run(w, 5); assert.ok(w.rain > .8); w.choose('off'); run(w, 15); w.choose('showers'); assert.ok(run(w, 20).rained > 5); });
