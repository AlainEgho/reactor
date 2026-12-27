// What the armies of 1297 left lying beside the squares: shields, spears, arrows in the turf, a helmet or two, and the heather that grows over it all.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { noise } from './world.js';
import { targe, heater, spear, arrow, axe, sword, saltire, george, rod, cross, mid } from '../../scots/dress.js';
import { kettle, nasal } from '../../scots/men.js';
import { heather, thistle } from '../../scots/land.js';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const many = (kit, list) => { const { geometry, materials } = kit.build(), m = new THREE.InstancedMesh(geometry, materials, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); list.forEach(([x, y, z, s], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, rand(0, TAU)), new THREE.Vector3(s, s, s)))); m.receiveShadow = true; m.frustumCulled = false; return m; };
export function litter97(h) { // h: how high the ground is. Close to the squares, but never on them.
  const g = new THREE.Group(), k = new Kit(); k.coarse = .1;
  const lay = (make, x, z, r, s = 1, y = .03) => { const q = new Kit(); q.coarse = .1; make(q); k.graft(q, { p: [x, h(x, z) + y, z], r, s }); };
  lay(q => targe(q, [0, 0, 0], .27), -6.35, -.3, [-PI / 2 + .25, 0, .4], 1, .07); lay(q => targe(q, [0, 0, 0], .25, { face: '#7a4a2c' }), 6.55, 3.3, [-PI / 2 - .2, .2, 1.4], 1, .06); lay(q => targe(q, [0, 0, 0], .24), -3.1, -6.55, [-1.1, .5, 0], 1, .12);
  lay(q => heater(q, [0, 0, 0], .62, george), 6.4, .4, [-PI / 2 + .18, .05, .7], 1, .08); lay(q => heater(q, [0, 0, 0], .58, () => '#c91f2c'), -6.6, 3.0, [-PI / 2 - .12, 0, -1.2], 1, .08); lay(q => heater(q, [0, 0, 0], .6, saltire), 3.4, 6.5, [-1.2, .3, .3], 1, .14);
  lay(q => kettle(q, 0, .14), 6.35, -.9, [.3, 0, .5], 1, .06); lay(q => nasal(q, 0, .13), -6.25, .75, [-.9, .4, .3], 1, .09); lay(q => kettle(q, 0, .14), -5.2, 6.4, [2.8, 0, .3], 1, .12);
  const flat = (make, x, z, t) => lay(make, x, z, [0, t, 0], 1, .04); // lying on the grass, along x
  flat(q => spear(q, [-.9, 0, 0], [.9, .03, 0], { r: .018 }), -6.55, -2.4, 1.2); flat(q => spear(q, [-.8, 0, 0], [.8, .03, 0], { r: .018 }), 6.75, 2.2, 1.9); flat(q => { rod(q, 'cloth', '#b98d56', [-.6, 0, 0], [.1, .02, 0], .018); rod(q, 'cloth', '#e8cf9c', [.1, .02, 0], [.17, .035, .02], .016, .002, 5); spear(q, [.3, 0, .22], [.9, .02, .4], { r: .018, head: .3 }); }, -1.9, -6.35, .5);
  flat(q => axe(q, [-.4, .02, 0], [.4, .02, 0], 'beard', { turn: PI / 2 }), -6.4, 4.4, .6); flat(q => sword(q, [-.3, .03, 0], [1, 0, 0], { len: .7, side: [0, 0, 1] }), 6.45, -2.9, 1.1);
  lay(q => sword(q, [0, .72, 0], [0, -1, 0], { len: .75, two: true }), -6.45, -4.1, [.12, .5, -.1], 1, 0); // left standing in the ground
  // arrows, where a volley came down
  for (const [cx, cz, n] of [[6.6, -4.4, 11], [-6.6, 1.9, 9], [-4.3, -6.6, 8], [4.6, 6.6, 9], [6.8, 5.6, 7]]) for (let i = 0; i < n; i++) { const x = cx + rand(-.5, .5), z = cz + rand(-.7, .7), y = h(x, z), a = rand(-.22, .22) + (cz > 0 ? .5 : -.5), b = rand(-.25, .25), d = new THREE.Vector3(b, 1, a).normalize(), L = rand(.3, .42); arrow(k, [x + d.x * L, y + d.y * L, z + d.z * L], [x - d.x * .04, y - .04, z - d.z * .04], { fletch: i % 3 ? '#f4ecd8' : '#cf3a36' }); }
  // stakes knocked over, and stones
  for (const [x, z, t] of [[-7.3, -1.3, .4], [-7.4, -1.6, .9], [7.35, 1.2, 2.5], [7.3, -1.7, 1.9]]) { const y = h(x, z) + .06, d = [cos(t) * .7, .09, sin(t) * .7], a = [x - d[0], y, z - d[2]], b = [x + d[0], y + d[1], z + d[2]]; rod(k, 'cloth', '#7a5836', a, mid(a, b, .8), .055, .05, 8); rod(k, 'cloth', '#d8b983', mid(a, b, .8), b, .05, .006, 8); }
  for (let i = 0; i < 90; i++) { const a = rand(0, TAU), r = rand(5.5, 8), m = Math.max(Math.abs(cos(a)), Math.abs(sin(a))), x = cos(a) * r / m, z = sin(a) * r / m, q = rand(.03, .11); k.lumps('cloth', ['#9a968c', '#7d7a73', '#8b9168'][i % 3], [[x, h(x, z) + q * .2, z, q, [1.3, .7, 1]]]); }
  g.add(k.mesh(true));
  // heather and thistles in the grass round the board, and sprigs of it on the corners of a few squares
  const ring = (n, lo, hi, a, b, far = 8) => { const l = []; for (let i = 0; i < n * 6 && l.length < n; i++) { const x = rand(-far, far), z = rand(-far, far), m = Math.max(Math.abs(x), Math.abs(z)); if (m < 5.35 || noise(x * .7 + 9, z * .7) < lo || noise(x * .7 + 9, z * .7) > hi || Math.abs(m - 6.5) < .25 && rand() < .6) continue; l.push([x, h(x, z) - .02, z, rand(a, b) * (m < 6 ? .7 : 1)]); } return l; };
  g.add(many(heather(1), ring(190, .48, 2, .55, 1.0)), many(heather(0), ring(120, 0, .55, .5, .9)), many(thistle(), ring(16, 0, 2, .5, .75)));
  const daisy = new Kit(); daisy.coarse = 9; for (let i = 0; i < 4; i++) { const a = i * 1.7, x = cos(a) * .035, z = sin(a) * .035, y = .05 + (i % 3) * .018; daisy.tube('cloth', '#6f8a3e', [[x * .5, 0, z * .5], [x, y, z]], .004, { sides: 3 }); daisy.add('cloth', new THREE.CylinderGeometry(.017, .013, .006, 8), '#fffdf4', { p: [x, y, z] }); daisy.add('cloth', new THREE.SphereGeometry(.007, 6, 4), '#f0c23a', { p: [x, y + .004, z] }); }
  const spots = []; for (let i = 0; i < 400 && spots.length < 70; i++) { const x = Math.round(rand(-5, 5)) + rand(-.12, .12), z = Math.round(rand(-5, 5)) + rand(-.12, .12); if (Math.abs(z) < 1.2 && Math.abs(x) < 4.2 || noise(x * .9 + 3, z * .9) < .5) continue; spots.push([x, 0, z, rand(.8, 1.2)]); } g.add(many(daisy, spots));
  return g;
}
