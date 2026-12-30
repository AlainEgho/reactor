// What stands and happens beside the board at Stirling: great engines with their crews, watchtowers with a polished shield, storms of arrows, fire from the sky,
// and small bands who meet in the heather. The same places and rules as in 1944 (front.js, outpost.js, air.js, ruin.js), other things in them.
import * as THREE from 'three';
import { Kit, detail } from './kit.js';
import { Front, PLACES, cast } from './front.js';
import { Outposts, DECK } from './outpost.js';
import { Air } from './air.js';
import { Ruins } from './ruin.js';
import { TEAM } from './figures.js';
import { blast, plume, fireball, flash } from './boom.js';
import { rigged, sling, fireStone } from './world97.js';
import { SCOT, SETT, cross as CROSS, LIONS, banner, rod, arrow, targe, heater, GEORGE, IRON, GOLD, STEEL, finer } from '../../scots/dress.js';
import { runner, carpenter, digger } from '../../scots/ranks.js';
import { tiny, trebuchet, springald, bolt } from '../../scots/engines.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), any = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, soft = t => t * t * (3 - 2 * t), step = (t, a, b) => soft(clamp((t - a) / (b - a), 0, 1)), sin = Math.sin, cos = Math.cos;
const FIRE = ['#fff2c0', '#ffb347', '#ff7a2a'], TURF = ['#6b5236', '#7f9a4a', '#4d3a26'], WOODS = ['#8a5b34', '#7b4f2c', '#96673d', '#6f4627'], CHAR = ['#2a2420', '#38302a', '#4a3d31', '#1f1b19'];
export const plain = k => { for (const f of ['metal', 'glaze']) { k.parts.cloth.push(...k.parts[f]); k.parts[f] = []; } return k; }; // fewer finishes, fewer things to draw
// A small banner of its own: the wind in the cloth is reckoned from the staff, so the staff must stand at its zero.
const fly = (m, c, w, h, p) => { const f = new Kit(); banner(f, [0, 0, 0], w, h, c.scot ? CROSS : LIONS, 20, 14); const q = f.mesh(false); q.position.set(...p); m.add(q); return m; };
const lean = f => { const was = finer(.12), k = f(); finer(was); return k; };

