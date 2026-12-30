// Waterloo, 18 June 1815: the French of Napoleon and the British of Wellington. Every piece faces +z and stands on y = 0.
import * as THREE from 'three';
import { Kit, rand, detail } from './kit.js';
import { WW2, OWN, of } from './era.js';
import { MAKE44, SIZE44, TITLE44 } from './figures44.js';
import { MAKE97, SIZE97, TITLE97, TEAM97 } from './figures97.js';
import { MAKE30, SIZE30, TITLE30, TEAM30 } from './figures30.js';
import { MAKE21, SIZE21, TITLE21, TEAM21 } from './figures21.js';
import { TEAM44, WHO44, SIDE44 } from './armies.js';
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB, FLAG } from './engine.js';

export const FR = {
  main: '#2f62cc', deep: '#152a63', trim: '#f4efe2', metal: '#f0b64c', skin: '#ffd2b4', hair: '#3d261b', facing: '#c3212d', cloak: '#7f8794',
  boot: '#2b2220', felt: '#1d1c22', plume: '#d8232f', horse: '#7a4526', horse2: '#5d3119', mane: '#241611', fr: true,
};
export const UK = {
  main: '#cf2a2c', deep: '#5e1014', trim: '#f4efe2', metal: '#cfd5de', skin: '#ffd9bf', hair: '#9a6236', facing: '#26407f', cloak: '#2a3860',
  boot: '#2b2220', felt: '#1d1c22', plume: '#f6f4ee', horse: '#b8bcc2', horse2: '#8f959e', mane: '#e9ebee', fr: false,
};
const WOOD = '#7b4d2b', STEEL = '#c6ccd6', BRONZE = '#a06a2a';

// Without their stands the pieces have both feet on the ground.
let bare = false; export const stands = on => { bare = !on; }, standing = () => !bare;
export function base(k, c, r = .37) {
  if (bare) { k.lift(1, -.083); return; }
  k.turn('glaze', c.base || c.main, [[0, 0], [r, 0], [r + .012, .03], [r - .015, .075], [0, .085]], { sharp: true, seg: 44 }); k.ring('metal', c.metal, [0, .078, 0], r - .03, .016, { seg: 44 });
}

