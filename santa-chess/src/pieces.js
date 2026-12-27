// The two courts. Every piece faces +z and stands on y = 0; one board square is 1 unit.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { P, N, B, R, Q, K } from './engine.js';

export const RED = {
  main: '#c41a1c', deep: '#6d1216', trim: '#fff6ea', metal: '#ffc34d', skin: '#f3b996', beard: '#fffaf0', boot: '#4a332c',
  fur: '#a26a42', furLight: '#d9b184', antler: '#e2c08f', brick: ['#c4604a', '#b5513e', '#d07256', '#a84835'], mortar: '#e9d8c4', glow: '#ffab3d', leaf: '#1f7a45', berry: '#e8202a',
};
// Kept much lighter than Santa's red, so the sides differ in brightness as well as hue.
const GREEN = {
  main: '#62a016', deep: '#355612', trim: '#e9f3bf', metal: '#8573a8', skin: '#a5cf3a', beard: '#46651c', boot: '#4a3a5e', plum: '#553478',
  fur: '#bd8d55', furLight: '#ecd3a4', antler: '#6d4a2b', brick: ['#7d7392', '#6d6381', '#8d83a1', '#60576f'], mortar: '#93ad52', glow: '#a4ff38', leaf: '#6d8f22', berry: '#5d2f8c',
};
const isRed = c => c === RED;

function base(k, c, r = .37) {
  k.stand(() => { k.turn('glaze', c.main, [[0, 0], [r, 0], [r + .012, .03], [r - .015, .075], [0, .085]], { sharp: true }); k.ring('metal', c.metal, [0, .078, 0], r - .03, .016); });
}
const folds = (c, n) => { const dark = new THREE.Color(c.deep); return (x, y, z, col) => { const w = Math.sin(Math.atan2(z, x) * n + y * 3); if (y < .62) col.lerp(dark, Math.max(0, w) * .55 * Math.min(1, (.72 - y) * 1.6)); else if (w < -.4) col.offsetHSL(0, 0, .03); }; };
function face(k, c, y, z, r, { brow = c.beard } = {}) {
  k.ball('cloth', c.skin, [0, y, 0], r, [1, 1.05, .96]);
  if (!isRed(c)) {
    k.ball('cloth', '#c3e25c', [0, y - r * .3, z * .5], r * .74, [1.2, .72, .95]);
    for (const s of [-1, 1]) {
      k.ball('glaze', '#ffe23d', [s * r * .37, y + r * .24, z * .93], r * .25, [1, 1.15, .6]);
      k.ball('glaze', '#8c1414', [s * r * .31, y + r * .2, z * 1.09], r * .1);
      k.tube('cloth', c.beard, [[s * r * .1, y + r * .36, z * 1.12], [s * r * .38, y + r * .54, z * 1.06], [s * r * .74, y + r * .62, z * .84]], r * .095, { taper: .55, sides: 9 });
    }
    k.ball('cloth', c.deep, [0, y + r * .02, z * 1.12], r * .13, [1.4, .8, .8]);
    k.tube('glaze', '#33120f', [[-r * .82, y - r * .06, z * .72], [-r * .5, y - r * .42, z * 1.08], [0, y - r * .53, z * 1.2], [r * .5, y - r * .42, z * 1.08], [r * .82, y - r * .06, z * .72]], r * .055, { len: 24 });
    return;
  }
  for (const s of [-1, 1]) {
    k.ball('glaze', '#1b1210', [s * r * .36, y + r * .12, z], r * .115);
    k.ball('cloth', '#f0897d', [s * r * .56, y - r * .2, z * .9], r * .2, [1, .8, .5]);
    k.ball('cloth', brow, [s * r * .36, y + r * .42, z * .98], r * .15, [1.5, .55, .7]);
  }
  k.ball('cloth', '#ec9a80', [0, y - r * .1, z + r * .1], r * .17);
}
function arm(k, c, s, from, to, rad = .06) {
  k.tube('cloth', c.main, [from, [(from[0] + to[0]) / 2 + s * .045, (from[1] + to[1]) / 2 - .01, (from[2] + to[2]) / 2], to], rad, { sides: 12 });
  k.fluff(c.trim, 0, .036, .034, 7, { p: to });
  k.ball('cloth', isRed(c) ? '#2f7d4c' : c.trim, [to[0], to[1] - .015, to[2] + .035], .055);
}

