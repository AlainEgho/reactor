// What pieces do besides walk: a shot or a flourish on every move, and a one-second fight before every capture.
import * as THREE from 'three';
import { P, N, B, R, Q, K } from './engine.js';
import { Kit } from './kit.js';
import { joint } from './pieces.js';
import * as norse from './norse-acts.js';
import * as orcs from './orcs-acts.js';
import * as scots from './scots-acts.js';
import * as nile from './nile-acts.js';
import * as mars from './mars-acts.js';
import { crystal as glass } from '../../robots/dress.js';
import { lightBolt } from '../../robots/engines.js';
import { EGY, ROM, GOLD, laurel, spear as nilespear, pilum } from '../../egypt/dress.js';
import { bolt } from '../../egypt/engines.js';
import { aquilaBird } from '../../egypt/land.js';
import { spear, arrow } from '../../scots/dress.js';
import { eagle } from '../../scots/land.js';
import { ORC, greataxe, crystal, skullOf } from './orcs-pieces.js';
import { AES, HEL, axe, feather } from './norse-pieces.js';

const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z);
const FIRE = ['#fff2c0', '#ffb347', '#ff7a2a'], SNOW = ['#ffffff', '#dcebff'], GUNSMOKE = '#c4bcb2';
export const FIGHT = 1; // seconds
const OWN = { norse, orcs, scots, nile, mars }; // worlds with their own way of moving and fighting
const kindOf = m => Math.abs(m.userData.p), sideOf = m => Math.sign(m.userData.p);

