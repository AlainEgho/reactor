// The bridge: one span of 800 m with a tower, its cables and hangers, and a 100 m stretch of deck, both drawn over and over.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { SKIN } from './skin.js';
import { EDGE } from './paths.js';

export const SPAN = 800, SEA = -54, TOP = 112;
const ORANGE = '#b8321f', DEEP = '#8f2618', PALE = '#c9402a', DARK = '#23262a', PINK = '#ff2d8e', CYAN = '#16d8ff', VIOLET = '#8c4dff', GOLD = '#ff8a24';
const CX = 18.3; // cables and trusses stand this far out
export const cableY = u => 5 + (TOP - 3 - 5) * (2 * u - 1) ** 2;

function tower() {
  const k = new Kit(), b = (f, c, p, s) => k.box(f, c, p, s, 0), parts = [[SEA, 0, 5.4, 8.6], [0, 36, 4.7, 7.4], [36, 66, 4.2, 6.6], [66, 91, 3.7, 5.8], [91, TOP, 3.2, 5]];
  k.both(s => {
    for (const [y0, y1, w, d] of parts) {
      const x = s * (CX + 1.1), h = y1 - y0, y = (y0 + y1) / 2; b('satin', ORANGE, [x, y, 0], [w, h, d]);
      // The stepped ribs that make it art deco.
      for (const z of [-1, 1]) { b('satin', PALE, [x, y - .6, z * d / 2], [w * .62, h - 1.2, .5]); b('satin', PALE, [x, y - 1.4, z * (d / 2 + .25)], [w * .3, h - 2.8, .5]); } for (const e of [-1, 1]) { b('satin', DEEP, [x + e * w / 2, y - .8, 0], [.4, h - 1.6, d * .6]); b('satin', PALE, [x + e * (w / 2 + .18), y - 1.6, 0], [.4, h - 3.2, d * .28]); }
      b('satin', DEEP, [x, y1 - .5, 0], [w + .7, 1, d + .7]);
      if (y0 >= 0) for (const z of [-1, 1]) k.box('neon', s < 0 ? PINK : CYAN, [x - s * (w / 2 + .05), y, z * (d / 2 + .04)], [.14, h - 2, .14], 0);
    }
    b('stone', '#a79f93', [s * (CX + 1.1), SEA + 3, 0], [13, 12, 20]); b('satin', ORANGE, [s * (CX + 1.1), TOP + 1.4, 0], [2.2, 2.6, 3.4]); b('satin', DEEP, [s * (CX + 1.1), TOP + 3, 0], [1.2, 1, 2]); k.ball('glow', '#ff2a18', [s * (CX + 1.1), TOP + 4.1, 0], .55, 1, { seg: 8 });
  });
  // Portals across the road, each with stepped brackets under it.
  const half = CX - .8; for (const [y, h, d] of [[16, 5.2, 4.4], [36, 6.4, 5], [66, 6, 4.6], [91, 5.6, 4.2], [TOP - 3.4, 6, 3.8]]) {
    b('satin', ORANGE, [0, y, 0], [half * 2, h, d]); b('satin', DEEP, [0, y + h / 2 - .3, 0], [half * 2, .6, d + .5]); b('satin', DEEP, [0, y - h / 2 + .3, 0], [half * 2, .6, d + .5]);
    for (let i = -6; i <= 6; i++) for (const z of [-1, 1]) b('satin', i % 2 ? PALE : DEEP, [i * half / 7.23, y, z * (d / 2 + .12)], [.75, h - 1.6, .3]);
    k.both(s => { for (let i = 0; i < 3; i++) b('satin', ORANGE, [s * (half - 1 - i * 1.1), y - h / 2 - 1.8 + i * .7, 0], [1.3, 3.6 - i * 1.3, d * .8]); });
    for (const z of [-1, 1]) k.box('neon', y < 40 ? GOLD : VIOLET, [0, y - h / 2 - .02, z * (d / 2 + .3)], [half * 2 - 6, .13, .13], 0);
  }
  for (const [y0, y1] of [[SEA + 8, SEA + 28], [SEA + 28, -7]]) k.rod('satin', ORANGE, [-CX, y0, 0], [CX, y1, 0], .9, { square: true, deep: 1.4 }).rod('satin', ORANGE, [CX, y0, 0], [-CX, y1, 0], .9, { square: true, deep: 1.4 }).box('satin', DEEP, [0, y1, 0], [CX * 2, 2, 3], 0);
  // Cables, hangers in pairs, and lights strung along the cable.
  k.both(s => {
    const pts = []; for (let i = 0; i <= 80; i++) pts.push([s * CX, cableY(i / 80), -i / 80 * SPAN]); k.tube('satin', ORANGE, pts, .48, { len: 100, sides: 8 }); const near = i => i / 50;
    for (let i = 1; i < 50; i++) { const u = near(i), y = cableY(u), z = -u * SPAN; if (y > 6.5) for (const e of [-.35, .35]) k.rod('satin', PALE, [s * CX, -.8, z + e], [s * CX, y, z + e], .06, { sides: 4 }); b('satin', DEEP, [s * CX, y, z], [1.15, 1.15, 1.3]); }
    for (let i = 1; i < 134; i++) k.box('neon', i % 2 ? (s < 0 ? PINK : CYAN) : '#ffd9a0', [s * CX, cableY(i / 134) + .62, -i / 134 * SPAN], [.3, .3, .3], 0);
  });
  return k.geometry();
}