function grinch(c) {
  const k = new Kit(), H = 1.12;
  base(k, c, .385);
  k.turn('cloth', c.main, [[.16, .1], [.27, .2], [.315, .36], [.285, .54], [.2, .74], [.135, .88], [.1, 1.0]]);
  // shaggy fur
  for (let row = 0; row < 15; row++) {
    const y = .17 + row * .054, t = (y - .1) / .9, r = .1 + .215 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + t * .8)), .8) - t * .045, n = Math.round(r * 74);
    for (let i = 0; i < n; i++) {
      const a = (i + row % 2 / 2) / n * Math.PI * 2 + rand(-.05, .05), shade = rand();
      k.add('cloth', new THREE.SphereGeometry(.034, 7, 6), shade < .2 ? '#83bd2e' : shade > .85 ? '#4d8212' : c.main, { p: [Math.cos(a) * r, y, Math.sin(a) * r], r: [Math.sin(a) * -.2, 0, Math.cos(a) * .2], s: [.85, 1.9, .85] });
    }
  }
  for (const s of [-1, 1]) {
    k.limb(s < 0 ? 'legL' : 'legR', [s * .15, .4, .05]);
    k.ball('cloth', c.main, [s * .15, .125, .17], .1, [.9, .5, 1.7]);
    for (let i = -1; i < 2; i++) k.ball('cloth', c.skin, [s * .15 + i * .045, .125, .325], .034);
  }
  k.limb();
  // long arms, longer fingers
  const hand = (s, to) => { k.tube('cloth', c.main, [[s * .13, .87, 0], [s * .33, .74, .02], to], .05, { taper: .8, sides: 10 }); k.fluff(c.trim, 0, .034, .03, 7, { p: to }); for (let i = -1; i < 2; i++) k.tube('cloth', c.skin, [[to[0], to[1], to[2] + .02], [to[0] + i * .035, to[1] - .01, to[2] + .08], [to[0] + i * .045, to[1] - .055, to[2] + .1]], .018, { taper: .5, sides: 6 }); };
  k.limb('armL', [-.13, .87, 0]); hand(-1, [-.24, .6, .27]); k.limb('staff', [.13, .87, 0]); hand(1, [.36, .68, .17]);
  // a stolen candy cane, gone sour and crooked
  k.candy([[.36, .09, .22], [.39, .45, .22], [.345, .8, .22], [.38, 1.16, .22], [.36, 1.35, .22], [.29, 1.42, .22], [.22, 1.35, .22], [.215, 1.27, .22]], .034, '#f6fbdc', '#6a9f2c', 11);
  // the sack, stuffed with other people's presents
  k.limb('sack', [-.07, .95, -.15]);
  k.ball('cloth', c.plum, [-.07, .68, -.27], .235, [1.05, 1.15, .86]);
  k.ring('cloth', '#8562a8', [-.07, .92, -.25], .13, .035);
  [['#d2403a', '#fff1d6', -.14, .98, -.2], ['#ffc34d', '#d2403a', .02, .99, -.27], ['#2a7bd6', '#ffffff', -.12, .97, -.33]].forEach(([a, b, x, y, z], i) => { const r = [.25 * i, i * .8, .2 - .2 * i]; k.box('glaze', a, [x, y, z], [.13, .13, .13], .01, { r }); k.box('glaze', b, [x, y, z], [.035, .135, .135], .005, { r }); });
  k.limb();
  k.fluff(c.trim, .985, .125, .05, 12);
  // head: wide cheeks, narrow top
  k.limb('head', [0, 1.0, 0]); face(k, c, H + .02, .155, .168);
  for (const s of [-1, 1]) k.lumps('cloth', c.main, [[s * .15, H - .05, .02, .062, [.9, 1.3, 1]], [s * .165, H + .03, .0, .055, [.8, 1.3, 1]], [s * .12, H - .1, .05, .05]]);
  k.ball('cloth', c.main, [0, H + .05, -.045], .165, [1, 1, .95]);
  // the borrowed hat
  k.fluff('#fff4e4', 1.262, .13, .05, 14);
  const hat = new THREE.ConeGeometry(.148, .4, 24, 10, true), a = hat.attributes.position;
  for (let i = 0; i < a.count; i++) { const t = (a.getY(i) + .2) / .4; a.setX(i, a.getX(i) - t * t * .24); a.setY(i, a.getY(i) - t * t * t * .16); }
  hat.computeVertexNormals();
  k.add('cloth', hat, '#d2403a', { p: [0, 1.46, 0] });
  k.lumps('cloth', '#fff4e4', [[-.245, 1.49, 0, .06]]); k.limb();
  return k;
}

