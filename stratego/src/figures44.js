// Normandy, June 1944: the Allies and the Germans. Every piece faces +z and stands on y = 0.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { head, limbArm, cloak, base, steps, flag } from './figures.js';
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB, FLAG } from './engine.js';

export const US = {
  main: '#ecd9a4', deep: '#6b5a34', trim: '#fff3d2', metal: '#e0b657', skin: '#ffd2b4', hair: '#7a4b28', facing: '#2f74ea', cloak: '#c9b27a', boot: '#8a5430', felt: '#93a34c', leg: '#e2cd98',
  base: '#2f62cc', tank: '#a9b862', tank2: '#78863f', us: true, fr: true,
};
export const GE = {
  main: '#8b9ca9', deep: '#333b43', trim: '#2b2726', metal: '#cfd5de', skin: '#ffd9bf', hair: '#c79a55', facing: '#e0343a', cloak: '#627281', boot: '#28231f', felt: '#4d5a65', leg: '#6f7e8a',
  base: '#cf2a2c', tank: '#7d8c98', tank2: '#56636e', us: false, fr: false,
};
const GUN = '#3b3e46', WOOD = '#8a5730', RUBBER = '#26241f', PI = Math.PI, BRASS = '#d9a441';

// ---------- Marks and paint ----------
export function star(k, col, p, r, o = {}) {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, q = i % 2 ? r * .42 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  k.add('cloth', new THREE.ExtrudeGeometry(s, { depth: .008, bevelEnabled: false }), col, { p, ...o });
}
// The straight-armed black and white cross that was painted on every German vehicle.
export function cross(k, p, r, o = {}) {
  const put = (col, w, h, d) => k.add('cloth', new THREE.BoxGeometry(w, h, d), col, { p, ...o }); put('#f4f1e6', r * 2, r * .92, .008); put('#f4f1e6', r * .92, r * 2, .008); put('#121214', r * 2.01, r * .5, .014); put('#121214', r * .5, r * 2.01, .014);
}
const mark = (k, c, p, r, o) => c.us ? star(k, '#f6f3e8', p, r, o) : cross(k, p, r * .82, o);
const blots = (a, b, f = 11, o = 0) => (x, y, z, c) => { const n = Math.sin(x * f * 1.3 + y * f * .7 + o) * Math.sin(y * f * 1.1 - z * f + o * 2) + Math.sin(z * f * 1.7 + x * f * .5 + o) * .6; if (n > .4) c.set(a); else if (n < -.45) c.set(b); };
export const starsStripes = (u, v) => { if (u < .4 && v > 6 / 13) { const a = u / .4 * 6 % 1 - .5, b = (v - 6 / 13) / (7 / 13) * 5 % 1 - .5; return Math.hypot(a, b) < .3 ? '#fbf8ee' : '#27418c'; } return Math.floor((1 - v) * 13) % 2 ? '#f7f2e6' : '#c8242f'; };
export const army = (u, v) => { const x = Math.abs(u - .5) * 1.4, y = Math.abs(v - .5); if ((x < .075 && y < .34) || (y < .075 && x < .34)) return '#111113'; if ((x < .13 && y < .34) || (y < .13 && x < .34)) return '#f4f1e6'; return v > .93 || v < .07 ? '#c22a2e' : '#5d6d79'; };
// A plate seen from the side, given as [z, y] corners, w wide.
const plate = (k, f, col, pts, w, x = 0, o = {}) => k.add(f, new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: w - .012, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }), col, { p: [x + w / 2 - .006, 0, 0], r: [0, -PI / 2, 0], ...o });
const slab = (k, f, col, p, size, r = [0, 0, 0]) => k.add(f, new THREE.BoxGeometry(...size), col, { p, r });

