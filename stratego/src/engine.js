// The rules: a 10 by 10 field with two lakes, forty hidden pieces a side, and one flag to find.
export const SPY = 1, SCOUT = 2, MINER = 3, SERGEANT = 4, LIEUTENANT = 5, CAPTAIN = 6, MAJOR = 7, COLONEL = 8, GENERAL = 9, MARSHAL = 10, BOMB = 11, FLAG = 12;
export const COUNT = [0, 1, 8, 5, 4, 4, 4, 3, 2, 1, 1, 6, 1]; // how many of each rank an army has
export const N = 10, SIZE = 100;
export const at = (f, r) => r * N + f, file = s => s % N, row = s => Math.floor(s / N);
export const isLake = s => (row(s) === 4 || row(s) === 5) && [2, 3, 6, 7].includes(file(s));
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
export function reach(s, side, scout, cell) {
  const out = [], f = file(s), r = row(s);
  for (const [df, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = 1; n < (scout ? N : 2); n++) {
    const x = f + df * n, y = r + dr * n; if (x < 0 || y < 0 || x >= N || y >= N) break; const q = at(x, y); if (isLake(q)) break;
    const who = cell(q); if (who === side) break; out.push(q); if (who) break;
  }
  return out;
}

const QUIET = 300; // turns without a single attack, both sides together, before the game is called off
export class Game {
  constructor() { this.cells = Array(SIZE).fill(null); this.turn = 1; this.log = []; this.lost = { 1: [], [-1]: [] }; this.winner = null; this.reason = ''; this.quiet = 0; }
  // ranks: forty numbers, from the owner's back row to the front, left to right as side 1 sees it (turned round for side -1).
  place(side, ranks) { home(side).forEach((s, i) => { this.cells[s] = { id: side * (i + 1), side, rank: ranks[i], moved: false, seen: false }; }); return this; }
  ranks(side) { return home(side).map(s => this.cells[s]?.rank); }
  // A piece may not shuttle between the same two squares more than three turns running.
  shuttles(from, to) {
    const own = this.log.filter(m => m.side === this.turn).slice(-3); if (own.length < 3) return false;
    return own[2].from === to && own[2].to === from && own[1].from === from && own[1].to === to && own[0].from === to && own[0].to === from;
  }
  movesFrom(s) { const p = this.cells[s]; if (this.winner !== null || !p || p.side !== this.turn || !movable(p.rank)) return []; return reach(s, p.side, p.rank === SCOUT, q => this.cells[q]?.side || 0).filter(to => !this.shuttles(s, to)); }
  moves() { const out = []; for (let s = 0; s < SIZE; s++) for (const to of this.movesFrom(s)) out.push({ from: s, to }); return out; }
  play(from, to) {
    if (!this.movesFrom(from).includes(to)) throw Error(`illegal ${name(from)} ${name(to)}`);
    const p = this.cells[from], foe = this.cells[to], far = Math.abs(file(to) - file(from)) + Math.abs(row(to) - row(from)) > 1, e = { side: p.side, from, to, id: p.id };
    this.cells[from] = null; p.moved = true; if (far) p.seen = true; // only a scout can run
    if (!foe) { this.cells[to] = p; this.quiet++; } else {
      const q = fight(p.rank, foe.rank); p.seen = foe.seen = true; Object.assign(e, { rank: p.rank, foe: foe.rank, foeId: foe.id, result: q }); this.quiet = 0;
      if (q <= 0) this.lost[p.side].push(p.rank); if (q >= 0) this.lost[foe.side].push(foe.rank);
      this.cells[to] = q > 0 ? p : q < 0 ? foe : null;
      if (foe.rank === FLAG) this.end(p.side, 'flag');
    }
    this.log.push(e); this.turn = -this.turn; if (this.winner === null) this.judge(); return e;
  }
  judge() {
    if (this.moves().length) { if (this.quiet >= QUIET) this.end(0, 'quiet'); return; }
    this.turn = -this.turn; const other = this.moves().length; this.turn = -this.turn; this.end(other ? -this.turn : 0, 'stuck');
  }
  end(w, why) { this.winner = w; this.reason = why; }
  // Only what one side can know: its own army, and for the other side where they stand, whether they moved, and what has been seen.
  view(side) {
    return { side, turn: this.turn, cells: this.cells.map(p => p && { side: p.side, rank: p.side === side || p.seen ? p.rank : 0, moved: p.moved, seen: p.seen }), lost: { 1: [...this.lost[1]], [-1]: [...this.lost[-1]] }, recent: this.log.slice(-12).map(({ side: s, from, to }) => ({ side: s, from, to })) };
  }
  save() { return JSON.stringify({ cells: this.cells, turn: this.turn, log: this.log, lost: this.lost, winner: this.winner, reason: this.reason, quiet: this.quiet }); }
  static load(text) { const g = new Game(), d = JSON.parse(text); if (d.cells?.length !== SIZE) throw Error('bad save'); return Object.assign(g, d); }
}
// Does this list hold exactly one army?
export const complete = ranks => ranks.length === 40 && COUNT.every((n, r) => !r || ranks.filter(x => x === r).length === n);
