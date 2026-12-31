// The rules, with nothing to see: a six by six island, things that join in pairs, boxes, wishes and coins.
import { SECRETS, REWARD } from './secrets.js';
export const N = 6, CELLS = N * N;
export const CHAINS = { home: 8, green: 6, life: 6 }, KINDS = Object.keys(CHAINS);
export const at = (r, c) => r * N + c, row = i => Math.floor(i / N), col = i => i % N;

export const beside = i => [row(i) > 0 ? i - N : -1, row(i) < N - 1 ? i + N : -1, col(i) > 0 ? i - 1 : -1, col(i) < N - 1 ? i + 1 : -1].filter(j => j >= 0);

// Land still under clouds, and the first thing that lifts each cloud.
const strip = f => [1, 2, 3, 4].map(f);
export const PATCHES = [
  { cells: strip(i => at(i, 5)), need: { kind: 'home', level: 3 } },
  { cells: strip(i => at(i, 0)), need: { kind: 'life', level: 4 } },
  { cells: strip(i => at(0, i)), need: { kind: 'green', level: 5 } },
  { cells: strip(i => at(5, i)), need: { kind: 'home', level: 6 } },
  { cells: [at(0, 0), at(0, 5), at(5, 0), at(5, 5)], need: { kind: 'home', level: 7 } },
];
export const UPGRADES = {
  fast: { max: 6, cost: n => Math.round(30 * 2.05 ** n), every: n => 2.8 * .87 ** n }, // seconds for one box
  good: { max: 6, cost: n => Math.round(50 * 2.2 ** n), odds: n => [.02 + n * .06, n > 3 ? (n - 3) * .05 : 0] }, // chance of level 2 and of level 3
  luck: { max: 5, cost: n => Math.round(45 * 2.3 ** n), odds: n => n * .06 }, // chance that a join gives a box back
};
export const STORE = 20, START = 8;
export const worth = level => Math.round(1.75 ** level); // coins for making a thing
export const price = t => t.kind === 'star' ? 15 : Math.max(1, Math.round(worth(t.level) * .7));
export const top = t => t.level === CHAINS[t.kind];
export const same = (a, b) => !!a && !!b && a !== b && a.kind === b.kind && a.level === b.level && a.kind !== 'star' && !top(a);
export const joins = (a, b) => same(a, b) || (!!a && !!b && a !== b && ((a.kind === 'star' && b.kind !== 'star' && !top(b)) || (b.kind === 'star' && a.kind !== 'star' && !top(a))));