// ---------- Soldiers ----------
// A soldier with his feet on y = 0. coat: how low the coat hangs (0: a short jacket). Hats, arms and weapons are added by the caller.
function soldier(k, c, { legs = true, coat = 0, jacket = c.main, leg = c.leg, belt = c.trim, pack = true, pouches = true, scarf = c.facing, straps = c.facing, web = true, high = !c.us, boot = c.boot, paint } = {}) {
  if (legs) for (const s of [-1, 1]) {
    k.limb(s < 0 ? 'legL' : 'legR', [s * .075, .42, 0]); k.cyl('cloth', leg, [s * .08, .32, 0], .086, .074, .25, { paint });
    if (high) k.cyl('glaze', boot, [s * .08, .15, 0], .078, .062, .29); else { k.cyl('cloth', '#cdbb88', [s * .08, .165, 0], .074, .064, .2); for (let i = 0; i < 4; i++) k.ball('cloth', '#7a6a44', [s * .142, .1 + i * .045, .012], .01); k.cyl('glaze', boot, [s * .08, .07, 0], .064, .062, .1); }
    k.ball('glaze', boot, [s * .082, .045, .048], .066, [.95, .66, 1.6]); k.box('glaze', '#120e0d', [s * .082, .013, .038], [.105, .026, .2], .01);
  }
  if (legs) k.limb();
  k.turn('cloth', jacket, coat ? [[.215, coat], [.2, coat + .14], [.168, .46], [.152, .53], [.172, .68], [.162, .77], [.085, .835], [0, .84]] : [[0, .35], [.164, .355], [.162, .45], [.15, .52], [.17, .68], [.162, .77], [.085, .835], [0, .84]], { s: [1, 1, .92], paint });
  if (coat) { slab(k, 'cloth', c.deep, [.01, coat + .16, .188], [.012, .34, .03], [.09, 0, 0]); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.ball('metal', c.metal, [s * .05, .57 + i * .06, .152], .014); for (const s of [-1, 1]) k.box('cloth', jacket, [s * .055, .765, .125], [.07, .13, .025], .01, { r: [-.42, 0, s * .5] }); }
  else { for (let i = 0; i < 4; i++) k.ball('metal', c.metal, [0, .57 + i * .055, .16], .011); for (const s of [-1, 1]) { k.box('cloth', jacket, [s * .082, .68, .137], [.085, .08, .035], .012); slab(k, 'cloth', c.deep, [s * .082, .713, .155], [.085, .012, .012]); } }
  k.ring('glaze', belt, [0, .51, 0], .154, .02, { s: [1, .92, 1.5] }); k.box('metal', c.metal, [0, .51, .155], [.06, .045, .02], .008);
  if (pouches) for (const s of [-1, 1]) for (const x of [.085, .135]) k.box('glaze', belt, [s * x, .495, .175 - x * .45], [.05, .075, .05], .012, { r: [0, s * .5, 0] });
  if (web) for (const s of [-1, 1]) { k.tube('cloth', belt, [[s * .095, .52, .145], [s * .1, .67, .16], [s * .105, .81, .06]], .016, { sides: 5 }); k.tube('cloth', belt, [[s * .1, .81, -.06], [s * .05, .6, -.158]], .016, { sides: 5 }); }
  if (straps) for (const s of [-1, 1]) k.box('cloth', straps, [s * .125, .815, 0], [.1, .022, .07], .008, { r: [0, 0, s * -.42] });
  k.cyl('cloth', jacket, [0, .85, 0], .08, .094, .06); if (scarf) { k.ring('cloth', scarf, [0, .872, .008], .07, .031); k.ball('cloth', scarf, [0, .845, .09], .036, [1.1, 1, .8]); }
  if (pack) { k.box('cloth', c.us ? '#a08a55' : '#6b5a48', [0, .67, -.19], [.23, .25, .11], .03); k.cyl('cloth', c.cloak, [0, .815, -.19], .05, .05, .27, { r: [0, 0, PI / 2] }); k.ball('glaze', c.us ? '#8b8148' : '#4d5358', [-.14, .45, -.09], .05, [1, 1.2, .7]); k.box('metal', '#6b6f78', [.12, .5, -.17], [.09, .12, .02], .01); k.cyl('cloth', WOOD, [.12, .4, -.17], .012, .012, .14); }
}
function bun(k, c, p) { for (const s of [-1, 1]) k.tube('glaze', c.us ? '#8f6f3e' : '#231f1d', [[s * .128, p + .03, .02], [s * .118, p - .07, .055], [0, p - .155, .092]], .009, { sides: 5 }); }
// Round American pot, or the German one with its flared neck guard. A band in the colour of the side goes round both.
function helmet(k, c, y, r, { col = c.felt, f = 'glaze', band = c.facing, badge = true, net = true } = {}) {
  k.add(f, new THREE.SphereGeometry(r * 1.24, 26, 14, 0, 6.3, 0, 1.6), col, { p: [0, y, -.008], s: [1, 1.02, 1.08] });
  if (c.us) { k.ring(f, col, [0, y, -.008], r * 1.25, .013, { s: [1, 1.08, 1] }); k.add(f, new THREE.CylinderGeometry(r * 1.24, r * 1.42, .02, 20, 1, false, -.9, 1.8), col, { p: [0, y - .008, .0], r: [.06, 0, 0] }); }
  else { k.add(f, new THREE.CylinderGeometry(r * 1.24, r * 1.46, .085, 28, 1, false, .92, 2 * PI - 1.84), col, { p: [0, y - .034, -.008], s: [1, 1, 1.08] }); k.add(f, new THREE.CylinderGeometry(r * 1.26, r * 1.5, .026, 20, 1, false, -1.05, 2.1), col, { p: [0, y - .002, .0], r: [.07, 0, 0] }); for (const s of [-1, 1]) k.ball('metal', '#8d949d', [s * r * 1.2, y + .05, .03], .014); }
  if (band) k.ring('cloth', band, [0, y + .034, -.008], r * 1.235, .014, { s: [1, 1.08, 1.4] });
  if (net) for (let i = 0; i < 9; i++) { const a = i * .698 + .3, e = .55 + (i % 3) * .25; k.lumps('cloth', c.us ? '#b9c26a' : '#5f6f56', [[Math.cos(a) * r * 1.24 * Math.cos(e), y + r * 1.26 * Math.sin(e), -.008 + Math.sin(a) * r * 1.33 * Math.cos(e), .026, [1.4, .5, 1.2]]]); }
  if (badge) c.us ? star(k, '#f6f3e8', [0, y + .088, r * 1.23], .042, { r: [-.42, 0, 0] }) : k.box('cloth', '#f4f1e6', [r * 1.22, y + .085, 0], [.01, .055, .045], .004, { r: [0, 0, .35] });
}
function peaked(k, c, y, r, { col = c.main, band = c.deep, trim = c.metal, f = 'cloth' } = {}) {
  k.cyl('cloth', band, [0, y + .022, -.004], r * 1.09, r * 1.06, .06, { seg: 26 }); k.cyl(f, col, [0, y + .078, -.012], r * 1.5, r * 1.1, .062, { seg: 30, r: [-.16, 0, 0] }); k.ball(f, col, [0, y + .104, -.02], r * 1.48, [1, .24, 1], { r: [-.16, 0, 0] });
  k.add('glaze', new THREE.CylinderGeometry(r * 1.04, r * 1.34, .016, 22, 1, false, -1.1, 2.2), '#141216', { p: [0, y - .006, .024], r: [.26, 0, 0] }); k.tube('metal', trim, [[-r * 1.0, y + .02, .05], [0, y + .008, r * 1.17], [r * 1.0, y + .02, .05]], .01, { sides: 5 });
  k.ball('metal', trim, [0, y + .078, r * 1.35], .026, [1.5, 1, .5]); k.ball('metal', trim, [0, y + .035, r * 1.12], .017, [1, 1, .6]);
}
function beret(k, col, y, r, badge = BRASS) { k.ring('glaze', '#1b1718', [0, y, 0], r * 1.04, .015, { s: [1, 1.03, 1.5] }); k.ball('cloth', col, [.022, y + .055, -.008], r * 1.26, [1.08, .5, 1.05], { r: [0, 0, -.16] }); k.ball('metal', badge, [-.055, y + .058, r * 1.06], .026, [.9, 1.2, .5]); }
function sideCap(k, c, y, r) { k.ball('cloth', c.main, [.02, y + .06, -.005], r, [.62, .82, 1.28], { r: [0, 0, -.2] }); for (const s of [-1, 1]) k.box('cloth', c.deep, [s * r * .6 + .012, y + .035, -.005], [.016, .1, r * 2.1], .008, { r: [0, 0, -.2 + s * -.12] }); k.tube('cloth', c.facing, [[.02, y + .13, r * 1.05], [.04, y + .172, 0], [.02, y + .13, -r * 1.1]], .011, { sides: 5 }); k.ball('metal', c.metal, [-.02, y + .05, r * 1.12], .02); }
function goggles(k, y, z, r = .13) { k.ring('glaze', '#231d19', [0, y, 0], r * 1.12, .014, { s: [1, 1.05, 1.3] }); for (const s of [-1, 1]) { k.ball('glaze', '#6c4a2c', [s * .046, y, z], .044, [1.05, .85, .55]); k.ball('metal', '#d9e6ee', [s * .046, y + .002, z + .014], .034, [1.05, .8, .5]); } }
function glasses(k, x, y, z) { for (const s of [-1, 1]) { k.cyl('glaze', '#1c1a1c', [x + s * .034, y, z], .027, .032, .12, { r: [PI / 2, 0, 0] }); k.cyl('metal', '#9fb4c4', [x + s * .034, y, z + .062], .026, .026, .006, { r: [PI / 2, 0, 0] }); } k.box('glaze', '#1c1a1c', [x, y, z - .01], [.05, .02, .05], .006); }
// Weapons lie along +z, with the grip at p. Each leaves a mark where the shots come out.
function weapon(k, kind, [x, y, z]) {
  const rod = (col, r, a, b, dy = 0) => k.cyl('metal', col, [x, y + dy, z + (a + b) / 2], r, r, b - a, { r: [PI / 2, 0, 0], seg: 10 }), box = (f, col, dy, dz, s, r = [0, 0, 0]) => k.box(f, col, [x, y + dy, z + dz], s, .008, { r }); let end;
  if (kind === 'pistol') { box('metal', '#50545e', .018, .08, [.034, .046, .2]); box('glaze', WOOD, -.03, -.005, [.034, .09, .046], [.25, 0, 0]); end = .19; }
  if (kind === 'thompson') { box('metal', GUN, 0, .1, [.05, .066, .27]); rod('#565b66', .017, .22, .44); box('glaze', WOOD, -.022, -.13, [.042, .08, .2], [.14, 0, 0]); k.cyl('metal', '#454954', [x, y - .068, z + .13], .068, .068, .05, { r: [PI / 2, 0, 0] }); box('glaze', WOOD, -.05, .27, [.034, .075, .036]); end = .45; }
  if (kind === 'mp40') { box('metal', GUN, 0, .09, [.046, .058, .26]); rod('#565b66', .015, .2, .43); box('metal', GUN, -.105, .15, [.03, .18, .042]); box('glaze', '#3d2a20', -.05, -.01, [.034, .09, .042], [.3, 0, 0]); k.tube('metal', '#6b6f78', [[x, y, z - .03], [x, y + .01, z - .18], [x, y - .06, z - .19]], .011, { sides: 5 }); end = .44; }
  if (kind === 'mg') { box('metal', GUN, 0, .1, [.06, .085, .34]); rod('#50545e', .032, .25, .56); for (let i = 0; i < 5; i++) k.ring('metal', '#23252b', [x, y, z + .29 + i * .055], .032, .007, { r: [0, 0, 0] }); rod('#8d949d', .016, .55, .68); rod('#33363d', .026, .655, .7); box('glaze', WOOD, -.012, -.15, [.044, .1, .2], [.1, 0, 0]); for (const s of [-1, 1]) k.tube('metal', '#6b6f78', [[x, y - .02, z + .5], [x + s * .075, y - .17, z + .56]], .01, { sides: 5 }); box('glaze', '#5d6836', -.085, .13, [.08, .1, .13]); for (let i = 0; i < 6; i++) k.cyl('metal', BRASS, [x - .05 - i * .012, y - .008 - i * .017, z + .13], .008, .008, .075, { r: [PI / 2, 0, 0], seg: 6 }); end = .71; }
  k.marks.muzzle = [x, y + (kind === 'pistol' ? .02 : 0), z + end];
}
const hands = (k, c, o = {}) => { limbArm(k, c, 'armL', -1, [.03, .615, .37], { cuff: c.main, bend: .1, ...o }); limbArm(k, c, 'staff', 1, [.16, .575, .15], { cuff: c.main, bend: .1, ...o }); };
const ribbons = (k, x = -.085, y = .72) => { for (let i = 0; i < 6; i++) k.box('cloth', ['#c3212d', '#f0b64c', '#2f62cc', '#3f8a45', '#f4efe2', '#8a3fa0'][i], [x + (i % 3 - 1) * .027, y - Math.floor(i / 3) * .022, .158], [.025, .018, .012], .003); };