function king(c) {
  if (!isRed(c)) return grinch(c);
  const k = new Kit(), red = true;
  base(k, c, .385);
  k.turn('cloth', c.main, [[.335, .08], [.335, .16], [.315, .34], [.29, .55], [.255, .78], [.18, .96], [.07, 1.03]], { seg: 72, paint: folds(c, 11) });
  if (red) k.ball('cloth', c.main, [0, .5, .06], .285, [1, .95, 1]);
  k.fluff(c.trim, .13, .335, .06, 22);
  for (let i = 0; i < 9; i++) k.lumps('cloth', c.trim, [[0, .2 + i * .085, (red ? .335 : .31) - Math.abs(i - 3) * .008 - Math.max(0, i - 5) * .035, .045]]);
  // belt
  k.ring(red ? 'glaze' : 'metal', red ? '#3d2d2a' : c.metal, [0, .56, red ? .03 : 0], red ? .305 : .29, .034, { s: [1, 1, 1.5] });
  k.box('metal', c.metal, [0, .56, red ? .345 : .3], [.13, .11, .04], .012);
  // arms and staff
  k.limb('armL', [-.19, .88, 0]); arm(k, c, -1, [-.19, .88, 0], [-.27, .64, .25], .068);
  k.limb('staff', [.19, .88, 0]); arm(k, c, 1, [.19, .88, 0], [.35, .68, .17], .068);
  if (red) {
    k.candy([[.36, .09, .2], [.36, .6, .2], [.36, 1.16, .2], [.355, 1.33, .2], [.29, 1.41, .2], [.215, 1.35, .2], [.21, 1.27, .2]], .034, '#fff6ea', c.main, 11);
    // the sack, over the far shoulder
    k.limb('sack', [-.09, .98, -.15]);
    k.ball('cloth', '#a3734a', [-.09, .7, -.27], .215, [1, 1.12, .86]);
    k.lumps('cloth', '#a3734a', [[-.1, .97, -.21, .075], [-.08, 1.03, -.17, .05]]);
    k.ring('metal', c.metal, [-.1, .935, -.215], .066, .016); k.limb();
  }
  k.fluff(c.trim, .98, .145, .06, 12);
  // head and beard
  k.limb('head', [0, 1.0, 0]); face(k, c, 1.13, .142, .155);
  k.lumps('cloth', c.beard, [[0, .98, .15, .12, [1.05, 1, .7]], [-.09, 1.02, .12, .085], [.09, 1.02, .12, .085], [0, .87, .185, .095, [1, 1.1, .7]], [0, red ? .79 : .75, .2, .062, [1, red ? 1 : 1.7, .8]],
    [-.13, 1.09, .06, .06], [.13, 1.09, .06, .06], [-.055, 1.085, .165, .042, [1.4, .7, .8]], [.055, 1.085, .165, .042, [1.4, .7, .8]], [0, 1.08, -.1, .11]]);
  // hat
  k.fluff(c.trim, 1.235, .135, .056, 14);
  if (red) {
    const hat = new THREE.ConeGeometry(.155, .42, 24, 10, true), a = hat.attributes.position;
    for (let i = 0; i < a.count; i++) { const t = (a.getY(i) + .21) / .42; a.setX(i, a.getX(i) - t * t * .2); a.setY(i, a.getY(i) - t * t * t * .1); a.setZ(i, a.getZ(i) - t * t * .05); }
    hat.computeVertexNormals();
    k.add('cloth', hat, c.main, { p: [0, 1.45, 0] });
    k.lumps('cloth', c.trim, [[-.205, 1.56, -.05, .066]]);
  }
  k.limb();
  return k;
}

function queen(c) {
  const k = new Kit(), red = isRed(c);
  base(k, c);
  k.turn('cloth', c.main, [[.345, .08], [.345, .15], [.3, .3], [.215, .5], [.145, .68], [.155, .8], [.135, .9], [.055, .97]], {
    paint: (x, y, z, col) => { if (!red && y < .5 && Math.sin(Math.atan2(z, x) * 9) > .6) col.set(c.plum); else folds(c, 9)(x, y, z, col); }, seg: 72,
  });
  k.fluff(c.trim, .13, .34, .056, 22);
  k.ring('metal', c.metal, [0, .675, 0], .148, .02);
  // A string of Christmas lights wound round the gown.
  const hem = [[.17, .345], [.3, .302], [.4, .258], [.5, .217], [.6, .176], [.67, .152]];
  const wide = y => { let i = 1; while (i < hem.length - 1 && hem[i][0] < y) i++; const [a, r] = hem[i - 1], [b, q] = hem[i]; return r + (q - r) * (y - a) / (b - a); };
  const round = t => { const y = .215 + t * .42, a = t * Math.PI * 2 * 3.25 + 1.2, r = wide(y) + .014; return [Math.cos(a) * r, y - Math.sin(t * Math.PI * 24) * .008, Math.sin(a) * r]; };
  k.tube('cloth', '#1d4a33', Array.from({ length: 80 }, (_, i) => round(i / 79)), .0085, { sides: 5, len: 170 });
  const hues = red ? ['#ff9d00', '#00d43c', '#0a63ff', '#ffd27a', '#ff1f96'] : ['#ff1206', '#ffa800', '#0a63ff', '#ff1f96', '#ffd27a'];
  // Bulbs evenly spaced along the string, so the wide hem gets more of them.
  let gap = 0, last = round(0), n = 0;
  for (let i = 1; i <= 600; i++) { const p = round(i / 600); gap += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); last = p; if (gap < .155) continue; gap = 0; const q = 1 + .022 / Math.hypot(p[0], p[2]); k.ball(n % 2 ? 'bulbA' : 'bulbB', hues[n++ % 5], [p[0] * q, p[1] - .012, p[2] * q], .029, [1, 1.35, 1]); }
  if (red) k.ball('cloth', '#fff4e4', [0, .4, .165], .16, [.95, 1.5, .55], { r: [-.36, 0, 0] });
  k.fluff(c.trim, .885, .135, .058, 12);
  for (const s of [-1, 1]) k.tube('cloth', c.main, [[s * .15, .84, 0], [s * .235, .7, .1], [s * .09, .635, .23]], .052, { sides: 12 });
  k.lumps('cloth', c.trim, [[0, .63, .25, .085], [-.075, .63, .235, .075], [.075, .63, .235, .075]]);
  k.limb('head', [0, .95, 0]); face(k, c, 1.075, .128, .138, { brow: '#e9e4de' });
  if (red) k.ball('glaze', '#c9262e', [0, 1.015, .131], .022, [1.5, .7, .6]);
  const hair = red ? '#f4efe9' : c.plum;
  k.ball('cloth', hair, [0, 1.105, -.03], .152, [1.02, 1.05, .98]);
  k.lumps('cloth', hair, [[-.115, 1.14, .055, .055], [.115, 1.14, .055, .055], [-.06, 1.19, .085, .055], [.06, 1.19, .085, .055]]);
  if (red) {
    k.lumps('cloth', hair, [[0, 1.33, -.01, .095]]);
    for (const s of [-1, 1]) k.ring('metal', c.metal, [s * .052, 1.09, .142], .04, .007, { r: [0, 0, 0], seg: 20 });
    k.tube('metal', c.metal, [[-.014, 1.092, .145], [0, 1.098, .148], [.014, 1.092, .145]], .006);
  } else k.lumps('cloth', hair, [[0, 1.31, -.02, .115], [.03, 1.42, -.03, .088], [-.005, 1.5, -.02, .06], [.05, 1.55, -.02, .036], [0, 1.0, -.12, .09]]);
  // crown
  k.cyl('metal', c.metal, [0, 1.235, 0], .135, .122, .055);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, tall = red ? .12 : i % 2 ? .17 : .1;
    const x = Math.cos(a) * .125, z = Math.sin(a) * .125;
    k.add('metal', new THREE.ConeGeometry(.036, tall, 4), c.metal, { p: [x, 1.255 + tall / 2, z], r: [0, -a, 0] });
    k.ball(red ? 'glaze' : 'glow', red ? '#fff' : c.glow, [x, 1.265 + tall, z], .021);
  }
  k.ball('glaze', red ? '#d3141f' : '#c9f27a', [0, 1.24, .13], .026); k.limb();
  return k;
}

