// Ragnarok: Odin and the living against Loki and the dead. Every piece faces +z, as in pieces.js.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { P, N, B, R, Q, K } from './engine.js';
import { flag } from './war-pieces.js';
import { runeLines } from './runes.js';

export const AES = {
  main: '#b92a20', deep: '#64150f', trim: '#f3e4c0', metal: '#f0b64c', steel: '#d3dae3', leather: '#7d4c29', fur: '#a27c52', fur2: '#6f5035', skin: '#ffcfae', hair: '#dd9c45', glow: '#ffc65a', wood: '#8b5a31',
};
export const HEL = {
  main: '#1f97a0', deep: '#12424e', trim: '#d5dcc9', metal: '#93a7ae', steel: '#7f9096', leather: '#3d3b3b', fur: '#4a5d69', fur2: '#2b3a44', skin: '#93bdb4', hair: '#26282e', glow: '#46ffd0', wood: '#3c4a4c', dead: true,
};
const kit = () => { const k = new Kit(); k.coarse = .07; return k; };
const BONE = '#e2ddc6', UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), Z = new THREE.Vector3();
// Where to put something long so it reaches from a to b.
export function between(a, b) {
  A.set(...a); Z.set(...b); const d = Z.clone().sub(A), len = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return { p: A.clone().add(Z).multiplyScalar(.5).toArray(), r: [e.x, e.y, e.z], len };
}
function base(k, c, r = .37) {
  k.stand(() => {
    k.turn('glaze', c.main, [[0, 0], [r, 0], [r + .012, .03], [r - .015, .075], [0, .085]], { sharp: true }); k.ring('metal', c.metal, [0, .078, 0], r - .03, .016);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; k.ball('metal', c.metal, [Math.cos(a) * (r + .008), .036, Math.sin(a) * (r + .008)], .014); }
  });
}

