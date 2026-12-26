// What the guest armies wear and drive: the Japanese, the Russians, the Arabs, the Turks and the Armenians.
// The men themselves are the ones of figures44.js; here are their hats, marks, swords, commanders and the gun truck.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { head as bare, limbArm, base, steps, cloak } from './figures.js';
import { star, cross, soldier, peaked, beret, wheel, weapon, ribbons, glasses, plate, slab, blots } from './figures44.js';

const PI = Math.PI, BRASS = '#d9a441', GUN = '#3b3e46', STEEL = '#e6ebf2', WOOD = '#8a5730';

// ---------- Marks: what is painted on vehicles, guns and wings, looking to +z ----------
const disc = (k, col, p, r, d, o) => k.add('cloth', new THREE.CylinderGeometry(r, r, d, 26).rotateX(PI / 2), col, { p, ...o });
function moon(k, col, p, r, d, o) { // the crescent opens to the right, with the star in front of it
  const s = new THREE.Shape(), n = 22, a = .63, b = .827; for (let i = 0; i <= n; i++) { const t = a + (2 * PI - 2 * a) * i / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r * .62 - r * .14, Math.sin(t) * r * .62); } for (let i = 0; i <= n; i++) { const t = 2 * PI - b - (2 * PI - 2 * b) * i / n; s.lineTo(r * .02 + Math.cos(t) * r * .497, Math.sin(t) * r * .497); }
  k.add('cloth', new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), col, { p, ...o }); const t = new THREE.Shape(); for (let i = 0; i < 10; i++) { const u = i * PI / 5 + PI, q = (i % 2 ? .1 : .235) * r; t[i ? 'lineTo' : 'moveTo'](r * .46 + Math.cos(u) * q, Math.sin(u) * q); } k.add('cloth', new THREE.ExtrudeGeometry(t, { depth: d, bevelEnabled: false }), col, { p, ...o });
}
export function mark(k, c, p, r, o = {}) {
  if (!c.mark) return c.us ? star(k, '#f6f3e8', p, r, o) : cross(k, p, r * .82, o);
  if (c.mark === 'sun') { disc(k, '#f8f4ea', p, r, .01, o); disc(k, '#c8202c', p, r * .8, .018, o); }
  if (c.mark === 'redstar') { star(k, '#f8f4ea', p, r * 1.12, { ...o, d: .006 }); star(k, '#cc2027', p, r * .88, { ...o, d: .012 }); }
  if (c.mark === 'round') c.rings.forEach((col, i) => disc(k, col, p, r * (1 - i / c.rings.length * (c.rings.length > 3 ? .92 : 1)), .01 + i * .007, o));
  if (c.mark === 'crescent') { disc(k, '#f8f4ea', p, r, .01, o); disc(k, '#d21f2b', p, r * .9, .018, o); moon(k, '#fbf7ee', p, r * .84, .015, o); }
}

