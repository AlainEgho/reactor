// What stands and happens beside the board by the Nile: onagers and ballistas with their crews, a tower of brick and one of timber with a mirror that throws the sun,
// storms of arrows, pots of burning oil, and small bands who meet in the sand. The same places and rules as at Stirling (sides97.js), other things in them.
import * as THREE from 'three';
import { Kit, detail } from './kit.js';
import { DECK } from './outpost.js';
import { TEAM } from './figures.js';
import { Front97, Outposts97, Air97, Ruins97, Bands, plain, embers, beam } from './sides97.js';
import { eyeSign, spqr, lean, quill } from './world30.js';
import { banner, rod, GOLD, LAPIS, TURQ, CARN, hideShield, scutum, eyeOf, cobra, placer } from '../../egypt/dress.js';
import { runner, mason, sapper } from '../../egypt/ranks.js';
import { tiny, onager, ballista, bolt, firePot, letters, glyphs } from '../../egypt/engines.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), sin = Math.sin, cos = Math.cos, clamp = THREE.MathUtils.clamp, soft = t => t * t * (3 - 2 * t);
const WOODS = ['#8a5b34', '#7b4f2c', '#96673d', '#6f4627'], BRICK = ['#d9ad72', '#cf9f62', '#e3bc84', '#c4935a'];
// A small banner of its own: the wind in the cloth is reckoned from the staff, so the staff must stand at its zero.
const fly = (m, c, w, h, p) => { const f = new Kit(); banner(f, [0, 0, 0], w, h, c.egy ? eyeSign : spqr, 20, 14); const q = f.mesh(false); q.position.set(...p); m.add(q); return m; };
const oilPot = s => { const k = new Kit(); firePot(k, [0, 0, 0], s); return k.mesh(false); };

// ---------- The engines ----------
function pit(c, big) { // baskets of sand in front, pots of oil or bolts at hand, a fire, and a banner to show whose it is
  const k = new Kit(), X = big ? -.8 : 1; k.coarse = .3; for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .37, x = sin(a) * 1.36, z = cos(a) * 1.36, h = .3 + (i * 7 % 3) * .04; if (c.egy) { k.turn('cloth', i % 2 ? '#c98d4a' : '#b8683a', [[0, 0], [.09, .01], [.17, .13], [.15, .24], [.1, .3], [.12, .34], [0, .33]], { p: [x, -.03, z], seg: 14 }); k.ring('cloth', i % 2 ? LAPIS : TURQ, [x, .16, z], .166, .013, { seg: 14 }); } else { k.cyl('cloth', '#a07a4a', [x, h / 2 - .02, z], .17, .15, h, { seg: 12, paint: (X, Y, Z, q) => { if ((Math.floor((Y + 1) * 26) + Math.floor(Math.atan2(Z, X) * 3)) % 2) q.multiplyScalar(.62); } }); k.lumps('cloth', i % 2 ? '#dcb478' : '#c99f63', [[x, h - .01, z, .15, [1, .42, 1]]]); } }
  if (big) for (let i = 0; i < 8; i++) { const x = 1.1 + (i % 3) * .19, z = -.62 + Math.floor(i / 3) * .2; k.turn('cloth', i % 2 ? '#a8532e' : '#b8653a', [[0, 0], [.05, .005], [.09, .07], [.082, .12], [.045, .15], [.052, .17], [0, .165]], { p: [x, -.02, z], seg: 14 }); k.ring('cloth', '#1c1412', [x, .05, z], .09, .009, { seg: 12 }); k.ball('cloth', '#e6d2a0', [x, .15, z], .042, [1, .6, 1]); }
  else { for (const z of [-.75, -.35]) rod(k, 'cloth', WOODS[1], [-1.2, .12, z], [-.75, .12, z], .025, .025, 6); for (let i = 0; i < 5; i++) bolt(k, [-1.12 + i * .08, .165 + (i % 2) * .03, -.98], [-1.12 + i * .08, .165 + (i % 2) * .03, -.12], c); }
  k.turn('cloth', '#a8783a', [[.05, 0], [.12, .04], [.15, .14], [.13, .2], [.1, .19]], { p: [X * .95, .16, -.62], seg: 14 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; rod(k, 'cloth', '#8a5a22', [X * .95 + sin(a) * .17, -.04, -.62 + cos(a) * .17], [X * .95 + sin(a) * .1, .26, -.62 + cos(a) * .1], .012, .012, 5); } for (let i = 0; i < 4; i++) k.ball('glow', i % 2 ? '#ff7a1c' : '#ffb84a', [X * .95 + sin(i * 1.6) * .05, .37 + (i % 2) * .03, -.62 + cos(i * 1.6) * .05], .055, [1, 1.5, 1], { g: .7 });
  rod(k, 'cloth', '#7a5230', [1.14, -.05, .38], [1.14, 1.16, .38], .02, .015, 6); return fly(plain(k).mesh(false), c, .42, .28, [1.14, .98, .38]);
}
// How far the arm of the onager has swung, k seconds after the pin is out: up in a moment, into the cushion, and slowly down again.
const buck = k => k < .3 ? 0 : k < .42 ? ((k - .3) / .12) ** 2 * 1.86 : 1.86 * Math.max(0, 1 - soft(clamp((k - 1.0) / 2.2, 0, 1))) - Math.abs(sin((k - .42) * 15)) * .22 * Math.max(0, .9 - k);
export class Front30 extends Front97 {
  engine(T, big) { return lean(() => big ? onager(T) : ballista(T), .5); }
  lighter(T) { return runner(T); }
  hand(T) { return T.egy ? mason(T) : sapper(T); }
  pit(T, big) { return pit(T, big); }
  ball() { return oilPot(1.7); }
  shaft(k) { bolt(k, [0, -.42, 0], [0, .42, 0]); }
  kick(E, k, w) { E.arm.rotation.x = k ? buck(k) : .01 + w * .004; E.crank.rotation.x = k > 1 && k < 3.2 ? -(k - 1) * 7 : 0; }
  bend = .75;
}