// ---------- People ----------
export function face(k, c, y, r, { skin = c.skin, hair = c.hair, brow = hair, nose = 1, smile = 0, patch, half } = {}) {
  k.ball('cloth', skin, [0, y, 0], r, [1, 1.06, .97], half ? { paint: (x, yy, z, col) => { if (x < 0) col.set(BONE); } } : {});
  k.ball('cloth', half ? '#dcc9b4' : skin, [0, y - r * .62, r * .5], r * .42, [1.1, .7, .8]);
  for (const s of [-1, 1]) {
    if (half && s < 0) { k.ball('cloth', '#141a1c', [s * r * .38, y + r * .1, r * .8], r * .25, [1, 1.15, .6]); k.ball('glow', c.glow, [s * r * .38, y + r * .1, r * .93], r * .1, 1, { g: .8 }); for (let i = 0; i < 4; i++) k.box('cloth', '#f2edd8', [s * r * (.1 + i * .13), y - r * .55, r * (.92 - i * .05)], [r * .1, r * .2, r * .08], .004); continue; }
    if (patch === s) { k.ball('cloth', '#2a1a12', [s * r * .37, y + r * .13, r * .86], r * .25, [1.1, 1, .5]); k.tube('cloth', '#2a1a12', [[s * r * .5, y + r * .2, r * .84], [s * r * 1.0, y + r * .3, r * .1], [s * r * .7, y + r * .2, -r * .75]], r * .05, { sides: 5 }); k.tube('cloth', '#2a1a12', [[s * r * .2, y + r * .3, r * .95], [-s * r * .3, y + r * .7, r * .74], [-s * r * .85, y + r * .75, 0]], r * .05, { sides: 5 }); }
    else { k.ball('glaze', '#fffdf6', [s * r * .37, y + r * .12, r * .84], r * .17, [1, 1.05, .6]); k.ball('glaze', c.dead ? '#0c5a4c' : '#1d3b52', [s * r * .36, y + r * .11, r * .95], r * .1); }
    k.ball('cloth', c.dead ? skin : '#ef9080', [s * r * .58, y - r * .22, r * .74], r * .19, [1, .75, .5]); k.ball('cloth', skin, [s * r * .98, y, 0], r * .2, [.5, 1, .8]);
    k.tube('cloth', brow, [[s * r * .12, y + r * .33, r * .98], [s * r * .38, y + r * .46, r * .93], [s * r * .64, y + r * .36, r * .78]], r * .075, { taper: .6, sides: 7 });
  }
  k.tube('cloth', half ? '#dcc9b4' : skin, [[0, y + r * .22, r * .93], [0, y - r * .02, r * (1 + .16 * nose)], [0, y - r * .2, r * .98]], r * .12, { sides: 8 });
  if (!half) k.tube('glaze', '#8b3c30', [[-r * .26, y - r * (.48 - smile * .08), r * .86], [0, y - r * .53, r * .95], [r * .26, y - r * (.48 - smile * .08), r * .86]], r * .045, { sides: 6 });
}
// Hair combed back from the brow and hanging loose behind.
export function mane(k, colour, y, r, len, n = 9, z = 0) {
  const dark = new THREE.Color(colour).multiplyScalar(.74);
  for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1) - .5) * 2.7, R = r * (1.02 + row * .05), x = Math.sin(a) * R, q = Math.cos(a) * R + z, top = y + r * (.62 - row * .42); feather(k, 'cloth', (i + row) % 2 ? colour : dark, [x * .74, top, q * .8], [x * (.9 + row * .06), top - len * (.55 + row * .22), q - r * .12], r * .3, .55); }
}
function skull(k, c, y, r, { bone = BONE } = {}) {
  k.ball('cloth', bone, [0, y + r * .08, -r * .04], r, [.98, 1.02, 1]); k.box('cloth', bone, [0, y - r * .55, r * .42], [r * 1.02, r * .55, r * .82], .03);
  for (const s of [-1, 1]) { k.ball('cloth', '#0f1516', [s * r * .38, y + r * .08, r * .8], r * .28, [1, 1.05, .55]); k.ball('glow', c.glow, [s * r * .38, y + r * .08, r * .93], r * .125, 1, { g: .85 }); k.ball('cloth', bone, [s * r * .66, y - r * .2, r * .66], r * .2, [1, .6, .9]); }
  k.add('cloth', new THREE.ConeGeometry(r * .13, r * .24, 3), '#0f1516', { p: [0, y - r * .2, r * .98], s: [1, 1, .4] });
  for (let i = 0; i < 6; i++) k.box('cloth', '#f4efda', [(i - 2.5) * r * .15, y - r * .5 - (i % 2) * r * .02, r * .86], [r * .11, r * .24, r * .07], .004); k.box('cloth', '#0f1516', [0, y - r * .5, r * .82], [r * .9, r * .06, r * .06], .004);
}
export function beard(k, colour, y, r, { long = 1, braid = 0, ring } = {}) {
  const dark = new THREE.Color(colour).multiplyScalar(.72);
  for (let row = 0; row < 3 + Math.round(long); row++) for (let i = -3; i <= 3; i++) {
    const w = 1 - row / (4 + long), a = i / 3 * 1.15 * (.45 + .55 * w); if (Math.abs(i) > 3 * w + .8) continue;
    k.lumps('cloth', (i + row) % 2 ? colour : dark, [[Math.sin(a) * r * 1.0, y - r * (.42 + row * .34) - Math.cos(a) * r * .12, Math.cos(a) * r * (.88 - row * .02) + row * r * .02, r * (.3 - row * .018), [.9, 1.35, .8]]]);
  }
  for (const s of [-1, 1]) k.tube('cloth', colour, [[0, y - r * .32, r * 1.05], [s * r * .3, y - r * .36, r * 1.02], [s * r * .62, y - r * .66, r * .82]], r * .13, { taper: .45, sides: 8 });
  for (let b = 0; b < braid; b++) { const x = (b - (braid - 1) / 2) * r * .5; for (let i = 0; i < 4; i++) k.ball('cloth', i % 2 ? colour : dark, [x, y - r * (1.35 + long * .2 + i * .22), r * (.92 - i * .01)], r * (.17 - i * .016), [1, .9, 1]); k.ring('metal', ring || '#f0b64c', [x, y - r * (1.42 + long * .2 + 2.8 * .22), r * .9], r * .13, r * .05); }
}
function arm(k, c, tag, s, to, { sleeve = c.main, bare, hand = c.skin, bend = .05, rad = .054, from = [s * .172, .765, 0], bracer = c.leather, bone } = {}) {
  k.limb(tag, tag && from); const mid = [(from[0] + to[0]) / 2 + s * bend, (from[1] + to[1]) / 2 - .02, (from[2] + to[2]) / 2 - .02];
  if (bone) { k.ball('cloth', sleeve, from, .062); k.tube('cloth', bone, [from, mid, to], .026, { sides: 8 }); k.ball('cloth', bone, mid, .034); for (let i = 0; i < 4; i++) k.ball('cloth', bone, [to[0] + (i - 1.5) * .016, to[1] - .012, to[2] + .035], .017); return; }
  k.tube('cloth', bare || sleeve, [from, mid, to], rad, { sides: 12, taper: .82 }); k.ball('cloth', sleeve, from, rad * 1.3, [1, 1, 1]);
  const { p, r, len } = between(mid, to); k.cyl('glaze', bracer, p, rad * .98, rad * 1.02, len * .72, { r }); k.ball('cloth', hand, [to[0], to[1] - .012, to[2] + .03], rad * .92);
  if (bare) k.ring('metal', c.metal, [from[0] + s * bend * .6, from[1] - .07, from[2]], rad * 1.02, .011, { r: [Math.PI / 2, s * .5, 0] });
}
// Trousers bound with straps, a belted tunic, and mail over it.
function man(k, c, { mail = true, hem = c.metal, tunic = c.main, long = 0, legs = c.leather } = {}) {
  for (const s of [-1, 1]) {
    k.limb(s < 0 ? 'legL' : 'legR', [s * .08, .4, 0]); k.cyl('cloth', legs, [s * .084, .27, 0], .078, .06, .26);
    for (let i = 0; i < 4; i++) k.cyl('cloth', c.trim, [s * .084, .15 + i * .038, 0], .07 + i * .002, .068 + i * .002, .015, { r: [.25, 0, 0], seg: 12 });
    k.ball('glaze', c.leather, [s * .086, .05, .04], .066, [.95, .72, 1.6]); k.box('glaze', '#17100c', [s * .086, .012, .032], [.106, .024, .2], .01); k.fluff(c.fur, .125, .058, .024, 7, { p: [s * .086, 0, 0] });
  }
  k.limb(); k.turn('cloth', tunic, [[0, .27 - long], [.2 + long * .16, .26 - long], [.186, .38], [.16, .5], [.176, .62], [.19, .72], [.14, .81], [.07, .85], [0, .855]], { s: [1, 1, .9] }); k.ring('metal', hem, [0, .272 - long, 0], .198 + long * .16, .014, { s: [1, .9, 1] });
  if (mail) k.turn('cloth', c.steel, [[.196, .37], [.17, .5], [.185, .62], [.198, .72], [.148, .815]], { s: [1, 1, .9], seg: 30, paint: (x, y, z, col, i) => { if (Math.floor(i / 3) % 2) col.multiplyScalar(.55); } });
  k.cyl('glaze', c.leather, [0, .505, 0], .176, .178, .05, { s: [1, 1, .92] }); k.ring('metal', c.metal, [0, .505, .165], .03, .01, { r: [0, 0, 0] });
}
function helm(k, c, y, r, { wings, cracked } = {}) {
  const steel = c.dead ? '#6d7f86' : c.steel; k.add('metal', new THREE.SphereGeometry(r * 1.13, 24, 12, 0, 6.3, 0, 1.62), steel, { p: [0, y + r * .1, -r * .05], s: [1, 1.12, 1.03] });
  k.ring('metal', c.metal, [0, y + r * .12, -r * .05], r * 1.14, r * .1, { s: [1, 1.03, 1.3] });
  k.tube('metal', c.metal, [[0, y + r * .3, r * 1.1], [0, y + r * 1.02, r * .7], [0, y + r * 1.36, -r * .05], [0, y + r * 1.0, -r * .8], [0, y + r * .2, -r * 1.2]], r * .1, { sides: 7 }); k.tube('metal', c.metal, [[-r * 1.12, y + r * .2, 0], [-r * .7, y + r * 1.05, 0], [0, y + r * 1.36, 0], [r * .7, y + r * 1.05, 0], [r * 1.12, y + r * .2, 0]], r * .07, { sides: 6 });
  // the eye guard, like the helmet from Gjermundbu
  for (const s of [-1, 1]) k.add('metal', new THREE.TorusGeometry(r * .29, r * .075, 8, 20), c.metal, { p: [s * r * .39, y + r * .08, r * .94], r: [0, s * .34, 0], s: [1.1, .95, 1] });
  k.tube('metal', c.metal, [[0, y + r * .3, r * 1.12], [0, y - r * .22, r * 1.2]], r * .085, { sides: 6 }); k.add('metal', new THREE.ConeGeometry(r * .12, r * .32, 6), c.metal, { p: [0, y + r * 1.5, -r * .05] });
  if (cracked) { k.tube('cloth', '#10191c', [[r * .3, y + r * 1.1, r * .55], [r * .52, y + r * .8, r * .74], [r * .4, y + r * .6, r * .98], [r * .6, y + r * .36, r * .98]], r * .045, { sides: 4 }); }
  if (wings) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) feather(k, 'glaze', i ? '#fff8ea' : wings, [s * r * 1.1, y + r * (.2 + i * .1), -r * .05], [s * r * (1.4 + i * .1), y + r * (1.2 + i * .34), -r * (.62 + i * .16)], r * .19);
}
export function feather(k, f, colour, a, b, w, thin = .3) { const { p, r, len } = between(a, b); k.add(f, new THREE.SphereGeometry(1, 9, 8), colour, { p, r, s: [w, len / 2, w * thin] }); }
// A round shield: painted quarters, planks, an iron rim and boss. q turns it.
export function shield(k, c, p, rad, r, { torn } = {}) {
  const cols = c.dead ? [c.main, '#27363c'] : [c.main, c.trim], E = new THREE.Euler(...r), Q0 = new THREE.Quaternion().setFromEuler(E).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))), e = new THREE.Euler().setFromQuaternion(Q0);
  const disc = new THREE.RingGeometry(.001, rad, 32, 5).toNonIndexed(), face = side => k.add('cloth', disc, '#fff', { p: at([0, 0, side * .015]), r: turn(side), paint: (x, y, z, col, i) => {
    const pp = disc.attributes.position, j = Math.floor(i / 3) * 3, cx = (pp.getX(j) + pp.getX(j + 1) + pp.getX(j + 2)) / 3, cy = (pp.getY(j) + pp.getY(j + 1) + pp.getY(j + 2)) / 3, d = Math.hypot(cx, cy) / rad, w = Math.atan2(cy, cx) + d * 1.5;
    if (side < 0) return col.set(c.dead ? '#2c3638' : '#7d5530'); col.set(cols[Math.floor((w + 10) / (Math.PI / 4)) & 1]); if (torn && cx > rad * .35 && cy > rad * .2) col.set('#1b2326'); } });
  function at(v) { return new THREE.Vector3(...v).applyEuler(E).add(new THREE.Vector3(...p)).toArray(); } function turn(side) { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(E).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, side < 0 ? Math.PI : 0, 0)))); return [q.x, q.y, q.z]; }
  face(1); face(-1); k.add('metal', new THREE.TorusGeometry(rad, .017, 6, 30), c.dead ? '#6d7f86' : c.metal, { p, r }); k.add('metal', new THREE.SphereGeometry(rad * .3, 16, 8, 0, 6.3, 0, 1.6), c.dead ? '#8b9ba1' : c.steel, { p: at([0, 0, .01]), r: [e.x, e.y, e.z], s: [1, .75, 1] });
  for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283; k.ball('metal', c.metal, at([Math.cos(w) * rad * .86, Math.sin(w) * rad * .86, .02]), .012); }
  if (torn) for (const [x, y] of [[.1, .03], [-.05, -.09]]) { k.cyl('cloth', '#b89a6a', at([x, y, .09]), .008, .008, .17, { r: turn2(E) }); k.box('cloth', c.trim, at([x, y, .17]), [.034, .006, .05], .002, { r }); }
  function turn2(E0) { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(E0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)))); return [q.x, q.y, q.z]; }
}
// A bearded axe standing on its shaft from a to b, the blade facing forwards.
export function axe(k, c, a, b, { size = 1, dead } = {}) {
  const { p, r, len } = between(a, b), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), e = v => new THREE.Vector3(...v).applyQuaternion(q).add(new THREE.Vector3(...p)).toArray();
  k.cyl('glaze', dead ? '#4a4038' : '#8b5a31', p, .016, .02, len, { r, seg: 10 }); const s = .1 * size, blade = new THREE.Shape(); blade.moveTo(-.25 * s, .34 * s); blade.quadraticCurveTo(.7 * s, .3 * s, 1.35 * s, .95 * s); blade.quadraticCurveTo(1.75 * s, .0, 1.3 * s, -1.5 * s); blade.quadraticCurveTo(.95 * s, -.5 * s, -.25 * s, -.42 * s);
  const m = new THREE.Euler().setFromQuaternion(q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)))); k.add('metal', new THREE.ExtrudeGeometry(blade, { depth: .014, bevelSize: .007, bevelThickness: .009, bevelSegments: 1, curveSegments: 10 }), dead ? '#8fa0a5' : '#e9eef5', { p: e([.007, len * .43, 0]), r: [m.x, m.y, m.z] });
  k.ball('metal', c.metal, e([0, len * .5, 0]), .02); for (const h of [-.3, -.22]) k.ring('metal', c.metal, e([0, len * h, 0]), .021, .006, { r: [Math.PI / 2 + r[0], r[1], r[2]], seg: 12 });
}
// A long cloak from the shoulders, open in front, with a pattern of folds and a fur collar.
export function cloak(k, colour, pts, { gap = .8, lining, hem, seg = 48, ragged } = {}) {
  const dark = new THREE.Color(colour).multiplyScalar(.5), curve = new THREE.SplineCurve(pts.map(q => new THREE.Vector2(...q))).getPoints(24), top = pts[pts.length - 1][1], span = Math.PI * 2 - gap * 2, geo = new THREE.LatheGeometry(curve, seg, gap, span);
  const tear = g => { if (!ragged) return g; const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), w = Math.atan2(a.getX(i), a.getZ(i)), low = Math.max(0, 1 - (y - pts[0][1]) / .22); a.setY(i, y + low * ragged * Math.max(0, Math.sin(w * 7) * .6 + Math.sin(w * 13 + 1) * .5)); } g.computeVertexNormals(); return g; };
  k.add('cloth', tear(geo), colour, { paint: (x, y, z, c) => { const w = Math.sin(Math.atan2(z, x) * 9); c.lerp(dark, Math.max(0, w) * .7 * Math.min(1, (top - y) * 1.8)); if (hem && y < pts[0][1] + .055) c.set(hem); } });
  k.add('cloth', tear(new THREE.LatheGeometry(curve.map(q => new THREE.Vector2(q.x * .985, q.y)).reverse(), seg, gap, span)), lining || colour);
  for (const s of [-1, 1]) k.tube('cloth', lining || colour, pts.map(([r, y]) => [s * Math.sin(gap) * r, y, Math.cos(gap) * r]), .014, { sides: 6 });
}
export function raven(k, [x, y, z], s, ry = 0) {
  const e = v => new THREE.Vector3(...v).multiplyScalar(s).applyAxisAngle(UP, ry).add(new THREE.Vector3(x, y, z)).toArray(), black = '#2b2c3c', sheen = '#474f74', put = (a, b, w, c = black, thin = .5) => feather(k, 'glaze', c, e(a), e(b), w * s, thin);
  put([0, .02, -.06], [0, .13, .07], .062, black, 1); k.ball('glaze', black, e([0, .17, .075]), .046 * s); k.add('glaze', new THREE.ConeGeometry(.017 * s, .075 * s, 6), '#15151d', { p: e([0, .165, .14]), r: [Math.PI / 2, 0, -ry], });
  for (const q of [-1, 1]) { put([q * .05, .12, .05], [q * .035, .02, -.17], .042, sheen); k.ball('glow', '#ffd98a', e([q * .036, .182, .1]), .009 * s, 1, { g: .6 }); k.cyl('cloth', '#3a3030', e([q * .022, -.015, .01]), .006 * s, .006 * s, .06 * s, { seg: 5 }); } put([0, .03, -.08], [0, -.03, -.25], .036, black, .4);
}

