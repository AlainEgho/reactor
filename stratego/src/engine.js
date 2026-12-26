// The rules: a 10 by 10 field with two lakes, forty hidden pieces a side, and one flag to find.
export const SPY = 1, SCOUT = 2, MINER = 3, SERGEANT = 4, LIEUTENANT = 5, CAPTAIN = 6, MAJOR = 7, COLONEL = 8, GENERAL = 9, MARSHAL = 10, BOMB = 11, FLAG = 12;
export const COUNT = [0, 1, 8, 5, 4, 4, 4, 3, 2, 1, 1, 6, 1]; // how many of each rank an army has
export const N = 10, SIZE = 100;
export const at = (f, r) => r * N + f, file = s => s % N, row = s => Math.floor(s / N);
// The two ponds, each two by two on the middle rows: the file each one starts on. They may lie anywhere along those rows, touching or apart.
export const PONDS = [2, 6];
export const isLake = (s, ponds = PONDS) => (row(s) === 4 || row(s) === 5) && ponds.some(p => file(s) === p || file(s) === p + 1);
// Another map: any place for the two of them, except the usual one and the one just played.
export function randomPonds(rnd = Math.random, but = PONDS) { const all = []; for (let a = 0; a < 7; a++) for (let b = a + 2; b < 9; b++) if (![PONDS, but].some(p => p[0] === a && p[1] === b)) all.push([a, b]); return all[Math.floor(rnd() * all.length)]; }
export const name = s => 'abcdefghij'[file(s)] + (row(s) + 1);
// Side 1 (the French) starts on rows 1 to 4, side -1 (the British) on rows 7 to 10.
export const home = side => Array.from({ length: 40 }, (_, i) => side > 0 ? i : 99 - i);
export const movable = rank => rank !== BOMB && rank !== FLAG;

