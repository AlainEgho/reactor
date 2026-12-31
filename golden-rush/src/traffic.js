// The other drivers. Each keeps to a lane, holds a distance, signals, and swings over along a curve when there is room.
import { KINDS, NAMES } from './kinds.js';
import { OURS, THEIRS, laneX, laneDir, nearLane, FIRST, LAST, quiet, onPath, changeLength, dice } from './paths.js';

export const AHEAD = 520, BEHIND = 150;
// Traffic comes in waves: open road, steady, rush hour. gap: how much longer or shorter the space between cars is there.
export const WAVES = { light: 2.7, medium: 1.3, heavy: .74 }, WAVE = 650;
let ids = 1;

export class Traffic {
  constructor({ rand = dice(1), level = 0 } = {}) { this.rand = rand; this.level = level; this.cars = []; this.think = 0; this.first = Math.floor(rand() * 1e6); }
  // Which wave lies at s. Every three waves hold one of each, in an order that changes; the run starts with a medium one.
  wave(s) {
    const n = Math.max(0, Math.floor(s / WAVE)); if (n === 0) return 'medium'; const m = n - 1, h = ((this.first + Math.floor(m / 3) * 7919) >>> 0) % 6, order = [['light', 'heavy', 'medium'], ['heavy', 'light', 'medium'], ['light', 'medium', 'heavy'], ['heavy', 'medium', 'light'], ['light', 'heavy', 'medium'], ['heavy', 'light', 'medium']][h]; return order[m % 3];
  }

  // Metres of free road left in front of each new car; shorter as the run goes on.
  space(lane, s = 0) { return WAVES[this.wave(s)] * (41 - 15 * this.level) * (.45 + 1.1 * this.rand()) * (quiet(lane) ? 5.5 - 1.5 * this.level : 1); }
  pace(lane) { const base = quiet(lane) ? 19 : lane === 5 || lane === 0 ? 17.5 : lane === 4 || lane === 1 ? 20 : 22.5; return base + this.level * 2; }

  pick(lane) {
    let sum = 0; const outer = lane === 5 || lane === 0, w = NAMES.map(k => sum += KINDS[k].share * (KINDS[k].mass > 5 ? quiet(lane) ? .2 : (outer ? 2.2 : lane === 3 || lane === 2 ? .25 : 1) : 1));
    const r = this.rand() * sum; return NAMES[w.findIndex(q => r < q)];
  }
  make(kind, lane, s, v) {
    const K = KINDS[kind], r = this.rand;
    return { id: ids++, kind, len: K.len, wid: K.wid, hgt: K.hgt, mass: K.mass, lane, to: lane, u: 0, span: 1, dir: laneDir(lane), s, v: v ?? this.pace(lane) * K.v, want: this.pace(lane) * K.v * r.in(.9, 1.1 + .12 * this.level),
      x: laneX(lane), yaw: 0, acc: 0, brake: 0, signal: 0, wait: 0, mood: 1, moodT: r.in(1, 9), plan: lane, calm: r.in(0, 4), look: r(), nudge: 0, nudgeV: 0, shake: 0, hit: 0, near: 9, cop: null, tumble: null, px: 0, ps: s };
  }
  add(kind, lane, s, v) { const c = this.make(kind, lane, s, v); c.px = c.x; this.cars.push(c); return c; }

  // Everything standing or driving in a lane, in driving order: the first car ahead of s, and how far off it is.
  leader(lane, s, dir, self, extra) {
    let best = null, gap = 1e9;
    for (const c of this.cars) {
      if (c === self || (c.lane !== lane && c.to !== lane && !(c.loose && Math.abs(c.x - laneX(lane)) < (c.wid + 1.9) / 2))) continue;
      const d = (c.s - s) * dir; if (d > 0 && d < gap + c.len / 2) { gap = d - c.len / 2; best = c; }
    }
    if (extra && Math.abs(extra.x - laneX(lane)) < (extra.wid + 1.9) / 2) { const d = (extra.s - s) * dir; if (d > 0 && d < gap + extra.len / 2) { gap = d - extra.len / 2; best = extra; } }
    return best ? { car: best, gap, v: (best.dir || 1) === dir ? best.v : -best.v } : null;
  }

