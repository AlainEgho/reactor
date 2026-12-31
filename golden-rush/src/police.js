// Stars, the chase, the box and the arrest.
import { KINDS } from './kinds.js';
import { OURS, THEIRS, laneX, nearLane, EDGE } from './paths.js';
import { Tumble } from './tumble.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const HOLD = 3; // seconds held before the cuffs go on
export const FAST = 36; // metres a second past a patrol car that he will not let go
// Where each car of the chase wants to be: metres to the side, metres ahead.
const SLOTS = [[0, -8.5], [2.75, .4], [-2.75, .4], [0, 10], [2.6, -9]];

export class Police {
  constructor(run) { this.run = run; this.heat = 0; this.arrest = 0; this.clear = 0; this.wait = 0; this.block = 16; this.told = 0; this.near = 1e9; }
  get stars() { return Math.min(5, Math.floor(this.heat + 1e-6)); }
  get chasers() { return this.run.traffic.cars.filter(c => c.cop?.chase && !c.tumble); }
  add(q, why) {
    const was = this.stars; this.heat = Math.min(5.99, this.heat + q); this.clear = 0;
    if (this.stars > was) { if (this.wait > 1.2 || !was) this.wait = was ? .6 : 1.6; this.run.say('star', { stars: this.stars, why }); }
  }
  chase(c) { c.loose = true; c.cop = { chase: true, vx: 0, t: 0, slot: 0 }; c.signal = 0; c.vx = 0; c.stop = false; c.hold = false; }

  step(dt) {
    const { run } = this, p = run.player, T = run.traffic, cars = T.cars;
    // Patrol cars notice things.
    let eyes = false;
    for (const c of cars) if (c.kind === 'police' && !c.tumble && !c.cop?.chase) {
      const d = c.s - p.s; if (Math.abs(d) < 130) eyes = true;
      if (c.dir > 0 && c.was > 0 && d <= 0 && p.v > FAST && run.state === 'play') { if (this.heat < 1) this.add(1 - this.heat, 'speed'); else this.add(.25, 'speed'); if (this.chasers.length < 5) this.chase(c); }
      c.was = d;
    }
    const wrong = p.x < -1.2 && p.v > 14; if (wrong && run.state === 'play') this.add(dt * (eyes || this.stars ? .13 : .045), 'wrong');
    const list = this.chasers, stars = this.stars, want = run.state === 'busted' ? 3 : [0, 1, 2, 3, 4, 5][stars];
    if (run.state === 'play') {
      if (list.length < want && (this.wait -= dt) <= 0) { this.wait = 3.4 - stars * .35; this.send(); }
      if (stars >= 3 && (this.block -= dt) <= 0) { this.block = 27 - stars * 2.5; this.rollBlock(); }
    }
    const order = [...list].sort((a, b) => Math.abs(a.s - p.s) - Math.abs(b.s - p.s)); order.forEach((c, i) => c.cop.slot = i);
    for (const c of list) this.drive(c, dt, order);
    // Out of sight long enough, and the stars go out one by one.
    this.near = list.reduce((m, c) => Math.min(m, Math.hypot(c.s - p.s, c.x - p.x)), 1e9);
    if (run.state === 'play') {
      if (this.near > 75) { this.clear += dt; if (this.clear > 6 && this.heat > 0) { const was = this.stars; this.heat = Math.max(0, this.heat - dt / (this.heat >= 1 ? 3 : 8)); if (this.stars < was) run.say(this.stars ? 'cooler' : 'lost', { stars: this.stars }); } } else this.clear = 0;
      if (this.stars === 0) for (const c of list) if (c.s < p.s - 60) c.s -= 400; // gave up
      const beside = list.filter(c => Math.abs(c.s - p.s) < 9.5 && Math.abs(c.x - p.x) < 4.6).length; p.held = clamp(p.held + (beside >= 2 ? dt : -dt * 2), 0, .8);
      const was = this.arrest; this.arrest = clamp(this.arrest + (beside && p.v < 7.5 ? dt / HOLD * (1 + .15 * (beside - 1)) : -dt * .5), 0, 1);
      if (!was && this.arrest) run.say('hands'); if (this.arrest >= 1) run.bust();
    }
  }
  send() {
    const { run } = this, p = run.player, T = run.traffic, lane = clamp(nearLane(p.x), 3, 6), s = p.s - 95;
    const free = [lane, ...OURS].find(l => !T.cars.some(c => Math.abs(c.s - s) < 11 && Math.abs(c.x - laneX(l)) < 2.6)); if (free === undefined) { this.wait = .4; return; }
    const c = T.add('police', free, s, p.v + 10); this.chase(c); run.say('unit');
  }
  // Three cars side by side at a crawl, with one lane left open.
  rollBlock() {
    const { run } = this, T = run.traffic, s = run.player.s + 330, gap = OURS[Math.floor(run.rand() * OURS.length)];
    T.cars = T.cars.filter(c => c.dir < 0 || c.tumble || c.cop || Math.abs(c.s - s) > (c.lane === gap || c.to === gap ? 34 : 24));
    for (const l of OURS) if (l !== gap) { const c = T.add('police', l, s + (l - 4) * 1.5, 15); c.want = 15; c.hold = true; c.cop = { chase: false, block: true }; c.calm = 1e9; }
    run.say('block', { gap });
  }

