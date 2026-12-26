// Emberhold: a human kingdom against an orc warband. Big shoulders, big weapons, bright paint. Every piece faces +z.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { P, N, B, R, Q, K } from './engine.js';
import { between, feather, cloak, face, mane, beard } from './norse-pieces.js';

export const HUM = {
  main: '#2a62d8', deep: '#142f78', trim: '#f4efdf', metal: '#f4b93e', steel: '#d4deea', leather: '#7a4a2a', fur: '#e9e4da', fur2: '#c9c2b4', skin: '#ffd0ac', hair: '#8a4f24', glow: '#6fd4ff', stone: '#d9d8e2',
};
export const ORC = {
  main: '#b9281c', deep: '#5a1510', trim: '#eadcb6', metal: '#c98a3a', steel: '#777883', leather: '#5b3823', fur: '#6b4a34', fur2: '#46301f', skin: '#6ca63a', skin2: '#4f8a29', hair: '#1f1a1c', glow: '#a4ff3c', fire: '#ff7a24', iron: '#4a4850', wood: '#6e4629', orc: true,
};
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const kit = () => { const k = new Kit(); k.coarse = .07; return k; };
const cone = (k, f, colour, a, b, r, seg = 7, o = {}) => { const q = between(a, b); return k.add(f, new THREE.ConeGeometry(r, q.len, seg), colour, { p: q.p, r: q.r, ...o }); };
const rod = (k, f, colour, a, b, r1, r2 = r1, seg = 10, o = {}) => { const q = between(a, b); return k.cyl(f, colour, q.p, r2, r1, q.len, { r: q.r, seg, ...o }); };
const shade = (c, v) => new THREE.Color(c).multiplyScalar(v);
// A cut crystal, standing or tilted.
export function crystal(k, colour, a, b, r, g = .55, seg = 6) {
  const q = between(a, b); k.add('glow', new THREE.LatheGeometry([[0, -.5], [r, -.18], [r * .92, .22], [0, .5]].map(([x, y]) => new THREE.Vector2(x, y * q.len)), seg).toNonIndexed(), colour, { p: q.p, r: q.r, g, paint: (x, y, z, c, i) => { c.multiplyScalar([.55, 1, .75, 1.25, .65, .9][Math.floor(i / 6) % 6]); } });
}
export function skullOf(k, [x, y, z], r, { bone = '#e6dcc0', eyes, horns, ry = 0 } = {}) {
  const at = (a, b, c) => [x + a * cos(ry) + c * sin(ry), y + b, z - a * sin(ry) + c * cos(ry)];
  k.ball('cloth', bone, at(0, r * .1, 0), r, [1, .95, 1.02]); k.box('cloth', bone, at(0, -r * .62, r * .4), [r * 1.05, r * .55, r * .85], r * .12, { r: [0, ry, 0] });
  for (const s of [-1, 1]) { k.ball('cloth', '#1a100e', at(s * r * .4, r * .08, r * .78), r * .29); if (eyes) k.ball('glow', eyes, at(s * r * .4, r * .08, r * .98), r * .13, 1, { g: .8 }); k.tube('cloth', '#f4ecd4', [at(s * r * .42, -r * .7, r * .8), at(s * r * .62, -r * .5, r * 1.12), at(s * r * .6, -r * .05, r * 1.18)], r * .13, { taper: .15, sides: 6, len: 8 }); if (horns) k.tube('cloth', '#3b2c22', [at(s * r * .8, r * .4, 0), at(s * r * 1.8, r * .7, -r * .1), at(s * r * 2.1, r * 1.6, r * .2)], r * .3, { taper: .08, sides: 7, len: 12 }); }
  for (let i = 0; i < 4; i++) k.box('cloth', '#fffbe9', at((i - 1.5) * r * .2, -r * .55, r * .84), [r * .14, r * .22, r * .08], .003);
}
function base(k, c, r = .37) {
  k.stand(() => {
    if (c.orc) {
      k.cyl('cloth', c.iron, [0, .035, 0], r, r + .015, .07, { seg: 10 }); k.cyl('glaze', c.main, [0, .076, 0], r - .05, r - .05, .02, { seg: 10 }); k.ring('metal', '#8a8791', [0, .07, 0], r - .035, .018, { seg: 10 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .314; cone(k, 'cloth', c.trim, [cos(a) * (r - .01), .035, sin(a) * (r - .01)], [cos(a) * (r + .075), .05, sin(a) * (r + .075)], .026, 6); }
    } else {
      k.turn('glaze', c.main, [[0, 0], [r, 0], [r + .012, .03], [r - .015, .075], [0, .085]], { sharp: true, seg: 40 }); k.ring('metal', c.metal, [0, .078, 0], r - .03, .018); k.ring('metal', c.metal, [0, .012, 0], r + .004, .014);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.add('metal', new THREE.OctahedronGeometry(.034), c.metal, { p: [cos(a) * (r + .006), .04, sin(a) * (r + .006)], s: [1, .9, 1] }); }
    }
  });
}

