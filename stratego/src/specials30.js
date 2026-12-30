// 30 BC: the falcon of Horus sees whom the enemy hides, a ballista sends a burning bolt after him, and the desert itself hides whoever asks it to.
import * as THREE from 'three';
import { rigged } from './world97.js';
import { fireBolt, lean } from './world30.js';
import { eagle } from '../../scots/land.js';
import { ballista } from '../../egypt/engines.js';
import { palm, pyramid } from '../../egypt/land.js';
import { ROM } from '../../egypt/dress.js';
import { flap } from './specials97.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
export const WEAPON30 = { radar: 'Horus', missile: 'Ballista', smoke: 'Sandstorm' };
export const ICON30 = {
  radar: '<path d="M2.500 10.500C6 6.300 15 5.800 21 10.500 16 15 7.500 15 2.500 10.500zM2.500 6.500C7 2.800 15.500 2.600 21.500 6.500"/><circle cx="12" cy="10.300" r="2.200"/><path d="M9.500 13.800 9 20l2.600-2.600M13 13.800c.5 3.500 3 5.700 6 5.200 1.600-.3 1.800-2.300.2-2.400"/>',
  missile: '<path d="M3 8c4-3.500 14-3.500 18 0M3 8l9 9.500L21 8M12 3v17M9.800 5.200 12 3l2.200 2.200M9 20h6"/>',
  smoke: '<path d="M3 7h12.500a2.500 2.500 0 1 0-2.500-2.500M3 11.500h16a2.500 2.500 0 1 1-2.500 2.500M3 16h8.500a2.300 2.300 0 1 1-2.300 2.300"/>',
};
let made; export const shot30 = () => { made ||= fireBolt().mesh(false); const g = new THREE.Group(), m = new THREE.Mesh(made.geometry, made.material); m.scale.setScalar(1.25); m.castShadow = true; g.add(m); return g; };
let bird; export const falcon30 = s => (bird ||= rigged(eagle(['#3f6fb0', '#22406e', '#e3b04a', '#d9b06a', '#fbf0d8'])))(s); // blue and gold, as on the walls of his temple
// The wind gets up over these places, and nobody can see his own hand.
export async function sandstorm({ stage, world, sound }, places, change, C = ['#dcb374', '#c4965a', '#ecd09a', '#f0d49c', '#c79c5e']) {
  if (stage.calm) { change(); return stage.wait(.3); } sound.play('smoke'); const cloud = (n, life) => { for (const p of places) for (let i = 0; i < n; i++) { const q = i * 2.4 + p.x, r = .55 * Math.sqrt((i + .5) / n); world.puff(p.clone().add(V(cos(q) * r - .05, .12 + (i % 5) * .24, sin(q) * r)), { size: 1.0, alpha: .95, rise: .06 + (i % 3) * .05, life: life + (i % 4) * .2, color: C[i % 3], wide: .08 }); } };
  const whirl = stage.tween(2.3, t => { for (const p of places) for (let j = 0; j < 3; j++) { const a = t * 34 + j * 2.1, r = .28 + .4 * t; world.burst(p.clone().add(V(cos(a) * r, .1 + ((t * 5 + j * .4) % 1.4), sin(a) * r)), C.slice(3), 1, .35, 1); } }, t => t);
  cloud(10, 1.8); await stage.wait(.28); cloud(12, 2.1); await stage.wait(.4); cloud(11, 2); change(); await stage.wait(1.25); void whirl;
}

// A small picture of a day when the desert is in the air: dunes one behind the other, two palms and a sun with no edge.
export function dustArt() {
  const W = 256, H = 200, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#b9783e'); s.addColorStop(.55, '#ecc487'); s.addColorStop(1, '#f6e2b8'); g.fillStyle = s; g.fillRect(0, 0, W, H); const u = g.createRadialGradient(182, 50, 4, 182, 50, 74); u.addColorStop(0, '#fffbe6'); u.addColorStop(.3, '#ffe9ae'); u.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = u; g.fillRect(0, 0, W, H);
  const haze = (y, a, k = 1) => { for (let i = 0; i < 7; i++) { g.save(); g.translate(i * 44 - 6 + k * 13, y + sin(i * 3 + k) * 9); g.scale(1.6, .4); const q = g.createRadialGradient(0, 0, 0, 0, 0, 52); q.addColorStop(0, `rgba(255,240,206,${a})`); q.addColorStop(1, 'rgba(255,240,206,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.fill(); g.restore(); } };
  g.fillStyle = '#c08a4e'; for (const [x, h] of [[70, 58], [122, 36]]) { g.beginPath(); g.moveTo(x - h * 1.1, 112); g.lineTo(x, 112 - h); g.lineTo(x + h * 1.1, 112); g.fill(); } haze(108, .6, 1);
  for (const [y, h, col, k] of [[114, 16, '#c7945a', 0], [136, 22, '#a8713c', 2], [164, 24, '#7a4c26', 4]]) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, y + sin(x / 41 + k) * h * .6 + Math.abs(sin(x / 67 + k * 2)) * -h * .5); g.lineTo(W, H); g.fillStyle = col; g.fill(); haze(y + 14, k > 3 ? .25 : .55, k); }
  g.strokeStyle = g.fillStyle = '#3f2814'; g.lineCap = 'round'; for (const [x, y, h, b] of [[52, 176, 104, 14], [214, 166, 74, -10]]) { g.lineWidth = h * .07; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + b * .2, y - h * .6, x + b, y - h); g.stroke(); for (let i = 0; i < 9; i++) { const a = -2.9 + i * .34 + .25, L = h * .5; g.lineWidth = h * .055; g.beginPath(); g.moveTo(x + b, y - h); g.quadraticCurveTo(x + b + cos(a) * L * .7, y - h + sin(a) * L * .75 - 5, x + b + cos(a) * L + 6, y - h + sin(a) * L * .4 + L * .42); g.stroke(); } }
  g.strokeStyle = 'rgba(255,246,220,.7)'; for (let i = 0; i < 20; i++) { const x = (i * 71) % W, y = 14 + (i * 37) % (H - 30); g.lineWidth = 1 + i % 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, y - 6, x + 40 + i % 4 * 8, y + 1); g.stroke(); } return c.toDataURL('image/jpeg', .9);
}

