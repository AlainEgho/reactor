// The end of a battle: night falls, the landmark of whoever has won rises behind the field, and fireworks go up over it in the colours of its country.
// Nothing here changes the game. main.js says when it starts, when the card with the result comes, and when it is over.
import * as THREE from 'three';
import { FINISH, Kit } from './kit.js';
import { HILL, POOLS } from './hills.js';
import { groundAt } from './world.js';
import { flag, tricolour, union } from './figures.js';
import { ARMIES, ARMY } from './armies.js';
import { LIVE } from './era.js';
import { ease } from './stage.js';
import { LANDS } from './landmarks.js';

const { PI, sin, cos, random, max, min, floor } = Math, TAU = PI * 2, V = (...a) => new THREE.Vector3(...a), any = (a, b) => a + random() * (b - a), RISE = 2.8;
export const landOf = side => LIVE ? ARMY[side].key : side > 0 ? 'fr' : 'gb'; // at Waterloo there are only the French and the British
const FLAG = { fr: [tricolour, 24, 10], gb: [union, 56, 36], ...Object.fromEntries(Object.entries(ARMIES).map(([k, a]) => [k, a.flag])) }; delete FLAG.ge; // the castle needs no army colours beside it

// ---------- What the big rocket draws ----------
// Each gives a list of [x, y, which colour] inside a circle of radius 1.
const line = (l, a, b, n, c) => { for (let i = 0; i < n; i++) { const t = i / max(1, n - 1); l.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, c]); } }, round = (l, r, n, c, x = 0, y = 0, a = 0, b = TAU) => { for (let i = 0; i < n; i++) { const t = a + (b - a) * i / n; l.push([x + cos(t) * r, y + sin(t) * r, c]); } };
const poly = (l, pts, n, c) => pts.forEach((p, i) => line(l, p, pts[(i + 1) % pts.length], n, c)), spokes = (n, f) => { const l = []; for (let i = 0; i < n; i++) f(l, i / n * TAU + PI / 2, i); return l; }, at = (a, r) => [cos(a) * r, sin(a) * r];
const SIGN = {
  eternity: () => spokes(8, (l, a, i) => { for (let j = 0; j < 22; j++) { const t = j / 21; l.push([...at(a + t * t * 1.25, .08 + t * .92), i % 3]); if (j > 9) l.push([...at(a + t * t * 1.25 - .13 * (t - .4), .06 + t * .9), i % 3]); } }), // the Armenian sign of eternity: a wheel of eight wings
  star: () => { const l = [], p = []; for (let i = 0; i < 10; i++) p.push(at(i * PI / 5 + PI / 2, i % 2 ? .42 : 1)); poly(l, p, 14, 1); poly(l, p.map(q => q.map(v => v * .62)), 8, 0); round(l, .16, 12, 2); return l; },
  crown: () => { const l = []; poly(l, [[-.8, -.5], [.8, -.5], [1, .5], [.45, .02], [0, .8], [-.45, .02], [-1, .5]], 20, 0); line(l, [-.8, -.72], [.8, -.72], 26, 1); for (const [x, y] of [[-1, .64], [0, .95], [1, .64]]) round(l, .1, 9, 2, x, y); for (const x of [-.45, 0, .45]) round(l, .07, 7, 2, x, -.28); return l; },
  blossom: () => { const l = spokes(5, (l, a) => { for (let j = 0; j < 40; j++) { const t = j / 39 * 2 - 1, r = .3 + .7 * (1 - t * t) ** .5 - .16 * max(0, 1 - Math.abs(t) * 5); l.push([...at(a + t * .55, r), 2]); } line(l, at(a, .12), at(a, .5), 7, 0); }); round(l, .1, 9, 0); return l; },
  snow: () => spokes(6, (l, a) => { line(l, [0, 0], at(a, 1), 22, 0); for (const r of [.42, .7]) for (const s of [-1, 1]) { const b = at(a, r), q = at(a + s * .8, .3); line(l, b, [b[0] + q[0], b[1] + q[1]], 9, 1); } l.push([...at(a, 1.08), 2]); }),
  eight: () => { const l = []; for (const o of [0, PI / 4]) poly(l, [0, 1, 2, 3].map(i => at(i * PI / 2 + o, 1)), 26, o ? 1 : 0); round(l, .5, 34, 2); return l; },
  moon: () => { const l = []; round(l, .86, 74, 1, -.18, 0, .62, TAU - .62); round(l, .68, 58, 1, 0, 0, .78, TAU - .78); const p = []; for (let i = 0; i < 10; i++) p.push(at(i * PI / 5 + PI, i % 2 ? .13 : .32).map((v, j) => v + (j ? 0 : .62))); poly(l, p, 7, 1); round(l, 1.12, 60, 0, -.05, 0); return l; },
  heart: () => { const l = []; for (const s of [1, .74]) for (let i = 0; i < 96 * s; i++) { const t = i / (96 * s) * TAU, x = sin(t) ** 3 * s, y = (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 16 * s + .1; l.push([x, y, x < -.33 ? 0 : x > .33 ? 2 : 1]); } return l; }, // blue, white and red
  rose: () => { const l = spokes(5, (l, a) => { for (const [k, c] of [[1, 0], [.56, 1]]) for (let j = 0, m = floor(30 * k) + 6; j < m; j++) { const t = j / (m - 1) * 2 - 1; l.push([...at(a + t * .6, k * (.62 + .38 * (1 - t * t) ** .5)), c]); } line(l, at(a + PI / 5, .84), at(a + PI / 5, 1.08), 5, 2); }); round(l, .15, 12, 2); return l; },
  saltire: () => { const l = []; for (const s of [-1, 1]) for (const o of [-.1, .1]) line(l, [-.95 + o, -.75 * s], [.95 + o, .75 * s], 36, 1); poly(l, [[-1.15, -.85], [1.15, -.85], [1.15, .85], [-1.15, .85]], 26, 0); return l; },
  ankh: () => { const l = []; for (let i = 0; i < 60; i++) { const t = i / 60 * TAU; l.push([sin(t) * .38 * (1 - .25 * max(0, -cos(t))), .55 + cos(t) * .45, 0]); } for (const o of [-.07, .07]) { line(l, [o, .08], [o * 1.6, -1], 28, 0); line(l, [-.65, o], [.65, o], 32, 1); } return l; },
  laurel: () => { const l = []; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const a = -PI / 2 + s * (.2 + i * .235), p = at(a, .82); l.push([...p, 1]); for (const o of [-.17, .17]) for (let j = 1; j < 6; j++) l.push([...at(a + s * j * .035, .82 + o * j / 5), i % 3 ? 1 : 2]); } line(l, [-.3, .34], [0, -.4], 16, 0); line(l, [.3, .34], [0, -.4], 16, 0); return l; }, // a wreath with a V in it
  gear: () => { const l = spokes(10, (l, a) => { poly(l, [at(a - .17, .74), at(a - .13, 1), at(a + .13, 1), at(a + .17, .74)], 5, 1); }); round(l, .72, 50, 0); round(l, .3, 26, 2); return l; },
  alien: () => { const l = []; for (let i = 0; i < 90; i++) { const t = i / 90 * TAU, y = cos(t); l.push([sin(t) * (.72 + .16 * y) * (y < 0 ? 1 + y * .35 : 1), y, 0]); } for (const s of [-1, 1]) for (let i = 0; i < 34; i++) { const t = i / 34 * TAU, x = cos(t) * .3, y = sin(t) * .17; l.push([s * (.36 + x * .8 + y * .1), .08 + y + x * .55 * 1, 1]); } line(l, [-.14, -.56], [.14, -.56], 7, 1); for (const s of [-1, 1]) { line(l, [s * .3, .95], [s * .5, 1.25], 7, 0); round(l, .07, 7, 1, s * .52, 1.32); } return l; },
};
export const signs = () => Object.fromEntries(Object.entries(SIGN).map(([k, f]) => [k, f()]));