// ---------- The kings ----------
function odin(c) {
  const k = kit(), grey = '#dcdde0'; man(k, c, { mail: true, long: .08, legs: '#5a4636' });
  k.box('metal', c.metal, [0, .665, .17], [.13, .15, .03], .03); k.lumps('glaze', '#3b7be0', [[0, .665, .19, .03]]);
  arm(k, c, 'armL', -1, [-.25, .56, .15], { bend: .07 });
  // Gungnir, the spear that never misses
  arm(k, c, 'staff', 1, [.27, .62, .15], { bend: .06 }); k.cyl('glaze', '#6d4526', [.27, .8, .18], .018, .022, 1.62, { seg: 10 }); for (let i = 0; i < 7; i++) k.ring('metal', c.metal, [.27, .22 + i * .2, .18], .022, .007, { seg: 12 });
  k.add('metal', new THREE.ConeGeometry(.062, .27, 4), '#f2f6fb', { p: [.27, 1.75, .18], s: [1, 1, .36] }); k.add('metal', new THREE.ConeGeometry(.045, .09, 4), c.metal, { p: [.27, 1.585, .18], r: [Math.PI, 0, 0], s: [1.6, 1, .5] }); k.ball('glow', c.glow, [.27, 1.7, .2], .017, [1, 3.2, .8], { g: .8 });
  k.limb('sack', [0, .8, -.06]); cloak(k, c.main, [[.36, .02], [.33, .2], [.285, .42], [.262, .6], [.24, .74], [.16, .84], [.09, .87]], { gap: 1.0, lining: c.deep, hem: c.metal });
  for (let row = 0; row < 2; row++) k.fluff(row ? c.fur : c.fur2, .81 + row * .045, .2 - row * .045, .055, 15, { sz: .92 }); k.ball('metal', c.metal, [-.13, .8, .13], .034, [1, 1, .5]); k.ball('metal', c.metal, [.13, .8, .13], .034, [1, 1, .5]); k.tube('metal', c.metal, [[-.13, .8, .15], [0, .765, .19], [.13, .8, .15]], .009, { sides: 5 }); k.limb();
  k.limb('head', [0, .88, 0]); face(k, c, 1.02, .135, { hair: grey, brow: grey, nose: 1.4, patch: 1 }); beard(k, grey, 1.02, .135, { long: 2, braid: 2, ring: c.metal });
  k.ball('cloth', grey, [0, 1.03, -.035], .137, [1.02, 1.06, 1]); mane(k, grey, 1.02, .137, .3); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.lumps('cloth', i % 2 ? '#c6c7cc' : grey, [[s * (.125 + i * .004), .99 - i * .045, -.03 - i * .01, .042 - i * .003]]);
  helm(k, c, 1.055, .137, { wings: c.metal }); for (let i = 0; i < 5; i++) { const a = Math.PI * (i + .5) / 5; k.ball('glaze', i % 2 ? '#3b7be0' : '#e23a2e', [Math.cos(a) * .158, 1.075, -.007 + Math.sin(a) * .16], .015); } k.limb();
  k.limb('tail', [-.21, .86, 0]); raven(k, [-.215, .885, .02], .92, .45); k.limb();
  k.lift(1.06, .085); base(k, c, .385); return k;
}
function loki(c) {
  const k = kit(), red = '#d2581f'; man(k, c, { mail: false, long: .1, legs: '#26333a', tunic: '#1b5560' });
  // black scale over the chest, and the broken chain he was bound with
  for (let row = 0; row < 5; row++) for (let i = 0; i < 7; i++) { const a = (i - 3 + (row % 2) / 2) * .3, y = .57 + row * .045; k.ball('glaze', row % 2 ? '#2c3a42' : '#1d282f', [Math.sin(a) * .185, y, Math.cos(a) * .172], .032, [1, 1.2, .45], { r: [0, a, 0] }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add('metal', new THREE.TorusGeometry(.021, .008, 6, 12), '#b9c4c9', { p: [s * (.262 + (i % 2) * .005), .47 - i * .038, .14], r: [0, i % 2 ? Math.PI / 2 : 0, 0], s: [1, 1.35, 1] });
  arm(k, c, 'armL', -1, [-.255, .56, .15], { bend: .07, sleeve: '#1b5560', bracer: '#2a2420' }); k.ball('glow', c.glow, [-.255, .64, .2], .035, 1, { g: .7 }); for (let i = 0; i < 3; i++) k.add('glow', new THREE.ConeGeometry(.026 - i * .005, .13 - i * .02, 7), c.glow, { p: [-.255 + (i - 1) * .03, .7 + (i === 1 ? .03 : 0), .2], r: [0, 0, -(i - 1) * .25], g: .45 });
  arm(k, c, 'staff', 1, [.265, .6, .16], { bend: .07, sleeve: '#1b5560', bracer: '#2a2420' }); // Laevateinn, the sword he made at the gates of the dead
  k.tube('metal', '#dfeaf0', [[.268, .66, .185], [.29, .9, .19], [.262, 1.12, .185], [.292, 1.42, .16]], .034, { taper: .25, sides: 4, len: 40, s: [1, 1, 1] }); k.tube('glow', c.glow, [[.272, .7, .215], [.292, .92, .22], [.268, 1.1, .212], [.284, 1.28, .19]], .008, { taper: .4, sides: 5, g: .8 }); k.tube('metal', c.metal, [[.17, .67, .2], [.268, .645, .19], [.366, .67, .18]], .017, { sides: 7 }); k.ball('metal', c.metal, [.262, .535, .19], .028);
  k.limb('sack', [0, .8, -.06]); cloak(k, c.main, [[.36, .02], [.33, .2], [.285, .42], [.258, .6], [.235, .74], [.16, .84], [.09, .87]], { gap: 1.0, lining: '#1a2329', ragged: .09 });
  for (let row = 0; row < 2; row++) k.fluff(row ? c.fur : c.fur2, .81 + row * .045, .2 - row * .045, .055, 15, { sz: .92 }); k.limb();
  k.limb('head', [0, .88, 0]); face(k, c, 1.02, .13, { skin: '#cfe0d4', hair: red, brow: '#a8431a', nose: 1.7, smile: 4.5 }); for (let i = 0; i < 4; i++) k.box('cloth', '#5e2a22', [(i - 1.5) * .019, .962 + Math.abs(i - 1.5) * .003, .127], [.005, .03, .006], .002); // the gods once sewed his lips shut
  k.tube('cloth', red, [[0, .93, .125], [0, .88, .13], [.008, .83, .15]], .026, { taper: .2, sides: 7 }); k.ball('cloth', red, [0, 1.045, -.035], .136, [1.02, 1.04, 1]); mane(k, red, 1.06, .136, .32);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) k.lumps('cloth', i % 2 ? '#b84a18' : red, [[s * (.122 + i * .006), 1.0 - i * .048, -.02 - i * .008, .044 - i * .003]]); }
  // a crown of antlers
  k.ring('metal', c.metal, [0, 1.1, -.012], .134, .02, { s: [1, 1.02, 1.3] }); k.add('metal', new THREE.ConeGeometry(.035, .1, 4), c.metal, { p: [0, 1.15, .13], s: [1, 1, .4] }); k.ball('glow', c.glow, [0, 1.12, .145], .014, 1, { g: .8 });
  for (const s of [-1, 1]) { const A1 = [[s * .1, 1.13, 0], [s * .2, 1.23, -.02], [s * .25, 1.37, 0], [s * .2, 1.53, .06]]; k.tube('cloth', BONE, A1, .026, { taper: .35, sides: 8 }); for (const [a, b] of [[[s * .2, 1.23, -.02], [s * .31, 1.27, .07]], [[s * .245, 1.34, 0], [s * .35, 1.42, .02]], [[s * .235, 1.43, .02], [s * .14, 1.5, .1]]]) k.tube('cloth', BONE, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .012, (a[2] + b[2]) / 2], b], .018, { taper: .3, sides: 6 }); } k.limb();
  // the serpent that drips venom on him, round his shoulders now
  k.tube('glaze', '#3fae5e', [[.17, .8, .12], [.215, .86, 0], [.12, .88, -.16], [-.08, .9, -.18], [-.2, .9, -.05]], .034, { sides: 9, len: 40, paint: (x, y, z, col, i) => { if (Math.floor(i / 54) % 3 === 0) col.set('#1c5f3a'); } }); k.tube('glaze', '#3fae5e', [[.17, .8, .12], [.12, .7, .185], [.05, .62, .2]], .034, { taper: .2, sides: 8 });
  k.limb('tail', [-.2, .9, -.05]); k.tube('glaze', '#3fae5e', [[-.2, .9, -.05], [-.27, .95, .06], [-.25, 1.02, .16], [-.2, 1.04, .23]], .034, { sides: 9, taper: .95, len: 30, paint: (x, y, z, col, i) => { if (Math.floor(i / 54) % 3 === 0) col.set('#1c5f3a'); } }); k.ball('glaze', '#4cc46d', [-.19, 1.045, .255], .046, [1, .7, 1.4]); for (const s of [-1, 1]) k.ball('glow', '#ffe04a', [-.19 + s * .03, 1.065, .28], .01, 1, { g: .7 }); k.tube('glaze', '#d8304a', [[-.19, 1.035, .3], [-.185, 1.03, .35]], .006, { sides: 4 }); k.limb();
  k.lift(1.06, .085); base(k, c, .385); return k;
}