  drive(c, dt, order) {
    const { run } = this, p = run.player, T = run.traffic, stars = Math.max(1, this.stars), K = KINDS.police, slot = SLOTS[Math.min(c.cop.slot, SLOTS.length - 1)], busted = run.state !== 'play';
    c.px = c.x; c.ps = c.s; c.pyaw = c.yaw; c.cop.t += dt; if (c.hit > 0) c.hit -= dt;
    let [ox, os] = slot, x = p.x + ox, s = p.s + os; const edge = EDGE - K.wid / 2 - .1;
    if (Math.abs(x) > edge) { x = p.x - ox; if (Math.abs(x) > edge) x = clamp(x, -edge, edge); }
    // Anything in the way: look for the clearest lane near where he wants to be.
    let stop = 1e9, vAhead = 60; const look = 9 + Math.max(0, c.v - 14) * 1.5;
    const clearTo = q => { let far = 90; for (const o of T.cars) { if (o === c || o.cop?.chase && Math.abs(o.s - c.s) < 3) continue; const d = o.s - c.s - (o.len + c.len) / 2; if (d > -4 && d < far && Math.abs(o.x - q) < (o.wid + c.wid) / 2 + .25) far = Math.max(0, d); } return far; };
    if (clearTo(c.x) < look || clearTo(x) < look) {
      let best = -1e9, at = x; for (const q of [x, ...[...OURS, ...(p.x < -1 ? THEIRS : [])].map(laneX)]) { const v = Math.min(60, clearTo(q)) - Math.abs(q - x) * 1.6 - Math.abs(q - c.x) * 2.2; if (v > best) { best = v; at = q; } } x = at;
    }
    for (const o of T.cars) if (o !== c) { const d = o.s - c.s - (o.len + c.len) / 2; if (d > -1 && d < stop && Math.abs(o.x - c.x) < (o.wid + c.wid) / 2 + .1) { stop = d; vAhead = o.tumble ? 0 : o.v * o.dir; } }
    let v = p.v + clamp((s - c.s) * .7, -13, 13 + stars); const inFront = c.s > p.s + 6 && Math.abs(c.x - p.x) < 2.4;
    if (inFront && order.length > 1 && stars > 1) v = Math.min(v, Math.max(0, p.v - 7)); // the car in front brakes, the others close the box
    if (busted) v = clamp((s - c.s) * 1.2, 0, 14);
    v = clamp(v, 0, 49 + stars * 1.6); if (stop < 4 + Math.max(0, c.v - vAhead) * 1.1) v = Math.min(v, Math.max(0, vAhead));
    const was = c.v; c.v = Math.max(0, c.v + clamp((v - c.v) * 3, -14, 8.5) * dt); c.acc = (c.v - was) / dt; c.brake = c.acc < -1.5 ? 1 : Math.max(0, c.brake - dt * 5);
    // Lean on the player from the side when alongside.
    const lean = !busted && Math.abs(c.s - p.s) < 3 && c.cop.slot && stars > 1 ? Math.sign(p.x - c.x) * (1.2 + .35 * stars) : 0;
    const vx = clamp((x - c.x) * 1.9 + lean, -7.5, 7.5) * Math.min(1, c.v / 9); c.vx += clamp(vx - c.vx, -24 * dt, 24 * dt);
    c.x = clamp(c.x + c.vx * dt, -edge, edge); c.s += c.v * dt; c.yaw = Math.atan2(c.vx, Math.max(8, c.v)); c.lane = c.to = nearLane(c.x);
    // He can misjudge it too.
    for (const o of T.cars) if (o !== c && !o.cop?.chase && Math.abs(o.s - c.s) < (o.len + c.len) / 2 - .1 && Math.abs(o.x - c.x) < (o.wid + c.wid) / 2 - .05) {
      const rel = c.v - (o.tumble ? 0 : o.v * o.dir);
      if (rel > 17) { this.flip(c, { side: Math.sign(c.x - o.x) || 1, hard: rel * .5 }); run.say('ownGoal', { x: c.x, s: c.s }); return; }
      if (o.s > c.s) { c.v = Math.min(c.v, Math.max(0, c.v - rel) * .95); c.s = Math.min(c.s, o.s - (o.len + c.len) / 2 + .1); } else c.x += Math.sign(c.x - o.x || 1) * dt * 5;
    }
  }
  // Off its wheels. side: which way it is thrown, hard: how hard it was hit.
  flip(c, { side = 1, hard = 12, v = c.v * c.dir, vx = 0 } = {}) {
    const r = this.run.rand, k = clamp(hard / 14, .6, 1.5);
    c.tumble = new Tumble(c, { yaw: c.yaw + (c.dir < 0 ? Math.PI : 0), v: [clamp(vx + side * (2.5 + 3 * k), -9, 9), 3.6 + 2.2 * k, -v], w: [r.in(-1.4, 1.4) * k, r.in(-1.6, 1.6), -side * (5 + 3.2 * k)] });
    c.loose = true; c.stop = true; c.signal = 0; c.brake = 0; if (c.cop) c.cop.chase = false;
  }
}