function bishop(c) {
  const k = new Kit(), red = isRed(c);
  base(k, c, .35);
  // curly shoes
  for (const s of [-1, 1]) {
    k.limb(s < 0 ? 'legL' : 'legR', [s * .09, .34, .02]);
    k.ball('cloth', c.deep, [s * .1, .125, .12], .078, [.85, .62, 1.5]);
    k.tube('cloth', c.deep, [[s * .1, .13, .21], [s * .1, .16, .28], [s * .1, .215, .26]], .032, { taper: .4 });
    k.ball('metal', c.metal, [s * .1, .22, .255], .024);
    k.cyl('cloth', red ? '#2f7d4c' : c.trim, [s * .09, .22, .03], .058, .062, .2, { paint: (x, y, z, col) => { if (Math.floor((y + .1) * 25) % 2) col.set(red ? '#fff4e4' : c.plum); } });
  }
  k.limb();
  k.turn('cloth', c.main, [[.0, .27], [.255, .275], [.25, .32], [.2, .47], [.165, .6], [.15, .7], [.05, .78]]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.add('cloth', new THREE.ConeGeometry(.066, .1, 3), i % 2 ? c.trim : c.main, { p: [Math.cos(a) * .222, .272, Math.sin(a) * .222], r: [Math.PI, -a, 0] }); }
  k.ring('glaze', red ? '#3d2d2a' : c.deep, [0, .5, 0], .196, .026);
  k.box('metal', c.metal, [0, .5, .21], [.085, .075, .03], .01);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.add('cloth', new THREE.ConeGeometry(.062, .15, 4), i % 2 ? (red ? '#2f7d4c' : c.plum) : c.trim, { p: [Math.cos(a) * .15, .71, Math.sin(a) * .15], r: [Math.sin(a) * -.5 + Math.PI, 0, Math.cos(a) * -.5] }); }
  // lantern held out in front
  k.limb('armL', [-.13, .69, 0]); arm(k, c, -1, [-.13, .69, 0], [-.23, .53, .1], .048);
  k.limb('staff', [.13, .69, 0]); arm(k, c, 1, [.13, .69, 0], [.2, .56, .2], .048);
  k.ring('metal', c.metal, [.2, .5, .27], .03, .008, { r: [0, 0, 0] });
  k.cyl('metal', c.metal, [.2, .455, .27], .02, .062, .035);
  k.cyl('glow', c.glow, [.2, .39, .27], .044, .044, .1, { g: 1.5 });
  k.cyl('metal', c.metal, [.2, .335, .27], .06, .06, .02);
  k.limb();
  k.limb('head', [0, .78, 0]); face(k, c, .9, .136, .148, { brow: red ? '#a5562b' : c.beard });
  for (const s of [-1, 1]) k.add('cloth', new THREE.ConeGeometry(.048, .17, 10), c.skin, { p: [s * .19, .93, 0], r: [0, 0, -s * 1.25], s: [1, 1, .55] });
  k.lumps('cloth', red ? '#a5562b' : c.beard, [[0, .93, -.06, .135], [-.1, .985, .07, .05], [.1, .985, .07, .05]]);
  if (red) k.tube('glaze', '#8c2f28', [[-.04, .845, .137], [0, .832, .143], [.04, .845, .137]], .008);
  // the tall hat, like a mitre
  k.limb('hat', [0, 1.0, 0]);
  k.fluff(c.trim, 1.0, .128, .046, 14);
  const hat = new THREE.ConeGeometry(.152, .58, 24, 24, true), a = hat.attributes.position;
  const t0 = []; for (let i = 0; i < a.count; i++) { const t = (a.getY(i) + .29) / .58; t0.push(t); a.setX(i, a.getX(i) + Math.sin(t * 2.4) * .035); a.setZ(i, a.getZ(i) - t * t * .09); }
  hat.computeVertexNormals();
  const flat = hat.toNonIndexed(), idx = hat.index;
  k.add('cloth', flat, c.main, { p: [0, 1.29, 0], paint: (x, y, z, col, i) => { const f = i - i % 3, t = (t0[idx.getX(f)] + t0[idx.getX(f + 1)] + t0[idx.getX(f + 2)]) / 3; if (Math.floor(t * 8) % 2) col.set(red ? c.trim : c.plum); } });
  k.ball('metal', c.metal, [.024, 1.59, -.09], .052); k.limb();
  return k;
}