// ---------- The commanders ----------
function montgomery(c) { // black beret with two badges, sheepskin jacket, corduroys, field glasses up
  const k = new Kit(), coat = '#c99a5b'; soldier(k, c, { jacket: coat, leg: '#cfb27a', pack: false, web: false, pouches: false, straps: null, belt: '#6b4426', high: false, scarf: '#f4efe2' });
  k.fluff('#fbf3dc', .845, .118, .04, 13, { sz: .95 }); k.fluff('#fbf3dc', .372, .158, .034, 18, { sz: .92 }); for (let i = 0; i < 6; i++) k.lumps('cloth', '#fbf3dc', [[.0, .41 + i * .072, .148 + (i > 1 ? .014 : 0), .03, [1, 1.1, .7]]]); k.tube('cloth', c.facing, [[-.03, .84, .14], [.02, .76, .185], [.0, .66, .19]], .03, { sides: 7, taper: .8 });
  limbArm(k, c, 'armL', -1, [-.25, .55, .1], { coat, cuff: '#fbf3dc', bend: .1, rad: .058 }); k.box('cloth', '#f1e4bd', [-.255, .5, .17], [.02, .15, .21], .006, { r: [.2, .2, 0] }); limbArm(k, c, 'staff', 1, [.2, .74, .27], { coat, cuff: '#fbf3dc', bend: .12, rad: .058 }); glasses(k, .165, .8, .29);
  k.limb('head', [0, .88, 0]); head(k, c, 1.02, .13, { nose: 1.9, hair: '#8d7355', brow: '#6d5640' }); k.tube('cloth', '#8d7355', [[-.05, .965, .135], [0, .975, .152], [.05, .965, .135]], .017, { taper: .8, sides: 6 }); beret(k, '#2a262c', 1.105, .138); k.ball('metal', '#dfe5ee', [.012, 1.165, .142], .022, [1, 1.2, .5]); k.limb(); k.marks.muzzle = [.12, .85, .4];
  k.lift(1.06, .085); steps(k, c, .4, 2); return k;
}
function rommel(c) { // long leather coat, goggles on the cap, baton in the air
  const k = new Kit(), coat = '#a08f72'; soldier(k, c, { jacket: coat, coat: .13, pack: false, web: false, pouches: false, straps: '#f0c869', belt: '#2b2220', scarf: '#d9c9a0' });
  for (const s of [-1, 1]) k.box('cloth', '#e0343a', [s * .052, .77, .14], [.05, .12, .02], .008, { r: [-.42, 0, s * .5] }); k.tube('cloth', '#d9c9a0', [[.03, .85, .1], [.07, .76, .17], [.05, .63, .175]], .032, { sides: 7, taper: .8 }); cross(k, [0, .815, .142], .03, { r: [-.4, 0, 0] });
  limbArm(k, c, 'armL', -1, [-.23, .53, .08], { coat, cuff: '#7c6d54', glove: '#4a3a2c', bend: .14, rad: .056 }); limbArm(k, c, 'staff', 1, [.29, .97, .14], { coat, cuff: '#7c6d54', glove: '#4a3a2c', bend: .09, rad: .056 });
  k.cyl('glaze', '#c3212d', [.3, 1.06, .18], .027, .027, .34, { r: [.18, 0, -.12] }); for (const h of [-1, 1]) k.cyl('metal', BRASS, [.3 + h * .02, 1.06 + h * .165, .18 + h * .03], .036, .036, .045, { r: [.18, 0, -.12] });
  k.limb('head', [0, .88, 0]); head(k, c, 1.02, .13, { hair: '#a58a66', brow: '#7d6546', whisk: false }); peaked(k, c, 1.1, .136, { col: '#93a3af', band: '#2c3338', trim: BRASS }); goggles(k, 1.155, .166, .15); k.limb(); k.marks.muzzle = [.29, .95, .26];
  k.lift(1.06, .085); steps(k, c, .4, 2); return k;
}
function general(c) {
  const k = new Kit(); if (c.us) { // a polished helmet, four stars, ivory pistols, riding crop
    soldier(k, c, { jacket: '#cdb87c', leg: '#f3e4bd', pack: false, web: false, pouches: false, high: true, belt: '#7a4a26', straps: BRASS, scarf: '#d9c598' }); ribbons(k); ribbons(k, .085); for (const s of [-1, 1]) { k.box('glaze', '#7a4a26', [s * .175, .44, .04], [.06, .17, .09], .02, { r: [.12, 0, s * .1] }); k.box('glaze', '#fffaf0', [s * .185, .545, .06], [.04, .09, .045], .014, { r: [-.5, 0, 0] }); }
    limbArm(k, c, 'armL', -1, [-.215, .52, .1], { coat: '#cdb87c', cuff: BRASS, bend: .16 }); limbArm(k, c, 'staff', 1, [.27, .86, .2], { coat: '#cdb87c', cuff: BRASS, bend: .09 }); k.tube('glaze', '#5a3319', [[.265, .8, .18], [.29, 1.02, .27], [.31, 1.24, .32]], .018, { taper: .5, sides: 6 }); k.ball('glaze', '#5a3319', [.312, 1.26, .325], .027, [1, 1.5, .5]);
    k.limb('head', [0, .88, 0]); head(k, c, 1.02, .13, { hair: '#e6e0d4', brow: '#cfc7b8' }); helmet(k, c, 1.075, .134, { f: 'metal', col: '#c9d0c4', band: BRASS, badge: false, net: false }); for (let i = 0; i < 4; i++) star(k, '#fffaf0', [(i - 1.5) * .046, 1.145, .158 - Math.abs(i - 1.5) * .008], .024, { r: [-.3, (i - 1.5) * .26, 0] }); bun(k, c, 1.04); k.limb();
  } else { // the greatcoat with red lapels that only generals wore
    soldier(k, c, { coat: .12, pack: false, web: false, pouches: false, belt: '#2b2220', straps: BRASS, scarf: '#f4efe2' }); for (const s of [-1, 1]) { k.box('cloth', '#e0343a', [s * .058, .73, .142], [.09, .2, .026], .01, { r: [-.3, 0, s * .42] }); k.box('cloth', '#e0343a', [s * .19, .3, .0], [.012, .3, .05], .004, { r: [0, 0, s * .13] }); } cross(k, [0, .8, .15], .034, { r: [-.3, 0, 0] }); k.tube('metal', BRASS, [[.12, .8, .07], [.1, .68, .17], [.02, .62, .17]], .012, { sides: 5 });
    limbArm(k, c, 'armL', -1, [-.23, .5, .06], { cuff: '#e0343a', glove: '#b9bcc2', bend: .14, rad: .055 }); limbArm(k, c, 'staff', 1, [.24, .58, .2], { cuff: '#e0343a', glove: '#b9bcc2', bend: .1, rad: .055 }); k.tube('glaze', '#2b1c13', [[.24, .64, .22], [.27, .3, .28], [.28, .02, .32]], .019, { sides: 7 }); k.ball('metal', '#dfe5ee', [.238, .66, .218], .036);
    k.limb('head', [0, .88, 0]); head(k, c, 1.02, .132, { nose: 1.3, hair: '#cfc9be', brow: '#a9a294' }); k.ring('metal', BRASS, [.05, 1.036, .138], .035, .008, { r: [0, 0, 0] }); k.tube('metal', BRASS, [[.085, 1.02, .135], [.1, .93, .12], [.08, .84, .14]], .005, { sides: 4 }); peaked(k, c, 1.1, .138, { trim: BRASS }); k.limb();
  }
  k.marks.muzzle = [.2, .7, .3]; k.lift(1.03, .085); steps(k, c, .385, 1); return k;
}

