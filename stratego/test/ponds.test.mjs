import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../src/engine.js'; import { Game, PONDS, randomPonds, isLake, file, row } from '../src/engine.js'; import { arrange, think } from '../src/ai.js';
const random = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ALL = []; for (let a = 0; a < 7; a++) for (let b = a + 2; b < 9; b++) ALL.push([a, b]);
const battle = (ponds, r) => { const g = new Game().place(1, arrange(r, ponds)).place(-1, arrange(r, ponds)); g.ponds = [...ponds]; return g; };

test('every map has eight squares of water in the middle, the same for both armies', () => { for (const p of ALL) { const w = Array.from({ length: 100 }, (_, s) => s).filter(s => isLake(s, p)); assert.equal(w.length, 8); assert.ok(w.every(s => (row(s) === 4 || row(s) === 5) && isLake(row(s) === 4 ? s + 10 : s - 10, p))); } });
test('without a word about ponds they lie where they always did', () => { assert.deepEqual(new Game().ponds, [2, 6]); assert.ok(isLake(42) && isLake(57) && !isLake(44)); });
test('drawing a map: all of them turn up, touching ones too, never the usual one or the last one', () => { const r = random(3), seen = new Set(); let last = PONDS; for (let i = 0; i < 3000; i++) { const p = randomPonds(r, last); assert.notDeepEqual(p, last); assert.notDeepEqual(p, PONDS); assert.ok(ALL.some(q => q + '' === p + '')); seen.add(p + ''); last = p; } assert.equal(seen.size, ALL.length - 1); });
test('nobody goes into the water, on any map, and no man on the field is shut in', () => {
  for (const p of ALL) { const g = new Game(); g.ponds = p; for (let s = 0; s < 100; s++) { if (isLake(s, p)) continue; for (const scout of [true, false]) for (const q of E.reach(s, 1, scout, () => 0, p)) { assert.ok(!isLake(q, p)); if (scout) for (let x = Math.min(s, q); x <= Math.max(s, q); x += file(s) === file(q) ? 10 : 1) assert.ok(!isLake(x, p), `${s} to ${q} over the water`); } }
    const been = new Set([0]); for (const s of been) for (const q of E.reach(s, 1, false, () => 0, p)) been.add(q); assert.equal(been.size, 92); }
});
test('the map is saved with the game, and older games get the usual one', () => { const g = battle([1, 3], random(4)); assert.deepEqual(Game.load(g.save()).ponds, [1, 3]); const d = JSON.parse(g.save()); delete d.ponds; assert.deepEqual(Game.load(JSON.stringify(d)).ponds, [2, 6]); });
test('armies are drawn up so that the front can march', () => { const r = random(8); for (const p of ALL) for (let i = 0; i < 40; i++) { const a = arrange(r, p); assert.ok(E.complete(a)); assert.ok(Array.from({ length: 10 }, (_, f) => f).filter(f => !isLake(40 + f, p) && E.movable(a[30 + f])).length >= 4); } });
test('the computer plays every map to the end by the rules, and changes maps without mixing them up', () => {
  const r = random(17); let decided = 0; for (const p of ALL) { const g = battle(p, r); if (p[0] % 2) g.arm(); let n = 0; while (g.winner === null && n++ < 1500) { const m = think(g.view(g.turn), 'easy', { rnd: r, ms: 1e9 }); if (m.use) g.use(m.use, m.at, m.to); else { g.play(m.from, m.to); assert.ok(!isLake(m.to, p)); } } if (g.reason === 'flag' || g.reason === 'stuck') decided++; } assert.ok(decided >= ALL.length * .8, `only ${decided} of ${ALL.length} decided`);
});
