// What stands about in Normandy instead of drums, gun baskets and shakos.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { TEAM } from './figures.js';
import { bike, jeep, tank, helmet, wheel, bag, slab, star, cross } from './figures44.js';

const PI = Math.PI, TAU = PI * 2, UP = new THREE.Vector3(0, 1, 0);

export function barrage() { // a balloon on a cable, to keep low aeroplanes away
  const k = new Kit(), skin = '#b9c0c6'; k.turn('cloth', skin, [[0, -1.5], [.3, -1.38], [.55, -.8], [.68, 0], [.6, .75], [.35, 1.25], [0, 1.4]], { r: [PI / 2, 0, 0], seg: 30, paint: (x, y, z, c) => { if (Math.abs(Math.sin(Math.atan2(z, x) * 6)) < .1) c.multiplyScalar(.7); } });
  for (const [a, s] of [[PI / 2 + 1.05, 1], [PI / 2 - 1.05, 1], [-PI / 2, 1]]) k.ball('cloth', '#aab1b8', [Math.cos(a) * .62, -Math.sin(a) * -.62 * (a < 0 ? 1 : .55), -1.15], .42, [Math.abs(Math.cos(a)) > .3 ? 1.1 : .3, Math.abs(Math.cos(a)) > .3 ? .42 : 1.1, 1.25], { r: [0, 0, Math.abs(Math.cos(a)) > .3 ? -Math.sign(Math.cos(a)) * .5 : 0] }); k.cyl('cloth', '#4b4744', [0, -6.6, .3], .012, .012, 12, { seg: 4 }); for (const s of [-1, 1]) for (const z of [-.5, .8]) k.tube('cloth', '#4b4744', [[s * .5, -.35, z], [0, -.95, .3]], .01, { sides: 3 }); return k;
}
export function fieldGun(c) { // long in the barrel, pointed at the sky; nose to +z
  const k = new Kit(), body = c.tank, dark = c.tank2; for (const s of [-1, 1]) { wheel(k, s * .26, .16, 0, .16, .07, { hub: body }); k.tube('glaze', dark, [[s * .08, .2, -.05], [s * .2, .1, -.4], [s * .3, .04, -.72]], .035, { sides: 6 }); k.box('metal', '#6b6f78', [s * .3, .06, -.74], [.12, .1, .03], .01); } k.cyl('metal', '#6b6f78', [0, .16, 0], .03, .03, .5, { r: [0, 0, PI / 2] }); k.box('glaze', body, [0, .26, .02], [.24, .16, .24], .03);
  for (const s of [-1, 1]) k.box('glaze', body, [s * .2, .42, .16], [.26, .36, .025], .01, { r: [-.18, s * -.16, 0] }); (c.us ? star : cross)(k, ...(c.us ? ['#f6f3e8', [.2, .44, .182], .07] : [[.2, .44, .182], .055]), { r: [-.18, -.16, 0] });
  const d = new THREE.Vector3(0, Math.sin(.42), Math.cos(.42)), at = t => [0, .4 + d.y * t, .02 + d.z * t], rod = (a, b, r1, r2, col) => k.cyl('metal', col, at((a + b) / 2), r2, r1, b - a, { r: [PI / 2 - .42, 0, 0], seg: 14 }); rod(-.22, .2, .055, .05, dark); rod(.1, .95, .034, .022, '#5b6168'); rod(.93, 1.02, .034, .034, '#3b3e46'); k.marks.tip = at(1.04);
  for (let i = 0; i < 5; i++) k.cyl('metal', '#d9a441', [.42 + i * .05, .05, -.3], .02, .02, .22, { r: [PI / 2, 0, 0], seg: 8 }); return k;
}
const crate = (k, x, y, z, r, us, s = 1) => { k.box('cloth', us ? '#8a8d4a' : '#7b8790', [x, y + .13 * s, z], [.5 * s, .26 * s, .32 * s], .015, { r: [0, r, 0] }); for (const h of [.05, .21]) k.box('cloth', us ? '#666a34' : '#5a666f', [x, y + h * s, z], [.52 * s, .035 * s, .34 * s], .008, { r: [0, r, 0] }); k.box('cloth', '#f0e6cd', [x + Math.sin(r) * .162 * s, y + .13 * s, z + Math.cos(r) * .162 * s], [.2 * s, .07 * s, .008], .003, { r: [0, r, 0] }); };
const can = (k, x, y, z, r, us) => { k.box('glaze', us ? '#6f7636' : '#6a7883', [x, y + .17, z], [.13, .3, .24], .025, { r: [0, r, 0] }); k.box('glaze', us ? '#565c29' : '#515d67', [x, y + .34, z], [.05, .04, .18], .01, { r: [0, r, 0] }); };
const hedgehog = (k, x, y, z, s, t) => { for (const r of [[.0, t, .95], [.95, t + 1.57, 0], [-.7, t + .8, -.7]]) { k.box('cloth', '#5e4a3d', [x, y + .42 * s, z], [.09 * s, 1.35 * s, .09 * s], .008, { r }); k.box('cloth', '#7a5a45', [x, y + .42 * s, z], [.13 * s, 1.35 * s, .025 * s], .004, { r }); } };
const coil = (k, ax, az, bx, bz, h, turns = 11, r = .26) => { const n = turns * 9, d = new THREE.Vector3(bx - ax, 0, bz - az), L = d.length(); d.normalize(); const pts = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = i / 9 * TAU, x = ax + (bx - ax) * t, z = az + (bz - az) * t, w = Math.cos(a) * r; return [x - d.z * w, h(x, z) + r * .85 + Math.sin(a) * r, z + d.x * w]; }); k.tube('metal', '#8d857a', pts, .011, { sides: 3, len: n * 2 }); for (let i = 0; i <= 3; i++) { const x = ax + (bx - ax) * i / 3, z = az + (bz - az) * i / 3; k.cyl('cloth', '#5b3d26', [x, h(x, z) + .32, z], .026, .034, .75, { r: [rand(-.12, .12), 0, rand(-.12, .12)], seg: 6 }); } };

