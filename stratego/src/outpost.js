// A watchtower on each corner of the board, two for either side. Their searchlight wanders over the enemy's men; whoever moves while it is on him sets off the alarm.
// While the sun is up a lamp would hardly show, so then it is a laser.
// What being seen means is up to the game (engine.js); the light picks its next man by where he stands, never by who he is.
import * as THREE from 'three';
import { Kit, detail } from './kit.js';
import { TEAM, flag } from './figures.js';
import { crew } from './figures44.js';
import { cast } from './front.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), any = (a, b) => a + Math.random() * (b - a), soft = t => t * t * (3 - 2 * t), clamp = THREE.MathUtils.clamp, WHITE = new THREE.Color('#fff3d2'), RED = new THREE.Color('#ff4a30'), LAMP = V(0, 1.36, .3), SIZE = .95, SHOUT = 4.6;
export const DECK = .82;

function tower(c) { // four legs, a deck with a parapet of sandbags, a ladder, and the horns of the siren
  const k = new Kit(), wood = '#8a6844', old = '#6d5136'; k.coarse = .3;
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.tube('cloth', wood, [[x * .5, -.12, z * .5], [x * .36, DECK, z * .36]], .042, { sides: 6 });
  for (const s of [-1, 1]) { k.tube('cloth', old, [[-.48, .1, s * .48], [.39, .66, s * .39]], .022, { sides: 5 }); k.tube('cloth', old, [[.48, .1, s * .48], [-.39, .66, s * .39]], .022, { sides: 5 }); k.tube('cloth', old, [[s * .48, .1, -.48], [s * .39, .66, .39]], .022, { sides: 5 }); }
  for (let i = 0; i < 6; i++) k.box('cloth', i % 2 ? wood : '#97744d', [-.4 + i * .16, DECK, 0], [.15, .05, .98], .01);
  for (let i = 0; i < 20; i++) { const u = i / 20 * 4, s = Math.floor(u), v = (u - s) * .92 - .46, [x, z] = [[v, .46], [.46, -v], [-v, -.46], [-.46, v]][s]; if (s === 2 && Math.abs(v) < .2) continue; for (let l = 0; l < 2; l++) k.add('cloth', new THREE.SphereGeometry(.12, 7, 5), ['#b8a071', '#a68d5f', '#c4ad80'][(i + l) % 3], { p: [x, DECK + .08 + l * .11, z], r: [0, s % 2 ? PI / 2 : 0, 0], s: [1.15, .55, .7] }); }
  for (const s of [-1, 1]) k.tube('cloth', wood, [[s * .11, -.1, -.95], [s * .11, DECK + .1, -.5]], .02, { sides: 5 }); for (let i = 0; i < 4; i++) k.box('cloth', '#a5825a', [0, .1 + i * .2, -.86 + i * .1], [.22, .025, .03], .005);
  k.cyl('cloth', '#3c4046', [-.42, DECK + .5, -.38], .02, .02, .75, { seg: 6 }); for (const s of [-1, 1]) k.cyl('cloth', c.hat ? c.tank : c.us ? '#6f7a42' : '#66717c', [-.42 + s * .1, DECK + .86, -.38], .035, .1, .16, { r: [0, 0, s * PI / 2], seg: 12 });
  k.cyl('cloth', '#5b3d26', [.42, DECK + .5, -.38], .016, .02, 1.0, { seg: 6 }); flag(k, [.435, DECK + .82, -.38], .36, .22, () => c.facing, 10, 6); for (const f of ['metal', 'glaze']) { k.parts.cloth.push(...k.parts[f]); k.parts[f] = []; } return k.mesh();
}
function lamp(c) { const k = new Kit(); k.cyl('cloth', c.hat ? c.tank2 : c.us ? '#5d6838' : '#59636d', [0, 0, .02], .15, .15, .22, { r: [PI / 2, 0, 0], seg: 18 }); k.ring('cloth', '#2e3136', [0, 0, .13], .148, .016, { seg: 20 }); k.cyl('cloth', '#33373c', [0, -.18, 0], .025, .04, .24, { seg: 8 }); k.cyl('glow', '#ffe9b0', [0, 0, .135], .125, .125, .01, { r: [PI / 2, 0, 0], seg: 20, g: 1 }); for (const f of ['metal', 'glaze']) { k.parts.cloth.push(...k.parts[f]); k.parts[f] = []; } return k.mesh(false); }
function shaft() { // the beam in the air: thin where you look through its edge, gone just above the ground
  const g = new THREE.CylinderGeometry(1, .12, 1, 28, 1, true).translate(0, .5, 0).rotateX(PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: WHITE.clone() } },
    vertexShader: '#include <hills>\nvarying float v, f; void main(){ v = position.z; vec4 p = viewMatrix * lift(modelMatrix * vec4(position, 1.)); vec3 n = normalize(normalMatrix * normal); f = abs(dot(n, normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float v, f; uniform float k; uniform vec3 c; void main(){ gl_FragColor = vec4(c * k * pow(clamp(f, .001, 1.), 1.8) * (1. - v * .72) * smoothstep(1., .82, v), 1.); }' })); m.renderOrder = 5; m.frustumCulled = false; return m;
}