// ---------- The queens ----------
function gown(k, c, colour, dark, half) {
  const cream = new THREE.Color(dark);
  k.turn('cloth', colour, [[.31, 0], [.31, .04], [.25, .24], [.185, .44], [.14, .55], [.135, .6], [.155, .7], [.12, .8], [.05, .85]], { seg: 64, paint: (x, y, z, col) => { if (half && x < 0) col.set('#22333a'); col.lerp(cream, Math.max(0, Math.sin(Math.atan2(z, x) * 13)) * .8 * Math.min(1, Math.max(0, .75 - y) * 1.5)); } });
}
function freyja(c) {
  const k = kit(), gold = c.metal, hair = '#f2bd58'; gown(k, c, '#f6ead2', '#c9b48c');
  k.ring('metal', gold, [0, .045, 0], .315, .016); k.ring('metal', gold, [0, .1, 0], .3, .008); k.ring('glaze', c.main, [0, .072, 0], .309, .016); k.cyl('glaze', c.main, [0, .575, 0], .143, .146, .06); k.ball('metal', gold, [0, .575, .145], .034, [1.2, 1, .5]); k.box('cloth', c.main, [0, .33, .222], [.12, .42, .03], .01, { r: [-.32, 0, 0] }); for (let i = 0; i < 4; i++) k.add('metal', new THREE.OctahedronGeometry(.022), gold, { p: [0, .19 + i * .1, .278 - i * .034], s: [1, 1.3, .5] });
  for (const s of [-1, 1]) k.ball('metal', gold, [s * .085, .755, .115], .036, [1, 1, .5]);
  // Brisingamen, the necklace four dwarfs forged
  k.ball('cloth', c.skin, [0, .83, .01], .092, [1.15, .5, .85]); k.cyl('cloth', c.skin, [0, .885, 0], .042, .05, .09); for (let i = 0; i < 11; i++) { const a = Math.PI * (i + .5) / 11; k.ball(i % 2 ? 'glow' : 'metal', i % 2 ? '#ffb02e' : gold, [Math.cos(a) * .092, .835 - Math.sin(a) * .045, .02 + Math.sin(a) * .1], i === 5 ? .026 : .015, 1, { g: .55 }); }
  arm(k, c, 'armL', -1, [-.2, .6, .17], { from: [-.145, .79, 0], sleeve: '#f6ead2', rad: .038, bend: .08, bracer: gold });
  // a falcon on her wrist
  arm(k, c, 'staff', 1, [.27, .84, .15], { from: [.145, .79, 0], sleeve: '#f6ead2', rad: .038, bend: .06, bracer: c.leather }); const fz = [.275, .9, .165]; feather(k, 'cloth', '#a8743f', [fz[0], fz[1] - .02, fz[2] - .05], [fz[0], fz[1] + .14, fz[2] + .03], .05, 1); feather(k, 'cloth', '#fbf1dc', [fz[0], fz[1] + .01, fz[2] + .01], [fz[0], fz[1] + .12, fz[2] + .055], .036, .8); k.ball('cloth', '#6d4524', [fz[0], fz[1] + .165, fz[2] + .035], .037); k.add('metal', new THREE.ConeGeometry(.012, .035, 6), gold, { p: [fz[0], fz[1] + .16, fz[2] + .08], r: [Math.PI / 2 + .5, 0, 0] });
  for (const s of [-1, 1]) { feather(k, 'cloth', '#7a4f2b', [fz[0] + s * .045, fz[1] + .12, fz[2]], [fz[0] + s * .03, fz[1] - .06, fz[2] - .1], .032, .4); k.ball('glaze', '#17100d', [fz[0] + s * .026, fz[1] + .175, fz[2] + .056], .008); } k.limb();
  // the cloak of falcon feathers
  k.limb('sack', [0, .8, -.05]); cloak(k, '#8a5a30', [[.33, .06], [.3, .25], [.24, .48], [.205, .66], [.165, .78], [.1, .83]], { gap: 1.0, lining: c.main, seg: 40 });
  for (let row = 0; row < 8; row++) { const y = .09 + row * .092, rr = .345 - row * .0235, n = 17 - row; for (let i = 0; i < n; i++) { const a = 1.05 + (Math.PI * 2 - 2.1) * (i + (row % 2 ? .5 : .15)) / n, x = Math.sin(a), z = Math.cos(a); feather(k, 'cloth', ['#b98348', '#8f5c30', '#e6cd9e', '#a8743f'][(i + row * 2) % 4], [x * (rr - .02), y + .1, z * (rr - .02)], [x * (rr + .012), y - .055, z * (rr + .012)], .046, .35); } }
  k.fluff('#f3e2c2', .82, .13, .035, 14); k.limb();
  k.limb('head', [0, .88, 0]); face(k, c, 1.005, .118, { hair, brow: '#b9812f', nose: .3, smile: 2.6 }); k.ball('cloth', hair, [0, 1.035, -.025], .126, [1.02, 1.02, 1]); mane(k, hair, 1.05, .126, .42);
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) k.ball('cloth', i % 2 ? hair : '#d99c3a', [s * (.112 + Math.sin(i * .5) * .014), .99 - i * .045, .055 + Math.min(i, 4) * .013], .034 - i * .0014, [1, .9, 1]); k.ring('metal', gold, [s * .122, .66, .105], .024, .008); k.lumps('cloth', hair, [[s * .08, 1.1, .075, .035], [s * .11, 1.05, .055, .03]]); }
  k.ring('metal', gold, [0, 1.085, -.01], .122, .014, { r: [Math.PI / 2 - .18, 0, 0] }); for (let i = 0; i < 7; i++) { const a = Math.PI * (i + .5) / 7, h = .05 + .09 * Math.sin(a) ** 2; k.add('metal', new THREE.ConeGeometry(.018, h, 4), gold, { p: [Math.cos(a) * .12, 1.105 + h / 2 + Math.sin(a) * .02, -.01 + Math.sin(a) * .115] }); k.ball('glaze', i % 2 ? '#e23a2e' : '#fffaf0', [Math.cos(a) * .12, 1.11 + h + Math.sin(a) * .02, -.01 + Math.sin(a) * .115], .013); } k.limb();
  // one of the two cats that pull her wagon
  const cx = -.2, cz = .24, cat = '#9fa6b5'; k.ball('cloth', cat, [cx, .085, cz], .072, [.9, 1.25, 1]); k.ball('cloth', '#f4f1ea', [cx, .1, cz + .048], .038, [.9, 1.3, .7]); k.ball('cloth', cat, [cx, .205, cz + .035], .052); for (const s of [-1, 1]) { k.add('cloth', new THREE.ConeGeometry(.02, .045, 5), cat, { p: [cx + s * .03, .258, cz + .03], r: [0, 0, -s * .2] }); k.ball('glow', '#ffd45a', [cx + s * .02, .212, cz + .08], .009, 1, { g: .45 }); k.ball('cloth', '#f4f1ea', [cx + s * .028, .018, cz + .07], .022, [1, .7, 1.3]); } k.ball('cloth', '#e88b8b', [cx, .197, cz + .087], .007);
  k.limb('tail', [cx - .04, .04, cz - .04]); k.tube('cloth', cat, [[cx - .04, .04, cz - .04], [cx - .1, .03, cz - .04], [cx - .12, .1, cz - .02], [cx - .1, .17, cz]], .018, { taper: .75, sides: 7 }); k.limb();
  k.lift(1.08, .085); base(k, c, .385); return k;
}
function hela(c) {
  const k = kit(); gown(k, c, '#7f3f9a', '#0d1518', true); // living on her left, dead on her right
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; k.add('cloth', new THREE.ConeGeometry(.045, .13, 4), i % 2 ? '#1f2f36' : c.main, { p: [Math.sin(a) * .3, .045, Math.cos(a) * .3], r: [Math.PI - Math.cos(a) * .25, 0, Math.sin(a) * -.25], s: [1, 1, .4] }); }
  k.cyl('glaze', c.deep, [0, .575, 0], .143, .146, .06); k.ball('cloth', BONE, [0, .58, .14], .034, [1, 1.05, .8]); for (const s of [-1, 1]) k.ball('glow', c.glow, [s * .013, .584, .168], .008, 1, { g: .8 });
  for (let i = 0; i < 4; i++) k.tube('cloth', BONE, [[-.02, .77 - i * .043, .137], [-.09, .765 - i * .045, .118], [-.142, .735 - i * .045, .03]], .0125, { sides: 6 }); k.ball('cloth', c.skin, [0, .83, .01], .092, [1.15, .5, .85], { paint: (x, y, z, col) => { if (x < 0) col.set(BONE); else col.set('#f0d6c4'); } }); k.cyl('cloth', '#e4d2be', [0, .885, 0], .036, .044, .09);
  arm(k, c, 'armL', -1, [-.255, .72, .17], { from: [-.145, .79, 0], bone: BONE, sleeve: '#22333a', bend: .06 }); k.ball('glow', c.glow, [-.255, .82, .2], .048, 1, { g: .55 }); for (let i = 0; i < 3; i++) k.add('glow', new THREE.ConeGeometry(.032 - i * .006, .16 - i * .02, 7), c.glow, { p: [-.255 + (i - 1) * .032, .885 + (i === 1 ? .035 : 0), .2], r: [0, 0, -(i - 1) * .28], g: .4 });
  arm(k, c, 'staff', 1, [.235, .62, .16], { from: [.145, .79, 0], sleeve: '#7f3f9a', hand: '#f0d6c4', rad: .038, bend: .07, bracer: '#3a2147' }); // her sickle
  k.cyl('glaze', '#2f2823', [.238, .72, .19], .014, .016, .92, { seg: 9 }); k.tube('metal', '#cfe0e4', [[.238, 1.16, .19], [.2, 1.27, .2], [.08, 1.31, .22], [-.06, 1.24, .23]], .03, { taper: .12, sides: 5, len: 26 }); k.ball('cloth', BONE, [.238, 1.17, .19], .03);
  k.limb('sack', [0, .8, -.05]); cloak(k, c.main, [[.4, .0], [.36, .12], [.29, .34], [.235, .55], [.2, .68], [.165, .78], [.1, .84]], { gap: .95, lining: '#171f25', seg: 60, ragged: .13 });
  for (let i = 0; i < 9; i++) { const a = 1.1 + (Math.PI * 2 - 2.2) * i / 8, h = .16 + .08 * Math.sin(i / 8 * Math.PI); k.add('cloth', new THREE.ConeGeometry(.024, h, 5), BONE, { p: [Math.sin(a) * .16, .83 + h / 2, Math.cos(a) * .15], r: [Math.cos(a) * .45, 0, -Math.sin(a) * .45] }); } k.limb();
  k.limb('head', [0, .88, 0]); face(k, c, 1.005, .12, { skin: '#f0d6c4', hair: '#1f1a24', brow: '#1f1a24', nose: .4, half: true });
  k.ball('cloth', '#1f1a24', [.018, 1.03, -.03], .125, [1, 1.04, 1]); mane(k, '#2d2536', 1.05, .125, .36); for (let i = 0; i < 9; i++) k.lumps('cloth', '#1f1a24', [[.115 + Math.sin(i) * .006, 1.03 - i * .047, -.01 - i * .008, .036 - i * .0015]]); for (let i = 0; i < 6; i++) k.lumps('cloth', '#dfe5e2', [[-.117, 1.0 - i * .05, -.035 - i * .008, .026 - i * .003, [.7, 1.3, .8]]]);
  k.ring('metal', c.metal, [0, 1.09, -.01], .121, .016, { r: [Math.PI / 2 - .15, 0, 0] }); for (let i = 0; i < 9; i++) { const a = Math.PI * (i + .5) / 9, h = .09 + .17 * Math.sin(a) ** 2; k.add('glaze', new THREE.ConeGeometry(.02, h, 5), i % 2 ? '#a6fff0' : '#e8fbff', { p: [Math.cos(a) * .127, 1.1 + h / 2, -.01 + Math.sin(a) * .115], r: [Math.sin(a) * .12, 0, -Math.cos(a) * .22] }); } k.limb();
  k.lift(1.08, .085); base(k, c, .385); return k;
}