// ---------- The engines ----------
const BIG = 1.28, SMALL = 1.12;
// The one with the torch works on the far side of the engine, away from the board: to its right at the large one, to its left at the small one.
function pit(c, big) { // baskets of earth in front, stones or bolts at hand, a pot of fire, and a banner to show whose it is
  const k = new Kit(), X = big ? -.8 : 1; k.coarse = .3; for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .37, x = sin(a) * 1.36, z = cos(a) * 1.36, h = .3 + (i * 7 % 3) * .04; k.cyl('cloth', '#8a6a44', [x, h / 2 - .02, z], .17, .15, h, { seg: 12, paint: (X, Y, Z, q) => { if ((Math.floor((Y + 1) * 26) + Math.floor(Math.atan2(Z, X) * 3)) % 2) q.multiplyScalar(.62); } }); k.lumps('cloth', i % 2 ? '#5d4730' : '#6d7f42', [[x, h - .01, z, .15, [1, .42, 1]]]); }
  if (big) for (let i = 0; i < 10; i++) { const l = i < 6 ? 0 : i < 9 ? 1 : 2, q = [[-.2, -.13], [0, -.13], [.2, -.13], [-.1, .05], [.1, .05], [0, .22], [-.1, -.07], [.1, -.07], [0, .1], [0, 0]][i]; k.add('cloth', new THREE.IcosahedronGeometry(.105, 1), ['#9b9a94', '#807f7a', '#aba79c'][i % 3], { p: [1.22 + q[0] * .95, .08 + l * .15, -.5 + q[1] * .95], r: [i, i * 2, 0] }); }
  else { for (const z of [-.75, -.35]) rod(k, 'cloth', WOODS[1], [-1.2, .12, z], [-.75, .12, z], .025, .025, 6); for (let i = 0; i < 5; i++) bolt(k, [-1.12 + i * .08, .165 + (i % 2) * .03, -.98], [-1.12 + i * .08, .165 + (i % 2) * .03, -.12]); }
  k.turn('cloth', '#3b3a3d', [[.05, 0], [.12, .04], [.15, .14], [.13, .2], [.1, .19]], { p: [X * .95, .16, -.62], seg: 14 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; rod(k, 'cloth', '#2c2a2b', [X * .95 + sin(a) * .17, -.04, -.62 + cos(a) * .17], [X * .95 + sin(a) * .1, .26, -.62 + cos(a) * .1], .012, .012, 5); } for (let i = 0; i < 4; i++) k.ball('glow', i % 2 ? '#ff7a1c' : '#ffb84a', [X * .95 + sin(i * 1.6) * .05, .37 + (i % 2) * .03, -.62 + cos(i * 1.6) * .05], .055, [1, 1.5, 1], { g: .7 });
  rod(k, 'cloth', '#5b3d26', [1.14, -.05, .38], [1.14, 1.16, .38], .02, .015, 6); return fly(plain(k).mesh(false), c, .42, .28, [1.14, .98, .38]);
}
export class Front97 extends Front {
  raise(world) {
    const made = {}, twin = (kit, keep) => { const f = cast(kit, keep); return () => { const m = f(); m.userData.l = m.userData.limbs; return m; }; };
    for (const [x0, z, side, big] of PLACES) { const x = Math.abs(x0) > 5 ? x0 * 1.045 : x0;
      const T = TEAM[side], q = made[`${side}${big}`] ||= { engine: rigged(plain(this.engine(T, big)), big ? ['arm', 'stone', 'crank'] : ['bowL', 'bowR', 'cord', 'slack', 'crank', 'bolt']), fire: twin(lean(() => this.lighter(T)), ['legL', 'legR', 'armL', 'staff']), pull: twin(lean(() => this.hand(T)), ['armL', 'staff', 'head']), pit: this.pit(T, big) };
      const root = new THREE.Group(), g = new THREE.Group(), base = side > 0 ? PI : 0, engine = q.engine(big ? BIG : SMALL), load = q.fire(), pull = q.pull(), under = q.pit.clone(); for (const m of [load, pull]) m.scale.setScalar(.86); under.receiveShadow = true; under.rotation.y = g.rotation.y = base; g.add(engine, load, pull); root.position.set(x, 0, z); root.add(under, g); world.scene.add(root);
      const gun = { root, g, engine, load, pull, q: null, side, big: !!big, base, yaw: base, t: -1, k: 0, o: this.guns.length * 1.7 }; this.guns.push(gun); this.stir(gun, 0, 0);
    }
    this.stone = this.ball(); const b = new Kit(); this.shaft(b); this.dart = plain(b).build();
  }
  // What stands there and who serves it; another war (sides30.js) puts other things in these places.
  engine(T, big) { return big ? trebuchet(T, { crew: false }) : springald(T); }
  lighter(T) { return runner(T); }
  hand(T) { return T.scot ? carpenter(T) : digger(T); }
  pit(T, big) { return pit(T, big); }
  ball() { return fireStone(); }
  shaft(k) { bolt(k, [0, -.42, 0], [0, .42, 0]); }
  kick(E, k, w) { E.arm.rotation.x = k ? (k < .8 ? sling(k) : sling(.8 + (k - .8) * 1.34)) : .02 + w * .008; }
  bend = 1.27;
  fell(g) { super.fell(g); g.k = 0; }
  incoming(p, side, wait, big, then) { const m = this.stone.clone(), b = V(p.x, this.height(p.x, p.z), p.z); m.scale.setScalar(big ? 1.9 : 1.4); m.visible = false; this.world.scene.add(m); this.shells.push({ m, a: V(p.x * .5 + any(-2, 2), 7, p.z - side * 26), b, t: -wait, T: 1.5, peak: 6, size: big ? .95 : .7, big: true, puff: 0, then }); }
  // One lights what is to be thrown, the other knocks out the pin. t: 0 at rest, 2.05 off it goes.
  stir(g, dt, now) {
    const t = Math.max(0, g.goal ? g.t : 0), E = g.engine.userData.l, w = sin(now * 1.4 + g.o); g.g.rotation.y = g.yaw; if (g.k) { g.k += dt; if (g.k > 3.2) g.k = 0; } if (g.goal && g.t > 1.69 && !g.k && !g.fired) g.k = 1e-3; const k = g.k;
    if (g.big) { this.kick(E, k, w); E.stone.visible = k ? k < .36 : t > .95; g.g.position.y = k > .36 && k < 1.2 ? Math.abs(sin((k - .36) * 16)) * .03 * (1.2 - k) : 0; }
    else { const s = k ? (k < .36 ? 0 : k < .42 ? (k - .36) / .06 : 1 - step(k, 1.4, 3.1)) : 0; E.bowL.rotation.y = this.bend * s; E.bowR.rotation.y = -this.bend * s; E.cord.visible = s < .05; E.slack.visible = s > .05; E.slack.position.z = E.slack.userData.home[2] - (1 - s) * .5; E.bolt.visible = k ? k < .36 || k > 3 : true; E.crank.rotation.x = k > 1.4 ? -(k - 1.4) * 7 : 0; }
    const l = g.load.userData.l, p = g.pull.userData.l, go = step(t, .2, .85), back = step(t, 1.15, 1.75), walk = go * (1 - back), stride = (t > .2 && t < .85) || (t > 1.15 && t < 1.75) ? sin(t * 17) : 0, touch = step(t, .85, 1.0) * (1 - step(t, 1.05, 1.2)), out = g.big ? .62 : .55;
    const F = g.big ? -1 : 1; g.load.position.set(F * (-.98 + (.98 - out) * walk), Math.abs(stride) * .03, -.72 + (g.big ? .7 : .5) * walk); g.load.rotation.y = F * (.55 + walk * 1.0) + w * .06 * (1 - walk); l.legL.rotation.x = stride * .7; l.legR.rotation.x = -stride * .7; l.staff.rotation.x = touch * 1.15 + w * .04; l.armL.rotation.x = .75 * (1 - step(t, 1.85, 2.0) * (1 - step(t, 2.9, 3.3)));
    const up = step(t, 1.45, 1.85), hit = step(t, 1.95, 2.05), rest = step(t, 2.7, 3.2), joy = step(t, 2.2, 2.4) * (1 - step(t, 3.0, 3.4)); g.pull.position.set(F * (g.big ? .7 : .82), Math.abs(sin(t * 13)) * .05 * joy, g.big ? .12 : -.34); g.pull.rotation.y = F * -1.35 - w * .08 * (1 - up); p.staff.rotation.x = -1.5 * up * (1 - hit) + .8 * hit * (1 - rest) - .9 * joy * (1 - rest); p.armL.rotation.x = -2.2 * joy; if (p.head) p.head.rotation.x = -.35 * joy;
    if (g.goal && t > .98 && !g.lit) { g.lit = true; g.g.updateWorldMatrix(true, false); const q = V(0, g.big ? .4 : .7, g.big ? .05 : .4).applyMatrix4(g.g.matrixWorld); this.world.burst(q, FIRE, 16, .4, .5); this.world.puff(q, { size: .25, alpha: .5, rise: .7, life: 1, color: '#5b5350', wide: .06 }); } if (!g.goal) g.lit = false;
  }
  fire(gun) {
    const { g, root } = gun, W = this.world, big = gun.big; g.updateWorldMatrix(true, true); const tip = V(0, big ? 1.95 : .72, big ? .35 : .7).applyMatrix4(g.matrixWorld), to = gun.goal, far = tip.distanceTo(to); this.sound.play(big ? 'fling' : 'bolt', .6); this.stage.jolt = Math.max(this.stage.jolt, big ? .3 : .15);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; W.puff(V(root.position.x + cos(a) * .6, root.position.y + .08, root.position.z + sin(a) * .6), { size: .3, alpha: .35, rise: .2, life: 1.1, color: '#a8957a', wide: .3 }); }
    const m = big ? this.stone.clone() : new THREE.Mesh(this.dart.geometry, this.dart.materials); m.scale.setScalar(big ? 1.05 : 1.15); W.scene.add(m); this.shells.push({ m, a: tip, b: to.clone(), t: 0, T: big ? 1.3 + far * .04 : .34 + far * .026, peak: big ? 4 + far * .12 : .8 + far * .03, size: big ? .62 : .2, big, bolt: !big, puff: 0 }); if (big) this.sound.play('comet', 1.3 + far * .04);
  }
  trail(s, p) { if (s.bolt) { this.world.burst(p, FIRE, 2, .1, .5); this.world.puff(p, { size: .1, alpha: .3, rise: .2, life: .6, color: '#8b837c', wide: .02 }); return; } this.world.puff(p, { size: .24, alpha: .55, rise: .2, life: 1.1, color: Math.random() < .4 ? '#c97a3a' : '#4f4743', wide: .05 }); this.world.burst(p, FIRE, 2, .2, 1); }
  land(s) {
    if (!s.bolt) { this.sound.play('stone', s.size); blast(this.c, s.b, s.size, { quiet: true, shake: .45 }); this.air.scar(s.b, s.size); return; }
    this.sound.play('thud'); this.world.burst(s.b, TURF, 26, .8, 5); this.world.burst(s.b.clone().setY(s.b.y + .2), FIRE, 14, .5, 1); this.cases.push({ m: s.m, t: 0 }); this.world.scene.add(s.m); s.m.position.copy(s.b).setY(s.b.y + .3); s.m.lookAt(s.m.position.clone().add(s.b.clone().sub(s.a).setY(0).normalize().setY(-1.1))); s.m.rotateX(PI / 2); // it stays in the ground for a while
  }
  fly(dt) { const old = this.cases; this.cases = []; super.fly(dt); this.cases.push(...old.filter(e => { e.t += dt; if (e.t < 1.6 && Math.random() < dt * 14) this.world.burst(e.m.position, FIRE, 1, .25, .2); if (e.t > 11) { e.m.position.y -= dt * .7; if (e.t > 12.3) { this.world.scene.remove(e.m); return false; } } return true; })); }
}

