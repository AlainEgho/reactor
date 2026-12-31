// The player's car, what touching another car does, and what is worth points. No drawing in here.
import { EDGE } from './paths.js';

export const STAGES = { pass: 1.15, hair: .5, chain: 4.5, top: 8, passPoints: 50, hairPoints: 120, flip: 750, drift: 45 };

export function newPlayer(kind, K, ride) {
  return { kind, len: K.len, wid: K.wid, hgt: K.hgt, mass: K.mass, ride, x: 5.1, s: 0, v: 24, vx: 0, yaw: 0, slip: 0, steer: 0, dir: 1, px: 5.1, ps: 0, pyaw: 0, ax: 0, av: 0, turn: 0, swing: 0, press: 0, scrub: 0, gear: 2, rpm: .5, shift: 0, shifted: 0, draft: 0, beam: false, drifting: false, driftT: 0, boost: .5, boosting: false, braking: false, hp: 1, calm: 0, held: 0, scrape: 0 };
}

// Six gears: the speed (m/s) at which each one is spent.
export const GEARS = [0, 13, 21, 30, 40, 52, 74];
function gearbox(p, dt, pull) {
  p.shifted = 0; if (p.shift > 0) p.shift -= dt; const spent = p.v / GEARS[p.gear], kick = pull > 1 ? .97 : .9;
  if (p.shift <= 0) { if (spent > kick && p.gear < 6 && pull > 0) { p.gear++; p.shifted = 1; p.shift = pull > 1 ? .13 : .2; } else if (p.gear > 1 && p.v < GEARS[p.gear - 1] * (pull > 1 ? .86 : .62)) { p.gear--; p.shifted = -1; p.shift = .1; } }
  const want = Math.max(.14, Math.min(1.02, p.v / GEARS[p.gear] + (p.drifting ? .16 : 0) + (p.v < 3 && pull > 0 ? .2 : 0))); p.rpm += (want - p.rpm) * Math.min(1, dt * 16);
}

// One step of driving. in: { steer -1..1, brake, boost, hand }. top: cruising speed now. wet 0..1 makes the tyres slower to answer.
export function drive(p, dt, input, { top = 38, wet = 0 } = {}) {
  p.px = p.x; p.ps = p.s; p.pyaw = p.yaw + p.slip;
  const R = p.ride, grip = R.grip * (1 - .28 * wet), v0 = p.v, vx0 = p.vx;
  // The wheel turns at the speed of hands: a tap is a nudge, holding it is a real turn, and it comes back faster than it goes.
  const back = Math.abs(input.steer) < Math.abs(p.steer) || input.steer * p.steer < 0, most = (back ? 9 : 6.5) * dt; p.steer += Math.max(-most, Math.min(most, input.steer - p.steer));
  // Too much steering while braking breaks the tyres loose; they bite again when the wheel comes back.
  const hard = Math.abs(p.steer) > .4 && p.v > 15;
  if (!p.drifting && hard && (input.hand || input.brake)) { p.drifting = true; p.driftT = 0; p.free = 0; }
  if (p.drifting) {
    p.driftT += dt; p.free = input.hand || input.brake ? 0 : p.free + dt;
    if (Math.abs(p.steer) < .15 || p.v < 9 || p.free > .7) p.drifting = false;
  }
  p.boosting = !!input.boost && p.boost > .001 && !input.brake && !p.drifting && p.held < .5;
  // The pedal takes a third of a second to bite, and tyres hold about one g: stopping takes road.
  p.braking = !!input.brake; p.press = Math.max(0, Math.min(1, p.press + (input.brake ? dt * 3 : -dt * 7)));
  let a;
  if (p.boosting) { a = p.v < top * 1.52 ? 18 : 0; p.boost = Math.max(0, p.boost - dt / 3.6); }
  else if (input.brake) a = p.drifting ? -5.5 : -(2 + 7.8 * p.press) * (1 - .3 * wet);
  else if (p.drifting) a = input.hand ? -4.5 : -2;
  else a = p.v < top ? Math.min(12 - p.v * .12, 2.5 + (top - p.v) * .7) * (1 - .8 * p.held) : -Math.min(6, (p.v - top) * .6);
  gearbox(p, dt, p.boosting ? 2 : input.brake ? 0 : 1); if (p.shift > 0 && a > 0) a *= .25; // the clutch is out
  p.boost = Math.min(1, p.boost + dt * (.018 + .1 * p.draft));
  p.v = Math.max(0, p.v + a * dt);
  const reach = (8 + .075 * p.v) * R.turn * Math.min(1, p.v / 13) * (p.drifting ? 1.16 : 1);
  // The nose turns first, the tyres then pull the car after it; heavier steering at speed comes out of the same sum.
  const fast = Math.max(6, p.v), aim = Math.atan2(p.steer * reach, fast), spring = 210 * grip; p.turn += ((aim - p.yaw) * spring - p.turn * 2 * .82 * Math.sqrt(spring)) * dt; p.yaw += p.turn * dt;
  p.vx += (Math.tan(p.yaw) * fast - p.vx) * Math.min(1, dt * (p.drifting ? 3.6 : 13) * grip);
  p.x += p.vx * dt; p.s += p.v * dt;
  // The tail swings out like a weight on a spring, and swings back a little too far.
  const out = p.drifting ? p.steer * .55 * R.drift : 0, k = p.drifting ? 34 : 62; p.swing += ((out - p.slip) * k - p.swing * 2 * .66 * Math.sqrt(k)) * dt; p.slip += p.swing * dt;
  p.ax = (p.vx - vx0) / dt; p.av = (p.v - v0) / dt;
  // How hard the rubber slides, 0..1: a drift most, then hard braking, a violent flick, and boost from low speed. It drives the screech, the marks and the smoke.
  const slide = p.v < 2 ? 0 : Math.max(p.drifting ? .7 + .3 * Math.min(1, Math.abs(p.slip) / .35) : 0, input.brake ? Math.max(0, p.press - .35) * 1.15 * Math.min(1, p.v / 9) : 0, Math.min(.6, Math.max(0, Math.abs(p.ax) - 26) / 40), p.boosting && p.v < 24 ? .65 : 0) * (1 - .6 * wet);
  p.scrub += (slide - p.scrub) * Math.min(1, dt * (slide > p.scrub ? 16 : 9)); if (p.scrub < .004) p.scrub = 0;
  // The barrier.
  p.scrape = Math.max(0, p.scrape - dt); const side = EDGE - p.wid / 2 - Math.abs(Math.sin(p.slip)) * p.len * .3; let wall = 0;
  if (Math.abs(p.x) > side) { wall = Math.abs(p.vx); p.x = Math.sign(p.x) * side; p.vx *= -.25; p.yaw *= .5; p.turn = -Math.sign(p.x) * .4; p.v -= p.v * dt * .35; }
  return wall;
}