  // Is there room to move over? The player gets extra: nobody pulls out right in front of a car that can't stop.
  room(c, lane, player) {
    if (laneDir(lane) !== c.dir) return false;
    const K = KINDS[c.kind], front = 5 + c.v * .45 * (1.25 - K.bold), back = 4 + c.v * .4 * (1.25 - K.bold);
    for (const o of this.cars) {
      if (o === c || (o.lane !== lane && o.to !== lane && !o.loose)) continue;
      if (o.loose && Math.abs(o.x - laneX(lane)) > (o.wid + c.wid) / 2 + .4) continue;
      const d = (o.s - c.s) * c.dir, reach = (o.len + c.len) / 2;
      if (d >= 0 ? d < reach + front + Math.max(0, c.v - o.v) * 1.6 : -d < reach + back + Math.max(0, o.v - c.v) * 1.8) return false;
    }
    if (player) {
      const d = (player.s - c.s) * c.dir, close = c.dir > 0 ? player.v - c.v : player.v + c.v, hold = c.kind === 'taxi' ? 1.15 : 1.5;
      if (d < 0 ? -d < (player.len + c.len) / 2 + 7 + Math.max(0, close) * hold : d < (player.len + c.len) / 2 + 9) if (Math.abs(player.x - laneX(lane)) < 3.1 || c.dir < 0) return false;
    }
    return true;
  }

  // The player flashes the high beams. The first driver ahead in that lane makes up their mind: move over, or stay.
  flash(p) {
    const lane = nearLane(p.x), dir = laneDir(lane), l = this.leader(lane, p.s, 1, null); if (!l || l.gap - p.len / 2 > (dir > 0 ? 75 : 130)) return null; const c = l.car; if (c.loose || c.tumble || c.hold || c.cop?.chase || c.asked > 0 || c.to !== c.lane) return { car: c, answer: 'busy' };
    const yes = this.rand() < KINDS[c.kind].kind + (c.asks || 0) * .12 * (KINDS[c.kind].kind > 0); c.asks = (c.asks || 0) + 1; c.blink = .5;
    if (yes) { c.asked = 5; c.calm = 9; return { car: c, answer: 'yes' }; } if (this.rand() < .3 && dir > 0) c.tap = .35; return { car: c, answer: 'no' };
  }

  // The horn. Whoever is about to cut in stays put; the driver ahead may wake up and push on, or give up the lane; some honk back.
  honk(p) {
    const lane = nearLane(p.x), r = this.rand; let held = 0, moved = null, back = null;
    for (const c of this.cars) { if (c.loose || c.tumble || c.hold || c.cop?.chase || c.to !== c.lane) continue; const d = c.s - p.s; if (c.plan !== c.lane && c.plan === lane && d > -8 && d < 45) { c.plan = c.lane; c.signal = 0; c.calm = 4; held++; } }
    const l = this.leader(lane, p.s, 1, null), c = l?.car; if (c && c.dir > 0 && l.gap - p.len / 2 < 40 && !c.loose && !c.tumble && !c.hold && !c.cop?.chase && !(c.heard > 0)) { c.heard = 2.5; const q = r(), k = KINDS[c.kind].kind; if (q < k * .3) { c.asked = 4; moved = 'aside'; } else if (q < .15 + k * .7) { c.mood = 1.4; c.moodT = 5; c.tap = 0; moved = 'faster'; } if ((c.kind === 'taxi' && r() < .6) || r() < .12) back = c; }
    return { held, moved, back };
  }

