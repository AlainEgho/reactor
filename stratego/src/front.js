// The guns beside the board. Each has a crew of two: aim, load, fire. Only for show: the shells come down next to the squares.
import * as THREE from 'three';
import { Kit, detail } from './kit.js';
import { TEAM, flag } from './figures.js';
import { crew, wheel, mark } from './figures44.js';
import { blast, flash } from './boom.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), any = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, soft = t => t * t * (3 - 2 * t), step = (t, a, b) => soft(clamp((t - a) / (b - a), 0, 1)), turn = d => Math.atan2(Math.sin(d), Math.cos(d));
const BRASS = '#d9a441', STEEL = '#5b6168';

// Fewer finishes, fewer things to draw: what is painted one way is moved to another.
const repaint = (k, from, to) => { for (const f of from) { k.parts[to].push(...k.parts[f]); k.parts[f] = []; } return k; };
// Everything in one plain finish, and only the limbs in keep as parts of their own: few enough pieces to draw a whole platoon.
export function cast(k, keep = []) {
  for (const f of Object.keys(k.parts)) { for (const g of k.parts[f]) { if (!keep.includes(g.tag)) g.tag = ''; if (f !== 'cloth' && f !== 'glow') k.parts.cloth.push(g); } if (f !== 'cloth' && f !== 'glow') k.parts[f] = []; }
  const body = k.build(''), limbs = keep.map(t => k.part(t)); return () => {
    const m = new THREE.Mesh(body.geometry, body.materials), l = {}; for (const q of limbs) { const n = l[q.tag] = new THREE.Mesh(q.geometry, q.materials); n.position.set(...q.p); m.add(n); } m.receiveShadow = m.castShadow = true; m.userData.limbs = l; return m;
  };
}

