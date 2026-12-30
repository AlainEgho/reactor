import test from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
import { KEYS } from '../src/armies.js';

// The landmarks share models with ../egypt, which needs this game's own kit, so they are bundled the way build.mjs does it.
const root = fileURLToPath(new URL('..', import.meta.url)), out = await build({ stdin: { contents: "export { LANDS } from './src/landmarks.js'; export { signs } from './src/triumph.js';", resolveDir: root }, bundle: true, write: false, format: 'esm', target: 'es2022', alias: { kit: join(root, 'src/kit.js') }, nodePaths: [join(root, 'node_modules')], logLevel: 'error' });
const { LANDS, signs } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64')), ALL = [...KEYS, 'fr', 'gb', 'sc', 'en', 'eg', 'rm', 'bo', 'al'];

test('every army has a landmark of its own', () => { assert.deepEqual(Object.keys(LANDS).sort(), [...ALL].sort()); assert.equal(new Set(ALL.map(k => LANDS[k].name)).size, ALL.length); assert.equal(LANDS.am.name, 'Ararat'); assert.equal(LANDS.fr.name, 'the Eiffel Tower'); });
for (const k of ALL) test(`${LANDS[k].name} can be built, and is as large as it says`, () => {
  const L = LANDS[k], { geometry } = L.build().build(), a = geometry.attributes.position.array; assert.ok(a.every(Number.isFinite)); assert.ok(a.length / 9 < 120000, 'not too heavy for a phone'); const b = geometry.boundingBox;
  assert.ok(Math.abs(b.max.y - L.high) < 2.2, `${b.max.y.toFixed(1)} high, not ${L.high}`); assert.ok(b.min.y < .6 && b.min.y > -3); assert.equal(L.cols.length, 3);
});
test('every emblem is a list of sparks in the three colours', () => { const S = signs(); for (const k of ALL) { const l = S[LANDS[k].sign]; assert.ok(l?.length > 60 && l.length < 700, `${k} ${l?.length}`); for (const [x, y, c] of l) { assert.ok(Math.hypot(x, y) < 1.6, k); assert.ok([0, 1, 2].includes(c), k); } } });