  step(dt, player, { siren = [] } = {}) {
    const cars = this.cars;
    for (const c of cars) {
      c.px = c.x; c.ps = c.s; c.pyaw = c.yaw; if (c.hit > 0) c.hit -= dt; if (c.blink > 0) c.blink -= dt; if (c.asked > 0) c.asked -= dt; if (c.race > 0) c.race -= dt; if (c.heard > 0) c.heard -= dt;
      if (c.tumble || c.loose) continue;
      const K = KINDS[c.kind], lead = this.leader(c.lane, c.s, c.dir, c, player), also = c.to !== c.lane ? this.leader(c.to, c.s, c.dir, c, player) : null;
      // Speed: free road pulls towards the wanted speed, the car in front pushes back.
      if ((c.moodT -= dt) <= 0) this.changeMind(c, player);
      const free = 1 - (c.v / Math.max(1, c.race > 0 ? Math.min(46, player.v * 1.01) : c.want * (c.hurry || c.mood))) ** 4, zest = c.race > 0 ? 3.6 : c.hurry > 1.4 ? 2.7 : 1.6 * (c.mood > 1.1 ? 1.4 : 1); let a = zest * free;
      for (const l of [lead, also]) if (l) {
        const gap = Math.max(.3, l.gap - c.len / 2), wish = 2.4 + c.v * .75 + Math.max(0, c.v * (c.v - l.v) / 7.5);
        a = Math.min(a, zest * (free - (wish / gap) ** 2));
      }
      if (c.stop) a = Math.min(a, -5); if (c.tap > 0) { c.tap -= dt; a = Math.min(a, -3); } // a dab on the brakes says no
      a = Math.max(-9, Math.min(2.2, a)); c.acc += (a - c.acc) * Math.min(1, dt * 9); c.v = Math.max(0, c.v + c.acc * dt); if (c.v === 0 && c.acc < 0) c.acc = 0;
      c.brake = c.acc < -.7 ? 1 : Math.max(0, c.brake - dt * 5);
      c.s += c.v * c.dir * dt;
      // Lane changes: think, signal, look again, then go.
      if (c.to !== c.lane) {
        c.u += c.v * dt / c.span; if (c.v < 1) c.u += dt * .25;
        if (c.u >= 1) { c.lane = c.plan = c.to; c.u = 0; c.signal = 0; c.calm = c.asked > 0 ? 6 : this.rand.in(1.5, 5); if (c.asked > 0) { c.asked = 0; c.letBy = true; } }
      } else if (c.plan !== c.lane) {
        c.wait -= dt; if (c.wait <= 0) { if (this.room(c, c.plan, player)) { c.to = c.plan; c.u = 0; c.span = changeLength(c.v, K.bold); } else if (c.wait < -1.6) { c.plan = c.lane; c.signal = 0; c.calm = 1.5; } }
      } else if (c.asked > 0) { // letting the player by: the slower side first, the other if that is full, a little faster until there is room
        if ((c.askT = (c.askT || 0) - dt) <= 0) { c.askT = .15; const to = [c.lane + c.dir, c.lane - c.dir].find(q => q >= FIRST && q <= LAST && this.room(c, q, player)); if (to !== undefined) { c.plan = to; c.wait = .3; c.signal = Math.sign(to - c.lane) * c.dir; } else if (!c.hurry && c.dir > 0) { c.hurry = 1.3; c.hurryT = .8; } }
      } else if ((c.calm -= dt) <= 0) {
        c.calm = .25; const stuck = lead && lead.gap < 30 && lead.v < c.want - 2 ? 3.5 : 1, flee = siren.some(q => q.dir === c.dir && Math.abs(q.x - c.x) < 2 && (c.s - q.s) * c.dir > 0 && (c.s - q.s) * c.dir < 60) ? 12 : 1;
        if (this.rand() < K.rest * stuck * flee * (.7 + this.level * 1.1) * .25 * (c.cop ? 0 : 1)) {
          const side = this.rand() < .5 ? 1 : -1, to = [c.lane + side, c.lane - side].find(q => q >= FIRST && q <= LAST && (!quiet(q) || flee > 1 || this.rand() < .15) && this.room(c, q, player));
          if (to !== undefined) { c.plan = to; c.wait = K.late * this.rand.in(.8, 1.2); c.signal = Math.sign(to - c.lane) * c.dir; }
        }
      }
      const p = onPath(c.lane, c.to, c.u, c.span, c.dir);
      // A knock pushes the car aside for a moment; the driver catches it.
      c.nudgeV += (-c.nudge * 26 - c.nudgeV * 5) * dt; c.nudge += c.nudgeV * dt;
      c.x = p.x + c.nudge; c.yaw = p.yaw + c.nudgeV * .035 * c.dir;
    }
    if ((this.think -= dt) <= 0) { this.think = .2; this.openWay(player); this.separate(); }
  }

