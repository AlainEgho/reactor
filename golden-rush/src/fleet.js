// Draws every vehicle. Each kind is one mesh used many times over; wheels are drawn apart so they can turn, steer and stay on the road while the body leans.
import * as THREE from 'three';
import { KINDS, NAMES } from './kinds.js';
import { makeCar, makeWheel, makeExtra, STYLES, COLOURS, EXTRAS } from './cars.js';
import { CAR } from './skin.js';

const MAX = 34, WHEELS = 260;
const base = new THREE.Matrix4(), body = new THREE.Matrix4(), T = new THREE.Matrix4(), R = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

class Batch {
  constructor(geometry, max, material = CAR) {
    geometry = geometry.clone(); this.lamp = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.lamp.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute('iLamp', this.lamp);
    const m = this.mesh = new THREE.InstancedMesh(geometry, material, max); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.n = 0; this.max = max;
  }
  put(matrix, colour, a = 0, b = 0, c = 0, d = 0) { if (this.n >= this.max) return; this.mesh.setMatrixAt(this.n, matrix); this.mesh.instanceColor.setXYZ(this.n, colour.r, colour.g, colour.b); this.lamp.setXYZW(this.n++, a, b, c, d); }
  done() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (this.n) for (const a of [m.instanceMatrix, m.instanceColor, this.lamp]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } this.n = 0; }
}

export class Fleet {
  constructor() {
    this.farFrom = 95; this.wheelFar = new Batch(makeWheel('car', true), WHEELS * 2); this.wheelFar.mesh.castShadow = false; this.group = new THREE.Group(); this.group.add(this.wheelFar.mesh); this.kinds = {}; this.extra = {}; this.wheel = {}; this.look = new Map(); this.white = new THREE.Color(1, 1, 1);
    for (const k of NAMES) { const { geometry, wheels } = makeCar(k), kind = this.kinds[k] = { batch: new Batch(geometry, MAX), far: new Batch(makeCar(k, true).geometry, MAX), wheels }; kind.far.mesh.castShadow = false; this.group.add(kind.batch.mesh, kind.far.mesh); }
    for (const x of ['board', 'luggage']) { this.extra[x] = new Batch(makeExtra(x), MAX); this.group.add(this.extra[x].mesh); }
    for (const w of STYLES) { this.wheel[w] = new Batch(makeWheel(w), WHEELS); this.group.add(this.wheel[w].mesh); }
  }
  // What stays the same about one car: its colour and load. What moves: lean, wheels.
  of(c) {
    let l = this.look.get(c.id);
    if (!l) { const h = n => { const x = Math.sin((+c.id || 1) * 91.7 + n * 47.3) * 43758.5; return x - Math.floor(x); }, list = COLOURS[c.kind], load = EXTRAS[c.kind]; l = { colour: new THREE.Color(list[Math.floor(h(1) * list.length)]), who: c.id === "me" ? .06 : h(5) * .4, load: load?.length && h(2) < .3 ? load[Math.floor(h(3) * load.length)] : null, spin: h(4) * 6, roll: 0, vr: 0, pitch: 0, vp: 0, last: 0, seen: 0 }; this.look.set(c.id, l); }
    return l;
  }
  begin(dt, now, origin) { this.dt = Math.min(dt, .05); this.now = now; this.s0 = origin; this.tick = (this.tick || 0) + 1; }

