// How the aircraft flies. An arcade model: it goes where the nose points, leans into every turn and levels out when the keys are let go.
import { clamp, ease, mix, wrap } from './math.js';

// The hangar. speed, turn: compared with the first; hull: how much it takes; boost: how long the burner lasts. after: the mission that unlocks it.
export const PLANES = {
  vanguard: { name: 'F35 Vanguard', about: 'The all-rounder. Steady in a turn, quick to settle.', speed: 1, turn: 1, hull: 100, boost: 1, after: 0 },
  bastion: { name: 'F35 Bastion', about: 'Broad wings and a thick skin. It forgives mistakes.', speed: .95, turn: .92, hull: 145, boost: .9, after: 1 },
  wraith: { name: 'F35 Wraith', about: 'Swept back, light and very fast. Do not hit anything.', speed: 1.1, turn: 1.14, hull: 78, boost: 1.35, after: 2 },
};
export const PITCH = .6, YAW = .86;

export class Flight {
  constructor(kind, cruise, at) { this.kind = kind; this.p = PLANES[kind]; this.cruise = cruise * this.p.speed; Object.assign(this, { x: at.x, y: at.y, z: at.z, yaw: at.h, pitch: 0, bank: 0, v: this.cruise, rate: 0, slip: 0, fuel: 1, boosting: false, power: 0, roll: 0, rollDir: 0, rollAt: 0, climbing: 0, push: 0, turnIn: 0 }); }
  get dir() { const c = Math.cos(this.pitch); return [Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; }
  // Lean as it is drawn: bank, plus a roll in progress.
  get lean() { const u = this.roll > 0 ? 1 - this.roll / .72 : 0; return this.bank + this.rollDir * (u * u * (3 - 2 * u)) * Math.PI * 2 * (this.roll > 0 ? 1 : 0); }
  // in: turn, climb -1..1, power -1..1, boost, roll -1/0/1. env: way (heading of the route), lat, width, roof, assist.
  step(dt, in_, env) {
    const p = this.p, turn = clamp(in_.turn || 0, -1, 1), climb = clamp(in_.climb || 0, -1, 1); this.turnIn = ease(this.turnIn, turn, dt, .07);
    // The burner empties in a few seconds and fills by itself.
    const was = this.boosting; this.boosting = !!in_.boost && this.fuel > (was ? 0 : .12); this.fuel = clamp(this.fuel + (this.boosting ? -dt / (3.4 * p.boost) : dt / 11), 0, 1); this.power = ease(this.power, this.boosting ? 1 : in_.power || 0, dt, .3);
    const want = this.cruise * (this.boosting ? 1.62 : 1 + (in_.power > 0 ? .3 : in_.power < 0 ? .38 : 0) * (in_.power || 0)); this.v = ease(this.v, want, dt, this.boosting ? .38 : .75);
    // Turning. Left alone it follows the way, so the hands can rest.
    let rate = turn * YAW * p.turn * mix(1, .84, clamp((this.v / this.cruise - 1) * 1.6, 0, 1)); if (env.assist && Math.abs(turn) < .05) rate += clamp(wrap(env.way - this.yaw) * 1.5, -.5, .5);
    const over = Math.abs(env.lat) - env.width; if (over > 0) { const inward = wrap(env.way - Math.sign(env.lat) * .55 - this.yaw); rate = mix(rate, clamp(inward * 2.4, -1.1, 1.1), clamp(over / 34, 0, 1)); }
    this.rate = ease(this.rate, rate, dt, .13); this.yaw += this.rate * dt; this.slip = ease(this.slip, turn * 24 * p.turn, dt, .12);
    this.bank = ease(this.bank, clamp(turn * .88 + this.rate * .42, -1.25, 1.25), dt, Math.abs(turn) > .05 ? .15 : .24);
    // Nose up and down; levels out by itself, and the sky has a lid.
    let pitch = climb * PITCH; const head = env.roof - this.y; if (head < 46) pitch = Math.min(pitch, clamp(head / 46, -.7, 1) * PITCH); if (env.assist && this.y < 20 && climb > -.35) pitch = Math.max(pitch, (20 - this.y) * .03); this.pitch = ease(this.pitch, pitch, dt, .17);
    if (in_.roll && this.roll <= 0 && this.rollAt <= 0) { this.roll = .72; this.rollDir = Math.sign(in_.roll); this.rollAt = 1.05; } this.rollAt -= dt; let dash = 0; if (this.roll > 0) { dash = this.rollDir * 46 * Math.sin(Math.PI * (1 - this.roll / .72)); this.roll = Math.max(0, this.roll - dt); }
    const d = this.dir, side = this.slip + dash + this.push, c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.push = ease(this.push, 0, dt, .5);
    this.x += (d[0] * this.v + c * side) * dt; this.y += d[1] * this.v * dt; this.z += (d[2] * this.v + s * side) * dt;
  }
  // A point of the aircraft in the world: right, up, back from its middle.
  point(r, u, b) { const B = this.lean, cb = Math.cos(B), sb = Math.sin(B), x = r * cb + u * sb, y0 = -r * sb + u * cb, cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), y = y0 * cp - b * sp, z = y0 * sp + b * cp, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); return [this.x + x * cy - z * sy, this.y + y, this.z + x * sy + z * cy]; }
}
// What touches: nose, tail, middle, wings. A little less than is drawn, to be kind.
export const FEEL = [[0, 0, -6.6], [0, .2, 5.6], [0, 0, 0], [-4.1, 0, 2.2], [4.1, 0, 2.2]];

// Flies the safe line by itself: for introductions, endings and the tests. ahead: seconds it looks forward.
export function pilot(f, route, line, s, { ahead = .6, off = [0, 0] } = {}) { const t = s + f.v * ahead, q = line.at(t), p = route.at(t, q.lat + off[0]), dx = p.x - f.x, dz = p.z - f.z, dy = q.y + off[1] - f.y, far = Math.hypot(dx, dz); return { turn: clamp(wrap(Math.atan2(dx, -dz) - f.yaw) * 2.2, -1, 1), climb: clamp(Math.atan2(dy, far) * 1.25 / PITCH, -1, 1), power: 0 }; }