// ---------- Things to hold and to throw ----------
const make = {
  sabre: k => { k.tube('metal', '#e9eef5', [[0, -.03, 0], [0, -.25, .035], [0, -.48, 0]], .021, { taper: .35, sides: 6 }); k.ring('metal', '#f0b64c', [0, -.03, 0], .036, .01, { r: [Math.PI / 2, 0, 0] }); k.cyl('glaze', '#2a1a14', [0, .02, 0], .017, .017, .08); },
  pistol: k => { k.cyl('metal', '#aab0bb', [0, -.12, 0], .017, .02, .2); k.box('glaze', '#6b3f22', [0, -.05, -.012], [.036, .13, .045], .012); k.box('glaze', '#6b3f22', [0, .02, -.045], [.034, .05, .1], .014, { r: [-.5, 0, 0] }); },
  // A boxing glove on a spring, for presents with a temper. It reaches along +z.
  glove: k => { const p = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 6; p.push([Math.cos(a) * .05, Math.sin(a) * .05, i / 60 * .8]); } k.tube('metal', '#c9ced6', p, .011, { sides: 6, len: 150 }); k.ball('glaze', '#e23a2e', [0, 0, .9], .125, [1, .95, 1.15]); k.ball('glaze', '#e23a2e', [-.09, .03, .87], .055, [1, 1, 1.4]); k.cyl('cloth', '#fff6ea', [0, 0, .79], .082, .082, .05, { r: [Math.PI / 2, 0, 0] }); },
  ball: k => k.ball('glaze', '#23262e', [0, 0, 0], .085), snowball: k => k.ball('cloth', '#ffffff', [0, 0, 0], .08), coal: k => { k.ball('cloth', '#1d1716', [0, 0, 0], .07, [1.1, .9, 1]); k.ball('glow', '#ff7a24', [0, .01, 0], .055, 1, { g: .6 }); },
  gift: k => { k.box('glaze', '#2f9657', [0, 0, 0], [.17, .17, .17], .015); k.box('glaze', '#ffd45a', [0, 0, 0], [.045, .176, .176], .005); k.box('glaze', '#ffd45a', [0, 0, 0], [.176, .176, .045], .005); },
  rocket: k => { k.cyl('glaze', '#c3212d', [0, .12, 0], .035, .035, .2); k.add('glaze', new THREE.ConeGeometry(.05, .1, 12), '#f0b64c', { p: [0, .27, 0] }); k.cyl('cloth', '#8a5f38', [.03, -.12, 0], .008, .008, .5); k.ball('glow', '#ffb347', [0, .0, 0], .035); },
  axe: k => axe(k, AES, [0, -.32, 0], [0, .32, 0], { size: 1.15 }), ghostaxe: k => axe(k, HEL, [0, -.32, 0], [0, .32, 0], { size: 1.15, dead: true }),
  // These fly nose first along +z.
  firearrow: k => { k.cyl('cloth', '#b88a4e', [0, 0, -.05], .011, .011, .42, { r: [Math.PI / 2, 0, 0], seg: 6 }); k.ball('glow', '#ff9a2e', [0, 0, .17], .045, [1, 1, 1.5], { g: .9 }); for (const s of [-1, 1]) k.box('cloth', '#f3e4c0', [s * .018, 0, -.23], [.034, .004, .08], .001); },
  ghostarrow: k => { k.cyl('cloth', '#4f5b5c', [0, 0, -.05], .011, .011, .42, { r: [Math.PI / 2, 0, 0], seg: 6 }); k.ball('glow', '#46ffd0', [0, 0, .17], .045, [1, 1, 1.5], { g: .7 }); for (const s of [-1, 1]) k.box('cloth', '#d5dcc9', [s * .018, 0, -.23], [.034, .004, .08], .001); },
  lightspear: k => { k.cyl('glow', '#ffe2a0', [0, 0, 0], .012, .016, .9, { r: [Math.PI / 2, 0, 0], seg: 7, g: .7 }); k.add('glow', new THREE.ConeGeometry(.05, .2, 4), '#fff4d0', { p: [0, 0, .54], r: [Math.PI / 2, 0, 0], g: .9 }); },
  soul: k => { k.ball('cloth', '#dfeee2', [0, 0, 0], .1, [.95, 1, 1.05]); k.box('cloth', '#dfeee2', [0, -.085, .03], [.1, .07, .1], .02); for (const s of [-1, 1]) { k.ball('cloth', '#0f1516', [s * .037, .01, .08], .029); k.ball('glow', '#46ffd0', [s * .037, .01, .096], .013); } for (let i = 0; i < 5; i++) feather(k, 'glow', '#22c9a6', [Math.cos(i * 1.26) * .05, Math.sin(i * 1.26) * .05, -.05], [Math.cos(i * 1.26) * .1, Math.sin(i * 1.26) * .1 + .03, -.36], .026, .5); },
  orcaxe: k => greataxe(k, ORC, [0, -.4, 0], .75, .95, { both: false }),
  bomb: k => { k.ball('glaze', '#25262e', [0, 0, 0], .1); k.cyl('metal', '#c98a3a', [0, .1, 0], .034, .04, .035); k.ball('glow', '#ffce5a', [.03, .17, 0], .035); k.ball('cloth', '#fffbe9', [0, .01, .09], .034, [1, 1, .4]); },
  starbolt: k => { k.cyl('glow', '#bfeaff', [0, 0, -.05], .009, .009, .4, { r: [Math.PI / 2, 0, 0], seg: 6, g: .5 }); crystal(k, '#6fd4ff', [0, 0, .1], [0, 0, .3], .035, .9); },
  crescent: k => { const s = new THREE.Shape(); s.absarc(0, 0, .3, .35, Math.PI - .35, false); s.absarc(0, -.1, .3, Math.PI - .62, .62, true); k.add('glow', new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: false, curveSegments: 18 }), '#8fd0ff', { p: [0, 0, -.1], r: [Math.PI / 2, 0, 0], g: .8 }); },
  shard: k => crystal(k, '#7cc8ff', [0, -.16, 0], [0, .2, 0], .055, .8), skull: k => { skullOf(k, [0, 0, 0], .085, { eyes: ORC.glow }); for (let i = 0; i < 5; i++) feather(k, 'glow', i % 2 ? '#7dff2e' : '#d8ff8a', [Math.cos(i * 1.26) * .05, .05, Math.sin(i * 1.26) * .05], [Math.cos(i * 1.26) * .07, .3 + (i % 2) * .08, Math.sin(i * 1.26) * .07], .032, .7, { g: 1 }); },
  stormbolt: k => { k.ball('glow', '#d8f2ff', [0, 0, 0], .08, [1, 1, 1.4], { g: 1 }); for (let i = 0; i < 6; i++) crystal(k, '#4fb0ff', [Math.cos(i * 1.05) * .05, Math.sin(i * 1.05) * .05, -.05], [Math.cos(i * 1.05) * .16, Math.sin(i * 1.05) * .16, -.22], .025, .7); },
  spear: k => spear(k, [0, 0, -.62], [0, 0, .62], { head: .2, w: .036, tuft: '#d8433a' }), arrow: k => arrow(k, [0, 0, -.3], [0, 0, .3]),
  firestone: k => { k.add('cloth', new THREE.IcosahedronGeometry(.1, 1), '#2a1b18'); for (let i = 0; i < 9; i++) { const v = 1 - i / 4.5, q = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.4; k.ball('glow', i % 2 ? '#ff5a14' : '#ffb13c', [Math.cos(a) * q * .075, v * .075, Math.sin(a) * q * .075], .042, 1, { g: .8 }); } },
  falcon: k => { const b = eagle(); for (const [f, l] of Object.entries(b.parts)) k.parts[f].push(...l); k.lift(.4); },
  rose: k => { for (let i = 0; i < 7; i++) k.ball('glaze', i ? '#e0343a' : '#ffd45a', [i ? Math.cos(i * 1.05) * .03 : 0, i ? Math.sin(i * 1.05) * .03 : 0, .02], .026); k.box('cloth', '#3d7a3a', [0, 0, -.06], [.01, .01, .14], .002); },
  nilespear: k => nilespear(k, [0, 0, -.62], [0, 0, .62], { head: .2, w: .04, tuft: '#12a3ab' }), pilum: k => { k.cyl('cloth', '#a87642', [0, 0, -.22], .017, .017, .76, { r: [Math.PI / 2, 0, 0], seg: 7 }); k.box('cloth', '#7a4a28', [0, 0, .16], [.042, .042, .1], .008); k.cyl('metal', '#c3c8d0', [0, 0, .42], .0085, .0105, .5, { r: [Math.PI / 2, 0, 0], seg: 6 }); k.add('metal', new THREE.ConeGeometry(.024, .1, 4), '#e4e8ee', { p: [0, 0, .7], r: [Math.PI / 2, 0, 0] }); }, ballbolt: k => { bolt(k, [0, 0, -.36], [0, 0, .36], ROM); },
  goldarrow: k => { k.cyl('cloth', '#c9a066', [0, 0, 0], .009, .009, .56, { r: [Math.PI / 2, 0, 0], seg: 6 }); k.add('metal', new THREE.ConeGeometry(.024, .1, 4), GOLD, { p: [0, 0, .32], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 3; i++) { const a = i * 2.09; k.box('cloth', i ? '#fbf0d2' : '#d5402a', [Math.sin(a) * .025, Math.cos(a) * .025, -.23], [.004, .05, .11], .001, { r: [0, 0, -a] }); } },
  goldeagle: k => { const b = eagle(['#e3b04a', '#c98a2a', '#ffd98a', '#a86a1c', '#ffe9b0'].slice(0, Math.max(4, aquilaBird.length))); for (const [f, l] of Object.entries(b.parts)) k.parts[f].push(...l); k.lift(.34); },
  scarab: k => { k.ball('glaze', '#1c62b8', [0, 0, 0], .07, [.95, .6, 1.25]); k.ball('glaze', '#12a3ab', [0, .006, .075], .045, [1.15, .7, .8]); k.box('metal', GOLD, [0, .042, -.01], [.008, .01, .14], .002); k.ball('glow', '#ffd25a', [0, .01, .125], .026); for (const s of [-1, 1]) { k.tube('metal', GOLD, [[s * .02, .03, .02], [s * .12, .1, .0], [s * .24, .08, -.1]], .012, { sides: 5, taper: .4 }); for (let i = 0; i < 5; i++) k.ball('glaze', ['#12a3ab', '#d5402a', '#1c3f8f'][i % 3], [s * (.08 + i * .035), .075 - i * .003, -.05 - i * .018], .03, [.55, .25, 1.6]); } },
  sunbolt: k => { k.ball('glow', '#fff4c8', [0, 0, 0], .05, [1, 1, 3.4], { g: 1 }); k.ball('glow', '#ffb52e', [0, 0, -.06], .07, [1, 1, 3.6], { g: .7 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.ball('glow', '#ffd25a', [Math.cos(a) * .075, Math.sin(a) * .075, -.12], .014, [1, 1, 5], { g: .9 }); } },
  lotus: k => { for (const [n, r, y, c] of [[7, .07, 0, '#6fb8ff'], [6, .05, .02, '#cfe6ff'], [5, .03, .035, '#ffffff']]) for (let i = 0; i < n; i++) { const a = i / n * TAU + y * 20; k.ball('glaze', c, [Math.cos(a) * r, y, Math.sin(a) * r], .036, [.7, 1.3, .7]); } k.ball('glow', '#ffd25a', [0, .05, 0], .026); },
  wreath: k => laurel(k, 0, .1, { z: 0 }),
  laserbolt: k => lightBolt(k, .55, '#35e0ff', .026), raybolt: k => { for (let i = 0; i < 3; i++) k.add('glow', new THREE.TorusGeometry(.085 - i * .02, .013, 7, 22), i % 2 ? '#ff4fd0' : '#a6ff3d', { p: [0, 0, .12 - i * .12], g: .8 }); k.ball('glow', '#f6ffd8', [0, 0, .05], .034, [1, 1, 2.4], { g: .9 }); },
  databit: k => { for (let i = 0; i < 8; i++) k.box('glow', i % 3 ? '#35e0ff' : '#ffffff', [((i & 1) - .5) * .07, ((i >> 1 & 1) - .5) * .07, ((i >> 2) - .5) * .07], [.045, .045, .045], .006, { g: .7 }); }, mindring: k => { k.add('glow', new THREE.TorusGeometry(.12, .012, 7, 28), '#ff9be8', { g: .7 }); k.add('glow', new THREE.TorusGeometry(.075, .01, 7, 24), '#ffffff', { p: [0, 0, -.06], g: .6 }); k.ball('glow', '#8a4fd6', [0, 0, .02], .035, 1, { g: .8 }); },
  glassbolt: k => { glass(k, [0, 0, -.2], [0, 0, .26], .045, { col: '#a6ff3d', core: '#f6ffd8' }); }, star: k => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.tube('glow', i % 2 ? '#ffd25a' : '#fff6d0', [[0, 0, 0], [Math.cos(a) * .07, Math.sin(a) * .07, 0], [Math.cos(a) * .13, Math.sin(a) * .13, 0]], .034, { taper: .12, sides: 6, len: 4, g: .7 }); } k.ball('glow', '#ffffff', [0, 0, 0], .04, 1, { g: .8 }); },
  spore: k => { k.ball('glaze', '#7a35c9', [0, 0, 0], .06); for (let i = 0; i < 12; i++) { const v = 1 - i / 5.5, q = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.4, d = [Math.cos(a) * q, v, Math.sin(a) * q]; k.tube('glaze', '#c79bff', [d.map(n => n * .05), d.map(n => n * .1)], .009, { sides: 5, len: 2 }); k.ball('glow', i % 2 ? '#a6ff3d' : '#ff4fd0', d.map(n => n * .11), .017, 1, { g: .6 }); } },
  fireball: k => { k.add('cloth', new THREE.IcosahedronGeometry(.11, 1), '#2a1b18'); for (let i = 0; i < 14; i++) { const v = 1 - i / 7, q = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.4; k.ball('glow', i % 2 ? '#ff5a14' : '#ffb13c', [Math.cos(a) * q * .085, v * .085, Math.sin(a) * q * .085], .045, 1, { g: .8 }); } },
};
const made = {}, NOSE = new Set(['firearrow', 'ghostarrow', 'lightspear', 'soul', 'starbolt', 'crescent', 'stormbolt', 'spear', 'arrow', 'falcon', 'nilespear', 'pilum', 'ballbolt', 'goldarrow', 'goldeagle', 'scarab', 'sunbolt', 'laserbolt', 'raybolt', 'glassbolt', 'mindring']), AXES = new Set(['axe', 'ghostaxe', 'orcaxe']), PLUMB = new Set(['rocket', 'shard', 'skull']);
function thing(name) {
  const g = made[name] ||= (() => { const k = new Kit(); make[name](k); return k.build(); })(), m = new THREE.Mesh(g.geometry, g.materials); m.castShadow = true; return m;
}
function hold(mesh, to, name, [x, y, z], s = 1, rx = 0) { const o = thing(name); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.x = rx; to.add(o); (mesh.userData.props ||= []).push(o); return o; }
export async function lob(world, stage, name, a, b, { sec = .4, arc = .6, size = 1, trail, land } = {}) {
  const m = thing(name); m.scale.setScalar(size); world.scene.add(m);
  await stage.tween(sec, t => { m.position.lerpVectors(a, b, t); m.position.y += Math.sin(Math.PI * t) * arc; if (PLUMB.has(name)) m.rotation.set(0, 0, 0); else if (NOSE.has(name)) { const d = b.clone().sub(a); d.y += Math.PI * Math.cos(Math.PI * t) * arc; m.lookAt(d.add(m.position)); } else if (AXES.has(name)) m.rotation.set(t * 14, Math.atan2(b.x - a.x, b.z - a.z), 0); else m.rotation.set(t * 9, t * 5, 0); if (trail && Math.random() < .7) world.puff(m.position, trail); }, t => t);
  world.scene.remove(m); land?.(b);
}
const smokeAt = (world, p, dir, n, size, life = 1.5) => { for (let i = 0; i < n; i++) world.puff(p.clone().addScaledVector(dir, i * size * .3), { size: size * (1 + i * .1), alpha: .72, rise: .5, life, color: GUNSMOKE, wide: size * .2 }); };
const world3 = (o, v) => { o.updateWorldMatrix(true, false); return o.localToWorld(v); };