// ---------- The pictures on the buttons ----------
export function art30({ S, gl, r, scene, cam, puffs, out }) {
  const paint = (name, obj, dist, back, front, fov = 24) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = S; cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0); scene.add(obj); r.render(scene, cam); scene.remove(obj); back?.(g); g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.drawImage(gl, 0, 0); g.restore(); front?.(g); out(name, c.toDataURL('image/png')); };
  // the falcon before the disc of the sun
  { const g = falcon30(1.35), G = new THREE.Group(); flap(g, .5); g.rotation.set(.55, .5, .18, 'YXZ'); G.add(g); G.position.set(.02, -.04, 0);
    paint('radar', G, 5.2, q => { const s = q.createRadialGradient(128, 112, 20, 128, 112, 120); s.addColorStop(0, '#fff3b8'); s.addColorStop(.55, '#ffc23e'); s.addColorStop(.68, '#f07a22'); s.addColorStop(.7, 'rgba(255,170,60,.45)'); s.addColorStop(1, 'rgba(255,170,60,0)'); q.fillStyle = s; q.fillRect(0, 0, S, S); q.globalAlpha = .3; q.fillStyle = '#fff2c0'; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; q.beginPath(); q.moveTo(128 + cos(a) * 84, 112 + sin(a) * 84); q.arc(128, 112, 170, a, a + .13); q.fill(); } q.globalAlpha = 1; }); }
  // the great crossbow, and its bolt on fire
  { const k = rigged(lean(() => ballista(ROM), .7))(1), l = k.userData.l, G = new THREE.Group(); l.slack.visible = false; l.bolt.visible = false; k.traverse(o => { o.castShadow = false; }); const b = new THREE.Box3().setFromObject(k), m = b.getCenter(V(0, 0, 0)), z = b.getSize(V(0, 0, 0)), s = 1.66 / Math.max(z.y, z.x, z.z); k.position.copy(m).multiplyScalar(-1); const H = new THREE.Group(); H.add(k); H.scale.setScalar(s); H.rotation.set(.32, .72, 0, 'XYZ'); H.position.set(-.12, -.16, 0); G.add(H); const f = shot30(); f.scale.setScalar(.6); f.position.set(.42, .52, .5); f.lookAt(1.6, 1.15, 1.4); G.add(f);
    paint('missile', G, 5, q => { const s = q.createLinearGradient(0, 160, 0, 256); s.addColorStop(0, 'rgba(60,24,12,0)'); s.addColorStop(1, 'rgba(60,24,10,.7)'); q.fillStyle = s; q.fillRect(0, 0, S, S); }, q => { puffs(q, [[222, 26, 26, '#fffbe0', '#ff9a2a', .85], [232, 20, 15, '#fff6c8', '#ff6a1a', .9], [206, 40, 14, '#ffd98a', '#d8481a', .6]]); }); }
  // a wall of sand coming over the palms
  { const G = new THREE.Group(), p = pyramid(6, 4, { cap: .3, courses: 14 }).mesh(false), a = lean(() => palm(4, .7), .8).mesh(false), b = a.clone(); p.scale.setScalar(.235); p.position.set(.16, -.5, -.6); p.rotation.y = .62; a.scale.setScalar(.33); a.position.set(-.42, -.62, .2); a.rotation.y = 2.6; b.scale.setScalar(.2); b.position.set(.6, -.56, .25); b.rotation.y = .4; G.add(p, a, b);
    paint('smoke', G, 3.6, q => { const s = q.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, '#a8622c'); s.addColorStop(.5, '#e0a254'); s.addColorStop(1, '#f3cf8c'); q.fillStyle = s; q.fillRect(0, 0, S, S); puffs(q, [[24, 70, 62], [92, 26, 58], [170, 22, 60], [238, 60, 62], [30, 150, 50], [236, 150, 50]].map(z => [...z, '#eebd74', '#9a5424', .85])); }, q => { puffs(q, [[14, 226, 46], [74, 246, 40], [136, 250, 34], [196, 246, 42], [246, 222, 46]].map(z => [...z, '#fff0cc', '#d39a52', .95])); q.strokeStyle = 'rgba(255,240,205,.8)'; q.lineCap = 'round'; for (let i = 0; i < 12; i++) { const y = 20 + i * 18, x = (i * 67) % 170, w = 30 + (i * 29) % 60; q.lineWidth = 1.5 + i % 3; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + w * .5, y - 7, x + w, y + 2); q.stroke(); } }); }
}