// ---------- Hats ----------
const fur = (k, col, y, R, size, n) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = size * (.92 + (i * 7 % 5) * .04); k.add('cloth', new THREE.IcosahedronGeometry(q, 1), col, { p: [Math.cos(a) * R, y + (i * 3 % 4 - 1.5) * size * .08, -.008 + Math.sin(a) * R * 1.04] }); } };
const check = (c, f = 13, g = 74) => (x, y, z, q) => { const a = Math.atan2(x, z) * f; if (Math.sin(a) * Math.sin(y * g) > .12) q.set(c.facing); };
export function hat(k, c, y, r, { band = c.facing, badge = true, net = true, loose = false, felt = c.felt } = {}) {
  if (c.hat === 'pot') {
    k.add('glaze', new THREE.SphereGeometry(r * 1.24, 26, 14, 0, 6.3, 0, 1.6), felt, { p: [0, y, -.008], s: [1, 1.04, 1.08] }); k.add('glaze', new THREE.CylinderGeometry(r * 1.24, r * 1.42, .035, 26), felt, { p: [0, y - .012, -.008], s: [1, 1, 1.07] }); if (band) k.ring('cloth', band, [0, y + .036, -.008], r * 1.235, .016, { s: [1, 1.08, 1.5] });
    if (c.mark === 'sun') { if (badge) star(k, '#f6cf5c', [0, y + .09, r * 1.24], .044, { r: [-.42, 0, 0] }); if (!loose) k.add('cloth', new THREE.CylinderGeometry(r * 1.2, r * 1.42, .17, 14, 1, true, PI - 1.15, 2.3), c.main, { p: [0, y - .1, -.012] }); }
    else if (badge) moon(k, '#fbf7ee', [0, y + .088, r * 1.25], .062, .008, { r: [-.42, 0, 0] });
    if (net) for (let i = 0; i < 7; i++) { const a = i * .9 + .5, e = .6 + (i % 3) * .24; k.lumps('cloth', c.leg, [[Math.cos(a) * r * 1.24 * Math.cos(e), y + r * 1.27 * Math.sin(e), -.008 + Math.sin(a) * r * 1.33 * Math.cos(e), .024, [1.4, .5, 1.2]]]); } }
  if (c.hat === 'ushanka') { // the flaps tied up over the crown, a red star on the fur in front
    k.add('cloth', new THREE.SphereGeometry(r * 1.2, 22, 12, 0, 6.3, 0, 1.6), '#8d7f70', { p: [0, y, -.008], s: [1, 1.12, 1.06] }); fur(k, felt, y + .012, r * 1.13, .043, 15); if (band) k.ring('cloth', band, [0, y + .066, -.008], r * 1.14, .02, { s: [1, 1.06, 1.3] });
    k.ball('cloth', felt, [0, y + .062, r * 1.12], .062, [1.35, .95, .55]); for (const s of [-1, 1]) k.ball('cloth', felt, [s * r * 1.14, y + .045, -.01], .062, [.55, 1.15, 1.3]); if (badge) { star(k, '#f0c35a', [0, y + .066, r * 1.12 + .034], .044, { d: .006 }); star(k, '#cf2027', [0, y + .066, r * 1.12 + .034], .034, { d: .012 }); }
  }
  if (c.hat === 'keffiyeh') { // white cloth with a check in the colour of the side, two black cords, the ends over the shoulders
    k.add('cloth', new THREE.SphereGeometry(r * 1.2, 44, 20, 0, 6.3, 0, 1.72), felt, { p: [0, y - .012, -.012], s: [1, 1.04, 1.05], paint: check(c) }); for (const d of [.034, .062]) k.ring('cloth', '#17151a', [0, y + d, -.012], r * (1.2 - d * 1.4), .0145, { s: [1, 1.05, 1.2] });
    if (!loose) { const g = new THREE.LatheGeometry([[.232, -.31], [.222, -.27], [.176, -.19], [.158, -.1], [.158, -.015]].map(([x, h]) => new THREE.Vector2(x * r / .134, h)), 46, .82, 2 * PI - 1.64), q = g.clone(); k.add('cloth', g, felt, { p: [0, y, -.012], paint: check(c, 15, 60) }); q.index.array.reverse(); q.computeVertexNormals(); k.add('cloth', q, '#d9d2c2', { p: [0, y, -.012], s: [.985, 1, .985] }); for (const s of [-1, 1]) k.tube('cloth', felt, [[s * .112, y - .02, .098], [s * .118, y - .1, .102], [s * .134, y - .19, .118], [s * .17, y - .305, .15]], .017, { sides: 6 }); }
  }
  if (c.hat === 'papakha') { // tall black lambswool
    k.add('cloth', new THREE.CylinderGeometry(r * 1.24, r * 1.16, .17, 22), felt, { p: [0, y + .062, -.008] }); fur(k, felt, y + .002, r * 1.12, .034, 15); fur(k, felt, y + .062, r * 1.17, .034, 15); fur(k, felt, y + .12, r * 1.17, .034, 15); k.ball('cloth', band || felt, [0, y + .146, -.008], r * 1.17, [1, .2, 1]);
    if (badge) { disc(k, '#f0b54a', [0, y + .072, r * 1.17 + .03], .036, .01, {}); c.rings?.forEach((col, i) => disc(k, col, [0, y + .072, r * 1.17 + .03], .03 - i * .009, .018 + i * .006, {})); } if (band) k.ring('cloth', band, [0, y - .02, -.008], r * 1.17, .013, { s: [1, 1, 1.3] });
  }
}
// Moustache and beard go with the face.
export function face(k, c, y, r, o = {}) {
  const hair = o.own ? o.hair : c.hair; bare(k, c, y, r, { ...o, hair, brow: o.own ? o.brow || o.hair : c.hair, whisk: o.whisk ?? false }); if (o.lady) return;
  if (o.stache ?? c.stache) for (const s of [-1, 1]) k.tube('cloth', hair, [[0, y - r * .29, r * 1.05], [s * r * .28, y - r * .3, r * 1.0], [s * r * .56, y - r * (o.stache > 1 ? .2 : .42), r * .86]], r * (o.stache > 1 ? .16 : .13), { taper: .35, sides: 6 });
  if (o.beard) { k.ball('cloth', hair, [0, y - r * .72, r * .52], r * .52, [1.12, .74, .8]); for (const s of [-1, 1]) k.ball('cloth', hair, [s * r * .72, y - r * .42, r * .42], r * .32, [.7, 1.25, .9]); }
}
// A blade from the hand at p towards d, a unit vector; bend: how much it curves.
export function blade(k, kind, p, d, n = 1) {
  const b = kind === 'katana' ? .035 : kind === 'saif' ? .1 : .055, L = (kind === 'katana' ? .56 : .5) * n, up = new THREE.Vector3(...d).normalize(), side = new THREE.Vector3(0, 0, -1).addScaledVector(up, up.z).normalize(), at = (t, q = 0) => { const v = new THREE.Vector3(...p).addScaledVector(up, t).addScaledVector(side, q); return [v.x, v.y, v.z]; };
  k.tube('metal', STEEL, [at(.05), at(.05 + L * .35, -b * .35), at(.05 + L * .7, -b * .2), at(.05 + L, b * .55)], .019, { sides: 5, taper: .4, len: 10 }); k.tube('glaze', kind === 'katana' ? '#26201d' : '#5a3319', [at(-.13), at(.04)], .019, { sides: 7 }); if (kind === 'katana') { const v = at(.045), g = new THREE.CylinderGeometry(.045, .045, .014, 16).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)); k.add('metal', g, BRASS, { p: v }); } else { k.ball('metal', BRASS, at(.045), .03, [1.7, .7, .9]); k.ball('metal', BRASS, at(-.14), .026); }
}