// ---------- Fireworks ----------
// Every spark is worked out on the graphics card from where, when and how fast it started, so a whole sky of them costs next to nothing.
class Sky {
  constructor(n) {
    this.n = n; this.i = 0; this.t = { value: 0 }; this.px = { value: 900 }; const g = this.geo = new THREE.BufferGeometry(); this.at = {}; for (const [k, s] of [['position', 3], ['speed', 3], ['when', 4], ['tint', 3]]) { const a = this.at[k] = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } this.at.when.array.fill(-99);
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: this.t, px: this.px },
      vertexShader: `attribute vec3 speed, tint; attribute vec4 when; uniform float t, px; varying vec3 c; varying float a; void main(){
        float u = t - when.x, k = 1.7, e = (1. - exp(-k * u)) / k, q = u / when.y; vec3 p = position + speed * e; p.y -= when.w * (u - e) / k; vec4 v = viewMatrix * vec4(p, 1.);
        a = u < 0. || q > 1. ? 0. : smoothstep(0., .03, q) * pow(1. - q, 1.3); float s = abs(when.z); if (when.z < 0.) a *= step(.45, fract(sin(floor(u * 16.) * 12.9 + when.x * 78.2 + position.x * 9. + speed.x * 31.) * 43758.5));
        c = tint * (1. + 1.6 * smoothstep(.22, .0, q)); gl_Position = a > 0. ? projectionMatrix * v : vec4(2., 2., 2., 1.); gl_PointSize = clamp(s * px / -v.z, 1.5, 60.); }`,
      fragmentShader: `varying vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float core = smoothstep(.45, 0., d); gl_FragColor = vec4((c * 2.1 + core * 1.1) * a * pow(1. - d, 1.4), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  // when: birth, life, size (negative: it flickers), weight
  begin(n) { if (this.i + n > this.n) this.i = 0; this.from = this.i; }
  spark(p, v, birth, life, size, weight, c, k = 1) { if (this.i >= this.n) return; const i = this.i++, A = this.at; A.position.setXYZ(i, p.x, p.y, p.z); A.speed.setXYZ(i, v.x, v.y, v.z); A.when.setXYZW(i, birth, life, size, weight); A.tint.setXYZ(i, c.r * k, c.g * k, c.b * k); }
  end() { for (const a of Object.values(this.at)) { a.addUpdateRange(this.from * a.itemSize, (this.i - this.from) * a.itemSize); a.needsUpdate = true; } }
}
const gold = new THREE.Color('#ffb84a'), ZERO = V(0, 0, 0);

// The light on the landmark: warm lamps from below, and a flicker of colour for every rocket.
const LAMP = { on: { value: 0 }, tint: { value: new THREE.Color('#fff') }, pop: { value: new THREE.Color(0, 0, 0) }, foot: { value: 0 }, high: { value: 16 } };
let lit = null; const lamps = () => lit ||= new Map(Object.entries(FINISH).map(([k, m]) => {
  if (!m.isMeshStandardMaterial) { const c = m.clone(); c.fog = false; return [m, c]; } const c = m.clone(); c.fog = false; c.onBeforeCompile = s => {
    if (k === 'flag') m.onBeforeCompile(s); s.uniforms.hillK = HILL; s.uniforms.pools = POOLS; for (const q in LAMP) s.uniforms['lamp_' + q] = LAMP[q]; s.vertexShader = s.vertexShader.replace('void main() {', 'varying float lampY;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nlampY = (modelMatrix * vec4(position, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float lampY; uniform float lamp_on, lamp_foot, lamp_high; uniform vec3 lamp_tint, lamp_pop;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat up = clamp((lampY - lamp_foot) / lamp_high, 0., 1.), side = .62 + .38 * clamp(normal.z * .6 + normal.x * -.35 - normal.y * .25, -.6, 1.); totalEmissiveRadiance += diffuseColor.rgb * side * (lamp_tint * lamp_on * mix(1.05, .62, up) + lamp_pop);');
  }; c.customProgramCacheKey = () => 'triumph-' + k; return [m, c];
}));

export class Triumph {
  constructor({ stage, world, weather, sound, calm }) { Object.assign(this, { stage, world, weather, sound, calm }); this.on = false; this.t = 0; }
  // side has won; key: whose landmark; az: from where the camera looks.
  start(side, key = landOf(side), az = 0) {
    this.clear(); const L = this.land = LANDS[key], g = this.group = new THREE.Group(), kit = L.build(), { geometry, materials } = kit.build(), M = lamps(); this.on = true; this.t = 0; this.key = key; this.side = side; this.az = az; this.cues = []; this.next = RISE + .1; this.shots = 0; this.hush = Infinity; this.rest = false; this.swing = 0;
    this.cols = L.cols.map(c => new THREE.Color(c)); LAMP.tint.value.set(L.tint); LAMP.on.value = 0; const m = this.model = new THREE.Mesh(geometry, materials.map(q => M.get(q) || q)); m.frustumCulled = false; g.add(m); this.own = [geometry];
    if (FLAG[key]) for (const s of [-1, 1]) { const k = new Kit(); k.cyl('cloth', '#e8dcc4', [0, 1.15, 0], .02, .028, 2.3); k.ball('metal', '#ffd05a', [0, 2.33, 0], .05); const [f, ...n] = FLAG[key]; flag(k, [0, 1.98, 0], .86, .56, f, ...n); const q = k.build(), b = new THREE.Mesh(q.geometry, q.materials.map(x => M.get(x) || x)); b.position.set(s * (L.wide / 2 + 1.5) - (s < 0 ? 4 : 0), 0, 5); b.scale.setScalar(4.6); b.frustumCulled = false; g.add(b); this.own.push(q.geometry); }
    this.glitter(geometry, L.glitter ?? 220); if (L.rays !== 0) this.rays(L); this.sky = new Sky(this.stage.hand ? 9000 : 20000); this.world.scene.add(g, this.sky.mesh); this.seat(); this.aside(); this.foot = groundAt(g.position.x, g.position.z) - .5; LAMP.foot.value = this.foot; LAMP.high.value = L.high * g.scale.x;
    this.weather.gala(true); if (this.calm) { this.t = RISE; LAMP.on.value = .5; this.next = Infinity; this.sink(1); } else this.sound.play('rise'); this.lift();
  }
  // Where it stands: straight behind the enemy's end of the board, and never wider than the picture.
  seat() { const L = this.land, g = this.group, C = this.stage.camera, far = L.far || 34, a = innerWidth / innerHeight, d = far + this.dist(), tall = 2 * Math.tan(C.fov * PI / 360) * d, s = min(1, tall * a * .94 / L.wide, tall * .52 / L.high); g.position.set(-sin(this.az) * far, g.position.y, -cos(this.az) * far); g.rotation.y = this.az; g.scale.setScalar(s); }
  // The trees between the armies and the landmark sink into the ground, and the balloon is hauled in; clear() puts them back.
  aside() {
    const L = this.land, X = -sin(this.az), Z = -cos(this.az), side = L.wide / 2 * this.group.scale.x + 1.5, m = new THREE.Matrix4(); this.moved = []; this.away = [this.world.balloon].filter(b => b?.visible); for (const b of this.away) b.visible = false;
    this.beaten = this.world.standards?.[-this.side] || []; // their colours come down
    this.world.scene.traverse(o => { if (!o.isInstancedMesh || o === this.world.birds) return; const l = []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const x = m.elements[12], z = m.elements[14], on = x * X + z * Z; if (on > 19.5 && on < (L.far || 34) + 9 && Math.abs(x * Z - z * X) < side) l.push([i, m.clone()]); } if (l.length) this.moved.push([o, l]); });
  }
  sink(k) { const m = new THREE.Matrix4(); for (const [o, l] of this.moved) { for (const [i, was] of l) { m.copy(was); m.elements[13] -= 14 * k; o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; } for (const f of this.beaten) f.position.y = f.userData.high - 6 * k; }
  dist() { return 20 * max(1, .8 / min(innerWidth / innerHeight, .8)); }
  // The camera comes down low, so that the field lies in front and the landmark stands against the sky.
  view(card) { const S = this.stage, tall = innerWidth < innerHeight; S.cinema(this.az, { dist: 1, el: 2.5, y: 5.6 }); S.goal.dist = this.dist(); S.goal.el = tall ? 5 : 2.5; S.drift = false; S.pace = 2.2; S.shiftGoal = { x: 0, y: card ? -innerHeight * (tall ? .13 : .15) : 0 }; }
  glitter(geometry, n) { // small lights that come and go all over it
    const a = geometry.attributes.position, p = new Float32Array(n * 3), r = new Float32Array(n); const A = V(), B = V(), C = V(), sum = []; let all = 0; for (let j = 0; j < a.count; j += 3) { A.fromBufferAttribute(a, j); B.fromBufferAttribute(a, j + 1).sub(A); C.fromBufferAttribute(a, j + 2).sub(A); sum.push(all += B.cross(C).length()); }
    for (let i = 0; i < n; i++) { const q = random() * all; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < q) lo = m + 1; else hi = m; } p.set([a.getX(lo * 3), a.getY(lo * 3), a.getZ(lo * 3) + .06], i * 3); r[i] = random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1)); this.own.push(g);
    this.lights = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, on: { value: 0 }, px: { value: 900 } }, vertexShader: `attribute float r; uniform float t, px, on; varying float a; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); a = on * pow(max(0., sin(t * (2.2 + r * 3.) + r * 91.)), 14.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(${n > 500 ? '.34' : '.5'} * (.5 + a) * px / -v.z, 1., 40.); }`, fragmentShader: 'varying float a; void main(){ vec2 p = abs(gl_PointCoord - .5) * 2.; float d = length(p), s = max(0., 1. - d) * .5 + max(0., 1. - p.x * 9. - p.y) + max(0., 1. - p.y * 9. - p.x); if (a < .01) discard; gl_FragColor = vec4(vec3(3., 2.7, 2.1) * s * a, 1.); }' })); this.lights.frustumCulled = false; this.lights.renderOrder = 7; this.group.add(this.lights); this.own.push(this.lights.material);
  }
  rays(L) { // light fanning out behind it in the colours of the country
    const g = new THREE.PlaneGeometry(1, 1), U = this.fan = { t: { value: 0 }, on: { value: 0 }, A: { value: this.cols[0] }, B: { value: this.cols[1] }, C: { value: this.cols[2] } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 q; uniform float t, on; uniform vec3 A, B, C; void main(){ float d = length(q), w = atan(q.y, q.x) / 6.28318 * 18. + t * .22, f = fract(w), n = mod(floor(w), 3.), s = smoothstep(0., .3, f) * smoothstep(1., .7, f); vec3 c = n < .5 ? A : n < 1.5 ? B : C; float e = smoothstep(1., .15, d); gl_FragColor = vec4((c * s * .34 * e + mix(A, vec3(1.,.8,.5), .5) * .30 * exp(-d * d * 9.)) * on * smoothstep(-.6, .0, q.y + .35), 1.); }' }));
    m.scale.setScalar(max(L.wide, L.high) * 3.1); m.position.set(0, L.high * .45, -13); m.renderOrder = -1; this.group.add(m); this.own.push(g, m.material);
  }
  // A place in the sky, measured on the screen, so it fits a phone as well as a wide window.
  spot(x, y, d = any(46, 60)) { const C = this.stage.camera; return V(x, y, .5).unproject(C).sub(C.position).normalize().multiplyScalar(d).add(C.position); }
  // One rocket. kind: peony, ring, willow, palm, or sign for the emblem.
  rocket(kind, x = any(-.82, .82), y = any(.32, .86), size = 1, wait = 0) {
    const S = this.sky, up = any(.8, 1.05), t0 = this.t + wait, t1 = t0 + up, p = this.spot(x, y), foot = this.spot(x * .8 + any(-.06, .06), -.12, p.distanceTo(this.stage.camera.position)), c = this.cols, half = this.stage.hand ? .6 : 1, wide = innerWidth / innerHeight, R = size * (wide < .9 ? 4.6 : 7) * any(.85, 1.12), v = V(), k = 1.7, reach = life => (1 - Math.exp(-k * life)) / k; S.begin(1500);
    for (let i = 0; i < 26; i++) { const q = i / 25, e = 1 - (1 - q) ** 2; v.copy(foot).lerp(p, e); S.spark(v, { x: any(-.3, .3), y: any(-1.6, -.4), z: 0 }, t0 + q * up, any(.3, .6), .3, 1, gold, .7); }
    const star = (dx, dy, dz, speed, life, sz, w, col, tail) => { v.set(dx, dy, dz).multiplyScalar(speed); for (let j = 0; j <= tail; j++) S.spark(p, v, t1 + j * .045, life, sz * (1 - j * .13), w, col, (1 - j / (tail + 1)) ** 1.6); }, ball = f => { const u = any(-1, 1), a = any(0, TAU), r = Math.sqrt(1 - u * u); f(cos(a) * r, u, sin(a) * r); }, A = c[floor(random() * c.length)], B = c[floor(random() * c.length)];
    if (kind === 'sign') { const right = V().setFromMatrixColumn(this.stage.camera.matrixWorld, 0), top = V().setFromMatrixColumn(this.stage.camera.matrixWorld, 1), life = 3.2, s = R / reach(life); for (const [X, Y, n] of SIGN[this.land.sign]()) { v.copy(right).multiplyScalar(X * s).addScaledVector(top, Y * s); S.spark(p, v, t1, life, .62, .5, c[n % c.length], 1.25); } }
    else if (kind === 'ring') { const a = any(-.9, .9), b = any(-.5, .5), M = new THREE.Euler(a, 0, b), o = V(); for (let i = 0; i < 64 * half; i++) { const w = i / (64 * half) * TAU; o.set(cos(w), 0, sin(w)).applyEuler(M); star(o.x, o.y, o.z, R * 1.9, 1.9, .5, 2.2, A, 3); } for (let i = 0; i < 60 * half; i++) ball((X, Y, Z) => star(X, Y, Z, R * .95, 1.5, .42, 2, B, 1)); }
    else if (kind === 'willow') for (let i = 0; i < 88 * half; i++) ball((X, Y, Z) => star(X, Y * .8 + .25, Z, R * any(1.1, 1.5), any(2.7, 3.5), .4, 5.2, gold, 7));
    else if (kind === 'palm') for (let i = 0; i < 15; i++) { const w = i / 15 * TAU + any(-.1, .1); for (let j = 0; j < 3; j++) star(cos(w), any(.25, .75), sin(w), R * 1.75, 2.4, .62, 4.6, i % 2 ? A : gold, 9); }
    else { for (let i = 0; i < 150 * half; i++) ball((X, Y, Z) => star(X, Y, Z, R * any(1.65, 1.8), any(1.6, 2.1), .5, 2.4, A, 4)); for (let i = 0; i < 46 * half; i++) ball((X, Y, Z) => star(X, Y, Z, R * .8, 1.3, .5, 2, B, 1)); if (random() < .6) for (let i = 0; i < 150 * half; i++) ball((X, Y, Z) => { const q = R * any(.55, .98); S.spark(v.set(p.x + X * q, p.y + Y * q - .8, p.z + Z * q), ZERO, t1 + any(1, 1.5), any(.5, 1.1), -.42, 2.2, c[1], 1.3); }); }
    S.end(); this.cues.push([t0, () => this.play('rocket', up)], [t1, () => { this.play('star', size); LAMP.pop.value.copy(kind === 'willow' || kind === 'palm' ? gold : A).multiplyScalar(.55); }]); if (kind === 'peony') this.cues.push([t1 + 1, () => this.play('glitter')]); this.cues.sort((a, b) => a[0] - b[0]);
  }
  play(k, x) { if (this.t < this.hush) this.sound.play(k, x); }
  // The order of the show: a salute as it stands, the emblem, whatever comes, and the big finish.
  programme() {
    const n = this.shots++, K = ['peony', 'ring', 'willow', 'peony', 'palm'], a = innerWidth / innerHeight < .9 ? .62 : .8;
    if (this.t > 60) { this.next = Infinity; return; } if (this.rest) { this.rocket(K[n % 5], any(-a, a), any(.45, .85), .8); this.next = this.t + any(1.3, 2.2); return; }
    if (n === 0) { for (const s of [-1, 1]) { this.rocket('palm', s * a * .85, .5, .9); this.rocket('peony', s * a * .5, .78, .8, .3); } this.next = this.t + 1; return; }
    if (n === 1) { this.rocket('sign', a > .7 ? -.46 : 0, .56, 1.05); this.next = this.t + 1.3; return; }
    if (n === 6) { this.rocket('sign', a > .7 ? .5 : 0, .6, .95); for (let i = 0; i < 6; i++) this.rocket(['willow', 'peony', 'ring'][i % 3], -a + i / 5 * 2 * a, .4 + (i % 2) * .4, 1, .25 + i * .13); this.next = this.t + 2.4; return; }
    const s = n % 2 ? 1 : -1; this.rocket(K[n % 5], s * any(.2, a), any(.4, .84)); if (n > 2) this.rocket(K[(n + 2) % 5], -s * any(.2, a), any(.4, .84), .85, .28); this.next = this.t + any(.75, 1);
  }
  lift() { // up out of the ground, with a tremble; the mothership comes down instead
    const L = this.land, u = min(1, this.t / RISE), H = (L.high + 3) * this.group.scale.x, e = ease.out(u); this.group.position.y = this.foot + (L.float ? (1 - e) * 26 : -(1 - e) * H); if (!L.float && u < 1) { this.group.position.x = -sin(this.az) * (L.far || 34) + cos(this.az) * sin(this.t * 61) * .05; }
  }
  update(dt) {
    if (!this.on) return; this.t += dt; const { t, stage: S, land: L } = this, before = t - dt; this.sky.t.value = this.t; this.sky.px.value = this.lights.material.uniforms.px.value = innerHeight * S.ratio / (2 * Math.tan(S.camera.fov * PI / 360)); if (this.calm) return;
    if (before < RISE) { this.lift(); this.sink(ease.inOut(min(1, t / 1.8))); if (t < RISE) { S.jolt = max(S.jolt, .22); if (!L.float) for (let i = 0; i < 2; i++) { const x = any(-.55, .55) * L.wide * this.group.scale.x, g = this.group.position, c = cos(this.az), s = sin(this.az); this.world.puff(V(g.x + x * c + 7 * s, this.foot + .7, g.z - x * s + 7 * c), { size: 1.9, alpha: .5, rise: 1.3, life: 2.6, color: '#b8a68c', wide: 1.2 }); } } else { S.jolt = max(S.jolt, 1.1); this.sound.play('stand'); LAMP.pop.value.setRGB(.8, .7, .5); } }
    const on = min(1, max(0, (t - .5) / 2)); LAMP.on.value = on * .56; LAMP.pop.value.multiplyScalar(Math.exp(-dt * 3.4)); this.lights.material.uniforms.t.value = t; this.lights.material.uniforms.on.value = min(1, max(0, t - RISE)); if (this.fan) { this.fan.t.value = t; this.fan.on.value = min(1, max(0, (t - RISE * .8) / 1.2)); }
    const w = sin(t * .22) * .055; S.goal.az += w - this.swing; this.swing = w; while (this.cues.length && this.cues[0][0] <= t) this.cues.shift()[1](); if (t > this.next) this.programme();
  }
  // The card with the result is on the screen: the rockets go on, now and then, and after a while without a sound.
  calmDown() { this.rest = true; this.next = min(this.next, this.t + 1.2); this.hush = this.t + 14; }
  clear() {
    if (!this.on) return; this.on = false; this.sink(0); for (const b of this.away) b.visible = true; this.world.scene.remove(this.group, this.sky.mesh); for (const o of [...this.own, this.sky.geo, this.sky.mesh.material]) o.dispose(); this.fan = this.group = this.sky = null; this.weather.gala(false);
  }
}
