// Parachutes: soldiers, crates and now and then a jeep float down beside the squares. The men take cover, shoot and run off again.
import * as THREE from 'three';
import { Kit, detail } from './kit.js';
import { TEAM, stands, standing } from './figures.js';
import { captain, jeep } from './figures44.js';
import { cast } from './front.js';
import { lifter } from './air.js';
import { tracer, flash } from './boom.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), any = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, soft = t => t * t * (3 - 2 * t), step = (t, a, b) => soft(clamp((t - a) / (b - a), 0, 1)), turn = d => Math.atan2(Math.sin(d), Math.cos(d)), HANG = 2.05;

// The harness is at the origin, the crown at the top. Twelve panels, scalloped at the rim.
function canopy(a, b, band) {
  const k = new Kit(), N = 12, S = 48, R = 11, pos = [], col = [], idx = [], c = new THREE.Color(), rim = .95; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) {
    const u = i / S * TAU, v = j / R, th = .1 + v * 1.36, puffed = 1 + .055 * Math.abs(Math.sin(u * N / 2)) * v, r = Math.sin(th) * rim * puffed, y = 1.5 + Math.cos(th) * .72 - (v > .99 ? 0 : 0) + .07 * v * v * Math.abs(Math.sin(u * N / 2)); pos.push(Math.cos(u) * r, y, Math.sin(u) * r); }
  for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const q = j * (S + 1) + i; idx.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); let n = 0;
  k.add('flag', g, a, { paint: (x, y, z, q, i) => { const f = Math.floor(i / 6), s = f % S, ring = Math.floor(f / S); q.set(ring === R - 2 ? band : Math.floor(s / S * N) % 2 ? b : a); } });
  for (let i = 0; i < N; i++) { const u = i / N * TAU, th = 1.46, r = Math.sin(th) * rim; k.tube('flag', '#efe7d2', [[Math.cos(u) * .05, 0, Math.sin(u) * .05], [Math.cos(u) * r * .55, .8, Math.sin(u) * r * .55], [Math.cos(u) * r, 1.5 + Math.cos(th) * .72, Math.sin(u) * r]], .008, { sides: 3, len: 4 }); } const { geometry, materials } = k.build(); return () => { const m = new THREE.Mesh(geometry, materials); m.castShadow = true; return m; };
}
function crate(c) { const k = new Kit(), w = c.hat ? c.tank : c.us ? '#a88a54' : '#8b95a0'; k.box('cloth', w, [0, .24, 0], [.62, .44, .46], .02); for (const y of [.07, .41]) k.box('cloth', c.hat ? c.tank2 : c.us ? '#6d5630' : '#59646e', [0, y, 0], [.65, .05, .49], .01); for (const x of [-.2, .2]) k.box('cloth', '#e9dfc6', [x, .24, 0], [.05, .47, .49], .01); k.box('cloth', c.facing, [0, .25, .235], [.16, .16, .012], .004); k.box('cloth', c.facing, [0, .465, 0], [.2, .012, .2], .004); return cast(k); }