// ---------- The spy: the woman from the Resistance, or the man in the black coat ----------
function spy(c) {
  const k = new Kit(), coat = c.us ? '#e0bd84' : '#33313a'; soldier(k, c, { jacket: coat, leg: c.us ? '#e8b894' : '#1f1d22', coat: .15, pack: false, web: false, pouches: false, straps: coat, belt: c.us ? '#8a5a30' : '#17151a', high: !c.us, boot: c.us ? '#5b2a20' : '#141216', scarf: c.facing });
  k.tube('cloth', c.facing, [[.03, .85, .09], [.09, .76, .17], [.08, .64, .18]], .03, { sides: 7, taper: .7 }); limbArm(k, c, 'armL', -1, [-.245, .46, .05], { coat, cuff: coat, glove: c.us ? c.skin : '#17151a' }); // a suitcase that is really a wireless set
  k.box('glaze', c.us ? '#8a5530' : '#241f1e', [-.27, .29, .05], [.09, .2, .3], .02); for (const z of [-.06, .16]) k.box('metal', BRASS, [-.27, .37, z], [.1, .03, .03], .006); k.tube('glaze', '#3a2416', [[-.27, .39, .0], [-.265, .43, .05], [-.27, .39, .1]], .012, { sides: 5 });
  limbArm(k, c, 'staff', 1, [.12, .64, .26], { coat, cuff: coat, glove: c.us ? c.skin : '#17151a', bend: .12 }); weapon(k, 'pistol', [.12, .66, .28]); k.cyl('metal', '#2b2d34', [.12, .68, .53], .022, .022, .16, { r: [PI / 2, 0, 0] }); k.marks.muzzle = [.12, .68, .62];
  k.limb('head', [0, .88, 0]); if (c.us) {
    const hair = '#5b2f1c'; head(k, c, 1.01, .126, { nose: .3, smile: 2, hair, whisk: false }); k.ball('glaze', '#c81f33', [0, .945, .122], .024, [1.5, .7, .6]); for (const s of [-1, 1]) k.lumps('cloth', hair, [[s * .115, 1.02, .02, .055, [.8, 1.3, 1]], [s * .125, .94, -.005, .055], [s * .105, .875, -.03, .05], [s * .085, 1.095, .085, .04]]); k.lumps('cloth', hair, [[0, .92, -.09, .085], [0, 1.0, -.09, .09]]); beret(k, '#c8242f', 1.095, .132);
  } else {
    head(k, c, 1.01, .128, { hair: '#2c2420' }); for (const s of [-1, 1]) k.ball('glaze', '#0c0b0f', [s * .048, 1.026, .118], .036, [1.15, .85, .5]); k.tube('glaze', '#0c0b0f', [[-.12, 1.035, .06], [0, 1.036, .138], [.12, 1.035, .06]], .008, { sides: 5 });
    k.turn('cloth', '#26242c', [[.0, 1.09], [.245, 1.095], [.25, 1.108], [.15, 1.112], [.146, 1.2], [.115, 1.265], [.05, 1.245], [0, 1.24]], { sharp: true, seg: 34, s: [.95, 1, 1.05] }); k.ring('cloth', c.facing, [0, 1.128, 0], .148, .018, { s: [.96, 1.05, 1.4] });
  } k.limb(); k.lift(1.02, .085); base(k, c, .37); return k;
}

// ---------- Officers and men ----------
function captain(c) { // came down by parachute: camouflage smock, harness, submachine gun
  const k = new Kit(), smock = c.us ? '#d8c88c' : '#93a08a', q = c.us ? blots('#93a052', '#a87c4c') : blots('#4e6148', '#7d6448', 15, 1); soldier(k, { ...c, main: smock }, { jacket: smock, paint: q, web: false, pack: false, high: true, belt: c.us ? '#d9c48f' : '#2b2726' });
  k.box('cloth', '#e9dfc6', [0, .66, -.2], [.27, .32, .15], .05); for (const [y, w] of [[.56, .285], [.76, .285]]) k.box('cloth', '#8a7a52', [0, y, -.2], [w, .035, .162], .01); for (const s of [-1, 1]) { k.tube('cloth', '#f0e6cd', [[s * .13, .82, -.08], [s * .115, .82, .09], [s * .06, .66, .17], [s * .1, .5, .14]], .02, { sides: 6 }); k.tube('cloth', '#f0e6cd', [[s * .1, .45, .13], [s * .15, .36, .05], [s * .12, .42, -.12]], .018, { sides: 5 }); } k.cyl('metal', '#dfe5ee', [0, .655, .175], .034, .034, .02, { r: [PI / 2, 0, 0] });
  hands(k, { ...c, main: smock }, { coat: smock, cuff: c.deep }); weapon(k, c.us ? 'thompson' : 'mp40', [.13, .6, .13]);
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .13, { hair: c.us ? '#6b3f22' : '#d6b06a', whisk: false }); if (c.us) { beret(k, '#a3243a', 1.085, .136, '#dfe5ee'); k.tube('cloth', '#6b3f22', [[-.05, .955, .128], [0, .964, .142], [.05, .955, .128]], .016, { taper: .8, sides: 6 }); } else { k.add('glaze', new THREE.SphereGeometry(.17, 26, 14, 0, 6.3, 0, 1.75), '#6d7b62', { p: [0, 1.075, -.008], s: [1, 1, 1.04], paint: blots('#4e6148', '#7d6448', 15, 2) }); k.ring('glaze', '#4e5a48', [0, 1.05, -.008], .166, .013); k.ring('cloth', c.facing, [0, 1.098, -.008], .168, .013, { s: [1, 1.04, 1.4] }); bun(k, c, 1.03); } k.limb(); k.lift(.97, .085); base(k, c, .36); return k;
}
function lieutenant(c) { // follow me!
  const k = new Kit(), coat = c.us ? '#d8bc84' : '#76848f'; soldier(k, c, { jacket: coat, coat: .2, pack: false, web: false, belt: c.us ? '#8a5a30' : '#241f1e', pouches: false, high: !c.us }); k.tube('glaze', c.us ? '#8a5a30' : '#241f1e', [[-.13, .8, .04], [0, .68, .172], [.13, .52, .13]], .018, { sides: 5 }); k.box('glaze', '#8a5a36', [-.18, .4, -.03], [.05, .15, .17], .015);
  limbArm(k, c, 'armL', -1, [-.31, 1.03, .06], { coat, cuff: c.facing, bend: .07 }); limbArm(k, c, 'staff', 1, [.17, .72, .27], { coat, cuff: c.facing, bend: .1 }); weapon(k, 'pistol', [.17, .745, .3]);
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .13, { hair: c.us ? '#c2702c' : '#8a6236', smile: 1.4, whisk: false }); sideCap(k, c, 1.085, .138); k.limb(); k.lift(.95, .085); base(k, c, .35); return k;
}
function sergeant(c) { // the big machine gun, two belts of ammunition and a cigar
  const k = new Kit(); soldier(k, c, { pack: true, web: false }); for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const t = i / 10, a = Math.sin(t * PI); k.cyl('metal', BRASS, [s * (.13 - t * .26), .8 - t * .27, .07 + a * .108], .012, .015, .07, { r: [.5 - t * .5, 0, s * .8], seg: 6 }); }
  limbArm(k, c, 'armL', -1, [.02, .6, .4], { cuff: c.skin, coat: c.main, bend: .1, rad: .058 }); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const x of [-1, 1]) k.box('cloth', '#fbe6a8', [x * .205 + s * .017, .735 - i * .03, .062], [.04, .013, .03], .004, { r: [0, 0, s * .6] }); limbArm(k, c, 'staff', 1, [.16, .56, .14], { cuff: c.skin, bend: .1, rad: .058 }); weapon(k, 'mg', [.12, .59, .12]);
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .135, { hair: c.us ? '#4a2d1d' : '#a5793f', nose: 1.4 }); for (const s of [-1, 1]) k.ball('cloth', c.us ? '#8d6a52' : '#c9a57d', [s * .06, .93, .085], .058, [1.1, .8, .8]); k.cyl('cloth', '#6b4426', [.055, .938, .175], .015, .015, .1, { r: [PI / 2 - .1, 0, -.35] }); k.ball('glow', '#ff8a3a', [.073, .943, .225], .014, 1, { g: .7 }); helmet(k, c, 1.065, .138); k.limb(); k.lift(.93, .085); base(k, c, .345); return k;
}
function engineer(c) { // headphones, a box of valves on his back, and the plate that listens for metal
  const k = new Kit(); soldier(k, c, { pack: false }); k.box('glaze', c.us ? '#a9b862' : '#5b6873', [0, .67, -.2], [.27, .3, .13], .02); for (const [x, y] of [[-.07, .74], [.07, .74], [0, .62]]) k.cyl('metal', '#dfe5ee', [x, y, -.268], .024, .024, .012, { r: [PI / 2, 0, 0] }); k.cyl('metal', '#6b6f78', [.1, 1.05, -.22], .006, .009, .5); k.ball('cloth', c.facing, [.1, 1.3, -.22], .022);
  k.box('cloth', '#8f7a48', [-.19, .43, .03], [.07, .14, .15], .02); for (let i = 0; i < 3; i++) k.cyl('cloth', '#c8482f', [-.19, .52, -.015 + i * .045], .018, .018, .08); limbArm(k, c, 'armL', -1, [.03, .56, .3], { cuff: '#e0b46a', glove: '#e0b46a', bend: .1 }); limbArm(k, c, 'staff', 1, [.17, .6, .12], { cuff: '#e0b46a', glove: '#e0b46a', bend: .1 });
  k.tube('glaze', '#c9a468', [[.2, .68, .02], [.1, .44, .27], [.02, .1, .5]], .019, { sides: 7 }); k.box('glaze', GUN, [.13, .52, .19], [.07, .06, .1], .012, { r: [.7, -.3, 0] }); k.cyl('glaze', '#454c39', [.0, .055, .52], .15, .16, .035, { seg: 26 }); k.ring('metal', c.metal, [.0, .076, .52], .12, .011, { seg: 26 }); k.tube('glaze', '#17151a', [[.12, .5, .17], [.2, .5, .02], [.13, .6, -.16]], .008, { sides: 4 });
  k.limb('head', [0, .88, 0]); head(k, c, 1.0, .13, { hair: c.us ? '#d8963e' : '#6b4a2e', smile: .6 }); helmet(k, c, 1.075, .134, { badge: false }); k.tube('glaze', '#1c1a1c', [[-.165, 1.0, .0], [-.175, 1.14, 0], [0, 1.262, 0], [.175, 1.14, 0], [.165, 1.0, 0]], .016, { sides: 6 }); for (const s of [-1, 1]) k.cyl('glaze', '#1c1a1c', [s * .158, 1.0, .005], .052, .052, .045, { r: [0, 0, PI / 2] }); k.limb(); k.marks.muzzle = [-.02, .75, .3]; k.lift(.93, .085); base(k, c, .36); return k;
}