// Max: a small brown dog doing his best to be a reindeer.
function max(c) {
  const k = new Kit(), ear = '#6b4323';
  base(k, c);
  const leg = (x, z, pts) => { k.limb((z > 0 ? 'fore' : 'hind') + (x < 0 ? 'L' : 'R'), [x, .47, z]); k.tube('cloth', c.fur, pts.map(([y, dz]) => [x, y, z + dz]), .055, { taper: .75, sides: 10 }); const [y, dz] = pts[pts.length - 1]; k.ball('cloth', c.furLight, [x, y, z + dz + .025], .052, [1, .7, 1.4]); k.limb(); };
  leg(-.1, -.2, [[.45, 0], [.27, -.06], [.115, -.03]]); leg(.1, -.2, [[.45, 0], [.27, -.04], [.115, .01]]);
  leg(-.1, .16, [[.45, 0], [.27, .01], [.115, 0]]); leg(.1, .16, [[.45, 0], [.4, .14], [.29, .17]]);
  k.ball('cloth', c.fur, [0, .53, -.02], .172, [.95, .95, 1.55]); k.ball('cloth', c.furLight, [0, .49, .16], .13);
  k.limb('tail', [0, .6, -.25]).tube('cloth', c.fur, [[0, .6, -.25], [0, .74, -.35], [.03, .88, -.32], [.05, .95, -.25]], .042, { taper: .5 }).limb();
  k.add('cloth', new THREE.CylinderGeometry(.19, .205, .26, 28, 1, true, 0, Math.PI), c.main, { p: [0, .53, -.05], r: [Math.PI / 2, -Math.PI / 2, 0] });
  for (const z of [-.18, .08]) k.ring('metal', c.metal, [0, .53, z], .197, .014, { r: [0, 0, 0], arc: Math.PI });
  k.tube('cloth', c.fur, [[0, .56, .13], [0, .74, .21], [0, .9, .24]], .115, { taper: .85, sides: 14 });
  k.lumps('cloth', c.furLight, [[0, .66, .27, .08, [.9, 1.3, .8]]]);
  k.ring('glaze', c.main, [0, .75, .205], .122, .034, { r: [Math.PI / 2 - .35, 0, 0] }); k.ball('metal', '#ffc34d', [0, .69, .335], .04);
  // head
  k.ball('cloth', c.fur, [0, .985, .26], .15, [1, .95, 1.02]); k.ball('cloth', c.furLight, [0, .935, .4], .092, [1, .78, 1.3]);
  k.ball('glaze', '#1c1210', [0, .97, .515], .036, [1.2, .85, .9]); k.tube('glaze', '#5a2a20', [[-.055, .925, .47], [0, .895, .505], [.055, .925, .47]], .008);
  k.ball('cloth', '#e8736c', [.025, .885, .485], .026, [1, .5, 1.5]);
  for (const s of [-1, 1]) {
    k.ball('glaze', '#fffdf5', [s * .062, 1.03, .375], .036); k.ball('glaze', '#160d0a', [s * .058, 1.03, .405], .02);
    k.lumps('cloth', ear, [[s * .06, 1.095, .37, .02, [1.6, .7, .8]]]);
    k.limb(s < 0 ? 'earL' : 'earR', [s * .11, 1.08, .23]).tube('cloth', ear, [[s * .11, 1.08, .23], [s * .2, 1.06, .22], [s * .225, .94, .23], [s * .205, .82, .25]], .05, { sides: 10, taper: 1.15 }); k.ball('cloth', ear, [s * .205, .82, .25], .057).limb();
  }
  // one antler, tied on with thread
  const o = { taper: .5, sides: 8 };
  k.tube('glaze', c.antler, [[.02, 1.1, .25], [.03, 1.24, .22], [.1, 1.36, .19], [.09, 1.49, .2]], .032, o);
  k.tube('glaze', c.antler, [[.035, 1.25, .22], [-.05, 1.32, .23], [-.08, 1.42, .24]], .023, o); k.tube('glaze', c.antler, [[.09, 1.34, .19], [.18, 1.37, .17], [.23, 1.45, .17]], .021, o);
  k.ring('cloth', '#d2403a', [0, .985, .25], .158, .011, { r: [0, 0, 0] }); k.ring('cloth', '#d2403a', [.022, 1.145, .245], .036, .012);
  return k;
}