// ---------- The watchtowers ----------
function brickTower(c) { // sun-dried brick on a skirt of stone, a painted cornice, and an eye that sees everything
  const k = new Kit(), side = s => [0, s * PI / 2, 0]; k.coarse = .3; const N = 8, top = DECK - .06, W = y => .52 - y * .16;
  for (let r = 0; r < N; r++) { const y = -.1 + (r + .5) * (top + .1) / N, w = W(y), h = (top + .1) / N; for (let f = 0; f < 4; f++) { const P = placer([0, 0, 0], side(f)); for (let i = 0; i < 5; i++) { if (f === 2 && r < 4 && i === 2) continue; const o = (i - 2 + (r % 2) * .5 - .25) * w * .4, x = clamp(o, -w * .84, w * .84); k.box('cloth', BRICK[(i * 3 + r * 5 + f) % 4], P(x, y, w - .05), [w * .39, h * .92, .12], .012, { r: side(f) }); } } }
  k.box('cloth', '#b98a54', [0, top / 2 - .05, 0], [.78, top + .1, .78], .01); k.box('cloth', '#1c1410', [0, .17, -.5], [.17, .42, .06], .01); k.box('cloth', '#e6c48c', [0, .4, -.5], [.27, .06, .09], .01);
  // cavetto cornice in the colours of a temple, and the deck
  k.box('cloth', GOLD, [0, top + .005, 0], [.86, .03, .86], .008); for (let f = 0; f < 4; f++) { const P = placer([0, 0, 0], side(f)); for (let i = 0; i < 13; i++) { const x = (i - 6) * .071; k.box('cloth', [LAPIS, '#fbf0d2', CARN, '#fbf0d2', TURQ, '#fbf0d2'][i % 6], P(x, DECK - .005, .445), [.062, .07, .05], .006, { r: [0, f * PI / 2, 0] }); } } k.box('cloth', '#ecd09a', [0, DECK + .02, 0], [1.0, .035, 1.0], .008);
  for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) { const v = -.38 + i * .2535; if (s === 2 && (i === 1 || i === 2)) continue; const P = placer([0, 0, 0], side(s)); k.box('cloth', BRICK[(i + s) % 4], P(v, DECK + .13, .44), [.17, .2, .085], .02, { r: side(s) }); k.ball('cloth', '#e6c48c', P(v, DECK + .23, .44), .085, [1, .55, .5]); }
  eyeOf(k, [0, .52, .455], .105, [-.0, 0, 0], LAPIS); for (const s of [-1, 1]) { hideShield(k, [s * .28, DECK + .13, .5], .3, { hide: s < 0 ? 'black' : 'red' }); eyeOf(k, [s * .455, .5, .05], .09, [0, s * PI / 2, 0], LAPIS); } glyphs(k, [0, .24, .5], [-.16, 0, 0], [3, 1, 4, 5, 2], .085, { col: '#8a4a22' });
  // a gong of bronze on its frame, and the banner
  for (const s of [-1, 1]) rod(k, 'cloth', '#a8713c', [-.3 + s * .13, DECK, -.42], [-.3 + s * .13, DECK + .62, -.42], .016, .014, 6); rod(k, 'cloth', '#a8713c', [-.46, DECK + .6, -.42], [-.14, DECK + .6, -.42], .014, .014, 6); k.cyl('cloth', '#d99b3a', [-.3, DECK + .42, -.42], .105, .105, .018, { r: [PI / 2, 0, 0], seg: 20 }); k.ring('cloth', '#ffd87a', [-.3, DECK + .42, -.41], .1, .011, { r: [0, 0, 0], seg: 20 }); k.ball('cloth', '#ffe9b0', [-.3, DECK + .42, -.405], .03, [1, 1, .5]);
  rod(k, 'cloth', '#7a5230', [.4, DECK, -.42], [.4, DECK + 1.18, -.42], .018, .014, 6); return fly(plain(k).mesh(), c, .44, .3, [.4, DECK + .98, -.42]);
}
function campTower(c) { // squared timber, crossed rails, shields hung over the side: as the legions built them in one evening
  const k = new Kit(), old = '#7b4f2c', W = '#b98046'; k.coarse = .3; const post = (a, b, r = .034, col = W) => { const d = V(...b).sub(V(...a)), h = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); k.add('cloth', new THREE.BoxGeometry(r * 2, h, r * 2), col, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: [e.x, e.y, e.z] }); };
  for (const x of [-1, 1]) for (const z of [-1, 1]) { post([x * .47, -.12, z * .47], [x * .39, DECK + .36, z * .39], .042, WOODS[(x + z + 2) / 2]); k.box('cloth', '#e3b04a', [x * .405, DECK - .08, z * .405], [.1, .035, .1], .006); }
  for (let f = 0; f < 4; f++) { const P = placer([0, 0, 0], [0, f * PI / 2, 0]); if (f !== 2) { post(P(-.45, .04, .45), P(.41, .68, .41), .02, old); post(P(.45, .04, .45), P(-.41, .68, .41), .02, old); post(P(-.36, DECK + .06, .4), P(.36, DECK + .3, .4), .014, old); post(P(.36, DECK + .06, .4), P(-.36, DECK + .3, .4), .014, old); post(P(-.4, DECK + .34, .395), P(.4, DECK + .34, .395), .024); } post(P(-.46, .36, .44), P(.46, .36, .44), .022); }
  for (let i = 0; i < 7; i++) k.box('cloth', i % 2 ? W : '#a8713c', [-.42 + i * .14, DECK, 0], [.13, .045, 1.0 + (i % 3) * .03], .006); for (const s of [-1, 1]) { post([s * .12, -.1, -.98], [s * .11, DECK + .2, -.48], .02); } for (let i = 0; i < 5; i++) rod(k, 'cloth', '#d0a063', [-.13, .06 + i * .18, -.9 + i * .085], [.13, .06 + i * .18, -.9 + i * .085], .013, .013, 5);
  for (const s of [-1, 1]) scutum(k, [s * .21, DECK + .13, .45], .4, { w: .6, col: s < 0 ? '#c0202b' : '#a3141f' }); for (const s of [-1, 1]) scutum(k, [s * .45, DECK + .13, .06], .38, { rot: [0, s * PI / 2, 0], w: .6 }); k.box('cloth', GOLD, [0, .53, .45], [.36, .15, .016], .005); k.box('cloth', '#a3141f', [0, .53, .454], [.33, .12, .014], .004); letters(k, 'SPQR', [0, .53, .466], .07);
  // a horn as tall as a man hangs ready, a bundle of pila, and the banner
  for (let i = 0; i < 4; i++) { rod(k, 'cloth', '#d8b98a', [-.38 + i * .03, DECK + .02, -.34], [-.4 + i * .035, DECK + .6, -.36], .011, .011, 5); rod(k, 'cloth', '#9aa3ad', [-.4 + i * .035, DECK + .6, -.36], [-.405 + i * .036, DECK + .84, -.365], .009, .003, 5); }
  rod(k, 'cloth', '#7a5230', [.4, DECK, -.4], [.4, DECK + 1.18, -.4], .018, .014, 6); return fly(plain(k).mesh(), c, .44, .3, [.4, DECK + .98, -.4]);
}
function mirror(c) { // bronze polished till it throws the sun: a disc between the horns of Hathor, or a dish in a wreath. At night there is a bowl of fire in front of it
  const k = new Kit(), E = c.egy, dish = Array.from({ length: 8 }, (_, i) => [i / 7 * .19, .055 * (i / 7) ** 2]); k.turn('metal', '#ffe3a0', dish, { p: [0, 0, .03], r: [PI / 2, 0, 0], seg: 26 }); k.turn('cloth', '#8a5a34', dish.map(([r, y]) => [r, y - .012]), { p: [0, 0, .025], r: [PI / 2, 0, 0], seg: 22 }); k.ring('cloth', E ? LAPIS : GOLD, [0, 0, .085], .19, .016, { r: [0, 0, 0], seg: 26 });
  if (E) { for (const s of [-1, 1]) { k.tube('cloth', '#fbf0d2', [[s * .03, -.2, .06], [s * .17, -.16, .07], [s * .25, .02, .07], [s * .2, .2, .07]], .03, { sides: 7, taper: .3 }); cobra(k, [s * .09, .22, .07], 1.1); } k.ball('cloth', GOLD, [0, -.21, .07], .035); } else for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -PI / 2 + s * (.25 + i * .3); k.add('cloth', new THREE.SphereGeometry(.024, 6, 5), i % 2 ? '#8fbf4a' : '#6f9a3a', { p: [cos(a) * .205, sin(a) * .205, .09], r: [0, 0, a + s * .5], s: [.5, 1.6, .4] }); }
  for (const s of [-1, 1]) k.tube('cloth', '#8a5a22', [[s * .2, 0, .06], [s * .17, -.18, .03], [0, -.24, .02]], .014, { sides: 5 }); rod(k, 'cloth', '#7a5230', [0, -.5, .02], [0, -.22, .02], .024, .02, 6); k.turn('cloth', '#a8783a', [[.03, 0], [.07, .02], [.085, .06]], { p: [0, -.12, .15], seg: 12 }); k.ball('glow', '#ffb84a', [0, -.03, .15], .05, [1, 1.5, 1], { g: .9 }); k.ball('glow', '#ffe9b0', [0, 0, .06], .085, [1, 1, .3], { g: .9 }); return k.mesh(false);
}
export class Outposts30 extends Outposts97 {
  tower(c) { return c.egy ? brickTower(c) : campTower(c); }
  lamp(c) { return mirror(c); }
  guard(c) { return lean(() => runner(c), .12); }
}