  // Nobody drives at one speed for long. Some look at their phone and drift down, some wake up and push on, some lift for no reason; a fast car you pass may want a race.
  changeMind(c, player) {
    const r = this.rand, q = r(), heavy = c.mass > 5; c.moodT = r.in(4, 13); if (c.hold || c.cop || c.stop) return;
    if (heavy) { c.mood = r.in(.88, 1.06); return; } const d = player ? c.s - player.s : 99;
    if (c.dir > 0 && ['sport', 'bike', 'taxi'].includes(c.kind) && d > -25 && d < 30 && player.v > c.v + 3 && q < .4) { c.race = r.in(3, 7); c.moodT = 9; return; }
    if (q < .2) { c.mood = r.in(.66, .82); if (r() < .6) c.tap = r.in(.25, .8); } else if (q < .42) c.mood = r.in(1.14, 1.34); else if (q < .52) { c.tap = r.in(.3, .7); c.mood = r.in(.9, 1); } else c.mood = r.in(.92, 1.08);
  }

  // The lanes our way must never close for good. Where cars stand side by side with no way past, the one with the most road ahead hurries on.
  openWay(player) {
    for (const c of this.cars) if (c.hurry && (c.hurryT -= .2) <= 0) c.hurry = 0;
    let s0 = player ? player.s : 0, first = true; const end = s0 + 330;
    for (let n = 0; n < 6 && s0 < end; n++) {
      const wall = this.blocked(s0, player?.wid || 1.9, end - s0); if (!wall) { if (first) this.shut = 0; return; }
      const near = Math.min(...wall.map(c => c.s)), far = Math.max(...wall.map(c => c.s + c.len / 2)); let best = null, most = -1e9; if (first) this.shut = near < s0 + 70 ? (this.shut || 0) + .2 : 0; first = false; const push = Math.min(.7, this.shut * .16);
      for (const c of wall) { if (c.loose || c.tumble || c.hold) continue; const l = this.leader(c.lane, c.s, c.dir, c, null), g = Math.min(80, l ? l.gap - c.len / 2 : 400) + (c.hurry ? 25 : 0) + (c.s - near) * .8 - c.mass; if (g > most) { most = g; best = c; } }
      if (best) {
        best.hurry = 1.75 + push; best.hurryT = 1.8; best.tap = 0; for (let c = best, i = 0; i < 3; i++) { const l = this.leader(c.lane, c.s, 1, c, null); if (!l || l.car.loose || l.car.hold || l.gap - c.len / 2 > 26) break; c = l.car; c.hurry = 1.8 + push; c.hurryT = 1.8; c.tap = 0; }
        for (const c of wall) if (c !== best && !c.hurry && !c.hold) { c.hurry = .76 - push * .4; c.hurryT = .8; } // the others ease off
      }
      s0 = Math.max(far, s0 + 12);
    }
  }
  // Can a car get from s0 to 170 metres on? Lanes are cut into 3 m steps; moving over takes four of them. Returns the cars in the way, or null.
  blocked(s0, wid = 1.9, reach = 170) {
    const n = Math.ceil(reach / 3), full = OURS.map(() => new Array(n).fill(null)), pad = 1.5;
    const m4 = OURS.length; for (const c of this.cars) for (let l = 0; l < m4; l++) {
      if (Math.abs(c.x - laneX(3 + l)) > (c.wid + wid) / 2) continue;
      const a = Math.floor((c.s - c.len / 2 - pad - s0) / 3), b = Math.floor((c.s + c.len / 2 + pad - s0) / 3);
      for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) full[l][i] = c;
    }
    let open = OURS.map(() => true), last = 0;
    for (let i = 0; i < n; i++) {
      const next = open.map((o, l) => o && !full[l][i]);
      for (let l = 0; l < m4; l++) if (!full[l][i] && !next[l]) for (const m of [l - 1, l + 1]) if (open[m]) { let ok = true; for (let k = Math.max(0, i - 3); k <= i; k++) if (full[m][k] || full[l][k]) ok = false; if (ok) next[l] = true; }
      // At the very start any lane will do: the player may already be past a car.
      if (i < 5) for (let l = 0; l < m4; l++) if (!full[l][i]) next[l] = true;
      if (!next.some(Boolean)) { if (i < 6) { open = OURS.map(() => true); continue; } return [...new Set(OURS.map((_, l) => l).flatMap(l => [full[l][i], full[l][Math.max(0, i - 1)], full[l][Math.max(0, i - 3)]]).filter(Boolean))]; }
      open = next; last = i;
    }
    return null;
  }

  // Last resort: two cars that still ended up inside each other are eased apart.
  separate() {
    for (const lane of [...OURS, ...THEIRS]) {
      const row = this.cars.filter(c => !c.loose && !c.tumble && (c.lane === lane || c.to === lane)).sort((a, b) => (a.s - b.s) * laneDir(lane));
      for (let i = 0; i < row.length - 1; i++) { const a = row[i], b = row[i + 1], gap = (b.s - a.s) * a.dir - (a.len + b.len) / 2; if (gap < .4) { a.v = Math.min(a.v, b.v * .8); if (gap < 0) a.s -= a.dir * Math.min(.1, -gap); } }
    }
  }

  // Keep the road filled around the player, and forget what is long gone.
  fill(s0, v0 = 30, { keep = [], first = false } = {}) {
    this.cars = this.cars.filter(c => (c.s > s0 - BEHIND - 40 && c.s < s0 + AHEAD + 90) || (c.cop && c.cop.chase));
    for (const lane of [...OURS, ...THEIRS]) {
      if (keep.includes(lane)) continue;
      const row = this.cars.filter(c => c.lane === lane || c.to === lane); let lo = 1e9, hi = -1e9;
      for (const c of row) { lo = Math.min(lo, c.s - c.len / 2); hi = Math.max(hi, c.s + c.len / 2); }
      if (first || !row.length) { if (!row.length) hi = s0 + (first ? (lane > 2 ? 45 : 110) : AHEAD); }
      let n = 0;
      while (hi < s0 + AHEAD && n++ < 40) {
        const kind = this.pick(lane), len = KINDS[kind].len, s = hi + 7 + this.space(lane, hi) + len / 2, v = this.pace(lane) * KINDS[kind].v;
        if (s > s0 + AHEAD + 60) break;
        const c = this.add(kind, lane, s, v); if (lane > 2) for (let k = 0; k < 5 && this.blocked(c.s - 60, 1.9, 110); k++) c.s = c.ps += 9; // never set down a closed row
        hi = c.s + len / 2;
      }
      // Someone also comes up from behind when the player is slower than the lane.
      if (!first && lane > 2 && v0 < this.pace(lane) && lo > s0 - 60 && lo < 1e8) { const kind = this.pick(lane), len = KINDS[kind].len; this.add(kind, lane, Math.min(s0 - BEHIND, lo - 30 - len), this.pace(lane)); }
    }
  }
}