const ahead = b => { const d = b.dir || 1, y = (b.yaw || 0) + (b.slip || 0); return [Math.sin(y) * d, Math.cos(y) * d]; };
// Two boxes on the road, seen from above. Returns how deep they overlap and the way out for a, or null.
export function touch(a, b) {
  const dx = a.x - b.x, ds = a.s - b.s; if (Math.abs(ds) > (a.len + b.len) / 2 + 1 || Math.abs(dx) > (a.len + b.len) / 2) return null;
  const fa = ahead(a), fb = ahead(b), axes = [fa, [fa[1], -fa[0]], fb, [fb[1], -fb[0]]]; let deep = 1e9, out = null;
  const half = (q, f, n) => Math.abs(f[0] * n[0] + f[1] * n[1]) * q.len / 2 + Math.abs(f[1] * n[0] - f[0] * n[1]) * q.wid / 2;
  for (const n of axes) {
    const d = dx * n[0] + ds * n[1], o = half(a, fa, n) + half(b, fb, n) - Math.abs(d); if (o <= 0) return null;
    if (o < deep) { deep = o; const k = d < 0 ? -1 : 1; out = { x: n[0] * k, s: n[1] * k, deep: o }; }
  }
  return out;
}

// What a hit does. speed: how fast the two close on each other along the line of the hit; end: nose or tail rather than flank.
export function judge(speed, end, oncoming, tough = 1) {
  if (end && oncoming && speed > 24) return { level: 'wreck', harm: 1 };
  if (speed < 5) return { level: 'scrape', harm: .03 * tough };
  return { level: 'solid', harm: Math.min(.7, (.07 + speed * .0125)) * tough };
}

export class Score {
  constructor() { this.points = 0; this.mult = 1; this.chain = 0; this.best = 1; this.passes = 0; this.flips = 0; this.far = 0; this.bank = 0; }
  step(dt, metres, oncoming) { this.far += metres; this.points += metres * (oncoming ? 2 : 1); if (this.mult > 1 && (this.chain -= dt) <= 0) this.mult = 1; }
  pass(gap, oncoming) {
    const hair = gap < STAGES.hair, got = (hair ? STAGES.hairPoints : STAGES.passPoints) * (oncoming ? 2 : 1) * this.mult;
    this.points += got; this.passes++; this.mult = Math.min(STAGES.top, this.mult + 1); this.best = Math.max(this.best, this.mult); this.chain = STAGES.chain;
    return { got, hair, oncoming, mult: this.mult };
  }
  flip() { const got = STAGES.flip * this.mult; this.points += got; this.flips++; this.chain = STAGES.chain; return got; }
  drift(sec) { const got = Math.round(STAGES.drift * sec * this.mult / 5) * 5; this.points += got; if (sec > 1) this.chain = Math.max(this.chain, 2); return got; }
  lose() { this.mult = 1; this.chain = 0; }
}