// By day: two thin yellow rays, to the left and the right edge of what the tower can see. Between them the air is a little lighter, as in the beam of the evening.
const RAY = { transparent: true, depthWrite: false, vertexShader: '#include <hills>\nvarying float f, v; void main(){ v = position.z; vec4 p = viewMatrix * lift(modelMatrix * vec4(position, 1.)); f = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float f, v; uniform float k; uniform vec3 c; void main(){ float core = smoothstep(.72, .97, f); gl_FragColor = vec4(mix(c, vec3(1.), core * .22) * (1.2 + core), k * (smoothstep(.05, .9, f) * .5 + core * .5)); }' };
const LASER = new THREE.Color('#ffe88c');
function laser() {
  const g = new THREE.Group(), c = { value: LASER.clone() }, k = { value: 0 }, m = new THREE.ShaderMaterial({ ...RAY, uniforms: { c, k } }), geo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, .5, 0).rotateX(PI / 2), rays = [-1, 1].map(() => { const r = new THREE.Mesh(geo, m); r.renderOrder = 5; r.frustumCulled = false; g.add(r); return r; });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), m); eye.renderOrder = 5; g.add(eye); g.visible = false; return { g, c, k, rays, eye };
}

export class Outposts {
  // prey(side): where men stand that a light of this side could look for, as [x, z, weight]; shout(tower): put the words on the screen
  constructor({ stage, world, sound, height, prey, shout }) {
    Object.assign(this, { stage, world, sound, height, prey, shout, towers: [], teams: {}, power: 0 }); detail(.62);
    for (const side of [1, -1]) {
      const T = TEAM[side], base = this.tower(T), head = this.lamp(T, world), man = cast(this.guard(T), ['armL', 'staff']), beam = shaft(), spot = new THREE.SpotLight('#fff3d2', 0, 0, .12, .45, 0); spot.castShadow = false; const ray = laser(); world.scene.add(beam, spot, spot.target, ray.g);
      const own = [-1, 1].map(x => { const g = new THREE.Group(), b = base.clone(), l = new THREE.Mesh(head.geometry, head.material), m = man(), yaw = Math.atan2(-x * 5, -side * 9); b.castShadow = b.receiveShadow = true; b.rotation.y = side > 0 ? PI : 0; l.position.copy(LAMP); l.rotation.order = 'YXZ'; m.scale.setScalar(.8); g.add(b, l, m); g.position.set(x * 6.35, 0, side * 4.65); world.scene.add(g); const w = { g, l, m, side, yaw, rest: yaw, pitch: .2, o: x * 2 + side }; this.towers.push(w); return w; });
      this.teams[side] = { side, own, up: own[side > 0 ? 1 : 0], beam, spot, ray, k: 0, p: V(0, 0, -side * 3), a: V(0, 0, -side * 3), b: V(0, 0, -side * 3), t: 1, T: 1, stay: any(0, 1.5), shift: any(14, 22), alarm: 0, mark: null, tint: WHITE.clone() };
    }
    detail(1); this.seat(); this.update(0, {});
  }
  tower(c) { return tower(c); }
  lamp(c) { return lamp(c); }
  guard(c) { return crew(c, false); }
  arms(cry, s) { return cry ? [-2.6 + s * .35, -2.6 - s * .35] : [-.9, -.5]; } // left and right, when he shouts and when he does not
  // Close to the squares on the open ground; a step back when there is a table in the way.
  // On an upright screen they stand behind their own army, where they can be seen.
  seat(table, tall) { for (const w of this.towers) { w.g.position.x = Math.sign(w.g.position.x) * (tall ? 4.45 : table ? 7 : 6.35); w.g.position.z = w.side * (tall ? 8.1 : 4.65); w.g.position.y = this.height(w.g.position.x, w.g.position.z); } }
  repair() { for (const w of this.towers) { w.dead = false; w.g.visible = true; } }
  fell(w) { w.g.visible = false; }
  // A man of this side goes from a to b. Is one of the enemy's lights on him, at either end?
  spot(side, a, b, man) {
    const q = this.teams[-side]; if (!this.lit || q.up.dead || q.k < .6 || q.alarm > 0 || q.dark) return false; const on = p => Math.hypot(p.x - q.p.x, p.z - q.p.z) < SIZE + .32; if (!on(a) && !on(b)) return false;
    q.alarm = SHOUT; q.mark = man; q.from = q.p.clone(); this.sound.play('alarm', q.side); this.shout?.(q.up, q.side); return true;
  }
  aim(q) { // somebody else to look at
    const l = this.prey(q.side), all = l.reduce((s, x) => s + x[2], 0); let r = Math.random() * all, z = l[l.length - 1]; for (const x of l) if ((r -= x[2]) < 0) { z = x; break; } q.a.copy(q.p); if (z) q.b.set(z[0] + any(-.3, .3), 0, z[1] + any(-.3, .3)); q.t = 0; q.T = .7 + q.a.distanceTo(q.b) * .5; q.stay = any(.8, 2.4);
  }
  update(dt, { go, night = 0, day = 0, dawn = 1, now = 0, near } = {}) {
    this.dot = 2 * this.stage.at.dist * .3057 / innerHeight; const L = this.laser = soft(clamp((day + dawn - .35) / .3, 0, 1)); this.lit = !!go; const soften = this.stage.hand; for (const q of Object.values(this.teams)) {
      q.alarm = Math.max(0, q.alarm - dt); const loud = q.alarm > 0, w = q.up;
      if (loud && q.mark?.parent) { q.b.copy(q.mark.position).setY(0); q.p.lerp(q.b, 1 - Math.exp(-dt * 7)); q.a.copy(q.p); q.t = 1; q.stay = 1; } else { q.mark = null; if (q.t < 1) { q.t = Math.min(1, q.t + dt / q.T); q.p.lerpVectors(q.a, q.b, soft(q.t)); } else if (go && (q.stay -= dt) < 0) this.aim(q); }
      if (!loud && (q.shift -= dt) < 0) q.dark = true; if (q.dark && q.k < .02) { q.dark = false; q.shift = any(16, 26); q.up = q.own.find(o => o !== q.up && !o.dead) || q.up; q.p.set(any(-3, 3), 0, -q.side * any(1.5, 4)); q.t = 1; q.stay = 0; } // the other tower takes over
      const want = go && !q.dark && !w.dead ? 1 : 0; if (w.dead) q.k = 0; q.k += clamp(want - q.k, -dt * 1.6, dt * 1.6); const beat = loud ? .5 + .5 * Math.cos((SHOUT - q.alarm) * 7.2) : 0; q.tint.copy(WHITE).lerp(RED, loud ? .35 + .5 * beat : 0);
      const head = w.g.position.clone().add(LAMP), to = q.p, d = to.clone().sub(head), len = d.length(); d.normalize(); w.want = Math.atan2(d.x, d.z); w.tilt = Math.asin(-d.y); head.addScaledVector(d, .13);
      const show = q.k * (loud ? 1.25 : 1); q.spot.visible = true; q.spot.intensity = show * (5 + 1.4 * day + 2.6 * night) * (1 - L * .72) * (soften ? .6 : 1); q.spot.color.copy(q.tint); q.spot.position.copy(head); q.spot.target.position.copy(to); q.spot.target.updateMatrixWorld(); q.spot.angle = Math.atan(SIZE / len);
      q.beam.visible = show > .01; q.beam.position.copy(head); q.beam.lookAt(to); q.beam.scale.set(SIZE, SIZE, len); q.beam.material.uniforms.k.value = show * (near ? .05 : .12 + .10 * night) * (1 - L * .2) * (soften ? .4 : 1); q.beam.material.uniforms.c.value.copy(q.tint);
      const R = q.ray, ray = show * L * (near ? .3 : 1); R.g.visible = ray > .01; if (R.g.visible) {
        R.k.value = Math.min(1, ray) * (loud ? .6 : .34) * (soften && !loud ? .62 : 1); R.c.value.copy(LASER).lerp(RED, loud ? .75 * beat : 0); R.eye.position.copy(head); const f = Math.hypot(d.x, d.z) || 1, n = Math.max(.006, .7 * this.dot);
        R.rays.forEach((r, i) => { const e = (i ? 1 : -1) * SIZE; r.position.copy(head); r.lookAt(to.x + d.z / f * e, .02, to.z - d.x / f * e); r.scale.set(n, n, Math.hypot(len, SIZE)); });
      }
      for (const o of q.own) { const on = o === w && go, y = on ? o.want : o.rest + Math.sin(now * .3 + o.o) * .5, turn = Math.atan2(Math.sin(y - o.yaw), Math.cos(y - o.yaw)), cry = loud && o === w; o.yaw += turn * (1 - Math.exp(-dt * 9)); o.pitch += ((on ? o.tilt : .1) - o.pitch) * (1 - Math.exp(-dt * 9)); o.l.rotation.set(o.pitch, o.yaw, 0);
        const L = o.m.userData.limbs, s = Math.sin(now * 13), e = 1 - Math.exp(-dt * 10), [al, ar] = this.arms(cry, s); o.m.position.set(-Math.sin(o.yaw) * .1, DECK + .03 + (cry ? Math.abs(s) * .07 : 0), -Math.cos(o.yaw) * .1); o.m.rotation.y = o.yaw + (cry ? s * .12 : 0); L.armL.rotation.x += (al - L.armL.rotation.x) * e; L.staff.rotation.x += (ar - L.staff.rotation.x) * e; }
    }
  }
}