// Gold steps under the two who command: two for the marshal, one for the general.
export function steps(k, c, r, n) {
  if (bare) return base(k, c, r);
  k.lift(1, .055 * n); for (let i = 0; i < n; i++) k.turn('metal', '#d9a441', [[0, .08 + i * .055], [r - .03 - i * .05, .08 + i * .055], [r - .03 - i * .05, .125 + i * .055], [r - .045 - i * .05, .14 + i * .055], [0, .14 + i * .055]], { sharp: true, seg: 40 }); base(k, c, r);
}
// ---------- Flags ----------
// colour(u, v): u runs from the pole (0) to the free end (1), v from bottom to top.
export function flag(k, [x, y, z], w, h, colour, nx = 30, ny = 20) {
  const geo = new THREE.PlaneGeometry(Math.abs(w), h, nx, ny).toNonIndexed(), a = geo.attributes.position, tint = [];
  for (let i = 0; i < a.count; i += 3) {
    const cx = (a.getX(i) + a.getX(i + 1) + a.getX(i + 2)) / 3, cy = (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3, q = colour(Math.abs(cx + w / 2) / Math.abs(w), cy / h + .5);
    tint.push(q, q, q);
  }
  k.add('flag', geo, '#fff', { p: [x + w / 2, y, z], paint: (X, Y, Z, c, i) => c.set(tint[i]) });
}
export const tricolour = u => u < 1 / 3 ? '#2453b8' : u < 2 / 3 ? '#f6f1e4' : '#cc2230';
export function union(u, v) {
  const a = 1.6, x = (u * 2 - 1) * a, y = v * 2 - 1, d = Math.min(Math.abs(x / a - y), Math.abs(x / a + y)) * a / Math.hypot(1, a);
  if (Math.abs(x) < .2 || Math.abs(y) < .2) return '#cc2230';
  if (Math.abs(x) < .35 || Math.abs(y) < .35) return '#f6f1e4';
  return d < .075 ? '#cc2230' : d < .21 ? '#f6f1e4' : '#22407f';
}

// ---------- People ----------
export function head(k, c, y, r, { nose = 1, brow = c.hair, smile = 0, hair = c.hair, whisk = true, z = 0 } = {}) {
  k.ball('cloth', c.skin, [0, y, z], r, [1, 1.06, .97]);
  k.ball('cloth', c.skin, [0, y - r * .62, z + r * .5], r * .42, [1.1, .7, .8]);
  for (const s of [-1, 1]) {
    k.ball('glaze', '#fffdf6', [s * r * .37, y + r * .12, z + r * .84], r * .17, [1, 1.1, .6]);
    k.ball('glaze', '#17100d', [s * r * .36, y + r * .11, z + r * .95], r * .1);
    k.ball('cloth', '#ef9080', [s * r * .58, y - r * .22, z + r * .74], r * .19, [1, .75, .5]);
    k.tube('cloth', brow, [[s * r * .15, y + r * .36, z + r * .97], [s * r * .38, y + r * .47, z + r * .92], [s * r * .62, y + r * .38, z + r * .78]], r * .06, { taper: .6, sides: 7 });
    k.ball('cloth', c.skin, [s * r * .98, y, z], r * .2, [.5, 1, .8]);
    if (whisk) k.ball('cloth', hair, [s * r * .88, y - r * .12, z + r * .24], r * .2, [.6, 1.7, .9]);
  }
  k.tube('cloth', c.skin, [[0, y + r * .22, z + r * .93], [0, y - r * .02, z + r * (1.0 + .16 * nose)], [0, y - r * .2, z + r * .98]], r * .12, { sides: 8 });
  k.tube('glaze', '#8b3c30', [[-r * .26, y - r * (.48 - smile * .08), z + r * .86], [0, y - r * .53, z + r * .95], [r * .26, y - r * (.48 - smile * .08), z + r * .86]], r * .045, { sides: 6 });
  k.ball('cloth', hair, [0, y + r * .12, z - r * .2], r * 1.03, [1, 1, .95]);
}
export function limbArm(k, c, tag, s, to, { coat = c.main, cuff = c.facing, glove, bend = .05, rad = .05, from = [s * .165, .775, 0] } = {}) {
  k.limb(tag, tag && from);
  k.tube('cloth', coat, [from, [(from[0] + to[0]) / 2 + s * bend, (from[1] + to[1]) / 2 - .02, (from[2] + to[2]) / 2 - .02], to], rad, { sides: 12, taper: .85 });
  k.ball('cloth', cuff, to, rad * 1.12); k.ball('cloth', glove || c.skin, [to[0], to[1] - .012, to[2] + .035], rad * .86);
}
function epaulettes(k, colour, y = .8, x = .165) {
  for (const s of [-1, 1]) {
    k.ball('glaze', colour, [s * x, y, 0], .062, [1.05, .42, 1]);
    for (let i = 0; i < 7; i++) { const a = -1.3 + i * .43; k.cyl('glaze', colour, [s * (x + Math.cos(a) * .052), y - .035, Math.sin(a) * .058], .011, .009, .05, { seg: 5 }); }
  }
}
// A standing man with his feet on y = 0: boots, breeches, tailcoat, belts. Hats and arms are added by the caller.
function man(k, c, { breech = c.trim, boots = true, belts = true, plastron = c.fr, belly = 1 } = {}) {
  for (const s of [-1, 1]) {
    k.limb(s < 0 ? 'legL' : 'legR', [s * .075, .42, 0]);
    k.cyl('cloth', breech, [s * .078, .32, 0], .078, .064, .22);
    k.cyl('glaze', c.boot, [s * .078, .135, 0], boots ? .068 : .06, .056, boots ? .27 : .2);
    k.ball('glaze', c.boot, [s * .08, .04, .045], .062, [.92, .62, 1.6]);
    k.box('glaze', '#120e0d', [s * .08, .012, .035], [.1, .024, .19], .01);
  }
  k.limb();
  k.turn('cloth', c.main, [[0, .37], [.142, .375], [.15, .45], [.142, .53], [.166, .68], [.158, .77], [.085, .835], [0, .84]], { s: [1, 1, .9 * belly] });
  // tails, turned back to show the lining
  for (const s of [-1, 1]) {
    k.box('cloth', c.main, [s * .072, .31, -.115], [.13, .32, .035], .014, { r: [.17, 0, s * -.06] });
    k.box('cloth', c.facing, [s * .034, .27, -.142], [.04, .23, .02], .008, { r: [.17, 0, s * .1] });
  }
  if (plastron) { k.box('cloth', c.trim, [0, .66, .125 * belly], [.165, .24, .06], .025, { r: [-.05, 0, 0] }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.ball('metal', c.metal, [s * .062, .59 + i * .052, .158 * belly], .011); } else {
    // white lace across a red coat
    for (let i = 0; i < 6; i++) k.box('cloth', c.trim, [0, .55 + i * .044, .1 + .036 * Math.sin((i + 1) / 7 * Math.PI) * belly + .012], [.17 - i * .006, .014, .045], .005);
    for (let i = 0; i < 6; i++) k.ball('metal', c.metal, [0, .55 + i * .044, .16 * belly], .011);
  }
  if (belts) for (const s of [-1, 1]) for (const f of [1, -1]) k.tube('cloth', c.trim, [[s * .115, .805, f * .06], [s * .03, .67, f * .165 * (f > 0 ? belly : 1)], [-s * .1, .5, f * .13]], .02, { sides: 6 });
  k.cyl('cloth', c.facing, [0, .85, 0], .082, .09, .06); k.cyl('cloth', c.felt, [0, .885, .008], .068, .07, .04);
}
function shako(k, c, y, r) {
  const tall = c.fr ? .235 : .25;
  k.cyl('cloth', c.felt, [0, y + tall / 2, -.008], r * (c.fr ? 1.16 : 1.0), r * 1.04, tall, { seg: 28 });
  k.cyl('glaze', '#0f0e12', [0, y + tall, -.008], r * (c.fr ? 1.19 : 1.0), r * (c.fr ? 1.19 : 1.0), .022, { seg: 28 });
  k.ring('glaze', c.fr ? '#0f0e12' : c.trim, [0, y + .022, -.008], r * 1.05, .014);
  k.add('glaze', new THREE.CylinderGeometry(r * 1.02, r * 1.2, .02, 24, 1, false, -1.2, 2.4), '#0f0e12', { p: [0, y + .004, .035], r: [.18, 0, 0] });
  if (!c.fr) k.add('cloth', new THREE.CylinderGeometry(r * 1.04, r * 1.06, .3, 24, 1, true, -1.15, 2.3), c.felt, { p: [0, y + .15, .002] });
  k.box('metal', c.metal, [0, y + .115, r * (c.fr ? 1.1 : 1.05)], [.085, .1, .02], .012, { r: [c.fr ? .06 : 0, 0, 0] });
  if (c.fr) {
    k.add('metal', new THREE.ConeGeometry(.045, .05, 4), c.metal, { p: [0, y + .18, r * 1.14], r: [0, Math.PI / 4, Math.PI], s: [1.2, 1, .4] });
    for (const s of [-1, 1]) k.tube('cloth', c.trim, [[s * r * 1.12, y + .2, .03], [s * r * .7, y + .1, r * .98], [0, y + .075, r * 1.14]], .012, { sides: 6 });
    k.ball('cloth', c.trim, [0, y + .245, r * .98], .03); k.lumps('cloth', c.plume, [[0, y + .285, r * .95, .036, [1, 1.2, 1]], [0, y + .335, r * .95, .034, [1, 1.3, 1]], [0, y + .38, r * .95, .026, [1, 1.4, 1]]]);
  } else {
    k.tube('cloth', '#d8b45c', [[-r * 1.02, y + .2, .04], [0, y + .085, r * 1.12], [r * 1.02, y + .2, .04]], .011, { sides: 6 });
    k.lumps('cloth', c.plume, [[r * .98, y + .24, .02, .034, [1, 1.3, 1]], [r * .99, y + .3, .02, .033, [1, 1.4, 1]]]); k.lumps('cloth', c.main, [[r * .97, y + .185, .02, .034, [1, 1.2, 1]]]);
  }
  for (const s of [-1, 1]) k.tube('metal', c.metal, [[s * r * 1.03, y + .02, .02], [s * r * .98, y - r * .55, r * .4], [0, y - r * 1.22, r * .66]], .009, { sides: 5 });
}
function bearskin(k, c, y, r) {
  k.ball('cloth', '#241d1c', [0, y + .13, -.012], r * 1.1, [1, 1.42, 1]);
  for (let i = 0; i < 64; i++) {
    const v = rand(-.45, 1), a = rand(0, 6.283), q = Math.sqrt(Math.max(0, 1 - v * v)) * r * 1.12, z = Math.sin(a) * q;
    if (z > r * .6 && v < -.15) continue;
    k.add('cloth', new THREE.SphereGeometry(.028, 5, 4), rand() < .3 ? '#40322e' : '#1f1918', { p: [Math.cos(a) * q, y + .13 + v * r * 1.56, z - .012], s: [.9, 1.8, .9] });
  }
  k.box('metal', c.metal, [0, y + .06, r * 1.07], [.13, .085, .02], .02, { r: [-.12, 0, 0] });
  k.lumps('cloth', c.plume, [[-r * 1.05, y + .1, .02, .036, [1, 1.3, 1]], [-r * 1.12, y + .18, .01, .038, [1, 1.4, 1]], [-r * 1.1, y + .27, 0, .034, [1, 1.4, 1]], [-r * 1.02, y + .34, -.01, .026, [1, 1.5, 1]]]);
}
// The two-cornered hat. Napoleon wore his side to side, everyone else front to back.
function bicorne(k, c, y, r, across) {
  const turn = across ? 0 : Math.PI / 2, put = (x, h, z) => across ? [x, y + h, z] : [z, y + h, -x];
  for (const s of [1, -1]) {
    const w = r * 2.05, tall = r * (s > 0 ? 1.18 : 1.34), brim = new THREE.Shape();
    brim.moveTo(-w, -r * .12); brim.quadraticCurveTo(-w * .55, r * .1, 0, r * .04); brim.quadraticCurveTo(w * .55, r * .1, w, -r * .12);
    brim.quadraticCurveTo(w * .86, r * .38, w * .42, tall * .92); brim.quadraticCurveTo(0, tall * 1.18, -w * .42, tall * .92); brim.quadraticCurveTo(-w * .86, r * .38, -w, -r * .12);
    const geo = new THREE.ExtrudeGeometry(brim, { depth: .014, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 14 }), a = geo.attributes.position;
    // Curve each brim round the head so the two meet at the points.
    for (let i = 0; i < a.count; i++) { const t = a.getX(i) / w; a.setZ(i, a.getZ(i) + s * r * .92 * (1 - t * t)); }
    geo.computeVertexNormals(); k.add('cloth', geo, c.felt, { p: [0, y, 0], r: [0, turn, 0] });
  }
  k.ball('cloth', c.felt, [0, y + r * .16, 0], r * 1.02, [1, .85, 1]);
  const [cx, cy, cz] = across ? put(-r * .62, r * .62, r * .86) : put(0, 0, 0);
  if (across) { (c.fr ? ['#c3212d', '#f4efe2', '#2f62cc'] : ['#c9ced8', '#0e0e12', '#0e0e12']).forEach((q, i) => k.cyl('cloth', q, [cx, cy, cz + i * .008], .044 - i * .013, .044 - i * .013, .012, { r: [Math.PI / 2, 0, 0] })); k.tube('metal', c.metal, [[cx, cy + .02, cz + .02], [cx + .012, cy - .05, cz + .028], [cx + .02, cy - .1, cz + .024]], .008, { sides: 5 }); }
  else for (const s of [-1, 1]) { k.cyl('cloth', '#0e0e12', [s * r * .92, y + r * .5, r * .2], .042, .042, .014, { r: [0, 0, Math.PI / 2] }); k.tube('metal', '#e2b657', [[s * r * .96, y + r * .52, r * .2], [s * r * .99, y + r * .2, r * .24], [s * r * .97, y, r * .26]], .009, { sides: 5 }); }
}
// A cloak hung from the shoulders, open at the front.
export function cloak(k, colour, pts, { gap = .8, lining, seg = 40 } = {}) {
  const dark = new THREE.Color(colour).multiplyScalar(.5), curve = new THREE.SplineCurve(pts.map(q => new THREE.Vector2(...q))).getPoints(10), top = pts[pts.length - 1][1];
  const fold = (x, y, z, c) => { const w = Math.sin(Math.atan2(z, x) * 9); c.lerp(dark, Math.max(0, w) * .7 * Math.min(1, (top - y) * 1.8)); };
  k.add('cloth', new THREE.LatheGeometry(curve, seg, gap, Math.PI * 2 - gap * 2), colour, { paint: fold });
  if (lining) { const inner = curve.map(q => new THREE.Vector2(q.x * .985, q.y)).reverse(); k.add('cloth', new THREE.LatheGeometry(inner, seg, gap, Math.PI * 2 - gap * 2), lining); }
  for (const s of [-1, 1]) k.tube('cloth', lining || colour, pts.map(([r, y]) => [s * Math.sin(gap) * r, y, Math.cos(gap) * r]), .016, { sides: 6 });
}

// ---------- The commanders ----------
function napoleon(c) {
  const k = new Kit(); man(k, c, { belts: false, belly: 1.18 });
  k.box('cloth', c.trim, [0, .5, .135], [.17, .16, .09], .04);
  k.tube('cloth', '#c3212d', [[-.12, .8, .1], [0, .68, .205], [.12, .5, .15]], .02, { sides: 6 });
  k.ball('metal', c.metal, [.088, .69, .19], .028, [1, 1, .4]); k.ball('glaze', c.trim, [.088, .69, .2], .015, [1, 1, .5]);
  epaulettes(k, c.metal);
  limbArm(k, c, 'armL', -1, [-.03, .615, .2], { bend: .12 }); // the hand in the waistcoat
  limbArm(k, c, 'staff', 1, [.25, .55, .15]);
  k.cyl('metal', c.metal, [.262, .55, .27], .03, .036, .14, { r: [Math.PI / 2 - .15, 0, 0] }); k.cyl('glaze', '#4a2417', [.262, .53, .17], .026, .026, .12, { r: [Math.PI / 2 - .15, 0, 0] });
  k.limb('sack', [0, .8, -.06]);
  cloak(k, c.cloak, [[.285, .1], [.27, .25], [.245, .45], [.235, .62], [.215, .75], [.14, .83], [.085, .87]], { gap: 1.05, lining: '#5b626e' });
  k.fluff('#8d95a2', .855, .11, .034, 11); k.limb();
  k.limb('head', [0, .88, 0]); head(k, c, 1.01, .135, { nose: .7, whisk: false });
  k.tube('cloth', c.hair, [[-.05, 1.12, .1], [-.005, 1.09, .13], [.03, 1.085, .13]], .02, { taper: .3, sides: 6 });
  bicorne(k, c, 1.105, .142, true); k.limb();
  k.lift(1.06, .085); steps(k, c, .4, 2); return k;
}
function wellington(c) {
  const k = new Kit(); man(k, c, { belts: false });
  k.tube('cloth', c.facing, [[-.12, .8, .1], [0, .67, .18], [.12, .5, .13]], .024, { sides: 6 });
  k.ring('glaze', '#e2b657', [0, .5, 0], .148, .02, { s: [1, .92, 1.4] });
  k.add('metal', new THREE.OctahedronGeometry(.036), '#f4f6fa', { p: [.088, .7, .155], s: [1, 1, .3] });
  epaulettes(k, '#e2b657');
  k.cyl('cloth', c.trim, [0, .885, .01], .076, .084, .06);
  limbArm(k, c, 'armL', -1, [-.25, .56, .13]);
  k.tube('metal', STEEL, [[-.25, .52, .16], [-.27, .3, .2], [-.27, .06, .26]], .014, { taper: .5, sides: 6 }); k.ring('metal', '#e2b657', [-.25, .535, .165], .036, .009);
  limbArm(k, c, 'staff', 1, [.2, .7, .24], { bend: .13 }); // looking out for the Prussians
  k.cyl('metal', '#e2b657', [.2, .735, .345], .034, .027, .17, { r: [Math.PI / 2 - .2, 0, 0] }); k.cyl('glaze', '#4a2417', [.2, .71, .235], .025, .025, .1, { r: [Math.PI / 2 - .2, 0, 0] });
  k.limb('sack', [0, .8, -.06]);
  cloak(k, c.cloak, [[.3, .1], [.28, .25], [.25, .45], [.235, .62], [.21, .75], [.14, .83], [.085, .87]], { gap: 1.15, lining: '#8d2024' }); k.limb();
  k.limb('head', [0, .88, 0]); head(k, c, 1.02, .13, { nose: 2.5, hair: '#6d5a4c', brow: '#4b3b30' });
  bicorne(k, c, 1.11, .138, false); k.limb();
  k.lift(1.06, .085); steps(k, c, .4, 2); return k;
}

// ---------- The spy: a lady at the Duchess's ball who hears a great deal ----------
function spy(team) {
  const c = { ...team, base: team.main, main: team.fr ? '#34245c' : '#4a1636', deep: '#150d1c' };
  const k = new Kit(), fr = c.fr, ivory = '#f7eedb', gold = fr ? c.metal : '#e2b657', cream = new THREE.Color('#cdbb9b');
  // a high-waisted Empire gown
  k.turn('cloth', ivory, [[.27, .0], [.275, .05], [.225, .3], [.175, .52], [.135, .68], [.125, .73]], { seg: 60, paint: (x, y, z, col) => col.lerp(cream, Math.max(0, Math.sin(Math.atan2(z, x) * 14)) * .8 * Math.min(1, (.8 - y) * 1.3)) });
  k.ring('metal', gold, [0, .06, 0], .277, .014); k.ring('metal', gold, [0, .115, 0], .266, .008);
  // bees for the Empress, laurels for the Duchess
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5; i++) { const y = .19 + row * .115, r = .262 - (y - .1) * .24, a = Math.PI / 2 + (i - 2 + row % 2 / 2) * .27; k.ball('metal', gold, [Math.cos(a) * r, y, Math.sin(a) * r], .014, [1, 1.4, .6]); }
  k.ball('cloth', ivory, [0, .77, .03], .118, [1.05, .72, .95]); k.ring('glaze', c.main, [0, .725, .01], .128, .02); k.box('metal', gold, [0, .725, .137], [.05, .045, .02], .01);
  k.ball('cloth', c.skin, [0, .84, .01], .095, [1.15, .5, .85]); k.cyl('cloth', c.skin, [0, .9, 0], .042, .05, .1);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (i + .5) / 9; k.ball('glaze', fr ? '#fffaf0' : '#8fd3e8', [Math.cos(a) * .062, .872 - Math.sin(a) * .012, .012 + Math.sin(a) * .058], .013); }
  for (const s of [-1, 1]) {
    k.lumps('cloth', c.main, [[s * .135, .83, 0, .062, [1, .9, 1]]]); k.ring('metal', gold, [s * .15, .795, .005], .042, .008, { r: [Math.PI / 2, s * .6, 0] });
    if (s > 0) k.limb('staff', [.15, .8, 0]);
    k.tube('cloth', c.skin, [[s * .15, .8, 0], [s * .215, .69, .05]], .032, { sides: 9 });
  }
  k.limb();
  k.tube('cloth', ivory, [[-.215, .69, .05], [-.2, .62, .12], [-.075, .615, .185]], .033, { sides: 9 }); k.ball('cloth', ivory, [-.06, .615, .19], .036);
  k.limb('staff'); k.tube('cloth', ivory, [[.215, .69, .05], [.215, .63, .13], [.13, .66, .21]], .033, { sides: 9 }); k.ball('cloth', ivory, [.12, .665, .218], .036);
  // an open fan
  for (let i = 0; i < 9; i++) { const a = -1 + i * .25; k.box('glaze', i % 2 ? gold : c.main, [.12 + Math.sin(a) * .075, .69 + Math.cos(a) * .075, .245 + i * .001], [.03, .14, .008], .003, { r: [0, 0, -a] }); }
  k.limb();
  // the court mantle: this is what shows the side from behind
  cloak(k, c.main, [[.36, -.0], [.345, .06], [.285, .28], [.235, .5], [.2, .66], [.165, .78], [.12, .825]], { gap: .78, lining: c.deep, seg: 60 });
  for (let i = 0; i <= 26; i++) { const a = .78 + (Math.PI * 2 - 1.56) * i / 26; k.lumps('cloth', '#fbf7ee', [[Math.sin(a) * .355, .035, Math.cos(a) * .355, .04, [1, .9, 1]]]); if (i % 3 === 1) k.ball('cloth', '#221a1a', [Math.sin(a) * .392, .045, Math.cos(a) * .392], .01, [1, 1.8, 1]); }
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const y = .16 + row * .16, r = .318 - row * .046, a = Math.PI + (i - 4 + row % 2 / 2) * .48; k.ball('metal', gold, [Math.sin(a) * r, y, Math.cos(a) * r], .015, [1, 1.4, 1]); }
  // head: curls, and a tiara or ostrich feathers
  k.limb('head', [0, .88, 0]); head(k, c, 1.02, .122, { nose: .3, smile: 2.6, whisk: false });
  const hair = fr ? c.hair : '#b97c3f'; k.ball('cloth', hair, [0, 1.055, -.025], .128, [1.02, 1, .98]);
  for (const s of [-1, 1]) k.lumps('cloth', hair, [[s * .1, 1.075, .065, .034], [s * .115, 1.03, .05, .027], [s * .062, 1.115, .082, .036], [s * .118, .985, .035, .022]]); k.lumps('cloth', hair, [[0, 1.125, .088, .032], [0, 1.15, -.1, .075], [.02, 1.2, -.12, .05]]);
  // a mask, and the hood of her cloak
  for (const s of [-1, 1]) k.ball('glaze', '#0f0a14', [s * .046, 1.036, .098], .046, [1.25, .72, .55]); k.ball('metal', gold, [0, 1.05, .128], .012);
  for (const s of [-1, 1]) k.ball('glaze', '#fffdf6', [s * .045, 1.037, .121], .014, [1.3, .8, .5]);
  k.add('cloth', new THREE.SphereGeometry(.17, 18, 12, 0, 6.3, 0, 1.9), c.main, { p: [0, 1.075, -.045], r: [-.42, 0, 0], s: [1, 1.08, 1.02] }); k.tube('cloth', c.deep, [[-.15, .94, .02], [-.155, 1.1, .055], [0, 1.24, .06], [.155, 1.1, .055], [.15, .94, .02]], .02, { sides: 6, len: 22 });
  k.limb(); k.lift(1.06, .085); base(k, c, .37); return k;
}

