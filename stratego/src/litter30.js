// What two armies left lying in the sand beside the squares: painted shields, bent javelins, a helmet, jars and shards, a fallen head of stone, and the dry grass between them.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { noise } from './world.js';
import { hideShield, scutum, parma, spear, pilum, khopesh, gladius, galea, nemes, ankh, rod, mid, GOLD, LAPIS, TURQ, CARN, STEEL } from '../../egypt/dress.js';
import { glyphs } from '../../egypt/engines.js';
import { tuft } from '../../egypt/land.js';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, STONE = '#d8b27a';
const many = (kit, list) => { const { geometry, materials } = kit.build(), m = new THREE.InstancedMesh(geometry, materials, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); list.forEach(([x, y, z, s], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, rand(0, TAU)), new THREE.Vector3(s, s, s)))); m.receiveShadow = true; m.frustumCulled = false; return m; };
export function litter30(h) { // h: how high the ground is. Close to the squares, but never on them.
  const g = new THREE.Group(), k = new Kit(); k.coarse = .1;
  const lay = (make, x, z, r, s = 1, y = .03) => { const q = new Kit(); q.coarse = .1; make(q); k.graft(q, { p: [x, h(x, z) + y, z], r, s }); };
  lay(q => hideShield(q, [0, 0, 0], .6, { hide: 'black' }), -6.4, -.3, [-PI / 2 + .22, 0, .4], 1, .08); lay(q => hideShield(q, [0, 0, 0], .56, { hide: 'red' }), 6.55, 3.3, [-PI / 2 - .2, .2, 1.4], 1, .07); lay(q => hideShield(q, [0, 0, 0], .56, { hide: 'leopard' }), -3.1, -6.6, [-1.15, .5, 0], 1, .2);
  lay(q => scutum(q, [0, 0, 0], .72), 6.45, .4, [-PI / 2 + .18, .05, .7], 1, .1); lay(q => scutum(q, [0, 0, 0], .68, { col: '#8f1520' }), -6.65, 3.0, [PI / 2 - .1, 0, -1.2], 1, .13); lay(q => parma(q, [0, 0, 0], .27), 3.4, 6.55, [-1.2, .3, .3], 1, .16);
  lay(q => galea(q, 0, .15, { crest: 'fore' }), 6.4, -.9, [.3, 0, .7], 1, .07); lay(q => galea(q, 0, .145, { crest: 'none' }), -5.2, 6.45, [2.6, 0, .3], 1, .14); lay(q => nemes(q, 0, .14, { tail: false }), -6.3, .8, [-.5, .5, .3], 1, .06);
  const flat = (make, x, z, t) => lay(make, x, z, [0, t, 0], 1, .04); // lying on the sand, along x
  flat(q => spear(q, [-.9, 0, 0], [.9, .03, 0], { r: .018, tuft: '#12a3ab' }), -6.6, -2.4, 1.2); flat(q => { rod(q, 'cloth', '#d8b98a', [-.8, 0, 0], [-.05, .02, 0], .018, .016, 7); rod(q, 'metal', STEEL, [-.05, .02, 0], [.3, .05, .02], .009, .008, 6); rod(q, 'metal', STEEL, [.3, .05, .02], [.52, .02, .2], .008, .007, 6); rod(q, 'metal', STEEL, [.52, .02, .2], [.6, .015, .27], .017, .002, 5); }, 6.75, 2.2, 1.9); // a pilum bends when it hits, so that nobody can throw it back
  flat(q => khopesh(q, [-.3, .03, 0], [1, 0, 0], { len: .7, side: [0, 0, 1] }), -6.4, 4.4, .6); flat(q => gladius(q, [-.25, .03, 0], [1, 0, 0], { len: .5, side: [0, 0, 1] }), 6.45, -2.9, 1.1); flat(q => ankh(q, [0, .02, 0], 2.4, { rot: [-PI / 2, 0, 0] }), -1.9, -6.35, .5);
  lay(q => khopesh(q, [0, .72, 0], [0, -1, 0], { len: .75 }), -6.5, -4.1, [.12, .5, -.1], 1, 0);
  // javelins, where a volley came down
  for (const [cx, cz, n] of [[6.65, -4.4, 6], [-6.65, 1.9, 5], [-4.3, -6.65, 5], [4.6, 6.65, 6], [6.8, 5.6, 4]]) for (let i = 0; i < n; i++) { const x = cx + rand(-.5, .5), z = cz + rand(-.7, .7), y = h(x, z), a = rand(-.3, .3) + (cz > 0 ? .55 : -.55), b = rand(-.3, .3), d = new THREE.Vector3(b, 1, a).normalize(), L = rand(.8, 1.05), A = [x + d.x * L, y + d.y * L, z + d.z * L], B = [x - d.x * .06, y - .05, z - d.z * .06]; if (i % 2) pilum(k, A, B); else spear(k, A, B, { r: .012, w: .032, head: .13 }); }
  // the head of a king, fallen from somewhere long ago, and a block with his name on it
  lay(q => { q.ball('cloth', STONE, [0, .12, 0], .3, [.92, 1.08, .96]); q.turn('cloth', '#cda467', [[.42, -.16], [.4, .0], [.36, .16], [.33, .3], [.2, .42], [0, .46]], { s: [1, 1, .74], p: [0, 0, -.07], seg: 26, paint: (x, y, z, c) => { if (sin(y * 70) > .3) c.multiplyScalar(.82); } }); for (const s of [-1, 1]) { q.tube('cloth', '#8f6a3e', [[s * .05, .15, .275], [s * .11, .185, .262], [s * .18, .145, .22]], .012, { sides: 5 }); q.tube('cloth', '#8f6a3e', [[s * .05, .15, .275], [s * .11, .13, .268], [s * .18, .145, .22]], .009, { sides: 5 }); } q.ball('cloth', '#e0bd86', [0, .08, .29], .045, [.8, 1.4, .7]); q.tube('cloth', '#8f6a3e', [[-.07, -.02, .27], [0, -.03, .285], [.07, -.02, .27]], .011, { sides: 5 }); q.cyl('cloth', '#c79c5e', [0, -.22, .2], .05, .035, .2, { seg: 8 }); }, -7.35, -1.7, [-.55, .9, .5], 1.05, .18);
  lay(q => { q.box('cloth', STONE, [0, 0, 0], [.7, .36, .4], .03, { paint: (x, y, z, c) => c.multiplyScalar(.9 + .16 * noise(x * 9 + 4, y * 9 + z * 7)) }); glyphs(q, [0, 0, .205], [0, 0, 0], [3, 1, 4, 5], .15, { col: '#7a5226' }); }, 7.4, 1.2, [.1, -.9, .12], 1, .13);
  // jars, whole and broken
  for (const [x, z, t, c] of [[-7.2, 5.1, 1.35, '#b8683a'], [7.2, -4.9, 1.3, '#1f8f98'], [2.6, -6.8, 0, '#c98d4a'], [-2.3, 6.9, 0, '#b8683a']]) lay(q => { q.turn('glaze', c, [[0, 0], [.07, .02], [.16, .2], [.1, .38], [.11, .45], [.09, .45], [.07, .37]], { seg: 16 }); q.ring('glaze', c === '#1f8f98' ? GOLD : LAPIS, [0, .22, 0], .158, .012); q.ring('glaze', TURQ, [0, .27, 0], .146, .009); }, x, z, [t, x, 0], 1, t ? .12 : 0);
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * rand(6.2, 7.4), z = rand(-6, 6); k.box('cloth', ['#b8683a', '#c98d4a', '#1f8f98', CARN][i % 4], [x, h(x, z) + .015, z], [rand(.05, .11), .014, rand(.04, .09)], .003, { r: [rand(-.3, .3), rand(0, 6), rand(-.3, .3)] }); }
  for (const [x, z, t] of [[-7.3, 1.0, .4], [7.3, -1.7, 1.9]]) { const y = h(x, z) + .06, d = [cos(t) * .7, .09, sin(t) * .7], a = [x - d[0], y, z - d[2]], b = [x + d[0], y + d[1], z + d[2]]; rod(k, 'cloth', '#7a5836', a, mid(a, b, .8), .05, .045, 8); rod(k, 'cloth', '#d8b983', mid(a, b, .8), b, .045, .006, 8); }
  for (let i = 0; i < 90; i++) { const a = rand(0, TAU), r = rand(5.5, 8), m = Math.max(Math.abs(cos(a)), Math.abs(sin(a))), x = cos(a) * r / m, z = sin(a) * r / m, q = rand(.03, .11); k.lumps('cloth', ['#cfa56a', '#b98a54', '#e3c08a'][i % 3], [[x, h(x, z) + q * .2, z, q, [1.3, .7, 1]]]); }
  g.add(k.mesh(true));
  const ring = (n, lo, hi, a, b, far = 8) => { const l = []; for (let i = 0; i < n * 6 && l.length < n; i++) { const x = rand(-far, far), z = rand(-far, far), m = Math.max(Math.abs(x), Math.abs(z)); if (m < 5.35 || noise(x * .7 + 9, z * .7) < lo || noise(x * .7 + 9, z * .7) > hi || Math.abs(m - 6.5) < .25 && rand() < .6) continue; l.push([x, h(x, z) - .02, z, rand(a, b) * (m < 6 ? .7 : 1)]); } return l; };
  g.add(many(tuft(), ring(150, .46, 2, .55, 1.0))); return g;
}