// ---------- The bishops ----------
function wing(k, s, white, gold) {
  const root = [s * .075, .78, -.13], wrist = [s * .27, 1.16, -.2]; k.tube('cloth', white, [root, [s * .13, .98, -.19], wrist, [s * .345, 1.06, -.22]], .036, { taper: .7, sides: 9 });
  const on = t => [root[0] + (wrist[0] - root[0]) * t, root[1] + (wrist[1] - root[1]) * Math.sin(t * Math.PI / 2) ** .9, root[2] + (wrist[2] - root[2]) * t];
  for (let i = 0; i < 9; i++) { const t = i / 8, a = i < 7 ? on(.2 + t * .92) : [s * (.29 + (i - 7) * .035), 1.13 - (i - 7) * .04, -.21]; feather(k, 'cloth', i % 2 ? '#e9dcc0' : white, a, [s * (.13 + t * .3), .4 - Math.sin(t * 2.6) * .17 + t * .08, -.24 - t * .045], .046, .28); }
  for (let i = 0; i < 8; i++) { const t = i / 7, a = on(.15 + t * .85); feather(k, 'cloth', i % 2 ? white : gold, a, [a[0] + s * .035, a[1] - .26, a[2] - .04], .04, .4); }
  for (let i = 0; i < 6; i++) { const a = on(.2 + i * .16); k.lumps('cloth', white, [[a[0], a[1], a[2] + .015, .042, [1, 1.2, .8]]]); }
}
export function valkyrie(c, bare) {
  const k = kit(), hair = '#f0b95a'; for (const s of [-1, 1]) { k.limb(s < 0 ? 'legL' : 'legR', [s * .07, .42, 0]); k.cyl('metal', c.steel, [s * .074, .17, 0], .056, .046, .24); k.ball('glaze', c.leather, [s * .076, .045, .04], .058, [.92, .7, 1.6]); k.ring('metal', c.metal, [s * .074, .29, 0], .058, .012); } k.limb();
  const red = new THREE.Color(c.deep); k.turn('cloth', c.main, [[.235, .2], [.22, .27], [.17, .44], [.135, .55]], { seg: 48, paint: (x, y, z, col) => col.lerp(red, Math.max(0, Math.sin(Math.atan2(z, x) * 12)) * .7) }); k.turn('cloth', c.deep, [[.13, .54], [.166, .44], [.215, .27], [.23, .2]], { seg: 48 }); k.ring('metal', c.metal, [0, .21, 0], .232, .012);
  k.turn('metal', c.metal, [[.137, .52], [.13, .58], [.15, .68], [.155, .74], [.11, .81], [.06, .845]], { s: [1, 1, .9] }); for (const s of [-1, 1]) k.ball('metal', '#ffd47c', [s * .062, .715, .105], .055, [1, .95, .7]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.box('glaze', i % 2 ? c.steel : c.leather, [Math.sin(a) * .158, .47, Math.cos(a) * .15], [.075, .13, .014], .006, { r: [-Math.cos(a) * .22, a, Math.sin(a) * .22] }); } k.cyl('glaze', c.leather, [0, .53, 0], .142, .145, .035);
  k.limb('wingL', [-.075, .8, -.13]); wing(k, -1, '#fff7e6', '#f3cf83'); k.limb('wingR', [.075, .8, -.13]); wing(k, 1, '#fff7e6', '#f3cf83'); k.limb();
  arm(k, c, 'armL', -1, [-.215, .56, .13], { sleeve: c.metal, bare: c.skin, rad: .042, from: [-.148, .77, 0], bracer: c.metal }); shield(k, c, [-.235, .53, .195], .13, [-.2, -.35, 0]);
  arm(k, c, 'staff', 1, [.235, .64, .14], { sleeve: c.metal, bare: c.skin, rad: .042, from: [.148, .77, 0], bracer: c.metal }); k.cyl('glaze', '#e8d5a8', [.235, .74, .17], .014, .016, 1.42, { seg: 9 }); k.add('metal', new THREE.ConeGeometry(.045, .2, 4), '#fffbe9', { p: [.235, 1.55, .17], s: [1, 1, .4] }); k.ball('glow', c.glow, [.235, 1.5, .17], .02, [1, 1.6, 1], { g: .8 }); k.tube('cloth', c.main, [[.235, 1.4, .17], [.29, 1.34, .12], [.27, 1.22, .08]], .016, { taper: .3, sides: 6 });
  k.cyl('cloth', c.skin, [0, .87, 0], .042, .05, .08); k.limb('head', [0, .88, 0]); face(k, c, .995, .118, { hair, brow: '#b9812f', nose: .4, smile: 1.5 }); k.ball('cloth', hair, [0, 1.02, -.025], .125, [1.02, 1, 1]); mane(k, hair, .98, .122, .3); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.ball('cloth', i % 2 ? hair : '#d18f33', [s * (.11 + Math.sin(i * .6) * .012), .97 - i * .045, .05 + Math.min(i, 3) * .018], .033 - i * .0016, [1, .9, 1]);
  k.add('metal', new THREE.SphereGeometry(.137, 24, 12, 0, 6.3, 0, 1.45), c.metal, { p: [0, 1.03, -.01], s: [1, 1.06, 1.03] }); k.add('metal', new THREE.ConeGeometry(.03, .12, 4), c.metal, { p: [0, 1.07, .13], r: [Math.PI, 0, 0], s: [1, 1, .35] });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) feather(k, 'cloth', i % 2 ? '#f3dcae' : '#fffaf0', [s * .125, 1.04 + i * .013, .0 - i * .008], [s * (.21 - i * .012), 1.16 + i * .055, -.07 - i * .022], .026, .4); k.limb();
  if (!bare) { k.lift(1.0, .085); base(k, c, .36); } return k;
}
export function seeress(c, bare) {
  const k = kit(), dark = '#1c2b33'; // no feet: she drifts over the ground in a ragged gown
  const cold = new THREE.Color('#0d161b'); k.turn('cloth', '#2a5a66', [[.27, .06], [.25, .12], [.2, .32], [.155, .5], [.15, .62], [.165, .72], [.11, .82], [.05, .86]], { seg: 60, paint: (x, y, z, col) => { col.lerp(cold, Math.max(0, Math.sin(Math.atan2(z, x) * 11)) * .85 * Math.min(1, (.85 - y) * 1.6)); if (y < .14) col.lerp(new THREE.Color(c.glow), .35); } });
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, h = rand(.08, .15); k.add('cloth', new THREE.ConeGeometry(.045, h, 4), i % 3 ? '#2a5a66' : c.main, { p: [Math.sin(a) * .25, .085 - h * .28, Math.cos(a) * .25], r: [Math.PI, a, 0], s: [1, 1, .35] }); }
  for (let i = 0; i < 9; i++) { const a = -1 + i * .25; k[i % 3 === 1 ? 'ball' : 'ball'](i % 3 === 1 ? 'glow' : 'cloth', i % 3 === 1 ? c.glow : BONE, [Math.sin(a) * .15, .73 - Math.cos(a) * .06, .02 + Math.cos(a) * .15], i % 3 === 1 ? .013 : .02, 1, { g: .7 }); } k.tube('cloth', c.leather, [[-.15, .55, .06], [0, .5, .16], [.15, .55, .06]], .018, { sides: 6 }); k.ball('cloth', BONE, [.05, .46, .18], .034, [.9, 1.1, 1]);
  k.limb('sack', [0, .8, -.05]); cloak(k, c.main, [[.31, .12], [.28, .26], [.235, .46], [.215, .62], [.2, .74], [.15, .83], [.095, .87]], { gap: .95, lining: dark, ragged: .14, seg: 56 }); for (let i = 0; i < 26; i++) { const a = 1.0 + (Math.PI * 2 - 2.0) * i / 25; feather(k, 'glaze', i % 2 ? '#1d2230' : '#343d55', [Math.sin(a) * .14, .86, Math.cos(a) * .14], [Math.sin(a) * .27, .7 - (i % 2) * .04, Math.cos(a) * .26], .036, .4); } k.limb();
  arm(k, c, 'armL', -1, [-.24, .68, .17], { from: [-.15, .78, 0], bone: c.skin, sleeve: '#1d2230', bend: .07 });
  arm(k, c, 'staff', 1, [.24, .64, .15], { from: [.15, .78, 0], bone: c.skin, sleeve: '#1d2230', bend: .07 }); k.tube('cloth', '#5b4a3a', [[.245, .06, .17], [.235, .5, .18], [.25, .95, .175], [.235, 1.3, .17]], .02, { sides: 8 });
  for (const [x, z] of [[.075, 0], [-.075, 0], [0, .075], [0, -.075]]) k.tube('cloth', '#5b4a3a', [[.235, 1.28, .17], [.235 + x, 1.37, .17 + z], [.235 + x * .75, 1.48, .17 + z * .75]], .012, { taper: .4, sides: 6 }); k.ball('glow', c.glow, [.235, 1.4, .17], .05, 1, { g: .6 }); k.add('glow', new THREE.ConeGeometry(.036, .14, 8), c.glow, { p: [.235, 1.48, .17], g: .4 }); for (let i = 0; i < 2; i++) { k.tube('cloth', c.trim, [[.235, 1.2 - i * .06, .18], [.28, 1.12 - i * .06, .17], [.285, 1.04 - i * .06, .175]], .006, { sides: 4 }); feather(k, 'glaze', '#343d55', [.285, 1.05 - i * .06, .175], [.29, .93 - i * .06, .17], .018, .4); }
  // a hood, a stag's skull over the brow, and eyes in the dark below
  k.limb('head', [0, .88, 0]); k.ball('cloth', '#0c1215', [0, .99, .02], .112, [1, 1.1, 1]); k.ball('cloth', c.skin, [0, .955, .075], .062, [1.05, 1, .75]); k.tube('glaze', '#233', [[-.03, .925, .122], [0, .922, .128], [.03, .925, .122]], .005, { sides: 4 }); for (const s of [-1, 1]) { k.ball('glow', c.glow, [s * .042, .992, .122], .015, [1.2, .75, 1], { g: .9 }); for (let i = 0; i < 6; i++) k.ball('cloth', i % 2 ? '#8b979b' : '#b8c1c0', [s * .1, .9 - i * .043, .1 + Math.min(i, 3) * .014], .022 - i * .0012); }
  k.add('cloth', new THREE.SphereGeometry(.145, 26, 16, .85 + Math.PI / 2, Math.PI * 2 - 1.7, 0, 2.2), c.main, { p: [0, 1.0, -.012], s: [1, 1.12, 1.06], r: [0, 0, 0] }); k.add('cloth', new THREE.ConeGeometry(.1, .2, 16), c.main, { p: [0, 1.11, -.1], r: [-.95, 0, 0] });
  k.ball('cloth', BONE, [0, 1.09, .095], .062, [1, .72, 1.1]); k.tube('cloth', BONE, [[0, 1.085, .11], [0, 1.045, .175], [0, 1.005, .205]], .04, { taper: .5, sides: 9 }); for (const s of [-1, 1]) { k.ball('cloth', '#10191c', [s * .04, 1.085, .135], .016); const S = [[s * .05, 1.12, .08], [s * .13, 1.2, .03], [s * .2, 1.32, .02], [s * .17, 1.47, .07]]; k.tube('cloth', '#cfc6a6', S, .02, { taper: .35, sides: 7 }); for (const [a, b] of [[S[1], [s * .2, 1.21, .12]], [S[2], [s * .29, 1.38, .06]], [[s * .19, 1.39, .04], [s * .11, 1.42, .12]]]) k.tube('cloth', '#cfc6a6', [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .01, (a[2] + b[2]) / 2], b], .014, { taper: .3, sides: 6 }); } k.limb();
  if (!bare) { k.lift(1.0, .085); base(k, c, .36); } return k;
}

