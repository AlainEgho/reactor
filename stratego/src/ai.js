// The computer's general. It is given only a view (see Game.view): it guesses at the hidden pieces, plays the guesses forward, and picks what does best on average.
import { SPY, SCOUT, MINER, MARSHAL, GENERAL, COLONEL, BOMB, FLAG, COUNT, N, SIZE, file, row, isLake, PONDS, fight, reach, movable, heavy } from './engine.js';

const pick = (list, weight, rnd) => { let sum = 0; for (const x of list) sum += weight(x); let q = rnd() * sum; for (const x of list) if ((q -= weight(x)) <= 0) return x; return list[list.length - 1]; };

// ---------- Drawing up an army ----------
const LIKES = { // how much each rank likes each row, back to front
  [SPY]: [1, 5, 4, 0], [SCOUT]: [1.2, 1.6, 2, 3.4], [MINER]: [5, 4, 1, .3], 4: [3, 3, 2, 2], 5: [1.5, 2, 3, 3], 6: [.6, 1.6, 3, 4], 7: [.4, 2, 3.5, 3.5], [COLONEL]: [.1, 2, 4, 3], [GENERAL]: [0, 1.5, 4, 3], [MARSHAL]: [0, 3, 4, 1.2], [BOMB]: [3, 2.4, 1.1, .35],
};
export function arrange(rnd = Math.random, ponds = PONDS) {
  for (;;) {
    const a = Array(40).fill(0), free = () => a.map((r, i) => r ? -1 : i).filter(i => i >= 0), near = i => [i - 1, i + 1, i - N, i + N].filter(j => j >= 0 && j < 40 && (row(j) === row(i) || file(j) === file(i)));
    const flag = Math.floor(rnd() * 10) + (rnd() < .12 ? 10 : 0); a[flag] = FLAG; let bombs = 6;
    if (rnd() < .85) for (const i of near(flag)) if (bombs && !a[i] && rnd() < .85) { a[i] = BOMB; bombs--; }
    if (bombs >= 2 && rnd() < .55) { const i = pick(free().filter(i => i < 20 && Math.abs(file(i) - file(flag)) > 3), () => 1, rnd); for (const j of near(i)) if (bombs && !a[j] && rnd() < .8) { a[j] = BOMB; bombs--; } } // a decoy nest
    while (bombs) { a[pick(free(), i => LIKES[BOMB][row(i)], rnd)] = BOMB; bombs--; }
    for (const r of [MARSHAL, GENERAL, SPY, COLONEL, MINER, 7, 6, SCOUT, 5, 4]) for (let n = 0; n < COUNT[r]; n++) {
      const other = r === GENERAL ? a.indexOf(MARSHAL) : r === SPY ? a.indexOf(rnd() < .6 ? GENERAL : MARSHAL) : -1;
      a[pick(free(), i => LIKES[r][row(i)] * (other < 0 ? 1 : r === SPY ? 3 / (1 + Math.abs(file(i) - file(other))) : .3 + Math.abs(file(i) - file(other)) / 4) + 1e-6, rnd)] = r;
    }
    // the front must be able to march: at least four pieces with open ground ahead
    if ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(f => !isLake(40 + f, ponds) && movable(a[30 + f])).length >= 4) return a;
  }
}

