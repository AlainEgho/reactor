// One flight through one level: what is out there, what hits what, and what it scores. No drawing; the picture listens to events.
import { clamp, mix, rng, wrap } from './math.js';
import { Route } from './route.js';
import { City, plan, gap } from './city.js';
import { Flight, FEEL, PLANES, pilot } from './flight.js';
import { Rival } from './rival.js';
import { shoreOf } from './levels.js';

export const STEP = 1 / 120, RING = 27, LOAD = 2.6, BLAST = 42; // LOAD: seconds until the next missile, BLAST: how far its explosion reaches
// r: how big it is for a bolt, hp: bolts it takes, pts: what it is worth, hurt: what touching it costs.
export const KIND = {
  balloon: { r: 11, hp: 1, pts: 150, hurt: 0 }, drone: { r: 9, hp: 2, pts: 250, hurt: 18 }, runner: { r: 10, hp: 3, pts: 400, hurt: 20 }, mine: { r: 8, hp: 2, pts: 150, hurt: 22 }, pylon: { r: 12, hp: 7, pts: 700, hurt: 30 }, node: { r: 17, hp: 14, pts: 2000, hurt: 30 }, core: { r: 52, hp: 70, pts: 10000, hurt: 34 },
};
// Everything about a level that never changes; one can fly it again and again without building it twice.
export function world(level) { const route = new Route(level.segs), city = new City(route, { seed: level.seed, parts: level.parts, shore: shoreOf(level), end: level.core ? route.at(route.len - 1650).z : null }), line = plan(city, { seed: level.seed }); return { level, route, city, line }; }