// ---------- On wheels and tracks ----------
function wheel(k, x, y, z, r, w, { spokes = 0, hub = '#8d949d' } = {}) {
  k.ring('cloth', RUBBER, [x, y, z], r - w * .5, w * .5, { r: [0, PI / 2, 0], seg: 26 }); if (!spokes) { k.cyl('glaze', hub, [x, y, z], r * .62, r * .62, w * .7, { r: [0, 0, PI / 2], seg: 16 }); k.cyl('metal', '#6b6f78', [x, y, z], r * .22, r * .22, w * .95, { r: [0, 0, PI / 2], seg: 8 }); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.ball('metal', '#dfe5ee', [x + Math.sign(x || 1) * w * .36, y + Math.cos(a) * r * .4, z + Math.sin(a) * r * .4], .011); } return; }
  k.ring('metal', '#aab0ba', [x, y, z], r - w, .008, { r: [0, PI / 2, 0], seg: 26 }); k.cyl('metal', '#6b6f78', [x, y, z], .024, .024, w * 1.7, { r: [0, 0, PI / 2], seg: 8 }); for (let i = 0; i < spokes; i++) { const a = i / spokes * 2 * PI; k.add('metal', new THREE.CylinderGeometry(.004, .004, r - w, 3), '#c6ccd6', { p: [x, y + Math.cos(a) * (r - w) / 2, z + Math.sin(a) * (r - w) / 2], r: [a, 0, 0] }); }
}
const rideHat = (k, c) => { k.limb(); head(k, c, 1.0, .13, { smile: .8, whisk: false }); helmet(k, c, 1.075, .134, { net: false }); goggles(k, 1.03, .118); bun(k, c, 1.04); };
export function bike(c, bare) { // a despatch rider; the German one brings a sidecar with a machine gun
  const k = new Kit(), body = c.tank, dark = c.tank2, R = .165;
  for (const [t, z] of [['wheelF', .32], ['wheelB', -.29]]) { k.limb(t, [0, R, z]); wheel(k, 0, R, z, R, .062, { spokes: 10 }); } k.limb();
  for (const [z, a] of [[.32, .5], [-.29, .3]]) k.add('glaze', new THREE.TorusGeometry(R + .022, .034, 6, 14, 2.3), body, { p: [0, R, z], r: [0, PI / 2, 0], s: [1, 1, 1], paint: null }); for (const s of [-1, 1]) { k.tube('metal', '#6b6f78', [[s * .05, R, .32], [s * .055, .4, .235], [s * .06, .54, .18]], .014, { sides: 6 }); k.tube('metal', '#4b4e56', [[s * .045, R, -.29], [s * .05, .2, -.02], [s * .04, .3, .16]], .015, { sides: 6 }); }
  k.ball('glaze', body, [0, .425, .06], .1, [.82, .72, 1.6]); mark(k, c, [.084, .43, .06], .04, { r: [0, PI / 2, 0] }); mark(k, c, [-.084, .43, .06], .04, { r: [0, -PI / 2, 0] }); k.ball('glaze', '#5a3320', [0, .43, -.15], .1, [.85, .42, 1.2]);
  k.box('metal', '#5b5f68', [0, .23, .02], [.13, .13, .17], .02); for (const s of [-1, 1]) { k.cyl('metal', '#8d949d', [s * .09, .25, .04], .05, .05, .09, { r: [0, 0, PI / 2] }); for (let i = 0; i < 3; i++) k.cyl('metal', '#6b6f78', [s * (.065 + i * .028), .25, .04], .06, .06, .008, { r: [0, 0, PI / 2] }); } k.tube('metal', '#b9a48a', [[-.07, .22, .09], [-.1, .12, .0], [-.09, .13, -.42]], .021, { sides: 7 });
  k.tube('metal', '#3b3e46', [[-.19, .54, .13], [-.1, .57, .2], [0, .555, .21], [.1, .57, .2], [.19, .54, .13]], .014, { sides: 6 }); k.cyl('glaze', dark, [0, .5, .27], .058, .048, .08, { r: [PI / 2, 0, 0] }); k.ball('glow', '#ffeec4', [0, .5, .308], .042, [1, 1, .35], { g: .42 });
  if (c.us) { k.box('glaze', '#9fb8c4', [0, .68, .225], [.27, .2, .012], .006, { r: [-.3, 0, 0] }); k.box('glaze', dark, [0, .585, .24], [.28, .04, .02], .006, { r: [-.3, 0, 0] }); for (const s of [-1, 1]) k.box('glaze', '#a0632f', [s * .105, .3, -.27], [.07, .15, .2], .025); }
  // the rider
  for (const s of [-1, 1]) { k.tube('cloth', c.leg, [[s * .06, .45, -.13], [s * .155, .42, .08], [s * .14, .27, .04]], .058, { sides: 9, taper: .85 }); k.tube('glaze', c.boot, [[s * .14, .3, .045], [s * .135, .15, .015]], .05, { sides: 8 }); k.ball('glaze', c.boot, [s * .137, .125, .045], .048, [.9, .65, 1.6]); }
  const man = new Kit(); soldier(man, c, { legs: false, pouches: false, pack: true }); k.graft(man, { p: [0, .16, -.12], r: [.24, 0, 0], s: .8 }); for (const s of [-1, 1]) { const a = [s * .135, .755, .035], b = [s * .175, .56, .15]; k.tube('cloth', c.main, [a, [s * .215, .65, .06], b], .042, { sides: 8, taper: .9 }); k.ball('glaze', '#5a3a24', b, .042); }
  k.limb('sack', [0, .83, .02]); for (const s of [-1, 1]) k.tube('cloth', c.facing, [[s * .02, .84, 0], [s * .05, .87, -.15], [s * .035 + .03, .83, -.27], [s * .07 + .03, .85, -.4]], .034, { sides: 6, taper: .75 });
  const h = new Kit(); rideHat(h, c); k.limb('head', [0, .84, .06]); k.graft(h, { p: [0, .13, .06], r: [0, 0, 0], s: .82 }); k.limb(); k.marks.muzzle = [.1, .52, .42];
  if (!c.us) {
    const x = .33, tub = new THREE.SphereGeometry(.17, 18, 12), a = tub.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > .05) a.setY(i, .05); tub.computeVertexNormals(); k.add('glaze', tub, body, { p: [x, .29, .0], s: [.82, .95, 2.2] }); k.add('cloth', new THREE.CylinderGeometry(.1, .1, .01, 18), '#231d19', { p: [x, .344, -.06], s: [1, 1, 1.5] }); cross(k, [x + .14, .28, .04], .045, { r: [0, PI / 2, 0] }); k.limb('wheelS', [x + .17, .145, -.12]); wheel(k, x + .17, .145, -.12, .145, .055, { spokes: 8 }); k.limb(); k.add('glaze', new THREE.TorusGeometry(.165, .032, 6, 14, PI), body, { p: [x + .17, .145, -.12], r: [0, PI / 2, 0] }); k.tube('metal', '#4b4e56', [[.05, .2, .14], [x, .16, .14]], .015, { sides: 5 }); k.tube('metal', '#4b4e56', [[.05, .2, -.16], [x + .15, .15, -.12]], .015, { sides: 5 });
    const g = new Kit(); weapon(g, 'mg', [0, 0, 0]); k.graft(g, { p: [x, .45, .06], s: .62 }); k.cyl('metal', '#6b6f78', [x, .39, .12], .014, .018, .12); k.lift(1, 0); for (const l of Object.values(k.parts)) for (const q of l) q.translate(-.15, 0, 0); for (const o of [k.pivots, k.marks]) for (const v of Object.values(o)) v[0] -= .15;
  }
  if (!bare) { k.lift(1.02, .085); base(k, c, .37); } return k;
}
export function jeep(c, bare) { // the major stands up in the front to see better
  const k = new Kit(), body = c.tank, dark = c.tank2, R = .135, seat = '#7a5f3a';
  for (const [t, z] of [['axF', .32], ['axB', -.29]]) { k.limb(t, [0, R, z]); for (const s of [-1, 1]) wheel(k, s * .265, R, z, R, .085, { hub: body }); } k.limb();
  k.box('glaze', dark, [0, .17, 0], [.3, .07, .82], .02); plate(k, 'glaze', body, [[-.44, .2], [-.44, .4], [-.12, .4], [-.06, .28], [.1, .28], [.13, .42], [.13, .2]], .03, .235); plate(k, 'glaze', body, [[-.44, .2], [-.44, .4], [-.12, .4], [-.06, .28], [.1, .28], [.13, .42], [.13, .2]], .03, -.235); k.box('glaze', body, [0, .3, -.445], [.5, .2, .03], .01); k.box('cloth', dark, [0, .2, -.15], [.46, .03, .56], .008);
  k.box('glaze', body, [0, .315, .29], [c.us ? .4 : .36, .2, .33], .03, { r: [c.us ? .03 : .13, 0, 0] }); for (const s of [-1, 1]) k.box('glaze', body, [s * .245, .305, .325], [.13, .025, .3], .01, { r: [c.us ? 0 : .06, 0, 0] });
  if (c.us) { for (let i = 0; i < 7; i++) slab(k, 'cloth', '#1d1f16', [(i - 3) * .036, .31, .459], [.018, .12, .012]); star(k, '#f6f3e8', [0, .417, .28], .085, { r: [-PI / 2 + .03, 0, PI] }); } else { k.cyl('cloth', RUBBER, [0, .415, .3], .115, .115, .06, { r: [.13, 0, 0] }); k.cyl('glaze', body, [0, .446, .304], .06, .06, .012, { r: [.13, 0, 0] }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) slab(k, 'glaze', dark, [s * .253, .25 + i * .03, -.28], [.01, .012, .26]); }
  for (const s of [-1, 1]) { k.cyl('glaze', dark, [s * .14, .34, .445], .042, .036, .05, { r: [PI / 2, 0, 0] }); k.ball('glow', '#ffeec4', [s * .14, .34, .468], .032, [1, 1, .35], { g: .42 }); } k.box('metal', '#6b6f78', [0, .2, .475], [.56, .04, .03], .008); mark(k, c, [.257, .3, -.28], .06, { r: [0, PI / 2, 0] }); mark(k, c, [-.257, .3, -.28], .06, { r: [0, -PI / 2, 0] });
  { const y0 = .41, y1 = .6, z = .115; for (const [a, b] of [[[-.21, y0, z], [-.21, y1, z - .05]], [[.21, y0, z], [.21, y1, z - .05]], [[-.21, y1, z - .05], [.21, y1, z - .05]], [[-.21, y0, z], [.21, y0, z]], [[0, y0, z], [0, y1, z - .05]]]) k.tube('glaze', body, [a, b], .014, { sides: 5, len: 2 }); }
  for (const s of [-1, 1]) { k.box('cloth', seat, [s * .115, .27, -.1], [.17, .05, .17], .02); k.box('cloth', seat, [s * .115, .36, -.2], [.17, .16, .045], .02, { r: [-.15, 0, 0] }); } k.ring('glaze', '#17151a', [-.115, .42, .055], .062, .01, { r: [-.9, 0, 0] }); if (c.us) wheel(k, 0, .33, -.5, .125, .075, { hub: body }), 0; else k.cyl('cloth', '#8a8468', [0, .43, -.39], .055, .055, .46, { r: [0, 0, PI / 2] }); k.box('glaze', c.us ? '#626b32' : '#4b5760', [.17, .47, -.37], [.09, .15, .13], .015); k.cyl('metal', '#6b6f78', [-.2, .72, -.42], .004, .007, .62); k.box('cloth', c.facing, [-.2, .98, -.48], [.008, .08, .13], .003);
  const d = new Kit(); soldier(d, c, { legs: false, pack: false, pouches: false }); limbArm(d, c, '', -1, [-.09, .68, .28], { cuff: c.main }); limbArm(d, c, '', 1, [.09, .68, .28], { cuff: c.main }); d.limb(); head(d, c, 1.0, .13, { smile: 1 }); helmet(d, c, 1.075, .134, { net: false }); k.graft(d, { p: [-.115, .075, -.1], s: .6 });
  const m = new Kit(), mc = { ...c, main: c.us ? '#cdb67a' : '#97a7b3' }; soldier(m, mc, { pack: false, high: true, pouches: false, web: false, straps: BRASS, leg: c.us ? '#d9c598' : '#77858f' }); ribbons(m); limbArm(m, mc, '', -1, [-.26, .6, .2], { bend: .1 }); limbArm(m, mc, '', 1, [.2, .8, .3], { bend: .08 }); weapon(m, 'pistol', [.2, .825, .33]); m.limb(); head(m, mc, 1.0, .13, { hair: '#b9b0a0', brow: '#8d8474' }); peaked(m, mc, 1.085, .136); glasses(m, 0, .72, .19); k.limb('crew', [.115, .28, -.03]); k.graft(m, { p: [.115, .22, -.03], s: .68 }); k.limb();
  if (!bare) { k.lift(1, .085); base(k, c, .385); } return k;
}
export function tank(c, bare) { // the colonel looks out of the hatch of a Sherman, or a Tiger
  const k = new Kit(), body = c.tank, dark = c.tank2, skin = c.us ? null : blots('#93a3ae', '#5d6a75', 13, 2), belt = [[-.43, .2], [-.4, .1], [-.32, .035], [.3, .035], [.41, .1], [.45, .19], [.42, .265], [.34, .3], [-.36, .3], [-.42, .27]];
  const path = new THREE.CatmullRomCurve3(belt.map(([z, y]) => new THREE.Vector3(0, y, z)), true, 'catmullrom', .3), n = 38;
  for (const s of [-1, 1]) { const x = s * .262; plate(k, 'cloth', '#1c1a18', belt.map(([z, y]) => [z * .96, .165 + (y - .165) * .9]), .1, x); for (let i = 0; i < n; i++) { const p = path.getPointAt(i / n), t = path.getTangentAt(i / n), a = Math.atan2(-t.y, t.z); slab(k, 'metal', i % 2 ? '#5b5850' : '#45423c', [x, p.y, p.z], [.155, .026, .056], [a, 0, 0]); slab(k, 'cloth', '#2b2925', [x, p.y + Math.cos(a) * .012 * (p.y > .17 ? 1 : -1), p.z], [.15, .014, .02], [a, 0, 0]); }
    for (let i = 0; i < (c.us ? 6 : 7); i++) { const z = c.us ? -.31 + i * .124 : -.33 + i * .108, r = c.us ? .062 : .078, q = x + s * (i % 2 && !c.us ? .058 : .066); k.cyl('cloth', RUBBER, [q, .112, z], r, r, .03, { r: [0, 0, PI / 2], seg: 16 }); k.cyl('glaze', body, [q + s * .006, .112, z], r * .72, r * .72, .032, { r: [0, 0, PI / 2], seg: 14 }); k.ball('metal', '#6b6f78', [q + s * .02, .112, z], .016); } for (const [z, y, r] of [[.375, .19, .068], [-.365, .19, .06]]) { k.cyl('metal', '#8d949d', [x + s * .06, y, z], r, r, .035, { r: [0, 0, PI / 2], seg: 12 }); k.ball('glaze', body, [x + s * .08, y, z], .024); } }
  const P = { paint: skin };
  if (c.us) { plate(k, 'glaze', body, [[-.43, .14], [-.43, .31], [.36, .31], [.45, .18], [.4, .1], [-.36, .09]], .36); plate(k, 'glaze', body, [[-.45, .3], [-.43, .41], [.16, .41], [.38, .3]], .66); k.cyl('glaze', body, [0, .19, .385], .075, .075, .34, { r: [0, 0, PI / 2] }); star(k, '#f6f3e8', [-.12, .352, .29], .058, { r: [-1.08, 0, 0] }); k.ball('glaze', dark, [.15, .37, .27], .045); k.cyl('metal', GUN, [.15, .38, .34], .011, .011, .13, { r: [PI / 2, 0, 0] }); }
  else { plate(k, 'glaze', body, [[-.44, .12], [-.44, .3], [.4, .3], [.46, .2], [.4, .1]], .36, 0, P); k.box('glaze', body, [0, .355, -.05], [.7, .11, .76], .01, P); k.box('glaze', body, [0, .35, .33], [.7, .12, .03], .008, P); k.box('glaze', '#17181c', [-.14, .375, .347], [.12, .03, .012], .004); k.ball('glaze', dark, [.15, .36, .345], .046); k.cyl('metal', GUN, [.15, .36, .4], .012, .012, .12, { r: [PI / 2, 0, 0] }); k.box('metal', '#5b5850', [0, .235, .445], [.3, .07, .03], .008, { r: [-.5, 0, 0] }); for (const s of [-1, 1]) k.cyl('metal', '#4a3a30', [s * .12, .34, -.47], .036, .036, .2); }
  for (const s of [-1, 1]) { mark(k, c, [s * (c.us ? .332 : .352), .355, -.08], .055, { r: [0, s * PI / 2, 0] }); k.box('glaze', body, [s * .262, .312, .0], [.17, .014, .9], .006); k.cyl('glaze', '#ffeec4', [s * .27, .37, c.us ? .32 : .355], .028, .028, .03, { r: [PI / 2, 0, 0] }); }
  k.cyl('cloth', '#a08a55', [-.05, .445, -.36], .05, .05, .36, { r: [0, 0, PI / 2] }); k.box('glaze', dark, [.22, .46, -.36], [.1, .11, .12], .015); k.tube('metal', '#6b6f78', [[-.3, .425, -.3], [-.3, .425, .1]], .013, { sides: 5 }); k.box('metal', '#8d949d', [-.3, .428, .13], [.07, .02, .08], .006); for (let i = 0; i < 4; i++) slab(k, 'metal', '#45423c', [.29, .43, -.2 + i * .065], [.08, .03, .055]);
  // turret and gun turn together, so both hang on the same spot
  const top = [0, .42, -.04]; k.limb('turret', top); if (c.us) { k.turn('glaze', body, [[.215, .41], [.235, .46], [.225, .53], [.17, .585], [.1, .6], [0, .602]], { s: [.94, 1, 1.12], p: [0, 0, -.05] }); k.ball('glaze', body, [0, .5, -.26], .13, [1.1, .6, .8]); k.box('glaze', dark, [0, .5, .19], [.24, .13, .09], .035); star(k, '#f6f3e8', [.212, .5, -.05], .06, { r: [-.16, PI / 2, 0] }); star(k, '#f6f3e8', [-.212, .5, -.05], .06, { r: [-.16, -PI / 2, 0] }); }
  else { k.cyl('glaze', body, [0, .495, -.07], .222, .228, .17, { seg: 30, paint: skin }); k.box('glaze', body, [0, .495, .06], [.42, .165, .2], .015, P); k.cyl('glaze', body, [0, .582, -.05], .2, .222, .012, { seg: 30 }); k.box('glaze', dark, [0, .495, .175], [.4, .13, .045], .012); k.box('glaze', dark, [0, .5, -.31], [.3, .12, .1], .02); cross(k, [.226, .5, -.06], .052, { r: [0, PI / 2, 0] }); cross(k, [-.226, .5, -.06], .052, { r: [0, -PI / 2, 0] }); }
  k.cyl('glaze', dark, [.0, .605, -.1], .115, .12, .045, { seg: 20 }); k.cyl('glaze', dark, [-.0, .66, -.225], .1, .1, .018, { r: [1.25, 0, 0], seg: 20 }); k.cyl('metal', '#6b6f78', [-.17, .82, -.2], .004, .007, .52); k.box('cloth', c.facing, [-.17, 1.03, -.27], [.008, .085, .14], .003); k.ring('cloth', c.facing, [0, .425, -.06], .234, .012, { s: [.98, 1.08, 1.6] });
  const m = new Kit(); soldier(m, c, { legs: false, pack: false, pouches: false, web: !c.us }); limbArm(m, c, '', -1, [-.2, .56, .17], { bend: .1 }); limbArm(m, c, '', 1, [.27, .93, .2], { bend: .1, cuff: c.facing }); m.limb(); head(m, c, 1.0, .13, { hair: c.us ? '#8a5327' : '#d6b06a', smile: .6, whisk: false }); // leather helmet with earphones, or the black cap of the armoured troops
  if (c.us) { m.add('cloth', new THREE.SphereGeometry(.156, 22, 12, 0, 6.3, 0, 1.7), '#a8703c', { p: [0, 1.065, -.01], s: [1, 1.04, 1.06] }); for (const s of [-1, 1]) m.cyl('glaze', '#4a2f1c', [s * .148, .99, 0], .055, .055, .035, { r: [0, 0, PI / 2] }); goggles(m, 1.12, .148, .14); } else { peaked(m, { ...c, main: '#2a2d33' }, 1.085, .136, { band: '#17181c' }); m.tube('glaze', '#17181c', [[-.15, 1.0, 0], [-.17, 1.16, 0], [0, 1.235, -.01], [.17, 1.16, 0], [.15, 1.0, 0]], .012, { sides: 5 }); for (const s of [-1, 1]) m.cyl('glaze', '#17181c', [s * .15, .995, 0], .048, .048, .04, { r: [0, 0, PI / 2] }); } k.graft(m, { p: [0, .36, -.1], s: .62 });
  k.limb('gun', top); const L = c.us ? .63 : .7, y = .5; k.cyl('metal', c.us ? '#93a052' : '#6a7883', [0, y, (.2 + L) / 2], .021, .032, L - .2, { r: [PI / 2, 0, 0], seg: 14 }); k.cyl('metal', dark, [0, y, .25], .042, .048, .12, { r: [PI / 2, 0, 0] }); if (c.us) k.cyl('metal', '#78863f', [0, y, L - .02], .029, .029, .06, { r: [PI / 2, 0, 0] }); else for (const z of [0, .045]) k.cyl('metal', '#4f5b65', [0, y, L - .06 + z], .04, .04, .03, { r: [PI / 2, 0, 0] }); k.cyl('cloth', '#0b0908', [0, y, L + .012], .014, .014, .004, { r: [PI / 2, 0, 0] }); k.limb(); k.marks.muzzle = [0, y, L + .03];
  if (!bare) { k.lift(1.04, .085); base(k, c, .39); } return k;
}

