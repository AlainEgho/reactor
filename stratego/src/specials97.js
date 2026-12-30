// 1297: a falcon that sees whom the enemy hides, a burning stone from the great trebuchet, and the smoke of wet straw and pitch.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { eagle } from '../../scots/land.js';
import { trebuchet } from '../../scots/engines.js';
import { ENG, rod } from '../../scots/dress.js';
import { rigged, fireStone } from './world97.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
export const WEAPON97 = { radar: 'Falcon', missile: 'Trebuchet', smoke: 'Smoke' };
export const ICON97 = {
  radar: '<path d="M12 6.2c-1 0-1.6.7-1.6 1.7C7.600 5 4.600 4.500 1.800 5.600c1.500 3.800 4.600 6.200 8.500 6.600L9.500 17l2.500-1.600L14.500 17l-.8-4.800c3.900-.4 7-2.800 8.500-6.600-2.800-1.100-5.800-.6-8.600 2.300 0-1-.6-1.700-1.600-1.700z"/><path d="m12 15.500v5"/>',
  missile: '<path d="M4 20.500h15M7 20.500l4.500-10 4.500 10M8.500 17h6M4 14.500 19 5.500M19 5.500l1.500 4"/><circle cx="20.500" cy="11.200" r="1.700"/><path d="M3 13h2.600v3.600H3z"/>',
  smoke: '<path d="M7 18.5a4 4 0 0 1-.6-7.950A5.5 5.5 0 0 1 17 9.3a4.6 4.6 0 0 1 .5 9.2zM8.5 15c1.500-1.300 3-1.300 4 0s2.300 1.200 3.500 0"/>',
};
let ball; export const shot97 = () => { ball ||= fireStone(); const g = new THREE.Group(), m = new THREE.Mesh(ball.geometry, ball.material); m.scale.setScalar(1.5); m.castShadow = true; g.add(m); return g; };
let bird; const falcon = s => (bird ||= rigged(eagle(['#55657a', '#2f3b49', '#6d7e93', '#2b3440', '#f1e8d6'])))(s);
export const flap = (g, a) => { g.userData.l.wingL.rotation.z = -a; g.userData.l.wingR.rotation.z = a; };

// It rises from its own side, sails once round over the enemy, stoops on the one it has seen, and is gone.
export async function hawk({ stage, world, sound }, p, side, make = falcon) {
  const g = make(.92), c = new THREE.CatmullRomCurve3([V(p.x * .2 + 2.6, .9, side * 7.2), V(3.6, 2.3, side * 2), V(1.2, 2.7, -side * 2.9), V(-3.3, 2.6, -side * 2.4), V(-2.2, 2.5, side * .6), V(p.x * .7, 2.2, p.z + side * 1.5), V(p.x, .95, p.z), V(p.x + 1.4, 2.0, p.z - side * 2.2), V(p.x * .6 + 4.4, 4.4, p.z - side * 7)], false, 'centripetal'); world.scene.add(g); let cried = 0;
  await stage.tween(2.7, t => {
    const u = t; c.getPointAt(u, g.position); const d = c.getTangentAt(u), e = c.getTangentAt(Math.min(1, u + .02)), turn = d.x * e.z - d.z * e.x, dive = u > .56 && u < .72; g.rotation.y = Math.atan2(d.x, d.z); g.rotation.x = -Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) * .8; g.rotation.z = THREE.MathUtils.clamp(turn * 9, -.9, .9);
    flap(g, dive ? 1.15 : u < .12 || u > .72 ? sin(t * 95) * .75 : .12 + sin(t * 26) * .12); if (!cried && u > .6) { cried = 1; sound.play('falcon', .8); }
  }, t => t); world.scene.remove(g);
}

