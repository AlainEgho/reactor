// The dragon of Emberhold: it circles the broken islands, dives beneath them, and now and then lights up the sky.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { canvasTexture } from './board.js';

const RINGS = 72, SIDES = 14, LEN = 12.5, sin = Math.sin, cos = Math.cos, smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const GIRTH = [[0, .3], [.06, .27], [.14, .3], [.22, .55], [.32, .72], [.42, .6], [.5, .42], [.7, .22], [.9, .1], [1, .02]];
const girth = u => { for (let i = 1; i < GIRTH.length; i++) if (u <= GIRTH[i][0]) { const [a, p] = GIRTH[i - 1], [b, q] = GIRTH[i]; return p + (q - p) * smooth((u - a) / (b - a)); } return .02; };

function hide() {
  return canvasTexture(512, (g, s) => {
    g.fillStyle = '#5a0f12'; g.fillRect(0, 0, s, s); const n = 14, u = s / n;
    for (let row = -1; row <= n * 2; row++) for (let i = -1; i <= n; i++) { const x = (i + (row % 2 ? .5 : 0)) * u + u / 2, y = row * u / 2, back = Math.abs(x / s - .5) * 2, q = g.createRadialGradient(x, y - u * .1, 1, x, y, u * .62); q.addColorStop(0, back > .72 ? '#5e1420' : '#e2452a'); q.addColorStop(.7, back > .72 ? '#33101c' : '#9c1d1a'); q.addColorStop(1, '#2a070b'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y - u * .52); g.quadraticCurveTo(x + u * .56, y - u * .1, x, y + u * .56); g.quadraticCurveTo(x - u * .56, y - u * .1, x, y - u * .52); g.fill(); }
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#f6c66a' : '#dd9a3f'; g.beginPath(); g.roundRect(s * .36, i * u + 2, s * .28, u - 4, 8); g.fill(); }
  });
}
function headKit() {
  const k = new Kit(), skin = '#b8281e', dark = '#4a1018', gold = '#f0b64c', bone = '#f3e6c2';
  k.ball('glaze', skin, [0, .1, .05], .42, [1, .82, 1.15]); k.tube('glaze', skin, [[0, .14, .25], [0, .12, .7], [0, .03, 1.15]], .32, { taper: .6, sides: 14 }); k.ball('glaze', skin, [0, .06, 1.16], .2, [1.15, .72, .9]); for (let i = 0; i < 5; i++) k.add('cloth', new THREE.ConeGeometry(.06, .26 - i * .03, 5), gold, { p: [0, .48 - i * .055, .0 + i * .2], r: [-.7, 0, 0] });
  for (const s of [-1, 1]) {
    k.tube('glaze', dark, [[s * .12, .36, .72], [s * .3, .42, .42], [s * .42, .32, .1]], .085, { taper: .6, sides: 8 }); k.ball('cloth', '#140607', [s * .27, .25, .46], .12, [.8, .8, 1.1]); k.ball('glow', '#ffd23c', [s * .31, .26, .5], .085, [.7, .8, 1], { g: 1 }); k.ball('glow', '#ff7a24', [s * .1, .13, 1.3], .035, 1, { g: .8 });
    k.tube('cloth', bone, [[s * .24, .38, .0], [s * .46, .72, -.3], [s * .56, .86, -.85], [s * .46, 1.16, -1.25]], .11, { taper: .1, sides: 9, len: 28 }); k.tube('cloth', bone, [[s * .36, .12, .0], [s * .62, .16, -.3], [s * .72, .32, -.7]], .075, { taper: .1, sides: 8 }); k.tube('cloth', bone, [[s * .3, -.08, .1], [s * .48, -.14, -.15], [s * .56, -.1, -.42]], .055, { taper: .1, sides: 7 });
    for (let i = 0; i < 6; i++) k.add('cloth', new THREE.ConeGeometry(i ? .028 : .045, i ? .16 : .28, 6), bone, { p: [s * (.13 + i * .025), -.1, 1.2 - i * .14], r: [Math.PI, 0, 0] });
  }
  k.limb('jaw', [0, -.06, .15]); k.tube('glaze', '#e0923c', [[0, -.12, .1], [0, -.2, .6], [0, -.2, 1.08]], .21, { taper: .55, sides: 12 }); k.ball('glow', '#ff8a2c', [0, -.06, .5], .13, [1, .4, 2], { g: .8 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.add('cloth', new THREE.ConeGeometry(.026, .15, 6), bone, { p: [s * (.1 + i * .022), -.05, 1.08 - i * .14] }); k.limb();
  return k;
}
function skinOf(points, bones, w = .055) { // one panel of a wing: skin between bony fingers
  const s = new THREE.Shape(); s.moveTo(...points[0]); for (let i = 1; i < points.length; i++) { const p = points[i]; if (p.length === 4) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(...p); }
  const k = new Kit(); k.add('flag', new THREE.ShapeGeometry(s, 10).rotateX(Math.PI / 2).toNonIndexed(), '#a3301c', { paint: (x, y, z, c) => c.lerp(new THREE.Color('#2f0a1c'), Math.max(0, Math.min(1, .2 - z * .42))) }); for (const [a, b] of bones) k.tube('glaze', '#4a1018', [[a[0], 0, a[1]], [(a[0] + b[0]) / 2, .06, (a[1] + b[1]) / 2 + .05], [b[0], 0, b[1]]], w, { taper: .35, sides: 7 });
  return k;
}
export class Dragon {
  constructor(world) {
    this.world = world; this.a = 3.6; this.t = 0; this.breath = 0; this.wait = 9; this.close = this.near = 0;
    const n = (RINGS + 1) * (SIDES + 1), geo = this.geo = new THREE.BufferGeometry(), uv = new Float32Array(n * 2), idx = []; this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SIDES; j++) { uv.set([j / SIDES, i / RINGS * 6], (i * (SIDES + 1) + j) * 2); if (i < RINGS && j < SIDES) { const q = i * (SIDES + 1) + j; idx.push(q, q + SIDES + 1, q + 1, q + 1, q + SIDES + 1, q + SIDES + 2); } }
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const map = hide(); map.wrapS = map.wrapT = THREE.RepeatWrapping; const body = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .5, clearcoat: .35, clearcoatRoughness: .4 })); body.frustumCulled = false; const g = this.group = new THREE.Group(); g.add(body); world.scene.add(g);
    this.spikes = new THREE.InstancedMesh(new THREE.ConeGeometry(.1, .5, 5).translate(0, .2, 0), new THREE.MeshStandardMaterial({ color: '#f0b64c', roughness: .5 }), 34); this.spikes.frustumCulled = false; g.add(this.spikes);
    const put = kit => { const { body: b, limbs } = kit.rig(), m = new THREE.Mesh(b.geometry, b.materials); m.frustumCulled = false; for (const l of limbs) { const c = new THREE.Mesh(l.geometry, l.materials); c.position.set(...l.p); m.add(c); m.userData[l.tag] = c; } return m; };
    this.head = put(headKit()); this.head.scale.setScalar(1.15); g.add(this.head);
    // wings: an inner panel hinged at the shoulder and an outer one hinged at the wrist
    const inner = skinOf([[0, .1], [2.5, .55], [2.5, -1.6], [0, -2.0, 1.2, -1.2]], [[[0, .05], [2.5, .55]], [[2.5, .5], [2.45, -1.6]]], .11).build(), outer = skinOf([[0, 0], [3.1, -.7], [2.3, -1.75, 2.25, -1.0], [1.2, -2.3, 1.45, -1.45], [0, -2.15, .5, -1.6]], [[[0, 0], [3.1, -.7]], [[0, 0], [2.3, -1.75]], [[0, 0], [1.2, -2.3]]], .075).build();
    const two = l => l.map(m => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.side = THREE.DoubleSide; return c; }), im = two(inner.materials), om = two(outer.materials); this.wings = [-1, 1].map(s => { const root = new THREE.Group(), hinge = new THREE.Group(), tip = new THREE.Group(); root.add(hinge); hinge.add(new THREE.Mesh(inner.geometry, im), tip); tip.position.set(2.5, 0, .55); tip.add(new THREE.Mesh(outer.geometry, om)); hinge.traverse(m => { m.frustumCulled = false; }); root.scale.x = s; hinge.position.set(.35, .3, 0); g.add(root); return { root, hinge, tip }; });
    // legs folded against the belly
    const leg = new Kit(); for (const s of [-1, 1]) { leg.tube('glaze', '#9c1d1a', [[s * .42, -.05, .1], [s * .68, -.42, -.15], [s * .55, -.6, .28]], .2, { taper: .5, sides: 9 }); for (const q of [-.12, 0, .12]) leg.tube('cloth', '#f3e6c2', [[s * .55 + q, -.62, .3], [s * .55 + q * 1.3, -.66, .5], [s * .55 + q * 1.4, -.82, .58]], .05, { taper: .15, sides: 6, len: 8 }); } const L = leg.build(); this.legs = [.27, .42].map(u => { const m = new THREE.Mesh(L.geometry, L.materials); m.frustumCulled = false; m.userData.u = u; g.add(m); return m; });
    // the fire itself: a cone of light from the jaws
    const fire = new THREE.ConeGeometry(1.5, 8, 22, 14, true).rotateX(-Math.PI / 2).translate(0, 0, 4); this.fire = new THREE.Mesh(fire, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } },
      vertexShader: 'uniform float t, k; varying float d; varying vec3 q; void main(){ vec3 p = position; d = clamp(p.z / 8., 0., 1.); p.xy *= .12 + d * k; p.x += sin(p.z * 2.2 - t * 17.) * d * .4; p.y += cos(p.z * 1.8 - t * 14.) * d * .4 + d * d * .8; p.z *= k; q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
      fragmentShader: 'uniform float t, k; varying float d; varying vec3 q; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); } void main(){ float a = atan(q.y, q.x), v = n(vec2(a * 2.4, q.z * .9 - t * 13.)) * .6 + n(vec2(a * 5., q.z * 2. - t * 21.)) * .4, e = smoothstep(.25 + d * .3, .85, v + (1. - d) * .35); gl_FragColor = vec4(mix(vec3(3., 1.9, .7), vec3(1.8, .32, .05), smoothstep(.05, .7, d)) * e * k, e * smoothstep(1., .6, d));\n#include <colorspace_fragment>\n}' })); this.fire.frustumCulled = false; this.fire.position.set(0, -.05, .9); this.head.add(this.fire); this.lamp = new THREE.PointLight('#ff8a3c', 0, 26, 1.5); world.scene.add(this.lamp);
    this.C = Array.from({ length: RINGS + 1 }, () => new THREE.Vector3()); this.place(0);
  }
  // Its way through the islands: high past the castle, then down under the battlefield and up again.
  at(a, out) { const n = this.close, r = (17.5 + 2.8 * sin(a * 1.5 + 1)) * (1 - n) + 14.2 * n, y = (1.4 + 5.6 * sin(a + 4.1)) * (1 - n) + (4.6 + .8 * sin(a * 2)) * n; return out.set(cos(a) * r, y, sin(a) * r); }
  frame(u, F) { // position and directions at u, from nose (0) to tail (1)
    const i = Math.max(1, Math.min(RINGS - 1, Math.round(u * RINGS))), { C } = this; F.f.subVectors(C[i - 1], C[i + 1]).normalize(); F.s.crossVectors(F.f, this.top).normalize(); F.u.crossVectors(F.s, F.f); F.m.makeBasis(F.s.clone().negate(), F.u, F.f); F.q.setFromRotationMatrix(F.m); F.p = C[i]; return F;
  }
  place(t) {
    const { C, pos, nor } = this, F = this.F ||= { f: new THREE.Vector3(), s: new THREE.Vector3(), u: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion() }, d = .055, beat = sin(t * 4.2);
    this.top = new THREE.Vector3(-cos(this.a) * .38, 1, -sin(this.a) * .38).normalize(); for (let i = 0; i <= RINGS; i++) { const u = i / RINGS; this.at(this.a - u * LEN * d, C[i]); C[i].y += beat * -.16 * (1 - Math.abs(u - .3) * 1.6) + sin(u * 9 - t * 2.6) * .42 * smooth((u - .4) * 2) + smooth(1 - u * 5) * .35; const w = sin(u * 7 - t * 1.8) * .5 * smooth((u - .45) * 2); C[i].x += cos(this.a) * w; C[i].z += sin(this.a) * w; }
    // Rings of skin round the spine: the middle of the texture, the pale belly, is underneath.
    for (let i = 0; i <= RINGS; i++) { this.frame(i / RINGS, F); const r = girth(i / RINGS), c = C[i]; for (let j = 0; j <= SIDES; j++) { const w = j / SIDES * 6.2832, k = cos(w), q = sin(w), o = (i * (SIDES + 1) + j) * 3, x = F.u.x * k + F.s.x * q, y = F.u.y * k + F.s.y * q, z = F.u.z * k + F.s.z * q; pos[o] = c.x + x * r; pos[o + 1] = c.y + y * r; pos[o + 2] = c.z + z * r; nor[o] = x; nor[o + 1] = y; nor[o + 2] = z; } }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
    const M = this.M ||= new THREE.Matrix4(), sc = new THREE.Vector3(), p = new THREE.Vector3(); for (let i = 0; i < 34; i++) { const u = .05 + i / 34 * .9; this.frame(u, F); const r = girth(u); p.copy(F.p).addScaledVector(F.u, r * .92); sc.setScalar(.45 + r * 1.35); this.spikes.setMatrixAt(i, M.compose(p, F.q, sc)); } this.spikes.instanceMatrix.needsUpdate = true;
    this.frame(.02, F); this.head.position.copy(C[0]).addScaledVector(F.f, .1); this.head.quaternion.copy(F.q); this.nose = F.f.clone(); for (const l of this.legs) { this.frame(l.userData.u, F); l.position.copy(F.p); l.quaternion.copy(F.q); }
    this.frame(.26, F); for (const w of this.wings) { w.root.position.copy(F.p); w.root.quaternion.copy(F.q); w.hinge.rotation.set(.06, 0, .22 + beat * .52); w.tip.rotation.set(0, sin(t * 4.2 - .9) * -.12, -.1 + sin(t * 4.2 - 1.0) * .55); }
  }
  // Near the board it is drawn smaller, so that all of it can be seen and it never hides the game.
  visit() { this.near = 13; this.wait = 6; }
  roar() { if (this.breath > 0) return; this.breath = 3.4; this.world.boom?.('dragon', 1); }
  update(dt, t, say) {
    this.near = Math.max(0, this.near - dt); this.close += ((this.near > 0 ? 1 : 0) - this.close) * Math.min(1, dt * .7); this.a += dt * (.2 + this.close * .13); const size = 1 - this.close * .46; this.group.scale.setScalar(size); if ((this.wait -= dt) < 0) { this.wait = 19 + Math.random() * 14; this.roar(); say?.(); } this.breath = Math.max(0, this.breath - dt); const k = smooth(Math.min(1, this.breath * 1.6, (3.4 - this.breath) * 2.2)) * (this.breath > 0 ? 1 : 0); this.place(t);
    this.head.userData.jaw.rotation.x = .1 + k * .62 + sin(t * 2) * .03; this.fire.visible = k > .01; this.fire.material.uniforms.k.value = k; this.fire.material.uniforms.t.value = t; this.lamp.intensity = 90 * k * (.85 + .15 * sin(t * 31)); this.lamp.position.copy(this.head.position).addScaledVector(this.nose, 4).multiplyScalar(size); if (k > .4 && Math.random() < .6) { const p = this.head.position.clone().addScaledVector(this.nose, 6 + Math.random() * 3).multiplyScalar(size); this.world.burst(p, ['#fff2c0', '#ffb347', '#ff6a1a'], 3, 1, 1); }
  }
}