// ---------- The knights ----------
function sleipnir(c) {
  const k = kit(), coat = '#d3d7de', shade = '#9aa2b0', mane = '#fffaf0', leg = (x, z, pts) => { k.tube('cloth', coat, pts.map(([y, dz]) => [x, y, z + dz]), .046, { taper: .62, sides: 9 }); const [y, dz] = pts[pts.length - 1]; k.cyl('metal', c.metal, [x, y + .008, z + dz], .033, .043, .05); k.fluff(mane, y + .06, .028, .018, 7, { p: [x, 0, z + dz] }); };
  for (const s of [-1, 1]) { const q = s < 0 ? 'L' : 'R'; k.limb('hind' + q, [s * .095, .46, -.2]); leg(s * .1, -.28, [[.44, 0], [.23, -.07], [.03, -.04]]); leg(s * .115, -.13, [[.44, 0], [.23, s * .03], [.03, s * .05]]); k.limb('fore' + q, [s * .095, .46, .16]); if (s > 0) { leg(.1, .24, [[.44, 0], [.42, .15], [.27, .15]]); leg(.115, .08, [[.44, 0], [.22, .02], [.03, 0]]); } else { leg(-.1, .24, [[.44, 0], [.22, .03], [.03, .02]]); leg(-.115, .08, [[.44, 0], [.22, -.02], [.03, -.05]]); } } k.limb();
  const grey = new THREE.Color(shade), dapple = (x, y, z, col) => { const u = Math.sin(x * 34 + z * 21) * Math.sin(y * 41 - z * 17) * Math.sin(z * 37 + x * 9); if (u > .12) col.lerp(grey, .75); }, barrel = new THREE.SphereGeometry(1, 44, 34);
  for (const [p, q] of [[[0, .52, -.02], [.166, .172, .324]], [[0, .55, -.24], [.163, .163, .155]], [[0, .54, .2], [.147, .163, .147]]]) k.add('cloth', barrel, coat, { p, s: q, paint: (x, y, z, col) => dapple(x * q[0], y * q[1], z * q[2], col) });
  k.limb('neck', [0, .62, .2]); k.tube('cloth', coat, [[0, .55, .19], [0, .8, .32], [0, 1.0, .37]], .124, { taper: .6, sides: 14 }); k.tube('cloth', coat, [[0, 1.02, .325], [0, .99, .42], [0, .88, .52], [0, .835, .55]], .09, { taper: .68, sides: 12 }); k.ball('cloth', shade, [0, .835, .55], .062, [1, .9, 1]); k.ball('cloth', coat, [0, 1.02, .34], .092);
  for (const s of [-1, 1]) { k.ball('glow', c.glow, [s * .075, 1.01, .41], .017, 1, { g: .5 }); k.ball('glaze', '#2b1a15', [s * .03, .845, .602], .011); k.add('cloth', new THREE.ConeGeometry(.03, .11, 8), coat, { p: [s * .05, 1.13, .31], r: [.1, 0, -s * .22], s: [1, 1, .6] }); k.tube('metal', c.metal, [[s * .055, .87, .54], [s * .085, .96, .42], [s * .085, 1.06, .32]], .009, { sides: 5 }); }
  k.ring('metal', c.metal, [0, .895, .505], .073, .012, { r: [.9, 0, 0] }); k.ring('metal', c.metal, [0, 1.055, .355], .082, .011, { r: [.3, 0, 0] }); k.add('metal', new THREE.OctahedronGeometry(.026), c.metal, { p: [0, 1.045, .445], s: [1, 1.4, .6] }); for (const [i, h] of [[18, .86], [3, .7]]) for (const l of runeLines(i, 0, 0, .1)) k.tube('glow', c.glow, l.map(([x, y]) => [.092 - (h - .7) * .12, h + y, .3 - (h > .8 ? -.03 : .03) + x]), .006, { sides: 4, len: Math.max(2, l.length * 2), g: .6 });
  for (let i = 0; i < 11; i++) { const t = i / 10; k.lumps('cloth', i % 2 ? mane : '#e6d9b8', [[Math.sin(i * 2) * .015 - .02, 1.13 - t * .42, .3 - t * .21 - Math.sin(t * 3) * .03, .058 - t * .008, [.75, 1.2, 1]]]); feather(k, 'cloth', i % 2 ? '#fff6e2' : '#dccba2', [-.03, 1.1 - t * .4, .3 - t * .2], [-.125 - (i % 3) * .015, .96 - t * .38, .26 - t * .2], .032, .5); } k.lumps('cloth', mane, [[0, 1.1, .4, .036, [.8, 1.3, .8]], [.01, 1.06, .44, .025, [.8, 1.4, .8]]]); k.limb();
  k.limb('tail', [0, .64, -.38]); k.tube('cloth', mane, [[0, .64, -.38], [0, .68, -.47], [0, .52, -.55], [0, .26, -.54]], .056, { taper: .5, sides: 9 }); for (const s of [-1, 1]) k.tube('cloth', '#dccba2', [[s * .02, .64, -.39], [s * .045, .65, -.47], [s * .04, .48, -.55], [s * .03, .24, -.56]], .024, { taper: .4, sides: 6 }); k.limb();
  k.add('cloth', new THREE.CylinderGeometry(.188, .206, .36, 28, 1, true, 0, Math.PI), c.main, { p: [0, .525, -.06], r: [Math.PI / 2, -Math.PI / 2, 0] }); for (const z of [-.235, .115]) k.ring('metal', c.metal, [0, .525, z], .2, .013, { r: [0, 0, 0], arc: Math.PI }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.lumps('metal', c.metal, [[s * .206, .5, -.2 + i * .07, .015]]);
  k.ball('glaze', c.leather, [0, .7, -.05], .1, [1, .5, 1.25]); k.tube('glaze', c.leather, [[-.09, .72, -.15], [0, .79, -.17], [.09, .72, -.15]], .024, { sides: 8 }); k.tube('metal', c.metal, [[-.05, .72, .06], [0, .79, .07], [.05, .72, .06]], .018, { sides: 7 }); k.fluff(c.fur, .7, .1, .03, 12, { p: [0, 0, -.05], sz: 1.15 });
  k.lift(1.0, .085); base(k, c); return k;
}
function fenrir(c) {
  const k = kit(), coat = '#5d7d8c', dark = '#2c3e4a', pale = '#a9c0c4', spike = (p, d, len, col = dark, w = .032) => { const { p: q, r } = between(p, [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len]); k.add('cloth', new THREE.ConeGeometry(w, len, 5), col, { p: q, r }); };
  const leg = (tag, x, z, pts, w = .064) => { k.limb(tag, [x, .42, z]); k.tube('cloth', coat, pts.map(([y, dz]) => [x, y, z + dz]), w, { taper: .6, sides: 10 }); const [, dz] = pts[pts.length - 1]; k.ball('cloth', dark, [x, .035, z + dz + .03], .055, [.95, .62, 1.35]); for (let i = -1; i <= 1; i++) k.add('glaze', new THREE.ConeGeometry(.011, .045, 5), '#eef2e6', { p: [x + i * .03, .022, z + dz + .105], r: [Math.PI / 2 + .3, 0, 0] }); };
  leg('foreL', -.115, .2, [[.44, -.02], [.22, .03], [.04, .04]]); leg('foreR', .115, .2, [[.44, 0], [.24, .1], [.05, .16]]); leg('hindL', -.105, -.24, [[.44, .03], [.27, -.1], [.12, -.1], [.04, -.05]], .072); leg('hindR', .105, -.24, [[.44, .03], [.27, -.05], [.12, -.08], [.04, .0]], .072); k.limb();
  k.ball('cloth', coat, [0, .5, .1], .2, [.95, 1.0, 1.2]); k.ball('cloth', coat, [0, .47, -.12], .165, [.92, .95, 1.4]); k.ball('cloth', coat, [0, .47, -.27], .15, [.95, 1, 1]); k.ball('cloth', pale, [0, .42, .15], .17, [.85, .9, 1.15]);
  for (let i = 0; i < 70; i++) { const z = rand(-.36, .28), a = rand(-1.35, 1.35), r = z > -.02 ? .195 : .155; spike([Math.sin(a) * r, .49 + Math.cos(a) * r, z], [Math.sin(a) * .5, Math.cos(a) * .45, -.75], rand(.08, .13), rand() < .45 ? coat : dark); } for (let i = 0; i < 9; i++) spike([0, .69 - i * .012, .26 - i * .07], [0, .85, -.5], .15 - i * .006, '#1b2831', .036);
  k.limb('neck', [0, .56, .24]); k.tube('cloth', coat, [[0, .52, .2], [0, .68, .31], [0, .8, .37]], .165, { taper: .72, sides: 14 }); for (let i = 0; i < 46; i++) { const a = rand(0, 6.283), t = rand(0, 1); spike([Math.cos(a) * (.16 - t * .03), .62 + t * .16 + Math.sin(a) * .1, .27 + t * .08 - Math.sin(a) * .07], [Math.cos(a) * .7, Math.sin(a) * .5, -.65], rand(.1, .16), rand() < .5 ? dark : coat, .036); }
  // the ribbon Gleipnir, snapped
  k.ring('metal', '#e2c27a', [0, .63, .27], .172, .016, { r: [Math.PI / 2 + .75, 0, 0] }); for (let i = 0; i < 5; i++) k.add('metal', new THREE.TorusGeometry(.026, .009, 6, 12), '#e2c27a', { p: [.1 + Math.sin(i) * .006, .56 - i * .046, .4 - i * .01], r: [0, i % 2 ? 1.5 : 0, .2], s: [1, 1.35, 1] });
  k.ball('cloth', coat, [0, .84, .4], .118, [1.02, .95, 1.05]); k.tube('cloth', coat, [[0, .845, .45], [0, .825, .55], [0, .805, .655]], .078, { taper: .62, sides: 11 }); k.tube('cloth', dark, [[0, .905, .47], [0, .865, .58], [0, .84, .665]], .028, { sides: 7 }); k.ball('glaze', '#11171a', [0, .835, .69], .026, [1.1, .85, .8]);
  for (const s of [-1, 1]) { k.ball('glow', c.glow, [s * .058, .878, .495], .019, [1.3, .75, 1], { g: .9 }); k.tube('cloth', dark, [[s * .02, .9, .525], [s * .06, .918, .5], [s * .095, .915, .45]], .017, { taper: .5, sides: 6 }); k.limb(s < 0 ? 'earL' : 'earR', [s * .07, .92, .36]); k.add('cloth', new THREE.ConeGeometry(.045, .15, 7), dark, { p: [s * .075, .985, .345], r: [-.35, 0, -s * .25], s: [1, 1, .55] }); k.add('cloth', new THREE.ConeGeometry(.025, .1, 6), pale, { p: [s * .076, .975, .368], r: [-.35, 0, -s * .25], s: [1, 1, .4] }); k.limb('neck'); for (let i = 0; i < 5; i++) spike([s * .1, .8 + i * .02, .4], [s * .75, -.15 + i * .1, -.65], .12, i % 2 ? dark : coat); for (let i = 0; i < 5; i++) k.add('glaze', new THREE.ConeGeometry(i === 0 ? .014 : .0095, i === 0 ? .065 : .036, 5), '#fbf7e8', { p: [s * (.034 + i * .006), .765 + i * .003, .64 - i * .036], r: [Math.PI, 0, 0] }); }
  k.limb('jaw', [0, .775, .46]); k.tube('cloth', dark, [[0, .765, .45], [0, .725, .54], [0, .7, .62]], .052, { taper: .6, sides: 9 }); k.tube('glaze', '#c84a5e', [[0, .775, .48], [0, .757, .56], [0, .728, .625]], .026, { taper: .6, sides: 7 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add('glaze', new THREE.ConeGeometry(i ? .009 : .013, i ? .032 : .055, 5), '#fbf7e8', { p: [s * (.03 + i * .005), .745 + i * .009, .625 - i * .035] }); k.limb();
  k.limb('tail', [0, .56, -.4]); k.tube('cloth', dark, [[0, .56, -.38], [0, .6, -.5], [0, .53, -.6], [0, .42, -.64]], .062, { taper: .55, sides: 9 }); for (let i = 0; i < 26; i++) { const t = rand(0, 1), a = rand(0, 6.283); spike([Math.cos(a) * .045, .58 - t * t * .15 + Math.sin(a) * .045, -.42 - t * .2], [Math.cos(a) * .5, -.3 + Math.sin(a) * .4, -.8], .12, rand() < .4 ? coat : dark, .03); } k.limb();
  k.lift(1.06, .085); base(k, c); return k;
}

// ---------- The rooks: ships ----------
const L = .47, halfW = z => .215 * Math.pow(Math.max(0, 1 - Math.abs(z / (L + .02)) ** 2.3), .62), keel = z => .06 + .2 * Math.abs(z / L) ** 3, rail = z => .27 + .2 * Math.abs(z / L) ** 2.6;
export function ship(c, { bare, big } = {}) {
  const k = kit(), n = 26, m = 12, dead = c.dead, wood = new THREE.Color(c.wood), dark = new THREE.Color(dead ? '#1a2326' : '#4a2d18'), P0 = (i, j, inset = 0) => { const z = -L + 2 * L * i / n, t = -1 + 2 * j / m, w = Math.max(0, halfW(z) - inset), a = t * Math.PI / 2; return [Math.sin(a) * w * (1 - .12 * Math.cos(a)), keel(z) + inset * 1.2 + (rail(z) - keel(z) - inset * 1.2) * (1 - Math.cos(a)) ** 1.15, z]; };
  for (const inner of [0, 1]) { const pos = [], strake = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = inner * .018, a = P0(i, j, q), b = P0(i + 1, j, q), d = P0(i + 1, j + 1, q), e = P0(i, j + 1, q); pos.push(...(inner ? [a, d, b, a, e, d] : [a, b, d, a, d, e]).flat()); for (let v = 0; v < 6; v++) strake.push(j); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.computeVertexNormals(); k.add('cloth', geo, c.wood, { paint: (x, y, z, col, i) => { col.copy(inner ? dark : wood); if (!inner && strake[i] % 2) col.lerp(dark, .5); } }); }
  for (const s of [-1, 1]) { const line = []; for (let i = 1; i < 16; i++) { const z = -L + 2 * L * i / 16; line.push([s * halfW(z) * 1.0, rail(z) + .004, z]); } k.tube(dead ? 'cloth' : 'metal', dead ? BONE : c.metal, line, .012, { sides: 6, len: 40 }); }
  k.tube('cloth', dead ? '#1a2326' : '#4a2d18', Array.from({ length: 13 }, (_, i) => { const z = -L + 2 * L * i / 12; return [0, keel(z) - .008, z]; }), .018, { sides: 6, len: 40 });
  k.box('cloth', dead ? '#2b3638' : '#a97744', [0, .17, 0], [.27, .02, .56], .008); for (let i = 0; i < 5; i++) k.box('cloth', dead ? '#1f2a2c' : '#6b4424', [0, .22, -.24 + i * .12], [halfW(-.24 + i * .12) * 1.8, .022, .04], .006);
  if (dead) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -.3 + i * .12, w = halfW(z); k.tube('cloth', BONE, [[s * .03, keel(z) - .012, z], [s * w * .75, keel(z) + .04, z], [s * w * 1.04, .2, z], [s * w * 1.02, rail(z) + .07, z]], .013, { taper: .6, sides: 6 }); } // ribs outside
  // the stem rises into a dragon's head, the stern into a curl
  k.tube('cloth', c.wood, [[0, keel(L) - .06, L - .1], [0, .36, L + .0], [0, .58, L + .015], [0, .74, L - .02], [0, .82, L + .05]], .042, { taper: .8, sides: 10, len: 30 });
  k.tube(dead ? 'cloth' : 'metal', dead ? BONE : c.metal, [[0, .42, L - .045], [0, .58, L - .032], [0, .74, L - .066]], .014, { sides: 6 }); if (!dead) for (let i = 0; i < 6; i++) k.add('metal', new THREE.ConeGeometry(.018, .05, 4), c.metal, { p: [0, .5 + i * .055, L - .045 - Math.max(0, i - 3) * .008], r: [-1.6, 0, 0] });
  if (dead) { // a horse's skull, with lights where the eyes were
    k.ball('cloth', BONE, [0, .85, L + .055], .064, [.85, .95, 1.1]); k.tube('cloth', BONE, [[0, .845, L + .08], [0, .81, L + .15], [0, .77, L + .19]], .05, { taper: .55, sides: 9 }); for (const s of [-1, 1]) { k.ball('cloth', '#10191c', [s * .044, .86, L + .085], .024); k.ball('glow', c.glow, [s * .052, .86, L + .092], .013, 1, { g: .9 }); for (let i = 0; i < 4; i++) k.box('cloth', '#f4efda', [s * .016, .755 - i * .001 + (3 - i) * .012, L + .185 - i * .022], [.01, .022, .012], .002); k.tube('cloth', '#cfc6a6', [[s * .04, .9, L + .03], [s * .1, .97, L + .0], [s * .12, 1.05, L + .04]], .016, { taper: .25, sides: 6 }); }
  } else {
    k.ball('cloth', c.main, [0, .835, L + .06], .058, [.95, .9, 1.15]); k.tube('cloth', c.main, [[0, .845, L + .07], [0, .85, L + .14], [0, .835, L + .19]], .042, { taper: .75, sides: 9 }); k.tube('cloth', c.main, [[0, .8, L + .08], [0, .775, L + .13], [0, .765, L + .17]], .028, { taper: .6, sides: 8 }); k.ball('metal', c.metal, [0, .865, L + .2], .02); for (const s of [-1, 1]) { k.ball('glow', c.glow, [s * .042, .865, L + .095], .013, 1, { g: .8 }); k.tube('metal', c.metal, [[s * .03, .885, L + .05], [s * .06, .95, L + .0], [s * .05, 1.02, L - .01]], .015, { taper: .25, sides: 6 }); for (let i = 0; i < 3; i++) k.add('glaze', new THREE.ConeGeometry(.007, .026, 4), '#fff8e6', { p: [s * .022, .812, L + .165 - i * .025], r: [Math.PI, 0, 0] }); } k.tube('glaze', '#e2482e', [[0, .8, L + .14], [0, .8, L + .2], [0, .82, L + .235]], .011, { taper: .4, sides: 5 });
  }
  k.tube('cloth', c.wood, [[0, keel(L) - .06, -L + .1], [0, .36, -L], [0, .58, -L - .015], [0, .74, -L + .03], [0, .74, -L + .11], [0, .67, -L + .1], [0, .67, -L + .06]], .04, { taper: .45, sides: 9, len: 40 });
  // mast, yard and a filled sail
  k.cyl('cloth', c.wood, [0, .7, -.02], .017, .023, 1.1, { seg: 9 }); k.cyl('cloth', c.wood, [0, 1.16, .012], .014, .014, .6, { r: [0, 0, Math.PI / 2], seg: 8 }); k.ball('metal', c.metal, [0, 1.27, -.02], .028);
  const S = 21, sail = (back) => { const g = new THREE.PlaneGeometry(.58, .62, S, S).toNonIndexed(), a = g.attributes.position, keepP = [], cx = i => (a.getX(i) + a.getX(i + 1) + a.getX(i + 2)) / 3, cy = i => (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3; const tint = []; for (let i = 0; i < a.count; i += 3) { const x = cx(i), y = cy(i), hole = dead && (Math.hypot(x - .13, y + .1) < .062 || Math.hypot(x + .15, y - .08) < .045 || y < -.31 + .075 * (1 + Math.sin(x * 38)) * .8 + Math.max(0, Math.sin(x * 17)) * .05); if (hole) continue; for (const j of back ? [0, 2, 1] : [0, 1, 2]) keepP.push(a.getX(i + j) * (1 - .1 * (a.getY(i + j) / .62 - .5) * -1), a.getY(i + j), Math.cos(a.getX(i + j) / .58 * 2.6) * .1 * Math.cos((a.getY(i + j) + .06) / .62 * 2.4) + .012); const band = Math.floor((x + .29) / .58 * 7); const c0 = dead ? (band % 2 ? '#2a4e55' : '#3d6d72') : band % 2 ? c.main : c.trim; tint.push(c0, c0, c0); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(keepP), 3)); q.computeVertexNormals(); k.add('cloth', q, '#fff', { p: [0, .85, .01], paint: (x, y, z, col, i) => col.set(tint[i]) }); };
  k.limb('sail', [0, 1.16, 0]); sail(false); sail(true); if (dead) { for (const l of runeLines(8, 0, .87, .22)) k.tube('glow', c.glow, l.map(([x, y]) => [x, y, .122]), .009, { sides: 4, len: l.length * 3, g: .45 }); } else {
    const bird = new THREE.Shape(); [[0, .15], [.03, .11], [.035, .06], [.1, .13], [.19, .15], [.17, .09], [.2, .07], [.15, .03], [.16, 0], [.1, -.02], [.045, -.03], [.07, -.13], [.02, -.1], [0, -.14], [-.02, -.1], [-.07, -.13], [-.045, -.03], [-.1, -.02], [-.16, 0], [-.15, .03], [-.2, .07], [-.17, .09], [-.19, .15], [-.1, .13], [-.035, .06], [-.05, .115]].forEach(([x, y], i) => bird[i ? 'lineTo' : 'moveTo'](x, y));
    const flat = new THREE.ShapeGeometry(bird).toNonIndexed(), fine = []; { const a = flat.attributes.position, V = i => [a.getX(i), a.getY(i)], cut = (p, q, w, d) => { if (!d) return fine.push(...p, 0, ...q, 0, ...w, 0); const h = (m, n) => [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2], pq = h(p, q), qw = h(q, w), wp = h(w, p); cut(p, pq, wp, d - 1); cut(pq, q, qw, d - 1); cut(wp, qw, w, d - 1); cut(pq, qw, wp, d - 1); }; for (let i = 0; i < a.count; i += 3) cut(V(i), V(i + 1), V(i + 2), 2); }
    for (const back of [0, 1]) { const g = new THREE.BufferGeometry(), a = [...fine]; for (let i = 0; i < a.length; i += 3) a[i + 2] = Math.cos(a[i] / .58 * 2.6) * .1 * Math.cos((a[i + 1] - .02 + .06) / .62 * 2.4) + .012 + (back ? -.006 : .006); if (back) for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) [a[i + 3 + j], a[i + 6 + j]] = [a[i + 6 + j], a[i + 3 + j]]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); g.computeVertexNormals(); k.add('cloth', g, '#1c1a24', { p: [0, .83, .01] }); }
  } k.limb();
  for (const s of [-1, 1]) { k.tube('cloth', '#d8c9a2', [[s * .28, 1.15, .01], [s * .2, .7, -.12], [s * .14, .3, -.3]], .005, { sides: 4 }); k.tube('cloth', '#d8c9a2', [[0, 1.2, -.02], [0, .85, s * .24 - .01], [0, .56, s * (L - .03)]], .005, { sides: 4 }); }
  k.limb('flag', [0, 1.3, -.02]); flag(k, [0, 1.33, -.02], -.2, .07, () => dead ? c.glow : c.metal, 10, 3); k.limb();
  // shields along the rail, oars below them
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const z = -.26 + i * .13, w = halfW(z) + .014, col = dead ? ['#27363c', c.main, '#59686c'][i % 3] : [c.main, c.metal, c.trim][i % 3]; k.cyl('cloth', col, [s * w, rail(z) + .005, z], .058, .058, .016, { r: [0, 0, Math.PI / 2], seg: 18 }); k.ring('metal', dead ? '#7f9096' : c.steel, [s * (w + .006), rail(z) + .005, z], .058, .007, { r: [0, Math.PI / 2, 0], seg: 18 }); k.ball('metal', c.metal, [s * (w + .012), rail(z) + .005, z], .017); }
    k.limb(s < 0 ? 'oarL' : 'oarR', [s * .2, .29, 0]); for (let i = 0; i < 4; i++) { const z = -.2 + i * .13; k.tube('cloth', dead ? '#6d6a5a' : '#c49a5f', [[s * .12, .32, z + .01], [s * .27, .22, z - .012], [s * .37, .13, z - .03]], .009, { sides: 5 }); k.box('cloth', dead ? '#6d6a5a' : '#c49a5f', [s * .385, .115, z - .033], [.075, .012, .035], .004, { r: [0, 0, s * -.55] }); } k.limb(); }
  if (dead) for (const z of [-.42, .3]) { k.cyl('metal', '#6d7f86', [.0, z < 0 ? .6 : .46, z], .03, .03, .012); k.ball('glow', c.glow, [0, z < 0 ? .56 : .42, z], .03, 1, { g: .6 }); }
  if (big) return k;
  if (!bare) { k.lift(1.0, .1); const r = .395, sea = dead ? ['#17555c', '#2c8c90', '#b7f5e6'] : ['#1d5c86', '#3c8fc0', '#f2fbff']; k.stand(() => { k.turn('glaze', c.main, [[0, 0], [r, 0], [r + .012, .03], [r - .015, .075], [0, .085]], { sharp: true }); k.ring('metal', c.metal, [0, .078, 0], r - .03, .016); k.cyl('glaze', sea[0], [0, .092, 0], r - .05, r - .04, .03, { seg: 30 }); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; k.ball('glaze', sea[1], [Math.cos(a) * .27, .1, Math.sin(a) * .29], .055, [1, .5, 1]); if (i % 2) k.ball('cloth', sea[2], [Math.cos(a) * .3, .122, Math.sin(a) * .315], .028, [1.4, .6, 1]); } }); }
  return k;
}