// ---------- The watchtowers ----------
function tower(c) { // rough logs, a deck with a woven hurdle round it, a ladder, a bell
  const k = new Kit(), wood = '#8a6844', old = '#6d5136', W = '#a07c50'; k.coarse = .3;
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.tube('cloth', WOODS[(x + z + 2) / 2], [[x * .52, -.12, z * .52], [x * .37, DECK + .02, z * .37]], .05, { sides: 7 }); k.ring('cloth', '#cdb27a', [x * .385, DECK - .1, z * .385], .058, .014, { seg: 10 }); }
  for (const s of [-1, 1]) { k.tube('cloth', old, [[-.48, .1, s * .48], [.39, .66, s * .39]], .026, { sides: 5 }); k.tube('cloth', old, [[.48, .1, s * .48], [-.39, .66, s * .39]], .026, { sides: 5 }); k.tube('cloth', old, [[s * .48, .1, -.48], [s * .39, .66, .39]], .026, { sides: 5 }); }
  for (let i = 0; i < 7; i++) k.cyl('cloth', i % 2 ? wood : '#97744d', [-.42 + i * .14, DECK, 0], .066, .066, 1.0 + (i % 3) * .04, { r: [PI / 2, 0, 0], seg: 8 });
  // the hurdle: hazel rods woven through posts, open at the back where the ladder comes up
  for (let s = 0; s < 4; s++) { const at = (v, y, o = 0) => [[v, y, .47 + o], [.47 + o, y, -v], [-v, y, -.47 - o], [-.47 - o, y, v]][s]; for (let i = 0; i < 6; i++) { const v = -.47 + i * .188; if (s === 2 && Math.abs(v) < .2) continue; rod(k, 'cloth', old, at(v, DECK), at(v, DECK + .33 + (i % 2) * .03), .017, .012, 5); } for (let l = 0; l < 5; l++) for (const [a, b] of s === 2 ? [[-.49, -.24], [.24, .49]] : [[-.49, .49]]) k.tube('cloth', l % 2 ? W : '#b9935f', Array.from({ length: s === 2 ? 4 : 11 }, (_, i, n = s === 2 ? 3 : 10) => { const v = a + (b - a) * i / n; return at(v, DECK + .06 + l * .058, sin(v * 16.7 + l * PI) * .018); }), .019, { sides: 5, len: s === 2 ? 5 : 20 }); }
  for (const s of [-1, 1]) if (c.scot) targe(k, [s * .24, DECK + .17, .515], .12, { rot: [0, 0, 0], face: s < 0 ? '#3a6fc8' : '#8a5a34', ink: s < 0 ? '#234a94' : '#5d3a20' }); else heater(k, [s * .24, DECK + .18, .515], .27, GEORGE, { rot: [0, 0, 0], rim: STEEL });
  for (const s of [-1, 1]) k.tube('cloth', wood, [[s * .12, -.1, -.98], [s * .11, DECK + .14, -.5]], .022, { sides: 5 }); for (let i = 0; i < 5; i++) rod(k, 'cloth', '#a5825a', [-.13, .06 + i * .18, -.9 + i * .085], [.13, .06 + i * .18, -.9 + i * .085], .014, .014, 5);
  // the bell on its gallows, and the banner
  rod(k, 'cloth', old, [-.43, DECK, -.4], [-.43, DECK + .92, -.4], .022, .02, 6); rod(k, 'cloth', old, [-.46, DECK + .9, -.4], [-.17, DECK + .9, -.4], .018, .018, 6); rod(k, 'cloth', old, [-.43, DECK + .72, -.4], [-.28, DECK + .89, -.4], .012, .012, 5); k.turn('cloth', '#c9973d', [[.1, 0], [.088, .03], [.066, .08], [.055, .13], [.03, .165], [0, .175]], { p: [-.2, DECK + .7, -.4], seg: 16 }); k.ball('cloth', '#5a4426', [-.2, DECK + .7, -.4], .024);
  rod(k, 'cloth', '#5b3d26', [.43, DECK, -.4], [.43, DECK + 1.18, -.4], .018, .014, 6); return fly(plain(k).mesh(), c, .44, .3, [.43, DECK + .98, -.4]);
}
function mirror() { // a shield beaten smooth and polished till it throws the sun; at night there is a bowl of fire in front of it
  const k = new Kit(), dish = Array.from({ length: 8 }, (_, i) => [i / 7 * .19, .055 * (i / 7) ** 2]); k.turn('metal', '#ffe3a0', dish, { p: [0, 0, .03], r: [PI / 2, 0, 0], seg: 26 }); k.turn('cloth', '#8a5a34', dish.map(([r, y]) => [r, y - .012]), { p: [0, 0, .025], r: [PI / 2, 0, 0], seg: 22 }); k.ring('cloth', GOLD, [0, 0, .085], .19, .014, { r: [0, 0, 0], seg: 26 }); for (let i = 0; i < 8; i++) k.ball('cloth', '#fff0bd', [cos(i * PI / 4) * .19, sin(i * PI / 4) * .19, .095], .014);
  for (const s of [-1, 1]) k.tube('cloth', IRON, [[s * .2, 0, .06], [s * .17, -.18, .03], [0, -.24, .02]], .014, { sides: 5 }); rod(k, 'cloth', '#6d5136', [0, -.5, .02], [0, -.22, .02], .024, .02, 6); k.turn('cloth', '#3b3a3d', [[.03, 0], [.07, .02], [.085, .06]], { p: [0, -.12, .15], seg: 12 }); k.ball('glow', '#ffb84a', [0, -.03, .15], .05, [1, 1.5, 1], { g: .9 }); k.ball('glow', '#ffe9b0', [0, 0, .06], .085, [1, 1, .3], { g: .9 }); return k.mesh(false);
}
export class Outposts97 extends Outposts {
  tower(c) { return tower(c); }
  lamp() { return mirror(); }
  guard(c) { return lean(() => runner(c)); }
  arms(cry, s) { return cry ? [s * .06, -1.0 + s * .4] : [.7, .1]; } // the horn goes to his mouth
}