// ---------- Poses ----------
const set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); };
// Musket brought down from the shoulder and levelled; w goes from 0 (shouldered) to 1 (aiming).
function level(l, w, push = 0) {
  if (!l.gun) return; const h = l.gun.userData.home; l.gun.rotation.set(1.79 * w, 0, 0); l.gun.position.set(h[0] - .05 * w, h[1] + .15 * w, h[2] + (.05 + push) * w);
  set(l.staff, -1.1 * w); set(l.armL, -1.4 * w, 0, .72 * w);
}
const swing = (S, back, down) => lerp(back, down, clamp((S + .5) / 1.5, 0, 1));
// One fighter, for strike strength S from -.5 (wound up) to 1 (hit). Returns how the body goes with it.
const POSE = {
  war: {
    [P](l, S) { level(l, 1, S * .1); return { fwd: S * .17, pitch: S * .1 }; },
    [B](l, S) { set(l.armL, swing(S, -2.7, -.6), 0, swing(S, -.3, .45)); return { fwd: S * .13, yaw: S * .3 }; },
    [N](l, S) { set(l.sabre, swing(S, -.55, 1.75), 0, swing(S, -.2, .5)); const up = Math.max(0, -S * 2); set(l.foreL, -1.1 * up); set(l.foreR, -.8 * up); return { fwd: S * .12, pitch: -up * .34, y: up * .07 }; },
    [K](l, S, side) { if (side > 0) set(l.armL, swing(S, -1.5, .25), swing(S, -.5, .5)); else set(l.armL, swing(S, -2.5, -.7), 0, swing(S, -.2, .4)); set(l.sack, 0, 0, S * .12); return { fwd: S * .14, yaw: S * -.25 }; },
    [Q](l, S) { set(l.staff, swing(S, -1.3, .1), swing(S, .9, -.9)); return { fwd: S * .1, yaw: S * .75 }; },
    [R](l, S) { if (l.wheels) l.wheels.rotation.x = -S * .5; return { fwd: -Math.max(0, S) * .17, pitch: -Math.max(0, S) * .1 }; },
  },
  xmas: {
    [P](l, S, side, mesh) { if (l.lid) { l.lid.rotation.x = -1.5; } const g = mesh.userData.props?.[0]; if (g) g.scale.set(1, 1, .16 + Math.max(0, S) * .7); return { fwd: S * .05, pitch: -S * .12 }; },
    [B](l, S) { set(l.staff, swing(S, -2.6, -.5), 0, swing(S, .3, -.3)); set(l.armL, S * -.8); set(l.hat, S * -.3); return { fwd: S * .13, yaw: S * -.3 }; },
    [N](l, S) { const up = Math.max(0, -S * 2); set(l.foreL, -1 * up); set(l.foreR, -.8 * up); set(l.earL, 0, 0, -S); set(l.earR, 0, 0, S); return { fwd: S * .22, pitch: S > 0 ? S * .42 : S * .5, y: up * .05 }; },
    [K](l, S) { set(l.staff, swing(S, -.75, 1.05), 0, swing(S, .1, -.35)); set(l.sack, 0, 0, S * .3); set(l.armL, S * -.6); return { fwd: S * .12, yaw: S * .25 }; },
    [Q](l, S) { return { fwd: S * .16, yaw: S * 1.9, roll: S * .1 }; },
    [R](l, S) { return { fwd: S * .2, y: Math.max(0, -S) * .5, pitch: S * .16, squash: S }; },
  },
};
// Put weapons in hands that need them.
function arm(id, m, l) {
  if (OWN[id]) return; // everyone brought their own
  const t = kindOf(m); if (m.userData.props?.length) return;
  if (id === 'war') { if (t === B) hold(m, l.armL, 'sabre', [-.066, -.262, .08], .94); if (t === K && sideOf(m) > 0) hold(m, l.armL, 'sabre', [.14, -.17, .24], 1.05, -1.1); }
  else if (t === P) hold(m, m, 'glove', [0, .42, 0]);
}