// What happens when one piece attacks another: 1 the attacker wins, -1 it loses, 0 both fall.
export function fight(a, d) {
  if (d === FLAG) return 1;
  if (d === BOMB) return a === MINER ? 1 : -1;
  if (a === SPY && d === MARSHAL) return 1;
  return Math.sign(a - d);
}
// Every square reachable from s, for a piece that is a scout or not. cell(s) gives 0 for empty, or the side standing there.
export function reach(s, side, scout, cell, ponds) {
  const out = [], f = file(s), r = row(s);
  for (const [df, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = 1; n < (scout ? N : 2); n++) {
    const x = f + df * n, y = r + dr * n; if (x < 0 || y < 0 || x >= N || y >= N) break; const q = at(x, y); if (isLake(q, ponds)) break;
    const who = cell(q); if (who === side) break; out.push(q); if (who) break;
  }
  return out;
}

// The game with special weapons: each side has three, for one use each, and using one takes the turn.
export const KIT = ['radar', 'missile', 'smoke'], heavy = rank => rank === MAJOR || rank === COLONEL;
const MUDDY = 3; // how far a scout gets in one turn when the ground is soaked
const beside = s => [s - N, s + N, file(s) ? s - 1 : -1, file(s) < 9 ? s + 1 : -1].filter(q => q >= 0 && q < SIZE);

const QUIET = 300; // turns without a single attack, both sides together, before the game is called off
export class Game {
  constructor() { this.cells = Array(SIZE).fill(null); this.turn = 1; this.log = []; this.lost = { 1: [], [-1]: [] }; this.winner = null; this.reason = ''; this.quiet = 0; this.kit = null; this.sky = { mud: false, mist: false }; this.fog = []; this.ponds = [...PONDS]; }
  arm() { this.kit = { 1: { radar: 1, missile: 1, smoke: 1 }, [-1]: { radar: 1, missile: 1, smoke: 1 } }; return this; }
  // ranks: forty numbers, from the owner's back row to the front, left to right as side 1 sees it (turned round for side -1).
  place(side, ranks) { home(side).forEach((s, i) => { this.cells[s] = { id: side * (i + 1), side, rank: ranks[i], moved: false, seen: false }; }); return this; }
  ranks(side) { return home(side).map(s => this.cells[s]?.rank); }
  // A piece may not shuttle between the same two squares more than three turns running.
  shuttles(from, to) {
    const own = this.log.filter(m => m.side === this.turn).slice(-3); if (own.length < 3) return false;
    return own[2].from === to && own[2].to === from && own[1].from === from && own[1].to === to && own[0].from === to && own[0].to === from;
  }
  free(s) { const p = this.cells[s]; if (this.winner !== null || !p || p.side !== this.turn || !movable(p.rank)) return []; return reach(s, p.side, p.rank === SCOUT, q => this.cells[q]?.side || 0, this.ponds).filter(to => !this.shuttles(s, to) && !(this.sky.mud && Math.abs(file(to) - file(s)) + Math.abs(row(to) - row(s)) > MUDDY)); }
  // In the mud whoever moved last turn, and is heavy, has to rest for one; unless nobody else can go.
  bogged(s) { const p = this.cells[s]; if (!this.sky.mud || !p || !heavy(p.rank)) return false; const own = this.log.filter(m => m.side === p.side), last = own[own.length - 1]; return last?.id === p.id && this.cells.some((q, i) => q && i !== s && this.free(i).length); }
  movesFrom(s) { return this.bogged(s) ? [] : this.free(s); }
  moves() { const out = []; for (let s = 0; s < SIZE; s++) for (const to of this.movesFrom(s)) out.push({ from: s, to }); return out; }
  // lit: one of the enemy's towers caught him, so they know who he is for their next turn. After it he is a stranger again, unless he ran or fought.
  play(from, to, { lit = false } = {}) {
    if (!this.movesFrom(from).includes(to)) throw Error(`illegal ${name(from)} ${name(to)}`);
    const p = this.cells[from], foe = this.cells[to], far = Math.abs(file(to) - file(from)) + Math.abs(row(to) - row(from)) > 1, e = { side: p.side, from, to, id: p.id };
    this.cells[from] = null; if (this.sky.mist && !foe && !lit) e.veiled = true; else { p.moved = true; if (lit && !far && !p.seen) p.lit = true; if (far || lit) p.seen = true; } if (lit) e.lit = true; // only a scout can run, but in the mist nobody sees it
    if (!foe) { this.cells[to] = p; this.quiet++; } else {
      const q = fight(p.rank, foe.rank); p.seen = foe.seen = true; delete p.lit; delete foe.lit; Object.assign(e, { rank: p.rank, foe: foe.rank, foeId: foe.id, result: q }); this.quiet = 0;
      if (q <= 0) this.lost[p.side].push(p.rank); if (q >= 0) this.lost[foe.side].push(foe.rank);
      this.cells[to] = q > 0 ? p : q < 0 ? foe : null;
      if (foe.rank === FLAG) this.end(p.side, 'flag');
    }
    return this.done(e);
  }
  done(e) { for (const p of this.cells) if (p?.lit && p.side !== e.side) { p.seen = false; delete p.lit; } this.fog = this.fog.filter(f => this.cells.filter(p => p && f.ids.includes(p.id) && p.side === f.side && !p.seen).length && !this.cells.some(p => p && p.seen && f.ids.includes(p.id) && p.side === f.side && p.rank === f.rank)); this.log.push(e); this.turn = -this.turn; if (this.winner === null) this.judge(); return e; }
  // Where a weapon can be used by the side whose turn it is.
  targets(kind) {
    if (this.winner !== null || !this.kit?.[this.turn][kind]) return []; const out = []; this.cells.forEach((p, s) => { if (p && (kind === 'smoke' ? p.side === this.turn && (p.seen || p.still) : p.side !== this.turn && (kind === 'radar' ? !p.seen && !p.still : p.seen && heavy(p.rank)))) out.push(s); }); return out;
  }
  // Whom a man may change places with under the smoke: a neighbour the enemy does not know.
  partners(s) { const p = this.cells[s]; return p ? beside(s).filter(q => { const o = this.cells[q]; return o && o.side === p.side && !o.seen && !o.still; }) : []; }
  use(kind, s, to = s) {
    if (!this.targets(kind).includes(s) || (to !== s && (kind !== 'smoke' || !this.partners(s).includes(to)))) throw Error(`illegal ${kind} ${name(s)}`);
    const p = this.cells[s], e = { side: this.turn, act: kind, at: s }; this.kit[this.turn][kind] = 0; this.quiet++;
    if (kind === 'radar') { if (movable(p.rank)) { p.seen = true; e.rank = p.rank; } else { p.still = true; e.still = true; } } // a mine and the flag look the same
    if (kind === 'missile') { e.rank = p.rank; this.lost[p.side].push(p.rank); this.cells[s] = null; this.quiet = 0; }
    if (kind === 'smoke') {
      // The enemy knows who was here, and that he is now here or next door. Boots are wiped off all of them, swap or no swap, so that nothing gives it away.
      const near = [s, ...this.partners(s)]; if (p.seen) this.fog.push({ side: p.side, rank: p.rank, first: 0, ids: [] }); const known = p.seen; p.seen = p.still = false; [this.cells[s], this.cells[to]] = [this.cells[to], this.cells[s]]; for (const q of near) this.cells[q].moved = false;
      if (known) { const f = this.fog[this.fog.length - 1]; f.first = this.cells[s].id; f.ids = near.map(q => this.cells[q].id); }
    }
    return this.done(e);
  }
  judge() {
    if (this.moves().length) { if (this.quiet >= QUIET) this.end(0, 'quiet'); return; }
    this.turn = -this.turn; const other = this.moves().length; this.turn = -this.turn; this.end(other ? -this.turn : 0, 'stuck');
  }
  end(w, why) { this.winner = w; this.reason = why; }
  // Only what one side can know: its own army, and for the other side where they stand, whether they moved, and what has been seen.
  view(side) {
    return { side, turn: this.turn, cells: this.cells.map(p => p && { side: p.side, rank: p.side === side || p.seen ? p.rank : 0, moved: p.moved, seen: p.seen, ...(this.kit && { still: !!p.still }) }), lost: { 1: [...this.lost[1]], [-1]: [...this.lost[-1]] }, recent: this.log.filter(m => !m.act && !(m.veiled && m.side !== side)).slice(-12).map(({ side: s, from, to }) => ({ side: s, from, to })), count: this.log.length, ponds: [...this.ponds], mud: this.sky.mud,
      kit: this.kit && { mine: { ...this.kit[side] }, his: { ...this.kit[-side] } }, bogged: this.cells.map((p, s) => p?.side === side && this.bogged(s) ? s : -1).filter(s => s >= 0),
      // somebody known went into the smoke: his rank, and the squares where he may be now, the likeliest first
      fog: this.fog.filter(f => f.side !== side).map(f => ({ rank: f.rank, squares: this.cells.map((p, s) => p && p.side === f.side && !p.seen && f.ids.includes(p.id) ? s : -1).filter(s => s >= 0).sort((a, b) => (this.cells[b].id === f.first) - (this.cells[a].id === f.first)) })) };
  }
  save() { return JSON.stringify({ cells: this.cells, turn: this.turn, log: this.log, lost: this.lost, winner: this.winner, reason: this.reason, quiet: this.quiet, kit: this.kit, sky: this.sky, fog: this.fog, ponds: this.ponds }); }
  static load(text) { const g = new Game(), d = JSON.parse(text); if (d.cells?.length !== SIZE) throw Error('bad save'); return Object.assign(g, d); }
}
// Does this list hold exactly one army?
export const complete = ranks => ranks.length === 40 && COUNT.every((n, r) => !r || ranks.filter(x => x === r).length === n);