// ---------- The commanders ----------
const CHIEF = {
  jp: [{ coat: '#f6f2e8', leg: '#f6f2e8', hat: 'peaked', cap: '#f6f2e8', band: '#1d2030', hair: '#4a4444', glove: '#ffffff', medals: 2, sword: 'katana', pose: 'rest', smooth: true, belt: '#d9b45a' }, { coat: '#b98d3c', leg: '#a97f35', len: .2, hat: 'peaked', cap: '#b98d3c', band: '#b3262c', stache: 1, medals: 1, sword: 'katana', pose: 'raise', belt: '#5b3520' }],
  ru: [{ coat: '#7f9a86', leg: '#3e4a5c', hat: 'peaked', cap: '#7f9a86', band: '#b3262c', hair: '#a99a86', medals: 5, pose: 'fist', belt: '#d9b45a' }, { coat: '#9a9187', leg: '#5d5a58', len: .1, hat: 'papakha', felt: '#c9c6bf', lapel: true, hair: '#a98a5c', medals: 1, pose: 'glasses', belt: '#4a3224' }],
  ar: [{ coat: '#faf5ea', leg: '#faf5ea', len: .08, cape: '#3b2a1e', hat: 'keffiyeh', beard: true, sword: 'saif', pose: 'raise', belt: '#c99a3c', plain: true, dagger: true }, { coat: '#d9a462', leg: '#c08d50', hat: 'keffiyeh', medals: 3, pose: 'glasses', belt: '#6d4326' }],
  tr: [{ coat: '#a39c6b', leg: '#8a8458', len: .1, hat: 'papakha', felt: '#2d2725', hair: '#8f8a84', cape: '#6f6c49', medals: 2, pose: 'glasses', belt: '#4a3224', gold: true }, { coat: '#9fb58a', leg: '#7d9269', len: .14, hat: 'peaked', cap: '#9fb58a', band: '#b3262c', lapel: true, medals: 2, pose: 'cane', belt: '#2f2a24' }],
  am: [{ coat: '#77876f', leg: '#5a6654', hat: 'papakha', felt: '#b9b2a8', cape: '#4d5a49', hair: '#8a8078', stache: 0, medals: 5, sword: 'shashka', pose: 'rest', belt: '#d9b45a' }, { coat: '#5d3836', leg: '#3a2826', len: .1, hat: 'papakha', stache: 2, sword: 'shashka', pose: 'raise', belt: '#c99a3c', shells: true }],
};
export function chief(c, top) {
  const o = CHIEF[c.key][top ? 0 : 1], k = new Kit(), d = { ...c, main: o.coat }; soldier(k, d, { jacket: o.coat, leg: o.leg, coat: o.len || 0, pack: false, web: false, pouches: false, straps: o.plain ? null : BRASS, belt: o.belt, high: true, scarf: o.plain ? o.coat : c.facing });
  // the sash says which side he is on
  k.tube('cloth', c.facing, [[-.12, .81, .07], [-.03, .7, .165], [.07, .59, .165], [.135, .5, .11]], .029, { sides: 6 }); k.tube('cloth', c.facing, [[-.12, .81, -.05], [0, .68, -.158], [.135, .5, -.1]], .029, { sides: 6 }); k.ball('metal', BRASS, [.135, .5, .115], .032, [1, 1, .6]);
  if (o.medals) { for (let i = 0; i < o.medals; i++) { const x = .045 + (i % 3) * .035, y = .74 - Math.floor(i / 3) * .055; k.box('cloth', ['#c3212d', '#2f62cc', '#f0b64c', '#3f8a45', '#8a3fa0'][i], [x, y, .152], [.026, .026, .012], .003); k.ball('metal', i % 2 ? '#dfe5ee' : '#f2cd63', [x, y - .027, .156], .016, [1, 1, .5]); } }
  if (o.lapel) for (const s of [-1, 1]) k.box('cloth', '#c3212d', [s * .058, .745, .138], [.08, .17, .024], .01, { r: [-.32, 0, s * .42] });
  if (o.gold) for (const x of [0, .025]) k.tube('metal', '#f0c869', [[.13, .81, .06], [.11 - x, .68 - x, .165], [.03, .66 - x * 2, .172], [0, .74, .16]], .009, { sides: 5 });
  if (o.shells) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl('metal', BRASS, [s * (.052 + i * .023), .69 - i * .006, .158 - i * .012], .009, .009, .075, { seg: 6 });
  if (o.dagger) { k.box('glaze', '#6b3f22', [0, .47, .175], [.05, .12, .03], .012, { r: [0, 0, .5] }); k.ball('metal', '#f2cd63', [.045, .54, .18], .024); k.ball('metal', '#dfe5ee', [-.045, .415, .175], .02); }
  if (o.cape) { cloak(k, o.cape, [[.29, .06], [.265, .3], [.225, .56], [.2, .74], [.15, .83], [.1, .865]], { gap: 1.02, lining: o.plain ? '#5a4330' : c.facing, seg: 34 }); for (const s of [-1, 1]) k.tube('metal', '#e8bd4c', [[s * .247, .07, .15], [s * .225, .3, .14], [s * .19, .56, .117], [s * .168, .74, .104], [s * .12, .84, .075]], .012, { sides: 5 }); }
  const arm = { coat: o.coat, cuff: o.gold || o.plain ? '#e8bd4c' : c.facing, glove: o.glove, rad: .054 };
  if (o.pose === 'rest') { limbArm(k, c, 'armL', -1, [-.035, .56, .25], { ...arm, bend: .13 }); limbArm(k, c, 'staff', 1, [.035, .59, .25], { ...arm, bend: .13 }); blade(k, o.sword, [0, .585, .285], [0, -1, .02], 1.0); }
  else {
    limbArm(k, c, 'armL', -1, o.pose === 'glasses' ? [-.245, .55, .12] : [-.215, .52, .09], { ...arm, bend: .15 }); if (o.pose === 'glasses') k.box('cloth', '#f1e4bd', [-.255, .5, .18], [.02, .15, .21], .006, { r: [.2, .2, 0] });
    limbArm(k, c, 'staff', 1, { raise: [.29, .97, .15], glasses: [.2, .74, .27], cane: [.24, .58, .2], fist: [.2, .62, .24] }[o.pose], { ...arm, bend: .1 });
    if (o.pose === 'raise') blade(k, o.sword, [.29, .985, .19], [.1, .9, .42]); if (o.pose === 'glasses') glasses(k, .165, .8, .29); if (o.pose === 'cane') { k.tube('glaze', '#2b1c13', [[.24, .64, .22], [.27, .3, .28], [.28, .02, .32]], .019, { sides: 7 }); k.ball('metal', '#dfe5ee', [.238, .66, .218], .036); } if (o.pose === 'fist') { k.cyl('glaze', '#b3262c', [.2, .63, .28], .024, .024, .3, { r: [.5, 0, .5] }); for (const s of [-1, 1]) k.ball('metal', BRASS, [.2 - s * .063, .63 + s * .115, .28 + s * .063], .03); }
  }
  k.limb('head', [0, .88, 0]); face(k, c, 1.02, .131, { own: !!o.hair, hair: o.hair, stache: o.stache, beard: o.beard, nose: 1.15 });
  if (o.hat === 'peaked') peaked(k, c, 1.1, .137, { col: o.cap, band: o.band, trim: '#f2cd63' }); else hat(k, { ...c, hat: o.hat }, o.hat === 'keffiyeh' ? 1.09 : 1.095, .134, { felt: o.felt, net: false }); if (o.hat === 'keffiyeh' && top) for (const h of [.034, .062]) k.ring('metal', '#e8bd4c', [0, 1.09 + h, -.012], .134 * (1.215 - h * 1.4), .0145, { s: [1, 1.05, 1.2] });
  k.limb(); k.marks.muzzle = o.pose === 'raise' ? [.32, 1.3, .36] : [.2, .75, .34]; k.lift(top ? 1.06 : 1.03, .085); steps(k, c, top ? .4 : .385, top ? 2 : 1); return k;
}

