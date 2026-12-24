import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, Search, choose } from '../src/engine.js';
import { uci } from './helpers.mjs';

test('search finds forced mates and wins material', () => {
  const s = new Search(), best = (fen, ms = 3000) => { const g = new Game([], fen); return uci(s.best(g, { ms }).move); };
  assert.equal(best('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'), 'a1a8');
  assert.equal(best('r2qkb1r/pp2nppp/3p4/2pNN1B1/2BnP3/3P4/PPP2PPP/R2bK2R w KQkq - 1 1'), 'd5f6');
  assert.equal(best('4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1', 500), 'e3d5');
});

test('every level plays only legal moves, and hard beats easy', () => {
  const s = new Search(); let r = 7; const rand = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (const lv of ['easy', 'medium']) {
    const g = new Game();
    for (let i = 0; i < 80 && !g.result(); i++) assert.ok(g.play(choose(s, g, lv, rand)));
  }
  const g = new Game();
  while (!g.result() && g.moves.length < 160) g.play(g.pos.side > 0 ? s.best(g, { ms: 60 }).move : choose(s, g, 'easy', rand));
  assert.deepEqual(g.result(), { winner: 1, reason: 'checkmate' });
  const h = s.best(new Game(), { ms: 1000 }); console.log('start position: depth', h.depth, 'nodes', h.nodes);
});