// ---------- Cavalry ----------
export function rider(c, bare) {
  const k = new Kit(), leg = (x, z, pts) => {
    k.limb((z > 0 ? 'fore' : 'hind') + (x < 0 ? 'L' : 'R'), [x, .46, z]);
    k.tube('cloth', c.horse, pts.map(([y, dz]) => [x, y, z + dz]), .052, { taper: .62, sides: 10 });
    const [y, dz] = pts[pts.length - 1]; k.cyl('glaze', '#241a17', [x, y + .008, z + dz], .035, .045, .055); k.ball('cloth', c.fr ? c.horse2 : '#e4e6e9', [x, y + .07, z + dz], .04, [1, .9, 1]); k.limb();
  };
  leg(-.09, -.24, [[.44, 0], [.23, -.06], [.03, -.03]]); leg(.09, -.24, [[.44, 0], [.23, -.03], [.03, .02]]);
  leg(-.09, .19, [[.44, 0], [.22, .02], [.03, 0]]); leg(.09, .19, [[.44, 0], [.4, .16], [.24, .14]]);
  k.ball('cloth', c.horse, [0, .51, -.03], .172, [.95, .98, 1.72]); k.ball('cloth', c.horse, [0, .54, -.22], .16, [1, 1, .95]); k.ball('cloth', c.horse, [0, .53, .19], .15, [.95, 1.05, .9]);
  k.limb('neck', [0, .62, .2]); k.tube('cloth', c.horse, [[0, .55, .19], [0, .76, .32], [0, .93, .39]], .118, { taper: .62, sides: 14 });
  // head, ears, bridle
  k.tube('cloth', c.horse, [[0, .945, .345], [0, .92, .44], [0, .82, .53], [0, .775, .56]], .088, { taper: .68, sides: 12 }); k.ball('cloth', c.horse2, [0, .775, .56], .062, [1, .9, 1]); k.ball('cloth', c.horse, [0, .945, .36], .09);
  if (c.fr) k.box('cloth', '#f2e7d6', [0, .925, .502], [.032, .15, .02], .01, { r: [.72, 0, 0] });
  for (const s of [-1, 1]) {
    k.ball('glaze', '#140d0a', [s * .074, .935, .43], .02); k.ball('glaze', '#2b1a15', [s * .03, .785, .612], .011);
    k.add('cloth', new THREE.ConeGeometry(.03, .1, 8), c.horse, { p: [s * .05, 1.05, .335], r: [.1, 0, -s * .22], s: [1, 1, .6] });
    k.tube('glaze', '#3a1c14', [[s * .062, .79, .53], [s * .15, .8, .3], [s * .085, .82, .1]], .011, { sides: 5 });
  }
  k.ring('glaze', '#3a1c14', [0, .835, .515], .072, .012, { r: [.9, 0, 0] }); k.ring('metal', c.metal, [0, .985, .37], .08, .01, { r: [.3, 0, 0] });
  for (let i = 0; i < 8; i++) { const t = i / 7; k.lumps('cloth', c.mane, [[Math.sin(i * 2) * .012, 1.05 - t * .36, .325 - t * .19 - Math.sin(t * 3) * .02, .05 - t * .006, [.75, 1.15, .95]]]); } k.lumps('cloth', c.mane, [[0, 1.02, .425, .034, [.8, 1.3, .8]]]);
  k.limb(); k.limb('tail', [0, .62, -.36]).tube('cloth', c.mane, [[0, .62, -.36], [0, .65, -.45], [0, .5, -.51], [0, .28, -.5]], .05, { taper: .55, sides: 9 }).limb();
  // saddle cloth
  k.add('cloth', new THREE.CylinderGeometry(.182, .2, .34, 28, 1, true, 0, Math.PI), c.main, { p: [0, .52, -.06], r: [Math.PI / 2, -Math.PI / 2, 0] });
  for (const z of [-.225, .105]) k.ring('metal', c.metal, [0, .52, z], .194, .012, { r: [0, 0, 0], arc: Math.PI });
  k.box('cloth', c.trim, [0, .7, -.04], [.2, .06, .22], .03); k.cyl('cloth', c.cloak, [0, .73, -.2], .045, .045, .26, { r: [0, 0, Math.PI / 2] });
  // the rider
  for (const s of [-1, 1]) {
    k.tube('cloth', c.trim, [[s * .06, .73, -.03], [s * .185, .68, .06], [s * .2, .54, .06]], .056, { sides: 10, taper: .85 });
    k.cyl('glaze', c.boot, [s * .202, .45, .055], .05, .042, .2); k.ball('glaze', c.boot, [s * .204, .355, .095], .045, [.9, .7, 1.6]); k.ring('metal', STEEL, [s * .204, .345, .085], .045, .008, { r: [0, 0, 0] });
  }
  k.turn(c.fr ? 'metal' : 'cloth', c.fr ? STEEL : c.main, [[0, .72], [.105, .725], [.1, .79], [.132, .91], [.12, .985], [.055, 1.02]], { s: [1, 1, .9] });
  if (c.fr) { k.ring('metal', c.metal, [0, .745, 0], .104, .012, { s: [1, .9, 1] }); for (const s of [-1, 1]) k.tube('glaze', '#b0252d', [[s * .1, .995, -.05], [s * .1, 1.0, .05], [s * .085, .93, .11]], .016, { sides: 6 }); }
  else { for (const f of [1, -1]) k.tube('cloth', c.trim, [[.1, .99, f * .05], [0, .87, f * .128], [-.09, .75, f * .09]], .02, { sides: 6 }); for (let i = 0; i < 4; i++) k.box('cloth', '#e2b657', [0, .8 + i * .044, .112], [.1, .013, .02], .004); }
  epaulettes(k, c.fr ? '#d8232f' : '#e2b657', .985, .13);
  limbArm(k, c, 'armL', -1, [-.09, .8, .2], { from: [-.13, .96, 0], rad: .042, glove: c.trim }); limbArm(k, c, 'sabre', 1, [.25, 1.0, .12], { from: [.13, .96, 0], rad: .042, glove: c.trim, bend: .06 });
  k.tube('metal', '#e9eef5', [[.255, 1.01, .16], [.29, 1.2, .17], [.3, 1.42, .06]], .02, { taper: .35, sides: 6 }); k.ring('metal', c.metal, [.255, 1.02, .162], .035, .009, { r: [1.2, 0, 0] }); k.limb();
  k.cyl('cloth', c.facing, [0, 1.03, 0], .06, .068, .04); k.limb('head', [0, 1.05, 0]); head(k, c, 1.135, .105);
  if (c.fr) { // steel helmet with a horsehair crest
    k.add('metal', new THREE.SphereGeometry(.121, 22, 12, 0, 6.3, 0, 1.75), STEEL, { p: [0, 1.165, -.008], s: [1, 1.12, 1.05] }); k.ring('cloth', '#3a2a22', [0, 1.18, -.005], .122, .024, { s: [1, 1.05, 1.2] });
    k.add('glaze', new THREE.CylinderGeometry(.115, .14, .016, 20, 1, false, -1.1, 2.2), '#15131a', { p: [0, 1.185, .03], r: [.2, 0, 0] });
    k.tube('metal', c.metal, [[0, 1.245, .115], [0, 1.325, .04], [0, 1.31, -.08], [0, 1.22, -.13]], .024, { sides: 8 });
    k.lumps('cloth', '#1c1413', [[0, 1.35, .06, .034], [0, 1.365, 0, .036], [0, 1.35, -.07, .036], [0, 1.27, -.145, .036]]); k.tube('cloth', '#1c1413', [[0, 1.3, -.12], [0, 1.14, -.19], [0, .97, -.17]], .036, { taper: .5, sides: 8 });
    k.lumps('cloth', c.plume, [[-.125, 1.24, .01, .026, [1, 1.4, 1]], [-.13, 1.31, 0, .026, [1, 1.5, 1]], [-.125, 1.38, -.01, .02, [1, 1.6, 1]]]);
  } else bearskin(k, c, 1.19, .105);
  k.limb();
  if (!bare) { k.lift(1, .085); base(k, c); }
  return k;
}

