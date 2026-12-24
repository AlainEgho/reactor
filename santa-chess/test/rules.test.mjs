import test from 'node:test';
import assert from 'node:assert/strict';
import { Position, Game } from '../src/engine.js';
import { find, play } from './helpers.mjs';

test('make and unmake restore every field', () => {
  const pos = new Position('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  const snap = () => JSON.stringify([pos.fen(), pos.mg, pos.eg, pos.phase, pos.lo, pos.hi, pos.king]);
  const before = snap();
  for (const m of pos.gen()) { if (pos.make(m)) { const f = new Position(pos.fen()); assert.equal(f.key(), pos.key()); assert.equal(f.mg, pos.mg); pos.unmake(); } assert.equal(snap(), before); }
});

test('checkmate, stalemate and notation', () => {
  const g = play(new Game(), 'f2f3 e7e5 g2g4 d8h4');
  assert.deepEqual(g.result(), { winner: -1, reason: 'checkmate' });
  assert.deepEqual(g.sans, ['f3', 'e5', 'g4', 'Qh4#']);
  assert.equal(new Game([], '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').result().reason, 'stalemate');
  const p = new Position('4k3/8/8/8/8/8/4K3/R6R w - - 0 1');
  assert.equal(p.san(find(p, 'a1d1')), 'Rad1');
  const q = new Position('3r4/4P3/8/8/8/8/8/k1K5 w - - 0 1');
  assert.equal(q.san(find(q, 'e7d8n')), 'exd8=N');
  const c = new Position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.equal(c.san(find(c, 'e1g1')), 'O-O'); assert.equal(c.san(find(c, 'e1c1')), 'O-O-O');
});

test('draws', () => {
  const g = play(new Game(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  assert.equal(g.result(), null);
  play(g, 'f6g8'); assert.equal(g.result().reason, 'repetition');
  assert.equal(new Game([], '8/8/4k3/8/8/3NK3/8/8 w - - 0 1').result().reason, 'material');
  assert.equal(new Game([], '8/8/4k3/8/8/3NK2n/8/8 w - - 0 1').result(), null);
  assert.equal(new Game([], '8/8/4k3/8/8/3RK3/8/8 w - - 100 90').result().reason, 'fifty');
});

test('undo returns to the start', () => {
  const g = play(new Game(), 'e2e4 d7d5 e4d5 d8d5'); while (g.undo()); assert.equal(g.pos.fen(), new Position().fen());
});