// ---------- On the move ----------
// Returns frame(u, t, limbs) for walk(): every piece does its own turn as it goes, without making the move any longer.
export function flourish({ id, stage, world, sound, mesh, dir, party }) {
  if (OWN[id]) return OWN[id].flourish({ stage, world, sound, mesh, dir });
  const type = kindOf(mesh), side = sideOf(mesh), S = mesh.scale.x, once = {}; const at = (name, when, t, fn) => { if (t >= when && !once[name]) { once[name] = true; fn(); } };
  const ramp = (t, a, b, c, d) => clamp(Math.min((t - a) / (b - a), (d - t) / (d - c)), 0, 1), here = y => mesh.position.clone().setY(mesh.position.y + y);
  const bang = (p, big = false) => { sound.play(big ? 'blank' : 'shot'); world.burst(p, FIRE, big ? 34 : 12, big ? .85 : .4, 3); smokeAt(world, p, dir, big ? 10 : 4, big ? .42 : .2, big ? 2.4 : 1.4); if (big) stage.jolt = .5; };
  let pistol;
  return (u, t, l) => {
    if (!l || !mesh.userData.limbs) return;
    if (id === 'war') {
      if (type === P) { const w = ramp(t, .1, .34, .66, .9), kick = Math.max(0, 1 - Math.abs(t - .54) * 14); level(l, w, -kick * .12); at('fire', .5, t, () => bang(world3(l.gun, V(-.02, .62, -.1)))); }
      if (type === B || type === N) {
        if (!pistol) { pistol = hold(mesh, l.armL, 'pistol', type === B ? [-.066, -.262, .06] : [.04, -.17, .22], 1, type === B ? 0 : -1.35); }
        const w = ramp(t, .12, .36, .64, .9), kick = Math.max(0, 1 - Math.abs(t - .54) * 14) * .35; set(l.armL, type === B ? -1.5 * w - kick : -.35 * w - kick); if (type === N) set(l.sabre, Math.sin(t * 15) * .5 * w - .2 * w, 0, Math.sin(t * 9) * .25 * w);
        at('fire', .5, t, () => bang(world3(pistol, V(0, -.24, 0))));
      }
      if (type === R) { at('fire', .03, t, () => bang(here(.7).addScaledVector(dir, .5), true)); const k = Math.max(0, 1 - t * 4.5) * Math.min(1, t * 30); mesh.position.addScaledVector(dir, -k * .14); mesh.rotation.x -= k * .12; }
      if (type === K) { set(l.staff, -.75 * ramp(t, .08, .3, .8, .98)); at('order', .35, t, () => { const g = world.battery?.filter(b => b.dir === side); if (g?.length) { world.fire(g[Math.floor(Math.random() * g.length)]); sound.play('blank'); } }); }
      if (type === Q) { set(l.staff, -1.5 * ramp(t, .05, .25, .5, .8)); at('rocket', .28, t, () => { sound.play('rocket'); const a = here(1.2), b = a.clone().add(V(dir.x * .6, 3.1, dir.z * .6)); lob(world, stage, 'rocket', a, b, { sec: .62, arc: 0, trail: { size: .16, alpha: .6, rise: .1, life: .9, color: GUNSMOKE }, land: p => { world.burst(p, side > 0 ? ['#4f86ff', '#ffffff', '#ff4a55'] : ['#ff4a40', '#ffffff', '#ffd45a'], 90, 1.15, 2.2); } }); }); }
    } else {
      if (type === P) at('pop', .45, t, () => { sound.play('pop'); world.burst(here(.75), party, 26, .8); });
      if (type === B) { set(l.armL, -2.6 * ramp(t, .1, .34, .46, .6)); at('throw', .46, t, () => { sound.play('throw'); lob(world, stage, 'snowball', here(1).addScaledVector(dir, .2), here(0).addScaledVector(dir, 2).setY(.05), { sec: .42, arc: .45, land: p => { sound.play('splat'); world.burst(p, SNOW, 22, .6); } }); }); }
      if (type === N) at('kick', .16, t, () => { sound.play('throw'); for (const s of [-.3, .3]) lob(world, stage, 'snowball', here(.15), here(0).addScaledVector(dir, -1.5).add(V(dir.z * s, .05, -dir.x * s)), { sec: .5, arc: .8, size: .8, land: p => { sound.play('splat'); world.burst(p, SNOW, 14, .5); } }); });
      if (type === R) at('coal', .3, t, () => { sound.play('whoomp'); const p = here(1.15); world.burst(p, FIRE, 26, .8, 3); lob(world, stage, 'coal', p, p.clone().add(V(dir.x * 1.3, -1.1, dir.z * 1.3)), { sec: .6, arc: 1.5, trail: { size: .1, alpha: .5, rise: .2, life: .7, color: '#8d8691' }, land: q => { sound.play('splat'); world.burst(q, FIRE, 14, .5, 3); } }); });
      if (type === Q) { at('a', .3, t, () => { sound.play('pop'); world.burst(here(1.1), party, 30, .8, 4); }); at('b', .7, t, () => world.burst(here(1.1), party, 24, .7, 4)); }
      if (type === K) at('gift', .3, t, () => { sound.play('throw'); const a = here(1.3), b = a.clone().add(V(dir.x * .8, 1.6, dir.z * .8)); lob(world, stage, 'gift', a, b, { sec: .5, arc: .3, land: p => { sound.play('pop'); world.burst(p, party, 60, 1, 4); } }); });
    }
  };
}

