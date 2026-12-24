import assert from 'node:assert/strict';
import { name, from, to, promo } from '../src/engine.js';

export const uci = m => name(from(m)) + name(to(m)) + (promo(m) ? ' nbrq'[promo(m) - 1] : '');
export const find = (pos, u) => pos.legal().find(m => uci(m) === u);
export const play = (g, line) => { for (const u of line.split(' ')) assert.ok(g.play(find(g.pos, u)), u); return g; };