// ---------- People ----------
function legs(k, c, { w = .1, pants = c.deep, plate = c.steel, bare } = {}) {
  for (const s of [-1, 1]) {
    k.limb(s < 0 ? 'legL' : 'legR', [s * w, .42, 0]); k.cyl('cloth', bare ? c.skin : pants, [s * w, .31, 0], .092, .076, .22);
    k.cyl('metal', plate, [s * w, .165, 0], .074, .094, .19, { seg: 14 }); k.ring('metal', c.metal, [s * w, .258, 0], .08, .014, { seg: 18 }); k.ball('metal', c.metal, [s * w, .275, .066], .042, [1, 1.1, .7]);
    k.ball(c.orc ? 'glaze' : 'metal', c.orc ? c.leather : plate, [s * w * 1.05, .052, .05], .08, [.98, .72, 1.6]); k.box('cloth', '#1d1512', [s * w * 1.05, .013, .045], [.13, .026, .24], .01); if (c.orc) for (const q of [-.03, .03]) cone(k, 'cloth', c.trim, [s * w + q, .05, .15], [s * w + q * 1.3, .04, .225], .02, 5);
  } k.limb();
}
// Three plates over each shoulder, edged in gold, or black iron with spikes.
function pauldron(k, c, s, [x, y, z], r, { spikes = c.orc ? 3 : 0, col = c.orc ? c.iron : c.main, crest } = {}) {
  for (let i = 2; i >= 0; i--) {
    const q = r * (1 + i * .07), p = [s * (x + i * r * .24), y - i * r * .34, z], t = -s * (.28 + i * .24);
    k.add(c.orc ? 'cloth' : 'glaze', new THREE.SphereGeometry(q, 18, 9, 0, TAU, 0, 1.45), i % 2 ? shade(col, .72) : col, { p, r: [0, 0, t], s: [1.08, .86, 1.16] });
    k.add('metal', new THREE.TorusGeometry(q, r * .085, 6, 26), c.metal, { p: [p[0] - sin(t) * q * .1, p[1] + cos(t) * q * .1, z], r: [Math.PI / 2, t, 0], s: [1.08, 1.16, 1] });
  }
  for (let i = 0; i < spikes; i++) { const a = (i - (spikes - 1) / 2) * .75; cone(k, 'cloth', c.trim, [s * (x + r * .2), y + r * .62, z + sin(a) * r * .6], [s * (x + r * .75), y + r * (1.75 - Math.abs(a) * .3), z + sin(a) * r * 1.25], r * .23, 7); }
  if (crest) { k.add('metal', new THREE.SphereGeometry(r * .3, 14, 10), c.metal, { p: [s * (x + r * .62), y + r * .45, z + r * .5], s: [1, 1, .6] }); k.ball('glow', c.glow, [s * (x + r * .68), y + r * .47, z + r * .68], r * .15, 1, { g: .6 }); }
}
function torso(k, c, { plate = c.steel, bare, fat = 1 } = {}) {
  const w = fat; k.turn(bare ? 'cloth' : 'metal', bare ? c.skin : plate, [[0, .4], [.15 * w, .41], [.165 * w, .5], [.2 * w, .63], [.215 * w, .72], [.16 * w, .81], [0, .85]], { s: [1.04, 1, .82] });
  if (bare) { for (const s of [-1, 1]) { k.ball('cloth', c.skin, [s * .085 * w, .705, .115 * w], .092 * w, [1.05, .8, .62]); for (let i = 0; i < 2; i++) k.ball('cloth', shade(c.skin, .94), [s * .045 * w, .585 - i * .07, .145 * w], .042, [1.1, .85, .5]); } }
  k.cyl('glaze', c.leather, [0, .445, 0], .172 * w, .178 * w, .062, { s: [1.04, 1, .86] }); k.box('metal', c.metal, [0, .445, .15 * w], [.1, .082, .034], .012); if (!c.orc) k.ball('glow', c.glow, [0, .445, .172 * w], .021, 1, { g: .5 });
}
function tabard(k, c, { col = c.main, len = .36, ragged } = {}) {
  for (const back of [0, 1]) for (const [w, q, cc] of [[.78, 0, c.metal], [.66, .006, col]]) k.add('cloth', new THREE.CylinderGeometry(.172 + q, .222 + q, len - (q ? .02 : 0), 14, 1, true, back * Math.PI - w / 2, w), cc, { p: [0, .43 - len / 2 + (q ? .01 : 0), 0], s: [1, 1, .9] });
  if (ragged) for (let i = 0; i < 5; i++) { const a = (i - 2) * .15; k.add('cloth', new THREE.ConeGeometry(.026, .09, 4), col, { p: [sin(a) * .226, .43 - len - .03, cos(a) * .205], r: [Math.PI, a, 0], s: [1, 1, .3] }); }
}
// The sun of Emberhold, or the broken tusk of the warband.
function sun(k, c, p, r, tilt = 0) { k.add('metal', new THREE.CylinderGeometry(r * .5, r * .5, .014, 18), c.metal, { p, r: [Math.PI / 2 + tilt, 0, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.add('metal', new THREE.ConeGeometry(r * .17, r * (i % 2 ? .42 : .6), 4), c.metal, { p: [p[0] + sin(a) * r * .78, p[1] + cos(a) * r * .78, p[2]], r: [0, 0, -a], s: [1, 1, .4] }); } }
function arm(k, c, tag, s, to, { from = [s * .235, .735, 0], w = .066, sleeve, glove = c.steel, hand, bend = .06 } = {}) {
  k.limb(tag, from); const mid = [(from[0] + to[0]) / 2 + s * bend, (from[1] + to[1]) / 2 - .03, (from[2] + to[2]) / 2 - .025], col = sleeve || (c.orc ? c.skin : c.deep);
  k.tube('cloth', col, [from, mid, to], w, { sides: 11, len: 14, taper: .88 }); k.ball('cloth', col, from, w * 1.25); if (c.orc && !sleeve) k.ball('cloth', c.skin, [(from[0] + mid[0]) / 2 + s * .012, (from[1] + mid[1]) / 2, (from[2] + mid[2]) / 2 + .015], w * 1.18, [1, 1.35, 1]);
  const q = between(mid, to); if (glove) { k.cyl(c.orc ? 'glaze' : 'metal', c.orc ? c.leather : glove, q.p, w * 1.12, w * 1.3, q.len * .8, { r: q.r, seg: 14 }); const e = between(mid, [mid[0] * .75 + to[0] * .25, mid[1] * .75 + to[1] * .25, mid[2] * .75 + to[2] * .25]); k.cyl('metal', c.metal, e.p, w * 1.36, w * 1.36, .022, { r: e.r, seg: 14 }); }
  k.ball('cloth', hand || c.skin, [to[0], to[1], to[2] + .012], w * 1.08, [1, 1.05, 1.05]); for (let i = 0; i < 4; i++) k.ball('cloth', hand || c.skin, [to[0] - s * w * .35, to[1] + (i - 1.5) * w * .42, to[2] + w * 1.0], w * .33);
}
// Heavy jaw, tusks, a brow like a shelf.
function orcFace(k, c, y, r, { paint, topknot = 1, eyes = '#ffd23c', female } = {}) {
  k.ball('cloth', c.skin, [0, y, 0], r, [1.02, 1, .98]); k.ball('cloth', c.skin, [0, y - r * .5, r * .32], r * (female ? .66 : .82), [1.08, .66, .92]); k.tube('cloth', shade(c.skin, .86), [[-r * .8, y + r * .28, r * .62], [0, y + r * .2, r * 1.02], [r * .8, y + r * .28, r * .62]], r * .17, { sides: 8, len: 14 });
  k.ball('cloth', shade(c.skin, .95), [0, y - r * .02, r * 1.02], r * .2, [1.35, .85, .8]); for (const s of [-1, 1]) k.ball('cloth', '#26400f', [s * r * .11, y - r * .08, r * 1.15], r * .05);
  k.tube('cloth', '#2c1410', [[-r * .5, y - r * .42, r * .82], [0, y - r * .36, r * 1.09], [r * .5, y - r * .42, r * .82]], r * .06, { sides: 6, len: 10 });
  for (const s of [-1, 1]) {
    k.ball('cloth', '#1a1408', [s * r * .38, y + r * .1, r * .83], r * .19, [1.15, .75, .6]); k.ball('glow', eyes, [s * r * .38, y + r * .09, r * .93], r * .095, [1.3, .8, .6], { g: .55 });
    k.tube('cloth', '#fff6dc', [[s * r * .4, y - r * .48, r * .86], [s * r * .56, y - r * .3, r * 1.08], [s * r * (female ? .48 : .55), y + r * (female ? -.12 : .08), r * 1.1]], r * (female ? .09 : .14), { taper: .15, sides: 7, len: 10 }); k.ring('metal', c.metal, [s * r * .44, y - r * .42, r * .93], r * .13, r * .035, { r: [1.1, 0, 0], seg: 12 });
    k.add('cloth', new THREE.ConeGeometry(r * .27, r * 1.05, 7), c.skin, { p: [s * r * 1.32, y + r * .2, -r * .1], r: [0, 0, -s * 1.25], s: [1, 1, .45] }); k.ring('metal', c.metal, [s * r * 1.5, y + r * .08, -r * .06], r * .12, r * .03, { r: [0, 0, 0], seg: 12 });
    if (paint) { k.tube('cloth', paint, [[s * r * .3, y + r * .62, r * .84], [s * r * .44, y - r * .08, r * .95], [s * r * .52, y - r * .34, r * .9]], r * .075, { sides: 5, len: 8 }); }
  }
  if (topknot) { k.ball('cloth', c.hair, [0, y + r * .55, -r * .3], r * .72, [1, .75, 1]); k.cyl('metal', c.metal, [0, y + r * 1.12, -r * .4], r * .2, r * .25, r * .26, { r: [-.35, 0, 0] }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; feather(k, 'cloth', i % 2 ? c.hair : '#3a3034', [0, y + r * 1.2, -r * .42], [sin(a) * r * .45, y + r * (1.2 + .9 * topknot) - r * .5 * (cos(a) < 0 ? 1.1 : .2), -r * (1.05 - cos(a) * .4)], r * .18, .7); } }
}

// ---------- Weapons ----------
function blade(k, c, [x, y, z], len, w, { runes, guard = c.metal, grip = .17, tilt = 0 } = {}) {
  const T = v => [x + sin(tilt) * v, y + cos(tilt) * v, z], s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w * .86, len * .82); s.lineTo(0, len); s.lineTo(w * .86, len * .82); s.lineTo(w, 0);
  k.add('metal', new THREE.ExtrudeGeometry(s, { depth: .012, bevelSize: w * .3, bevelThickness: .016, bevelSegments: 1 }).translate(0, 0, -.006), '#eaf1fa', { p: T(.05), r: [0, 0, -tilt] });
  if (runes) { for (const f of [-1, 1]) { k.box('glow', runes, [T(len * .42)[0], T(len * .42)[1], z + f * .023], [w * .34, len * .62, .006], .002, { g: .7, r: [0, 0, -tilt] }); } }
  k.box('metal', guard, T(.02), [w * 5.2, .045, .05], .018, { r: [0, 0, -tilt] }); for (const f of [-1, 1]) k.ball('metal', guard, [T(.03)[0] + f * w * 2.6 * cos(tilt), T(.03)[1] - f * w * 2.6 * sin(tilt), z], .032); rod(k, 'cloth', c.leather, T(-grip), T(0), .02); k.ball('metal', guard, T(-grip - .015), .034); if (runes) k.ball('glow', runes, [T(.02)[0], T(.02)[1], z + .032], .022, 1, { g: .7 });
}
export function greataxe(k, c, [x, y, z], len, size, { hot, both = true } = {}) {
  rod(k, 'cloth', c.wood || '#6e4629', [x, y, z], [x, y + len, z], .022, .024, 9); for (let i = 0; i < 4; i++) k.cyl('glaze', c.leather, [x, y + len * (.2 + i * .06), z], .029, .029, .022, { seg: 9 }); k.cyl('metal', '#8a8791', [x, y - .01, z], .034, .02, .06, { seg: 8 });
  const h = y + len * .86, s = new THREE.Shape(); s.moveTo(0, -.055); s.lineTo(.07, -.05); s.quadraticCurveTo(.12, -.1, .15, -.2); s.quadraticCurveTo(.27, 0, .16, .19); s.quadraticCurveTo(.12, .09, .07, .05); s.lineTo(0, .055);
  const g = new THREE.ExtrudeGeometry(s, { depth: .022, bevelSize: .012, bevelThickness: .014, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -.011);
  // the wide faces look to the front, the edges to either side
  for (const f of both ? [1, -1] : [1]) { k.add('metal', g, '#9fa2ad', { p: [x, h, z], r: [0, f > 0 ? 0 : Math.PI, 0], s: size, paint: (X, Y, Z, q) => { if (X > .135 + Math.abs(Y) * .06) q.set(hot ? '#ffb45a' : '#f1f5fb'); } }); if (hot) for (const d of [-1, 1]) k.tube('glow', hot, [[x + f * .06 * size, h + .02 * size, z + d * .03 * size], [x + f * .1 * size, h - .05 * size, z + d * .03 * size], [x + f * .13 * size, h + .04 * size, z + d * .03 * size], [x + f * .17 * size, h - .03 * size, z + d * .026 * size]], .009 * size, { sides: 5, len: 9, g: .9 }); }
  k.cyl('metal', c.metal, [x, h, z], .04 * size, .04 * size, .14 * size, { seg: 10 }); cone(k, 'metal', '#c8ccd6', [x, h + .06 * size, z], [x, h + .26 * size, z], .035 * size, 6); if (!both) cone(k, 'metal', '#c8ccd6', [x - .03 * size, h, z], [x - .22 * size, h, z], .035 * size, 6);
}
function kite(k, c, [x, y, z], r, ry) {
  const s = new THREE.Shape(); s.moveTo(-.17, .2); s.quadraticCurveTo(0, .28, .17, .2); s.quadraticCurveTo(.2, -.06, 0, -.29); s.quadraticCurveTo(-.2, -.06, -.17, .2); const at = d => [x + sin(ry) * d, y, z + cos(ry) * d], g = (q, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .014, bevelThickness: .012, bevelSegments: 2, curveSegments: 12 }).scale(q, q, 1);
  k.add('metal', g(1, .03), c.metal, { p: at(0), r: [0, ry, 0], s: r }); k.add('glaze', g(.84, .03), c.main, { p: at(.018), r: [0, ry, 0], s: r, paint: (X, Y, Z, q) => { if (X > 0) q.set(c.trim); } });
  const o = at(.066), K = new Kit(); sun(K, c, [0, 0, 0], .085 * r); for (const f of Object.keys(K.parts)) for (const h of K.parts[f]) { h.rotateY(ry).translate(...o); h.tag = k.tag; k.parts[f].push(h); }
}

// ---------- The kingdom ----------
function footman(c) {
  const k = kit(); legs(k, c); torso(k, c); tabard(k, c, { len: .24 }); sun(k, c, [0, .655, .185], .062);
  arm(k, c, 'armL', -1, [-.27, .54, .15]); kite(k, c, [-.25, .53, .22], 1.12, -.32); arm(k, c, 'staff', 1, [.275, .56, .15]); blade(k, c, [.275, .62, .17], .52, .034); k.limb();
  for (const s of [-1, 1]) pauldron(k, c, s, [.205, .755, 0], .12);
  k.limb('head', [0, .87, 0]); face(k, c, 1.0, .125, { nose: 1.1, smile: .5 });
  // a barred helmet with a blue brush
  k.add('metal', new THREE.SphereGeometry(.158, 22, 12, 0, TAU, 0, 1.75), c.steel, { p: [0, 1.03, -.012], s: [1, 1.08, 1.02] }); k.box('metal', c.metal, [0, 1.06, .145], [.27, .034, .05], .012); k.box('metal', c.metal, [0, 1.0, .162], [.03, .13, .026], .008); for (const s of [-1, 1]) k.box('metal', c.steel, [s * .112, .95, .055], [.055, .17, .16], .025);
  for (let i = 0; i < 9; i++) { const u = i / 8, a = -.9 + u * 2.5; feather(k, 'cloth', i % 2 ? c.main : '#4f86f2', [0, 1.03 + cos(a) * .16, -.01 - sin(a) * .155], [0, 1.05 + cos(a) * .29, -.02 - sin(a) * .29], .036, .8); } k.limb();
  k.lift(.76, .085); base(k, c, .32); return k;
}
function ranger(c) { // an elf with a longbow
  const k = kit(), g = { ...c, main: '#1f9a86', deep: '#0d4a48', hair: '#ffe08a', leather: '#6b4427' };
  for (const s of [-1, 1]) { k.limb(s < 0 ? 'legL' : 'legR', [s * .075, .44, 0]); k.cyl('cloth', '#e9e2cf', [s * .076, .33, 0], .07, .056, .24); k.cyl('glaze', g.leather, [s * .078, .15, 0], .064, .05, .24); k.ring('metal', c.metal, [s * .078, .265, 0], .064, .012, { seg: 16 }); k.ball('glaze', g.leather, [s * .08, .04, .045], .058, [.9, .7, 1.7]); } k.limb();
  k.turn('cloth', g.main, [[0, .33], [.18, .33], [.155, .42], [.118, .53], [.15, .67], [.158, .75], [.1, .82], [0, .84]], { s: [1, 1, .84] }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; feather(k, 'cloth', i % 2 ? g.main : '#36c2a4', [sin(a) * .165, .38, cos(a) * .14], [sin(a) * .205, .24, cos(a) * .18], .05, .4); }
  k.cyl('glaze', g.leather, [0, .535, 0], .124, .128, .05, { s: [1, 1, .88] }); k.add('metal', new THREE.OctahedronGeometry(.035), c.metal, { p: [0, .535, .115], s: [1, 1.2, .5] }); k.tube('glaze', g.leather, [[-.13, .78, .03], [0, .66, .135], [.12, .55, .09]], .018, { sides: 6 });
  k.limb('sack', [0, .82, -.05]); cloak(k, g.deep, [[.24, .2], [.225, .38], [.2, .6], [.18, .74], [.115, .84]], { gap: 1.7, lining: '#36c2a4', hem: c.metal, seg: 30 }); rod(k, 'glaze', g.leather, [.07, .5, -.235], [.17, .86, -.2], .04, .05, 12); for (let i = 0; i < 6; i++) { const a = i * 1.05, x = .185 + cos(a) * .03, z = -.195 + sin(a) * .03; rod(k, 'cloth', '#d9b67c', [x - .02, .82, z], [x + .02, 1.0, z], .006, .006, 5); feather(k, 'cloth', i % 2 ? '#ffffff' : '#36c2a4', [x + .005, .93, z], [x + .028, 1.03, z], .022, .4); } k.limb();
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) feather(k, i ? 'cloth' : 'metal', i ? ['', g.main, '#36c2a4'][i] : c.metal, [s * .12, .83 - i * .012, 0], [s * (.25 + i * .014), .8 - i * .05, 0], .07, .55);
  // the bow stands in the left hand, string and all
  arm(k, g, 'armL', -1, [-.25, .64, .22], { from: [-.165, .765, 0], w: .046, sleeve: g.main, glove: c.steel, hand: c.skin }); const X = -.25, Z = .26; k.tube('cloth', '#e9dcc0', [[X, .13, Z - .12], [X, .19, Z - .03], [X, .4, Z + .06], [X, .66, Z + .03], [X, .92, Z + .06], [X, 1.13, Z - .03], [X, 1.19, Z - .12]], .021, { sides: 8, len: 40 }); for (const y of [.4, .92]) { k.tube('metal', c.metal, [[X, y - .08, Z + .05], [X, y, Z + .085], [X, y + .08, Z + .05]], .019, { sides: 6 }); k.ball('glow', c.glow, [X, y, Z + .1], .022, 1, { g: .7 }); } rod(k, 'glow', '#bff0ff', [X, .15, Z - .11], [X, 1.17, Z - .11], .0045, .0045, 5, { g: .5 });
  arm(k, g, 'staff', 1, [.2, .6, .17], { from: [.165, .765, 0], w: .046, sleeve: g.main, glove: c.steel, hand: c.skin }); rod(k, 'cloth', '#d9b67c', [.2, .36, .2], [.2, .98, .2], .008, .008, 6); crystal(k, c.glow, [.2, .96, .2], [.2, 1.1, .2], .026, .7); for (const s of [-1, 1]) k.box('cloth', '#ffffff', [.2 + s * .018, .41, .2], [.034, .09, .005], .002); k.limb();
  k.limb('head', [0, .88, 0]); face(k, g, .985, .112, { nose: .6, smile: .7 }); mane(k, g.hair, .985, .112, .34, 9); k.ball('cloth', g.hair, [0, 1.02, -.02], .118, [1, .92, 1]); for (const s of [-1, 1]) { k.add('cloth', new THREE.ConeGeometry(.03, .19, 7), c.skin, { p: [s * .165, 1.03, -.02], r: [0, 0, -s * 1.02], s: [1, 1, .5] }); feather(k, 'cloth', g.hair, [s * .075, 1.05, .08], [s * .12, .8, .075], .028, .6); }
  k.tube('metal', c.metal, [[-.118, 1.03, .02], [-.07, 1.06, .095], [0, 1.04, .124], [.07, 1.06, .095], [.118, 1.03, .02]], .011, { sides: 6 }); k.add('glow', new THREE.OctahedronGeometry(.02), c.glow, { p: [0, 1.055, .128], s: [1, 1.5, .6], g: .7 }); k.limb();
  k.lift(1.0, .085); base(k, c, .34); return k;
}
function wingOf(k, s, { cols, edge, S = 1, at = [.1, .72, .04], bone, spread = 1 }) { // rows of feathers on one arm, half open at rest
  const [x, y, z] = at, T = (u, v) => [s * (x + (.06 + u * .3) * spread * S), y + (.3 * Math.sin(u * 2.1) - v * .52) * S, z - (.06 + u * .42 + v * .3) * S];
  for (let row = 2; row >= 0; row--) for (let i = 0; i < 8 - row; i++) { const u = (i + .3) / (7 - row), a = T(u * .92, 0), b = T(u * (1.0 + .1 * row), .34 + row * .3 + u * .12); feather(k, 'cloth', cols[(row + (i % 2) * 0) % cols.length], a, b, .062 * S, .28); }
  k.tube('metal', edge, [T(0, .02), T(.3, -.03), T(.65, -.04), T(.95, .0)], .032 * S, { taper: .5, sides: 8, len: 16 }); if (bone) k.ball('glow', bone, T(.62, -.07), .03 * S, 1, { g: .6 });
}
export function gryphon(c, bare) {
  const k = kit(), fur = '#c98b3f', cream = '#fff3da', eagle = '#8d5526', dark = '#5d3718';
  k.ball('cloth', fur, [0, .5, -.2], .2, [.92, .95, 1.35]); k.ball('cloth', fur, [0, .54, .08], .2, [1, 1.05, 1.1]); for (let i = 0; i < 30; i++) { const a = rand(-1.4, 1.4), t = rand(0, 1); feather(k, 'cloth', i % 3 ? cream : '#e8c78c', [sin(a) * .19, .72 - t * .3, .1 + cos(a) * .17], [sin(a) * .24, .56 - t * .3, .12 + cos(a) * .2], .05, .4); }
  for (const s of [-1, 1]) {
    k.limb(s < 0 ? 'foreL' : 'foreR', [s * .12, .48, .16]); k.tube('cloth', eagle, [[s * .12, .52, .15], [s * .135, .36, .2], [s * .13, .24, .17]], .075, { taper: .62, sides: 9 }); rod(k, 'cloth', '#f2b132', [s * .13, .25, .17], [s * .135, .06, .2], .034, .028, 8); for (const q of [-.05, 0, .05]) { k.tube('cloth', '#f2b132', [[s * .135, .06, .2], [s * .135 + q, .045, .27], [s * .135 + q * 1.3, .02, .31]], .024, { taper: .7, sides: 6, len: 8 }); cone(k, 'cloth', '#2b211c', [s * .135 + q * 1.3, .03, .305], [s * .135 + q * 1.45, .004, .365], .016, 5); }
    k.limb(s < 0 ? 'hindL' : 'hindR', [s * .12, .48, -.32]); k.ball('cloth', fur, [s * .13, .4, -.32], .125, [.75, 1.15, 1.1]); k.tube('cloth', fur, [[s * .14, .32, -.27], [s * .14, .2, -.42], [s * .14, .06, -.36]], .055, { taper: .8, sides: 8 }); k.ball('cloth', cream, [s * .14, .04, -.32], .056, [1, .68, 1.45]);
    k.limb(s < 0 ? 'wingL' : 'wingR', [s * .1, .68, .04]); wingOf(k, s, { cols: [cream, '#dba75a', eagle], edge: c.metal, S: .96, spread: .62, bone: c.glow });
  }
  k.limb('neck', [0, .64, .2]); k.tube('cloth', cream, [[0, .6, .14], [0, .78, .24], [0, .93, .27]], .13, { taper: .82, sides: 12 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r * .35; feather(k, 'cloth', (i + r) % 3 ? cream : '#efd7a6', [sin(a) * .12, .92 - r * .07, .25 + cos(a) * .11 - r * .025], [sin(a) * .185, .8 - r * .075, .235 + cos(a) * .17 - r * .03], .05, .4); }
  k.ball('cloth', cream, [0, .99, .3], .122, [.95, .95, 1.1]); k.tube('cloth', '#f7b52c', [[0, 1.0, .38], [0, 1.01, .47], [0, .96, .545], [0, .9, .55]], .058, { taper: .15, sides: 9, len: 14 }); k.limb('jaw', [0, .955, .38]); k.tube('cloth', '#d9921c', [[0, .95, .38], [0, .93, .45], [0, .92, .5]], .04, { taper: .3, sides: 8 }); k.limb('neck');
  for (const s of [-1, 1]) { k.ball('cloth', '#22160f', [s * .083, 1.015, .372], .033, [.7, 1, 1]); k.ball('glow', '#ffc23c', [s * .095, 1.018, .385], .016, 1, { g: .6 }); k.tube('cloth', eagle, [[s * .03, 1.06, .4], [s * .09, 1.06, .36], [s * .12, 1.04, .28]], .02, { sides: 6 }); for (let i = 0; i < 3; i++) feather(k, 'cloth', i ? eagle : dark, [s * .07, 1.07, .27], [s * (.1 + i * .03), 1.22 - i * .05, .14 - i * .02], .03, .5); }
  if (!bare) { // royal barding
    k.add('glaze', new THREE.SphereGeometry(.225, 20, 12, 0, TAU, 0, 1.25), c.main, { p: [0, .545, -.1], s: [1.0, 1.02, 1.55] }); k.ring('metal', c.metal, [0, .615, -.1], .216, .014, { s: [1, 1.55, 1] }); k.box('glaze', c.leather, [0, .775, -.08], [.17, .07, .28], .03); k.box('metal', c.metal, [0, .82, -.2], [.16, .1, .04], .02); k.box('metal', c.metal, [0, .81, .05], [.08, .09, .04], .02);
    k.limb('neck'); k.add('metal', new THREE.SphereGeometry(.135, 18, 10, 0, TAU, 0, 1.1), c.steel, { p: [0, 1.0, .3], s: [.98, 1, 1.1] }); k.add('metal', new THREE.ConeGeometry(.03, .19, 6), c.metal, { p: [0, 1.16, .39], r: [.55, 0, 0] }); k.ball('glow', c.glow, [0, 1.09, .415], .024, 1, { g: .6 }); k.add('metal', new THREE.TorusGeometry(.155, .02, 8, 24), c.metal, { p: [0, .74, .21], r: [1.15, 0, 0] }); sun(k, c, [0, .66, .37], .055, -.2); k.limb();
  }
  k.limb('tail', [0, .52, -.42]); k.tube('cloth', fur, [[0, .52, -.42], [0, .5, -.58], [.02, .62, -.7], [.04, .78, -.66]], .03, { taper: .7, sides: 7, len: 20 }); for (let i = 0; i < 5; i++) feather(k, 'cloth', i % 2 ? dark : eagle, [.04, .76, -.66], [.04 + sin(i * 1.26) * .06, .92, -.64 + cos(i * 1.26) * .06], .035, .8); k.limb();
  if (!bare) { k.lift(1.02, .085); base(k, c, .36); } return k;
}
function stormTower(c) {
  const k = kit(), st = c.stone;
  for (const [tag, z] of [['wheels', .21], ['wheelsB', -.21]]) { k.limb(tag, [0, .12, z]); rod(k, 'cloth', c.leather, [-.3, .12, z], [.3, .12, z], .025); for (const s of [-1, 1]) { k.add('cloth', new THREE.TorusGeometry(.095, .028, 8, 20), '#6b4326', { p: [s * .29, .12, z], r: [0, Math.PI / 2, 0] }); for (let i = 0; i < 4; i++) k.box('cloth', '#8d5b34', [s * .29, .12, z], [.03, .18, .026], .006, { r: [i * Math.PI / 4, 0, 0] }); k.ball('metal', c.metal, [s * .312, .12, z], .034); } } k.limb();
  k.box('glaze', c.main, [0, .19, 0], [.46, .09, .56], .02); k.box('metal', c.metal, [0, .235, 0], [.49, .025, .59], .01);
  // eight courses of white stone, narrowing upwards
  for (let j = 0; j < 8; j++) { const r = .205 - j * .008, y = .285 + j * .068; for (let i = 0; i < 9; i++) { const a = (i + (j % 2) / 2) / 9 * TAU; k.box('cloth', shade(st, rand(.84, 1.02)), [sin(a) * r, y, cos(a) * r], [r * .69, .064, .075], .014, { r: [0, a, 0] }); } } k.cyl('cloth', '#5c5b6a', [0, .54, 0], .17, .19, .56, { seg: 16 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; k.add('cloth', new THREE.CylinderGeometry(.045, .07, .5, 8), shade(st, .92), { p: [sin(a) * .2, .5, cos(a) * .2] }); k.add('metal', new THREE.ConeGeometry(.055, .1, 8), c.metal, { p: [sin(a) * .2, .8, cos(a) * .2] }); }
  for (const f of [0, Math.PI]) { const z = cos(f) * .212; k.box('metal', c.metal, [0, .55, z], [.115, .2, .03], .03); k.box('glow', '#9fe2ff', [0, .55, z + cos(f) * .014], [.07, .15, .016], .02, { g: .45 }); }
  k.cyl('cloth', shade(st, .9), [0, .85, 0], .245, .19, .07, { seg: 18 }); k.ring('metal', c.metal, [0, .885, 0], .24, .016); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.box('cloth', st, [sin(a) * .218, .925, cos(a) * .218], [.09, .085, .055], .014, { r: [0, a, 0] }); }
  // the storm crystal hangs in a turning gold ring
  k.limb('barrel', [0, 1.12, 0]); crystal(k, '#4fb8ff', [0, .93, 0], [0, 1.36, 0], .095, .55); k.add('metal', new THREE.TorusGeometry(.17, .018, 8, 34), c.metal, { p: [0, 1.13, 0], r: [.35, 0, 0] }); k.add('metal', new THREE.TorusGeometry(.2, .012, 8, 34), c.metal, { p: [0, 1.13, 0], r: [1.3, .5, 0] }); k.limb();
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; k.tube('metal', c.metal, [[sin(a) * .2, .89, cos(a) * .2], [sin(a) * .27, 1.02, cos(a) * .27], [sin(a) * .2, 1.13, cos(a) * .2]], .018, { taper: .4, sides: 7 }); }
  for (const s of [-1, 1]) { k.add('cloth', new THREE.PlaneGeometry(.13, .3), c.main, { p: [s * .232, .62, 0], r: [0, s * Math.PI / 2, 0] }); k.box('metal', c.metal, [s * .235, .775, 0], [.018, .018, .16], .006); k.add('metal', new THREE.CylinderGeometry(.036, .036, .008, 14), c.metal, { p: [s * .238, .64, 0], r: [0, 0, Math.PI / 2] }); }
  k.lift(1.02, .085); base(k, c, .37); return k;
}
// How wide the robe is at height y, so a sash can lie on it.
const sash = (flare, q, y0, y1) => { const pts = [], prof = [[.02, flare], [.14, flare * .86], [.34, .2], [.55, .13]]; for (let i = 0; i <= 14; i++) { const y = y0 + (y1 - y0) * i / 14; let r = .13; for (let j = 0; j < 3; j++) if (y >= prof[j][0] && y <= prof[j + 1][0]) { const u = (y - prof[j][0]) / (prof[j + 1][0] - prof[j][0]); r = prof[j][1] + (prof[j + 1][1] - prof[j][1]) * u; } pts.push(new THREE.Vector2(r + q + .016, y)); } return pts; };
function robe(k, colour, dark, hem, { flare = .32, ragged } = {}) {
  k.turn('cloth', colour, [[0, .02], [flare, .02], [flare * .86, .14], [.2, .34], [.13, .55], [.16, .7], [.165, .76], [.1, .83], [0, .85]], { s: [1, 1, .9], seg: 48, paint: (x, y, z, c) => { const a = Math.atan2(x, z), f = sin(a * 12); if (f < -.2 && y < .5) c.lerp(new THREE.Color(dark), .75 * (1 - y / .55)); } });
  if (hem) { k.ring('metal', hem, [0, .035, 0], flare, .017, { s: [1, .9, 1] }); } if (ragged) for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; k.add('cloth', new THREE.ConeGeometry(.045, rand(.09, .17), 4), i % 3 ? colour : dark, { p: [sin(a) * flare * .97, .02, cos(a) * flare * .87], r: [Math.PI - .15, a, 0], s: [1, 1, .3] }); }
}
function archmage(c) {
  const k = kit(), g = { ...c, hair: '#eef2ff' }; robe(k, c.main, c.deep, c.metal);
  for (const [w, q, cc] of [[.62, .0, c.metal], [.5, .006, c.trim]]) k.add('cloth', new THREE.LatheGeometry(sash(.32, q, .045, .54), 10, -w / 2, w), cc, { s: [1, 1, .9] });
  for (let i = 0; i < 4; i++) k.add('metal', new THREE.OctahedronGeometry(.03 - i * .003), c.metal, { p: [0, .13 + i * .1, .3 - i * .045], s: [1, 1.4, .5] });
  k.cyl('metal', c.metal, [0, .545, 0], .137, .142, .04, { s: [1, 1, .9] }); k.add('glow', new THREE.OctahedronGeometry(.03), c.glow, { p: [0, .545, .135], s: [1, 1.3, .6], g: .7 }); sun(k, c, [0, .705, .152], .045);
  k.limb('sack', [0, .82, -.05]); cloak(k, c.deep, [[.36, .03], [.31, .2], [.24, .45], [.2, .68], [.12, .84]], { gap: 2.0, lining: '#7a4fe0', hem: c.metal, seg: 36 }); k.limb();
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) feather(k, i % 2 ? 'cloth' : 'metal', i % 2 ? c.trim : c.metal, [s * .09, .83, -.02 - i * .015], [s * (.27 - i * .015), .87 + i * .055, -.05 - i * .03], .046, .4); // a winged collar
  for (const s of [-1, 1]) { pauldron(k, c, s, [.165, .765, 0], .085, { crest: true }); }
  arm(k, g, 'armL', -1, [-.31, .72, .19], { from: [-.17, .755, 0], w: .046, sleeve: c.main, glove: null, bend: .03 }); k.cyl('cloth', c.trim, [-.265, .7, .12], .05, .085, .12, { r: [-1.0, 0, -.55] }); k.add('glow', new THREE.IcosahedronGeometry(.05, 1), '#a56bff', { p: [-.32, .84, .21], g: .5 }); for (let i = 0; i < 3; i++) k.add('glow', new THREE.TorusGeometry(.078, .005, 5, 24), c.glow, { p: [-.32, .84, .21], r: [i * 1.05, i * .7, 0], g: .55 });
  arm(k, g, 'staff', 1, [.29, .62, .16], { from: [.17, .755, 0], w: .046, sleeve: c.main, glove: null, bend: .03 }); k.cyl('cloth', c.trim, [.255, .65, .1], .05, .085, .12, { r: [-.8, 0, .4] }); const X = .29, Z = .18; rod(k, 'cloth', '#e9dfc8', [X, .02, Z], [X, 1.2, Z], .018, .02, 10); for (const y of [.12, .5, .74, 1.14]) k.cyl('metal', c.metal, [X, y, Z], .028, .028, .03, { seg: 12 });
  for (const s of [-1, 1]) { k.tube('metal', c.metal, [[X, 1.18, Z], [X + s * .11, 1.25, Z], [X + s * .125, 1.4, Z], [X + s * .055, 1.52, Z]], .02, { taper: .3, sides: 8, len: 18 }); } crystal(k, '#59c4ff', [X, 1.24, Z], [X, 1.56, Z], .062, .75); k.limb();
  k.limb('head', [0, .88, 0]); face(k, g, .985, .118, { nose: .55, smile: .6 }); k.ball('cloth', g.hair, [0, 1.02, -.025], .125, [1.02, .95, 1]); mane(k, g.hair, .985, .118, .5, 9); for (const s of [-1, 1]) feather(k, 'cloth', g.hair, [s * .08, 1.05, .085], [s * .14, .74, .1], .034, .6);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * .42, h = [.1, .15, .24, .15, .1][i]; cone(k, 'metal', c.metal, [sin(a) * .122, 1.06, cos(a) * .118], [sin(a) * .15, 1.06 + h, cos(a) * .135], .026, 5); } k.tube('metal', c.metal, [-1.35, -.8, -.4, 0, .4, .8, 1.35].map(a => [sin(a) * .125, 1.06, cos(a) * .121]), .015, { sides: 6, len: 20 }); k.add('glow', new THREE.OctahedronGeometry(.03), c.glow, { p: [0, 1.11, .142], s: [1, 1.5, .6], g: .8 }); k.limb();
  k.limb('tail', [0, .62, 0]); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, y = .55 + (i % 2) * .2, x = sin(a) * .43, z = cos(a) * .43; crystal(k, i % 2 ? '#8f6bff' : '#59c4ff', [x, y - .085, z], [x, y + .085, z], .034, .65); } k.limb();
  k.lift(.98, .085); base(k, c, .36); return k;
}
function king(c) {
  const k = kit(), g = { ...c, hair: '#7b3f1c' }; legs(k, g, { w: .11 }); torso(k, g, { fat: 1.12 }); tabard(k, g, { len: .33 }); sun(k, g, [0, .67, .215], .088);
  k.limb('sack', [0, .84, -.07]); cloak(k, c.main, [[.36, .03], [.33, .2], [.29, .5], [.27, .72], [.16, .87]], { gap: 1.9, lining: '#8c1f2c', hem: c.metal, seg: 38 }); k.limb(); for (let r = 0; r < 2; r++) k.fluff(r ? c.fur : c.fur2, .83 + r * .045, .2 - r * .04, .058, 14, { sz: .88 });
  for (const s of [-1, 1]) { pauldron(k, g, s, [.235, .79, 0], .155, { crest: true }); for (let i = 0; i < 4; i++) feather(k, 'metal', i % 2 ? c.steel : c.metal, [s * .27, .86, -.03 - i * .02], [s * (.38 + i * .03), 1.09 - i * .055, -.09 - i * .035], .036, .35); }
  arm(k, g, 'armL', -1, [-.33, .5, .12], { from: [-.26, .74, 0], w: .074, bend: .09 });
  arm(k, g, 'staff', 1, [.33, .56, .19], { from: [.26, .74, 0], w: .074, bend: .08 }); blade(k, g, [.33, .64, .215], .98, .05, { runes: c.glow, grip: .24 }); k.limb();
  k.limb('head', [0, .9, 0]); face(k, g, 1.03, .13, { nose: 1.2 }); beard(k, g.hair, 1.03, .13, { long: .2 }); k.ball('cloth', g.hair, [0, 1.05, -.035], .137, [1.02, 1, 1]); mane(k, g.hair, 1.02, .13, .2, 8);
  k.cyl('metal', c.metal, [0, 1.12, -.005], .146, .138, .055, { seg: 28 }); k.ring('metal', c.metal, [0, 1.095, -.005], .143, .012); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, big = i % 2 === 0; cone(k, 'metal', c.metal, [sin(a) * .143, 1.13, cos(a) * .143 - .005], [sin(a) * .165, big ? 1.275 : 1.21, cos(a) * .165 - .005], .032, 5); k.ball(big ? 'glow' : 'metal', big ? c.glow : '#fff2c4', [sin(a) * (big ? .15 : .168), big ? 1.12 : 1.215, cos(a) * (big ? .15 : .168) - .005], big ? .019 : .016, 1, { g: .6 }); } k.limb();
  k.lift(1.06, .085); base(k, c, .38); return k;
}

