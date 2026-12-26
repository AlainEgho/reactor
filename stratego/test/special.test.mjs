import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import { arrange, think } from '../src/ai.js';

const { at, Game } = E, random = seed => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const put = (...list) => { const g = new Game().arm(); for (const [s, side, rank, o] of list) g.cells[s] = { id: side * (s + 1), side, rank, moved: false, seen: false, ...o }; return g; };

test('the classic game has no weapons, and an old save still loads', () => { const g = put([0, 1, 5], [99, -1, 5]); g.kit = null; for (const k of E.KIT) assert.deepEqual(g.targets(k), []); const d = JSON.parse(g.save()); delete d.kit; delete d.sky; delete d.fog; const h = Game.load(JSON.stringify(d)); assert.deepEqual(h.targets('radar'), []); assert.ok(h.moves().length); });
test('radar shows who somebody is, takes the turn, and works once', () => { const g = put([0, 1, 5], [50, -1, 9], [99, -1, 4]); g.use('radar', 50); assert.equal(g.view(1).cells[50].rank, 9); assert.equal(g.turn, -1); g.play(99, 98); assert.deepEqual(g.targets('radar'), []); assert.throws(() => g.use('radar', 98)); });
test('to the radar a mine and the flag are the same', () => { const see = r => { const g = put([0, 1, 5], [90, -1, r], [99, -1, 4]); g.use('radar', 90); return JSON.stringify([g.view(1), g.log]); }; assert.equal(see(E.BOMB), see(E.FLAG)); assert.ok(see(E.FLAG).includes('"still":true')); });
test('the missile takes only a tank or a jeep that is known', () => {
  const g = put([0, 1, 5], [50, -1, 8], [51, -1, 7, { seen: true }], [52, -1, 9, { seen: true }], [53, -1, 8, { seen: true }], [99, -1, 4]); assert.deepEqual(g.targets('missile'), [51, 53]); g.use('missile', 53); assert.equal(g.cells[53], null); assert.deepEqual(g.lost[-1], [8]);
});
test('a missile can leave an army with nobody to move', () => { const g = put([0, 1, 5], [50, -1, 8, { seen: true }], [99, -1, E.FLAG]); g.use('missile', 50); assert.equal(g.winner, 1); assert.equal(g.reason, 'stuck'); });
test('smoke hides a known man, and a swap leaves no trace at all', () => {
  const make = () => put([20, 1, 8, { seen: true, moved: true }], [21, 1, E.BOMB], [10, 1, 5, { moved: true }], [30, 1, 4, { seen: true, moved: true }], [99, -1, 4]); const see = to => { const g = make(); g.use('smoke', 20, to); return g; };
  const a = see(20), b = see(21), c = see(10); assert.equal(a.cells[20].rank, 8); assert.equal(b.cells[21].rank, 8); assert.equal(b.cells[20].rank, E.BOMB); for (const g of [a, b, c]) for (const s of [20, 21, 10]) assert.equal(g.view(-1).cells[s].rank, 0);
  assert.equal(JSON.stringify(a.view(-1)), JSON.stringify(b.view(-1))); assert.equal(JSON.stringify(a.view(-1)), JSON.stringify(c.view(-1))); assert.equal(JSON.stringify(a.log), JSON.stringify(b.log)); assert.throws(() => make().use('smoke', 20, 30), 'not with somebody they know'); assert.throws(() => make().use('smoke', 21));
  assert.deepEqual(a.view(-1).fog, [{ rank: 8, squares: [20, 10, 21] }]);
});
test('the smoke hides a flag the radar has found', () => { const g = put([0, 1, E.FLAG, { still: true }], [1, 1, 4], [99, -1, 4]); g.use('smoke', 0, 1); assert.equal(g.cells[1].rank, E.FLAG); assert.ok(!g.view(-1).cells[1].still && !g.view(-1).cells[0].still); });
test('what the smoke hid is forgotten once he is seen again', () => { const g = put([20, 1, 8, { seen: true }], [21, 1, 5], [22, -1, 3], [99, -1, 4]); g.use('smoke', 20); g.play(99, 98); g.play(20, 30); assert.equal(g.fog.length, 1); g.play(98, 99); g.play(30, 40, { lit: true }); assert.equal(g.fog.length, 0); });
test('the searchlight tells the enemy who is moving', () => { const g = put([0, 1, 5], [99, -1, 5]); g.play(0, 1, { lit: true }); assert.equal(g.view(-1).cells[1].rank, 5); });
test('in the mist nobody sees who moved, or a scout running; a fight is seen all the same', () => {
  const g = put([0, 1, 2], [9, 1, 5], [19, -1, 4], [99, -1, 5]); g.sky.mist = true; const e = g.play(0, 5); assert.ok(e.veiled); assert.equal(g.view(-1).cells[5].moved, false); assert.equal(g.view(-1).cells[5].rank, 0); assert.equal(g.view(-1).recent.length, 0); assert.equal(g.view(1).recent.length, 1); g.play(99, 98); g.play(9, 19); assert.equal(g.view(-1).cells[19].rank, 5);
});
test('in the mud the heavy ones rest every other turn and scouts go three squares', () => {
  const g = put([0, 1, 8], [90, 1, 2], [59, -1, 5]); g.sky.mud = true; assert.equal(Math.max(...g.movesFrom(90).map(t => t - 90)), 3); g.play(0, 1); g.play(59, 58); assert.deepEqual(g.movesFrom(1), []); assert.deepEqual(g.view(1).bogged, [1]); g.play(90, 91); g.play(58, 59); assert.ok(g.movesFrom(1).length);
  const h = put([0, 1, 8], [99, -1, 5]); h.sky.mud = true; h.play(0, 1); assert.equal(h.winner, null); h.play(99, 98); assert.ok(h.movesFrom(1).length, 'the last man may always go');
});
test('everything survives saving', () => { const g = new Game().place(1, arrange(random(7))).place(-1, arrange(random(8))).arm(); g.sky.mud = true; g.use('radar', 65); const h = Game.load(g.save()); assert.equal(h.save(), g.save()); assert.equal(h.kit[1].radar, 0); assert.equal(h.kit[-1].radar, 1); });
test('the computer plays whole games with the weapons, in every weather, always by the rules', () => {
  const r = random(33), used = { radar: 0, missile: 0, smoke: 0 }; for (let n = 0; n < 8; n++) { const g = new Game().place(1, arrange(r)).place(-1, arrange(r)).arm(); for (let i = 0; i < 260 && g.winner === null; i++) {
    g.sky = { mud: i % 60 > 40, mist: i % 60 < 12 }; const m = think(g.view(g.turn), n % 2 ? 'medium' : 'easy', { rnd: r, ms: 8 }); assert.ok(m, 'a move'); if (m.use) { used[m.use]++; g.use(m.use, m.at, m.to); } else g.play(m.from, m.to, { lit: r() < .1 }); for (const sd of [1, -1]) assert.equal(g.cells.filter(p => p?.side === sd).length + g.lost[sd].length, 40);
  } } assert.ok(used.radar && used.missile && used.smoke, JSON.stringify(used));
});
test('the computer is told only what its side can know', () => { const g = new Game().place(1, arrange(random(5))).place(-1, arrange(random(6))).arm(); g.use('radar', 60); const v = g.view(1); v.cells.forEach((p, s) => { if (p && p.side === -1 && s !== 60) assert.equal(p.rank, 0); }); assert.ok(!JSON.stringify(v).includes('swap')); });
test('it shoots at a known tank, and hides its own from the missile', () => {
  const g = put([0, 1, E.FLAG], [30, 1, 5], [33, 1, 4], [66, -1, 8, { seen: true, moved: true }], [99, -1, E.FLAG], [90, -1, 5]); let hit = 0, hid = 0; for (let i = 1; i < 40; i++) { const m = think(g.view(1), 'hard', { rnd: random(i * 97), ms: 5 }); if (m.use === 'missile' && m.at === 66) hit++; } g.kit[1].missile = 0; g.turn = -1; g.kit[1].missile = 1; for (let i = 1; i < 40; i++) { const m = think(g.view(-1), 'hard', { rnd: random(i * 91), ms: 5 }); if (m.use === 'smoke' && m.at === 66) hid++; } assert.ok(hit > 25, 'shots ' + hit); assert.ok(hid > 25, 'hidden ' + hid);
});
test('whom a tower caught is known for one turn, and then a stranger again', () => {
  const g = put([0, 1, 7], [99, -1, 5], [55, 1, 6]); g.play(0, 1, { lit: true }); assert.equal(g.view(-1).cells[1].rank, 7); assert.ok(g.arm().targets('missile').includes(1)); // their one turn to use it
  g.play(99, 98); assert.equal(g.view(-1).cells[1].rank, 0); assert.ok(g.view(-1).cells[1].moved); const h = Game.load(g.save()); assert.equal(h.view(-1).cells[1].rank, 0);
  g.play(1, 0, { lit: true }); assert.equal(g.view(-1).cells[0].rank, 7); assert.equal(Game.load(g.save()).play(98, 99).side, -1);
});
test('whoever ran, fought or was known before stays known, tower or not', () => {
  const g = put([0, 1, 2], [99, -1, 5], [90, -1, 3]); g.play(0, 5, { lit: true }); g.play(99, 98); assert.equal(g.view(-1).cells[5].rank, 2);
  const f = put([20, 1, 8], [31, -1, 5], [99, -1, 4]); f.play(20, 21, { lit: true }); f.play(31, 21); assert.equal(f.view(-1).cells[21].rank, 8); f.play(21, 20); f.play(99, 98); assert.equal(f.view(-1).cells[20].rank, 8);
  const s = put([20, 1, 8, { seen: true }], [99, -1, 4]); s.play(20, 21, { lit: true }); s.play(99, 98); assert.equal(s.view(-1).cells[21].rank, 8);
});