export function knight(c, rudolph, bare) {
  if (!isRed(c)) return max(c);
  const k = new Kit(), red = true, y0 = .085;
  if (!bare) base(k, c);
  const leg = (x, z, pts) => {
    k.limb((z > 0 ? 'fore' : 'hind') + (x < 0 ? 'L' : 'R'), [x, .5, z]);
    k.tube('cloth', c.fur, pts.map(([dy, dz]) => [x, y0 + dy, z + dz]), .052, { taper: .62, sides: 10 });
    const [dy, dz] = pts[pts.length - 1]; k.cyl('glaze', red ? '#4a3024' : '#33476b', [x, y0 + dy + .022, z + dz], .035, .044, .055); k.limb();
  };
  leg(-.1, -.2, [[.42, 0], [.22, -.05], [0, -.02]]);
  leg(.1, -.2, [[.42, 0], [.22, -.03], [0, .02]]);
  leg(-.1, .17, [[.42, 0], [.2, .01], [0, 0]]);
  leg(.1, .17, [[.42, 0], [.36, .15], [.2, .13]]);
  k.ball('cloth', c.fur, [0, .56, -.02], .185, [.95, .95, 1.5]);
  k.ball('cloth', c.furLight, [0, .52, .15], .14, [.95, 1, 1]);
  k.limb('tail', [0, .63, -.25]);
  k.lumps('cloth', c.fur, [[0, .655, -.285, .058], [0, .72, -.325, .056, [.8, 1.2, .8]]]);
  k.lumps('cloth', '#fffaf0', [[0, .665, -.32, .062, [.9, 1.2, .8]], [0, .735, -.355, .06, [.85, 1.25, .8]], [0, .805, -.365, .04, [.8, 1.4, .8]]]); k.limb();
  // blanket and saddle trim
  const cloth = new THREE.CylinderGeometry(.2, .215, .26, 28, 1, true, 0, Math.PI);
  k.add('cloth', cloth, c.main, { p: [0, .56, -.05], r: [Math.PI / 2, -Math.PI / 2, 0] });
  for (const dz of [-.18, .08]) k.ring('metal', c.metal, [0, .56, dz], .207, .014, { r: [0, 0, 0], arc: Math.PI });
  k.box('cloth', c.trim, [0, .745, -.05], [.16, .05, .16], .025);
  // neck, collar, head
  k.tube('cloth', c.fur, [[0, .6, .14], [0, .78, .235], [0, .97, .27]], .115, { taper: .74, sides: 14 });
  k.lumps('cloth', c.furLight, [[0, .69, .285, .085, [.9, 1.3, .8]], [0, .79, .315, .062, [.9, 1.2, .8]]]);
  k.ring('glaze', c.main, [0, .755, .215], .118, .03, { r: [Math.PI / 2 - .45, 0, 0] });
  for (let i = 0; i < 5; i++) { const a = (i - 2) * .55; k.ball('metal', c.metal, [Math.sin(a) * .135, .72 - Math.cos(a) * .055, .22 + Math.cos(a) * .125], .031); }
  k.limb('head', [0, .95, .27]); k.ball('cloth', c.fur, [0, 1.02, .3], .125, [.92, .95, 1.15]);
  k.ball('cloth', c.furLight, [0, .97, .435], .083, [.95, .82, 1.15]);
  k.ball(rudolph ? 'glow' : 'glaze', rudolph ? '#ff1408' : red ? '#4a3024' : '#24365c', [0, .995, .525], rudolph ? .05 : .036, 1, { g: rudolph ? .42 : 1 });
  for (const s of [-1, 1]) {
    k.ball('glaze', '#160d0a', [s * .082, 1.055, .385], .021);
    k.add('cloth', new THREE.ConeGeometry(.045, .15, 10), c.fur, { p: [s * .155, 1.07, .245], r: [0, 0, -s * 1.15], s: [1, 1, .5] });
    const at = (x, y, z) => [s * x, y, z], o = { taper: .45, sides: 7 };
    k.tube('glaze', c.antler, [at(.05, 1.11, .27), at(.13, 1.22, .22), at(.23, 1.32, .18), at(.25, 1.47, .2)], .025, o);
    k.tube('glaze', c.antler, [at(.14, 1.225, .22), at(.14, 1.31, .27), at(.12, 1.37, .31)], .019, o);
    k.tube('glaze', c.antler, [at(.22, 1.31, .185), at(.29, 1.35, .15), at(.335, 1.42, .14)], .018, o);
    k.tube('glaze', c.antler, [at(.21, 1.29, .19), at(.17, 1.37, .15), at(.16, 1.45, .14)], .017, o);
  }
  k.limb();
  return k;
}