// ---------- Guessing ----------
// One possible truth behind the cloaks, in keeping with everything seen so far.
const DEEP = [9, 1.6, .5, .12];
function imagine(view, hidden, pool, rnd) {
  const left = [...pool], b = new Int8Array(SIZE); for (let s = 0; s < SIZE; s++) { const p = view.cells[s]; if (p && p.rank) b[s] = p.side * p.rank; }
  const foe = -view.side, deep = s => foe > 0 ? row(s) : 9 - row(s); let still = hidden.filter(s => !view.cells[s].moved); const take = (list, w, r) => { const s = pick(list, w, rnd); b[s] = foe * r; left[r]--; still = still.filter(x => x !== s); return s; };
  // whoever went into the smoke is still there, or right next to it
  for (const f of view.fog || []) { const c = f.squares.filter(s => !b[s]); if (left[f.rank] > 0 && c.length) take(c, s => s === c[0] ? c.length : 1, f.rank); }
  const n = still.length / 7, fixed = s => view.cells[s].still; if (left[FLAG] && still.length) { const f = take(still, s => DEEP[Math.min(3, deep(s))] * (fixed(s) ? n : 1), FLAG); for (const s of still.filter(fixed)) if (left[BOMB] > 0) take([s], () => 1, BOMB); while (left[BOMB] > 0 && still.length) take(still, s => (Math.abs(file(s) - file(f)) + Math.abs(row(s) - row(f)) === 1 ? 7 : 1) * [2.2, 1.6, .9, .5][Math.min(3, deep(s))], BOMB); }
  while (left[BOMB] > 0 && still.length) take(still, () => 1, BOMB);
  const bag = []; for (let r = 1; r <= 10; r++) for (let i = 0; i < left[r]; i++) bag.push(r); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  // A piece that has come forward to fight is a little more likely to be strong; one left at home, weak.
  const rest = hidden.filter(s => !b[s]); if (rnd() < .5) { bag.sort((x, y) => (y === SPY ? 3 : y === MINER ? 2.5 : y) + rnd() * 9 - (x === SPY ? 3 : x === MINER ? 2.5 : x) - rnd() * 9); rest.sort((x, y) => (view.cells[y].moved - view.cells[x].moved) * 4 + deep(y) - deep(x) + rnd() * 5 - 2.5); }
  rest.forEach((s, i) => { b[s] = foe * (bag[i] || SCOUT); }); return b;
}