// ---------- Artillery ----------
export function cannon(c, bare) {
  const k = new Kit(), AX = .3, spoke = 10;
  // wheels
  k.limb('wheels', [0, AX, 0]);
  for (const s of [-1, 1]) {
    const x = s * .235; k.ring('cloth', c.fr ? '#4a6db8' : '#a8474a', [x, AX, 0], .255, .03, { r: [0, Math.PI / 2, 0], seg: 36 }); k.ring('metal', '#6b6f78', [x, AX, 0], .284, .012, { r: [0, Math.PI / 2, 0], seg: 36 });
    for (let i = 0; i < spoke; i++) { const a = i / spoke * Math.PI * 2; k.cyl('cloth', c.fr ? '#4a6db8' : '#a8474a', [x, AX + Math.cos(a) * .13, Math.sin(a) * .13], .014, .019, .24, { r: [a, 0, 0], seg: 7 }); }
    k.cyl('metal', c.metal, [x, AX, 0], .05, .05, .1, { r: [0, 0, Math.PI / 2] });
  }
  k.limb();
  k.cyl('metal', '#6b6f78', [0, AX, 0], .024, .024, .46, { r: [0, 0, Math.PI / 2] });
  // carriage: two cheeks running back to the ground
  for (const s of [-1, 1]) {
    const side = new THREE.Shape([[-.36, .0], [-.33, .07], [.0, .36], [.17, .38], [.18, .28], [.06, .22], [-.27, -.0]].map(q => new THREE.Vector2(...q)));
    k.add('glaze', new THREE.ExtrudeGeometry(side, { depth: .05, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }), c.main, { p: [s * .085 + .025, .05, -.02], r: [0, -Math.PI / 2, 0] });
    for (const [y, z] of [[.36, .1], [.27, -.07], [.15, -.21]]) k.ball('metal', c.metal, [s * .122, y + .02, z], .015);
  }
  k.box('metal', '#6b6f78', [0, .085, -.355], [.22, .05, .07], .012); k.ring('metal', c.metal, [0, .09, -.41], .036, .01, { r: [Math.PI / 2, 0, 0] });
  // barrel, muzzle up a little
  const tilt = Math.PI / 2 - .13, bore = [[0, -.3], [.03, -.3], [.034, -.265], [.095, -.25], [.1, -.2], [.092, -.19], [.09, -.02], [.097, 0], [.084, .02], [.074, .28], [.08, .3], [.07, .32], [.068, .37], [.092, .42], [.09, .45], [.05, .455], [.048, .38], [0, .38]];
  k.limb('barrel', [0, .47, .04]); k.turn('metal', BRONZE, bore, { sharp: true, seg: 30, p: [0, .475, .03], r: [tilt, 0, 0], paint: (x, y, z, col) => { if (y > .37 && Math.hypot(x, z) < .049) col.set('#120c08'); } });
  for (const s of [-1, 1]) { k.cyl('metal', BRONZE, [s * .1, .47, .04], .028, .028, .07, { r: [0, 0, Math.PI / 2] }); k.add('metal', new THREE.TorusGeometry(.028, .009, 6, 14), BRONZE, { p: [s * .035, .575, .0], r: [0, 0, 0] }); }
  k.limb();
  if (!bare) {
    k.cyl('cloth', WOOD, [.0, .42, -.2], .034, .034, .05, { r: [0, 0, Math.PI / 2] });
    for (const [x, y, z] of [[-.09, 0, .27], [.0, 0, .3], [.09, 0, .27], [-.045, .075, .285], [.045, .075, .285]]) k.ball('glaze', '#2a2c33', [x, .047 + y, z], .047);
    k.lift(1.12, .085); base(k, c, .385);
  }
  return k;
}