// ---------- A howitzer (short, thick, pointed at the sky) or an anti-tank gun (long and low); muzzle to +z ----------
function ordnance(c, big) {
  const k = new Kit(), body = c.tank, dark = c.tank2, el = big ? .66 : .1, r = big ? .25 : .2, w = big ? .36 : .33, Y = big ? .46 : .36, d = V(0, Math.sin(el), Math.cos(el)), n = V(0, Math.cos(el), -Math.sin(el)), at = (t, u = 0) => [0, Y + d.y * t + n.y * u, d.z * t + n.z * u];
  const rod = (a, b, r1, r2, col, u = 0, f = 'metal') => k.cyl(f, col, at((a + b) / 2, u), r2, r1, b - a, { r: [PI / 2 - el, 0, 0], seg: 18 });
  for (const s of [-1, 1]) {
    wheel(k, s * w, r, 0, r, big ? .11 : .09, { hub: body }); k.tube('glaze', body, [[s * .1, r + .03, -.05], [s * .2, r * .7, -.5], [s * .36, .06, -1.05]], big ? .05 : .04, { sides: 8 }); k.box('metal', '#6b6f78', [s * .37, .08, -1.08], [.2, .17, .035], .01, { r: [.2, 0, 0] }); k.tube('metal', STEEL, [[s * .27, .16, -.72], [s * .33, .3, -.86]], .014, { sides: 5 });
    k.box('glaze', dark, [s * .1, Y - .02, .0], [.045, .24, .3], .02); k.cyl('metal', '#8d949d', [s * .14, Y - .02, .02], .055, .055, .03, { r: [0, 0, PI / 2], seg: 16 });
    if (big) k.box('glaze', body, [s * .235, .55, .17], [.21, .42, .025], .01, { r: [-.22, s * -.12, 0] }); else { k.box('glaze', body, [s * .25, .4, .2], [.36, .42, .025], .01, { r: [-.3, s * -.24, 0] }); k.box('glaze', dark, [s * .24, .43, .175], [.3, .03, .02], .006, { r: [-.3, s * -.24, 0] }); }
    const p = big ? [s * .235, .57, .187] : [s * .27, .41, .222], o = { r: big ? [-.22, s * -.12, 0] : [-.3, s * -.24, 0] }; mark(k, c, p, .075, o);
  }
  k.cyl('metal', '#6b6f78', [0, r, 0], .04, .04, w * 2, { r: [0, 0, PI / 2] }); k.box('glaze', body, [0, r + .06, -.02], [.26, .14, .26], .03); k.ring('metal', '#aab0ba', [-.2, Y - .02, -.12], .07, .01, { r: [0, PI / 2, 0], seg: 18 });
  k.limb('gun', [0, Y, 0]); // slides back when it fires
  if (big) { rod(-.34, .3, .095, .085, body, 0, 'glaze'); rod(.28, .98, .075, .056, dark, 0, 'glaze'); rod(.94, 1.06, .072, .072, STEEL); rod(1.055, 1.066, .05, .05, '#101012'); rod(-.2, .5, .045, .045, body, .125, 'glaze'); rod(.49, .53, .05, .05, '#8d949d', .125); rod(-.15, .58, .05, .05, body, -.115, 'glaze'); if (!c.us) { rod(1.06, 1.16, .085, .085, dark, 0, 'glaze'); rod(1.155, 1.165, .055, .055, '#101012'); } k.box('metal', STEEL, at(-.36), [.2, .2, .13], .02, { r: [-el, 0, 0] }); }
  else { rod(-.28, .3, .07, .062, body, 0, 'glaze'); rod(.28, 1.42, .048, .032, dark, 0, 'glaze'); rod(-.2, .42, .035, .035, body, -.075, 'glaze'); if (c.us) rod(1.38, 1.46, .046, .046, STEEL); else for (const t of [1.36, 1.47]) rod(t, t + .07, .066, .06, dark, 0, 'glaze'); rod(1.54, 1.55, .026, .026, '#101012'); k.box('metal', STEEL, at(-.31), [.15, .16, .11], .02, { r: [-el, 0, 0] }); }
  k.limb(); k.parts.metal = k.parts.metal.filter(g => g.tag !== 'gun' || !k.parts.glaze.push(g)); repaint(k, ['cloth'], 'glaze'); return { k, d, tip: at(big ? 1.2 : 1.56), breech: at(-.46), home: [0, Y, 0] };
}
const round = (k, x, y, z, big, spent) => { const r = big ? .055 : .04, h = big ? .2 : .26; k.cyl('metal', BRASS, [x, y + h / 2, z], r * .94, r, h, { seg: 12 }); if (!spent) k.turn('glaze', '#6a5a3a', [[r * .92, 0], [r * .86, .08], [r * .45, .17], [0, .21]], { p: [x, y + h, z], seg: 12 }); };
function nest(c, big) { // sandbags in front, ammunition at hand, a pennant to show whose it is
  const k = new Kit(); k.coarse = .3; for (let l = 0; l < 2; l++) for (let i = 0; i < 8 - l; i++) { const a = (i - (7 - l) / 2) * .29; k.add('cloth', new THREE.SphereGeometry(.17, 9, 6), ['#b8a071', '#a68d5f', '#c4ad80'][(i + l) % 3], { p: [Math.sin(a) * 1.24, .07 + l * .15, Math.cos(a) * 1.24], r: [0, a, 0], s: [1.2, .56, .72] }); }
  for (let i = 0; i < 5; i++) round(k, -.86 + (i % 2) * .13, 0, -.5 - i * .1, big); k.box('cloth', c.hat ? c.tank2 : c.us ? '#8a8d4a' : '#7b8790', [-.98, .1, -.1], [.3, .2, .46], .015, { r: [0, .2, 0] }); for (let i = 0; i < 3; i++) k.cyl('metal', BRASS, [-1.06 + i * .09, .235, -.1], .035, .035, .34, { r: [PI / 2, 0, .2], seg: 8 });
  for (let i = 0; i < 6; i++) k.cyl('metal', '#c8963c', [.62 + (i * 7 % 5) * .1, .045, -.55 - (i * 3 % 5) * .13], .045, .045, .2, { r: [PI / 2, 0, i * 1.3], seg: 9 }); k.cyl('cloth', '#5b3d26', [1.12, .55, .42], .016, .022, 1.1, { seg: 6 }); flag(k, [1.135, .86, .42], .34, .2, () => c.facing, 10, 6); return repaint(k, ['metal', 'glaze'], 'cloth').mesh(false);
}

