// A car that has left its wheels: a solid box that flies, rolls, bounces on its corners and slides to rest.
// x right, y up, z = -s (metres). q is a quaternion [x, y, z, w]. The box starts with its nose along -z.
import { EDGE } from './paths.js';
const G = 9.81;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const turn = (q, v) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map(n => n * 2), k = cross(u, t); return [v[0] + q[3] * t[0] + k[0], v[1] + q[3] * t[1] + k[1], v[2] + q[3] * t[2] + k[2]]; };
const back = (q, v) => turn([-q[0], -q[1], -q[2], q[3]], v);

export class Tumble {
  // yaw: turn to the right seen from above, as elsewhere. v: [x, y, z] metres a second. w: spin about x, y, z.
  constructor(car, { v, w, yaw = 0, y = car.hgt / 2 + .02 }) {
    this.half = [car.wid / 2, car.hgt / 2, car.len / 2]; this.p = [car.x, y, -car.s]; this.v = [...v]; this.w = [...w];
    this.q = [0, Math.sin(-yaw / 2), 0, Math.cos(-yaw / 2)]; this.pp = [...this.p]; this.pq = [...this.q];
    const [a, b, c] = this.half; this.inv = [3 / (b * b + c * c), 3 / (a * a + c * c), 3 / (a * a + b * b)]; // per unit of mass
    this.still = 0; this.asleep = false; this.age = 0; this.hits = []; this.turned = 0; this.air = 0;
  }
  spin(t) { return turn(this.q, back(this.q, t).map((n, i) => n * this.inv[i])); }
  push(r, j) { for (let i = 0; i < 3; i++) this.v[i] += j[i]; const d = this.spin(cross(r, j)); for (let i = 0; i < 3; i++) this.w[i] += d[i]; }
  give(r, n) { return 1 + dot(cross(this.spin(cross(r, n)), r), n); }
  step(dt) {
    this.pp = [...this.p]; this.pq = [...this.q]; this.hits.length = 0; if (this.asleep) return;
    this.age += dt; this.v[1] -= G * dt;
    for (let i = 0; i < 3; i++) { this.v[i] *= 1 - .06 * dt; this.w[i] *= 1 - .35 * dt; this.p[i] += this.v[i] * dt; }
    const q = this.q, [x, y, z] = this.w, h = dt / 2, [a, b, c, d] = q;
    q[0] += h * (x * d + y * c - z * b); q[1] += h * (y * d + z * a - x * c); q[2] += h * (z * d + x * b - y * a); q[3] += h * (-x * a - y * b - z * c);
    const l = Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] /= l;
    this.turned += Math.hypot(this.w[0], this.w[2]) * dt;
    let low = 0, any = false; const [hx, hy, hz] = this.half, touching = [];
    for (let i = 0; i < 8; i++) { const r = turn(q, [i & 1 ? hx : -hx, i & 2 ? hy : -hy, i & 4 ? hz : -hz]), deep = -(this.p[1] + r[1]); if (deep > 0) { touching.push(r); low = Math.max(low, deep); any = true; } }
    // Corners take turns a few times over, so a car lying flat settles instead of buzzing.
    for (let n = 0; n < 4 && any; n++) for (const r of touching) {
      const u = cross(this.w, r), vel = [this.v[0] + u[0], this.v[1] + u[1], this.v[2] + u[2]]; if (vel[1] >= 0) continue;
      const bounce = n === 0 && vel[1] < -1.6 ? .28 : 0, j = -(1 + bounce) * vel[1] / this.give(r, [0, 1, 0]);
      if (n === 0 && vel[1] < -2) this.hits.push({ x: this.p[0] + r[0], z: this.p[2] + r[2], hard: -vel[1], v: [...this.v] });
      this.push(r, [0, j, 0]);
      const u2 = cross(this.w, r), sx = this.v[0] + u2[0], sz = this.v[2] + u2[2], sp = Math.hypot(sx, sz);
      if (sp > 1e-4) { const t = [sx / sp, 0, sz / sp], f = Math.min(.62 * j, sp / this.give(r, t)); this.push(r, [-t[0] * f, 0, -t[2] * f]); }
    }
    this.p[1] += low * .4; this.air = any ? 0 : this.air + dt;
    const wall = EDGE - .4; if (Math.abs(this.p[0]) > wall) { const k = Math.sign(this.p[0]); this.p[0] = k * wall; if (this.v[0] * k > 0) { if (Math.abs(this.v[0]) > 2) this.hits.push({ x: this.p[0], z: this.p[2], hard: Math.abs(this.v[0]), v: [...this.v] }); this.v[0] *= -.4; } }
    const quick = Math.hypot(...this.v) + Math.hypot(...this.w); this.still = any && quick < .55 ? this.still + dt : 0;
    if (any && quick < 1.6) for (let i = 0; i < 3; i++) { this.v[i] *= 1 - 3 * dt; this.w[i] *= 1 - 3 * dt; }
    if (this.still > .35 || this.age > 14) { this.asleep = true; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.pp = [...this.p]; this.pq = [...q]; }
  }
  // Which way the nose lies on the road, for collisions with the wreck.
  get yaw() { const n = turn(this.q, [0, 0, -1]); return Math.atan2(n[0], -n[2]); }
  get sliding() { return !this.asleep && this.air < .05 && Math.hypot(this.v[0], this.v[2]) > 3; }
}