function rook(c) {
  const k = new Kit(), red = isRed(c);
  base(k, c);
  const course = (y, w, h) => {
    k.box('cloth', c.mortar, [0, y, 0], [w - .035, h + .01, w - .035], .004);
    const off = Math.round(y * 100) % 2, L = w / 2;
    for (let side = 0; side < 4; side++) {
      const cuts = off ? [-L, -L * .3, L * .38, L] : [-L, L * -.02, L];
      for (let i = 0; i < cuts.length - 1; i++) {
        const m = (cuts[i] + cuts[i + 1]) / 2, len = cuts[i + 1] - cuts[i] - .016, d = L - .025, a = side * Math.PI / 2;
        k.box(red ? 'cloth' : 'glaze', c.brick[Math.floor(rand(0, 4))], [Math.cos(a) * m + Math.sin(a) * d, y, -Math.sin(a) * m + Math.cos(a) * d], [len, h - .014, .06], .012, { r: [0, a, 0] });
      }
    }
  };
  k.box('cloth', red ? '#8f8078' : '#4b445c', [0, .115, 0], [.53, .08, .53], .02);
  for (let i = 0; i < 7; i++) course(.2 + i * .09 + (i % 2) * .0001, .43, .09);
  for (let i = 0; i < 7; i++) if (i % 2) course(.2 + i * .09 + .01, .432, .072);
  course(.84, .52, .085); course(.93, .57, .085);
  // the flue, still warm
  k.box('cloth', '#1a1010', [0, .985, 0], [.34, .02, .34], .005);
  k.ball('glow', c.glow, [0, .985, 0], .115, [1, .22, 1], { g: 1.25 });
  // snow on the rim: a lump at each corner, like battlements
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, x = Math.cos(a) * .225 , z = Math.sin(a) * .225;
    k.box('cloth', '#f7fbff', [x, .995, z], i % 2 ? [.6, .075, .15] : [.15, .075, .6], .037);
    const qx = (i & 1 ? 1 : -1) * .225, qz = (i & 2 ? 1 : -1) * .225;
    k.lumps('cloth', '#f7fbff', [[qx, 1.04, qz, .105, [1, .95, 1]], [qx * 1.27, .94, qz * .6, .045, [.6, 1.4, 1]], [qx * -.35, .94, qz * 1.27, .05, [1, 1.3, .6]]]);
  }
  // wreath
  for (const [z, ry] of [[.225, 0], [-.225, Math.PI]]) {
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; k.lumps('cloth', i % 2 ? c.leaf : red ? '#2b9658' : '#8a7a2c', [[Math.cos(a) * .115, .52 + Math.sin(a) * .115, z, .041]]); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3; k.ball('glaze', c.berry, [Math.cos(a) * .118, .52 + Math.sin(a) * .118, z + Math.sign(z) * .036], .019); }
    for (const s of [-1, 1]) k.ball('glaze', c.metal, [s * .045, .4, z + Math.sign(z) * .035], .04, [1.2, .75, .5], { r: [0, 0, s * .5] });
    k.ball('glaze', c.metal, [0, .4, z + Math.sign(z) * .045], .022);
  }
  return k;
}

function pawn(c) {
  const k = new Kit(), red = isRed(c), rib = red ? '#fff1d6' : c.plum;
  base(k, c, .32);
  k.box('glaze', c.main, [0, .27, 0], [.41, .36, .41], .025);
  k.box('glaze', rib, [0, .272, 0], [.105, .362, .418], .008); k.box('glaze', rib, [0, .272, 0], [.418, .362, .105], .008);
  k.box('cloth', '#fff3cf', [0, .43, 0], [.36, .03, .36], .01);
  k.limb('lid', [0, .43, -.21]); k.box('glaze', c.main, [0, .475, 0], [.46, .1, .46], .025);
  k.box('glaze', rib, [0, .476, 0], [.105, .108, .468], .01); k.box('glaze', rib, [0, .476, 0], [.468, .108, .105], .01);
  // bow
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    k.add('glaze', new THREE.TorusGeometry(.068, .024, 8, 20), i % 2 ? rib : c.metal, { p: [Math.cos(a) * .078, .59, Math.sin(a) * .078], r: [0, -a, .55], s: [1.25, .85, 1.9] });
  }
  k.ball('metal', c.metal, [0, .6, 0], .048); k.limb();
  return k;
}

