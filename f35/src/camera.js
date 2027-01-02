// Where the picture is taken from. Four views the player can choose, and scenes that are filmed: the take-over, the rival's entrance, crashes and victories.
import * as THREE from 'three';
import { clamp, ease, mix, smooth, wrap } from './math.js';
export const VIEWS = ['Chase', 'Close', 'Cockpit', 'Cinematic'];
const V = () => new THREE.Vector3(), A = V(), B = V(), N = (t, k) => Math.sin(t * 13.1 + k) * .5 + Math.sin(t * 27.7 + k * 2.3) * .3 + Math.sin(t * 47.3 + k * 4.1) * .2;

export class Camera {
  constructor(cam) { this.c = cam; this.view = 0; this.squeeze = 1; this.yaw = this.pitch = this.roll = 0; this.fov = 64; this.t = 0; this.shot = null; this.pos = V(); this.look = V(); this.wide = 0; this.cut = true; this.calm = false; this.back = 17; this.up = 4; this.vel = V(); this.was = V(); this.blend = 1; this.fromP = V(); this.fromQ = new THREE.Quaternion(); }
  // Starts a filmed scene; o may hold what it looks at.
  film(name, o = {}) { this.shot = { name, t: 0, ...o }; this.cut = true; }
  // Back to the player's own view, gliding rather than jumping.
  free(glide = .9) { if (!this.shot) return; this.shot = null; if (glide) { this.blend = 0; this.glide = glide; this.fromP.copy(this.c.position); this.fromQ.copy(this.c.quaternion); } this.fresh = true; }
  next() { this.view = (this.view + 1) % VIEWS.length; this.blend = 0; this.glide = .45; this.fromP.copy(this.c.position); this.fromQ.copy(this.c.quaternion); this.fresh = this.view === 3; return VIEWS[this.view]; }
  get inside() { return this.view === 2 && !this.shot && this.blend > .55; }
  update(dt, f, { shake = 0, width = 1.7 } = {}) {
    const c = this.c; this.t += dt; const fast = clamp(f.v / f.cruise - 1, -.4, .8), calm = this.calm ? .35 : 1; let fov = 62 + fast * 17 * calm, roll = 0; if (this.fresh) { this.yaw = f.yaw; this.pitch = f.pitch * .6; this.roll = 0; this.fresh = false; }
    const S = this.shot, d = f.dir, rx = Math.cos(f.yaw), rz = Math.sin(f.yaw), at = (fwd, side, up) => [f.x + d[0] * fwd + rx * side, f.y + d[1] * fwd + up, f.z + d[2] * fwd + rz * side];
    if (S) {
      S.t += dt; const t = S.t; if (S.name === 'intro') { const k = smooth(0, 3.1, t), a = mix(2.5, 0, k), r = mix(21, 17, k); this.pos.set(...at(-Math.cos(a) * r, Math.sin(a) * r, mix(-2.5, 4.4, k))); this.look.set(...at(mix(0, 34, k * k), 0, mix(0, 3, k))); fov = mix(46, 62, k); this.yaw = f.yaw; this.pitch = f.pitch * .7; }
      else if (S.name === 'rival') { const r = S.who, n = t < 1.15 ? 0 : 1; if (n !== S.n) { S.n = n; this.cut = true; } if (!n) { this.pos.set(...at(30, -15, -3.5)); A.set(r.x, r.y, r.z).sub(this.pos).normalize(); B.set(...at(0, 0, 0)).sub(this.pos).normalize(); this.look.lerpVectors(B, A, .5 - .2 * smooth(.7, 1.15, t)).multiplyScalar(40).add(this.pos); fov = 58; } else { const k = smooth(1.6, 3.9, t); this.pos.set(...at(mix(-27, -18, k), mix(5, 0, k), mix(1.5, 4.5, k))); this.look.set(...at(46, 0, mix(7, 3.4, k))); fov = mix(56, 62, k); } this.yaw = f.yaw; this.pitch = f.pitch; }
      else if (S.name === 'watch') { const q = S.at, k = smooth(0, 1, t); this.pos.set(...at(-19 - t * 1.2, 7, 7)); A.set(q.x, q.y, q.z); B.set(...at(60, 0, 2)); this.look.lerpVectors(B, A, k * .7); fov = 56; }
      else if (S.name === 'win') { const n = t < 3.1 ? 0 : 1, u = n ? t - 3.1 : t; if (n !== S.n) { S.n = n; this.cut = true; if (n) { S.p = [f.x + Math.sin(f.yaw) * 150 + rx * 16, f.y + 6, f.z - Math.cos(f.yaw) * 150 + rz * 16]; } } if (!n) { const a = 2.1 - u * .55; this.pos.set(...at(-Math.cos(a) * 22, Math.sin(a) * 22, 1.5 - u * 1.2)); this.look.set(f.x, f.y, f.z); fov = 50; } else { this.pos.set(...S.p); this.look.set(f.x, f.y, f.z); fov = clamp(50 - u * 5, 26, 50); } }
      else if (S.name === 'dead') { if (!S.p) { S.p = c.position.clone(); S.q = S.at; A.set(S.q[0], S.q[1], S.q[2]).sub(S.p); const l = A.length(); if (l < 33) S.p.addScaledVector(A.normalize(), l - 33); S.p.y = Math.max(5, S.p.y + 2); this.cut = false; } this.pos.copy(S.p); this.pos.y += t * 1.6; A.set(S.q[0], S.q[1], S.q[2]); this.look.lerp(A, 1 - Math.exp(-dt / .12)); if (t < .1) this.look.copy(A); fov = 58 - Math.min(6, t * 3); }
      else if (S.name === 'menu') { const a = S.a = (S.a ?? .9) + dt * S.turn; S.r = ease(S.r ?? 27, S.far, dt, .8); S.h = ease(S.h ?? 4, S.up, dt, .8); S.o = ease(S.o ?? 0, S.side, dt, .6); this.pos.set(...at(-Math.cos(a) * S.r, Math.sin(a) * S.r, S.h)); A.set(f.x, f.y, f.z).sub(this.pos).normalize(); B.set(-A.z, 0, A.x).multiplyScalar(-S.o * S.r * .46 * Math.min(1, width / 1.5)); this.look.set(f.x, f.y + S.drop, f.z).add(B); fov = S.fov; }
      c.position.copy(this.pos); c.up.set(0, 1, 0); c.lookAt(this.look);
    } else if (this.view === 2) {
      const e = f.point(0, 1.03, -3.55); this.yaw = f.yaw; this.pitch = f.pitch; roll = -f.lean * (this.calm && f.roll > 0 ? 0 : .92); c.position.set(...e); this.look2 = ease(this.look2 || 0, f.turnIn, dt, .2); c.rotation.set(f.pitch - .045, -f.yaw - this.look2 * .1, roll, 'YXZ'); fov = 72 + fast * 8 * calm;
    } else {
      const close = this.view === 1, cine = this.view === 3; this.yaw += wrap(f.yaw - this.yaw) * (1 - Math.exp(-dt / (cine ? .34 : .17))); this.pitch = ease(this.pitch, f.pitch * .82, dt, cine ? .36 : .2); this.back = ease(this.back, (close ? 12.6 : 18) + fast * (close ? 2.5 : 6) * calm, dt, .3); this.up = ease(this.up, close ? 3 : 4.5, dt, .3); roll = this.roll = ease(this.roll, -f.bank * (close ? .3 : .22) * calm, dt, .16);
      const swing = cine ? Math.sin(this.t * .31) * .5 : 0, a = this.yaw + swing, b = this.pitch + (cine ? Math.sin(this.t * .23) * .1 - .02 : 0), cb = Math.cos(b), D = (this.back + (cine ? 5 + 4 * Math.sin(this.t * .19) : 0)) * this.squeeze; c.position.set(f.x - Math.sin(a) * cb * D, Math.max(2.4, f.y - Math.sin(b) * D + this.up), f.z + Math.cos(a) * cb * D); A.set(f.x + Math.sin(this.yaw) * 46, f.y + Math.sin(this.pitch) * 52 + this.up * .74, f.z - Math.cos(this.yaw) * 46); if (cine) A.lerp(B.set(f.x, f.y + 1, f.z), .55); c.up.set(0, 1, 0); c.lookAt(A); c.rotateZ(roll);
    }
    if (!S && this.blend < 1) { this.blend = Math.min(1, this.blend + dt / this.glide); const k = this.blend * this.blend * (3 - 2 * this.blend); this.fromP.addScaledVector(A.set(d[0], d[1], d[2]), f.v * dt); c.position.lerpVectors(this.fromP, c.position, k); this.q ||= new THREE.Quaternion(); this.q.copy(c.quaternion); c.quaternion.slerpQuaternions(this.fromQ, this.q, k); }
    const q = shake + (fast > .25 && !this.calm && !S ? (fast - .25) * .1 : 0); if (q > .002) { c.rotateX(N(this.t, 1) * q * .028); c.rotateY(N(this.t, 5) * q * .028); c.rotateZ(N(this.t, 9) * q * .02); }
    if (width < 1) fov += (1 - width) * 22; this.fov = this.cut ? fov : ease(this.fov, fov, dt, .16); const near = this.inside ? .14 : .6; if (Math.abs(c.fov - this.fov) > .01 || c.near !== near) { c.fov = this.fov; c.near = near; c.updateProjectionMatrix(); } c.updateMatrixWorld(); this.vel.copy(c.position).sub(this.was).divideScalar(Math.max(dt, 1e-3)); if (this.cut || this.vel.length() > 900) this.vel.set(d[0] * f.v, d[1] * f.v, d[2] * f.v); this.was.copy(c.position); const cut = this.cut; this.cut = false; return cut;
  }
}