// ---------- The pictures on the buttons ----------
export function art97({ S, gl, r, scene, cam, puffs, out }) {
  const paint = (name, obj, dist, back, front, fov = 24) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = S; cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0); scene.add(obj); r.render(scene, cam); scene.remove(obj); back?.(g); g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.drawImage(gl, 0, 0); g.restore(); front?.(g); out(name, c.toDataURL('image/png')); };
  // a peregrine, stooping out of the sun
  { const g = falcon(1.35), G = new THREE.Group(); flap(g, .42); g.rotation.set(.62, .55, .22, 'YXZ'); G.add(g); G.position.set(.02, -.02, 0);
    paint('radar', G, 5.3, q => { const s = q.createRadialGradient(182, 66, 4, 182, 66, 88); s.addColorStop(0, 'rgba(255,253,235,1)'); s.addColorStop(.3, 'rgba(255,240,190,.85)'); s.addColorStop(1, 'rgba(255,235,180,0)'); q.fillStyle = s; q.fillRect(0, 0, S, S); q.globalAlpha = .28; q.fillStyle = '#fff6d8'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; q.beginPath(); q.moveTo(182, 66); q.arc(182, 66, 230, a, a + .16); q.fill(); } q.globalAlpha = 1; puffs(q, [[30, 226, 44], [92, 240, 40], [160, 236, 46], [226, 220, 42]].map(z => [...z, '#ffffff', '#cfdcea', .9])); }); }
  // the great engine at the moment it lets go, and its stone on fire
  { const k = rigged(trebuchet(ENG, { crew: false }))(1), l = k.userData.l, G = new THREE.Group(); if (l.arm) l.arm.rotation.x = 1.15; if (l.stone) l.stone.visible = false; k.traverse(o => { o.castShadow = false; }); const b = new THREE.Box3().setFromObject(k), m = b.getCenter(V(0, 0, 0)), z = b.getSize(V(0, 0, 0)), s = 1.62 / Math.max(z.y, z.z * .8); k.position.copy(m).multiplyScalar(-1); const H = new THREE.Group(); H.add(k); H.scale.setScalar(s); H.rotation.set(.12, 1.05, 0, 'XYZ'); H.position.set(-.12, -.12, 0); G.add(H);
    paint('missile', G, 5, q => { const s = q.createLinearGradient(0, 170, 0, 256); s.addColorStop(0, 'rgba(60,24,12,0)'); s.addColorStop(1, 'rgba(50,20,10,.75)'); q.fillStyle = s; q.fillRect(0, 0, S, S); }, q => { const p = []; for (let i = 0; i < 20; i++) { const t = i / 19; p.push([212 - t * 92, 44 + t * t * 34 + sin(i * 2.1) * 5, 25 - t * 14, t < .25 ? '#fff6c8' : '#ffd98a', t < .3 ? '#ff7a1a' : t < .6 ? '#d8481a' : '#6b4a3c', .95 - t * .6]); } puffs(q, p.reverse()); puffs(q, [[214, 43, 27, '#fffbe0', '#ff9a2a'], [218, 41, 15, '#8a4a2a', '#3a1c14']]); }); }
  // a barrel of pitch and wet straw, smouldering
  { const k = new Kit(), P = [.24, .275, .29, .275, .24]; k.turn('cloth', '#8a5b34', P.map((R, i) => [R, -.42 + i * .19]), 30); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; k.tube('cloth', '#5d3a20', P.map((R, j) => [cos(a) * (R + .002), -.42 + j * .19, sin(a) * (R + .002)]), .006, { sides: 4 }); } for (const [y, R] of [[-.36, .258], [-.16, .291], [.08, .291], [.28, .256]]) k.ring('metal', '#6d747e', [0, y, 0], R, .017); for (let i = 0; i < 60; i++) { const a = i * 2.4, q = .22 * Math.sqrt(i / 60), h = .5 + (i % 5) * .035; rod(k, 'cloth', ['#e0bd62', '#c79a3f', '#f0d68a'][i % 3], [cos(a) * q, .28, sin(a) * q], [cos(a) * (q + .1), h, sin(a) * (q + .1)], .009, .005, 4); } for (let i = 0; i < 7; i++) k.ball('glow', ['#ffb13c', '#ff6a1a'][i % 2], [cos(i * 2.4) * .13, .36, sin(i * 2.4) * .13], .06, 1, { g: .8 }); const m = k.mesh(false), G = new THREE.Group(); m.rotation.set(.26, .3, -.14); m.position.y = -.12; G.add(m);
    paint('smoke', G, 3.1, q => puffs(q, [[48, 112, 52], [206, 104, 56], [84, 54, 50], [170, 46, 58], [126, 30, 44], [30, 176, 44], [226, 172, 44]].map(z => [...z, '#ffffff', '#d9d6cf'])), q => puffs(q, [[34, 218, 44], [86, 232, 38], [140, 238, 36], [190, 228, 44], [230, 210, 36], [150, 40, 32], [118, 58, 26], [172, 66, 22]].map(z => [...z, '#ffffff', '#e8e4da', .96]))); }
}