  // One car. k: how far between the last two game steps. o: what the player's own rig adds.
  put(c, k = 1, { night = 0, colour, rig, steer = 0, hazard = false, siren = 0, noTires } = {}) {
    const l = this.of(c), dt = this.dt, K = KINDS[c.kind], kind = this.kinds[c.kind], wheels = kind.wheels, far = !rig && Math.abs(c.s - this.s0) > this.farFrom, batch = far ? kind.far : kind.batch, bike = c.kind === 'bike'; l.seen = this.tick;
    let roll = 0, pitch = 0, up = 0; const tum = c.tumble;
    if (tum) {
      v.set(tum.pp[0] + (tum.p[0] - tum.pp[0]) * k, tum.pp[1] + (tum.p[1] - tum.pp[1]) * k, tum.pp[2] + (tum.p[2] - tum.pp[2]) * k + this.s0);
      q.set(...tum.pq).slerp(new THREE.Quaternion(...tum.q), k); base.compose(v, q, one).multiply(T.makeTranslation(0, -c.hgt / 2, 0)); body.copy(base); l.spin += (l.wv = (l.wv ?? 40) * (1 - dt * .5)) * dt;
    } else {
      const x = c.px + (c.x - c.px) * k, s = c.ps + (c.s - c.ps) * k, yaw = lerpA(c.pyaw ?? c.yaw, rig ? c.yaw + c.slip : c.yaw, k);
      e.set(0, -yaw + (c.dir < 0 ? Math.PI : 0), 0); base.compose(v.set(x, 0, -(s - this.s0)), q.setFromEuler(e), one);
      if (rig) { roll = rig.roll; pitch = rig.pitch; up = rig.y; }
      else { // a simple spring: sideways push from the turn, dive from the brakes
        const turn = (yaw - (l.yaw ?? yaw)) / Math.max(dt, .001) * c.v; l.yaw = yaw; const a = Math.max(-9, Math.min(9, turn));
        l.vr += (-a * .16 * K.lean - l.roll * 60 - l.vr * 7) * dt; l.roll += l.vr * dt; l.vp += (Math.max(-9, Math.min(5, c.acc || 0)) * .22 - l.pitch * 70 - l.vp * 7) * dt; l.pitch += l.vp * dt; roll = l.roll * (c.kind === 'bus' || c.mass > 5 ? .6 : 1); pitch = l.pitch * Math.min(1, 4.6 / c.len); up = .008 * Math.sin(this.now * 7 + c.id);
      }
      if (bike) { const turn = rig ? c.vx * .045 + c.slip * .55 : c.yaw * 2.4; l.lean = (l.lean || 0) + (Math.max(-.75, Math.min(.75, turn)) - (l.lean || 0)) * Math.min(1, dt * 9); base.multiply(R.makeRotationZ(-l.lean)); body.copy(base); if (rig) body.multiply(R.makeRotationX(rig.pitch * .7)); }
      else body.copy(base).multiply(T.makeTranslation(0, up, 0)).multiply(R.makeRotationFromEuler(e.set(pitch, 0, -roll)));
      l.wv = c.v / .35;
    }
    const blink = (this.now * 1.5) % 1 < .5, sig = hazard ? 2 : c.signal || 0, lampX = night > .02 && !c.dead ? night : 0;
    batch.put(body, colour || l.colour, lampX, Math.max(c.brake || 0, c.braking ? 1 : 0), blink ? sig : 0, siren + l.who);
    if (l.load && !tum) this.extra[l.load[0]].put(T.makeTranslation(0, l.load[1], l.load[2]).premultiply(body), this.white);
    if (!noTires) for (const [x, z, r, w, style, front] of wheels) {
      const bumpY = rig && !tum ? rig.wheel[(z < 0 ? 0 : 2) + (x < 0 ? 0 : 1)] : 0; if (!tum) l.spin2 = 0;
      T.compose(v.set(x, r + bumpY, z), q.setFromEuler(e.set(-(l.roll2 = l.spin / 1) * 0 - l.spin * .35 / r, front ? -steer : 0, 0, 'YXZ')), s3.set(w, r, r)); (far ? this.wheelFar : this.wheel[style]).put(T.premultiply(base), this.white);
    }
    if (!tum) l.spin += c.v / .35 * dt; e.order = 'XYZ';
  }
  end() {
    for (const k of NAMES) { this.kinds[k].batch.done(); this.kinds[k].far.done(); } this.wheelFar.done(); for (const k in this.extra) this.extra[k].done(); for (const k in this.wheel) this.wheel[k].done();
    if (this.tick % 240 === 0) for (const [id, l] of this.look) if (l.seen < this.tick - 200) this.look.delete(id);
  }
  colourOf(c) { return this.of(c).colour; }
}
