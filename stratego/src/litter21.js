// What a battle between machines and visitors leaves in the sand beside the squares: a head that still blinks, an arm, cogs and plates, a crashed eye, broken blades and spilled slime, eggs, and crystals nobody planted.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { noise } from './world.js';
import { finer } from '../../robots/dress.js';
import * as D from '../../robots/dress.js';
import * as B from '../../robots/bots.js';
import * as A from '../../robots/aliens.js';
import { tuft, tendril, crystals, eggs, drone, cratesInto } from '../../robots/land.js';

const lean = (f, v) => { const was = finer(v), k = f(); finer(was); return k; };
const { WHITE, STEEL2, YELLOW, ORANGE, BLUE2, SLIME, CYAN } = D, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const many = (kit, list) => { const { geometry, materials } = kit.build(), m = new THREE.InstancedMesh(geometry, materials, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); list.forEach(([x, y, z, s], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, rand(0, TAU)), new THREE.Vector3(s, s, s)))); m.receiveShadow = true; m.frustumCulled = false; return m; };
export function litter21(h) { // h: how high the ground is. Close to the squares, but never on them.
  const g = new THREE.Group(), k = new Kit(); k.coarse = .1;
  const lay = (make, x, z, r, s = 1, y = .03) => { const q = lean(() => { let K = new Kit(); K.coarse = .1; K = make(K) || K; return K; }, .45); k.graft(q, { p: [x, h(x, z) + y, z], r, s }); };
  // the machines
  lay(q => { B.head(q, 'dome', { y: 0, eye: '#ff5a3a' }); }, -6.35, -.4, [.3, .7, 1.1], 1.15, .12); lay(q => { B.head(q, 'crest', { y: 0 }); }, 6.7, 3.6, [-.9, -.6, .4], 1.1, .13); lay(q => { B.arm(q, undefined, 1, [.24, .5, .3], {}); }, -6.55, 1.5, [PI / 2, .4, .2], 1.1, -.55 + .62); lay(q => { B.torso(q, {}); }, -7.0, 3.4, [-1.35, .3, .5], 1.05, .2);
  lay(q => D.railRifle(q, [-.45, .04, 0], [.45, .05, 0]), -6.4, -2.6, [0, 1.1, 0]); lay(q => D.blaster(q, [0, .04, 0], { rot: [0, 0, PI / 2] }), -3.4, -6.45, [0, .6, 0], 1.25); lay(q => D.blaster(q, [0, .04, 0], { rot: [0, 0, -PI / 2] }), 6.35, -1.4, [0, 2.2, 0], 1.2); lay(q => D.beamBlade(q, [0, 0, 0], [1, .06, 0], { len: .55 }), 6.5, 1.9, [0, 2.0, 0], 1, .05);
  for (const [x, z, r, t] of [[-6.2, .6, .13, .3], [-6.9, -1.6, .2, 1.2], [6.4, .4, .15, .2], [3.2, 6.55, .17, 1.3], [-4.8, -6.4, .12, .4]]) lay(q => D.cog(q, [0, 0, 0], r, { col: r > .16 ? '#8d99a6' : STEEL2 }), x, z, [-PI / 2 + t * .3, 0, t], 1, .05);
  for (const [x, z, c, t] of [[-6.5, 4.6, WHITE, .4], [6.5, -3.2, BLUE2, -.5], [-2.0, 6.6, WHITE, .3], [1.7, -6.5, YELLOW, .5], [6.75, 5.2, WHITE, -.3], [-6.8, -4.4, ORANGE, .2]]) lay(q => { q.box('glaze', c, [0, 0, 0], [.42, .035, .3], .015, { paint: D.panel(.6, 9, 9) }); q.box('glaze', '#15171a', [.05, .02, .02], [.2, .01, .03], .003); for (const s of [-1, 1]) q.ball('metal', '#7f8b98', [s * .17, .02, .11], .012); q.tube('cloth', '#2a2f36', [[-.2, 0, .1], [-.28, .06, .16], [-.36, .01, .12]], .012, { sides: 5 }); }, x, z, [t, x + z, .15], 1, .06);
  lay(() => drone(), 7.25, -2.2, [.5, .8, .55], 1.05, .14); lay(q => { cratesInto(q, [0, .17, 0], .34); cratesInto(q, [.38, .14, .12], .28); cratesInto(q, [.1, .44, .03], .22); }, -7.3, 1.1, [0, .5, 0], 1, -.02); lay(q => { q.cyl('glaze', YELLOW, [0, .13, 0], .13, .13, .44, { r: [0, 0, PI / 2], seg: 18 }); for (const s of [-1, 1]) q.ring('metal', STEEL2, [s * .15, .13, 0], .132, .014, { r: [0, PI / 2, 0] }); D.trefoil(q, [0, .13, .132], .08); }, 7.2, .9, [0, .7, .05], 1, 0);
  // the visitors
  lay(q => { A.head(q, 'gray', { y: 0 }); }, 6.45, -.3, [-.5, -.9, .9], 1.1, .11); lay(q => { A.head(q, 'fin', { y: 0, skin: '#3fb8c8', dark: '#1f7f98' }); }, -5.4, 6.4, [.4, 2.4, 1.2], 1.05, .12); lay(q => D.rayGun(q, [0, .05, 0], { rot: [0, 0, PI / 2] }), 6.6, 2.7, [0, 1.3, 0], 1.3); lay(q => D.rayGun(q, [0, .05, 0], { rot: [0, 0, -PI / 2] }), -6.35, 3.0, [0, .4, 0], 1.25);
  lay(q => A.boneBlade(q, [0, .02, 0], [1, .05, 0], .7), 3.9, -6.5, [0, .5, 0], 1.1); lay(q => A.boneBlade(q, [0, .6, 0], [.1, -1, 0], .6), -6.7, -3.4, [.12, .5, -.1], 1.1, .02); lay(() => eggs(), 7.35, -4.4, [0, .4, 0], .62, -.02); lay(() => eggs(), -7.4, 5.6, [0, 2, 0], .56, -.02);
  for (const [x, z, s, c] of [[-7.35, -2.4, .42, undefined], [7.3, 2.3, .4, [SLIME, '#5fe0ff', '#dfffb0']], [4.9, 7.0, .36, undefined], [-3.9, -7.1, .42, ['#5fe0ff', CYAN, '#e0fbff']]]) lay(() => crystals(c), x, z, [0, x, 0], s, -.03);
  for (const [x, z, n] of [[6.45, .95, 5], [-6.5, 2.2, 6], [2.4, -6.6, 5], [-1.1, 6.55, 4], [6.7, 4.4, 5]]) for (let i = 0; i < n; i++) { const a = i * 2.4, r = .08 + .1 * Math.sqrt(i), X = x + cos(a) * r, Z = z + sin(a) * r, q = rand(.05, .12); k.ball('glaze', i % 3 ? '#5fae22' : '#7fd02c', [X, h(X, Z) + .012, Z], q, [1.3, .2, 1.1]); if (i % 2) k.ball('glow', SLIME, [X, h(X, Z) + .03, Z], q * .4, [1.3, .25, 1.1], { g: .2 }); } // slime, still warm
  for (const [x, z, t] of [[-6.4, 5.3, .6], [6.4, 6.0, 2.2], [.6, 6.7, 1.2]]) lay(q => D.tentacle(q, [[-.3, .03, 0], [-.1, .1, .08], [.12, .06, -.04], [.3, .03, .06]], .055), x, z, [0, t, 0]);
  // burnt lines where the beams went over the sand, and glass where they stayed
  for (const [x, z, t, L] of [[-6.45, -1.2, 1.3, 1.1], [6.6, -2.5, 1.9, 1.3], [-6.3, 3.9, .9, .9], [2.0, 6.45, .2, 1.0], [-2.6, -6.4, 2.9, 1.1]]) for (let i = 0; i < 16; i++) { const u = (i / 15 - .5) * L, X = x + cos(t) * u, Z = z + sin(t) * u; k.ball('cloth', i % 5 === 1 ? '#6a2f22' : '#4a221a', [X, h(X, Z) + .002, Z], .06, [1.6, .07, .45 + .25 * sin(i * 2.1) ** 2], { r: [0, -t, 0] }); }
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = s * rand(6.2, 7.5), z = rand(-6, 6); k.box(i % 5 ? 'glaze' : 'metal', ['#e8eef5', '#39424d', YELLOW, '#8d99a6', BLUE2][i % 5], [x, h(x, z) + .015, z], [rand(.04, .1), .014, rand(.03, .07)], .003, { r: [rand(-.3, .3), rand(0, 6), rand(-.3, .3)] }); }
  for (let i = 0; i < 90; i++) { const a = rand(0, TAU), r = rand(5.5, 8), m = Math.max(Math.abs(cos(a)), Math.abs(sin(a))), x = cos(a) * r / m, z = sin(a) * r / m, q = rand(.03, .12); k.lumps('cloth', ['#a8512f', '#7a3524', '#cf8058'][i % 3], [[x, h(x, z) + q * .2, z, q, [1.3, .7, 1]]]); }
  { const x = -5.6, z = -6.6; for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const X = x + i * .1, Z = z + s * .13 + sin(i * .3) * .05; k.box('cloth', '#6b2f20', [X, h(X, Z) + .004, Z], [.055, .008, .08], .002); } } // a rover went by
  g.add(k.mesh(true));
  const ring = (n, lo, hi, a, b, far = 8) => { const l = []; for (let i = 0; i < n * 6 && l.length < n; i++) { const x = rand(-far, far), z = rand(-far, far), m = Math.max(Math.abs(x), Math.abs(z)); if (m < 5.35 || noise(x * .7 + 9, z * .7) < lo || noise(x * .7 + 9, z * .7) > hi || Math.abs(m - 6.5) < .25 && rand() < .6) continue; l.push([x, h(x, z) - .02, z, rand(a, b) * (m < 6 ? .7 : 1)]); } return l; };
  g.add(many(lean(tuft, .5), ring(110, .5, 2, .55, 1.0)), many(lean(tendril, .4), ring(16, .56, 2, .28, .5).filter(q => Math.max(Math.abs(q[0]), Math.abs(q[2])) > 6.7))); return g;
}