export class Run {
  // from: number of the checkpoint to start behind (0: the beginning); carry: what was scored by then.
  constructor(world, { plane = 'vanguard', seed = 1, from = 0, carry = null, assist = true } = {}) {
    Object.assign(this, { world, L: world.level, assist, seed }); const { route, line } = world, L = this.L; this.len = route.len; this.gates = L.gates.map((s, i) => { const q = line.at(s), p = route.at(s, q.lat); return { i, s, lat: q.lat, x: p.x, y: q.y, z: p.z, h: p.h, done: from > i, ring: false, last: i === L.gates.length - 1 }; });
    const s = this.s = from ? L.gates[from - 1] + 12 : 0, q = line.at(s), p = route.at(s, q.lat); this.f = new Flight(plane, L.speed, { ...p, y: q.y }); this.v0 = this.f.cruise; this.lat = q.lat; this.max = PLANES[plane].hull; this.hp = this.max; this.state = 'fly'; this.t = 0; this.auto = 0; this.after = 0; this.gate = from; this.from = from;
    this.score = { points: 0, kills: 0, sparks: 0, rings: 0, close: 0, best: 1, shots: 0, hits: 0, hurt: 0, style: 0, ...carry }; this.chain = 0; this.mult = 1; this.saved = { from, carry: { ...this.score } };
    this.bolts = []; this.missiles = []; this.load = 0; this.rack = 1; this.orbs = []; this.things = []; this.fences = []; this.vents = []; this.sparks = []; this.events = []; this.safe = 1.5; this.cool = 0; this.flareAt = 0; this.near = 99; this.closeT = 0; this.warnAt = 0; this.gust = { t: 9, side: 0, k: 0 }; this.id = 0; this.gun = 1; this.core = null; this.sun = 0;
    this.rng = rng(seed * 977 + L.id); this.rival = L.rival ? new Rival(this) : null; if (this.rival && from) this.rival.skip(s); this.fill();
  }
  tell(type, o = {}) { this.events.push({ type, ...o }); } take() { const e = this.events; this.events = []; return e; }
  place(s, lat, y) { const p = this.world.route.at(s, lat); return { s, lat, x: p.x, y, z: p.z, h: p.h }; }
  add(kind, s, lat, y, o = {}) { const t = { id: ++this.id, kind, ...KIND[kind], ...this.place(s, lat, y), y0: y, lat0: lat, t: this.rng() * 9, hitT: 0, ...o }; t.full = t.hp; this.things.push(t); return t; }
  spark(s, lat, y, o = {}) { this.sparks.push({ id: ++this.id, kind: 'spark', ...this.place(s, lat, y), ...o }); }
  // Lays out the challenges, harder further in. Every one leaves the safe line open, or can be shot away.
  fill() {
    const L = this.L, r = this.rng, { line, route } = this.world, menu = Object.entries(L.menu), sum = menu.reduce((a, b) => a + b[1], 0), stop = L.core ? this.len - 4300 : this.len - 420; let s = L.from, n = 0, last = '';
    while (s < stop) {
      const hard = clamp(s / this.len, 0, 1), gate = L.gates.some(g => Math.abs(g - s) < 75), tunnel = route.roof(s) < 75; let k = r() * sum, kind = 'orb'; for (const [name, w] of menu) if ((k -= w) < 0) { kind = name; break; } if (kind === last && kind !== 'orb') kind = 'orb'; if (gate || (tunnel && kind !== 'mine' && kind !== 'balloon')) kind = 'orb'; last = kind; const q = line.at(s), W = route.width(s) - 10, lid = route.roof(s) - 6, fit = (l, y) => [clamp(l, -W, W), clamp(y, 14, lid)];
      if (kind === 'orb') { const m = r.int(6, 9), id = ++n; for (let i = 0; i < m; i++) { const a = line.at(s + i * 22); this.spark(s + i * 22, a.lat, a.y, { set: id, of: m }); } if (n % 3 === 0) { const a = line.at(s + m * 22 + 10); this.spark(s + m * 22 + 10, a.lat, a.y, { kind: n % 2 ? 'repair' : 'charge' }); } }
      if (kind === 'balloon') for (let i = 0, m = r.int(3, 5); i < m; i++) this.add('balloon', s + i * 26, ...fit(q.lat + r.in(-34, 34), q.y + r.in(-16, 24)));
      if (kind === 'drone') for (let i = -1; i <= 1; i++) this.add('drone', s + Math.abs(i) * 12, ...fit(q.lat + i * 24 + r.in(-4, 4), q.y + r.in(6, 20)), { shots: r() < L.shots ? .8 + r() : 0 });
      if (kind === 'convoy') { const m = r.int(3, 4 + Math.round(hard * 2)); for (let i = 0; i < m; i++) this.add('runner', s + i * 20, ...fit(q.lat, q.y), { off: [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 13, (i % 3) * 5], v: 0, life: 15, shots: r() < L.shots * .6 ? 1.5 + r() : 0 }); }
      if (kind === 'mine') { const m = 3 + Math.round(hard * 3); for (let i = 0; i < m; i++) { const [l, y] = fit(r.in(-.8, .8) * W, q.y + r.in(-30, 30)); if (Math.hypot(l - q.lat, y - q.y) > 15) this.add('mine', s + r.in(-30, 30), l, y, { bob: r.in(4, 12) }); } }
      if (kind === 'fence') { const flat = r.chance(.5), beams = [], open = 17; if (flat) for (const d of [-open - 34, -open - 17, -open, open, open + 17, open + 34]) { const y = q.y + d; if (y > 5 && y < lid + 16) beams.push([-W - 12, y, W + 12, y]); } else for (const d of [-open - 54, -open - 36, -open - 18, -open, open, open + 18, open + 36, open + 54]) { const l = q.lat + d; if (Math.abs(l) < W + 8) beams.push([l, 0, l, lid + 24]); } this.fences.push({ id: ++this.id, s, flat, beams, ...this.place(s, 0, 0), done: false, lat0: q.lat, y0: q.y, W: W + 12 }); }
      if (kind === 'vent') for (let i = 0; i < 2 + Math.round(hard * 2); i++) { const a = s + i * 42, c = line.at(a), side = i % 2 ? 1 : -1, l = clamp(c.lat + side * r.in(24, 38), -W, W); if (Math.abs(l - c.lat) > 19) this.vents.push({ id: ++this.id, ...this.place(a, l, 0), r: 10, top: r.in(90, 150), t: r() * 3, on: 0, hit: 0 }); }
      if (kind === 'pylon') { const side = q.lat > 0 ? -1 : 1; this.add('pylon', s, ...fit(side * W * .72, q.y + 12), { shots: .6 }); }
      s += mix(L.every[0], L.every[1], hard) * r.in(.8, 1.2) + (kind === 'orb' ? 60 : kind === 'convoy' ? 190 : 0);
    }
    if (L.core) { const a = this.len - 4000, c = this.len - 1900; for (const [d, l, y] of [[500, -34, 62], [950, 36, 92], [1420, -38, 104], [1560, 38, 48]]) this.add('node', a + d, l, y, { shots: 1.2 }); this.core = this.add('core', c, 0, 88, { shots: 1, shut: true }); for (let i = 0; i < 5; i++) { const e = line.at(a + 300 + i * 330); this.spark(a + 300 + i * 330, e.lat, e.y, { kind: i % 2 ? 'charge' : 'repair' }); } }
    const behind = this.s + 130; for (const k of ['things', 'sparks', 'fences', 'vents']) this[k] = this[k].filter(t => t.s > behind).sort((a, b) => a.s - b.s);
  }
  // A glowing orb from one place on the route towards another, in a straight line. speed below zero: it drifts towards the player.
  shoot(a, b, speed, o = {}) { const p = this.place(a.s, a.lat, a.y), q = this.place(b.s, b.lat, b.y), d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) || 1, v = Math.abs(speed); this.orbs.push({ id: ++this.id, x: p.x, y: p.y, z: p.z, vx: (q.x - p.x) / d * v, vy: (q.y - p.y) / d * v, vz: (q.z - p.z) / d * v, life: 5, hurt: 9, r: 4.2, ...o }); this.tell('orb', { x: p.x, y: p.y, z: p.z, foe: o.foe }); }
  drop(s, lat, y) { this.add('mine', s, lat, y, { bob: 3, life: 6, rival: true, t: 0 }); this.things.sort((a, b) => a.s - b.s); }
  earn(pts, keep) { const got = Math.round(pts * (keep ? 1 : this.mult)); this.score.points += got; return got; }
  link(k = 1) { this.chain = Math.min(1, this.chain + .27 * k); if (this.chain >= 1 && this.mult < 8) { this.mult++; this.chain = .35; this.score.best = Math.max(this.score.best, this.mult); this.tell('mult', { mult: this.mult }); } this.linkT = 4.2; }
  hurt(n, why, o = {}) { if (this.state !== 'fly' || this.safe > 0 || this.auto > 0) return false; this.hp = Math.max(0, this.hp - n); this.score.hurt += n; this.safe = .55; if (this.mult > 1) this.mult--; this.chain = 0; this.tell('hurt', { n, why, ...o }); if (this.hp > 0 && this.hp <= this.max * .32 && !this.critical) { this.critical = true; this.tell('critical'); } if (this.hp <= 0) this.down(why); return true; }
  // Out of health: it spins down, burning. crash: it hit something hard.
  down(why) { this.state = 'spin'; this.after = 0; this.why = why; this.tell('down', { why }); }
  crash(why, p) { if (this.state !== 'fly' && this.state !== 'spin') return; const was = this.state; this.state = 'dead'; this.after = 0; this.hp = 0; this.missiles.length = 0; this.why = was === 'spin' ? this.why : why; this.tell('crash', { why: this.why, x: p[0], y: p[1], z: p[2], v: this.f.v, was }); }
  blow(t, by = 'bolt') { t.dead = true; const big = t.kind === 'core' || t.kind === 'node' || t.kind === 'pylon'; if (by !== 'end') { this.score.kills++; const got = this.earn(t.pts); this.link(big ? 2 : 1); this.tell('kill', { kind: t.kind, x: t.x, y: t.y, z: t.z, got, by }); } else this.tell('kill', { kind: t.kind, x: t.x, y: t.y, z: t.z, got: 0, by }); if (t.kind === 'node' && this.core && !this.things.some(q => q.kind === 'node' && !q.dead)) { this.core.shut = false; this.tell('open'); } if (t.kind === 'core') this.tell('coreDown', { x: t.x, y: t.y, z: t.z, by }); }

  step(dt, in_ = {}) {
    this.t += dt; this.after += dt; const { route, line, city } = this.world, f = this.f; if (this.state === 'dead') { this.move(dt); return; }
    const auto = this.auto > 0 || this.state === 'won'; if (this.auto > 0) this.auto -= dt; this.safe -= dt; const q = route.near(f.x, f.z, this.s); this.s = q.s; this.lat = q.lat; const W = route.width(q.s);
    let use = in_; if (auto) use = { ...pilot(f, route, line, this.s), fire: in_.fire && this.state === 'fly', missile: in_.missile, flare: in_.flare }; if (this.state === 'won') { const u = this.after; use = { turn: Math.sin(u * .9) * .35, climb: u < 1 ? .2 : Math.min(.95, (u - 1) * .6), power: 1, boost: u > 1.2, roll: u > 2.2 && u < 2.3 ? 1 : 0 }; f.fuel = 1; }
    if (this.state === 'spin') use = { turn: 0, climb: -1, power: -1 };
    if (this.L.gusts && this.state === 'fly') { const g = this.gust; if ((g.t -= dt) < 0) { g.side = this.rng.chance(.5) ? 1 : -1; g.k = 1.1; g.t = this.rng.in(7, 13) / this.L.gusts; this.tell('gust', { side: g.side }); } if (g.k > 0) { g.k -= dt; f.push += g.side * 46 * dt; } }
    const roof = this.state === 'won' ? 9e3 : route.roof(this.s); f.step(dt, use, { way: route.head(this.s + f.v * .35), lat: this.lat, width: this.state === 'won' ? 9e3 : W + 24, roof, assist: this.assist || auto });
    if (this.state === 'spin') { f.bank += dt * (2.5 + this.after * 4); f.y -= dt * this.after * 16; if (this.after > 2.4) return this.crash('fire', [f.x, f.y, f.z]); }
    if (this.state === 'fly') { this.score.points += f.v * dt * .1 * (f.boosting ? 2 : 1); if (Math.abs(this.lat) > W + 30 && this.t > this.warnAt) { this.warnAt = this.t + 2.5; this.tell('bounds'); } if (f.roll > .7) this.tell('roll', { side: f.rollDir }); }
    if (this.mult > 1 || this.chain > 0) { this.linkT -= dt; if (this.linkT < 0) { this.chain -= dt * .5; if (this.chain <= 0) { this.chain = 0; if (this.mult > 1) { this.mult--; this.chain = .7; } } } }
    if (this.state !== 'won' && this.touch()) return; this.passGates(); this.shootBolts(dt, use); this.shootMissiles(dt, use); this.move(dt); if (this.rival) this.rival.step(dt);
    if (this.rival?.on && !this.rival.spin && this.state === 'fly') { const v = this.rival; if (Math.hypot(v.x - f.x, v.y - f.y, v.z - f.z) < 9 && this.hurt(24, 'rival')) { f.push += Math.sign(this.lat - v.lat || 1) * 40; } }
  }
  // Does any part of the aircraft touch a wall or the ground? And how near is the nearest one?
  touch() {
    const f = this.f, pts = FEEL.map(p => f.point(...p)); for (const p of pts) if (p[1] < .6) { this.crash('ground', p); return true; } let near = f.y, hit = null; const solid = this.auto <= 0;
    this.world.city.around(f.x, f.z, this.s, q => { const d = Math.hypot(f.x - q.c[0], f.y - q.c[1], f.z - q.c[2]) - q.r; if (d > 16) return; near = Math.min(near, gap(q, f.x, f.y, f.z)); if (d > 9 || hit) return; for (const p of pts) if (gap(q, ...p) < .5) { hit = p; this.hitWhat = q; break; } });
    if (hit && solid) { this.crash('building', hit); return true; } this.near = near;
    // Flying close to walls is worth something, and worth more the longer it lasts.
    if (this.state === 'fly' && near < 13 && this.auto <= 0) { this.closeT += STEP; this.closeGot = (this.closeGot || 0) + STEP * 260 * (1 + (13 - near) / 7); } else if (this.closeT > 0) { if (this.closeT > .09) { const got = this.earn(60 + this.closeGot); this.score.close++; this.link(.8); this.tell('close', { got, long: this.closeT > 1 }); } this.closeT = this.closeGot = 0; } return false;
  }
  passGates() {
    const g = this.gates[this.gate]; if (!g || this.s < g.s || this.state !== 'fly') return; const f = this.f, ring = Math.hypot(f.y - g.y, this.lat - g.lat) < RING; g.done = true; g.ring = ring; this.gate++; let got = this.earn(1000, true); if (ring) { got += this.earn(500); this.score.rings++; this.hp = Math.min(this.max, this.hp + this.max * .14); this.f.fuel = Math.min(1, this.f.fuel + .4); this.link(1.5); if (this.t - this.flareAt < 1.4 && this.flareAt) { this.score.style++; this.tell('style', { got: this.earn(400) }); } } if (this.hp > this.max * .32) this.critical = false; this.saved = { from: this.gate, carry: { ...this.score } };
    this.tell('gate', { i: g.i, ring, last: g.last, got }); if (g.last) this.win();
  }
  win() { this.state = 'won'; this.after = 0; const clean = this.hp / this.max, bonus = [['Mission complete', 5000], ['Hull left', Math.round(clean * 3000)], ...(this.score.rings === this.gates.length ? [['Every ring', 2500]] : []), ...(this.score.hurt === 0 && !this.from ? [['Not a scratch', 4000]] : []), ...(this.rival && this.rival.hp <= 0 ? [['Rival defeated', 6000]] : [])]; this.bonus = bonus; for (const b of bonus) this.score.points += b[1]; if (this.rival && this.rival.hp > 0) this.rival.act = 'away'; for (const t of this.things) if (!t.dead && t.s < this.s + 1500) this.blow(t, 'end'); this.orbs.length = 0; this.tell('won', { bonus }); }
  shootBolts(dt, in_) {
    const f = this.f; this.cool -= dt; if (in_.fire && this.cool <= 0 && this.state === 'fly') { this.cool = .092; this.gun = -this.gun; const p = f.point(this.gun * 1.9, -.1, -4.5), d = f.dir, aim = [f.x + d[0] * 430, f.y + d[1] * 430, f.z + d[2] * 430], l = Math.hypot(aim[0] - p[0], aim[1] - p[1], aim[2] - p[2]), v = f.v + 560; this.bolts.push({ id: ++this.id, x: p[0], y: p[1], z: p[2], vx: (aim[0] - p[0]) / l * v, vy: (aim[1] - p[1]) / l * v, vz: (aim[2] - p[2]) / l * v, life: 1.05, n: 0 }); this.score.shots++; this.tell('fire', { side: this.gun }); }
    if (in_.flare && this.t - this.flareAt > .9 && (this.state === 'fly' || this.state === 'won')) { this.flareAt = this.t; this.tell('flare'); }
    for (const b of this.bolts) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt; b.n++; if (b.y < 0) { b.dead = true; this.tell('chip', { x: b.x, y: .3, z: b.z }); continue; }
      for (const t of this.things) { if (t.dead || t.s > this.s + 820) continue; const r = t.r; if (Math.abs(t.x - b.x) > r || Math.abs(t.y - b.y) > r || Math.abs(t.z - b.z) > r || (t.x - b.x) ** 2 + (t.y - b.y) ** 2 + (t.z - b.z) ** 2 > r * r) continue; b.dead = true; this.score.hits++; if (t.shut) { this.tell('ting', { x: b.x, y: b.y, z: b.z }); break; } t.hp--; t.hitT = 1; if (t.hp <= 0) this.blow(t); else this.tell('chip', { x: b.x, y: b.y, z: b.z, hot: true, kind: t.kind }); break; }
      const v = this.rival; if (!b.dead && v?.on && Math.hypot(v.x - b.x, v.y - b.y, v.z - b.z) < 11) { if (this.strike(2.1, b)) { b.dead = true; this.score.hits++; } }
      if (!b.dead && b.n % 3 === 0) { const s = this.s + Math.hypot(b.x - f.x, b.z - f.z), i = Math.floor(s / 200); for (let k = i - 1; k <= i + 1 && !b.dead; k++) for (const q of this.world.city.slice(k)?.solids ?? []) if (Math.abs(b.x - q.c[0]) < q.r && Math.abs(b.z - q.c[2]) < q.r && gap(q, b.x, b.y, b.z) < 3) { b.dead = true; this.tell('chip', { x: b.x, y: b.y, z: b.z }); break; } } }
    if (this.bolts.some(b => b.dead || b.life <= 0)) this.bolts = this.bolts.filter(b => !b.dead && b.life > 0);
  }
  // The rival is hit at p; false while nothing can touch it.
  strike(n, p) { const v = this.rival, k = v.take(n); if (!k) return false; this.linkT = Math.max(this.linkT || 0, 2); if (k === true) this.score.points += 40 * this.mult; this.tell(k === 'shield' ? 'ting' : 'chip', { x: p.x, y: p.y, z: p.z, hot: true, kind: 'rival' }); if (v.hp <= 0) { this.score.kills++; this.tell('bonus', { got: this.earn(3000) }); } return true; }
  // A missile of this game: it flies straight to where the nose points, follows nobody, and goes off with a big bang at the first thing in its way.
  shootMissiles(dt, in_) {
    const f = this.f; this.load = Math.max(0, this.load - dt); if (in_.missile && this.load <= 0 && this.state === 'fly') { this.load = LOAD; this.rack = -this.rack; const p = f.point(this.rack * 2.8, -1.1, -1), d = f.dir, a = [f.x + d[0] * 430 - p[0], f.y + d[1] * 430 - p[1], f.z + d[2] * 430 - p[2]], l = Math.hypot(...a); this.missiles.push({ id: ++this.id, x: p[0], y: p[1], z: p[2], d: a.map(q => q / l), v: f.v + 60, top: f.v + 420, life: 2.2 }); this.tell('launch', { side: this.rack }); }
    for (const m of this.missiles) { m.v = Math.min(m.top, m.v + 420 * dt); m.x += m.d[0] * m.v * dt; m.y += m.d[1] * m.v * dt; m.z += m.d[2] * m.v * dt; m.life -= dt; let hit = m.y < 1 || m.life <= 0; const v = this.rival;
      if (!hit) hit = this.things.some(t => !t.dead && t.s < this.s + 820 && (t.x - m.x) ** 2 + (t.y - m.y) ** 2 + (t.z - m.z) ** 2 < (t.r + 4) ** 2) || (v?.on && !v.spin && Math.hypot(v.x - m.x, v.y - m.y, v.z - m.z) < 14);
      if (!hit) { const s = this.s + Math.hypot(m.x - f.x, m.z - f.z), i = Math.floor(s / 200); for (let k = i - 1; k <= i + 1 && !hit; k++) hit = (this.world.city.slice(k)?.solids ?? []).some(q => Math.abs(m.x - q.c[0]) < q.r && Math.abs(m.z - q.c[2]) < q.r && gap(q, m.x, m.y, m.z) < 3); }
      if (hit) this.blast(m); }
    if (this.missiles.some(m => m.dead)) this.missiles = this.missiles.filter(m => !m.dead);
  }
  blast(m) {
    m.dead = true; let n = 0; const far = t => Math.hypot(t.x - m.x, t.y - m.y, t.z - m.z); for (const t of this.things) { if (t.dead || far(t) > BLAST + t.r) continue; if (t.shut) { this.tell('ting', { x: m.x, y: m.y, z: m.z }); continue; } t.hp -= 10; t.hitT = 1; if (t.hp <= 0) { this.blow(t, 'missile'); n++; } }
    this.orbs = this.orbs.filter(o => far(o) > BLAST); if (this.rival?.on && far(this.rival) < BLAST) this.strike(16, m); this.tell('blast', { x: m.x, y: m.y, z: m.z, n, got: n > 1 ? this.earn(200 * n) : 0 });
  }
  // Everything that moves by itself, and whether the aircraft runs into it.
  move(dt) {
    const f = this.f, s = this.s, { route, line } = this.world, live = this.state === 'fly', rolling = f.roll > 0; let gone = false;
    for (const t of this.things) {
      if (t.s > s + 950) { if (t.kind !== 'core') break; continue; } if (t.dead) { gone = true; continue; } if (t.s < s - 70 && t.kind !== 'runner') { t.dead = gone = true; continue; } t.t += dt; t.hitT = Math.max(0, t.hitT - dt * 6); if (t.life !== undefined && (t.kind !== 'runner' || t.v) && (t.life -= dt) < 0) { t.dead = gone = true; if (t.rival) this.tell('fizz', { x: t.x, y: t.y, z: t.z }); continue; }
      if (t.kind === 'runner') { if (!t.v && t.s < s + 430) t.v = this.v0 * .84; if (t.v) { t.s += t.v * dt; const q = line.at(t.s), W = route.width(t.s) - 8; t.lat = clamp(q.lat + t.off[0] + Math.sin(t.t * 1.3) * 7, -W, W); t.y = q.y + t.off[1] + Math.sin(t.t * 1.7) * 3 + (t.life < 2 ? (2 - t.life) ** 2 * 45 : 0); const p = route.at(t.s, t.lat); t.x = p.x; t.z = p.z; t.h = p.h; } }
      else if (t.kind === 'mine') t.y = t.y0 + Math.sin(t.t * 1.1) * (t.bob || 6); else if (t.kind === 'drone') { t.y = t.y0 + Math.sin(t.t * 1.6) * 3; const p = route.at(t.s, t.lat0 + Math.sin(t.t * .8) * 6); t.x = p.x; t.z = p.z; } else if (t.kind === 'balloon') t.y = t.y0 + Math.sin(t.t * .7) * 2;
      if (t.shots && live && t.s > s + 90 && t.s < s + (t.kind === 'core' ? 900 : 520) && (t.shots -= dt) <= 0) this.pattern(t);
      const d = Math.hypot(t.x - f.x, t.y - f.y, t.z - f.z); if (live && d < Math.min(t.r * .6, t.kind === 'core' ? 40 : 7) + 3.4) { if (t.kind === 'balloon') this.blow(t, 'ram'); else if (this.auto <= 0) { if (t.kind === 'core') { if (!this.hurt(t.hurt, 'core')) this.safe = .2; this.blow(t, 'ram'); } else if (this.hurt(t.hurt, t.kind)) this.blow(t, 'ram'); } }
    }
    if (gone) { this.things = this.things.filter(t => !t.dead); if (this.core?.shut && live && !this.things.some(t => t.kind === 'node')) { this.core.shut = false; this.tell('open'); } } gone = false; // nodes that were left behind no longer hold the shield
    for (const o of this.orbs) { o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.life -= dt; if (o.life < 0 || o.y < 0) { o.dead = gone = true; continue; } const d = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z); if (!live) continue; if (d < o.r + 2.6) { o.dead = gone = true; if (rolling) { this.tell('dodge', { got: this.earn(120), x: o.x, y: o.y, z: o.z }); this.link(.5); } else this.hurt(o.hurt, 'orb', { x: o.x, y: o.y, z: o.z }); } } if (gone) this.orbs = this.orbs.filter(o => !o.dead);
    gone = false; for (const p of this.sparks) { if (p.s > s + 60) break; if (p.s < s - 40) { p.dead = gone = true; continue; } if (live && Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z) < 12) { p.dead = gone = true; this.score.sparks++; if (p.kind === 'repair') { this.hp = Math.min(this.max, this.hp + this.max * .28); if (this.hp > this.max * .32) this.critical = false; } if (p.kind === 'charge') f.fuel = 1; else f.fuel = Math.min(1, f.fuel + .035); const sets = this.sets ??= {}; let all = false; if (p.set) { sets[p.set] = (sets[p.set] || 0) + 1; all = sets[p.set] === p.of; } const got = this.earn(50) + (all ? this.earn(300) : 0); this.link(.22); this.tell('spark', { kind: p.kind, got, all, n: p.set ? sets[p.set] : 0, x: p.x, y: p.y, z: p.z }); } } if (gone) this.sparks = this.sparks.filter(p => !p.dead);
    for (const g of this.fences) { if (g.done || g.s > s + 3) continue; if (g.s < s - 60) { g.done = true; continue; } g.done = true; if (!live) continue; const hit = g.beams.some(b => g.flat ? Math.abs(f.y - b[1]) < 2.6 : Math.abs(this.lat - b[0]) < 3.6); if (hit && !rolling) this.hurt(16, 'fence', { x: f.x, y: f.y, z: f.z }); else { this.link(1); this.tell('thread', { got: this.earn(350) }); } } if (this.fences[0]?.s < s - 80) this.fences.shift();
    for (const v of this.vents) { if (v.s > s + 900) break; v.t += dt; const c = v.t % 3.1; v.on = c < .5 ? 0 : c < .8 ? (c - .5) / .3 : c < 2.5 ? 1 : Math.max(0, 1 - (c - 2.5) / .35); v.warn = c < .5; if (v.warn && !v.told && v.s < s + 420) { v.told = true; this.tell('vent', { x: v.x, z: v.z, far: v.s - s }); } else if (!v.warn) v.told = false; if (live && v.on > .5 && Math.hypot(v.x - f.x, v.z - f.z) < v.r * .8 + 2.5 && f.y < v.top * .9) this.hurt(17, 'fire'); } if (this.vents[0]?.s < s - 120) this.vents.shift();
  }
  // Orbs in patterns, thrown at the way ahead rather than at the player.
  pattern(t) {
    const s = this.s + this.f.v * 1.15, q = this.world.line.at(s), from = { s: t.s, lat: t.lat, y: t.y }; if (s > t.s - 20) { t.shots = 9; return; } const v = 62 + 26 * this.s / this.len;
    if (t.kind === 'drone' || t.kind === 'runner') { this.shoot(from, { s, lat: q.lat + this.rng.in(-20, 20), y: q.y + this.rng.in(-10, 10) }, v); t.shots = this.rng.in(1.6, 2.6); }
    else if (t.kind === 'pylon') { for (let i = -2; i <= 2; i++) this.shoot(from, { s, lat: q.lat + i * 17, y: q.y + (i % 2) * 7 }, v); t.shots = 1.5; }
    else if (t.kind === 'node') { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + t.t; this.shoot(from, { s, lat: q.lat + Math.cos(a) * 26, y: q.y + Math.sin(a) * 26 }, v); } t.shots = 1.7; }
    else { const turn = t.t * .9; for (let i = 0; i < 9; i++) { const a = i / 9 * 5.2 + turn; this.shoot({ s: t.s - 45, lat: 0, y: t.y }, { s: t.s - 330, lat: Math.cos(a) * 46, y: t.y + Math.sin(a) * 46 }, 88, { foe: 'core' }); } t.shots = 1.5; }
  }
}