// A drummer boy with his drum slung in front, or (lead) the drum major with his mace. British drummers wore their colours the other way round.
export function drummer(c, lead) {
  const k = new Kit(), coat = c.fr ? c : { ...c, main: c.facing, facing: c.main }; man(k, coat, { boots: lead, belts: !lead }); epaulettes(k, lead ? c.metal : c.facing);
  if (lead) {
    limbArm(k, coat, 'armL', -1, [-.25, .47, .04]); limbArm(k, coat, 'staff', 1, [.24, .56, .16]); k.limb('mace', [.24, .56, .2]);
    k.cyl('glaze', WOOD, [.24, .62, .2], .017, .012, 1.05); k.ball('metal', c.metal, [.24, 1.18, .2], .062, [1, 1.25, 1]); k.ring('metal', c.metal, [.24, 1.08, .2], .026, .012);
    k.tube('cloth', c.main, [[.265, 1.06, .2], [.215, .9, .215], [.265, .74, .2], [.225, .58, .21]], .011, { sides: 6 }); k.tube('cloth', c.trim, [[.215, 1.06, .2], [.265, .9, .215], [.215, .74, .2], [.255, .58, .21]], .011, { sides: 6 });
  } else {
    // the drum: painted shell, white hoops and zigzag ropes
    const [x, y, z] = [0, .485, .3], r = .17, h = .23; k.cyl('glaze', c.main, [x, y, z], r, r, h, { seg: 28 }); k.cyl('cloth', '#f3ead6', [x, y + h / 2 + .012, z], r * .97, r * .97, .012, { seg: 28 });
    for (const s of [-1, 1]) k.cyl('glaze', c.fr ? '#c3212d' : c.trim, [x, y + s * h * .47, z], r * 1.06, r * 1.06, .042, { seg: 28 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = a + .314, q = r * 1.05, w = h * .4, at = (t, v) => [x + Math.cos(t) * q, y + v, z + Math.sin(t) * q]; k.tube('cloth', '#f3ead6', [at(a, w), at((a + b) / 2, 0), at(b, -w)], .008, { sides: 5, len: 3 }); k.tube('cloth', '#f3ead6', [at(b, -w), at(b + .157, 0), at(b + .314, w)], .008, { sides: 5, len: 3 }); }
    k.box('metal', c.metal, [x, y, z + r], [.085, .1, .02], .012);
    k.tube('cloth', c.trim, [[.13, .82, .05], [.05, .72, .16], [-.1, .6, .2]], .02, { sides: 7 });
    for (const [tag, s] of [['armL', -1], ['armR', 1]]) { limbArm(k, coat, tag, s, [s * .19, .665, .17], { bend: .08 }); k.tube('glaze', '#e0b77c', [[s * .2, .665, .17], [s * .06, .628, .33]], .013, { sides: 7 }); k.ball('glaze', '#e0b77c', [s * .055, .626, .335], .02); }
  }
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .13, { hair: c.fr ? '#4a2d1d' : '#a8672f', whisk: lead }); if (lead) bearskin(k, c, 1.075, .13); else shako(k, c, 1.075, .13); k.limb(); return k;
}