// ---------- The spies: a shadow in black, or a merchant with a pistol under his cloak ----------
export function hood(k, c) { // the ninja: only the eyes are free
  bare(k, { ...c }, 1.0, .124, { hair: '#17151a', whisk: false }); k.add('cloth', new THREE.SphereGeometry(.146, 24, 14, 0, 6.3, 0, 1.3), '#1f1d26', { p: [0, 1.0, -.006], s: [1, 1.06, 1.02] }); k.add('cloth', new THREE.SphereGeometry(.146, 24, 12, 0, 6.3, 1.72, 1.42), '#1f1d26', { p: [0, 1.0, -.004], s: [1, 1.06, 1.04] }); k.add('cloth', new THREE.SphereGeometry(.145, 20, 8, PI / 2 + .72, 2 * PI - 1.44, 1.2, .7), '#1f1d26', { p: [0, 1.0, -.005], s: [1, 1.06, 1.03] });
  k.ring('cloth', c.facing, [0, 1.062, -.005], .143, .018, { s: [1, 1.02, 1.3] }); for (const s of [-1, 1]) k.tube('cloth', c.facing, [[s * .02, 1.06, -.14], [s * .05, 1.02, -.23], [s * .09, .95, -.28]], .018, { sides: 5, taper: .5 }); k.box('metal', '#dfe5ee', [0, 1.066, .146], [.1, .04, .01], .004, { r: [-.1, 0, 0] });
  blade(k, 'katana', [.13, .98, -.17], [-.5, -.86, 0], .8);
}