// ---------- What comes out of the sky, and who comes out of the heather ----------
export class Bands { // four Scots and four Englishmen meet beside the board; only one side goes home
  constructor(air) { this.air = air; this.on = null; this.made = {}; this.turn = 1; }
  get busy() { return !!this.on; }
  men(side) { return this.made[side] ||= Array.from({ length: 4 }, (_, i) => { detail(.6); const k = side > 0 ? tiny(SCOT, { arms: i % 2 ? 'axe' : 'spear', hat: ['hair', 'nasal', 'bonnet', 'hair'][i], hair: ['#c4581f', '#6b3a1e', '#3a2a20', '#d9a04a'][i], sett: [SETT.wallace, SETT.hunting, SETT.rose, SETT.brown][i] }) : tiny(TEAM[-1], { arms: i % 2 ? 'sword' : 'spear', hat: ['kettle', 'helm', 'kettle', 'hood'][i] }); detail(1); const m = plain(k).mesh(); m.rotation.order = 'YXZ'; m.visible = false; this.air.world.scene.add(m); return m; }); }
  launch(menu) {
    if (this.on) return false; const p = this.air.spots(1, menu ? 15 : 10, { inner: 7.7, clear: 2.3, seen: true })[0]; if (!p) return false; const side = this.turn = -this.turn, along = Math.abs(p.x) > Math.abs(p.z) ? V(0, 0, 1) : V(Math.sign(p.x) || 1, 0, 0), out = V(Math.abs(p.x) > Math.abs(p.z) ? Math.sign(p.x) : 0, 0, Math.abs(p.x) > Math.abs(p.z) ? 0 : Math.sign(p.z)), men = [];
    for (const s of [1, -1]) this.men(s).forEach((m, i) => { const o = (i - 1.5) * .48, d = V(0, 0, 0).addScaledVector(along, along.z ? s : s * Math.sign(along.x) * Math.sign(p.z || 1)), slot = p.clone().addScaledVector(out, o).addScaledVector(d, .34), from = slot.clone().addScaledVector(d, 7.5).addScaledVector(out, 1.6 + i * .3); men.push({ m, s, i, d, slot, from, die: s === side ? 9 : 4.4 + i * .62, o: i * 1.7 + s, y: 0 }); m.visible = true; m.scale.setScalar(.001); }); this.on = { t: 0, p, men, win: side, clash: 2.7 }; this.air.sound.play('hai'); return true;
  }
  update(dt) {
    const e = this.on; if (!e) return; const { world, sound, height } = this.air, t = e.t += dt, END = 7.3; if (t > e.clash && t < 6.6) { e.clash = t + any(.18, .42); sound.play(Math.random() < .3 ? 'shield' : 'blade'); const q = e.p.clone().add(V(any(-.7, .7), .7, any(-.7, .7))); world.burst(q, ['#ffffff', '#ffe9a8', '#ffc45a'], 9, .4, 4); } if (t > 6.7 && !e.cheer) { e.cheer = true; sound.play('shout', .5); }
    for (const q of e.men) {
      const run = soft(clamp((t - q.i * .12) / 2.6, 0, 1)), home = q.s === e.win ? soft(clamp((t - END - 1 - q.i * .1) / 2.6, 0, 1)) : 0, k = run * (1 - home), p = q.from.clone().lerp(q.slot, k), moving = (run > .01 && run < .98) || (home > .01 && home < .98), fight = t > 2.6 && t < Math.min(q.die, 6.6), beat = t * 7 + q.o, dead = q.s !== e.win ? clamp((t - q.die) / .45, 0, 1) : 0, face = home > .02 ? q.d : q.d.clone().negate(); let y = Math.abs(sin(beat * 1.1)) * (moving ? .11 : 0), pitch = moving ? .16 : 0, roll = moving ? sin(beat * 1.1) * .1 : 0, fwd = 0;
      if (fight) { const S = Math.max(0, sin(beat)); fwd = S * .16; pitch = S * .4 - .12; y = Math.abs(sin(beat * .5)) * .05; } if (t > 6.6 && home < .02 && q.s === e.win) { y = Math.abs(sin(t * 9 + q.o)) * .16; pitch = -.12; }
      if (dead && !q.down) { q.down = true; sound.play('fall'); world.burst(p.clone().setY(height(p.x, p.z) + .1), TURF, 16, .5); } p.addScaledVector(face, fwd).addScaledVector(q.d, dead * .35); q.m.position.set(p.x, height(p.x, p.z) + y - .02 + sin(dead * PI) * .12, p.z); q.m.rotation.set(pitch - dead * 1.5, Math.atan2(face.x, face.z), roll); const size = .84 * step(t - q.i * .12, 0, .5) * (1 - step(home, .85, 1)) * (1 - (dead ? step(t, q.die + 1.6, q.die + 2.1) : 0)); q.m.scale.setScalar(Math.max(.001, size)); if (moving && Math.random() < dt * 7) world.puff(p.setY(height(p.x, p.z) + .06), { size: .18, alpha: .35, rise: .25, life: .9, color: '#a8957a', wide: .08 });
    }
    if (t > END + 4.2) { for (const q of e.men) q.m.visible = false; this.on = null; }
  }
  sample() { return [1, -1].flatMap(s => this.men(s)); }
}
const N = 46;
export class Air97 extends Air {
  lift() { this.flying = []; this.storms = []; this.way = { T: 1.25, h: 1, fire: FIRE }; return new Bands(this); } // way: how a volley flies; melt: nothing stays in the ground
  warm() {
    const W = this.world.scene, low = V(0, -30, 0), extra = [this.stone(), this.flight()], men = this.drop.sample(); for (const m of [...extra, ...men]) { m.position.copy(low); m.frustumCulled = false; m.visible = true; } fireball(this.world, this.stage, low, .1); flash(this.c, low, .1); this.scar(low, .1); this.scars[0].m.frustumCulled = false; let n = 0;
    const done = () => { if (++n < 4) return; this.stage.onFrame.splice(this.stage.onFrame.indexOf(done), 1); W.remove(...extra); for (const m of men) { m.visible = false; m.frustumCulled = true; } this.scars[0].m.frustumCulled = true; this.scars[0].t = 99; }; this.stage.onFrame.push(done);
  }
  stone(s = 1) { const m = (this.rock ||= fireStone()).clone(); m.scale.setScalar(s); this.world.scene.add(m); return m; }
  shaft() { const k = new Kit(); arrow(k, [0, 0, -.3], [0, 0, .3]); k.ball('glow', '#ff9a2e', [0, 0, .17], .035, [1, 1, 1.6], { g: .9 }); return k; }
  flight() { const q = this.quill ||= (() => { return plain(this.shaft()).build(); })(), m = new THREE.InstancedMesh(q.geometry, q.materials, N); m.frustumCulled = false; const M = new THREE.Matrix4().makeScale(.001, .001, .001); for (let i = 0; i < N; i++) m.setMatrixAt(i, M); this.world.scene.add(m); return m; }
  get busy() { return this.flying.length > 0 || this.storms.some(s => s.t < 3); }
  raid(kind = ['arrows', 'stones', 'band', 'stones'][this.turn++ % 4], menu = false) {
    this.count++; const far = menu ? 15 : 10.5, side = Math.random() < .5 ? 1 : -1; if (kind === 'band') { if (this.drop.launch(menu)) return; kind = 'arrows'; }
    if (kind === 'stones') { // the great engines behind the hill try their range
      const list = this.spots(3, far, { gap: 2.6 }).map(p => ({ p })); if (Math.random() < .6 || !list.length) list.push({ pond: true, p: V(this.table.userData.pools[Math.random() < .5 ? 0 : 1], 0, 0) }); this.sound.play('fling', .5); list.forEach(({ p, pond }, i) => this.hurl(p, side, { wait: .5 + i * any(.6, .9), size: any(.7, 1), pond })); return;
    }
    const spots = this.spots(4, far, { gap: 2.2 }); if (!spots.length) return; const m = this.flight(), from = V(any(-5, 5), 4, -side * 26), l = Array.from({ length: N }, (_, i) => { const c = spots[i % spots.length]; let x = c.x, z = c.z; for (let j = 0; j < 9; j++) { const a = any(0, TAU), r = Math.sqrt(Math.random()) * 1.15; x = c.x + cos(a) * r; z = c.z + sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) > 6.5) break; } const b = V(x, this.height(x, z), z); return { a: from.clone().add(V(any(-5, 5), 0, any(-2, 2))), b, o: any(0, .7), h: any(6, 8) }; }); this.storms.push({ m, l, t: 0, hits: 0 }); this.sound.play('volley');
  }
  hurl(p, side, { wait = 0, size = 1, T = 1.9, peak = 6.5, pond, then } = {}) { const m = this.stone(1 + size * .6); m.visible = false; this.flying.push({ m, a: V(p.x * .4 + any(-3, 3), 6, p.z - side * 30), b: p.clone(), t: -wait, T, peak, size, pond, then, puff: 0 }); }
  // One great stone for one target. side: whose engine it is after.
  attack(p, side, then) { this.sound.play('creak', .8); this.stage.wait(.35).then(() => this.sound.play('fling', 1)); this.hurl(p, side, { wait: .7, size: 1.25, T: 2.3, peak: 7.5, then }); this.wait = Math.max(this.wait, 10); this.count++; }
  call() { for (const f of this.flying) f.then = null; }
  update(dt, { go, menu }) {
    if (go && !this.busy && !this.drop.busy && (this.wait -= dt) < 0) { this.raid(undefined, menu); this.wait = menu ? any(9, 15) : any(14, 24); } this.drop.update(dt); const W = this.world;
    for (const f of this.flying) {
      f.t += dt; if (f.t < 0) continue; if (!f.m.visible) { f.m.visible = true; this.sound.play('comet', f.T); } const u = Math.min(1, f.t / f.T), p = f.a.clone().lerp(f.b, u); p.y += f.peak * 4 * u * (1 - u); f.m.position.copy(p); f.m.rotation.set(f.t * 5, f.t * 3, 0);
      if ((f.puff -= dt) < 0) { f.puff = .03; W.puff(p, { size: .36 * f.size, alpha: .6, rise: .25, life: 1.5, color: Math.random() < .3 ? '#d9843a' : '#4a4340', wide: .08 }); W.burst(p, FIRE, 2, .25, 1); }
      if (u >= 1) { f.gone = true; W.scene.remove(f.m); if (f.pond) { plume(this.c, f.b.clone()); this.table.userData.ripple(f.b.x, f.b.z, W.t); } else { this.sound.play('stone', Math.min(1, f.size)); blast(this.c, f.b.clone(), f.size, { quiet: true }); this.scar(f.b, f.size); } this.hit?.(f.b, f.pond ? .6 : f.size); f.then?.(); }
    } this.flying = this.flying.filter(f => !f.gone);
    const M = this.M ||= new THREE.Matrix4(), q = this.Q ||= new THREE.Quaternion();
    for (const s of this.storms) {
      s.t += dt; if (s.still && s.t < 15 && !this.way.melt) continue; let down = 0; s.l.forEach((f, i) => { const u = clamp((s.t - f.o) / this.way.T, 0, 1), p = f.a.clone().lerp(f.b, u), H = f.h * this.way.h; p.y += H * sin(PI * u); const d = f.b.clone().sub(f.a); d.y += PI * cos(PI * u) * H; q.setFromUnitVectors(V(0, 0, 1), d.normalize()); if (u >= 1) { down++; p.y += .2 - step(s.t, 15, 16.5) * .5; if (!f.in) { f.in = true; W.burst(f.b, TURF, 4, .35, 5); if (this.way.melt || i % 3 === 0) W.burst(f.b.clone().setY(f.b.y + .15), this.way.fire, 4, .3, 1); } } const k = u <= 0 || this.way.melt && u >= 1 ? .001 : 1.35; s.m.setMatrixAt(i, M.compose(p, q, V(k, k, k))); });
      s.m.instanceMatrix.needsUpdate = true; if (down && !s.heard) { s.heard = true; this.sound.play('arrows', .7); for (const f of s.l.filter((_, i) => i % 12 === 0)) this.hit?.(f.b, .35); } s.still = down === N; if (s.t > (this.way.melt ? 2.5 : 16.6)) { s.gone = true; W.scene.remove(s.m); s.m.dispose(); }
    } this.storms = this.storms.filter(s => !s.gone);
    for (const s of this.scars) { s.t += dt; s.m.material.opacity = .62 * clamp((70 - s.t) / 20, 0, 1); }
  }
}

