import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import { arrange, think } from '../src/ai.js';

const { at, Game, fight } = E;
const put = (...list) => { const g = new Game(); for (const [s, side, rank, o] of list) g.cells[s] = { id: side * (s + 1), side, rank, moved: false, seen: false, ...o }; return g; };
export const random = seed => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

test('an army is forty pieces', () => assert.equal(E.COUNT.reduce((a, b) => a + b), 40));
test('the higher rank wins, equals both fall', () => { assert.equal(fight(8, 5), 1); assert.equal(fight(5, 8), -1); assert.equal(fight(6, 6), 0); });
test('spy, miner, bomb and flag', () => {
  assert.equal(fight(E.SPY, E.MARSHAL), 1); assert.equal(fight(E.MARSHAL, E.SPY), 1); assert.equal(fight(E.SPY, E.GENERAL), -1);
  assert.equal(fight(E.MINER, E.BOMB), 1); for (const r of [1, 2, 4, 5, 6, 7, 8, 9, 10]) assert.equal(fight(r, E.BOMB), -1); for (let r = 1; r <= 10; r++) assert.equal(fight(r, E.FLAG), 1);
});
test('eight squares of water nobody can enter', () => { assert.equal(Array.from({ length: 100 }, (_, s) => E.isLake(s)).filter(Boolean).length, 8); const g = put([at(2, 3), 1, 8], [at(9, 9), -1, 5]); assert.deepEqual(g.movesFrom(at(2, 3)).sort((a, b) => a - b), [at(2, 2), at(1, 3), at(3, 3)]); });
test('a scout runs until something is in the way, and may strike at the end', () => {
  const g = put([at(0, 0), 1, E.SCOUT], [at(0, 7), -1, 5], [at(3, 0), 1, 5]); const m = g.movesFrom(at(0, 0)); assert.equal(m.length, 7 + 2); assert.ok(m.includes(at(0, 7)) && !m.includes(at(0, 8)) && !m.includes(at(3, 0)));
});
test('running gives a scout away, one step does not', () => { let g = put([0, 1, 2], [99, -1, 5]); g.play(0, 1); assert.equal(g.cells[1].seen, false); g = put([0, 1, 2], [99, -1, 5]); g.play(0, 5); assert.equal(g.cells[5].seen, true); });
test('bombs and flags stay put', () => { const g = put([0, 1, E.BOMB], [5, 1, E.FLAG], [20, 1, 4], [99, -1, 5]); assert.equal(g.movesFrom(0).length + g.movesFrom(5).length, 0); });
test('a bomb outlasts its attacker and is known afterwards', () => { const g = put([0, 1, 9], [9, 1, 4], [1, -1, E.BOMB], [99, -1, 5]); const e = g.play(0, 1); assert.equal(e.result, -1); assert.equal(g.cells[1].rank, E.BOMB); assert.ok(g.cells[1].seen); assert.deepEqual(g.lost[1], [9]); });
test('equal ranks empty the square', () => { const g = put([0, 1, 6], [9, 1, 4], [1, -1, 6], [99, -1, 5]); g.play(0, 1); assert.equal(g.cells[1], null); assert.equal(g.cells[0], null); });
test('taking the flag wins', () => { const g = put([0, 1, 2], [1, -1, E.FLAG], [99, -1, 5]); g.play(0, 1); assert.equal(g.winner, 1); assert.equal(g.reason, 'flag'); assert.equal(g.moves().length, 0); });
test('a side that cannot move loses', () => { const g = put([0, 1, 5], [1, -1, 4], [99, -1, E.FLAG]); g.play(0, 1); assert.equal(g.winner, 1); assert.equal(g.reason, 'stuck'); });
test('nobody can move: a draw', () => { const g = put([0, 1, 5], [9, 1, E.FLAG], [1, -1, 5], [99, -1, E.FLAG]); g.play(0, 1); assert.equal(g.winner, 0); });
test('no endless shuttling', () => { const g = put([0, 1, 5], [50, 1, 4], [99, -1, 5], [80, -1, 5]); const t = [[0, 1], [99, 98], [1, 0], [98, 99], [0, 1], [99, 98]]; for (const [a, b] of t) g.play(a, b); assert.ok(!g.movesFrom(1).includes(0)); assert.ok(g.movesFrom(1).includes(2)); });
test('a view gives nothing away', () => {
  const g = new Game().place(1, arrange(random(5))).place(-1, arrange(random(6))), v = g.view(1); for (const p of v.cells) if (p) { assert.equal(p.rank === 0, p.side === -1); assert.deepEqual(Object.keys(p).sort(), ['moved', 'rank', 'seen', 'side']); }
  assert.equal(JSON.stringify(v).includes('foe'), false);
});
test('saving and loading', () => { const g = new Game().place(1, arrange(random(7))).place(-1, arrange(random(8))); const m = g.moves()[0]; g.play(m.from, m.to); const h = Game.load(g.save()); assert.deepEqual(h.moves(), g.moves()); assert.equal(h.turn, -1); });
test('two thousand arrangements are all full armies with the flag at the back', () => { const r = random(11); for (let i = 0; i < 2000; i++) { const a = arrange(r); assert.ok(E.complete(a)); assert.ok(a.indexOf(E.FLAG) < 20); } });
test('the computer always finds a legal move, and the view cannot change what it is told', () => {
  const r = random(21); for (let n = 0; n < 3; n++) { const g = new Game().place(1, arrange(r)).place(-1, arrange(r)); for (let i = 0; i < 160 && g.winner === null; i++) { const m = think(g.view(g.turn), 'easy', { rnd: r }); assert.ok(g.movesFrom(m.from).includes(m.to)); g.play(m.from, m.to); let c = { 1: 0, [-1]: 0 }; for (const p of g.cells) if (p) c[p.side]++; assert.equal(c[1] + g.lost[1].length, 40); assert.equal(c[-1] + g.lost[-1].length, 40); } }
});
test('it takes an open flag, and a spy takes a known marshal', () => {
  let g = put([at(4, 8), 1, 5], [at(4, 9), -1, E.FLAG, { seen: true }], [at(0, 0), 1, E.FLAG], [at(9, 9), -1, 6]); let m = think(g.view(1), 'medium', { rnd: random(3) }); assert.equal(m.to, at(4, 9));
  g = put([at(4, 6), 1, 1], [at(4, 7), -1, 10, { seen: true, moved: true }], [at(0, 0), 1, E.FLAG], [at(9, 9), -1, E.FLAG], [at(9, 0), 1, 5]); m = think(g.view(1), 'medium', { rnd: random(3) }); assert.equal(m.to, at(4, 7));
});