// far: the railing as two long bars and thin posts, for stretches where it is a line anyway.
function deck(far) {
  const k = new Kit(), L = 100, b = (f, c, p, s) => k.box(f, c, p, s, 0);
  b('stone', '#5d5a58', [0, -.62, -L / 2], [CX * 2, 1.1, L]); k.both(s => {
    // Barrier to the traffic, footpath, railing to the sea.
    b('stone', '#9a948a', [s * (EDGE + .17), .3, -L / 2], [.34, .62, L]); b('satin', ORANGE, [s * (EDGE + .17), .82, -L / 2], [.16, .14, L]); if (!far) for (let i = 0; i < 40; i++) b('satin', DEEP, [s * (EDGE + .17), .68, -i * 2.5 - 1.25], [.1, .3, .12]);
    b('stone', '#7f7a72', [s * (EDGE + 1.75), .1, -L / 2], [2.9, .22, L]); const rx = s * (CX - .75); b('satin', ORANGE, [rx, 1.42, -L / 2], [.16, .12, L]); b('satin', ORANGE, [rx, .34, -L / 2], [.1, .1, L]); for (let i = 0; i < 125; i += far ? 5 : 1) b('satin', i % 5 ? ORANGE : DEEP, [rx, .86, -i * .8 - .4], i % 5 ? [.055, 1.08, .055] : [.14, 1.22, .14]);
    for (let i = 0; i < 4; i++) k.box('neon', [[PINK, VIOLET, GOLD, PINK], [CYAN, GOLD, CYAN, VIOLET]][s < 0 ? 0 : 1][i], [s * (EDGE - .02), .62, -i * 25 - 12.5], [.06, .09, 23.6], 0);
    // Lamps: stepped posts, an arm over the road, an amber lantern. The road's own light sums put them at 0 and 50 m.
    for (const z of [0, -50]) {
      const x = s * (EDGE + .85); b('satin', ORANGE, [x, .7, z], [.5, 1.2, .5]); b('satin', ORANGE, [x, 4.2, z], [.26, 7, .26]); b('satin', DEEP, [x, 2, z], [.36, 1.4, .36]); k.rod('satin', ORANGE, [x, 7.3, z], [x - s * 1.2, 8.55, z], .08).rod('satin', ORANGE, [x - s * 1.2, 8.55, z], [s * 12.6, 8.62, z], .08);
      k.box('satin', DEEP, [s * 12.6, 8.62, z], [.85, .14, .5], .04).box('lamp', '#ffb45c', [s * 12.6, 8.48, z], [.62, .16, .34], .04);
    }
    // The stiffening truss under the deck.
    b('satin', ORANGE, [s * CX, -1.1, -L / 2], [.8, .9, L]); b('satin', ORANGE, [s * CX, -8.2, -L / 2], [.8, .9, L]); for (let i = 0; i < 10; i++) { const z = -i * 10; b('satin', ORANGE, [s * CX, -4.6, z], [.5, 7, .5]); k.rod('satin', PALE, [s * CX, -1.3, z], [s * CX, -8, z - 5], .22, { square: true }).rod('satin', PALE, [s * CX, -8, z - 5], [s * CX, -1.3, z - 10], .22, { square: true }); }
  });
  for (let i = 0; i < 10; i++) b('satin', DEEP, [0, -2.2, -i * 10], [CX * 2, 1.6, .6]);
  return k.geometry();
}

export class Bridge {
  constructor() {
    this.group = new THREE.Group(); const many = (g, n) => { const m = new THREE.InstancedMesh(g, SKIN, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m; }, M = new THREE.Matrix4();
    this.span = many(tower(), 4); this.deck = many(deck(), 5); this.far = many(deck(true), 13); this.far.castShadow = false; for (let i = 0; i < 4; i++) this.span.setMatrixAt(i, M.makeTranslation(0, 0, (1 - i) * SPAN)); for (let i = 0; i < 5; i++) this.deck.setMatrixAt(i, M.makeTranslation(0, 0, (1 - i) * 100)); for (let i = 0; i < 13; i++) this.far.setMatrixAt(i, M.makeTranslation(0, 0, -(i + 4) * 100));
  }
  // The first tower stands 260 m ahead of the start.
  move(s) { const a = s + SPAN - 260; this.span.position.z = ((a % SPAN) + SPAN) % SPAN; this.deck.position.z = this.far.position.z = ((s % 100) + 100) % 100; }
}