// ---------- What does not move ----------
function mine(c) { // teller mines half dug in, a coil of wire and a board to say so
  const k = new Kit(), plateMine = (x, y, z, r, tilt = 0) => { k.turn('glaze', c.us ? '#c9bb78' : '#86939d', [[0, 0], [r, 0], [r * 1.04, .035], [r * .98, .075], [r * .62, .105], [r * .6, .125], [r * .2, .135], [0, .135]], { p: [x, y, z], r: [tilt, 0, 0], sharp: true, seg: 30 }); k.ring('metal', c.metal, [x, y + .108, z], r * .6, .01, { r: [PI / 2 + tilt, 0, 0] }); k.cyl('metal', '#dfe5ee', [x, y + .145, z], .03, .036, .03, { r: [tilt, 0, 0] }); k.ring('cloth', c.facing, [x, y + .05, z], r * 1.03, .014, { r: [PI / 2 + tilt, 0, 0] }); };
  k.lumps('cloth', '#7d6243', [[0, .075, .06, .31, [1.1, .3, 1]], [-.18, .075, -.14, .2, [1, .45, 1]], [.2, .07, -.12, .2, [1, .4, 1]]]); plateMine(0, .075, .1, .25); plateMine(-.02, .205, .085, .2); plateMine(.21, .06, -.17, .14, -.5); k.ball('glow', '#ff4a2a', [-.02, .362, .085], .022, 1, { g: .75 });
  k.cyl('cloth', WOOD, [-.13, .42, -.19], .022, .026, .84); k.box('cloth', '#f4eedd', [-.13, .77, -.155], [.44, .27, .035], .012, { r: [-.06, 0, .05] }); k.box('cloth', '#c3212d', [-.13, .77, -.158], [.475, .305, .03], .012, { r: [-.06, 0, .05] }); // a skull: no need to know the language
  k.ball('cloth', '#1a1614', [-.13, .795, -.136], .072, [1, .95, .22]); k.box('cloth', '#1a1614', [-.13, .725, -.134], [.075, .055, .018], .01); for (const s of [-1, 1]) { k.ball('cloth', '#f4eedd', [-.13 + s * .028, .79, -.119], .021, [1, 1.1, .3]); slab(k, 'cloth', '#1a1614', [-.13 + s * .13, .765, -.138], [.13, .022, .012], [0, 0, s * .5]); slab(k, 'cloth', '#1a1614', [-.13 + s * .13, .765, -.138], [.13, .022, .012], [0, 0, -s * .5]); }
  const N = 84, wire = Array.from({ length: N }, (_, i) => { const t = i / (N - 1), a = -.5 + t * 4.2, w = t * PI * 2 * 9; return [Math.cos(a) * (.33 + Math.cos(w) * .055), .085 + Math.sin(w) * .075, .02 + Math.sin(a) * (.33 + Math.cos(w) * .055)]; }); k.tube('metal', '#8d8a84', wire, .0075, { sides: 4, len: 210 }); k.lift(1, .085); base(k, c, .385); return k;
}
const bag = (k, x, y, z, r, i) => k.add('cloth', new THREE.SphereGeometry(.1, 10, 7), ['#c6ae7c', '#b59b68', '#d2bc8c'][i % 3], { p: [x, y, z], r: [0, r, 0], s: [1.25, .58, .8] });
function standard(c) {
  const k = new Kit(); for (let l = 0; l < 3; l++) for (let i = 0; i < 9 - l; i++) { const a = (i + l * .5) / (9 - l) * PI * 2, r = .285 - l * .045; bag(k, Math.cos(a) * r, .06 + l * .1, Math.sin(a) * r, PI / 2 - a, i + l); } k.lumps('cloth', '#8a6f4c', [[0, .2, 0, .24, [1, .5, 1]]]); k.cyl('glaze', c.us ? '#e9e2cf' : '#3a3f46', [0, 1.05, -.03], .02, .025, 1.6); k.ball('metal', BRASS, [0, 1.88, -.03], .045); if (c.us) { for (const s of [-1, 1]) k.tube('metal', BRASS, [[s * .02, 1.92, -.03], [s * .11, 2.0, -.04], [s * .13, 1.9, -.04]], .024, { sides: 6, taper: .5 }); k.ball('metal', BRASS, [0, 1.95, -.02], .034, [.9, 1.3, .9]); } else k.add('metal', new THREE.ConeGeometry(.036, .14, 6), '#dfe5ee', { p: [0, 1.97, -.03] });
  flag(k, [0, 1.46, -.03], .82, .56, ...(c.us ? [starsStripes, 54, 39] : [army, 42, 30])); const h = new Kit(); helmet(h, c, 0, .134); k.graft(h, { p: [.13, .4, .16], r: [.2, .5, -.1] }); k.box('glaze', c.us ? '#a9b862' : '#5b6873', [-.14, .36, .14], [.2, .11, .13], .012, { r: [0, .3, 0] }); mark(k, c, [-.12, .365, .212], .034, { r: [0, .3, 0] }); k.lift(1, .085); base(k, c, .385); return k;
}
// Somebody in a rain cape with a helmet over the eyes. This is all the enemy gets to see.
function stranger(c) {
  const k = new Kit(), col = c.us ? '#d3bf85' : '#66798a', dark = c.us ? '#75653a' : '#29323b', spots = c.us ? blots('#b09a5e', '#e6d6a4', 7) : blots('#4b5b69', '#7f8f9a', 7, 1);
  k.ball('cloth', '#0d0a0c', [0, .97, .01], .13); k.turn('cloth', dark, [[.3, .02], [.24, .4], [.19, .8], [.05, .9]], { seg: 14 }); cloak(k, col, [[.34, 0], [.32, .12], [.275, .35], [.24, .56], [.22, .72], [.2, .83], [.15, .9]], { gap: .14, lining: dark, seg: 34 });
  k.turn('cloth', col, [[.318, .4], [.29, .52], [.24, .7], [.17, .86], [.1, .93]], { seg: 34, paint: spots }); k.ring('cloth', c.facing, [0, .905, .005], .128, .036, { s: [1, 1, 1.2] }); k.tube('glaze', '#2b2220', [[.16, .8, .13], [.03, .62, .27], [-.13, .45, .27]], .018, { sides: 5 });
  for (const s of [-1, 1]) k.ball('glow', '#ffe9c0', [s * .046, 1.0, .118], .011, [1.5, .7, .5], { g: .35 }); helmet(k, c, 1.045, .142); k.cyl('metal', '#50545e', [-.17, 1.02, -.19], .016, .016, .52, { r: [0, 0, .22] }); k.box('glaze', WOOD, [-.105, .76, -.215], [.05, .2, .045], .012, { r: [0, 0, .22] }); k.lift(.98, .085); base(k, c, .37); return k;
}
// A soldier in the ranks behind, simple enough to draw by the hundred.
export function ranker(c) {
  const k = new Kit(), box = (col, p, s, r) => k.add('cloth', new THREE.BoxGeometry(...s), col, { p, r });
  for (const s of [-1, 1]) { box(c.leg, [s * .075, .3, 0], [.12, .26, .13]); box(c.boot, [s * .075, .1, .02], [.12, .2, .18]); box(c.main, [s * .19, .6, .07], [.09, .3, .13], [-.5, 0, 0]); }
  k.add('cloth', new THREE.CylinderGeometry(.14, .155, .44, 7), c.main, { p: [0, .62, 0] }); box(c.trim, [0, .5, 0], [.3, .05, .29]); box('#8f7a4c', [0, .68, -.18], [.22, .24, .12]); box(c.facing, [0, .85, .02], [.17, .05, .17]);
  k.add('cloth', new THREE.IcosahedronGeometry(.115, 1), c.skin, { p: [0, .95, .01] }); k.add('glaze', new THREE.SphereGeometry(.155, 9, 5, 0, 6.3, 0, 1.6), c.felt, { p: [0, 1.0, 0] }); if (!c.us) k.add('glaze', new THREE.CylinderGeometry(.155, .185, .06, 9), c.felt, { p: [0, .985, -.01] });
  k.add('cloth', new THREE.BoxGeometry(.05, .07, .4), '#7b4d2b', { p: [.06, .64, .2], r: [.25, .5, 0] }); k.add('metal', new THREE.CylinderGeometry(.014, .014, .42, 5), '#565b66', { p: [-.09, .73, .47], r: [PI / 2 - .25, 0, .5] }); return k;
}
export { helmet, wheel, bag, slab, plate, blots, weapon };
// The men who serve the guns: one carries the shells, the other pulls the cord.
export function crew(c, loads) {
  const k = new Kit(); soldier(k, c, { pack: false, pouches: !loads, jacket: loads ? (c.us ? '#d9c48f' : '#a5b1ba') : c.main });
  limbArm(k, c, 'armL', -1, loads ? [-.08, .6, .27] : [-.21, .52, .1], { cuff: c.skin, bend: .1 }); limbArm(k, c, 'staff', 1, loads ? [.08, .6, .27] : [.19, .6, .24], { cuff: loads ? c.skin : c.facing, bend: .1 });
  k.limb(); head(k, c, 1.0, .13, { hair: c.us ? '#6b3f22' : '#c79a55', smile: .8 }); helmet(k, c, 1.075, .134, { badge: false }); return k.lift(.93);
}
export { captain };