// ---------- The pawns ----------
function viking(c) {
  const k = kit(); man(k, c, {}); for (let row = 0; row < 2; row++) k.fluff(row ? c.fur : c.fur2, .78 + row * .05, .17 - row * .045, .052, 13, { sz: .9 }); k.limb('sack', [0, .8, -.06]); cloak(k, c.main, [[.262, .27], [.25, .4], [.235, .6], [.215, .74], [.14, .82]], { gap: 1.45, lining: c.deep, hem: c.metal, seg: 26 }); k.limb();
  arm(k, c, 'armL', -1, [-.235, .56, .14], { bare: c.skin }); shield(k, c, [-.25, .53, .21], .215, [-.28, -.42, 0]);
  arm(k, c, 'staff', 1, [.245, .6, .15], { bare: c.skin }); k.limb('axe', [.172, .765, 0]); axe(k, c, [.25, .34, .19], [.25, 1.17, .16], { size: 1.35 });
  k.limb('head', [0, .88, 0]); face(k, c, 1.0, .132, { nose: 1.5 }); beard(k, c.hair, 1.0, .132, { long: 1, braid: 1, ring: c.metal }); k.ball('cloth', c.hair, [0, .99, -.04], .132, [1, 1, 1]); mane(k, c.hair, .96, .13, .17, 7); helm(k, c, 1.035, .134); k.limb();
  k.lift(.76, .085); base(k, c, .32); return k;
}
function draugr(c) {
  const k = kit(), cold = '#2a4a52';
  for (const s of [-1, 1]) { k.limb(s < 0 ? 'legL' : 'legR', [s * .08, .4, 0]); k.cyl('cloth', s < 0 ? BONE : cold, [s * .082, .24, 0], s < 0 ? .026 : .07, s < 0 ? .024 : .056, .32); if (s < 0) { k.ball('cloth', BONE, [s * .082, .25, .01], .038); for (let i = 0; i < 3; i++) k.ball('cloth', BONE, [s * .082 + (i - 1) * .024, .022, .075], .018, [1, .8, 2]); k.ball('cloth', BONE, [s * .082, .035, .01], .034); } else { k.ball('glaze', c.leather, [s * .086, .05, .04], .064, [.95, .72, 1.6]); for (let i = 0; i < 3; i++) k.ring('cloth', c.trim, [s * .084, .15 + i * .045, 0], .062, .009, { r: [Math.PI / 2 + .25, 0, 0], seg: 16 }); } } k.limb();
  k.turn('cloth', c.main, [[0, .34], [.18, .34], [.165, .42], [.15, .5], [.13, .56], [0, .57]], { s: [1, 1, .9] }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.add('cloth', new THREE.ConeGeometry(.045, rand(.1, .19), 4), i % 3 ? c.main : cold, { p: [Math.sin(a) * .165, .3, Math.cos(a) * .15], r: [Math.PI, a, 0], s: [1, 1, .35] }); }
  // an open rib cage with a cold light inside it
  k.ball('cloth', '#0e1a1d', [0, .69, -.015], .125, [1.05, 1.05, .75]); k.ball('glow', c.glow, [0, .66, .035], .05, 1, { g: .35 }); k.tube('cloth', BONE, [[0, .52, .0], [0, .66, -.09], [0, .84, -.02]], .03, { sides: 7 }); k.box('cloth', BONE, [0, .7, .128], [.035, .17, .02], .01); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.tube('cloth', BONE, [[s * .012, .765 - i * .044, .13], [s * .1, .76 - i * .05, .105], [s * .148, .755 - i * .048, .0], [s * .08, .765 - i * .044, -.1]], .015, { sides: 6 });
  k.cyl('glaze', c.leather, [0, .52, 0], .158, .16, .045, { s: [1, 1, .92] }); k.ring('metal', c.metal, [0, .52, .15], .028, .01, { r: [0, 0, 0] }); for (const s of [-1, 1]) k.ball('metal', '#6d7f86', [s * .17, .8, 0], .068, [1.1, .7, 1]); k.fluff(c.fur2, .83, .12, .045, 11, { sz: .9 }); k.limb('sack', [0, .8, -.06]); cloak(k, c.main, [[.262, .29], [.25, .4], [.235, .6], [.215, .74], [.14, .82]], { gap: 1.45, lining: '#1a2329', ragged: .13, seg: 30 }); k.limb();
  arm(k, c, 'armL', -1, [-.235, .56, .14], { bone: BONE, sleeve: '#6d7f86' }); shield(k, c, [-.25, .53, .21], .205, [-.28, -.42, .3], { torn: true });
  arm(k, c, 'staff', 1, [.245, .6, .15], { bone: BONE, sleeve: '#6d7f86' }); k.limb('axe', [.172, .765, 0]); axe(k, c, [.25, .34, .19], [.25, 1.17, .16], { size: 1.35, dead: true });
  k.limb('head', [0, .88, 0]); skull(k, c, 1.0, .13); helm(k, c, 1.04, .132, { cracked: true }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.lumps('cloth', '#b9c6c2', [[s * (.12 + i * .003), .97 - i * .045, -.05 - i * .01, .026 - i * .003, [.7, 1.4, .8]]]); k.limb();
  k.lift(.76, .085); base(k, c, .32); return k;
}

const MAKE = { [P]: c => c.dead ? draugr(c) : viking(c), [N]: c => c.dead ? fenrir(c) : sleipnir(c), [B]: c => c.dead ? seeress(c) : valkyrie(c), [R]: c => ship(c), [Q]: c => c.dead ? hela(c) : freyja(c), [K]: c => c.dead ? loki(c) : odin(c) };
export const NORSE_PIECES = {
  id: 'norse', height: { [P]: 1.12, [N]: 1.25, [B]: 1.6, [R]: 1.42, [Q]: 1.5, [K]: 1.72 }, make: p => MAKE[Math.abs(p)](p > 0 ? AES : HEL),
  who: {
    1: { [K]: 'Odin', [Q]: 'Freyja', [R]: 'Longship', [B]: 'Valkyrie', [N]: 'Sleipnir', [P]: 'Viking' },
    [-1]: { [K]: 'Loki', [Q]: 'Hel', [R]: 'Ghost ship', [B]: 'Dead seeress', [N]: 'Fenrir', [P]: 'Draugr' },
  },
};