// While a piece is picked up it stands ready.
export function ready(id, mesh, t) {
  const l = joint(mesh), type = kindOf(mesh); mesh.userData.ready = true; if (OWN[id]) return OWN[id].ready(mesh, l, t);
  if (id === 'war') { if (type === P) level(l, Math.min(1, t * 5)); else if (type === N) set(l.sabre, Math.sin(t * 6) * .3); else if (type === Q) set(l.staff, Math.sin(t * 7) * .35 - .3); else if (type === K) set(l.staff, -.6 * Math.min(1, t * 5)); else if (type === B) set(l.armL, -2.5 * Math.min(1, t * 5), 0, -.2); }
  else if (type === P && l.lid) l.lid.rotation.x = -Math.abs(Math.sin(t * 7)) * .6; else if (type === B) set(l.armL, -2.3 + Math.sin(t * 9) * .35); else if (type === K) set(l.staff, Math.sin(t * 5) * .15);
}

// ---------- The fight ----------
const strike = f => f < .45 ? -.5 * Math.sin(f / .45 * Math.PI / 2) : f < .6 ? lerp(-.5, 1, (f - .45) / .15) : 1 - (f - .6) / .4;
export async function duel({ id, stage, world, sound, mesh, foe, dust }) {
  const a = joint(mesh), b = joint(foe), A = kindOf(mesh), D = kindOf(foe), pa = mesh.position.clone(), pd = foe.position.clone().setY(0), dir = pd.clone().sub(pa).setY(0).normalize(), back = dir.clone().negate();
  arm(id, mesh, a); arm(id, foe, b); const ya = Math.atan2(dir.x, dir.z), yd0 = foe.rotation.y, yd = Math.atan2(back.x, back.z), turn = ((yd - yd0 + Math.PI) % TAU + TAU) % TAU - Math.PI, S0 = mesh.scale.x, mid = pa.clone().lerp(pd, .5).setY(.72); let hits = 0, counters = 0;
  const put = (m, p, d, yaw, q, k = 1) => { const { fwd = 0, pitch = 0, roll = 0, y = 0, yaw: w = 0, squash = 0 } = q; m.position.copy(p).addScaledVector(d, fwd * k); m.position.y = y; m.rotation.set(pitch * k, yaw + w * k, roll); m.scale.set(S0 * (1 + squash * .06), S0 * (1 - squash * .1), S0 * (1 + squash * .06)); };
  const spark = (type, own) => {
    const p = mid.clone().addScaledVector(dir, own ? .12 : -.12); if (own) stage.jolt = Math.max(stage.jolt, .22);
    if (OWN[id]) return OWN[id].spark({ sound, world, stage, p, type, side: sideOf(own ? mesh : foe), own });
    if (id === 'war') {
      if (type === R) { sound.play('shot'); world.burst(pd.clone().setY(.7).addScaledVector(back, .4), FIRE, 16, .5, 3); smokeAt(world, pd.clone().setY(.7).addScaledVector(back, .4), back, 4, .24); return; }
      if (type === P && (own ? hits : counters) === 1) { sound.play('shot'); world.burst(p, FIRE, 18, .5, 3); smokeAt(world, p, own ? dir : back, 5, .2); return; }
      sound.play(type === Q ? 'slap' : type === P ? 'stab' : 'blade'); world.burst(p, type === Q ? ['#ffffff', '#f0b64c'] : ['#ffffff', '#ffe9a8', '#ffc45a'], 16, .55, 4);
    } else { sound.play(type === P ? 'boing' : type === B || type === R ? 'splat' : 'bonk'); world.burst(p, type === R ? [...FIRE, ...SNOW] : ['#ffffff', '#ffd45a', '#dcebff'], 20, .6); }
  };
  await stage.tween(FIGHT, t => {
    const w = t * 3, i = Math.min(2, Math.floor(w)), S = strike(Math.min(1, w - i)), v = w - .5, j = Math.floor(v), C = v > 0 && v < 2 ? strike(v - j) : 0; // three blows, two answers
    // Being hit knocks each of them back a little.
    const hurtD = Math.max(0, S) ** 2, hurtA = Math.max(0, C) ** 2, pose = OWN[id] ? OWN[id].POSES : POSE[id], qa = pose[A](a, S, sideOf(mesh), mesh), qd = pose[D](b, C * .8, sideOf(foe), foe);
    put(mesh, pa, dir, ya, { ...qa, fwd: (qa.fwd || 0) - hurtA * .07, roll: (qa.roll || 0) + hurtA * .1 }); put(foe, pd, back, yd0 + turn * Math.min(1, t * 6), { ...qd, fwd: (qd.fwd || 0) - hurtD * .12, pitch: (qd.pitch || 0) - hurtD * .24, roll: (qd.roll || 0) + hurtD * (i % 2 ? .16 : -.16) });
    while (hits < 3 && w >= hits + .57) { hits++; spark(A, true); if (Math.random() < .9) world.burst(pd.clone().setY(.06), dust, 7, .4); } while (counters < 2 && v >= counters + .57) { counters++; spark(D, false); }
  }, t => t);
}
// A gun does its fighting from where it stands: two ranging shots, then the hit, all inside the second.
export async function bombard({ id, stage, world, sound, mesh, foe, dust }) {
  const l = joint(mesh), b = joint(foe), from = mesh.position.clone(), to = foe.position.clone().setY(0), d = to.clone().sub(from).setY(0), dir = d.clone().normalize(), side = V(dir.z, 0, -dir.x), yaw0 = mesh.rotation.y, turn = ((Math.atan2(dir.x, dir.z) - yaw0 + Math.PI) % TAU + TAU) % TAU - Math.PI, fy = foe.rotation.y, S0 = foe.scale.x;
  await stage.tween(.2, t => { mesh.rotation.set(0, yaw0 + turn * t, 0); }); let kick = 0, hurt = 0, n = 0;
  const shoot = i => {
    const tip = from.clone().addScaledVector(dir, .55).setY(.78), last = i === 2, aim = last ? to.clone().setY(.5) : to.clone().addScaledVector(side, i ? .42 : -.42).addScaledVector(dir, -.15).setY(.03);
    const smite = p => { hurt = last ? 1.6 : .8; stage.jolt = last ? .8 : .3; for (let q = 0; q < (last ? 5 : 2); q++) world.puff(p.clone().setY(.25), { size: last ? .42 : .26, alpha: .5, rise: .8, life: 1.5, color: sideOf(mesh) > 0 ? '#8f7a6a' : id === 'orcs' ? '#6a5a62' : '#3f9a8c', wide: .25 }); }; if (OWN[id]) { kick = .5; return OWN[id].broadside({ mesh, stage, world, sound, side: sideOf(mesh), tip, aim, last, across: side, land: smite }); }
    sound.play(last ? 'cannon' : 'blank'); stage.jolt = last ? 1 : .55; world.burst(tip, FIRE, last ? 40 : 24, last ? .9 : .7, 3); smokeAt(world, tip, dir, last ? 11 : 6, .4, 2.3); kick = 1;
    return lob(world, stage, 'ball', tip, aim, { sec: .09 + d.length() * .025, arc: .18, trail: { size: .11, alpha: .4, rise: .15, life: .6, color: GUNSMOKE }, land: p => { hurt = last ? 1.6 : .8; world.burst(p.clone().setY(.1), [...FIRE, ...dust], last ? 64 : 30, last ? 1.25 : .8); for (let q = 0; q < (last ? 6 : 3); q++) world.puff(p.clone().setY(.25), { size: last ? .5 : .32, alpha: .6, rise: .7, life: 1.7, color: '#8f8171', wide: .25 }); } });
  };
  let end = Promise.resolve();
  await stage.tween(FIGHT - .2, t => {
    while (n < 3 && t >= [0, .36, .74][n]) end = shoot(n++);
    kick *= .86; hurt *= .9; mesh.position.copy(from).addScaledVector(dir, -kick * .2); mesh.rotation.x = -kick * .16; if (l.wheels) l.wheels.rotation.x = -kick * .6;
    // The target ducks and shakes while the shots come in.
    foe.rotation.set(Math.sin(t * 40) * .1 * hurt, fy + Math.sin(t * 9) * .15, Math.cos(t * 33) * .13 * hurt); foe.position.y = Math.abs(Math.sin(t * 20)) * .12 * hurt; const duck = Math.min(1, t * 6) * .1; foe.scale.set(S0 * (1 + duck * .5), S0 * (1 - duck), S0 * (1 + duck * .5)); if (b.armL) b.armL.rotation.x = -2.6 * Math.min(1, t * 5);
  }, t => t);
  await end; mesh.position.copy(from); mesh.rotation.x = 0;
}