// ---------- What comes out of the sky, and who comes over the dunes ----------
class Bands30 extends Bands {
  men(side) { return this.made[side] ||= Array.from({ length: 4 }, (_, i) => { detail(.6); const k = side > 0 ? tiny(TEAM[1], { arms: i % 2 ? 'sword' : 'spear', hat: i % 2 ? 'wig' : 'nemes', hide: ['black', 'red', 'leopard', 'black'][i], skin: i === 1 ? '#7a4a30' : undefined }) : tiny(TEAM[-1], { arms: i % 2 ? 'sword' : 'spear', hat: i === 1 ? 'crest' : 'galea' }); detail(1); const m = plain(k).mesh(); m.rotation.order = 'YXZ'; m.visible = false; this.air.world.scene.add(m); return m; }); }
}
export class Air30 extends Air97 {
  lift() { super.lift(); return new Bands30(this); }
  stone(s = 1) { const m = (this.rock ||= oilPot(1.7)).clone(); m.scale.setScalar(s); this.world.scene.add(m); return m; }
  shaft() { return quill(true); }
}

// ---------- What is left of them ----------
const lost = (k, c, p, rot) => c.egy ? hideShield(k, p, .4, { rot, hide: 'black' }) : scutum(k, p, .5, { rot });
function engineRuin(c) {
  const k = new Kit(); k.coarse = .3; embers(k, 18, 1.0); for (const [p, r, arc] of [[[.6, .12, .25], [PI / 2 - .3, .2, 0], TAU], [[-.62, .22, -.15], [.25, .7, .2], TAU]]) { k.cyl('cloth', '#4a3423', p, .17, .17, .05, { r: [r[0] - PI / 2 + PI, 0, r[1]], seg: 18 }); k.ring('cloth', '#2a2220', p, .17, .016, { r, seg: 20, arc }); }
  beam(k, [-.3, 0, -.45], [-.12, .72, .1]); beam(k, [.34, 0, -.4], [.16, .5, .05]); beam(k, [-.75, .05, .5], [.45, .3, -.1], .05, '#4a3524'); beam(k, [.1, .1, .55], [.95, .42, .95], .045, '#6b4a2c'); k.box('cloth', '#4a3524', [.05, .16, .1], [.5, .12, .3], .01, { r: [.3, .4, .3] }); for (let i = 0; i < 5; i++) { const a = i * 2.2; k.turn('cloth', '#a8532e', [[.03, 0], [.09, .03], [.1, .09], [.09, .1]], { p: [.3 + cos(a) * .32, .03, .4 + sin(a) * .28], r: [a, i, .6], seg: 9 }); } k.tube('cloth', '#d3b880', [[-.2, .3, .1], [0, .1, .4], [.3, .06, .5], [.5, .05, .3]], .016, { sides: 5 });
  lost(k, c, [-.45, .16, .62], [-1.1, .3, .4]); return plain(k).mesh();
}
function towerRuin(c) {
  const k = new Kit(); k.coarse = .3; embers(k, c.egy ? 8 : 20, 1.0);
  if (c.egy) { // a stump of brick with half a cornice beside it
    for (let r = 0; r < 4; r++) for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { if ((i * 5 + r * 3 + f * 7) % 9 < r * 2) continue; const P = placer([0, 0, 0], [0, f * PI / 2, 0]); k.box('cloth', (i + r + f) % 5 ? BRICK[(i + r) % 4] : '#6b5038', P((i - 1.5) * .22, .04 + r * .11, .42 - r * .015), [.2, .1, .14], .012, { r: [(i % 3 - 1) * .06, f * PI / 2, (r % 2 - .5) * .08] }); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .35 + .6 * Math.sqrt(i / 26); k.box('cloth', i % 4 ? BRICK[i % 4] : '#5c4531', [cos(a) * r, .05 + (i % 3) * .03, sin(a) * r], [.19, .09, .12], .012, { r: [i, i * 1.7, i * .6] }); } for (let i = 0; i < 6; i++) k.box('cloth', [LAPIS, '#d9c9a4', CARN, '#d9c9a4', TURQ, '#d9c9a4'][i], [.62 + i * .02, .14 + (i % 2) * .02, -.3 + i * .068], [.05, .07, .06], .005, { r: [.3, .2, .8] }); eyeOf(k, [-.62, .16, .5], .1, [-1.1, .3, 0], LAPIS); k.cyl('cloth', '#c08a3a', [.2, .15, .72], .11, .11, .018, { r: [.5, 0, .4], seg: 18 }); beam(k, [-.3, .1, -.2], [.1, .62, -.1], .035);
  } else { beam(k, [-.45, 0, -.4], [-.3, .72, -.25], .05); beam(k, [.5, 0, .42], [.62, .5, .2], .05); beam(k, [.4, 0, -.5], [-.35, .55, .15], .05); beam(k, [-.6, .05, .5], [.5, .22, .7], .05, '#5a432e'); for (let i = 0; i < 6; i++) k.box('cloth', i % 2 ? '#5a432e' : '#33281f', [-.35 + i * .14, .24 + (i % 3) * .07, .1 - i * .05], [.12, .045, .95 - (i % 3) * .2], .005, { r: [.25 - i * .09, .4 + i * .23, 0] }); k.box('cloth', '#8a6a2a', [.3, .1, .72], [.36, .15, .016], .005, { r: [-1.2, .2, .1] }); letters(k, 'SPQR', [.3, .125, .735], .06, { rot: [-1.2, .2, .1] }); lost(k, c, [-.5, .2, .62], [-1.0, .2, .5]); }
  k.turn('cloth', '#c9a55a', [[0, 0], [.12, .02], [.19, .06]], { p: [-.5, .16, -.55], r: [.7, 0, .5], seg: 16 }); return plain(k).mesh();
}
export class Ruins30 extends Ruins97 { wrecks(c) { return { gun: engineRuin(c), tower: towerRuin(c) }; } }
