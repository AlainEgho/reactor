// The three special weapons as you see them: the sweep of the radar, the missile and the smoke. What they do is in engine.js.
// At Waterloo they are a spyglass and one of Congreve's rockets, which the British really fired there.
import * as THREE from 'three';
import { WW2, CLANS, NILE, MARS, OWN, of } from './era.js';
import { WEAPON97, ICON97, shot97, hawk, art97 } from './specials97.js';
import { WEAPON30, ICON30, shot30, falcon30, sandstorm, art30, dustArt } from './specials30.js';
import { WEAPON21, ICON21, shot21, tail21, probe21, art21, dustArt21, slimeArt } from './specials21.js';
import { strike as burst21 } from './sides21.js';
import { blast } from './boom.js';
import { wreck } from './battle44.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const WEAPON = OWN ? of({ 1297: WEAPON97, 30: WEAPON30, 2150: WEAPON21 }) : WW2 ? { radar: 'Radar', missile: 'Tomahawk', smoke: 'Smoke' } : { radar: 'Spyglass', missile: 'Rocket', smoke: 'Smoke' };
export const ICON = OWN ? of({ 1297: ICON97, 30: ICON30, 2150: ICON21 }) : {
  radar: WW2 ? '<path d="M12 12 18.4 5.6M12 3a9 9 0 1 0 9 9M12 7.5a4.5 4.5 0 1 0 4.5 4.5"/><circle cx="12" cy="12" r="1"/>' : '<path d="m3.5 15.5 3 4 5-3.4-3.2-4.3zM8.3 11.8l3.2 4.3 5-3.5-2.8-3.7zM13.7 8.9l2.8 3.7 4.2-3-2.2-3z"/>',
  missile: WW2 ? '<path d="M20.5 3.5c-3.5 0-6 1.2-8 3.2L6 13.2l4.8 4.8 6.5-6.5c2-2 3.2-4.5 3.2-8zM8.5 10.7 4.5 11l-1.5 3 3 -.8M13.3 15.5 13 19.5l-3 1.5.8-3M6.5 17.5l-2.5 2.5"/>' : '<path d="M20.5 3.5c-3 0-4.7.8-6 2.1l-3 3 3.9 3.9 3-3c1.3-1.3 2.1-3 2.1-6zM13.4 10.6 3.5 20.5M7.5 12.5l-2.5.5M11.5 16.5l-.5 2.5"/>',
  smoke: '<path d="M7 18.5a4 4 0 0 1-.6-7.950A5.5 5.5 0 0 1 17 9.3a4.6 4.6 0 0 1 .5 9.2zM8.5 15c1.5-1.3 3-1.3 4 0s2.3 1.2 3.5 0"/>',
};