// ---------- What is left of them ----------
export function embers(k, n, far) { // charred beams, broken stones, splinters
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = far * Math.sqrt((i + .5) / n); k.add('cloth', new THREE.IcosahedronGeometry(.1 + (i * 7 % 5) * .03, 0), i % 4 === 3 ? '#77736b' : CHAR[i % 4], { p: [cos(a) * r, .04 + .1 * (1 - r / far), sin(a) * r], r: [a, i, 0], s: [1.3, .7, 1] }); }
  for (let i = 0; i < n * .7; i++) { const a = i * 2.7 + 1, r = far * (.2 + (i * 3 % 8) / 10); k.box('cloth', i % 3 ? '#5a3f29' : '#2b221b', [cos(a) * r, .07 + (i % 3) * .06, sin(a) * r], [.07, .05, .4 + (i % 4) * .14], .006, { r: [(i % 5 - 2) * .16, a * 2.1, (i % 3 - 1) * .3] }); }
}
export const beam = (k, a, b, r = .045, col = '#3a2c20') => { k.tube('cloth', col, [a, b], r, { sides: 5 }); k.ball('glow', '#ff6a1a', b, r * .8, 1, { g: .5 }); };
function engineRuin(c) {
  const k = new Kit(); k.coarse = .3; embers(k, 18, 1.0); for (const [p, r, arc] of [[[.6, .14, .25], [PI / 2 - .3, .2, 0], TAU], [[-.62, .26, -.15], [.25, .7, .2], PI * 1.3]]) { k.ring('cloth', '#3b2a1d', p, .24, .035, { r, seg: 20, arc }); k.ring('cloth', '#4d3a29', p, .06, .035, { r, seg: 10 }); for (let i = 0; i < 4; i++) { const q = V(cos(i * PI / 4) * .23, sin(i * PI / 4) * .23, 0).applyEuler(new THREE.Euler(...r)); rod(k, 'cloth', '#5a3f29', [p[0] - q.x, p[1] - q.y, p[2] - q.z], [p[0] + q.x, p[1] + q.y, p[2] + q.z], .014, .014, 5); } }
  beam(k, [-.3, 0, -.45], [-.12, .86, .1]); beam(k, [.34, 0, -.4], [.16, .6, .05]); beam(k, [-.75, .05, .5], [.45, .3, -.1], .05, '#4a3524'); beam(k, [.1, .1, .55], [.95, .42, .95], .045, '#6b4a2c'); k.box('cloth', '#4a3524', [.05, .18, .1], [.34, .28, .3], .01, { r: [.3, .4, .5] }); for (let i = 0; i < 6; i++) k.add('cloth', new THREE.IcosahedronGeometry(.075, 0), '#8d8a82', { p: [.2 + sin(i * 2.1) * .3, .06, .3 + cos(i * 2.1) * .28], r: [i, i, 0] });
  if (c.scot) targe(k, [-.45, .16, .62], .16, { rot: [-1.1, .3, .2], face: '#33568f', ink: '#1c2f52' }); else heater(k, [-.45, .16, .62], .36, () => '#8f1d25', { rot: [-1.1, .3, .4], rim: '#5b5f66' }); return plain(k).mesh();
}
function towerRuin(c) {
  const k = new Kit(); k.coarse = .3; embers(k, 20, 1.0); beam(k, [-.45, 0, -.4], [-.3, .72, -.25], .05); beam(k, [.5, 0, .42], [.62, .5, .2], .05); beam(k, [.4, 0, -.5], [-.35, .55, .15], .05); beam(k, [-.6, .05, .5], [.5, .22, .7], .05, '#5a432e'); for (let i = 0; i < 6; i++) k.cyl('cloth', i % 2 ? '#5a432e' : '#33281f', [-.35 + i * .14, .24 + (i % 3) * .07, .1 - i * .05], .06, .06, .95 - (i % 3) * .2, { r: [PI / 2 + .25 - i * .09, 0, .4 + i * .23], seg: 7 });
  for (let l = 0; l < 4; l++) k.tube('cloth', '#6b5334', Array.from({ length: 7 }, (_, i) => [-.8 + i * .13, .1 + l * .06 + i * .02, .62 + sin(i * 2 + l * PI) * .02]), .018, { sides: 4, len: 12 }); k.turn('cloth', '#a87c34', [[.12, 0], [.1, .04], [.08, .1], [.06, .16], [0, .2]], { p: [.62, .1, .62], r: [1.4, 0, .6], seg: 14 }); k.turn('cloth', '#c9a55a', [[0, 0], [.12, .02], [.19, .06]], { p: [-.5, .16, -.55], r: [.7, 0, .5], seg: 16 }); void c; return plain(k).mesh();
}
export class Ruins97 extends Ruins { wrecks(c) { return { gun: engineRuin(c), tower: towerRuin(c) }; } }