// ---------- The gun truck: a pick-up with a heavy machine gun in the back ----------
export function truck(c, plain) {
  const k = new Kit(), body = c.tank, dark = c.tank2, R = .135, P = { paint: blots(...c.camo, 12, 1) };
  for (const [t, z] of [['axF', .33], ['axB', -.29]]) { k.limb(t, [0, R, z]); for (const s of [-1, 1]) wheel(k, s * .245, R, z, R, .085, { hub: '#c9c2b2' }); } k.limb();
  k.box('glaze', dark, [0, .19, 0], [.34, .07, .9], .02); plate(k, 'glaze', body, [[.12, .2], [.12, .43], [.44, .41], [.47, .34], [.47, .2]], .4, 0, P); for (const s of [-1, 1]) { k.box('glaze', body, [s * .235, .305, .33], [.12, .03, .33], .012, P); k.ball('glow', '#ffeec4', [s * .15, .325, .472], .034, [1, 1, .4], { g: .42 }); } for (let i = 0; i < 4; i++) slab(k, 'cloth', '#201a14', [0, .27 + i * .026, .472], [.2, .012, .012]); k.box('metal', '#8d949d', [0, .2, .49], [.54, .05, .035], .012);
  // the cab: doors, posts and a roof, and the driver at the wheel
  plate(k, 'glaze', body, [[-.1, .2], [-.1, .43], [.13, .43], [.13, .2]], .47, 0, P); for (const s of [-1, 1]) { k.tube('glaze', body, [[s * .22, .43, .13], [s * .205, .62, .05]], .014, { sides: 5 }); k.tube('glaze', body, [[s * .22, .43, -.1], [s * .205, .62, -.09]], .016, { sides: 5 }); mark(k, c, [s * .236, .325, .01], .068, { r: [0, s * PI / 2, 0] }); } k.box('glaze', body, [0, .63, -.02], [.45, .025, .2], .012, P);
  const d = new Kit(); soldier(d, c, { legs: false, pack: false, pouches: false }); limbArm(d, c, '', -1, [-.09, .68, .28], { cuff: c.main }); limbArm(d, c, '', 1, [.09, .68, .28], { cuff: c.main }); d.limb(); face(d, c, 1.0, .13, { smile: 1 }); hat(d, c, 1.07, .134, { net: false, badge: false }); k.graft(d, { p: [-.1, .085, -.03], s: .42 });
  // the bed, and what people carry about in it
  k.box('cloth', '#7a6038', [0, .29, -.29], [.44, .03, .4], .008); for (const s of [-1, 1]) k.box('glaze', body, [s * .232, .345, -.29], [.028, .15, .42], .01, P); k.box('glaze', body, [0, .345, -.5], [.48, .15, .025], .01, P); k.box('cloth', c.facing, [0, .36, -.515], [.3, .05, .008], .003); wheel(k, .15, .34, -.42, .08, .05, { hub: '#c9c2b2' }); k.box('glaze', '#6d7a3c', [-.16, .38, -.43], [.1, .15, .08], .012); k.cyl('metal', '#6b6f78', [.21, .7, -.47], .004, .007, .6); k.box('cloth', c.facing, [.21, .95, -.53], [.008, .08, .13], .003);
  k.cyl('metal', '#4b4e56', [0, .5, -.2], .022, .035, .42); k.box('metal', GUN, [0, .73, -.16], [.075, .09, .26], .012); for (const s of [-1, 1]) { k.cyl('metal', '#565b66', [s * .022, .74, .16], .014, .014, .42, { r: [PI / 2, 0, 0], seg: 9 }); k.cyl('metal', '#33363d', [s * .022, .74, .37], .021, .021, .05, { r: [PI / 2, 0, 0], seg: 9 }); } for (const s of [-1, 1]) k.box('glaze', dark, [s * .115, .74, -.02], [.14, .2, .015], .006, { r: [-.12, s * -.2, 0] }); k.box('glaze', '#6d7a3c', [-.085, .71, -.15], [.09, .1, .12], .01); for (let i = 0; i < 5; i++) k.cyl('metal', BRASS, [-.05 + i * .006, .77 - i * .004, -.1 - i * .024], .008, .008, .07, { r: [0, 0, PI / 2], seg: 6 });
  const m = new Kit(); soldier(m, c, { pack: false, pouches: false, web: true, straps: BRASS }); ribbons(m); limbArm(m, c, '', -1, [-.09, .68, .3], { bend: .1 }); limbArm(m, c, '', 1, [.09, .68, .3], { bend: .1 }); m.limb(); face(m, c, 1.0, .13, {}); hat(m, c, 1.07, .134, { net: false, badge: false }); k.limb('crew', [0, .3, -.38]); k.graft(m, { p: [0, .3, -.38], s: .6 }); k.limb(); k.marks.muzzle = [0, .74, .42];
  if (!plain) { k.lift(1, .085); base(k, c, .385); } return k;
}
// A hat for the men in the ranks behind.
export function cap(k, c) {
  const a = (g, col, p, o) => k.add('cloth', g, col, { p, ...o });
  if (c.hat === 'pot') { a(new THREE.SphereGeometry(.155, 9, 5, 0, 6.3, 0, 1.6), c.felt, [0, 1.0, 0]); a(new THREE.CylinderGeometry(.155, .178, .03, 9), c.felt, [0, .985, 0]); }
  if (c.hat === 'ushanka') { a(new THREE.CylinderGeometry(.165, .165, .1, 9), c.felt, [0, 1.03, 0]); a(new THREE.SphereGeometry(.15, 9, 4, 0, 6.3, 0, 1.5), '#8d7f70', [0, 1.05, 0]); }
  if (c.hat === 'keffiyeh') { a(new THREE.SphereGeometry(.15, 12, 6, 0, 6.3, 0, 1.7), c.felt, [0, .99, 0], { paint: check(c, 6, 40) }); a(new THREE.ConeGeometry(.23, .3, 10, 1, true, .8, 2 * PI - 1.6), c.felt, [0, .88, -.01]); a(new THREE.CylinderGeometry(.148, .152, .03, 10), '#17151a', [0, 1.05, 0]); }
  if (c.hat === 'papakha') { a(new THREE.CylinderGeometry(.165, .155, .18, 10), c.felt, [0, 1.09, 0]); a(new THREE.CylinderGeometry(.158, .158, .02, 10), c.facing, [0, 1.18, 0]); }
}
