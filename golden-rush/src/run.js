// One run from the first metre to the wreck or the arrest. It knows nothing of the screen: it is stepped, and says what happened.
import { KINDS, RIDES } from './kinds.js';
import { dice } from './paths.js';
import { Traffic } from './traffic.js';
import { Police } from './police.js';
import { Tumble } from './tumble.js';
import { newPlayer, drive, touch, judge, Score, STAGES } from './rules.js';

export const STEP = 1 / 120;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Run {
  constructor({ ride = 'sport', seed = 1, far = 0 } = {}) {
    this.rand = dice(seed); this.player = newPlayer(ride, KINDS[ride], RIDES[ride]); this.score = new Score(); this.head = far;
    this.traffic = new Traffic({ rand: this.rand, level: 0 }); this.police = new Police(this); this.events = []; this.state = 'play'; this.time = 0; this.over = 0; this.wet = 0; this.sinceHit = 9; this.fillT = 0;
    this.traffic.fill(0, 30, { first: true }); this.traffic.cars = this.traffic.cars.filter(c => c.kind !== 'police' || Math.abs(c.s) > 200);
  }
  get level() { return 1 - Math.exp(-(this.score.far + this.head) / 8500); }
  get top() { return (38.5 + 8.5 * this.level) * this.player.ride.cruise * (1 + .1 * this.player.draft); }
  say(type, data = {}) { this.events.push({ type, ...data }); }
  take() { return this.events.splice(0); }

  step(dt = STEP, input = { steer: 0 }) {
    const p = this.player, T = this.traffic; this.time += dt; T.level = this.level;
    if (this.state === 'play') {
      const s0 = p.s, wasDrift = p.drifting, long = p.driftT, wall = drive(p, dt, input, { top: this.top, wet: this.wet }), wrong = p.x < -.9;
      this.score.step(dt, p.s - s0, wrong); if (p.shifted) this.say('gear', { up: p.shifted > 0, gear: p.gear }); this.slipstream(dt); const w = T.wave(p.s + 60); if (w !== this.wave) { if (this.wave) this.say('wave', { wave: w }); this.wave = w; } this.beams(dt, input.beam); this.horn(dt, input.horn);
      if (!wasDrift && p.drifting) this.say('drift'); if (wasDrift && !p.drifting && long > .55) this.say('drifted', { got: this.score.drift(long), sec: long }); if (p.drifting) p.boost = Math.min(1, p.boost + dt * .09);
      if (wall) { this.hurt(dt * .05 + (wall > 5 ? .012 : 0)); if (p.scrape <= 0) { p.scrape = .12; this.say('wall', { side: Math.sign(p.x), hard: wall }); } }
      this.sinceHit += dt; if (this.sinceHit > 7) p.hp = Math.min(1, p.hp + dt * .014);
    } else {
      this.over += dt;
      if (p.tumble) { p.tumble.step(dt); p.px = p.x; p.ps = p.s; p.x = p.tumble.p[0]; p.s = -p.tumble.p[2]; p.v = Math.hypot(p.tumble.v[0], p.tumble.v[2]); for (const h of p.tumble.hits) this.say('ground', { ...h, me: true }); }
      else { drive(p, dt, { steer: 0, brake: true }, { top: 0 }); }
    }
    T.step(dt, p, { siren: this.police.chasers }); this.police.step(dt);
    for (const c of T.cars) if (c.tumble) { const b = c.tumble; b.step(dt); c.px = c.x; c.ps = c.s; c.x = b.p[0]; c.s = -b.p[2]; c.v = Math.hypot(b.v[0], b.v[2]); c.dir = 1; c.yaw = b.yaw; for (const h of b.hits) this.say('ground', h); }
    if (this.state === 'play') this.contacts(dt); this.pile();
    if ((this.fillT -= dt) <= 0) { this.fillT = .25; T.fill(p.s, p.v); }
  }

  // Close behind another car there is less air to push: more speed, and the boost fills.
  slipstream(dt) {
    const p = this.player; let near = 0; if (p.v > 20 && !p.braking) for (const c of this.traffic.cars) { if (c.tumble || c.dir < 0) continue; const gap = c.s - p.s - (c.len + p.len) / 2; if (gap > 0 && gap < 24 && Math.abs(c.x - p.x) < 1.2) near = Math.max(near, (1 - gap / 30) * (c.mass > 5 ? 1.5 : 1)); }
    const was = p.draft; p.draft = Math.max(0, Math.min(1, p.draft + dt * (near ? 1.3 * near : -.8))); if (was < .6 && p.draft >= .6) this.say('draft');
  }
  // High beams: a flash when the switch is pressed, and again now and then while it is held.
  beams(dt, on) {
    const p = this.player; this.beamT = Math.max(0, (this.beamT || 0) - dt); const fresh = on && !p.beam; p.beam = !!on; if (!on || (!fresh && this.beamT > 0) || (fresh && this.beamT > .75)) return; this.beamT = 1; const r = this.traffic.flash(p); if (r?.car.kind === 'police' && r.answer === 'no') this.police.add(.25, 'flash'); this.say('flash', { answer: r?.answer || 'none', kind: r?.car.kind, id: r?.car.id });
  }

  horn(dt, on) { const p = this.player; this.hornT = Math.max(0, (this.hornT || 0) - dt); const fresh = on && !p.horn; p.horn = !!on; if (!on || (this.hornT > 0 && !fresh) || this.hornT > .3) return; this.hornT = .6; const r = this.traffic.honk(p); if (r.held || r.moved || r.back) this.say('honked', { held: r.held, moved: r.moved, back: r.back?.kind, side: r.back ? Math.sign(r.back.x - p.x) : 0 }); }

  contacts() {
    const p = this.player;
    for (const c of this.traffic.cars) {
      const ds = Math.abs(c.s - p.s), reach = (c.len + p.len) / 2;
      if (ds > reach + 1.5) { if (c.near < 9) this.passed(c); continue; }
      if (c.tumble && c.tumble.p[1] - c.hgt / 2 > 1.5) continue; // it is flying over
      const n = touch(p, c); if (!n) { if (ds < reach) { const gap = Math.abs(c.x - p.x) - (c.wid + p.wid) / 2; c.near = Math.min(c.near, Math.max(0, gap)); } continue; }
      this.collide(c, n); if (this.state !== 'play') return;
    }
  }
  passed(c) {
    const gap = c.near, p = this.player, rel = Math.abs(p.v - (c.tumble ? 0 : c.v * c.dir)); c.near = 9;
    if (c.touched || gap > STAGES.pass || rel < 6 || c.cop?.chase) { c.touched = false; return; }
    const sling = p.draft > .35 && c.dir > 0, r = this.score.pass(gap, c.dir < 0); if (sling) { r.got += 40 * r.mult; this.score.points += 40 * r.mult; r.sling = true; } p.boost = Math.min(1, p.boost + (r.hair ? .16 : .1)); this.say('pass', { ...r, side: Math.sign(c.x - p.x), rel, big: c.mass > 5 });
  }

  collide(c, n) {
    const p = this.player, cv = c.tumble ? -c.tumble.v[2] : c.v * c.dir, cx = c.tumble ? c.tumble.v[0] : c.cop?.chase ? c.vx : 0, rs = p.v - cv, rx = p.vx - cx;
    const speed = Math.max(0, -(rx * n.x + rs * n.s)), end = Math.abs(n.s) > .7, heavy = c.mass / (c.mass + p.mass), light = 1 - heavy;
    p.x += n.x * n.deep * (c.mass > 5 ? 1 : .7); p.s += n.s * n.deep * (c.mass > 5 ? 1 : .7); if (!c.tumble && c.mass <= 5) { if (c.loose) { c.x -= n.x * n.deep * .3; c.s -= n.s * n.deep * .3; } else c.nudge -= n.x * n.deep * .3; }
    c.touched = true; if (speed < .4) return;
    const spot = { x: (p.x + c.x) / 2, s: end ? p.s - Math.sign(n.s) * p.len / 2 : clamp(c.s, p.s - p.len / 2, p.s + p.len / 2), side: -Math.sign(n.x) || 1, end, speed };
    const hot = c.hit > 0, r = judge(speed, end, c.dir < 0 && !c.tumble, p.ride.tough);
    // Both cars leave the hit with less of the speed that brought them together.
    const j = speed * 1.12; p.vx += n.x * j * heavy; p.turn += n.x * j * heavy * .09; p.v = Math.max(0, p.v + n.s * j * heavy);
    if (c.tumble) { if (!c.tumble.asleep || speed > 6) { c.tumble.asleep = false; c.tumble.still = 0; c.tumble.v[0] -= n.x * j * light; c.tumble.v[2] += n.s * j * light; } }
    else if (c.loose) { c.vx -= n.x * j * light; c.v = Math.max(0, c.v - n.s * j * light); }
    else { c.nudgeV -= n.x * j * light * .8; c.v = Math.max(0, c.v - n.s * c.dir * j * light); }
    if (hot && r.level !== 'wreck') return; c.hit = .45;
    const cop = c.kind === 'police' && !c.tumble;
    if (cop && r.level !== 'wreck' && speed > (end ? 9 : 4.2)) {
      // Let him fly: that is what the big number is for.
      this.police.flip(c, { side: -Math.sign(n.x) || (c.x >= p.x ? 1 : -1), hard: speed * (end ? .8 : 1.5), v: cv + (end ? speed * .5 : 0) });
      const got = this.score.flip(); this.hurt(r.harm * .55, true); this.say('flip', { got, id: c.id, ...spot }); this.police.add(1, 'cop'); return this.last(c, spot);
    }
    if (r.level === 'scrape') { this.score.lose(); this.hurt(r.harm); this.police.add(cop || c.cop?.chase ? .12 : .06, 'hit'); this.say('scrape', spot); }
    else if (r.level === 'solid') {
      this.score.lose(); this.hurt(r.harm); this.police.add(.4, 'hit'); this.say('solid', { ...spot, harm: r.harm });
      if (speed > 13 && c.mass < 4 && !c.tumble) this.spin(c, n, speed, cv);
    } else { this.say('solid', { ...spot, harm: 1 }); p.hp = 0; if (c.mass < 4 && !c.tumble) this.spin(c, n, speed * .5, cv * .3); }
    this.last(c, spot);
  }
  spin(c, n, speed, cv) {
    const r = this.rand; c.tumble = new Tumble(c, { yaw: c.yaw + (c.dir < 0 ? Math.PI : 0), v: [-n.x * speed * .3 + r.in(-2, 2), speed > 24 ? 3 : .8, -cv - (n.s < 0 ? speed * .25 : 0)], w: [0, r.in(2.6, 4.4) * (r() < .5 ? -1 : 1), speed > 24 ? r.in(-5, 5) : 0] });
    c.loose = true; c.stop = true; c.signal = 0;
  }
  hurt(q, big) { const p = this.player; p.hp = Math.max(big ? .02 : 0, p.hp - q); this.sinceHit = 0; if (p.hp <= 0 && !big) this.wreck(); }
  last(c, spot) { if (this.player.hp <= 0) this.wreck(spot); }

  wreck(spot = { side: 1, end: true, speed: 12 }) {
    if (this.state !== 'play') return; const p = this.player, r = this.rand, k = clamp(spot.speed / 20, .5, 1.6); this.state = 'wrecked'; this.over = 0; p.hp = 0;
    p.tumble = new Tumble(p, { yaw: p.yaw + p.slip, v: [clamp(p.vx - spot.side * 3, -8, 8), 2.4 + 2.2 * k, -Math.max(p.v, 13)], w: [spot.end ? -2.2 * k : r.in(-1, 1), r.in(1.5, 3) * (r() < .5 ? -1 : 1), spot.side * (3.4 + 2.4 * k)] });
    this.say('wrecked', spot);
  }
  bust() { if (this.state !== 'play') return; this.state = 'busted'; this.over = 0; this.say('busted'); }

  // Cars that meet a wreck lying in the road stop for it; one that can't stop in time shoves it.
  pile() {
    for (const w of this.traffic.cars) if (w.tumble && w.tumble.p[1] < 2.2) for (const c of this.traffic.cars) {
      if (c === w || c.tumble || c.loose || Math.abs(c.s - w.s) > (c.len + w.len) / 2 || Math.abs(c.x - w.x) > (c.wid + w.wid) / 2) continue;
      const rel = (c.v * c.dir) + w.tumble.v[2]; if (rel * (w.s - c.s) <= 0) continue;
      const k = c.mass / (c.mass + w.mass); w.tumble.asleep = false; w.tumble.still = 0; w.tumble.v[2] -= rel * k * 1.1; c.v = Math.max(0, c.v - Math.abs(rel) * (1 - k)); if (Math.abs(rel) > 5 && !(c.hit > 0)) { c.hit = 1; this.say('crash', { x: w.x, s: w.s, speed: Math.abs(rel) }); }
    }
  }
}