const MAKE = { [P]: pawn, [N]: knight, [B]: bishop, [R]: rook, [Q]: queen, [K]: king };
const HEIGHT = { [P]: .66, [N]: 1.48, [B]: 1.64, [R]: 1.12, [Q]: 1.42, [K]: 1.66 };
const cache = new Map();
let set; // the set in use: XMAS below, or the armies of Waterloo
export const usePieces = s => { set = s; };
let bases = true; // the round disc under every piece, which the player can switch off
export const useBases = on => { bases = on; };
function model(p, special) {
  const id = set.id + p + (special ? '*' + special : '') + (bases ? '' : '-');
  if (!cache.has(id)) { const k = set.make(p, special); if (!bases) k.withoutBase(.085); let rig; cache.set(id, { ...k.build(undefined, 'tail'), tail: k.pivots.tail && k.part('tail'), rig: () => rig ||= k.rig() }); }
  return cache.get(id);
}
export function makePiece(p, special = false) {
  const { geometry, materials, rig, tail } = model(p, special), m = new THREE.Mesh(geometry, materials);
  m.rotation.order = 'YXZ'; m.userData.rig = rig; m.userData.whole = { geometry, materials };
  m.castShadow = m.receiveShadow = true;
  if (tail) { const c = m.userData.tail = new THREE.Mesh(tail.geometry, tail.materials); c.position.set(...tail.p); c.castShadow = true; m.add(c); }
  return m;
}

// Swap a figure for its jointed twin while it moves, and back again when it stops.
export function joint(m) {
  if (m.userData.limbs) return m.userData.limbs;
  const { body, limbs } = m.userData.rig(), out = {};
  m.geometry = body.geometry; m.material = body.materials;
  for (const l of limbs) { const c = new THREE.Mesh(l.geometry, l.materials); c.position.set(...l.p); c.castShadow = c.receiveShadow = true; c.userData.home = l.p; m.add(c); out[l.tag] = c; }
  if (m.userData.tail) out.tail = m.userData.tail;
  return m.userData.limbs = out;
}
export function unjoint(m) {
  if (!m.userData.limbs) return;
  for (const c of Object.values(m.userData.limbs)) if (c !== m.userData.tail) m.remove(c);
  for (const c of m.userData.props || []) c.removeFromParent(); m.userData.props = null;
  m.geometry = m.userData.whole.geometry; m.material = m.userData.whole.materials; m.userData.limbs = null;
}

const WHO = {
  1: { [K]: 'Santa', [Q]: 'Mrs. Claus', [R]: 'Chimney', [B]: 'Elf', [N]: 'Reindeer', [P]: 'Present' },
  [-1]: { [K]: 'The Grinch', [Q]: 'Grinch queen', [R]: 'Sooty chimney', [B]: 'Sneaky elf', [N]: 'Max the dog', [P]: 'Stolen present' },
};
export const XMAS_PIECES = { id: 'xmas', height: HEIGHT, who: WHO, make: (p, special) => MAKE[Math.abs(p)](p > 0 ? RED : GREEN, special) };
export const CHESS = { [K]: 'King', [Q]: 'Queen', [R]: 'Rook', [B]: 'Bishop', [N]: 'Knight', [P]: 'Pawn' };

// Small portraits of every piece for the page: { '1': dataURL, '-6': dataURL, ... }
export function portraits(size = 168) {
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(size, size, false); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20), out = {};
  const key = new THREE.DirectionalLight('#fff1dc', 3.2); key.position.set(2, 4, 4);
  const rim = new THREE.DirectionalLight('#9fc4ff', 2); rim.position.set(-3, 3, -3);
  scene.add(key, rim, new THREE.HemisphereLight('#dfe9ff', '#6b4a3a', 1.6));
  for (const side of [1, -1]) for (let t = 1; t <= 6; t++) {
    const m = makePiece(side * t); m.rotation.y = t === N ? -.95 : -.28; scene.add(m);
    const h = set.height[t]; cam.position.set(0, h * .5 + .75, h * 2.3 + .62); cam.lookAt(0, h * .49, 0);
    r.render(scene, cam); out[side * t] = canvas.toDataURL('image/png'); scene.remove(m);
  }
  // Close-ups of the two kings, for the name tags.
  for (const side of [1, -1]) { const m = makePiece(side * K); m.rotation.y = -.25; scene.add(m); cam.position.set(0, 1.35, 2.15); cam.lookAt(0, 1.2, 0); r.render(scene, cam); out['face' + side] = canvas.toDataURL('image/png'); scene.remove(m); }
  r.dispose(); r.forceContextLoss();
  return out;
}

// Prepare the jointed figures one at a time while nothing else is going on, so no first move stutters.
export function warmUp() {
  const jobs = [1, -1].flatMap(side => [P, N, B, R, Q, K].map(t => side * t));
  const mine = set, next = () => { const p = jobs.shift(); if (!p || set !== mine) return; model(p).rig(); (window.requestIdleCallback || setTimeout)(next); };
  setTimeout(next, 800);
}