export function clutter44(k, h) { // round the board: sandbag nests, ammunition, tank traps and wire
  const D = 9.6; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const us = sz > 0, c = TEAM[us ? 1 : -1]; for (let l = 0; l < 4; l++) for (let i = 0; i < 9 - (l > 2 ? 2 : 0); i++) { const a = Math.atan2(-sz, -sx) + (i - 4 + l % 2 * .5) * .3, x = sx * D + Math.cos(a) * -1.05 * -1, z = sz * D + Math.sin(a) * 1.05; k.add('cloth', new THREE.SphereGeometry(.2, 9, 6), ['#b8a071', '#a68d5f', '#c4ad80'][(i + l) % 3], { p: [x, h(x, z) + .1 + l * .19, z], r: [0, PI / 2 - a, 0], s: [1.15, .6, .75] }); }
    const x = sx * (D + .3), z = sz * (D + .3); crate(k, x, h(x, z), z, .4 * sx, us, 1.3); crate(k, x + sx * .1, h(x, z) + .34, z, -.2, us, 1.1); const q = sx * (D - .1), w = sz * (D - 2.2); can(k, q, h(q, w), w, .3, us); can(k, q + .2, h(q, w), w + .16, .5, us); for (let i = 0; i < 7; i++) k.cyl('metal', '#d9a441', [q - .8 + i * .13, h(q, w) + .17, w - .2 * sx], .05, .055, .34, { seg: 10 }), k.add('glaze', new THREE.ConeGeometry(.05, .16, 10), '#5b6168', { p: [q - .8 + i * .13, h(q, w) + .42, w - .2 * sx] });
    const bx = sx * (D + 1.9), bz = sz * (D - 1.7); hedgehog(k, bx, h(bx, bz) - .1, bz, 1.15, sx + sz); hedgehog(k, bx + sx * 1.4, h(bx, bz) - .1, bz - sz * 1.9, 1.0, sx * 2 + sz);
  }
  for (const s of [-1, 1]) { coil(k, s * 11.8, -5.5, s * 11.4, 5, h, 26, .3); for (const z of [-2.6, 0, 2.7]) hedgehog(k, s * 12.8, h(s * 12.8, z) - .08, z, 1.2, z); }
}
export function litter44(h) { // close to the squares, but never on them
  const k = new Kit(); k.coarse = .1; const lie = (us, x, z, r) => { const q = new Kit(); helmet(q, TEAM[us ? 1 : -1], 0, .13, { net: false }); k.graft(q, { p: [x, h(x, z) + .02, z], r, s: 1.15 }); }; lie(true, -6.35, -.3, [.5, .6, .3]); lie(false, 6.4, .5, [-.4, -.8, .2]); lie(false, -3.1, -6.6, [.2, 2, -.5]); lie(true, 5.6, 6.5, [2.7, 1, .2]);
  const rifle = (x, z, t) => { const y = h(x, z) + .035, c = Math.cos(t), s = Math.sin(t), at = u => [x + c * u, y, z + s * u]; k.tube('cloth', '#7b4d2b', [at(-.45), at(-.3), at(.22)], .028, { sides: 6, taper: .7 }); k.tube('metal', '#565b66', [at(-.15), at(.48)], .013, { sides: 5 }); }; rifle(-6.3, -.9, 1.1); rifle(6.3, .9, 1.9); rifle(-6.7, 4.0, .4); rifle(2.6, -6.75, .2);
  hedgehog(k, -7.2, h(-7.2, 5.6) - .06, 5.6, .8, .5); hedgehog(k, 7.2, h(7.2, -5.9) - .06, -5.9, .8, 1.9); crate(k, 6.75, h(6.75, 5), 5, .5, true, .9); crate(k, -6.6, h(-6.6, -4.9), -4.9, -.4, false, .9); can(k, 6.3, h(6.3, 5.5), 5.5, .9, true); can(k, -6.35, h(-6.35, -4.2), -4.2, .2, false);
  { const q = new Kit(); wheel(q, 0, 0, 0, .3, .13, { hub: '#6a7883' }); k.graft(q, { p: [-5.4, h(-5.4, 6.7) + .1, 6.7], r: [0, .4, 1.4] }); k.graft((() => { const w = new Kit(); wheel(w, 0, 0, 0, .3, .13, { hub: '#7b8440' }); return w; })(), { p: [6.9, h(6.9, -4.6) + .1, -4.6], r: [0, 1.2, 1.35] }); }
  for (let i = 0; i < 26; i++) { const s = rand() < .5 ? -1 : 1, x = s * rand(5.9, 7), z = rand(-6, 6); k.cyl('metal', '#c8963c', [x, h(x, z) + .015, z], .014, .014, .08, { r: [PI / 2, 0, rand(0, 3)], seg: 6 }); }
  for (let i = 0; i < 90; i++) { const a = rand(0, TAU), r = rand(5.5, 8), m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), x = Math.cos(a) * r / m, z = Math.sin(a) * r / m, q = rand(.03, .1); k.lumps('cloth', ['#8f8678', '#6f675b', '#5a4733'][i % 3], [[x, h(x, z) + q * .2, z, q, [1.3, .7, 1]]]); }
  for (let i = 0; i < 70; i++) { const x = Math.round(rand(-5, 5)) + rand(-.09, .09), z = Math.round(rand(-5, 5)) + rand(-.09, .09), q = rand(.018, .042); if (Math.abs(z) < 1.1 && Math.abs(Math.abs(x) - 2) < 1.1) continue; k.lumps('cloth', i % 2 ? '#8f8678' : '#6a5a46', [[x, q * .25, z, q, [1.2, .8, 1]]]); }
  return k.mesh();
}
// Tanks drawn up behind each army.
export function parked(scene, h) {
  for (const side of [1, -1]) { const { geometry, materials } = tank(TEAM[side], true).build(), at = [-13.5, -9, 9.4, 13.8, .2], mesh = new THREE.InstancedMesh(geometry, materials, at.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); at.forEach((x, i) => { const z = side * (i === 4 ? 21.5 : 15.6 + (i % 2) * 1.5); mesh.setMatrixAt(i, M.compose(new THREE.Vector3(x, h(x, z) - .05, z), q.setFromAxisAngle(UP, (side > 0 ? PI : 0) + rand(-.25, .25)), new THREE.Vector3(2, 2, 2))); }); mesh.frustumCulled = false; scene.add(mesh); }
}
// A column of vehicles, taken apart so that the wheels can turn.
export function column(side) {
  const g = new THREE.Group(), made = {}, KIND = { tank, jeep, bike }; g.visible = false; g.userData.men = ['jeep', 'bike', 'bike', 'tank', 'jeep', 'tank', 'bike'].map((kind, i) => {
    const q = made[kind] ||= KIND[kind](TEAM[side], true).rig(), h = new THREE.Group(); h.add(new THREE.Mesh(q.body.geometry, q.body.materials)); h.userData = { limbs: {}, o: i * 1.3, lag: i * .034, off: [0, 1.2, -1.2, 0, .3, -.2, .8][i], kind }; for (const l of q.limbs) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); h.add(m); h.userData.limbs[l.tag] = m; } h.scale.setScalar(1.6); g.add(h); return h; }); return g;
}
export function searchlights(scene, h) { // still looking, though the night is nearly over
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying float v, f; void main(){ v = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); f = clamp(abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))), .001, 1.); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float v, f; uniform float k; void main(){ gl_FragColor = vec4(vec3(.62, .72, .95) * .13 * k * pow(max(f, .001), 2.2) * smoothstep(1., .15, v) * smoothstep(0., .06, v) , 1.); }' }), geo = new THREE.CylinderGeometry(3.4, .22, 46, 28, 1, true).translate(0, 23, 0);
  const all = [[-27, -31], [6, -42], [31, -24], [26, 32], [-24, 34]].map(([x, z], i) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, h(x, z), z); m.renderOrder = 3; scene.add(m); return { m, i }; });
  return (t, k = 1) => { mat.uniforms.k.value = k; for (const { m, i } of all) m.rotation.set(Math.sin(t * .17 + i * 2) * .34 + (m.position.z < 0 ? .12 : -.12), 0, Math.cos(t * .13 + i * 1.7) * .42); };
}