const SCAN = { transparent: true, depthWrite: false,
  vertexShader: '#include <hills>\nvarying vec2 w; void main(){ vec4 p = lift(modelMatrix * vec4(position, 1.)); w = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec2 w; uniform float u, glass, side, hit; uniform vec2 goal; void main(){
    float edge = 1. - smoothstep(4.8, 5.4, max(abs(w.x), abs(w.y))), fade = smoothstep(0., .08, u) * smoothstep(1., .86, u), d = length(w - goal);
    if (glass > .5) { float R = mix(5., .82, smoothstep(0., .62, u)), rim = smoothstep(.075, .03, abs(d - R)); gl_FragColor = vec4(mix(vec3(.03,.02,.01), vec3(1.,.74,.32), rim), fade * edge * max(rim, smoothstep(R, R + .06, d) * .62)); return; }
    vec2 v = w - vec2(0., side * 5.3); float r = length(v), a = atan(v.x, -side * v.y), beam = mix(-1.5, 1.5, clamp(u / .62, 0., 1.)), back = beam - a;
    float trail = step(0., back) * exp(-back * 2.6) * step(u, .8) + smoothstep(.035, 0., abs(back) * r * .4) * .9, rings = smoothstep(.05, .015, abs(mod(r + 1., 2.) - 1.)) * .3;
    float q = max(0., u - hit) / max(.001, 1. - hit), blip = step(hit, u) * (smoothstep(.07, .02, abs(d - mix(1.7, .5, min(1., q * 2.6)))) * 1.3 + smoothstep(.55, .1, d) * .55 * (.6 + .4 * sin(q * 40.)));
    gl_FragColor = vec4(vec3(${MARS ? '.30, .86, 1.' : '.32, 1., .48'}) * 1.25, fade * edge * clamp(trail * .5 + rings + blip, 0., .95)); }` };
// The beam goes once over the whole field and stays on the one it was looking for.
export async function scan({ stage, world, sound }, p, side) {
  if (stage.calm) return stage.wait(.3); sound.play('radar'); const a = Math.atan2(p.x, -side * (p.z - side * 5.3)), m = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 10.8, 90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...SCAN, uniforms: { u: { value: 0 }, glass: { value: WW2 || MARS ? 0 : 1 }, side: { value: side }, goal: { value: new THREE.Vector2(p.x, p.z) }, hit: { value: (a + 1.5) / 3 * .62 } } }));
  m.position.y = .035; m.renderOrder = 4; world.scene.add(m); if (MARS) probe21({ stage, world, sound }, p, side); else if (OWN) hawk({ stage, world, sound }, p, side, NILE ? falcon30 : undefined); await stage.tween(2, t => { m.material.uniforms.u.value = t; }, t => t); world.scene.remove(m); m.geometry.dispose(); m.material.dispose();
}

let made; function body(side = 1) { // nose to +z
  if (OWN) return of({ 1297: shot97, 30: shot30, 2150: () => shot21(side) })(); if (made) return made.clone(); const g = new THREE.Group(), mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .25, ...o }), add = (geo, m, ...p) => { const q = new THREE.Mesh(geo, m); q.position.set(...p); q.castShadow = true; g.add(q); return q; }, tube = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 18).rotateX(Math.PI / 2);
  if (WW2) { const w = mat('#dfe3e4'), d = mat('#3d4348'); add(tube(.085, .085, .92), w, 0, 0, 0); add(new THREE.SphereGeometry(.085, 18, 12).scale(1, 1, 1.9), w, 0, 0, .46); add(tube(.088, .088, .05), mat('#b3262a'), 0, 0, .3); add(new THREE.BoxGeometry(.82, .014, .13), d, 0, 0, -.02); for (const r of [0, 1]) add(new THREE.BoxGeometry(.4, .014, .12), d, 0, 0, -.42).rotation.z = r * Math.PI / 2 + Math.PI / 4; add(tube(.06, .075, .07), mat('#15181a'), 0, 0, -.49); }
  else { const iron = mat('#4a4642', { metalness: .6 }), wood = mat('#a77a45', { metalness: 0, roughness: .9 }); add(tube(.075, .075, .46), iron, 0, 0, .3); add(new THREE.ConeGeometry(.075, .2, 18).rotateX(Math.PI / 2), iron, 0, 0, .63); add(new THREE.BoxGeometry(.028, .028, 1.5), wood, 0, -.085, -.35); }
  return (made = g).clone();
}
// It comes in low from its own side, climbs, and drops on the target. m: the piece that is hit.
export async function strike({ stage, world, sound }, m, side, kind) {
  const c = { stage, world, sound }, p = m.position.clone(); if (stage.calm) { m.visible = false; return stage.wait(.3); }
  const r = body(side), T21 = MARS && tail21(side), a = V(p.x * .45 + (p.x > 0 ? -1.6 : 1.6), 1.3, side * 9.6), b = V(p.x * .8, WW2 ? 4.4 : 5, p.z + side * 2.6), z = p.clone().setY(.25), path = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, .5).setY(WW2 ? 2.4 : 3.4), b, z]), T = 1.65; world.scene.add(r); sound.play('missile', side); let last = 0;
  await stage.tween(T, t => {
    const u = Math.min(1, t * .8 + t * t * .2); path.getPoint(u, r.position); r.lookAt(path.getPoint(Math.min(1, u + .01)).addScaledVector(path.getTangent(u), .2)); if (CLANS) r.rotateX(t * 17); else if (!WW2 && !NILE) r.rotateZ(t * (MARS ? 14 : 26));
    const tail = r.position.clone().addScaledVector(path.getTangent(u), -.62); if (t - last > .011) { last = t; world.puff(tail, { size: .2 + Math.random() * .1, alpha: .7, rise: .12, life: 1.5, color: '#dcd8d0', wide: .03 }); world.puff(tail, { size: .15, alpha: .9, rise: 0, life: .16, color: T21 ? T21[1] : '#ffb04a', wide: .01 }); world.burst(tail, T21 || ['#fff2c0', '#ffb347', '#ff7a2a'], T21 ? 4 : 2, .22, 1); if (OWN && !MARS) for (let i = 0; i < 3; i++) world.puff(r.position.clone().addScaledVector(path.getTangent(u), -.12 * i - .1), { size: .3 - i * .05, alpha: .85, rise: .1, life: .22 + i * .08, color: ['#ffd36a', '#ff8a2a', '#e2511a'][i], wide: .02 }); }
  }, t => t);
  world.scene.remove(r); stage.jolt = Math.max(stage.jolt, 2); if (WW2) { blast(c, p, .75, { quiet: true }); await wreck({ ...c, m, away: V(0, 0, -side), kind }); } else { if (MARS) { sound.play('boom', 1); burst21(c, p, 1.05, side); } else blast(c, p, .95); m.visible = false; await stage.wait(.8); }
  for (let i = 0; i < 14; i++) world.puff(p.clone().add(V((i % 4 - 1.5) * .14, .1 + i * .07, (i % 3 - 1) * .14)), { size: .55, alpha: .6, rise: .7, life: 3.2, color: i % 2 ? '#4b433d' : '#5e554d', wide: .1 });
}
// A thick white bank over all of these places; while nobody can see anything, change() moves people about.
export async function screen({ stage, world, sound }, places, change) {
  if (NILE) return sandstorm({ stage, world, sound }, places, change); if (MARS) return sandstorm({ stage, world, sound }, places, change, ['#c9704a', '#a34e30', '#e6a07a', '#f3b48c', '#b4532f']);
  if (stage.calm) { change(); return stage.wait(.3); } sound.play('smoke'); const cloud = (n, life) => { for (const p of places) for (let i = 0; i < n; i++) { const q = i * 2.4 + p.x, r = .5 * Math.sqrt((i + .5) / n); world.puff(p.clone().add(V(Math.cos(q) * r, .12 + (i % 5) * .24, Math.sin(q) * r)), { size: .95, alpha: .95, rise: .1 + (i % 3) * .05, life: life + (i % 4) * .2, color: i % 3 ? '#eceae4' : '#d5d3ce', wide: .06 }); } };
  cloud(7, 1.8); await stage.wait(.28); cloud(9, 2.1); await stage.wait(.4); cloud(8, 2); change(); await stage.wait(1.25);
}
// In the mist a man goes unseen: a few wisps, one of them where he went and the others anywhere.
export async function drift({ stage, world, sound }, places) { if (stage.calm) return stage.wait(.2); sound.play('drift'); for (const p of places) for (let i = 0; i < 6; i++) world.puff(p.clone().add(V((i % 3 - 1) * .24, .15 + i * .13, (i % 2 - .5) * .4)), { size: .8, alpha: .75, rise: .12, life: 1.9, color: '#c9ced4', wide: .1 }); await stage.wait(.75); }

// ---------- The pictures on the buttons ----------
// Painted once at the start: the real models under studio light, with fire and smoke put in by brush. Each has a clear background; the colour behind it is the button's own.
const TAU = Math.PI * 2;
function puffs(g, list) { for (const [x, y, r, light = '#ffffff', dark = '#b4bcc4', a = 1] of list) { g.globalAlpha = a; const q = g.createRadialGradient(x - r * .3, y - r * .38, r * .05, x, y, r); q.addColorStop(0, light); q.addColorStop(.5, dark); q.addColorStop(.72, dark + 'b0'); q.addColorStop(1, 'rgba(120,130,140,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.globalAlpha = 1; }
function scope(g) { // a round green screen in a steel frame; the sweep over it is drawn by the page, so that it can turn
  const c = 128, m = g.createConicGradient(.6, c, c); ['#f4f6f7', '#7f8a92', '#d9dfe3', '#59636b', '#eef1f3', '#8b969e', '#c8d0d5', '#4e5860', '#f4f6f7'].forEach((k, i) => m.addColorStop(i / 8, k)); const disc = (r, f) => { g.beginPath(); g.arc(c, c, r, 0, TAU); g.fillStyle = f; g.fill(); };
  disc(124, '#14181b'); disc(121, m); disc(103, '#0b0f10'); const s = g.createRadialGradient(c, c - 10, 6, c, c, 98); s.addColorStop(0, '#1d7a3c'); s.addColorStop(.6, '#0c4522'); s.addColorStop(1, '#03180b'); disc(98, s);
  g.strokeStyle = 'rgba(140,255,170,.55)'; g.lineWidth = 2.5; for (const r of [32, 64, 95]) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(c - 96, c); g.lineTo(c + 96, c); g.moveTo(c, c - 96); g.lineTo(c, c + 96); g.stroke();
  for (const [x, y, r] of [[172, 84, 11], [90, 74, 7], [78, 160, 8]]) { const q = g.createRadialGradient(x, y, 0, x, y, r * 2.4); q.addColorStop(0, '#fbfff2'); q.addColorStop(.3, '#a9ff9e'); q.addColorStop(1, 'rgba(80,255,120,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill(); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5, x = c + Math.cos(a) * 112, y = c + Math.sin(a) * 112; g.fillStyle = '#3c454c'; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill(); g.fillStyle = '#e6ebee'; g.beginPath(); g.arc(x - 1.2, y - 1.4, 3.6, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(100, 72, 54, 26, -.55, 0, TAU); g.fill();
}
// The weather on a small picture: a wood that sinks into the mist, and a wheel track full of rain.
function weatherArt(kind) {
  if (NILE && kind === 'mist') return dustArt(); if (MARS) return kind === 'mist' ? dustArt21() : slimeArt();
  const W = 256, H = 200, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const sky = g.createLinearGradient(0, 0, 0, H), rnd = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); }, fill = f => { g.fillStyle = f; g.fill(); };
  if (kind === 'mist') {
    sky.addColorStop(0, '#8fa9bf'); sky.addColorStop(.6, '#dfe7ea'); sky.addColorStop(1, '#f3f1e6'); g.fillStyle = sky; g.fillRect(0, 0, W, H); const s = g.createRadialGradient(178, 52, 4, 178, 52, 62); s.addColorStop(0, '#fffdf0'); s.addColorStop(.32, '#fff2c4'); s.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    [['#93a7b2', 96, 34, 9], ['#5f7884', 122, 52, 7], ['#2c444e', 158, 78, 5]].forEach(([col, y, h, n], l) => { g.beginPath(); g.moveTo(0, H); g.lineTo(0, y); for (let i = 0; i <= n; i++) { const x = (i + .5 * (l % 2)) * W / n, k = h * (.7 + rnd(i + l * 9) * .5), w = h * .3; g.lineTo(x - w, y); for (let j = 0; j < 4; j++) { g.lineTo(x - w * (1 - j * .24) * .62, y - k * (j + 1) / 4.4); g.lineTo(x - w * (1 - (j + 1) * .24) * 1.1, y - k * (j + 1) / 4.4); } g.lineTo(x, y - k); for (let j = 3; j >= 0; j--) { g.lineTo(x + w * (1 - (j + 1) * .24) * 1.1, y - k * (j + 1) / 4.4); g.lineTo(x + w * (1 - j * .24) * .62, y - k * (j + 1) / 4.4); } g.lineTo(x + w, y); } g.lineTo(W, y); g.lineTo(W, H); fill(col);
      for (let i = 0; i < 9; i++) { const x = rnd(i + l * 31) * W, r = 46 + rnd(i * 3 + l) * 34, yy = y + 6 + rnd(i * 7 + l) * 16, q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(x, yy); g.scale(1.5, .34); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); } });
  } else {
    sky.addColorStop(0, '#39434f'); sky.addColorStop(.42, '#8794a0'); g.fillStyle = sky; g.fillRect(0, 0, W, H); puffs(g, [[40, 22, 48], [104, 12, 54], [170, 20, 56], [228, 14, 46]].map(q => [...q, '#7e8995', '#48525e']));
    const m = g.createLinearGradient(0, 78, 0, H); m.addColorStop(0, '#7a5534'); m.addColorStop(1, '#3a2414'); g.beginPath(); g.moveTo(0, 88); g.quadraticCurveTo(70, 70, 140, 82); g.quadraticCurveTo(200, 92, W, 76); g.lineTo(W, H); g.lineTo(0, H); fill(m);
    for (const [a, b] of [[112, 28], [150, 176]]) { const n = 13; for (let i = 0; i < n; i++) { const t = (i / n) ** 1.5, u = ((i + .72) / n) ** 1.5, x = a + (b - a) * t, x2 = a + (b - a) * u, y = 84 + 116 * t, y2 = 84 + 116 * u, w = 4 + 25 * t, w2 = 4 + 25 * u; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x2 + w2, y2); g.lineTo(x2 - w2, y2); fill('#21130a'); g.beginPath(); g.moveTo(x2 - w2, y2); g.lineTo(x2 + w2, y2); g.lineWidth = 1 + 3 * t; g.strokeStyle = '#a87a4d'; g.stroke(); } }
    for (const [x, y, a, b] of [[104, 156, 44, 15], [222, 134, 32, 9]]) { const q = g.createLinearGradient(0, y - b, 0, y + b); q.addColorStop(0, '#dfeaf2'); q.addColorStop(1, '#6d8698'); g.beginPath(); g.ellipse(x, y, a + 4, b + 3, 0, 0, TAU); fill('#1f1209'); g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); fill(q); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x - a * .2, y, a * .38, b * .4, 0, 0, TAU); g.stroke(); }
    g.strokeStyle = 'rgba(225,238,250,.75)'; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = rnd(i) * W, y = rnd(i + 50) * H * .92, l = 13 + rnd(i + 90) * 14; g.lineWidth = 1.4 + rnd(i + 7) * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * .22, y + l); g.stroke(); }
  }
  return c.toDataURL('image/jpeg', .9);
}
export function weaponArt() {
  const done = {}, S = 256, gl = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(S, S, false); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20), key = new THREE.DirectionalLight('#fff3e0', 3.6), rim = new THREE.DirectionalLight('#ffb070', 2.6), cool = new THREE.DirectionalLight('#9fc4ff', 1.6); key.position.set(-1.5, 4, 4); rim.position.set(-3, -2, -1); cool.position.set(4, 1, -2); scene.add(key, rim, cool, new THREE.HemisphereLight('#eef4ff', '#6b5a4a', 1.5));
  if (OWN) { of({ 1297: art97, 30: art30, 2150: art21 })({ S, gl, r, scene, cam, puffs, out: (k, v) => { done[k] = v; } }); for (const k of ['mist', 'mud']) done[k] = weatherArt(k); r.dispose(); r.forceContextLoss(); return done; }
  const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .45, metalness: .2, ...o }), out = {}, part = (G, geo, m, y, x = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); G.add(q); return q; };
  const paint = (name, obj, dist, back, front) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = S; if (obj) { cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0); scene.add(obj); r.render(scene, cam); scene.remove(obj); } back?.(g); if (obj) { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.drawImage(gl, 0, 0); g.restore(); } front?.(g); out[name] = c.toDataURL('image/png'); };
  // the missile, on its way up to the right with a tail of fire
  const m = new THREE.Group(), b = body(); m.add(b); b.position.z = WW2 ? .02 : -.05; m.lookAt(1, .92, .62); if (!WW2) b.scale.setScalar(.8); m.position.set(.1, .1, 0); m.rotateZ(.5);
  paint('missile', m, WW2 ? 3.3 : 3.5, g => { const p = []; for (let i = 0; i < 26; i++) { const t = i / 25, k = Math.sin(i * 2.7); p.push([96 - t * 92 + k * 16 * t, 158 + t * 88 + Math.cos(i * 1.9) * 15 * t, 13 + t * 32, t < .2 ? '#fff0c0' : '#ffffff', t < .3 ? '#ff9a3a' : '#c9ccd0', .9]); } puffs(g, p.reverse()); puffs(g, [[80, 172, 30, '#ffe9a0', '#ff7a1a'], [90, 161, 20, '#ffffff', '#ffd45a']]); });
  if (WW2) paint('radar', null, 1, scope);
  else { // a brass spyglass, pulled out
    const G = new THREE.Group(), brass = mat('#d9a441', { metalness: .55, roughness: .28 }), hide = mat('#6b3420', { roughness: .8, metalness: 0 }), t = (a, c, h) => new THREE.CylinderGeometry(a, c, h, 32); part(G, t(.17, .15, .52), hide, .36); part(G, t(.185, .185, .09), brass, .64); part(G, t(.16, .16, .05), brass, .09); part(G, t(.12, .12, .34), brass, -.08); part(G, t(.13, .13, .045), brass, -.25); part(G, t(.09, .09, .32), brass, -.4); part(G, t(.115, .1, .08), brass, -.58); part(G, t(.155, .155, .012), mat('#bfe6ff', { emissive: '#4a8fc0', emissiveIntensity: .7, roughness: .1 }), .687); G.rotation.set(.62, 0, -.78); paint('radar', G, 3.35);
  }
  // a smoke canister standing in its own cloud
  const G = new THREE.Group(), olive = mat(WW2 ? '#66763a' : '#5b3d26'), steel = mat('#c4ccd2', { metalness: .6, roughness: .3 }), t = (a, c, h) => new THREE.CylinderGeometry(a, c, h, 32); part(G, t(.27, .27, .72), olive, -.08); for (const y of [.27, -.43]) part(G, t(.285, .285, .05), WW2 ? steel : mat('#2f2a26'), y); part(G, t(.273, .273, .13), mat('#ffd23a', { emissive: '#7a5200', emissiveIntensity: .35 }), .02); part(G, t(.1, .13, .15), steel, .37); const lever = part(G, new THREE.BoxGeometry(.075, .5, .03), steel, .2, .29); lever.rotation.z = .12; const ring = part(G, new THREE.TorusGeometry(.085, .017, 10, 26), steel, .42, -.2); ring.rotation.y = .4; G.rotation.set(.22, -.35, -.2); G.position.set(0, -.04, 0);
  paint('smoke', G, 2.95, g => puffs(g, [[48, 120, 50], [206, 112, 54], [84, 60, 48], [170, 52, 56], [126, 34, 40], [30, 176, 44], [226, 172, 44]].map(q => [...q, '#ffffff', '#dde2e6'])), g => puffs(g, [[34, 214, 46], [86, 226, 42], [140, 232, 40], [190, 222, 46], [230, 206, 38], [150, 44, 30], [124, 58, 22]].map(q => [...q, '#ffffff', '#e8ecef', .96])));
  for (const k of ['mist', 'mud']) out[k] = weatherArt(k); r.dispose(); r.forceContextLoss(); return out;
}