export class Game {
  constructor(saved, rnd = Math.random, isle = 'valley') {
    this.rnd = rnd; this.id = 1; this.isle = isle; this.found = []; this.bow = 0; this.sky = 45; this.hush = 110; this.pay = 9;
    Object.assign(this, { coins: 0, charge: START, cells: Array(CELLS).fill(null), open: Array(PATCHES.length).fill(false), best: { home: 0, green: 0, life: 0 }, up: { fast: 0, good: 0, luck: 0 }, wish: null, granted: 0, joined: 0, wonder: false, calm: 6 });
    if (saved) this.load(saved);
  }
  save() { const { coins, charge, cells, open, best, up, wish, granted, joined, wonder, found } = this; return JSON.parse(JSON.stringify({ coins, charge, cells: cells.map(t => t && [t.kind, t.level]), open, best, up, wish, granted, joined, wonder, found })); }
  // A damaged save must never stop the game: whatever does not make sense is left out.
  load(s) {
    const int = (v, lo, hi, d) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d;
    this.coins = int(s.coins, 0, 1e9, 0); this.charge = Number.isFinite(s.charge) ? Math.min(STORE, Math.max(0, s.charge)) : START; this.granted = int(s.granted, 0, 1e6, 0); this.joined = int(s.joined, 0, 1e9, 0); this.wonder = !!s.wonder;
    PATCHES.forEach((_, i) => { this.open[i] = !!s.open?.[i]; }); for (const k of KINDS) this.best[k] = int(s.best?.[k], 0, CHAINS[k], 0); for (const k in UPGRADES) this.up[k] = int(s.up?.[k], 0, UPGRADES[k].max, 0);
    if (Array.isArray(s.cells)) s.cells.slice(0, CELLS).forEach((t, i) => { if (!t || !this.free(i)) return; const [kind, level] = t; if (kind === 'star') this.cells[i] = this.make('star', 1); else if (CHAINS[kind] && level >= 1 && level <= CHAINS[kind]) this.cells[i] = this.make(kind, Math.floor(level)); });
    if (Array.isArray(s.found)) this.found = SECRETS[this.isle].map(q => q.id).filter(id => s.found.includes(id));
    const w = s.wish; if (w && Array.isArray(w.want) && w.want.length && w.want.every(q => CHAINS[q.kind] && q.level >= 1 && q.level <= CHAINS[q.kind] && q.n >= 1 && q.n <= 3)) this.wish = { who: int(w.who, 0, 99, 0), want: w.want.map(({ kind, level, n }) => ({ kind, level, n })), coins: int(w.coins, 1, 1e6, 10), star: !!w.star };
  }
  make(kind, level) { return { id: this.id++, kind, level }; }
  land(i) { const p = PATCHES.findIndex(q => q.cells.includes(i)); return i >= 0 && i < CELLS && (p < 0 || this.open[p]); }
  free(i) { return this.land(i) && !this.cells[i]; }
  room() { return this.cells.flatMap((t, i) => this.free(i) ? [i] : []); }
  get every() { return UPGRADES.fast.every(this.up.fast); }
  // Time goes by: boxes come in, up to a full store. Returns how many whole ones came.
  tick(dt) { const a = Math.floor(this.charge); this.charge = Math.min(STORE, this.charge + dt / this.every); if (!this.wish && (this.calm -= dt) <= 0) this.ask(); return Math.floor(this.charge) - a; }
  // One box comes down on a free square. What is in it leans a little towards what the visitor would like to see.
  drop() {
    const room = this.room(); if (!room.length) return { no: 'room' }; if (this.charge < 1) return { no: 'box' };
    this.charge -= 1; const i = room[Math.floor(this.rnd() * room.length)], w = { home: .46, green: .28, life: .26 };
    if (this.wish) for (const q of this.wish.want) w[q.kind] += .1; let r = this.rnd() * (w.home + w.green + w.life), kind = 'home'; for (const k of KINDS) { if ((r -= w[k]) < 0) { kind = k; break; } }
    const early = !this.joined && this.cells.filter(Boolean).length < 2; if (early) kind = 'home'; // the first two always make a pair
    const [two, three] = UPGRADES.good.odds(this.up.good), q = this.rnd(), level = early ? 1 : q < three ? 3 : q < three + two ? 2 : 1;
    this.cells[i] = this.make(kind, level); return { at: i, thing: this.cells[i], news: this.note(this.cells[i]) };
  }
  // Something is on the island: is it the first of its kind, and does a cloud lift for it?
  note(t) {
    if (t.kind === 'star') return null; const first = t.level > this.best[t.kind]; if (first) this.best[t.kind] = t.level;
    const lifted = PATCHES.flatMap((p, i) => !this.open[i] && this.best[p.need.kind] >= p.need.level ? [i] : []); for (const i of lifted) this.open[i] = true;
    const wonder = !this.wonder && t.kind === 'home' && top(t); if (wonder) this.wonder = true; return { first, lifted, wonder };
  }
  // Carry what is on a to b: it joins, moves, or the two change places.
  move(a, b) {
    const x = this.cells[a], y = this.cells[b]; if (!x || a === b || !this.land(b)) return null;
    if (!y) { this.cells[b] = x; this.cells[a] = null; return { how: 'move' }; }
    if (!joins(x, y)) { this.cells[a] = y; this.cells[b] = x; return { how: 'swap' }; }
    const base = x.kind === 'star' ? y : x, t = this.make(base.kind, base.level + 1), coins = worth(t.level) * (this.bow > 0 ? 2 : 1); this.cells[a] = null; this.cells[b] = t; this.coins += coins; this.joined++;
    const lucky = this.charge < STORE - 1 && this.rnd() < UPGRADES.luck.odds(this.up.luck); if (lucky) this.charge += 1;
    return { how: 'join', thing: t, coins, lucky, news: this.note(t) };
  }
  sell(i) { const t = this.cells[i]; if (!t || (t.kind === 'home' && top(t))) return 0; this.cells[i] = null; const c = price(t); this.coins += c; return c; }
  buy(k) { const u = UPGRADES[k], n = this.up[k]; if (n >= u.max || this.coins < u.cost(n)) return false; this.coins -= u.cost(n); this.up[k]++; return true; }
  // ---------- Visitors ----------
  count(q) { return this.cells.filter(t => t && t.kind === q.kind && t.level === q.level).length; }
  get ready() { return !!this.wish && this.wish.want.every(q => this.count(q) >= q.n); }
  // A visitor would like a picture of something the island could show soon, but does not show now.
  ask() {
    const pick = l => l[Math.floor(this.rnd() * l.length)], can = KINDS.filter(k => this.best[k] >= 2); if (!can.length) return this.calm = 4, null;
    for (let go = 0; go < 40; go++) {
      const ks = [pick(can)]; if (this.granted > 1 && this.rnd() < .6 && can.length > 1) ks.push(pick(can.filter(k => k !== ks[0])));
      const want = ks.map(kind => { const hi = Math.min(this.best[kind] + (this.rnd() < .3 ? 1 : 0), CHAINS[kind] - 1), level = Math.max(1, hi - Math.floor(this.rnd() * 3)); return { kind, level, n: level <= hi - 2 && this.rnd() < .5 ? 2 : 1 }; });
      if (want.every(q => this.count(q) >= q.n)) continue;
      const value = want.reduce((s, q) => s + worth(q.level) * q.n, 0); this.wish = { who: this.granted, want, coins: Math.round(6 + value * 2.2), star: this.granted % 3 === 2 }; return this.wish;
    }
    this.calm = 4; return null; // everything is there already: come back a little later
  }
  // The picture is taken; everything stays where it is. Sometimes the visitor leaves a star, which lifts anything by one.
  grant() {
    if (!this.ready) return null; const w = this.wish; this.coins += w.coins; this.granted++; this.wish = null; this.calm = 5; let star = -1;
    if (w.star) { const room = this.room(); if (room.length) { star = room[Math.floor(this.rnd() * room.length)]; this.cells[star] = this.make('star', 1); } else this.charge = Math.min(STORE, this.charge + 5); }
    return { ...w, at: star };
  }
  // ---------- Secrets: two that belong together, side by side ----------
  friends() {
    const out = [], is = (t, q) => t && t.kind === q[0] && t.level === q[1];
    for (const s of SECRETS[this.isle]) for (let i = 0; i < CELLS; i++) { if (!is(this.cells[i], s.a)) continue; for (const j of beside(i)) if (s.b.some(q => is(this.cells[j], q))) out.push({ s, i, j }); }
    return out;
  }
  // Which of them are new? Each is paid once; the last one of an island brings a star or two more.
  meet() { const news = this.friends().filter((f, i, l) => !this.found.includes(f.s.id) && l.findIndex(g => g.s === f.s) === i); for (const f of news) { this.found.push(f.s.id); this.coins += REWARD; f.coins = REWARD; f.all = this.found.length === SECRETS[this.isle].length; if (f.all) f.stars = [this.star(), this.star(), this.star()].filter(i => i >= 0); } return news; }
  star() { const room = this.room(); if (!room.length) return -1; const i = room[Math.floor(this.rnd() * room.length)]; this.cells[i] = this.make('star', 1); return i; }
  // ---------- Things that come by: a gift in the sky, and rain with a rainbow after it ----------
  // Time for both. Returns what begins now: 'gift', 'rain', 'pay' (friends side by side bring a coin or two), or nothing.
  passing(dt) {
    if (this.bow > 0) this.bow = Math.max(0, this.bow - dt); if (!this.joined) return null;
    if ((this.sky -= dt) <= 0) { this.sky = 55 + this.rnd() * 35; return 'gift'; } if ((this.hush -= dt) <= 0) { this.hush = 170 + this.rnd() * 60; return 'rain'; }
    if ((this.pay -= dt) <= 0) { this.pay = 9; return 'pay'; } return null;
  }
  // What the gift from the sky holds: mostly boxes, sometimes coins, now and then a star.
  unwrap() { const q = this.rnd(); if (q < .12) { const at = this.star(); if (at >= 0) return { star: at }; } if (q < .4) { const coins = 15 + 5 * Math.max(...KINDS.map(k => this.best[k])); this.coins += coins; return { coins }; } const n = Math.min(4, Math.floor(STORE - this.charge)); if (n < 2) { this.coins += 20; return { coins: 20 }; } this.charge += n; return { boxes: n }; }
  // Rain: up to three small green things come up by themselves, but the last free squares stay free. Then the rainbow, and coins count double.
  rain() { const up = []; for (let n = 0; n < 3; n++) { const room = this.room(); if (room.length < 5) break; const i = room[Math.floor(this.rnd() * room.length)]; this.cells[i] = this.make('green', this.best.green > 3 && this.rnd() < .4 ? 2 : 1); up.push(i); this.note(this.cells[i]); } return up; }
  rainbow() { this.bow = 40; }
  earn() { const n = new Set(this.friends().map(f => f.s.id)).size; this.coins += n * 2; return n; }
  pass() { this.wish = null; this.calm = 3; }
  pairs() { const out = []; for (let i = 0; i < CELLS; i++) for (let j = i + 1; j < CELLS; j++) if (joins(this.cells[i], this.cells[j])) out.push([i, j]); return out; }
}