// ---------- The warband ----------
function raider(c) {
  const k = kit(); legs(k, c, { w: .115, bare: true, plate: c.iron }); torso(k, c, { bare: true, fat: 1.18 }); tabard(k, c, { len: .22, ragged: true });
  k.tube('glaze', c.leather, [[-.2, .8, .04], [-.04, .66, .2], [.15, .5, .14]], .028, { sides: 7, len: 14 }); k.tube('glaze', c.leather, [[.2, .8, .04], [.04, .66, .2], [-.15, .5, .14]], .028, { sides: 7, len: 14 }); skullOf(k, [0, .665, .205], .042);
  arm(k, c, 'armL', -1, [-.33, .5, .14], { from: [-.25, .74, 0], w: .08 }); arm(k, c, 'staff', 1, [.33, .55, .16], { from: [.25, .74, 0], w: .08 }); greataxe(k, c, [.33, .3, .19], .92, .98, { both: false }); k.limb();
  pauldron(k, c, 1, [.235, .78, 0], .13); k.fluff(c.fur, .82, .17, .055, 12, { sz: .85 }); for (const q of [-.07, .06]) k.ring('metal', c.metal, [-.262, .7 + q * .6, .01], .09, .013, { seg: 16 });
  k.limb('head', [0, .87, .03]); orcFace(k, c, .97, .135, { paint: c.main }); k.limb(); k.lift(.76, .085); base(k, c, .32); return k;
}
export function MAKE_BOMBER(c, bare) { // a goblin who has strapped himself to a rocket
  const k = kit(), g = { ...c, skin: '#a4c93c', leather: '#7a4a26' };
  for (const s of [-1, 1]) { k.limb(s < 0 ? 'legL' : 'legR', [s * .08, .3, 0]); k.cyl('cloth', '#6d5233', [s * .082, .22, 0], .072, .066, .17); k.ball('glaze', '#3b2618', [s * .09, .065, .045], .082, [.95, .82, 1.65]); k.box('metal', c.metal, [s * .09, .1, .1], [.07, .02, .05], .008); } k.limb();
  k.turn('cloth', '#6d5233', [[0, .24], [.15, .25], [.17, .34], [.16, .46], [.12, .56], [0, .58]], { s: [1, 1, .88] }); k.add('glaze', new THREE.CylinderGeometry(.166, .182, .26, 14, 1, true, -.62, 1.24), g.leather, { p: [0, .39, 0], s: [1, 1, .92] }); for (const s of [-1, 1]) { k.box('glaze', g.leather, [s * .085, .53, .1], [.036, .14, .03], .01, { r: [-.35, 0, 0] }); k.ball('metal', c.metal, [s * .085, .485, .15], .019); } for (let i = 0; i < 3; i++) k.cyl('glaze', '#c9281c', [(i - 1) * .055, .35, .178], .021, .021, .1, { seg: 9 });
  // the rocket: riveted red and brass, with fins
  k.limb('sack', [0, .5, -.16]); k.turn('glaze', c.main, [[0, .18], [.07, .19], [.1, .26], [.125, .45], [.125, .85], [.105, 1.05], [.06, 1.24], [0, 1.36]], { p: [0, 0, -.27], seg: 26 }); for (const y of [.42, .72, .98]) k.ring('metal', c.metal, [0, y, -.27], y > .9 ? .117 : .128, .014); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; k.ball('metal', c.metal, [sin(a) * .126, .57, -.27 + cos(a) * .126], .011); }
  k.turn('metal', '#8a8791', [[.05, .2], [.1, .08], [.09, .08], [.045, .19]], { p: [0, 0, -.27], sharp: true, seg: 20 }); k.ball('glow', '#ff8a2c', [0, .1, -.27], .062, [1, .6, 1], { g: .8 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI, s = new THREE.Shape([[0, 0], [.17, -.12], [.17, .06], [0, .26]].map(q => new THREE.Vector2(...q))); k.add('metal', new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: false }), c.metal, { p: [sin(a) * .11, .28, -.27 + cos(a) * .11], r: [0, a - Math.PI / 2, 0] }); }
  { const T = [0, 1.02, -.145]; k.ball('cloth', '#fffbe9', [T[0], T[1] - .2, T[2]], .062, [1, 1, .4]); for (const s of [-1, 1]) k.ball('cloth', '#1a100e', [s * .024, T[1] - .19, T[2] + .02], .017); k.box('cloth', '#1a100e', [0, T[1] - .235, T[2] + .018], [.05, .008, .01], .002); } k.limb();
  arm(k, g, 'armL', -1, [-.25, .42, .15], { from: [-.15, .51, 0], w: .046, glove: '#8a8791' }); rod(k, 'metal', '#aeb3bf', [-.25, .3, .19], [-.25, .66, .19], .016); k.add('metal', new THREE.TorusGeometry(.045, .018, 7, 16, 4.4), '#aeb3bf', { p: [-.25, .7, .19], r: [0, 0, 2.55] });
  arm(k, g, 'staff', 1, [.25, .62, .16], { from: [.15, .51, 0], w: .046, glove: '#8a8791' }); k.ball('glaze', '#25262e', [.25, .755, .18], .105); k.cyl('metal', c.metal, [.25, .86, .18], .034, .04, .035, { seg: 12 }); k.tube('cloth', '#e9dcc0', [[.25, .87, .18], [.27, .93, .18], [.31, .95, .2]], .01, { sides: 6 }); k.ball('glow', '#ffce5a', [.315, .955, .2], .026, 1, { g: 1 }); k.ball('cloth', '#fffbe9', [.25, .765, .28], .032, [1, 1, .4]); k.limb();
  k.limb('head', [0, .57, .03]); const y = .735, r = .15; k.ball('cloth', g.skin, [0, y, .01], r, [1.12, .92, 1]); k.ball('cloth', g.skin, [0, y - .075, .06], .1, [1.12, .62, .95]); k.tube('cloth', shade(g.skin, .92), [[0, y + .02, .14], [0, y - .01, .24], [0, y - .06, .27]], .042, { taper: .62, sides: 9 });
  k.tube('cloth', '#3a1a12', [[-.09, y - .068, .125], [0, y - .1, .16], [.09, y - .068, .125]], .02, { sides: 7 }); for (let i = 0; i < 6; i++) k.box('cloth', '#fffbe9', [(i - 2.5) * .027, y - .086 - (2.5 - Math.abs(i - 2.5)) * .006, .157 - Math.abs(i - 2.5) * .009], [.02, .026, .012], .003);
  for (const s of [-1, 1]) { k.add('cloth', new THREE.ConeGeometry(.066, .34, 8), g.skin, { p: [s * .29, y + .055, -.03], r: [0, 0, -s * 1.28], s: [1, 1, .38] }); k.add('cloth', new THREE.ConeGeometry(.04, .24, 7), '#d98a6a', { p: [s * .285, y + .052, -.012], r: [0, 0, -s * 1.28], s: [1, 1, .3] }); k.ring('metal', c.metal, [s * .35, y + .045, -.01], .026, .007, { r: [0, 0, 0], seg: 12 }); k.cyl('metal', c.metal, [s * .066, y + .055, .135], .056, .06, .055, { r: [Math.PI / 2, 0, 0], seg: 18 }); k.ball('glow', '#8fffb0', [s * .066, y + .055, .158], .042, [1, 1, .35], { g: .32 }); k.ball('cloth', '#0f2a16', [s * .06, y + .05, .174], .014); }
  k.add('glaze', new THREE.SphereGeometry(.163, 20, 10, 0, TAU, 0, 1.3), g.leather, { p: [0, y + .012, -.012], s: [1.06, 1.0, 1.02] }); k.ring('glaze', '#3b2618', [0, y + .055, -.01], .166, .016, { s: [1.05, 1, 1] }); k.ball('metal', c.metal, [0, y + .175, -.012], .026); k.limb();
  if (!bare) { k.lift(1.05, .085); base(k, c, .34); } return k;
}
function warBoar(c) {
  const k = kit(), hide = '#6a4632', dark = '#3a251b', iron = c.iron;
  k.ball('cloth', hide, [0, .53, .04], .255, [.98, 1.02, 1.2]); k.ball('cloth', hide, [0, .46, -.27], .215, [.95, .98, 1.15]); for (let r = 0; r < 11; r++) for (const s of [-.6, 0, .6]) { const u = r / 10, z = .28 - u * .74, y = .77 - u * .17 - Math.abs(s) * .04; cone(k, 'cloth', (r + s * 5) % 2 ? dark : '#7d2a1c', [s * .1, y - .05, z], [s * .19, y + (.21 - u * .1), z - .12], .04, 5); }
  for (const s of [-1, 1]) for (const [tag, z, h] of [[s < 0 ? 'foreL' : 'foreR', .2, .42], [s < 0 ? 'hindL' : 'hindR', -.34, .38]]) { k.limb(tag, [s * .15, h, z]); k.ball('cloth', hide, [s * .16, h - .05, z], .11, [.8, 1.15, 1]); k.cyl('cloth', dark, [s * .165, .17, z + .01], .062, .05, .2); k.ring('metal', '#8a8791', [s * .165, .17, z + .01], .062, .016, { seg: 14 }); for (const q of [-.026, .026]) k.ball('glaze', '#1c1512', [s * .165 + q, .035, z + .035], .042, [.75, .85, 1.25]); }
  k.limb('neck', [0, .55, .3]); k.ball('cloth', hide, [0, .53, .38], .19, [1, 1.02, 1.1]); k.tube('cloth', hide, [[0, .52, .46], [0, .46, .6], [0, .43, .7]], .125, { taper: .72, sides: 12 }); k.cyl('cloth', '#d58c74', [0, .43, .705], .083, .088, .04, { r: [Math.PI / 2 + .12, 0, 0], s: [1.1, 1, .92] }); for (const s of [-1, 1]) k.ball('cloth', '#3a1712', [s * .036, .435, .726], .019, [.8, 1.2, .5]); k.ring('metal', c.metal, [0, .385, .73], .046, .011, { r: [.2, 0, 0], seg: 18 });
  for (const s of [-1, 1]) {
    k.tube('cloth', '#fff3d2', [[s * .085, .4, .6], [s * .2, .37, .7], [s * .24, .5, .8], [s * .17, .64, .83]], .04, { taper: .12, sides: 9, len: 20 }); k.ring('metal', c.metal, [s * .125, .39, .645], .047, .013, { r: [0, s * .8, 0], seg: 16 }); k.tube('cloth', '#fff3d2', [[s * .09, .44, .52], [s * .17, .47, .59], [s * .175, .56, .62]], .024, { taper: .15, sides: 7 });
    k.ball('cloth', '#170d0a', [s * .115, .59, .52], .034); k.ball('glow', '#ff5a24', [s * .124, .593, .543], .018, 1, { g: .8 }); k.limb(s < 0 ? 'earL' : 'earR', [s * .13, .66, .34]); k.add('cloth', new THREE.ConeGeometry(.055, .17, 6), hide, { p: [s * .185, .72, .32], r: [0, 0, -s * .8], s: [1, 1, .5] }); k.limb('neck');
  }
  k.box('metal', '#8a8791', [0, .665, .49], [.15, .04, .24], .015, { r: [.5, 0, 0] }); for (let i = 0; i < 3; i++) cone(k, 'metal', '#b9bcc8', [0, .72 - i * .045, .42 + i * .075], [0, .84 - i * .05, .47 + i * .1], .024, 6); k.limb();
  // iron barding and a war banner
  for (const s of [-1, 1]) { k.add('cloth', new THREE.SphereGeometry(.27, 16, 8, s > 0 ? -.75 : Math.PI - .75, 1.5, .62, .85), iron, { p: [0, .52, .04], s: [1.02, 1.04, 1.2] }); for (let i = 0; i < 3; i++) cone(k, 'cloth', c.trim, [s * .23, .64, .2 - i * .15], [s * .38, .73, .2 - i * .16], .032, 6); }
  k.box('glaze', c.leather, [0, .775, -.05], [.22, .06, .3], .03); k.add('cloth', new THREE.CylinderGeometry(.262, .285, .34, 16, 1, true, Math.PI * .5 - .5, 1), c.main, { p: [0, .52, -.06], s: [1, 1, .9] }); k.add('cloth', new THREE.CylinderGeometry(.262, .285, .34, 16, 1, true, -Math.PI * .5 - .5, 1), c.main, { p: [0, .52, -.06], s: [1, 1, .9] });
  rod(k, 'cloth', c.wood, [0, .72, -.24], [0, 1.4, -.34], .018, .015, 8); k.box('cloth', c.wood, [0, 1.32, -.33], [.34, .024, .024], .008); k.add('flag', new THREE.PlaneGeometry(.29, .34, 8, 8), c.main, { p: [0, 1.14, -.315], r: [-.14, 0, 0], paint: (x, y, z, q) => { if (Math.abs(x) > .125 || y > .15) q.set(c.trim); } }); skullOf(k, [0, 1.42, -.34], .058, { eyes: c.fire, horns: true });
  k.limb('tail', [0, .53, -.5]); k.tube('cloth', hide, [[0, .53, -.5], [.02, .56, -.57], [.05, .51, -.6], [.02, .47, -.57], [0, .53, -.6], [0, .6, -.64]], .018, { taper: .6, sides: 6, len: 22 }); k.ball('cloth', dark, [0, .61, -.645], .03); k.limb();
  k.lift(.96, .085); base(k, c, .37); return k;
}
function warTower(c) {
  const k = kit(), wood = ['#6e4629', '#5a3820', '#7d5231', '#4c2f1b'];
  for (const [tag, z] of [['wheels', .2], ['wheelsB', -.2]]) { k.limb(tag, [0, .125, z]); rod(k, 'metal', '#8a8791', [-.32, .125, z], [.32, .125, z], .024); for (const s of [-1, 1]) { k.cyl('cloth', '#4c2f1b', [s * .29, .125, z], .12, .12, .06, { r: [0, 0, Math.PI / 2], seg: 14 }); k.add('metal', new THREE.TorusGeometry(.118, .018, 7, 20), '#8a8791', { p: [s * .29, .125, z], r: [0, Math.PI / 2, 0] }); cone(k, 'metal', '#b9bcc8', [s * .32, .125, z], [s * .4, .125, z], .036, 8); } } k.limb();
  // four leaning corner posts and planked walls between them
  const W = y => .215 - (y - .2) * .1; for (const x of [-1, 1]) for (const z of [-1, 1]) { rod(k, 'cloth', '#4c2f1b', [x * .23, .17, z * .23], [x * .165, .98, z * .165], .036, .03, 8); cone(k, 'cloth', c.trim, [x * .165, .97, z * .165], [x * .2, 1.13, z * .2], .034, 7); }
  for (let j = 0; j < 8; j++) for (let f = 0; f < 4; f++) { const y = .24 + j * .087, w = W(y), a = f * Math.PI / 2; k.box('cloth', wood[(j * 3 + f) % 4], [sin(a) * w, y, cos(a) * w], [w * 1.95, .08, .035], .008, { r: [rand(-.03, .03), a, rand(-.035, .035)] }); }
  for (const y of [.34, .78]) for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2, w = W(y) + .022; k.box('metal', '#6c6a74', [sin(a) * w, y, cos(a) * w], [w * 2.05, .04, .022], .006, { r: [0, a, 0] }); for (const q of [-.6, 0, .6]) k.ball('metal', '#b9bcc8', [sin(a) * (w + .012) + cos(a) * q * w, y, cos(a) * (w + .012) - sin(a) * q * w], .014); }
  k.box('cloth', '#4c2f1b', [0, .19, 0], [.5, .07, .56], .015); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) cone(k, 'metal', '#b9bcc8', [(i - 1) * .15, .19, s * .28], [(i - 1) * .16, .2, s * .4], .026, 6);
  skullOf(k, [0, .56, .215], .115, { eyes: c.glow, horns: true }); for (const s of [-1, 1]) { k.add('cloth', new THREE.PlaneGeometry(.15, .34), c.main, { p: [s * .218, .54, 0], r: [0, s * Math.PI / 2, s * .0] }); k.box('metal', '#8a8791', [s * .222, .715, 0], [.02, .02, .18], .006); }
  // the throwing arm, with a boulder already burning
  k.box('cloth', '#5a3820', [0, .98, 0], [.44, .05, .44], .012); for (const s of [-1, 1]) { rod(k, 'cloth', '#4c2f1b', [s * .14, .98, -.02], [s * .1, 1.17, .02], .026); } rod(k, 'metal', '#8a8791', [-.15, 1.15, .02], [.15, 1.15, .02], .02);
  k.limb('barrel', [0, 1.15, .02]); rod(k, 'cloth', '#7d5231', [0, 1.04, .2], [0, 1.3, -.22], .03, .024, 8); k.box('cloth', '#4a4850', [0, 1.03, .21], [.13, .1, .1], .02); k.turn('metal', '#6c6a74', [[0, 0], [.08, .01], [.115, .06], [.1, .06], [.07, .025], [0, .015]], { p: [0, 1.29, -.23], sharp: true, seg: 16 }); k.add('cloth', new THREE.IcosahedronGeometry(.09, 1), '#2a1b18', { p: [0, 1.385, -.23] }); for (let i = 0; i < 9; i++) { const a = i * 2.4, v = 1 - i / 4.5, q = Math.sqrt(Math.max(0, 1 - v * v)); k.ball('glow', i % 2 ? '#ff6a1a' : '#ffb13c', [cos(a) * q * .08, 1.385 + v * .08, -.23 + sin(a) * q * .08], .026, 1, { g: .75 }); } k.limb();
  k.lift(1.0, .085); base(k, c, .37); return k;
}
function witch(c) {
  const k = kit(), g = { ...c, hair: '#efe6d2' }; robe(k, '#4b1c52', '#1f0d2a', null, { flare: .31, ragged: true }); 
  for (const [w, q, cc] of [[.7, 0, c.trim], [.58, .006, c.main]]) k.add('cloth', new THREE.LatheGeometry(sash(.31, q, .1, .54), 10, -w / 2, w), cc, { s: [1, 1, .9] });
  k.cyl('glaze', c.leather, [0, .55, 0], .142, .15, .05, { s: [1, 1, .9] }); skullOf(k, [0, .55, .15], .046, { eyes: c.glow }); for (let i = 0; i < 9; i++) { const a = (i - 4) * .22; if (i !== 4) cone(k, 'cloth', c.trim, [sin(a) * .155, .53, cos(a) * .142], [sin(a) * .185, .43 - (i % 2) * .03, cos(a) * .175], .018, 5); }
  for (let i = 0; i < 11; i++) { const a = (i - 5) * .25; cone(k, 'cloth', '#fff3d2', [sin(a) * .15, .8 - cos(a) * .035, cos(a) * .115], [sin(a) * .18, .71 - cos(a) * .05, cos(a) * .165], .017, 5); }
  k.limb('sack', [0, .82, -.05]); cloak(k, '#2a1836', [[.35, .06], [.3, .22], [.24, .46], [.21, .68], [.13, .84]], { gap: 2.1, lining: '#4f8a29', ragged: .16, seg: 34 }); k.limb(); k.fluff(c.fur2, .82, .15, .058, 13, { sz: .85 });
  for (const s of [-1, 1]) { skullOf(k, [s * .215, .82, .02], .072, { eyes: c.glow, horns: true, ry: s * .5 }); }
  arm(k, g, 'armL', -1, [-.33, .73, .2], { from: [-.175, .75, 0], w: .05, bend: .03 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; feather(k, 'glow', i % 2 ? '#7dff2e' : '#d8ff8a', [-.33 + cos(a) * .025, .79, .22 + sin(a) * .025], [-.33 + cos(a + .8) * .055, .93 + (i % 3) * .05, .22 + sin(a + .8) * .055], .032, .8, { g: 1 }); }
  arm(k, g, 'staff', 1, [.3, .62, .16], { from: [.175, .75, 0], w: .05, bend: .03 }); const X = .3, Z = .185; k.tube('cloth', '#5a3820', [[X, .02, Z], [X + .02, .3, Z], [X - .015, .6, Z], [X + .015, .9, Z], [X, 1.17, Z]], .023, { sides: 8, len: 30 }); skullOf(k, [X, 1.27, Z], .085, { eyes: c.glow, horns: true }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) feather(k, 'cloth', i ? c.main : '#e8b23c', [X + s * .02, 1.14, Z], [X + s * (.07 + i * .03), .96 + i * .04, Z + .02], .024, .4); for (let i = 0; i < 5; i++) { const a = i * 1.26; feather(k, 'glow', i % 2 ? '#7dff2e' : '#d8ff8a', [X + cos(a) * .03, 1.33, Z + sin(a) * .03], [X + cos(a + .6) * .05, 1.5 + (i % 2) * .06, Z + sin(a + .6) * .05], .034, .8); } k.limb();
  k.limb('head', [0, .87, .02]); orcFace(k, g, .98, .118, { topknot: 0, eyes: c.glow, female: true, paint: '#fff3d2' }); k.ball('cloth', g.hair, [0, 1.02, -.03], .123, [1.02, .92, 1]); mane(k, g.hair, .98, .118, .46, 9);
  k.tube('cloth', c.trim, [-1.3, -.7, 0, .7, 1.3].map(a => [sin(a) * .126, 1.07, cos(a) * .122]), .022, { sides: 7, len: 18 }); for (const s of [-1, 1]) k.tube('cloth', '#d9cba4', [[s * .1, 1.09, .03], [s * .24, 1.16, .02], [s * .3, 1.32, .06], [s * .23, 1.46, .1]], .042, { taper: .1, sides: 9, len: 22, paint: (x, y, z, q, i) => { if (Math.floor(i / 100) % 2) q.multiplyScalar(.8); } }); for (let i = 0; i < 5; i++) { const a = (i - 2) * .36; feather(k, 'cloth', ['#b9281c', '#e8b23c', '#7dc93c', '#e8b23c', '#b9281c'][i], [sin(a) * .1, 1.09, -.02], [sin(a) * .22, 1.36 - Math.abs(i - 2) * .04, -.07], .036, .35); } k.add('glow', new THREE.OctahedronGeometry(.026), c.glow, { p: [0, 1.085, .142], s: [1, 1.4, .6], g: .7 }); k.limb();
  k.limb('tail', [0, .6, 0]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, x = sin(a) * .43, z = cos(a) * .43, y = .52 + i * .08; skullOf(k, [x, y, z], .05, { eyes: c.glow, ry: a + Math.PI / 2 }); for (let j = 0; j < 3; j++) feather(k, 'glow', j % 2 ? '#d8ff8a' : '#7dff2e', [x, y + .035, z], [x - cos(a) * (.07 + j * .035), y + .09 + j * .012, z + sin(a) * (.07 + j * .035)], .022, .7); } k.limb();
  k.lift(.98, .085); base(k, c, .36); return k;
}
function warlord(c) {
  const k = kit(), g = { ...c, skin: '#5f9c30' }; legs(k, g, { w: .13, bare: true, plate: c.iron }); torso(k, g, { bare: true, fat: 1.38 }); tabard(k, g, { len: .3, ragged: true });
  // a breastplate hung on chains, with a skull in the middle of it
  k.add('cloth', new THREE.SphereGeometry(.24, 20, 12, Math.PI / 2 - .85, 1.7, .75, 1.0), c.iron, { p: [0, .655, .035], s: [1.12, 1, .98] }); skullOf(k, [0, .665, .275], .072, { eyes: c.fire }); for (const s of [-1, 1]) { k.tube('metal', '#8a8791', [[s * .13, .8, .17], [s * .22, .86, .02]], .018, { sides: 6 }); k.tube('metal', '#8a8791', [[s * .17, .58, .2], [s * .24, .53, .02]], .018, { sides: 6 }); }
  k.limb('sack', [0, .84, -.08]); cloak(k, c.deep, [[.38, .05], [.35, .22], [.32, .5], [.3, .72], [.2, .88]], { gap: 2.1, lining: '#241214', ragged: .16, seg: 38 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * .3; feather(k, 'cloth', (i + r) % 2 ? c.fur : c.fur2, [sin(a) * .22, .89 - r * .07, cos(a) * .18], [sin(a) * .31, .74 - r * .08, cos(a) * .27], .05, .6); } k.limb();
  for (const s of [-1, 1]) { pauldron(k, g, s, [.3, .81, 0], .175, { spikes: 4 }); } skullOf(k, [-.42, .87, .12], .08, { eyes: c.fire, ry: -.5 }); k.fluff(c.fur, .85, .225, .066, 15, { sz: .85 });
  arm(k, g, 'armL', -1, [-.41, .47, .16], { from: [-.32, .74, 0], w: .1, bend: .08 }); for (const y of [.6, .66]) k.ring('metal', c.metal, [-.41, y, .02], .108, .014, { seg: 18 }); for (let i = 0; i < 3; i++) cone(k, 'metal', '#b9bcc8', [-.43 - .03, .5, .1 + i * .05], [-.54, .52, .1 + i * .06], .02, 5);
  arm(k, g, 'staff', 1, [.41, .56, .19], { from: [.32, .74, 0], w: .1, bend: .08 }); greataxe(k, c, [.41, .12, .23], 1.38, 1.5, { hot: c.fire }); k.limb();
  k.limb('head', [0, .88, .05]); orcFace(k, g, 1.02, .15, { topknot: 1.25, paint: c.main, eyes: '#ff8a2c' }); k.tube('metal', c.metal, [-1.2, -.6, 0, .6, 1.2].map(a => [sin(a) * .157, 1.09, .05 * 0 + cos(a) * .152]), .02, { sides: 7, len: 18 }); for (let i = 0; i < 5; i++) { const a = (i - 2) * .5; cone(k, 'metal', c.metal, [sin(a) * .155, 1.1, cos(a) * .15], [sin(a) * .195, 1.2 + (i === 2 ? .05 : 0), cos(a) * .185], .026, 5); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.ball('cloth', c.hair, [s * (.12 - i * .004), .93 - i * .055, .1 + i * .012], .03 - i * .004, [1, 1.2, 1]); for (let i = 0; i < 6; i++) k.ball('cloth', c.hair, [0, .86 - i * .036, .165 + (i < 2 ? 0 : -.004 * i)], .034 - i * .003, [1.3 - i * .1, 1, 1]); k.ring('metal', c.metal, [0, .77, .15], .032, .011, { seg: 12 }); k.limb();
  k.lift(1.04, .085); base(k, c, .4); return k;
}

const MAKE = { [P]: c => c.orc ? raider(c) : footman(c), [N]: c => c.orc ? warBoar(c) : gryphon(c), [B]: c => c.orc ? MAKE_BOMBER(c) : ranger(c), [R]: c => c.orc ? warTower(c) : stormTower(c), [Q]: c => c.orc ? witch(c) : archmage(c), [K]: c => c.orc ? warlord(c) : king(c) };
export const ORC_PIECES = {
  id: 'orcs', height: { [P]: 1.1, [N]: 1.42, [B]: 1.52, [R]: 1.5, [Q]: 1.62, [K]: 1.86 }, make: p => MAKE[Math.abs(p)](p > 0 ? HUM : ORC),
  who: {
    1: { [K]: 'King Rowan', [Q]: 'Archmage', [R]: 'Storm tower', [B]: 'Elf ranger', [N]: 'Gryphon', [P]: 'Swordsman' },
    [-1]: { [K]: 'Warlord Brugg', [Q]: 'Bone witch', [R]: 'War tower', [B]: 'Goblin bomber', [N]: 'War boar', [P]: 'Orc raider' },
  },
};