// ---------- Looking ahead ----------
const WORTH = [0, 60, 14, 26, 16, 24, 42, 70, 115, 210, 330, 24, 5000], REVEAL = [0, 34, 2, 5, 2, 3, 5, 9, 15, 28, 40, 0, 0];
const STEP = [1, -1, N, -N], NEAR = new Float64Array(SIZE * SIZE); let NEXT, map = '';
// Learns the ground: where one step leads from every square, and how many steps lie between any two, round the ponds.
function survey(ponds) {
  if (map === ponds + '') return; map = ponds + ''; NEXT = Array.from({ length: SIZE }, (_, s) => STEP.map(d => { const q = s + d; return q < 0 || q >= SIZE || isLake(q, ponds) || (Math.abs(d) === 1 && row(q) !== row(s)) ? -1 : q; }));
  for (let to = 0; to < SIZE; to++) { const far = Array(SIZE).fill(-1), line = [to]; far[to] = 0; for (const s of line) for (const q of NEXT[s]) if (q >= 0 && far[q] < 0) { far[q] = far[s] + 1; line.push(q); } for (let s = 0; s < SIZE; s++) NEAR[s * SIZE + to] = 18 - (far[s] < 0 ? 18 : far[s]); }
}
const DRIVE = [0, .1, .7, 1, .6, .7, .9, 1, 1, .8, .7, 0, 0];
class Mind {
  constructor(worth) { this.worth = worth; this.nodes = 0; }
  // Values of every rank on every square for this one guess, so the running score only needs small sums.
  start(b, side) {
    this.side = side; let mine = -1, his = -1; for (let s = 0; s < SIZE; s++) { if (b[s] === side * FLAG) mine = s; else if (b[s] === -side * FLAG) his = s; }
    const T = this.T ||= new Float64Array(26 * SIZE); T.fill(0); for (let r = 1; r <= 12; r++) for (let s = 0; s < SIZE; s++) { T[(12 + r) * SIZE + s] = this.worth[0][r] + (his >= 0 ? NEAR[s * SIZE + his] * DRIVE[r] : 0); T[(12 - r) * SIZE + s] = -this.worth[1][r] - (mine >= 0 ? NEAR[s * SIZE + mine] * DRIVE[r] : 0); }
    let v = 0; for (let s = 0; s < SIZE; s++) if (b[s]) v += T[(12 + b[s] * side) * SIZE + s]; return v;
  }
  gen(b, side, only) { // attacks first, for sharper pruning
    const hit = [], quiet = []; for (let s = 0; s < SIZE; s++) {
      const p = b[s] * side; if (p <= 0 || p > 10) continue; const nx = NEXT[s];
      for (let d = 0; d < 4; d++) { let q = nx[d], n = 0; while (q >= 0) { const w = b[q] * side; if (w > 0) break; if (w < 0) { hit.push(s * 100 + q); break; } if (!only && (n < 1 || !(n & 1))) quiet.push(s * 100 + q); if (p !== SCOUT) break; n++; q = NEXT[q][d]; } }
    } if (only) return hit; for (const m of quiet) hit.push(m); return hit;
  }
  // v: the running score as the root side sees it. When the depth runs out only fights are followed, so nothing is left hanging.
  search(b, side, depth, lo, hi, v) {
    this.nodes++; const sign = side === this.side ? 1 : -1, calm = depth <= 0; if (calm) { const stand = v * sign; if (depth < -1 || stand >= hi) return stand; if (stand > lo) lo = stand; }
    const list = this.gen(b, side, calm); if (!list.length) return calm ? lo : -4000 - depth; const T = this.T, S = this.side;
    for (const m of list) {
      const s = m / 100 | 0, t = m % 100, a = b[s], d = b[t]; if (d === -side * FLAG) return 6000 + depth; const q = d ? fight(Math.abs(a), Math.abs(d)) : 1; if (calm && q < 0) continue;
      let w = v - T[(12 + a * S) * SIZE + s]; if (q >= 0 && d) w -= T[(12 + d * S) * SIZE + t]; if (q > 0) w += T[(12 + a * S) * SIZE + t];
      b[s] = 0; b[t] = q > 0 ? a : q < 0 ? d : 0; const x = -this.search(b, -side, depth - 1, -hi, -lo, w); b[s] = a; b[t] = d; if (x > lo) lo = x; if (lo >= hi) return lo;
    } return lo;
  }
}
// ---------- The special weapons ----------
// Is there a good use for one of them now? worth: how good an ordinary move has to be to come first.
const KEEN = { easy: .35, medium: .7, hard: .92 };
function weapon(view, level, rnd, hidden) {
  const { mine, his } = view.kit, side = view.side, keen = KEEN[level], C = view.cells, own = [], foes = []; C.forEach((p, s) => { if (p) (p.side === side ? own : foes).push(s); }); const gap = (a, b) => Math.abs(file(a) - file(b)) + Math.abs(row(a) - row(b));
  const swap = s => { const l = [s - N, s + N, file(s) ? s - 1 : -1, file(s) < 9 ? s + 1 : -1].filter(q => q >= 0 && q < SIZE && C[q]?.side === side && !C[q].seen && !C[q].still); return l.length && rnd() < .6 ? l[Math.floor(rnd() * l.length)] : s; };
  if (mine.smoke && rnd() < keen) { // hide the flag when it has been found out, a vehicle from the missile, the marshal from the spy
    const s = own.find(s => C[s].still && C[s].rank === FLAG) ?? (his.missile ? own.filter(s => C[s].seen && heavy(C[s].rank)).sort((a, b) => C[b].rank - C[a].rank)[0] : undefined); if (s !== undefined) return { use: 'smoke', at: s, to: swap(s), worth: C[s].rank === FLAG ? 900 : 70 };
    const m = own.find(s => C[s].seen && C[s].rank === MARSHAL && foes.some(f => !C[f].rank && C[f].moved && gap(f, s) < 3)); if (m !== undefined && !view.lost[-side].includes(SPY)) return { use: 'smoke', at: m, to: swap(m), worth: 90 };
  }
  if (mine.missile && rnd() < keen) { const t = foes.filter(s => C[s].seen && heavy(C[s].rank)).sort((a, b) => C[b].rank - C[a].rank)[0]; if (t !== undefined && (C[t].rank === COLONEL || view.count > 60 || rnd() < .3)) return { use: 'missile', at: t, worth: C[t].rank === COLONEL ? 110 : 65 }; }
  if (mine.radar && view.count > 14 && hidden.length && rnd() < keen * (.05 + Math.min(.25, view.count / 500))) { // somebody who came forward, close to one of my best
    const best = own.filter(s => C[s].rank >= COLONEL && C[s].rank <= MARSHAL), score = s => (C[s].moved ? 5 : 1) + (best.length ? Math.max(0, 6 - Math.min(...best.map(b => gap(b, s)))) : 0) + rnd() * 3; const t = hidden.filter(s => !C[s].still).sort((a, b) => score(b) - score(a))[0]; if (t !== undefined) return { use: 'radar', at: t, worth: 40 };
  }
  return null;
}
export const LEVELS = { easy: { guesses: 4, depth: 1, noise: 26, ms: 250 }, medium: { guesses: 12, depth: 2, noise: 6, ms: 600 }, hard: { guesses: 60, depth: 3, noise: .5, ms: 1400 } };
export function think(view, level = 'medium', { rnd = Math.random, now = () => performance.now(), ms } = {}) {
  survey(view.ponds); const L = LEVELS[level], side = view.side, foe = -side, start = now(), limit = ms ?? L.ms, hidden = [], pool = [...COUNT]; for (const r of view.lost[foe]) pool[r]--;
  const last = view.recent.filter(m => m.side === side), roots = [];
  for (let s = 0; s < SIZE; s++) {
    const p = view.cells[s]; if (!p || view.bogged?.includes(s)) continue; if (p.side === foe) { if (p.rank) pool[p.rank]--; else hidden.push(s); continue; } if (!movable(p.rank)) continue;
    for (const to of reach(s, side, p.rank === SCOUT, q => view.cells[q]?.side || 0, view.ponds)) { if (view.mud && Math.abs(file(to) - file(s)) + Math.abs(row(to) - row(s)) > 3) continue; const l3 = last.slice(-3); if (l3.length === 3 && l3[2].from === to && l3[2].to === s && l3[1].from === s && l3[1].to === to && l3[0].from === to && l3[0].to === s) continue; roots.push({ from: s, to, v: 0, n: 0 }); }
  }
  if (!roots.length) return null;
  // What a piece is worth changes with what is left: a spy without a marshal to stab is only a scout on foot.
  const has = (sd, r) => view.lost[sd].filter(x => x === r).length < COUNT[r], worth = [side, foe].map(sd => { const w = [...WORTH]; if (!has(-sd, MARSHAL)) w[SPY] = 6; const bombs = 6 - view.lost[-sd].filter(x => x === BOMB).length, miners = 5 - view.lost[sd].filter(x => x === MINER).length; w[MINER] = bombs ? 22 + 60 / Math.max(1, miners) : 14; if (!has(-sd, MARSHAL)) { w[GENERAL] = 300; if (!has(-sd, GENERAL)) w[COLONEL] = 240; } return w; });
  const special = view.kit && weapon(view, level, rnd, hidden);
  const mind = new Mind(worth), key = new Set(last.map(m => m.from * 100 + m.to)); let done = 0;
  for (let g = 0; g < L.guesses; g++) {
    const b = imagine(view, hidden, pool, rnd), v0 = mind.start(b, side), T = mind.T;
    for (const m of roots) {
      const a = b[m.from], d = b[m.to]; let v; if (d === foe * FLAG) v = 2200; else { const q = d ? fight(Math.abs(a), Math.abs(d)) : 1; let w = v0 - T[(12 + a * side) * SIZE + m.from]; if (q >= 0 && d) w -= T[(12 + d * side) * SIZE + m.to]; if (q > 0) w += T[(12 + a * side) * SIZE + m.to]; b[m.from] = 0; b[m.to] = q > 0 ? a : q < 0 ? d : 0; v = -mind.search(b, foe, L.depth, -9999, 9999, w); b[m.from] = a; b[m.to] = d; }
      m.v += Math.max(-1500, Math.min(d === foe * FLAG ? 2200 : 1500, v)); m.n++;
    }
    done++; if (now() - start > limit) break;
  }
  for (const m of roots) {
    m.v /= m.n; const p = view.cells[m.from], q = view.cells[m.to], far = Math.abs(file(m.to) - file(m.from)) + Math.abs(row(m.to) - row(m.from)) > 1;
    if (q || far) if (!p.seen) m.v -= REVEAL[p.rank]; if (q && !q.rank) m.v += q.moved ? 9 : 6; // finding out who somebody is has a value of its own
    if (!p.moved) m.v -= p.rank === MINER ? 3 : 1; if (key.has(m.to * 100 + m.from)) m.v -= 7; if (key.has(m.from * 100 + m.to)) m.v -= 3; m.v += (rnd() + rnd() - 1) * L.noise + rnd() * .6;
  }
  roots.sort((x, y) => y.v - x.v);
  // A weapon goes before an ordinary move, but not before a good capture or the flag.
  if (special) { const calm = roots.filter(m => !view.cells[m.to]), usual = calm.length ? calm[Math.floor(calm.length / 2)].v : roots[0].v; if (roots[0].v - usual < special.worth) return { use: special.use, at: special.at, to: special.to }; }
  return { from: roots[0].from, to: roots[0].to, guesses: done, nodes: mind.nodes, ms: now() - start };
}