// ---------- Officers and men ----------
function blade(k, [x, y, z], [dx, dy, dz], c) { // a sabre held at the hilt
  k.tube('metal', '#e9eef5', [[x, y, z], [x + dx * .5, y + dy * .52, z + dz * .5 + .02], [x + dx, y + dy, z + dz]], .02, { taper: .35, sides: 6 }); k.ring('metal', c.metal, [x, y, z], .038, .01, { r: [Math.PI / 2 - Math.atan2(dz, dy) + Math.PI / 2, 0, 0] });
}
const sash = (k, colour) => { k.ring('glaze', colour, [0, .5, 0], .148, .022, { s: [1, .92, 1.4] }); k.tube('glaze', colour, [[-.12, .5, .08], [-.15, .4, .1], [-.14, .3, .12]], .022, { sides: 6, taper: .8 }); };
const scabbard = k => k.tube('metal', STEEL, [[-.17, .48, -.02], [-.21, .3, -.12], [-.22, .12, -.22]], .018, { sides: 6, taper: .6 });
const beard = (k, col, y) => k.lumps('cloth', col, [[0, y - .1, .1, .06, [1.2, 1, .8]], [-.06, y - .06, .09, .045], [.06, y - .06, .09, .045], [0, y - .17, .1, .045, [1, 1.3, .8]]]);
function general(c) {
  const k = new Kit(); man(k, c, { belts: false }); epaulettes(k, '#f0b64c'); sash(k, c.fr ? '#f0b64c' : '#7a1220'); scabbard(k); k.tube('cloth', c.facing, [[-.12, .8, .1], [0, .68, .18], [.12, .52, .14]], .022, { sides: 6 });
  limbArm(k, c, 'armL', -1, [-.23, .53, .1], { bend: .14, glove: c.trim }); limbArm(k, c, 'staff', 1, [.3, .98, .12], { bend: .08, glove: c.trim }); blade(k, [.3, 1.0, .15], [.03, .46, .1], c);
  k.limb('sack', [0, .8, -.06]); cloak(k, '#f6f0e2', [[.33, .1], [.3, .25], [.255, .45], [.235, .62], [.21, .75], [.14, .83], [.085, .87]], { gap: 1.2, lining: c.facing }); k.fluff('#f0b64c', .85, .115, .03, 11); k.limb();
  k.limb('head', [0, .88, 0]); head(k, c, 1.02, .132, { nose: 1.1, hair: c.fr ? '#c2551f' : '#5a4336', brow: c.fr ? '#a8451a' : '#4b3b30' }); bicorne(k, c, 1.11, .138, false);
  for (let i = 0; i < 9; i++) { const t = i / 8; k.lumps('cloth', '#fbf7ee', [[0, 1.13 + Math.sin(t * Math.PI) * .16, .27 - t * .54, .034, [1, 1, 1.1]]]); } k.limb(); k.lift(1.03, .085); steps(k, c, .385, 1); return k;
}
function major(c) { // the staff officer, always at his map table
  const k = new Kit(); man(k, c, { belts: false }); epaulettes(k, c.metal); sash(k, '#f0b64c'); scabbard(k);
  limbArm(k, c, 'armL', -1, [-.17, .6, .24], { bend: .1, glove: c.trim }); limbArm(k, c, 'staff', 1, [.28, .74, .14], { glove: c.trim }); blade(k, [.28, .76, .16], [.04, .48, -.02], c);
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .13, { hair: '#d9d2c4', brow: '#b9b0a0' }); bicorne(k, { ...c, felt: c.deep }, 1.09, .136, true); for (const x of [-1, 1]) k.ring('metal', '#f0b64c', [x * .05, 1.015, .135], .036, .008, { r: [0, 0, 0] }); k.limb(); // spectacles
  k.box('glaze', '#6b3f22', [0, .43, .3], [.5, .035, .32], .01); for (const x of [-1, 1]) for (const z of [-1, 1]) k.tube('glaze', '#5a3319', [[x * .2, .42, .3 + z * .11], [-x * .17, .02, .3 + z * .11]], .017, { sides: 6 });
  k.box('cloth', '#f4e6bf', [0, .455, .3], [.44, .012, .27], .004, { r: [0, .04, 0] }); k.tube('cloth', '#2f7fb8', [[-.2, .466, .24], [-.06, .466, .33], [.08, .466, .27], [.2, .466, .36]], .011, { sides: 5 }); k.tube('cloth', '#c3212d', [[-.14, .466, .4], [0, .466, .26], [.13, .466, .22]], .01, { sides: 5 }); for (const [x, z, q] of [[-.13, .24, '#2f62cc'], [.12, .37, '#cf2a2c'], [.02, .38, '#cf2a2c']]) k.box('cloth', q, [x, .475, z], [.045, .03, .045], .005);
  k.cyl('cloth', '#f4e6bf', [0, .478, .175], .022, .022, .44, { r: [0, 0, Math.PI / 2] }); k.lift(.95, .085); base(k, c, .39); return k;
}
function captain(c0) { // the tall bearskin and the white coat of the Guard
  const c = { ...c0, main: '#f3ecdc', trim: c0.main, facing: c0.main }, k = new Kit(); man(k, c, { breech: '#f3ecdc' }); epaulettes(k, '#d8232f'); sash(k, c0.main); scabbard(k);
  limbArm(k, c, 'armL', -1, [-.25, .5, -.04], { glove: c0.main }); limbArm(k, c, 'staff', 1, [.26, .78, .18], { glove: c0.main }); blade(k, [.26, .8, .2], [.05, .5, .12], c);
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .128, { hair: '#2c1d15' }); bearskin(k, { ...c, plume: c0.fr ? '#e0262f' : '#fbf7ee' }, 1.08, .148); k.tube('cloth', '#2c1d15', [[-.075, .948, .112], [0, .966, .136], [.075, .948, .112]], .024, { taper: .8, sides: 6 }); k.limb(); k.lift(.95, .085); base(k, c0, .36); return k;
}
function lieutenant(c0) { // a hussar in yellow, pelisse over one shoulder and pistol out
  const c = { ...c0, main: '#eab02e', trim: '#fff6de', facing: c0.main }, k = new Kit(); man(k, c, { breech: c0.main, belts: false, plastron: false }); sash(k, c0.main); scabbard(k);
  for (let i = 0; i < 5; i++) k.tube('cloth', '#fff6de', [[-.12 + i * .004, .565 + i * .05, .11], [0, .555 + i * .05, .172], [.12 - i * .004, .565 + i * .05, .11]], .011, { sides: 5 });
  k.limb('sack', [-.16, .8, -.04]); k.ball('cloth', c0.main, [-.23, .64, -.07], .15, [.62, 1.35, .95]); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 1.5 - 1.9; k.ball('cloth', '#fbf4e4', [-.25 + Math.cos(a) * .03, .64 + Math.sin(a) * .19, -.07 + Math.cos(a) * .13], .035); } k.limb();
  limbArm(k, c, 'armL', -1, [-.24, .5, .08], { glove: c.trim }); limbArm(k, c, 'staff', 1, [.2, .75, .28], { bend: .08, glove: c.trim }); // a pistol, held out
  k.cyl('metal', '#c4cad4', [.2, .79, .45], .026, .03, .28, { r: [Math.PI / 2, 0, 0] }); k.box('glaze', '#6b3f22', [.2, .77, .34], [.05, .06, .17], .014); k.box('glaze', '#6b3f22', [.2, .73, .265], [.045, .13, .06], .016, { r: [-.4, 0, 0] });
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .128, { hair: '#6b4022', smile: 1.5, whisk: false }); // the fur busby, with its bag and a tall plume
  k.cyl('cloth', '#5b3a22', [0, 1.16, -.008], .15, .135, .2, { seg: 22 }); k.fluff('#6b4529', 1.08, .128, .034, 14); k.fluff('#6b4529', 1.25, .14, .034, 14); k.ball('cloth', c0.main, [0, 1.26, -.01], .135, [1, .5, 1]); k.tube('cloth', c0.main, [[.06, 1.28, 0], [.17, 1.24, 0], [.2, 1.08, .01]], .05, { sides: 7, taper: .5 }); k.lumps('cloth', '#fffaf0', [[0, 1.3, .13, .038, [1, 1.4, 1]], [0, 1.38, .13, .04, [1, 1.5, 1]], [0, 1.47, .125, .036, [1, 1.5, 1]], [0, 1.55, .115, .026, [1, 1.5, 1]]]); k.limb(); k.lift(.93, .085); base(k, c0, .35); return k;
}
function sergeant(c) {
  const k = new Kit(); man(k, c, {}); k.box('cloth', '#8a5a36', [0, .66, -.185], [.2, .2, .09], .025); k.cyl('cloth', c.cloak, [0, .785, -.185], .04, .04, .22, { r: [0, 0, Math.PI / 2] });
  limbArm(k, c, 'armL', -1, [-.235, .5, .05]); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box('cloth', '#f0d58a', [-.225 + s * .016, .69 - i * .03, .035], [.04, .012, .05], .004, { r: [0, 0, s * .6] });
  limbArm(k, c, 'staff', 1, [.25, .62, .14]); k.cyl('glaze', WOOD, [.25, .74, .15], .017, .019, 1.46); k.add('metal', new THREE.ConeGeometry(.036, .22, 4), '#eef2f7', { p: [.25, 1.58, .15], s: [1, 1, .4] }); k.box('metal', '#c6ccd6', [.25, 1.45, .15], [.17, .022, .02], .008); flag(k, [.265, 1.24, .15], .46, .34, (u, v) => v > .5 ? '#fff6de' : c.main, 14, 12);
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .13, { hair: '#53341f' }); beard(k, '#53341f', 1.02); shako(k, c, 1.075, .13); k.limb(); k.lift(.9, .085); base(k, c, .345); return k;
}
function sapper(c) { // beard, apron and a very big axe
  const k = new Kit(); man(k, c, { belts: false }); epaulettes(k, '#d8232f'); k.turn('cloth', '#9a5a2c', [[.215, .12], [.185, .3], [.165, .48], [.17, .62], [.15, .74]], { s: [1, 1, .98], seg: 26, paint: (x, y, z, col) => { if (z < -.02) col.set(c.main); else if (Math.abs(x) > .13) col.multiplyScalar(.75); } });
  for (const s of [-1, 1]) k.tube('cloth', '#8a5a36', [[s * .12, .8, .06], [s * .05, .72, .15], [s * -.02, .62, .175]], .018, { sides: 6 }); k.box('metal', c.metal, [0, .56, .178], [.06, .05, .02], .01);
  limbArm(k, { ...c, facing: c.main }, 'armL', -1, [-.18, .58, .2], { bend: .1 }); limbArm(k, { ...c, facing: c.main }, 'staff', 1, [.24, .56, .16], {});
  k.tube('glaze', '#8a5b34', [[.25, .3, .24], [.265, .75, .14], [.28, 1.36, .02]], .027, { sides: 8 }); const s = new THREE.Shape(); s.moveTo(-.05, -.05); s.lineTo(.05, -.05); s.quadraticCurveTo(.13, -.07, .21, -.16); s.quadraticCurveTo(.27, 0, .21, .16); s.quadraticCurveTo(.13, .07, .05, .05); s.lineTo(-.05, .05);
  k.add('metal', new THREE.ExtrudeGeometry(s, { depth: .02, bevelSize: .01, bevelThickness: .012, bevelSegments: 1, curveSegments: 7 }), '#dfe5ee', { p: [.255, 1.27, .03], r: [-.12, -.15, 0], s: 1.5 });
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .13, { hair: '#b8521e' }); beard(k, '#b8521e', 1.02); k.lumps('cloth', '#c65c22', [[0, .8, .13, .06, [1.3, 1.2, .8]], [-.06, .84, .12, .05], [.06, .84, .12, .05]]); k.add('cloth', new THREE.SphereGeometry(.152, 20, 10, 0, 6.3, 0, 1.62), '#6b3d1e', { p: [0, 1.075, -.012], s: [1, 1.05, 1.05] }); k.ring('cloth', '#4a2812', [0, 1.075, -.01], .153, .018, { s: [1, 1.05, 1] }); k.ring('metal', c.metal, [0, 1.075, -.01], .158, .008, { s: [1, 1.05, 1] }); k.ball('metal', c.metal, [0, 1.13, .135], .034, [1, 1, .5]); k.limb(); k.lift(.92, .085); base(k, c, .36); return k;
}
function skirmisher(c0) { // a voltigeur, or a green jacket of the 95th
  const c = c0.fr ? { ...c0, main: '#3f8a45', plume: '#f0d52c', facing: '#f0d52c' } : { ...c0, base: c0.main, main: '#3f8a45', trim: '#1b1c1a', facing: '#141513', plume: '#3f8a4a', metal: '#d8dde4' }, k = new Kit(); man(k, c, { boots: false, breech: c0.fr ? '#f4efe2' : '#3f8a45', belts: c0.fr }); if (c0.fr) epaulettes(k, '#f0d52c');
  k.cyl('cloth', c0.fr ? c.cloak : c0.main, [0, .76, -.17], .045, .045, .26, { r: [0, 0, Math.PI / 2] }); k.tube('cloth', c0.fr ? '#f4efe2' : '#c3212d', [[.12, .8, .07], [0, .67, .17], [-.12, .5, .13]], .018, { sides: 6 });
  limbArm(k, c, 'armL', -1, [-.09, .86, .23], { bend: .12 }); limbArm(k, c, 'staff', 1, [.17, .58, .2], { bend: .08 }); k.limb('gun', [.17, .58, .2]);
  k.tube('glaze', WOOD, [[.29, .4, .2], [.16, .6, .235], [-.1, .9, .27]], .026, { taper: .8, sides: 8 }); k.box('glaze', WOOD, [.27, .43, .2], [.07, .15, .05], .015, { r: [0, 0, .72] }); k.cyl('metal', '#9aa1ad', [-.16, .97, .28], .013, .013, .3, { r: [0, 0, .72] });
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .13, { hair: c0.fr ? '#8a5327' : '#5a3a22', smile: 1.6, whisk: false }); shako(k, { ...c, trim: c0.fr ? c.trim : '#e8e2d2' }, 1.075, .13); k.limb(); k.lift(.84, .085); base(k, c0, .335); return k;
}
// ---------- What does not move ----------
function powder(c) {
  const k = new Kit(), keg = (x, y, z, r, tilt = 0) => { k.turn('glaze', '#7d4a26', [[0, -.17], [.115, -.17], [.15, -.08], [.158, 0], [.15, .08], [.115, .17], [0, .17]], { p: [x, y, z], r: [tilt ? Math.PI / 2 : 0, 0, r], sharp: true, seg: 22, paint: (X, Y, Z, q) => { if (Math.sin(Math.atan2(Z, X) * 9) > .8) q.multiplyScalar(.5); } }); for (const h of [-.115, .115]) k.ring('metal', '#6b6f78', [x + (tilt ? 0 : 0), y + (tilt ? 0 : h), z + (tilt ? h : 0)], .143, .014, tilt ? { r: [0, 0, 0] } : {}); };
  keg(-.155, .255, -.06, 0); keg(.155, .255, -.06, 0); keg(0, .255, .17, 0); keg(0, .56, .02, 0); for (const [x, z] of [[-.155, -.06], [.155, -.06], [0, .17]]) k.cyl('cloth', c.main, [x, .255, z], .162, .162, .075, { seg: 22 }); k.cyl('cloth', c.main, [0, .56, .02], .162, .162, .075, { seg: 22 });
  k.cyl('cloth', '#1b1512', [0, .74, .02], .035, .05, .04); k.tube('cloth', '#d8c9a2', [[0, .74, .02], [.05, .82, .03], [.02, .88, .05], [.09, .94, .05]], .014, { sides: 6 }); k.ball('glow', '#ffb347', [.095, .95, .05], .034, 1, { g: .9 });
  for (const [x, z] of [[-.26, .17], [-.2, .24], [.25, .2]]) k.ball('glaze', '#23262e', [x, .13, z], .052); base(k, c, .385); return k;
}
function standard(c) {
  const k = new Kit(), drum = (x, y, z, r, h) => { k.cyl('glaze', c.main, [x, y, z], r, r, h, { seg: 26 }); for (const s of [-1, 1]) k.cyl('glaze', c.fr ? '#c3212d' : c.trim, [x, y + s * h * .46, z], r * 1.07, r * 1.07, .04, { seg: 26 }); k.cyl('cloth', '#f3ead6', [x, y + h / 2 + .012, z], r * .95, r * .95, .015, { seg: 26 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, b = a + .35, q = r * 1.04; k.tube('cloth', '#f3ead6', [[x + Math.cos(a) * q, y + h * .4, z + Math.sin(a) * q], [x + Math.cos(b) * q, y - h * .4, z + Math.sin(b) * q]], .009, { sides: 4, len: 2 }); } };
  drum(-.13, .19, .06, .17, .22); drum(.17, .17, .1, .14, .18); drum(0, .42, -.02, .18, .22); k.cyl('glaze', c.fr ? '#2453b8' : WOOD, [0, 1.1, -.03], .02, .024, 1.4);
  if (c.fr) { k.box('metal', c.metal, [0, 1.8, -.03], [.12, .05, .07], .01); k.ball('metal', c.metal, [0, 1.9, -.03], .06, [.9, 1.3, .8]); k.ball('metal', c.metal, [-.018, 2.0, -.01], .034); for (const s of [-1, 1]) k.tube('metal', c.metal, [[s * .035, 1.92, -.03], [s * .13, 2.03, -.05], [s * .15, 1.9, -.05], [s * .11, 1.82, -.03]], .03, { sides: 7, taper: .6 }); } else { k.add('metal', new THREE.ConeGeometry(.045, .2, 6), c.metal, { p: [0, 1.88, -.03], s: [1, 1, .5] }); k.ball('metal', c.metal, [0, 1.78, -.03], .04); }
  flag(k, [0, 1.42, -.03], .78, .56, ...(c.fr ? [tricolour, 21, 8] : [union, 40, 28])); k.ring('metal', '#6f8f3a', [0, .56, .1], .12, .022, { r: [.4, 0, 0] }); k.tube('cloth', '#f0d58a', [[0, 1.72, -.03], [-.07, 1.5, .02], [-.05, 1.3, .03]], .013, { sides: 5 }); base(k, c, .385); return k;
}
// Somebody, wrapped up to the eyes. This is all the enemy gets to see.
function stranger(c) {
  const k = new Kit(), col = c.fr ? '#27479b' : '#a02327', dark = c.fr ? '#101d42' : '#470c10';
  k.ball('cloth', '#0d0a0c', [0, .97, .01], .13); cloak(k, col, [[.335, 0], [.315, .12], [.27, .35], [.235, .56], [.215, .72], [.19, .84], [.165, .92], [.175, 1.0]], { gap: .16, lining: dark, seg: 34 }); k.turn('cloth', dark, [[.3, .02], [.24, .4], [.19, .8], [.05, .9]], { seg: 14 });
  cloak(k, dark, [[.29, .56], [.265, .68], [.215, .8], [.17, .89]], { gap: .3, lining: col, seg: 34 }); k.ball('metal', c.metal, [0, .86, .185], .036, [1, 1, .5]); k.tube('metal', c.metal, [[-.08, .87, .165], [0, .835, .2], [.08, .87, .165]], .01, { sides: 5 });
  for (const s of [-1, 1]) k.ball('glow', '#ffe9c0', [s * .046, 1.0, .118], .011, [1.5, .7, .5], { g: .35 });
  bicorne(k, { ...c, felt: '#17151b' }, 1.075, .138, true); k.lift(.98, .085); base(k, c, .37); return k;
}
const MAKE = OWN ? of({ 1297: MAKE97, 30: MAKE30, 2150: MAKE21 }) : WW2 ? MAKE44 : { 0: stranger, [SPY]: spy, [SCOUT]: skirmisher, [MINER]: sapper, [SERGEANT]: sergeant, [LIEUTENANT]: lieutenant, [CAPTAIN]: captain, [MAJOR]: major, [COLONEL]: rider, [GENERAL]: general, [MARSHAL]: c => c.fr ? napoleon(c) : wellington(c), [BOMB]: powder, [FLAG]: standard };
const SIZE = OWN ? of({ 1297: SIZE97, 30: SIZE30, 2150: SIZE21 }) : WW2 ? SIZE44 : { 0: .8, [SPY]: .78, [SCOUT]: .8, [MINER]: .84, [SERGEANT]: .84, [LIEUTENANT]: .84, [CAPTAIN]: .85, [MAJOR]: .85, [COLONEL]: .8, [GENERAL]: .9, [MARSHAL]: .95, [BOMB]: .86, [FLAG]: .74 };
export const TITLE = OWN ? of({ 1297: TITLE97, 30: TITLE30, 2150: TITLE21 }) : WW2 ? TITLE44 : ['Unknown', 'Spy', 'Skirmisher', 'Sapper', 'Sergeant', 'Lieutenant', 'Captain', 'Major', 'Colonel', 'General', 'Marshal', 'Powder mine', 'Flag'];
export const WHO = WW2 || OWN ? WHO44 : { 1: { [SPY]: 'The Emperor’s spy', [SCOUT]: 'Voltigeur', [MINER]: 'Sapeur of the Guard', [SERGEANT]: 'Sergeant of the line', [LIEUTENANT]: 'Lieutenant of fusiliers', [CAPTAIN]: 'Captain of grenadiers', [MAJOR]: 'Chef de bataillon', [COLONEL]: 'Colonel of cuirassiers', [GENERAL]: 'Ney', [MARSHAL]: 'Napoleon', [BOMB]: 'Powder kegs', [FLAG]: 'The Eagle' }, [-1]: { [SPY]: 'The Duchess’s spy', [SCOUT]: 'Rifleman of the 95th', [MINER]: 'Pioneer', [SERGEANT]: 'Colour sergeant', [LIEUTENANT]: 'Ensign and lieutenant', [CAPTAIN]: 'Captain of the Foot Guards', [MAJOR]: 'Brigade major', [COLONEL]: 'Colonel of the Scots Greys', [GENERAL]: 'Picton', [MARSHAL]: 'Wellington', [BOMB]: 'Powder kegs', [FLAG]: 'The King’s Colour' } };
// The two armies' colours, and who rides or drives rather than walks.
export const TEAM = OWN ? of({ 1297: TEAM97, 30: TEAM30, 2150: TEAM21 }) : WW2 ? TEAM44 : { 1: FR, [-1]: UK };
export const VEHICLE = WW2 ? { [SCOUT]: 'bike', [MAJOR]: 'jeep', [COLONEL]: 'tank' } : {};
export const SIDE = WW2 || OWN ? SIDE44 : { 1: 'The French', [-1]: 'The British' };

const kits = {}, built = {};
export function model(side, rank) {
  const id = side * 20 + rank + (bare ? .5 : 0); return built[id] ||= (() => { detail(.56); const k = MAKE[rank](TEAM[side]); k.lift(SIZE[rank]); detail(1); kits[id] = k; const parts = {}; return { ...k.build(), marks: k.marks, rig: () => parts.rig ||= (() => { const { body, limbs } = k.rig(); if (k.pivots.tail) limbs.push(k.part('tail')); return { body, limbs }; })() }; })();
}
// Swap a mesh over to the model of a rank (0: cloaked).
export function dress(m, side, rank) { unjoint(m); const q = model(side, rank); m.geometry = q.geometry; m.material = q.materials; m.userData.whole = q; m.userData.shows = rank; return m; }
export function makePiece(side, rank) { const m = new THREE.Mesh(); m.castShadow = m.receiveShadow = true; m.userData.side = side; return dress(m, side, rank); }
// Take a piece apart into limbs that can swing, and put it back together.
export function joint(m) {
  if (m.userData.limbs) return m.userData.limbs; const { body, limbs } = m.userData.whole.rig(), out = {}; m.geometry = body.geometry; m.material = body.materials;
  for (const l of limbs) { const c = new THREE.Mesh(l.geometry, l.materials); c.position.set(...l.p); c.castShadow = c.receiveShadow = true; c.userData.home = l.p; m.add(c); out[l.tag] = c; } return m.userData.limbs = out;
}
export function unjoint(m) { if (!m.userData.limbs) return; for (const c of Object.values(m.userData.limbs)) m.remove(c); m.userData.limbs = null; m.geometry = m.userData.whole.geometry; m.material = m.userData.whole.materials; }

// Small pictures of every piece for the lists.
export function portraits(size = 150) {
  const canvas = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(size, size, false); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20), out = {}, key = new THREE.DirectionalLight('#fff1dc', 3.2), rim = new THREE.DirectionalLight('#9fc4ff', 2); key.position.set(2, 4, 4); rim.position.set(-3, 3, -3); scene.add(key, rim, new THREE.HemisphereLight('#dfe9ff', '#6b4a3a', 1.6));
  for (const side of [1, -1]) for (let k = 0; k <= 12; k++) { const m = makePiece(side, k); m.castShadow = m.receiveShadow = false; m.rotation.y = VEHICLE[k] ? -.7 : k === COLONEL ? -.95 : -.28; scene.add(m); m.geometry.computeBoundingBox(); const h = VEHICLE[k] ? Math.max(m.geometry.boundingBox.max.y, 1.12) : m.geometry.boundingBox.max.y; cam.position.set(0, h * .5 + .6, h * 2.2 + .7); cam.lookAt(0, h * .49, 0); r.render(scene, cam); out[side * 20 + k] = canvas.toDataURL('image/png'); scene.remove(m); }
  for (const side of [1, -1]) { const m = makePiece(side, MARSHAL); m.rotation.y = -.25; scene.add(m); cam.position.set(0, 1.32, 1.95); cam.lookAt(0, 1.17, 0); r.render(scene, cam); out['face' + side] = canvas.toDataURL('image/png'); scene.remove(m); }
  r.dispose(); r.forceContextLoss(); return out;
}