export const MAKE44 = { 0: stranger, [SPY]: spy, [SCOUT]: bike, [MINER]: engineer, [SERGEANT]: sergeant, [LIEUTENANT]: lieutenant, [CAPTAIN]: captain, [MAJOR]: jeep, [COLONEL]: tank, [GENERAL]: general, [MARSHAL]: c => c.us ? montgomery(c) : rommel(c), [BOMB]: mine, [FLAG]: standard };
export const SIZE44 = { 0: .8, [SPY]: .8, [SCOUT]: .9, [MINER]: .84, [SERGEANT]: .85, [LIEUTENANT]: .85, [CAPTAIN]: .86, [MAJOR]: .94, [COLONEL]: .96, [GENERAL]: .9, [MARSHAL]: .95, [BOMB]: .9, [FLAG]: .74 };
export const TITLE44 = ['Unknown', 'Spy', 'Scout', 'Engineer', 'Sergeant', 'Lieutenant', 'Captain', 'Major', 'Colonel', 'General', 'Marshal', 'Mine', 'Flag'];
export const WHO44 = { 1: { [SPY]: 'Agent of the Resistance', [SCOUT]: 'Despatch rider', [MINER]: 'Combat engineer', [SERGEANT]: 'Machine gunner', [LIEUTENANT]: 'Platoon leader', [CAPTAIN]: 'Captain of paratroops', [MAJOR]: 'Major in a jeep', [COLONEL]: 'Colonel in a Sherman', [GENERAL]: 'Patton', [MARSHAL]: 'Montgomery', [BOMB]: 'Buried mines', [FLAG]: 'The Stars and Stripes' }, [-1]: { [SPY]: 'The man in black', [SCOUT]: 'Motorcycle and sidecar', [MINER]: 'Pioneer', [SERGEANT]: 'Machine gunner', [LIEUTENANT]: 'Platoon leader', [CAPTAIN]: 'Captain of paratroops', [MAJOR]: 'Major in a field car', [COLONEL]: 'Colonel in a Tiger', [GENERAL]: 'General of armour', [MARSHAL]: 'Rommel', [BOMB]: 'Teller mines', [FLAG]: 'The army’s colours' } };
export const SIDE44 = { 1: 'The Allies', [-1]: 'The Germans' };