export class Drop {
  constructor(air) { this.air = air; Object.assign(this, { all: [], turn: 1, count: 0 }); this.made = {}; }
  kit(side) { // built once for each side, and only then
    return this.made[side] ||= (() => { const T = TEAM[side], was = standing(); stands(false); detail(.62); const man = captain(T), car = jeep(T, true), q = { man: cast(man, ['legL', 'legR']), jeep: cast(car, ['axF', 'axB']), crate: crate(T), chute: T.hat ? canopy('#f3ead2', T.main, T.facing) : T.us ? canopy('#f3ead2', '#aab377', '#2f74ea') : canopy('#e6e9ee', '#94a2ad', '#e0343a'), cargo: canopy('#ff9d3c', '#f6e6c4', T.facing), muzzle: man.marks.muzzle }; detail(1); stands(was); return q; })();
  }
  // One of each, to be drawn out of sight at the start.
  sample() { return [1, -1].flatMap(s => { const q = this.kit(s); return [q.man(), q.jeep(), q.crate(), q.chute(), q.cargo()]; }); }
  get busy() { return this.all.some(j => j.air); }
  launch(side = this.turn = -this.turn, menu = false) {
    const air = this.air, cam = air.stage.camera, az = air.stage.at.az, R = V(Math.cos(az), 0, -Math.sin(az)), F = V(-Math.sin(az), 0, -Math.cos(az)), dir = R.clone().multiplyScalar(Math.random() < .5 ? 1 : -1), H = menu ? 5.4 : 7.2, L = 96, sec = 12.5;
    // Never on the near side: up in the air they would hang in front of the squares.
    const list = air.spots(menu ? 9 : 11, menu ? 15 : 11, { inner: 6.05, gap: 1.05, clear: 1.45, seen: true, ok: p => p.dot(F) > (menu ? 3 : -4.4) }); if (list.length < 3) return false; this.count++;
    // As far forward as the aeroplanes can still be seen at the top of the picture.
    let f0 = 6; const v = V(); while (f0 > -4 && v.copy(F).multiplyScalar(f0).setY(H).project(cam).y > .7) f0 -= .3; if (menu) f0 = 9;
    const kind = lifter(side), team = [[0, 0], [-2.7, -4.6]].map(([f, back], i) => { const g = air.make(kind), o = F.clone().multiplyScalar(f0 + f).addScaledVector(dir, -L / 2 + back).setY(H + i * .3); g.scale.setScalar(1.3); const p = { g, t: 0, sec, o, dir, at: u => o.clone().addScaledVector(dir, u * L), drops: [], sway: i * 2 }; air.planes.push(p); return p; }); air.sound.play('drone', sec);
    list.sort((a, b) => b.dot(F) - a.dot(F)).forEach((p, i) => {
      const f = team[i * 2 < list.length ? 0 : 1], q = this.kit(side), what = i === 1 ? 'crate' : i === list.length - 2 && list.length > 5 ? (Math.random() < .5 ? 'jeep' : 'crate') : 'man', t0 = sec * clamp((p.dot(dir) * any(.42, .62) - f.o.dot(dir) - .4) / L, .05, .95), root = new THREE.Group(), body = q[what](), chutes = Array.from({ length: what === 'jeep' ? 3 : 1 }, () => what === 'man' ? q.chute() : q.cargo());
      body.scale.setScalar(what === 'man' ? .92 : what === 'jeep' ? 1 : .95); body.position.y = -HANG; for (const [n, c] of chutes.entries()) { c.position.y = -HANG + (what === 'man' ? .72 : what === 'jeep' ? .6 : .42); c.rotation.set(what === 'jeep' ? Math.sin(n * 2.1) * .3 : 0, n, what === 'jeep' ? Math.cos(n * 2.1) * .3 : 0); root.add(c); } root.add(body); root.visible = false; air.world.scene.add(root);
      this.all.push({ root, body, chutes, what, side, f, p, muzzle: q.muzzle, t: -t0, T: any(5.4, 6.4) * (H / 7.2), o: any(0, 6), air: true, out: this.away(p), yaw: any(-3, 3), next: 1.6, shots: 0, stay: any(5, 8) });
    }); return true;
  }
  // Straight away from the board.
  away(p) { return Math.abs(p.x) > Math.abs(p.z) ? V(Math.sign(p.x), 0, any(-.25, .25)).normalize() : V(any(-.25, .25), 0, Math.sign(p.z)).normalize(); }
  update(dt) { for (const j of this.all) { j.t += dt; if (j.t < 0) continue; j.air ? this.fall(j, dt) : j.what === 'crate' ? this.lie(j) : j.what === 'jeep' ? this.drive(j, dt) : this.fight(j, dt); this.fold(j, dt); } this.all = this.all.filter(j => !j.gone); }
  fall(j, dt) {
    const { root, body, p, T } = j; if (!j.a) { j.a = j.f.at(j.f.t / j.f.sec).setY(j.f.g.position.y - .5); j.v = j.f.dir; root.visible = true; } if (j.t > .5 && !j.open) { j.open = true; this.air.sound.play('chute'); }
    const u = clamp(j.t / T, 0, 1), y = u < .1 ? 1 - u * 1.9 : .81 * (1 - (u - .1) / .9), wide = 1 - (1 - u) ** 2, open = step(j.t, .45, .85) + .16 * Math.sin(clamp((j.t - .6) / .55, 0, 1) * PI), sway = Math.sin(j.t * 1.7 + j.o) * .2 * (1 - u * .5) * open;
    root.position.set(j.a.x + (p.x - j.a.x) * wide, p.y + HANG + (j.a.y - p.y) * y, j.a.z + (p.z - j.a.z) * wide); root.rotation.set(sway, j.yaw + j.t * .12, Math.cos(j.t * 1.3 + j.o) * .16 * (1 - u * .5) + (1 - Math.min(1, j.t * 1.6)) * .9); for (const c of j.chutes) c.scale.set(.1 + .7 * open, 1.0 - .14 * Math.min(1, open), .1 + .7 * open);
    const l = body.userData.limbs; if (l.legL) { const k = Math.sin(j.t * 3 + j.o) * .22; l.legL.rotation.x = -.35 + k; l.legR.rotation.x = -.1 - k; } if (u < 1) return;
    // down: the man and his parachute part company
    j.air = false; j.t = 0; root.rotation.set(0, root.rotation.y, 0); const at = body.getWorldPosition(V()), yaw = root.rotation.y, W = this.air.world; W.scene.attach(body); body.position.copy(at).setY(p.y); body.rotation.set(0, yaw, 0); j.yaw = yaw; for (const c of j.chutes) { W.scene.attach(c); c.userData.from = [c.position.clone(), c.rotation.clone(), c.scale.clone()]; } W.scene.remove(root);
    const heavy = j.what !== 'man'; for (let i = 0; i < (heavy ? 16 : 8); i++) { const a = i / (heavy ? 16 : 8) * TAU; W.puff(p.clone().add(V(Math.cos(a) * .3, .06, Math.sin(a) * .3)), { size: heavy ? .4 : .26, alpha: .45, rise: .25, life: 1.2, color: '#a8957a', wide: heavy ? .4 : .22 }); } if (heavy) W.burst(p, ['#6b4a2a', '#a4804f'], 20, .6, 6); this.air.sound.play('land');
    for (const q of Object.values(l)) q.rotation.set(0, 0, 0);
  }
  // The silk sinks to the ground on the far side of whoever wore it, and is gone after a while.
  fold(j) {
    if (j.air || !j.chutes.length) return; const k = step(j.t, 0, 1.5), g = 1 - step(j.t, 7, 8); j.chutes.forEach((c, i) => { const [p, r, s] = c.userData.from, d = j.out, off = .85 + i * .35; c.position.set(p.x + d.x * off * k, p.y + (j.p.y + .1 - p.y) * step(j.t, 0, 1.1), p.z + d.z * off * k + (i - 1) * (j.chutes.length > 1 ? .5 : 0) * k); c.rotation.set(r.x * (1 - k), r.y, r.z * (1 - k)); c.scale.set(s.x * (1 + .12 * k) * g + .001, s.y * (1 - .9 * k) * g + .001, s.z * (1 + .05 * k) * g + .001); if (g <= 0) this.air.world.scene.remove(c); }); if (g <= 0) j.chutes = [];
  }
  lie(j) { const s = j.t < .5 ? 1 - Math.sin(j.t / .5 * PI) * .08 : 1 - step(j.t, 20, 21); j.body.scale.set(.95 * (j.t < .5 ? 2 - s : s) + .001, .95 * s + .001, .95 * (j.t < .5 ? 2 - s : s) + .001); if (j.t > 21) this.end(j); }
  end(j) { this.air.world.scene.remove(j.body); for (const c of j.chutes) this.air.world.scene.remove(c); j.gone = true; }
  // Along out, but round the gun pits.
  move(j, v, dt) { const b = j.body.position, d = j.out.clone(); for (const k of this.air.keep) { const x = b.x - k.x, z = b.z - k.z, r = Math.hypot(x, z); if (r < 2.2 && x * d.x + z * d.z < 0) { const s = Math.sign(d.x * z - d.z * x) || 1; d.add(V(-d.z * s, 0, d.x * s).multiplyScalar((2.2 - r) * 1.6)); } } d.normalize(); b.addScaledVector(d, v * dt); b.y = this.air.height(b.x, b.z); j.yaw += turn(Math.atan2(d.x, d.z) - j.yaw) * (1 - Math.exp(-dt * 7)); return Math.max(Math.abs(b.x), Math.abs(b.z)) > 17; }
  drive(j, dt) { const b = j.body, l = b.userData.limbs, go = step(j.t, 2.6, 3.6), W = this.air.world; if (j.t < .6) b.position.y = j.p.y + Math.abs(Math.sin(j.t / .6 * PI * 2)) * .09 * (1 - j.t / .6); if (go > 0) { if (!j.on) { j.on = true; this.air.sound.play('jeep'); } j.far = (j.far || 0) + go * 3 * dt; if (this.move(j, go * 3, dt)) return this.end(j); for (const q of [l.axF, l.axB]) if (q) q.rotation.x = j.far / .13; if (Math.random() < .35) W.puff(b.position.clone().setY(b.position.y + .08), { size: .3, alpha: .4, rise: .3, life: 1.2, color: '#a8957a', wide: .15 }); } b.rotation.set(Math.sin(j.t * 40) * .008 * go, j.yaw, 0); }
  fight(j, dt) {
    const { body: b, side } = j, l = b.userData.limbs, air = this.air, W = air.world, run = step(j.t, j.stay, j.stay + .4); if (run > 0) { const w = Math.sin(j.t * 12 + j.o); if (this.move(j, 2.1 * run, dt)) return this.end(j); l.legL.rotation.x = w * .85; l.legR.rotation.x = -w * .85; b.position.y += Math.abs(w) * .06; b.rotation.set(.16, j.yaw, 0); return; }
    // on one knee, facing the enemy's side of the field
    const kneel = step(j.t, .7, 1.2), dip = Math.sin(clamp(j.t / .6, 0, 1) * PI), aim = side > 0 ? PI : 0; if (j.aim === undefined) j.aim = aim + any(-.35, .35); j.yaw += turn(j.aim - j.yaw) * (1 - Math.exp(-dt * 5)); j.kick = (j.kick || 0) * Math.exp(-dt * 14); l.legL.rotation.x = -1.25 * kneel - dip * .7; l.legR.rotation.x = .95 * kneel - dip * .7; b.position.y = j.p.y - .14 * kneel - .12 * dip; b.rotation.set(.05 * kneel - j.kick * .06, j.yaw, 0);
    if (j.t > j.next && j.t < j.stay - .3) { j.next = j.t + (++j.shots % 4 ? .09 : any(.7, 1.7)); j.kick = 1; b.updateMatrixWorld(); const p = V(...j.muzzle).applyMatrix4(b.matrixWorld), d = V(Math.sin(j.yaw) + any(-.05, .05), 0, Math.cos(j.yaw) + any(-.05, .05)), q = b.position.clone().addScaledVector(d, any(5, 7.5)); if (Math.max(Math.abs(q.x), Math.abs(q.z)) < 6) { const o = Math.abs(b.position.x) > 6 ? 'x' : 'z'; q[o] = b.position[o]; } q.y = this.air.height(q.x, q.z) + .1; flash({ stage: air.stage, world: W }, p, .24, .2); tracer({ stage: air.stage, world: W }, p, q, { speed: 26, long: .55 }); if (j.shots % 2) air.sound.play('pop'); air.stage.wait(p.distanceTo(q) / 26).then(() => W.burst(q, ['#c8b48a', '#8a6f4c', '#ffe9a8'], 5, .35, 4)); }
  }
}