// Where the camera sees them from either side of the board; the two at the back are for tall screens.
export const PLACES = [[-7.25, 2.25, 1, 1], [7.25, -2.25, -1, 1], [7.25, 2.7, 1, 0], [-7.25, -2.7, -1, 0], [-2.6, 7.9, 1, 1], [2.6, -7.9, -1, 1]]; // x, z, side, big
export class Front {
  constructor({ stage, world, sound, table, height, hit, air }) {
    Object.assign(this, { stage, world, sound, table, height, hit, air, guns: [], shells: [], cases: [], wait: 3, last: 1, count: 0, answer: 0, c: { stage, world, sound } }); detail(.62); this.raise(world);
    for (const g of this.guns) g.wide = [g.root.position.x, g.root.position.z]; detail(1); this.seat();
  }
  raise(world) {
    const made = {};
    for (const [x, z, side, big] of PLACES) {
      const T = TEAM[side], id = `${side}${big}`, q = made[id] ||= (() => { const o = ordnance(T, big), b = o.k.build(''), p = o.k.part('gun'), men = [cast(crew(T, true), ['armL', 'staff', 'legL', 'legR']), cast(crew(T, false), ['armL', 'staff'])], s = new Kit(); round(s, 0, -.2, 0, big); return { ...o, b, p, men, nest: nest(T, big), shot: repaint(s, ['metal'], 'glaze').build(), cased: (() => { const e = new Kit(); round(e, 0, -.1, 0, big, true); return e.build(); })() }; })();
      const root = new THREE.Group(), g = new THREE.Group(), base = side > 0 ? PI : 0, body = new THREE.Mesh(q.b.geometry, q.b.materials), tube = new THREE.Mesh(q.p.geometry, q.p.materials), pit = new THREE.Mesh(q.nest.geometry, q.nest.material), load = q.men[0](), pull = q.men[1](), shot = new THREE.Mesh(q.shot.geometry, q.shot.materials); tube.position.set(...q.home); for (const m of [body, tube]) m.castShadow = m.receiveShadow = true; pit.receiveShadow = true;
      pit.rotation.y = g.rotation.y = base; load.scale.setScalar(.88); pull.scale.setScalar(.88); shot.rotation.x = PI / 2 - .2; g.add(body, tube, load, pull, shot); root.position.set(x, 0, z); root.add(pit, g); world.scene.add(root); const gun = { root, g, tube, load, pull, shot, q, side, big: !!big, base, yaw: base, t: -1, kick: 0, o: this.guns.length * 1.7 }; this.guns.push(gun); this.pose(gun, 0);
    }
  }
  // tall: on an upright screen nothing shows beside the board, so they stand in a row behind their own army.
  seat(tall) { for (const g of this.guns) { const i = this.guns.filter(q => q.side === g.side).indexOf(g), [x, z] = tall ? [[0, 2.3, -2.3][i] * g.side, 8.35 * g.side] : g.wide; g.root.position.set(x, this.height(x, z) - .02, z); } }
  repair() { for (const g of this.guns) { g.dead = false; g.root.visible = true; } }
  fell(g) { g.root.visible = false; g.goal = null; g.t = -1; }
  // A shell from far behind the enemy's lines. It comes down at p after some seconds.
  incoming(p, side, wait, big, then) {
    const q = this.guns.find(g => g.side !== side && g.big).q, m = new THREE.Mesh(q.shot.geometry, q.shot.materials), b = V(p.x, this.height(p.x, p.z), p.z); m.scale.setScalar(1.5); m.visible = false; this.world.scene.add(m); this.shells.push({ m, a: V(p.x * .5 + any(-2, 2), 9, p.z - side * 26), b, t: -wait, T: 1.35, peak: 5, size: big ? .9 : .7, big: true, puff: 0, then });
  }
  // Somebody has just been beaten: the guns of the winners have something to say.
  salute(side) { this.answer = side; this.wait = Math.min(this.wait, .5); }
  seen(p) { const v = p.clone().setY(p.y + .4).project(this.stage.camera); return v.z < 1 && Math.abs(v.x) < .97 && Math.abs(v.y) < .95; }
  // Send one gun to work: at the enemy's side of the field, never at the squares or at another gun.
  order(gun, delay = 0) {
    const p = gun.root.position, s = gun.side, list = this.air.spots(4, 10.5, { ok: q => q.z * s < 1.5 && q.distanceTo(p) > 5.5 && Math.abs(turn(Math.atan2(q.x - p.x, q.z - p.z) - gun.base)) < 1.15 }); if (!list.length) return false; gun.goal = list[0]; gun.from = gun.yaw; gun.to = gun.base + turn(Math.atan2(gun.goal.x - p.x, gun.goal.z - p.z) - gun.base); gun.t = -delay; gun.fired = gun.rammed = false; this.count++; return true;
  }
  next() {
    const side = this.answer || -this.last, free = this.guns.filter(g => g.t < 0 && !g.goal && !g.dead), mine = free.filter(g => g.side === side), pick = l => l[Math.floor(Math.random() * l.length)], see = l => { const v = l.filter(g => this.seen(g.root.position)); return v.length ? v : l; }, g = pick(see(mine)); if (!g) return; this.last = side;
    if (this.order(g) && (this.answer || Math.random() < .3)) { const h = pick(see(free.filter(q => q !== g && (this.answer ? q.side === side : true)))); if (h) this.order(h, any(.35, .8)); } this.answer = 0;
  }
  // The crew at time t of their drill: 0 at rest, 1 the shell goes in, 2.05 fire.
  pose(gun, t, now = 0) {
    const { load, pull, shot, q } = gun, l = load.userData.limbs, p = pull.userData.limbs, w = Math.sin(now * 1.4 + gun.o), go = step(t, .25, .95), back = step(t, 1.15, 1.65), walk = go * (1 - back), stride = (t > .25 && t < .95) || (t > 1.15 && t < 1.65) ? Math.sin(t * 17) : 0, ears = step(t, 1.6, 1.9) * (1 - step(t, 2.5, 2.9)), push = step(t, .9, 1.05) * (1 - back);
    load.position.set(-.62 + .5 * walk, Math.abs(stride) * .03, -.5 - .22 * walk + push * .12); load.rotation.set(.12 * push + ears * .1, 1.3 - 1.15 * walk + w * .06 * (1 - walk), w * .015); l.legL.rotation.x = stride * .7; l.legR.rotation.x = -stride * .7; l.armL.rotation.set(-.12 * push - ears * 1.75, 0, -ears * .25); l.staff.rotation.set(-.12 * push - ears * 1.75, 0, ears * .25);
    const has = t < 1.05 || t > 3.2; shot.visible = has; if (has) { const a = load.rotation.y; shot.position.set(load.position.x + Math.sin(a) * .31, .55 + load.position.y, load.position.z + Math.cos(a) * .31); shot.rotation.set(PI / 2 - .35 * (1 - walk), 0, 0); shot.rotation.order = 'YXZ'; shot.rotation.y = a; const k = t > 3.2 ? step(t, 3.2, 3.5) : 1; shot.scale.setScalar(.8 * k); }
    const up = step(t, 1.55, 1.9), yank = step(t, 2.0, 2.08) * (1 - step(t, 2.4, 2.8)), hold = up * (1 - step(t, 1.98, 2.08)); pull.position.set(.62, 0, -.42); pull.rotation.set(-.12 * yank, -1.15 - w * .08 * (1 - up), .06 * yank); p.staff.rotation.set(-1.75 * hold + .55 * yank, 0, 0); p.armL.rotation.set(-1.9 * up * (1 - step(t, 2.5, 2.9)), 0, -.25 * up * (1 - step(t, 2.5, 2.9)));
  }
  fire(gun) {
    const { q, g, root } = gun, W = this.world, m = g.matrixWorld; g.updateWorldMatrix(true, false); const tip = V(...q.tip).applyMatrix4(m), dir = q.d.clone().transformDirection(m), big = gun.big; gun.kick = 1; this.sound.play(big ? 'howitzer' : 'atgun'); flash(this.c, tip, big ? 1.15 : .9); W.flash.position.copy(tip); W.flash.intensity = big ? 70 : 45; this.stage.jolt = Math.max(this.stage.jolt, big ? .55 : .35);
    W.burst(tip, ['#fff2c0', '#ffb347', '#ff7a2a'], big ? 34 : 22, .9, 3); for (let i = 0; i < (big ? 16 : 11); i++) W.puff(tip.clone().addScaledVector(dir, i * .1), { size: .3 + i * .03, alpha: .62, rise: .5, life: 1.8 + i * .06, color: i < 3 ? '#e0a060' : '#b3a99c', wide: .12 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = V(root.position.x + Math.cos(a) * .6, root.position.y + .08, root.position.z + Math.sin(a) * .6); W.puff(p, { size: .34, alpha: .4, rise: .22, life: 1.2, color: '#a8957a', wide: .3 }); }
    const s = new THREE.Mesh(q.shot.geometry, q.shot.materials), to = gun.goal, far = tip.distanceTo(to); s.scale.setScalar(big ? 1.25 : 1.1); W.scene.add(s); this.shells.push({ m: s, a: tip, b: to.clone(), t: 0, T: big ? 1.25 + far * .035 : .3 + far * .022, peak: big ? 4.2 + far * .12 : 1.1 + far * .035, size: big ? .66 : .48, big, puff: 0 }); if (big) this.sound.play('shell', 1.25 + far * .035);
    const e = new THREE.Mesh(q.cased.geometry, q.cased.materials); e.castShadow = true; e.position.copy(V(...q.breech).applyMatrix4(m)); W.scene.add(e); const o = V(any(.3, .9), 1.9, -1.5).applyAxisAngle(V(0, 1, 0), g.rotation.y); this.cases.push({ m: e, v: o, t: 0, hits: 0 }); for (let i = 0; i < 4; i++) W.puff(e.position, { size: .2, alpha: .45, rise: .5, life: 1, color: '#cfc6b8', wide: .1 });
  }
  update(dt, { go, menu, now }) {
    if (go && (this.wait -= dt) < 0) { this.wait = menu ? any(5, 9) : any(5.5, 10); this.next(); }
    for (const g of this.guns) {
      if (g.dead) continue; if (g.goal) { g.t += dt; const t = g.t; if (t > 0) { g.yaw = g.from + (g.to - g.from) * step(t, .1, 1.5); if (t > 1.05 && !g.rammed) { g.rammed = true; this.sound.play('ram'); } if (t > 2.05 && !g.fired) { g.fired = true; g.g.rotation.y = g.yaw; this.fire(g); } if (t > 3.6) { g.goal = null; g.t = -1; } } } else g.yaw += turn(g.base - g.yaw) * (1 - Math.exp(-dt * .8));
      this.stir(g, dt, now);
    }
    this.fly(dt);
  }
  stir(g, dt, now) { // the gun jumps back, the crew goes through its drill
      g.kick *= Math.exp(-dt * 3.4); const k = g.kick, r = k * (g.big ? .3 : .24), h = g.q.home, d = g.q.d; g.tube.position.set(h[0], h[1] - d.y * r, h[2] - d.z * r); g.g.rotation.set(-.07 * k * k, g.yaw, 0, 'YXZ'); g.g.position.y = .05 * k * k * Math.abs(Math.sin(k * 9)); this.pose(g, Math.max(0, g.goal ? g.t : 0), now);
  }
  trail(s, p, u) { this.world.puff(p, { size: .16, alpha: .5, rise: .12, life: .8, color: '#d8cfc2', wide: .02 }); if (!s.big || u < .3) this.world.burst(p, ['#fff2c0', '#ffb347'], 2, .12, 1); }
  land(s) { this.sound.play('burst', s.size); blast(this.c, s.b, s.size, { quiet: true, shake: .45 }); this.air.scar(s.b, s.size); }
  fly(dt) {
    for (const s of this.shells) {
      s.t += dt; if (s.t < 0) continue; if (!s.m.visible) { s.m.visible = true; this.sound.play('shell', s.T); } const at = t => s.a.clone().lerp(s.b, t).setY(s.a.y + (s.b.y - s.a.y) * t + s.peak * 4 * t * (1 - t)), u = Math.min(1, s.t / s.T), p = at(u); s.m.position.copy(p); s.m.lookAt(at(u + .02)); s.m.rotateX(PI / 2);
      s.puff -= dt; if (s.puff < 0) { s.puff = s.big ? .035 : .02; this.trail(s, p, u); }
      if (u >= 1) { s.gone = true; this.world.scene.remove(s.m); this.land(s); this.hit?.(s.b, s.size * .7); s.then?.(); }
    } this.shells = this.shells.filter(s => !s.gone);
    for (const e of this.cases) { e.t += dt; if (e.hits < 3) { e.v.y -= 7 * dt; e.m.position.addScaledVector(e.v, dt); e.m.rotation.x += dt * 9 * (1 - e.hits * .3); e.m.rotation.z += dt * 5 * (1 - e.hits * .3); const y = this.height(e.m.position.x, e.m.position.z) + .05; if (e.m.position.y < y) { e.m.position.y = y; if (!e.hits++) this.sound.play('brass'); e.v.multiplyScalar(.42).setY(Math.abs(e.v.y) * .8); if (e.hits > 2) e.m.rotation.set(PI / 2, 0, e.m.rotation.z); } } if (e.t > 7) { const k = 1 - (e.t - 7) * 2; e.m.scale.setScalar(Math.max(.001, k)); if (k <= 0) { e.gone = true; this.world.scene.remove(e.m); } } } this.cases = this.cases.filter(e => !e.gone);
  }
}
