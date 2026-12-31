// Emberhold: a battlefield torn out of the ground and left hanging in the sky. Green meadow on the human side, scorched rock on the orcs', and the Rift between the worlds behind it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, rand } from './kit.js';
import { World, GROUND, noise } from './world.js';
import { canvasTexture } from './board.js';
import { flames, FLAME } from './village.js';
import { HUM, ORC, crystal, skullOf, gryphon, MAKE_BOMBER } from './orcs-pieces.js';
import { EmberCover } from './norse-world.js';
import { Dragon } from './dragon.js';

const UP = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep, sin = Math.sin, cos = Math.cos;
const ARCANE = ['#ffffff', '#9fe0ff', '#4a9cff', '#8f6bff'], FEL = ['#f2ffd0', '#b6ff4a', '#5fd41c'], EMBER = ['#fff2c0', '#ffb347', '#ff6a1a'];
const RIFT = new THREE.Vector3(-12.5, 0, -21.7), PLANET = new THREE.Vector3(-.36, .20, -.91).normalize();
const V = (x, y, z) => new THREE.Vector3(x, y, z), basic = (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, ...o });

const NOISE = `
  float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(floor(i+.5)),h(floor(i+vec2(1.5,.5))),f.x), mix(h(floor(i+vec2(.5,1.5))),h(floor(i+1.5)),f.x), f.y); }
  float fbm(vec2 p){ float a = .5, v = 0.; for (int i = 0; i < 5; i++) { v += a*n(p); p = p*2.03 + 7.1; a *= .5; } return v; }
  // How near a point is to the border between two cells, for cracks and lava.
  float crack(vec2 p){ vec2 i = floor(p), f = fract(p), mr; float d = 8.; vec2 mg; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x,y), o = vec2(h(i+g), h(i+g+31.7)), r = g + o - f; float q = dot(r,r); if (q < d) { d = q; mr = r; mg = g; } }
    d = 8.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(x,y), o = vec2(h(i+g), h(i+g+31.7)), r = g + o - f; if (dot(mr-r,mr-r) > .0001) d = min(d, dot(.5*(mr+r), normalize(r-mr))); } return d; }`;

function sky(fog) {
  return new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, power: { value: 0 }, fogC: { value: fog.color }, P: { value: PLANET } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t, power; uniform vec3 fogC, P; ${NOISE}
      void main(){
        vec3 v = normalize(d); float y = v.y, az = atan(v.z, v.x), up = max(y, 0.);
        vec3 c = mix(fogC * 1.25, vec3(.052,.040,.165), smoothstep(-.02, .26, y)); c = mix(c, vec3(.010,.012,.060), smoothstep(.22, .9, y));
        // the last of the sunset, low behind the castle
        float s = pow(max(dot(normalize(v.xz + 1e-4), normalize(vec2(-.82,-.42))), 0.), 6.); c += vec3(.95,.34,.10) * s * exp(-abs(y) * 8.) * .55;
        // clouds of coloured dust between the stars
        vec2 q = v.xz / (.42 + up) * 1.25; float w = fbm(q * 1.3 + vec2(t * .006, 3.)), a = fbm(q * 1.7 + w * 1.9 + vec2(0., t * .008)), b = fbm(q * 1.2 - w * 1.5 + 9.);
        float band = smoothstep(.0, .16, up) * smoothstep(1., .35, up); c += vec3(.05,.46,.52) * pow(smoothstep(.42, .80, a), 1.6) * band * .85; c += vec3(.62,.10,.55) * pow(smoothstep(.46, .82, b), 1.5) * band * .8; c += vec3(.95,.55,.30) * pow(smoothstep(.58, .85, a * .6 + b * .5), 2.) * band * .5;
        vec2 g = vec2(az * 74., asin(clamp(y, -1., 1.)) * 74.), id = floor(g), o = fract(g) - .5 - (vec2(h(id+3.), h(id+9.)) - .5) * .6; float k = h(id); c += step(.89, k) * smoothstep(.12, .0, length(o)) * (.6 + .5 * sin(t * 2. + k * 400.)) * smoothstep(.03, .2, y) * mix(vec3(1.), vec3(.7,.85,1.3), h(id + 5.)) * 1.2;
        // a broken world hanging close by, with its ring
        vec3 m = normalize(P), rx = normalize(cross(vec3(0,1,0), m)), ry = cross(m, rx); float f = dot(v, m); if (f > .6) {
          vec2 p = vec2(dot(v, rx), dot(v, ry)) / .150; float r = length(p); vec2 e = vec2(p.x * .94 + p.y * .34, (-p.x * .34 + p.y * .94) * 4.3); float er = length(e), ringA = smoothstep(1.34, 1.42, er) * smoothstep(2.25, 2.1, er) * (.35 + .65 * n(vec2(er * 26., 1.))) * (1. - .8 * smoothstep(.04, .0, abs(er - 1.78)));
          float z = sqrt(max(0., 1. - r * r)), lit = clamp(dot(vec3(p, z), normalize(vec3(-.62,.42,.62))), 0., 1.); vec2 u = p * (1.6 - z * .55); float land = fbm(u * 2.2 + 4.), cr = crack(u * 1.5 + 2. + (vec2(fbm(u * 3.), fbm(u * 3. + 9.)) - .5) * 1.1), gap = smoothstep(.045, .012, cr) * smoothstep(-.1, .7, p.x - p.y * .5 + land * .5 - .1);
          vec3 body = mix(vec3(.12,.22,.40), vec3(.50,.38,.52), smoothstep(.42,.62,land)) * (.05 + .95 * lit); body = mix(body, vec3(.06,.03,.10), gap * .8) + vec3(1.0,.42,.12) * gap * (.35 + .2 * sin(t * .7)); body += vec3(.25,.55,.85) * pow(1. - z, 3.) * (.25 + lit) ;
          float disc = smoothstep(1., .985, r), front = step(0., -e.y); c += vec3(.20,.42,.75) * exp(-max(r - 1., 0.) * 7.) * .25 * (1. - disc); vec3 ring = vec3(.78,.66,.62) * (.35 + .5 * smoothstep(1.5, -1.2, p.x)); c = mix(c, ring, ringA * .62 * (1. - disc)); c = mix(c, body, disc); c = mix(c, ring, ringA * .7 * disc * front); }
        // the glow of the Rift on the haze
        float gl = max(dot(normalize(v.xz + 1e-4), normalize(vec2(${RIFT.x.toFixed(1)}, ${RIFT.z.toFixed(1)}))), 0.); c += vec3(.20,.75,.30) * pow(gl, 26.) * exp(-abs(y) * 7.) * (.30 + power * .5);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}
// The sea of cloud under everything.
function clouds(fog) {
  return new THREE.Mesh(new THREE.CircleGeometry(125, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, power: { value: 0 }, fogC: { value: fog.color }, R: { value: RIFT } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform float t, power; uniform vec3 fogC, R; ${NOISE}
      void main(){
        vec2 p = w.xz * .085; float q = fbm(p + vec2(t * .012, -t * .007)), a = fbm(p * 1.4 + q * 2.1 + vec2(-t * .016, t * .01)), b = fbm(p * 1.4 + q * 2.1 + vec2(-t * .016 + .09, t * .01 + .07));
        float lit = clamp((a - b) * 5. + .45, 0., 1.), thick = smoothstep(.26, .66, a); vec3 c = mix(vec3(.030,.024,.095), vec3(.17,.13,.33), thick); c = mix(c, vec3(.62,.40,.55), lit * thick * .62); c += vec3(.03,.28,.36) * smoothstep(.55, .25, a) * .55;
        float r = distance(w.xz, R.xz); c += vec3(.16,.72,.26) * exp(-r * r * .008) * (.45 + thick) * (.5 + power * .7); c += vec3(.9,.28,.08) * exp(-distance(w.xz, vec2(9., -6.)) * .20) * .35 * (.4 + thick);
        float dist = distance(w, cameraPosition), f = 1. - exp(-dist * dist * .00021); c = mix(c, fogC * 1.25, f); gl_FragColor = vec4(c, mix(.55 + .45 * thick, 1., f));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}
// Water, or lava: a ribbon that runs along a path and pours over the edge.
const FLOW = `varying vec2 u; uniform float t, k; uniform vec3 a, b, c; ${NOISE} void main(){ float s = u.y * 7. - t * k, m = fbm(vec2(u.x * 4., s)) * .65 + n(vec2(u.x * 13., s * 2.6)) * .35, e = smoothstep(0., .16, u.x) * smoothstep(1., .84, u.x), foam = smoothstep(.52, .74, m + (1. - e) * .22); vec3 q = mix(a, b, smoothstep(.25, .6, m)); q = mix(q, c, foam); gl_FragColor = vec4(q, smoothstep(0., .1, e + m * .2) * smoothstep(1., .72, u.y) * smoothstep(0., .035, u.y) * .95);
  #include <colorspace_fragment>
}`;
function flow(points, width, [a, b, c], speed) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), n = 70, geo = new THREE.PlaneGeometry(1, 1, 6, n), q = geo.attributes.position, uv = geo.attributes.uv, T = V(0, 0, 0), S = V(0, 0, 0), len = curve.getLength(); const flat = V(points[1][0] - points[0][0], 0, points[1][2] - points[0][2]).normalize(), side = V(flat.z, 0, -flat.x);
  for (let i = 0; i < q.count; i++) { const v = 1 - uv.getY(i), x = uv.getX(i) - .5, p = curve.getPointAt(v); curve.getTangentAt(v, T); S.crossVectors(T, side); const w = width * (1 + v * .35); q.setXYZ(i, p.x + side.x * x * w + S.x * (.25 - x * x) * .3, p.y + S.y * (.25 - x * x) * .3 + .02, p.z + side.z * x * w + S.z * (.25 - x * x) * .3); uv.setXY(i, x + .5, v); }
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: speed }, a: { value: new THREE.Color(...a) }, b: { value: new THREE.Color(...b) }, c: { value: new THREE.Color(...c) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FLOW }));
}

// ---------- Floating land ----------
const ring = (x, z) => Math.pow(Math.pow(Math.abs(x) * 1.02, 6) + Math.pow(Math.abs(z), 6), 1 / 6);
const scorch = (x, z) => 1 - smooth(z + (noise(x * .5 + 11, z * .5) - .5) * 4.2, -1.3, 1.3); // 0 on the meadow, 1 on the burnt side
export function landAt(x, z) { const r = ring(x, z); return GROUND + (noise(x * 1.1, z * 1.1) - .5) * .12 + smooth(r, 6.4, 8.6) * (noise(x * .7 + 5, z * .7) - .42) * .7; }
const C = Object.fromEntries(Object.entries({ grass: '#5c9a38', lush: '#86bd44', dry: '#a59a4a', earth: '#7d5a3a', ash: '#43323a', char: '#2a2029', clay: '#7a3f2a', rock: '#6d6480', rock2: '#463c5c', deep: '#251d3a', snow: '#e8ecf6' }).map(([k, v]) => [k, new THREE.Color(v)]));
// One island: a flat top with a ragged edge, and a hanging root of rock beneath. top(x, z, c) gives the height and paints the ground.
function isle(R, seed, { depth = R * 1.25, rows = 9, under = 12, seg = 40, top, inner = 0 } = {}) {
  const pos = [], col = [], idx = [], c = new THREE.Color(), edge = a => R * (.86 + noise(cos(a) * 2.2 + seed, sin(a) * 2.2 + seed * 1.7) * .3), all = rows + under;
  for (let i = 0; i <= all; i++) for (let j = 0; j <= seg; j++) {
    const a = j / seg * TAU, E = edge(a % TAU); let x, y, z; if (i <= rows) { const r = E * (inner + (1 - inner) * i / rows); x = cos(a) * r; z = sin(a) * r; y = top(x, z, c, r / E); } else { const u = (i - rows) / under, q = noise(cos(a) * 3.1 + seed * 3 + u * 2.4, sin(a) * 3.1 + u * 5.1), r = E * Math.pow(1 - u, .72) * (.62 + q * .62) * (u < .1 ? 1.03 : 1); x = cos(a) * r; z = sin(a) * r; y = top(cos(a) * E, sin(a) * E, c, 1) - u * depth * (.7 + noise(cos(a) * 1.7 + seed, sin(a) * 1.7) * .65); c.copy(C.rock).lerp(C.rock2, q).lerp(C.deep, smooth(u, .25, 1) * .85); }
    pos.push(x, y, z); col.push(c.r, c.g, c.b); if (i < all && j < seg) { const o = i * (seg + 1) + j; idx.push(o, o + 1, o + seg + 1, o + 1, o + seg + 2, o + seg + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const meadow = (seed, tint = 0) => (x, z, c, u) => { const q = noise(x * .8 + seed, z * .8), p = noise(x * .3 + seed, z * .3 + 4); c.copy(C.grass).lerp(C.lush, q).lerp(C.dry, p * .4).lerp(C.ash, tint).lerp(C.earth, smooth(u, .86, 1)); return (q - .5) * .5 + p * .7 - smooth(u, .8, 1) * .5; };
const burnt = seed => (x, z, c, u) => { const q = noise(x * .8 + seed, z * .8), p = noise(x * .3 + seed, z * .3 + 4); c.copy(C.clay).lerp(C.ash, q).lerp(C.char, p * .7); return (q - .5) * .7 + p * .9 - smooth(u, .8, 1) * .5; };
const LAND = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });

// ---------- What stands on it ----------
const puffy = () => { const k = new Kit(); k.coarse = 1; k.tube('cloth', '#6b4630', [[0, -.2, 0], [.06, .5, .02], [-.02, 1.05, 0]], .16, { taper: .6, sides: 7 }); k.lumps('cloth', '#3f8a3a', [[0, 1.5, 0, .72, [1.1, .85, 1.1]], [.5, 1.25, .2, .45], [-.48, 1.3, -.15, .48], [.05, 1.3, -.5, .44]]); k.lumps('cloth', '#7cc04a', [[-.08, 1.95, .05, .5, [1.1, .75, 1.1]], [.38, 1.6, .3, .32], [-.35, 1.65, .25, .34]]); return k; };
const thorn = () => { const k = new Kit(), w = '#33242c'; k.tube('cloth', w, [[0, -.2, 0], [.12, .6, 0], [-.05, 1.2, .1], [.2, 1.9, .05]], .14, { taper: .2, sides: 7, len: 16 }); for (let i = 0; i < 5; i++) { const a = i * 2.3, y = .7 + i * .24; k.tube('cloth', w, [[0, y, 0], [cos(a) * .4, y + .3, sin(a) * .4], [cos(a) * .62, y + .7, sin(a) * .5]], .06, { taper: .1, sides: 5 }); } return k; };
function castle() { // white towers, blue roofs, gold on every point
  const k = new Kit(), st = ['#dcdbe8', '#cfcde0', '#e8e7f0'], roof = '#2a5fd0', dark = '#1c418f', gold = '#f4b93e';
  const tower = (x, z, r, hgt, cap = 1.9, y0 = 0) => {
    k.cyl('cloth', st[1], [x, y0 + hgt / 2 - .6, z], r, r * 1.14, hgt + 1.2, { seg: 14, paint: (a, b, d, c) => { if (Math.floor((b + 40) * 2.2) % 2 && Math.floor(Math.atan2(d, a) * 3.5 + 20) % 2) c.multiplyScalar(.88); } }); k.cyl('cloth', st[2], [x, y0 + hgt, z], r * 1.26, r * 1.02, .34, { seg: 14 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.box('cloth', st[2], [x + sin(a) * r * 1.15, y0 + hgt + .3, z + cos(a) * r * 1.15], [r * .46, .36, .16], .03, { r: [0, a, 0] }); }
    k.add('glaze', new THREE.ConeGeometry(r * 1.2, r * cap * 1.75, 14), roof, { p: [x, y0 + hgt + .25 + r * cap * .87, z], paint: (a, b, d, c) => { if (Math.floor((b + 20) * 3.4) % 2) c.set(dark); } }); const top = y0 + hgt + .25 + r * cap * 1.75; k.cyl('metal', gold, [x, top + .2, z], .035, .06, .7, { seg: 7 }); k.ball('metal', gold, [x, top, z], .13); k.add('metal', new THREE.OctahedronGeometry(.14), gold, { p: [x, top + .6, z], s: [1, 1.6, 1] });
    for (let i = 0; i < 6; i++) { const a = i * 1.7 + x, y = y0 + hgt * (.3 + (i % 3) * .24); k.box('glow', '#ffd58a', [x + sin(a) * r * 1.04, y, z + cos(a) * r * 1.04], [.17, .42, .06], .05, { r: [0, a, 0], g: .55 }); }
  };
  const wall = (x1, z1, x2, z2, hgt = 2.2) => { const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), m = [(x1 + x2) / 2, hgt / 2 - .5, (z1 + z2) / 2]; k.box('cloth', st[0], m, [.55, hgt + 1, L], .04, { r: [0, a, 0] }); for (let i = 0; i < L / .62; i++) { const u = (i + .5) / Math.floor(L / .62 + 1); k.box('cloth', st[2], [x1 + (x2 - x1) * u, hgt + .18, z1 + (z2 - z1) * u], [.6, .4, .34], .03, { r: [0, a, 0] }); } };
  const ringOf = [[4.6, 0], [2.6, 3.9], [-2.2, 4.1], [-4.7, .4], [-2.6, -3.8], [2.4, -3.9]]; ringOf.forEach(([x, z], i) => { const [a, b] = ringOf[(i + 1) % 6]; wall(x, z, a, b); tower(x, z, .82, 3.5 + (i % 2) * .7); });
  k.box('cloth', st[0], [0, 1.8, 0], [4.2, 5, 3.4], .08); k.add('glaze', new THREE.CylinderGeometry(.1, 2.5, 1.7, 4), roof, { p: [0, 5.1, 0], r: [0, Math.PI / 4, 0], s: [1.15, 1, .95] }); tower(0, -.4, 1.35, 8.2, 2.1); tower(1.9, 1.5, .78, 6.2); tower(-1.9, 1.3, .7, 5.4); tower(1.3, -1.9, .62, 7.0); tower(-1.5, -1.8, .66, 6.6); tower(.6, -.2, .34, 3.2, 2, 8.4);
  for (const [x, z, a] of [[1.35, 4.45, .25], [.1, 1.75, 0], [-1.0, 4.5, .1]]) { k.box('cloth', roof, [x, 1.75, z + .12], [.7, 1.7, .05], .02, { r: [0, a, 0] }); k.cyl('metal', gold, [x, 1.95, z + .17], .2, .2, .04, { r: [Math.PI / 2, 0, 0] }); } k.box('cloth', '#5a3a25', [.2, .65, 4.35], [1.15, 1.9, .3], .4); k.box('glow', '#ffc56a', [0, 3.4, 1.72], [.8, 1.1, .05], .3, { g: .6 }); return k;
}
function stronghold() { // spikes, hides, tusks and a forge that never goes out
  const k = new Kit(), wood = ['#5a3820', '#4a2c1b', '#6e4629'], iron = '#4b4752', bone = '#eadcb6', red = '#b9281c';
  const cone = (a, b, r, col = bone, seg = 7) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); k.add('cloth', new THREE.ConeGeometry(r, d.length(), seg), col, { p: A.add(B).multiplyScalar(.5).toArray(), r: [e.x, e.y, e.z] }); };
  k.add('cloth', new THREE.CylinderGeometry(1.7, 3.1, 4.2, 9), wood[0], { p: [0, 1.6, 0], paint: (x, y, z, c) => { if (Math.floor(Math.atan2(z, x) * 5 + 30) % 2) c.set(wood[1]); } }); k.add('cloth', new THREE.ConeGeometry(2.5, 2.6, 9), red, { p: [0, 4.9, 0], paint: (x, y, z, c) => { if (Math.floor(Math.atan2(z, x) * 1.45 + 30) % 2) c.set('#5a1510'); } }); cone([0, 5.9, 0], [0, 8.6, 0], .28, iron); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.tube('cloth', bone, [[cos(a) * 2.2, 3.6, sin(a) * 2.2], [cos(a) * 3.4, 4.0, sin(a) * 3.4], [cos(a) * 3.5, 5.5, sin(a) * 3.5]], .26, { taper: .06, sides: 8 }); }
  for (const s of [-1, 1]) k.tube('cloth', bone, [[s * 2.0, -.2, 2.6], [s * 2.5, 2.4, 3.2], [s * 1.5, 4.2, 3.6], [s * .25, 4.8, 3.7]], .36, { taper: .1, sides: 10, len: 30 }); k.box('glow', '#f2480c', [0, 1.0, 2.75], [1.5, 2.2, .2], .5, { g: .45 }); skullOf(k, [0, 3.1, 2.55], .62, { eyes: '#ff8a2c', horns: true });
  for (const [x, z, y] of [[4.3, 1.4, 4.6], [-4.4, 1.0, 5.2], [3.2, -3.4, 5.4], [-3.2, -3.5, 4.4]]) { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; k.tube('cloth', wood[i % 3], [[x + cos(a) * .95, -.6, z + sin(a) * .95], [x + cos(a) * .55, y, z + sin(a) * .55]], .13, { sides: 6 }); } k.box('cloth', wood[2], [x, y, z], [1.9, .22, 1.9], .04, { r: [0, .2, 0] }); k.add('cloth', new THREE.ConeGeometry(1.35, 1.5, 6), red, { p: [x, y + 1.75, z] }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; k.cyl('cloth', wood[1], [x + cos(a) * .75, y + .55, z + sin(a) * .75], .07, .07, 1.1, { seg: 5 }); } cone([x, y + 2.3, z], [x, y + 3.6, z], .12, iron); k.ball('glow', '#ff9a3c', [x, y + .5, z], .28, 1, { g: .7 }); k.box('cloth', red, [x, y - 1.2, z + 1.0], [.8, 1.9, .05], .02); }
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; if (Math.abs(Math.atan2(cos(a), sin(a))) < .3) continue; const r = 5.7 + (i % 3) * .1, q = 1.9 + (i % 4) * .22; cone([cos(a) * r, -.6, sin(a) * r], [cos(a) * r * 1.05, q, sin(a) * r * 1.05], .3, wood[i % 3], 6); } return k;
}
function gate() { // the Rift stands between two horned pillars
  const k = new Kit(), st = '#8a82a6', dark = '#5d5578', R = 4.6; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = i % 2 ? 1 : 1.12; k.box('cloth', i % 2 ? st : dark, [cos(a) * R, 5.2 + sin(a) * R, 0], [1.05 * q, 1.12, 1.15 * q], .08, { r: [0, 0, a] }); if (i % 2) k.box('glow', '#8dff5a', [cos(a) * R, 5.2 + sin(a) * R, .62], [.34, .34, .05], .05, { r: [0, 0, a + .78], g: .55 }); if (i % 4 === 1) { const A = [cos(a) * (R + .4), 5.2 + sin(a) * (R + .4), 0], B = [cos(a) * (R + 1.5), 5.2 + sin(a) * (R + 1.5), 0]; crystal(k, '#a05cff', A, B, .24, .5); } }
  for (const s of [-1, 1]) { k.box('cloth', dark, [s * 5.1, 1.1, 0], [2.0, 4.2, 2.2], .15); k.box('cloth', st, [s * 5.1, 3.3, 0], [2.3, .5, 2.5], .1); k.tube('cloth', '#2f2944', [[s * 5.2, 3.4, 0], [s * 6.9, 5.6, .2], [s * 7.0, 8.6, .1], [s * 5.4, 11.2, 0]], .62, { taper: .06, sides: 10, len: 40 }); for (let i = 0; i < 3; i++) k.box('glow', '#8dff5a', [s * 5.1, .5 + i * .8, 1.13], [.5, .3, .05], .04, { g: .5 }); } for (let i = 0; i < 4; i++) k.box('cloth', i % 2 ? st : dark, [0, .55 - i * .3, 1.2 + i * .75], [6.4 + i * .5, .34, .85], .05); return k;
}
function vortex() {
  return new THREE.Mesh(new THREE.CircleGeometry(4.25, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, power: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xy / 4.25; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float t, power; ${NOISE} void main(){ float r = length(p), a = atan(p.y, p.x), w = a + 3.6 * pow(1. - r, 1.4) * 2. + t * (.55 + power * .5); vec2 q = vec2(cos(w), sin(w)) * r; float m = fbm(q * 3.2 + t * .1), arm = .5 + .5 * sin(w * 3. + m * 5.5 + r * 5.); vec3 c = mix(vec3(.05,.02,.16), vec3(.12,.95,.30), smoothstep(.35, .95, arm * .7 + m * .55)); c = mix(c, vec3(.62,.22,1.1), smoothstep(.45, .75, fbm(q * 4.4 - t * .15)) * .75 * r); c += vec3(1.1,1.5,.7) * pow(max(0., 1. - r * 1.25), 3.) * (1.3 + power * 1.6 + .2 * sin(t * 3.)); c += vec3(.5,1.4,.4) * smoothstep(.80, 1., r) * .8; gl_FragColor = vec4(c * (1. + power * .7), smoothstep(1., .97, r));
      #include <colorspace_fragment>
    }` }));
}

export class RealmWorld extends World {
  flakes(v) { this.motes.material.uniforms.px.value = v; }
  burst(p, ...o) { if (p.y > -.62) super.burst(p, ...o); } // sparks have no floor to fall on down there

  build(scene) {
    this.fog = new THREE.FogExp2('#4c3560', .0098); this.side = 1; this.hot = { 1: 1, [-1]: .3 }; this.power = 0; this.fx = [];
    this.sky = sky(this.fog); this.sky.renderOrder = -9; scene.add(this.sky); this.sea = clouds(this.fog); this.sea.renderOrder = -8; this.sea.position.y = -10.5; scene.add(this.sea);
    scene.add(new THREE.HemisphereLight('#cbbcff', '#6b4a52', .5)); const key = this.key = new THREE.SpotLight('#ffdcb0', 4.2, 0, .43, .75, 0);
    key.position.set(13, 13.5, 3.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.camera.near = 8; key.shadow.camera.far = 36;
    const rim = new THREE.DirectionalLight('#7f8cff', .95); rim.position.set(-9, 9, -14); const dusk = new THREE.DirectionalLight('#ff9a6a', .55); dusk.position.set(-14, 5, -3); scene.add(key, rim, dusk);
    this.island(); this.props(); this.far(); this.rift(); this.motesIn(); this.dragon = new Dragon(this); this.troops = {};
  }
  halo(x, y, z, s, color, a) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ color, map: this.glowMap ||= canvasTexture(128, (g, q) => { const r = g.createRadialGradient(q / 2, q / 2, 0, q / 2, q / 2, q / 2); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.3, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, q, q); }), transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); this.scene.add(m); return m; }

  island() {
    const edge = 8.9, paint = (x, z, c, u) => { const r = ring(x, z), o = scorch(x, z), q = noise(x * 2.3, z * 2.3), p = noise(x * .7 + 40, z * .7); c.copy(C.grass).lerp(C.lush, q * .9).lerp(C.dry, smooth(p, .5, .75) * .5); const b = new THREE.Color().copy(C.clay).lerp(C.ash, smooth(q, .2, .7)).lerp(C.char, smooth(p, .45, .7) * .8); c.lerp(b, o).lerp(C.earth, smooth(u, .93, 1) * .7 * (1 - o)); return landAt(x, z); };
    const geo = isle(edge * 1.14, 3.7, { depth: 11, rows: 46, under: 22, seg: 190, top: paint, inner: .46 }), uv = [], a = geo.attributes.position; for (let i = 0; i < a.count; i++) uv.push(a.getX(i) / 4.4, (a.getZ(i) + a.getY(i)) / 4.4); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const grit = canvasTexture(512, (g, s) => { g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, s, s); for (let i = 0; i < 1100; i++) { const x = rand(0, s), y = rand(0, s), r = rand(2, 12), v = rand() < .5 ? 80 : 255; for (const u of [-s, 0, s]) for (const w of [-s, 0, s]) { g.fillStyle = `rgba(${v},${v},${v},.2)`; g.beginPath(); g.ellipse(x + u, y + w, r, r * .55, i, 0, 7); g.fill(); } } }); grit.wrapS = grit.wrapT = THREE.RepeatWrapping;
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: grit, bumpMap: grit, bumpScale: 3, roughness: .93 })); land.receiveShadow = true; this.scene.add(land);
    // lava in the cracks of the burnt half
    this.lava = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 w; uniform float t, k; ${NOISE} void main(){ vec2 p = w.xz * .62 + (vec2(n(w.xz * 1.7), n(w.xz * 1.7 + 9.)) - .5) * .5; p.y += w.y * .5; float d = crack(p), o = 1. - smoothstep(-2.6, -.2, w.z + (n(w.xz * .5) - .5) * 3.), pulse = .65 + .35 * sin(t * 1.1 + n(w.xz * .6) * 9.), hot = smoothstep(.055, .0, d), glow = smoothstep(.22, .0, d); gl_FragColor = vec4((vec3(2.4,1.0,.22) * hot + vec3(.85,.16,.03) * glow * .55) * o * pulse * k * smoothstep(-9., -.5, w.y), 1.);
        #include <colorspace_fragment>
      }` })); this.scene.add(this.lava);
    // a spring on one side, a lava spring on the other, both running over the edge
    const at = (x, z, y = .05) => [x, landAt(x, z) + y, z]; this.flows = [flow([at(-6.1, 2.1), at(-7.4, 2.5), at(-8.7, 2.7), [-9.9, landAt(-9.5, 2.8) - .1, 2.8], [-10.7, -2.2, 2.9], [-11.0, -6, 3], [-11.1, -11, 3]], 1.0, [[.03, .22, .42], [.10, .48, .72], [.85, .98, 1.1]], 1.5), flow([at(6.1, -2.1), at(7.4, -2.5), at(8.7, -2.7), [9.9, landAt(9.5, -2.8) - .1, -2.8], [10.7, -2.2, -2.9], [11.0, -6, -3], [11.1, -11, -3]], 1.05, [[.55, .05, .01], [1.7, .42, .04], [2.6, 1.5, .4]], .75)]; for (const f of this.flows) this.scene.add(f);
    const L = new THREE.PointLight('#ff6a24', 9, 9, 1.6); L.position.set(8.2, .7, -2.7); this.scene.add(L);
    const spring = new Kit(); for (const [x, z, col] of [[-6.05, 2.1, '#8f8aa6'], [6.05, -2.1, '#3b3038']]) for (let i = 0; i < 9; i++) { const w = i / 9 * TAU, r = rand(.42, .6); spring.lumps('cloth', col, [[x + cos(w) * r, landAt(x, z) + .02, z + sin(w) * r, rand(.12, .22), [1.2, .8, 1]]]); } const s = spring.mesh(); s.castShadow = false; this.scene.add(s);
    // grass and flowers
    const blade = new Kit(); for (let i = 0; i < 4; i++) blade.add('cloth', new THREE.ConeGeometry(.028, .24, 4).translate(0, .1, 0), i % 2 ? '#7fb83e' : '#4f8f32', { p: [cos(i * 1.6) * .05, 0, sin(i * 1.6) * .05], r: [sin(i * 1.6) * .35, 0, -cos(i * 1.6) * .35] });
    const bloom = new Kit(); bloom.cyl('cloth', '#4f8f32', [0, .09, 0], .009, .012, .2, { seg: 5 }); for (let i = 0; i < 5; i++) bloom.ball('cloth', '#ffffff', [cos(i * 1.257) * .035, .2, sin(i * 1.257) * .035], .026, [1.2, .5, 1.2]); bloom.ball('cloth', '#ffc93c', [0, .21, 0], .02);
    const spread = (kit, n, tints) => { const spots = []; for (let i = 0; i < 9000 && spots.length < n; i++) { const x = rand(-9.6, 9.6), z = rand(-1, 9.6), r = ring(x, z); if (r < 5.55 || r > 8.35 + noise(x, z) * .5 || scorch(x, z) > .3 || Math.abs(z - 2.5) < .75 && x < -5.6) continue; if (tints && noise(x * 1.3, z * 1.3) < .52) continue; spots.push([x, z]); } const { geometry, materials } = kit.build(), m = new THREE.InstancedMesh(geometry, materials, spots.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); spots.forEach(([x, z], i) => { const q = rand(.7, 1.4); m.setMatrixAt(i, M.compose(V(x, landAt(x, z) - .02, z), Q.setFromAxisAngle(UP, rand(0, 6)), V(q, q, q))); if (tints) m.setColorAt(i, new THREE.Color(tints[i % tints.length])); }); m.receiveShadow = true; this.scene.add(m); }; spread(blade, 900); spread(bloom, 190, ['#ffffff', '#8fb8ff', '#ff9ac8', '#ffe08a']);
  }
  props() {
    const k = new Kit(), at = landAt, gold = '#f4b93e', iron = '#4b4752'; this.fires = []; this.cold = FLAME.clone(); this.cold.fragmentShader = FLAME.fragmentShader.replace('vec3(1.15, .34, .02)', 'vec3(.08, .45, 1.25)').replace('vec3(.95, .10, .01)', 'vec3(.20, .12, .95)').replace('vec3(1.35, .88, .20)', 'vec3(.75, 1.20, 1.45)'); this.cold.uniforms = { t: FLAME.uniforms.t };
    for (const [x, z, team] of [[-6.8, 4.9, 1], [6.8, -4.9, -1]]) {
      const y = at(x, z); if (team > 0) { k.turn('cloth', '#d9d8e2', [[.34, 0], [.36, .1], [.2, .2], [.16, .7], [.26, .86], [.38, .92], [.36, 1.0], [0, .96]], { p: [x, y, z], seg: 18 }); k.ring('metal', gold, [x, y + .98, z], .37, .03); k.ring('metal', gold, [x, y + .3, z], .2, .025); } else { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; k.tube('cloth', '#eadcb6', [[x + cos(a) * .5, y - .1, z + sin(a) * .5], [x + cos(a) * .62, y + .6, z + sin(a) * .62], [x + cos(a) * .3, y + 1.35, z + sin(a) * .3]], .07, { taper: .15, sides: 7 }); } k.turn('cloth', iron, [[0, .5], [.3, .55], [.46, .82], [.42, .92], [0, .8]], { p: [x, y, z], seg: 12 }); }
      const f = flames(team > 0 ? this.cold : FLAME); f.position.set(x, y + .86, z); f.scale.setScalar(1.05); this.scene.add(f); const light = new THREE.PointLight(team > 0 ? '#5aa8ff' : '#ff7a2c', 8, 8, 1.7); light.position.set(x, y + 1.8, z); this.scene.add(light); this.fires.push({ p: V(x, y + 1.3, z), light, team, next: 0 });
    }
    // white pillars with the king's banners; tusks and red hides across the board
    for (const x of [-3.4, 3.4]) { const z = 7.0, y = at(x, z); k.cyl('cloth', '#d9d8e2', [x, y + .9, z], .17, .22, 1.9, { seg: 12 }); k.box('cloth', '#eceaf4', [x, y + .06, z], [.62, .2, .62], .04); k.box('cloth', '#eceaf4', [x, y + 1.9, z], [.5, .16, .5], .04); k.add('metal', new THREE.OctahedronGeometry(.17), gold, { p: [x, y + 2.2, z], s: [1, 1.5, 1] }); k.cyl('metal', gold, [x, y + 1.72, z + .25], .025, .025, .8, { r: [0, 0, Math.PI / 2], seg: 7 }); k.add('cloth', new THREE.PlaneGeometry(.62, 1.15), '#2a62d8', { p: [x, y + 1.13, z + .25], paint: (a, b, c, q) => { if (Math.abs(a) > .28 || b < -.5) q.set(gold); } }); k.cyl('metal', gold, [x, y + 1.2, z + .26], .15, .15, .02, { r: [Math.PI / 2, 0, 0] }); }
    for (const x of [-3.4, 3.4]) { const z = -7.0, y = at(x, z); for (const s of [-1, 1]) k.tube('cloth', '#eadcb6', [[x + s * .55, y - .1, z], [x + s * .72, y + 1.1, z], [x + s * .3, y + 2.0, z], [x - s * .08, y + 2.25, z]], .12, { taper: .15, sides: 8, len: 22 }); k.cyl('cloth', '#4a2c1b', [x, y + 1.6, z], .05, .05, 1.2, { r: [0, 0, Math.PI / 2], seg: 7 }); k.add('cloth', new THREE.PlaneGeometry(.8, 1.2, 8, 8), '#b9281c', { p: [x, y + 1.0, z + .06], paint: (a, b, c, q) => { if (b < -.4 && Math.sin(a * 22) > 0) q.set('#5a1510'); } }); skullOf(k, [x, y + 1.15, z + .12], .15, { eyes: '#a4ff3c', horns: true }); }
    // a palisade, two war drums and a pile of skulls
    for (let i = 0; i < 26; i++) { const x = -6.2 + i * .5; if (Math.abs(Math.abs(x) - 3.4) < .9) continue; const z = -7.75 + noise(x, 3) * .3, y = at(x, z); k.add('cloth', new THREE.ConeGeometry(.13, 1.25, 6), i % 2 ? '#4a2c1b' : '#5a3820', { p: [x, y + .5, z], r: [.12, 0, rand(-.12, .12)] }); }
    for (const [x, z] of [[-6.5, -4.6], [-6.75, -5.7]]) { const y = at(x, z); k.cyl('cloth', '#b9281c', [x, y + .3, z], .4, .3, .62, { seg: 14 }); k.cyl('cloth', '#eadcb6', [x, y + .62, z], .41, .41, .05, { seg: 14 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.tube('cloth', '#eadcb6', [[x + cos(a) * .41, y + .6, z + sin(a) * .41], [x + cos(a + .45) * .32, y + .06, z + sin(a + .45) * .32]], .017, { sides: 4, len: 4 }); } } for (const [x, z, r, u] of [[6.5, -6.4, .2, .16], [6.95, -6.2, .18, .14], [6.72, -6.62, .18, .14], [6.72, -6.38, .19, .44]]) skullOf(k, [x, at(6.7, -6.4) + u, z], r, { eyes: '#ff7a24', ry: -.6 });
    // a stand of swords on the kingdom's side
    { const x = 6.6, z = 5.0, y = at(x, z); k.box('cloth', '#7a4a2a', [x, y + .55, z], [.12, .1, 1.3], .02); for (const q of [-.6, .6]) k.box('cloth', '#7a4a2a', [x, y + .3, z + q], [.12, .7, .1], .02); for (let i = 0; i < 4; i++) { const w = z - .42 + i * .28; k.box('metal', '#dfe8f4', [x - .06, y + .42, w], [.025, .85, .075], .01, { r: [0, 0, -.22] }); k.box('metal', gold, [x + .06, y + .88, w], [.05, .04, .2], .01); k.cyl('cloth', '#2a62d8', [x + .09, y + 1.0, w], .022, .022, .2, { seg: 6, r: [0, 0, -.22] }); } }
    for (const [x, z, s] of [[-7.6, -.6, 1], [7.7, .9, .9], [-7.2, -1.7, .7], [7.2, 2.0, .65]]) { const y = at(x, z) - .1; for (let i = 0; i < 5; i++) { const a = i * 1.35, r = i ? .22 * s : 0, q = (i ? rand(.45, .8) : 1.25) * s; crystal(k, i % 2 ? '#7a3cff' : '#b06bff', [x + cos(a) * r, y, z + sin(a) * r], [x + cos(a) * (r + q * .4), y + q, z + sin(a) * (r + q * .4)], .13 * s, .42); } }
    const m = k.mesh(); m.castShadow = false; this.scene.add(m); const tr = puffy().mesh(false); tr.position.set(7.2, at(7.2, 6.7) - .1, 6.7); tr.scale.setScalar(.95); this.scene.add(tr); const th = thorn().mesh(false); th.position.set(-7.1, at(-7.1, -7.0) - .1, -7.0); this.scene.add(th);
  }
  far() {
    const rock = LAND(), add = (geo, x, y, z) => { const m = new THREE.Mesh(geo, rock); m.position.set(x, y, z); this.scene.add(m); return m; }; this.bob = [];
    const put = (kit, x, y, z, s, ry) => { const m = kit.mesh(false); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry; this.scene.add(m); return m; };
    add(isle(9.6, 5.1, { top: meadow(5), depth: 13, seg: 60 }), -30.5, -2.2, -27.9); put(castle(), -30.5, -1.4, -27.9, 1.12, .85); this.halo(-30.5, 3, -27, 30, '#ffb27a', .22);
    add(isle(9.4, 8.3, { top: burnt(8), depth: 14, seg: 60 }), -5.5, -2.4, -40.5); put(stronghold(), -5.5, -1.3, -40.5, 1.16, .18); const forge = new THREE.PointLight('#ff6a24', 60, 22, 1.6); forge.position.set(-4.2, 2.5, -34.5); this.scene.add(forge); this.halo(-5.2, 1.5, -36, 13, '#ff6a24', .4); this.forge = V(-5.5, 7, -40.5); this.smokeIn = 0;
    // a waterfall from the castle, lava from the stronghold
    const w = flow([[-27.6, -1.9, -23], [-26.4, -2.1, -21], [-25.6, -2.7, -19.6], [-25.2, -6, -19], [-25.1, -11, -18.8], [-25, -17, -18.7]], 1.7, [[.05, .28, .5], [.16, .55, .8], [.9, 1.0, 1.1]], 1.3), v = flow([[-.6, -1.9, -36.8], [1.2, -2.2, -35.4], [2.4, -3, -34.6], [2.8, -7, -34.3], [2.9, -17, -34.2]], 1.8, [[.55, .05, .01], [1.7, .42, .04], [2.6, 1.5, .4]], .7); this.flows.push(w, v); this.scene.add(w, v);
    // the rest of the broken land, scattered all round
    const spots = [[24, -4, -14, 5], [31, 3, 4, 4], [20, 5, 17, 2.6], [27, -5, 20, 5.5], [8, -5, 27, 5], [-9, 2, 30, 3.6], [-22, -6, 21, 5.5], [-30, 3, 6, 4], [-24, -5, -3, 4.4], [15, 6, -30, 2.8], [24, 2, -31, 4.6], [-44, 6, -12, 4], [40, 7, -20, 3.4], [2, 7, -58, 4], [-20, 9, -52, 3], [-47, 1, -44, 6]]; const tree = [], dead = [];
    spots.forEach(([x, y, z, r], i) => { const b = i % 3 === 1 || z < -28, m = add(isle(r, i * 2.7 + 1, { top: b ? burnt(i) : meadow(i, .1), depth: r * 1.5, rows: 5, under: 9, seg: 30 }), x, y, z); this.bob.push({ m, y, o: i * 1.3 }); for (let j = 0; j < r * 1.6; j++) { const a = j * 2.4 + i, q = Math.sqrt((j + .5) / (r * 1.6)) * r * .62; (b ? dead : tree).push([m, cos(a) * q, .55, sin(a) * q, rand(.7, 1.25)]); } if (i % 4 === 2) { const c = new Kit(); for (let j = 0; j < 4; j++) crystal(c, j % 2 ? '#7a3cff' : '#5ad0ff', [cos(j * 1.6) * .4, .2, sin(j * 1.6) * .4], [cos(j * 1.6) * 1.1, 2.2 + (j % 2), sin(j * 1.6) * 1.1], .3, .45); const g = c.mesh(false); m.add(g); } });
    for (const [kit, list] of [[puffy(), tree], [thorn(), dead]]) { const { geometry, materials } = kit.build(); for (const [m, x, y, z, s] of list) { const q = new THREE.Mesh(geometry, materials); q.position.set(x, y, z); q.scale.setScalar(s); q.rotation.y = x * 7; m.add(q); } }
    // stepping stones that once were a road to the gate
    const road = new Kit(); for (let i = 0; i < 9; i++) { const u = i / 8, x = -5 - u * 4.6, z = -9.6 - u * 8.4; road.box('cloth', i % 2 ? '#6d6480' : '#5a5270', [x + sin(i * 2.1) * .35, -.9 + sin(i * 1.7) * .25, z], [1.6, .3, .75], .06, { r: [sin(i) * .1, .5 + sin(i * 3) * .15, cos(i * 2) * .1] }); } this.road = put(road, 0, 0, 0, 1, 0);
  }
  rift() {
    const g = this.gate = new THREE.Group(); g.position.set(RIFT.x, -1.6, RIFT.z); g.rotation.y = Math.atan2(-RIFT.x + 4, -RIFT.z); g.scale.setScalar(.86); const m = gate().mesh(false), v = this.vortex = vortex(), land = new THREE.Mesh(isle(7.6, 12.9, { top: (x, z, c, u) => { const y = burnt(4)(x, z, c, u); c.lerp(C.rock2, .5); return y - .6; }, depth: 10, seg: 50 }), LAND()); v.position.y = 5.2; g.add(land, m, v); this.scene.add(g);
    this.riftLight = new THREE.PointLight('#7dff5a', 60, 26, 1.5); this.riftLight.position.copy(g.position).add(V(1.8, 5, 3.4)); this.scene.add(this.riftLight); this.riftHalo = this.halo(RIFT.x, 2.9, RIFT.z, 17, '#6dff5a', .34);
  }
  motesIn() { // embers over the burnt land, blue lights over the meadow
    const n = 460, pos = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { pos.set([rand(-19, 19), rand(0, 13), rand(-19, 19)], i * 3); r[i] = rand(); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('r', new THREE.BufferAttribute(r, 1));
    this.motes = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 } }, vertexShader: 'attribute float r; uniform float t, px; varying float a, w; void main(){ vec3 p = position; w = smoothstep(2., -2., p.z + sin(r * 60.) * 3.); p.y = mod(p.y + t * mix(.12, .55, w) * (.6 + r), 13.) - .7; p.x += sin(t * .5 + r * 40.) * .8; p.z += cos(t * .4 + r * 70.) * .8; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp((.05 + r * .05) * px / -q.z, 1., 11.); a = (.25 + .75 * abs(sin(t * (1. + r) + r * 90.))) * smoothstep(2., 6., -q.z); }', fragmentShader: 'varying float a, w; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(.35,.75,1.5), vec3(1.9,.62,.15), w) * a, smoothstep(.5, .05, d));\n#include <colorspace_fragment>\n}' })); this.motes.frustumCulled = false; this.scene.add(this.motes);
  }

  // ---------- Spells ----------
  // Something short-lived: step(u) runs with u from 0 to 1, then it is gone.
  spell(m, life, step) { if (this.calm) return; this.scene.add(m); step(0); this.fx.push({ m, t: 0, life, step }); }
  ringMap() { return this.ringTex ||= canvasTexture(256, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#000'); q.addColorStop(.62, '#000'); q.addColorStop(.86, '#fff'); q.addColorStop(.92, '#888'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, s, s); }); }
  wave(p, color, size = 1.5) { const m = new THREE.Mesh(this.flat ||= new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), basic({ map: this.ringMap(), color })); m.position.copy(p).setY(.03 + rand(0, .01)); this.spell(m, .55, u => { m.scale.setScalar(.1 + size * (1 - (1 - u) ** 3)); m.material.color.set(color).multiplyScalar(2.2 * (1 - u)); }); }
  sigilMap(side) { return (this.sigils ||= {})[side] ||= canvasTexture(512, (g, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.translate(s / 2, s / 2); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; const circle = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }; circle(240, 7); circle(206, 3); circle(118, 5);
    if (side > 0) { for (let q = 0; q < 2; q++) { g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * TAU + q * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](cos(a) * 204, sin(a) * 204); } g.stroke(); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(cos(a) * 92, sin(a) * 92); g.lineTo(cos(a + .2) * 46, sin(a + .2) * 46); g.lineTo(cos(a - .2) * 46, sin(a - .2) * 46); g.fill(); } }
    else { g.lineWidth = 8; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.beginPath(); g.moveTo(cos(a) * 118, sin(a) * 118); g.lineTo(cos(a + .16) * 158, sin(a + .16) * 158); g.lineTo(cos(a + .02) * 176, sin(a + .02) * 176); g.lineTo(cos(a + .2) * 206, sin(a + .2) * 206); g.stroke(); } g.beginPath(); g.ellipse(0, -14, 56, 50, 0, 0, 7); g.rect(-28, 30, 56, 34); g.fill(); g.fillStyle = '#000'; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * 22, -10, 15, 0, 7); g.fill(); } g.fillRect(-14, 38, 5, 30); g.fillRect(-2, 38, 5, 30); g.fillRect(10, 38, 5, 30); g.fillStyle = '#fff'; }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.save(); g.rotate(a); g.fillRect(-3, -234, 6, 11 + (i * 7 % 3) * 5); g.restore(); } }); }
  sigil(p, side, size = 1, life = 1.4) { const col = side > 0 ? '#58b0ff' : '#7dff2e', m = new THREE.Mesh(this.flat ||= new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), basic({ map: this.sigilMap(side), color: col })); m.position.copy(p).setY(.026); this.spell(m, life, u => { m.rotation.y = u * 2.4 * side; m.scale.setScalar(size * (.35 + .65 * Math.min(1, u * 5))); m.material.color.set(col).multiplyScalar(2.1 * Math.min(1, u * 6, (1 - u) * 2.5)); }); }
  beam(p, side, size = 1) {
    const col = side > 0 ? new THREE.Color(1.5, 1.35, .75) : new THREE.Color(.6, 1.7, .25), geo = this.pillar ||= new THREE.CylinderGeometry(.5, .5, 9, 28, 1, true).translate(0, 4.5, 0), m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, u: { value: 0 }, c: { value: col } }, vertexShader: 'varying vec2 q; varying float f; void main(){ q = uv; vec4 p = modelViewMatrix * vec4(position, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec2 q; varying float f; uniform float k, u; uniform vec3 c; ${NOISE} void main(){ float s = .55 + .45 * n(vec2(q.x * 26., q.y * 4. - u * 9.)); gl_FragColor = vec4(c * s * k * pow(f, 1.6) * smoothstep(1., .15, q.y), 1.);\n#include <colorspace_fragment>\n}` })); m.position.copy(p).setY(0);
    this.spell(m, .85, u => { const U = m.material.uniforms; U.u.value = u; U.k.value = Math.min(1, u * 9) * (1 - u) ** 1.4 * 1.1; m.scale.set(size * (1.25 - u * .7), 1, size * (1.25 - u * .7)); });
  }
  arc(p, n = 3) { // small lightning running over the ground
    const g = new THREE.Group(), mat = this.arcMat ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 4.2, 7), fog: false }); for (let i = 0; i < n; i++) { const a = rand(0, TAU), q = [p.clone().setY(.2)]; for (let j = 1; j < 7; j++) q.push(V(p.x + cos(a + rand(-.35, .35)) * j * .2, rand(.04, .38), p.z + sin(a + rand(-.35, .35)) * j * .2)); const c = new THREE.CurvePath(); for (let j = 0; j < 6; j++) c.add(new THREE.LineCurve3(q[j], q[j + 1])); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 18, .013, 4), mat)); } g.userData.own = true; this.spell(g, .34, u => { g.visible = u < .3 || u > .5 && u < .85; });
  }

  // ---------- What happens during the game ----------
  mood(side, check) { this.side = side; this.check = check; }
  // A piece has been taken: light from above for the kingdom, a falling star for the warband.
  struck(p, side) {
    if (this.calm) return; if (side > 0) { this.beam(p, 1); this.sigil(p, 1, .85, 1.3); this.arc(p, 4); this.burst(p, ARCANE, 40, 1.1, 1.4); this.boom?.('holy', 1); return; }
    const k = this.starKit ||= (() => { const q = new Kit(); q.add('cloth', new THREE.IcosahedronGeometry(.24, 1), '#2a1b18'); for (let i = 0; i < 16; i++) { const v = 1 - i / 8, w = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.4; q.ball('glow', i % 2 ? '#ff5a14' : '#ffb13c', [cos(a) * w * .19, v * .19, sin(a) * w * .19], .08, 1, { g: .9 }); } return q.build(); })(), m = new THREE.Mesh(k.geometry, k.materials), from = p.clone().add(V(-3.2, 8, -2.2)); let hit = false; m.userData.own = true;
    this.spell(m, .3, u => { m.position.lerpVectors(from, p, u); m.rotation.set(u * 9, u * 7, 0); for (let i = 0; i < 2; i++) this.puff(m.position, { size: .42, alpha: .7, rise: .2, life: .8, color: '#ff8a3c', wide: .08 }); if (u >= .97 && !hit) { hit = true; this.wave(p, '#ff7a2a', 2.3); this.burst(p, EMBER, 70, 1.4, 4); this.sigil(p, -1, .85, 1.2); for (let i = 0; i < 6; i++) this.puff(p.clone().setY(.2), { size: .5, alpha: .5, rise: .8, life: 1.6, color: '#5a5058', wide: .3 }); this.boom?.('boom', -1); } });
  }
  riders(side) { // gryphons for the king; for the warband, goblins who have found a new use for their rockets
    if (this.troops[side]) return this.troops[side]; const { body, limbs } = (side > 0 ? gryphon(HUM, true) : MAKE_BOMBER(ORC, true)).rig(), g = new THREE.Group(); g.visible = false;
    g.userData.men = [[0, 0], [1, .6], [-1, .6], [2, 1.2], [-2, 1.2]].map(([off, lag], i) => { const h = new THREE.Group(), tilt = new THREE.Group(), l = {}; tilt.add(new THREE.Mesh(body.geometry, body.materials)); for (const q of limbs) { const m = new THREE.Mesh(q.geometry, q.materials); m.position.set(...q.p); tilt.add(m); l[q.tag] = m; } if (side < 0) { tilt.rotation.x = 1.15; tilt.position.y = -.5; } h.add(tilt); h.scale.setScalar(side > 0 ? 1.45 : 1.2); h.userData = { l, off, lag, o: i * .9 }; g.add(h); return h; }); this.scene.add(g); return this.troops[side] = g;
  }
  // Now and then something flies past: riders, or the dragon coming close to look at the game.
  parade(low = false, side = rand() < .5 ? 1 : -1) { if (this.fly) return; if (!low && (this.turns = (this.turns || 0) + 1) % 2) { this.dragon.visit(); return; } this.fly = { t: 0, low, a: rand(0, 6.28), side }; this.riders(side); if (low) this.dragon.roar(); else this.boom?.(side > 0 ? 'horn' : 'rocket', .5); }

  live(dt, t) {
    const own = this.side; for (const s of [1, -1]) { const goal = s === own ? (this.check ? 1.5 + .8 * sin(t * 7) : 1 + .18 * sin(t * 1.9)) : .3; this.hot[s] += (goal - this.hot[s]) * Math.min(1, dt * 4); } if (this.veins) { this.veins.a.value = this.hot[1]; this.veins.b.value = this.hot[-1]; }
    if (this.calm) return; this.power += ((this.check ? 1 : 0) - this.power) * Math.min(1, dt * 2.5); const tt = [this.sky, this.sea, this.vortex, this.lava, this.motes, ...this.flows]; for (const m of tt) m.material.uniforms.t.value = t; for (const m of [this.sky, this.sea, this.vortex]) m.material.uniforms.power.value = this.power; FLAME.uniforms.t.value = t; if (this.veins) this.veins.t.value = t;
    this.riftLight.intensity = 55 + 9 * sin(t * 3.1) + this.power * 60; this.riftHalo.material.opacity = .30 + .04 * sin(t * 2.3) + this.power * .22;
    if (rand() < dt * (1.2 + this.power * 5)) { const a = rand(0, TAU), c = this.gate.position; this.burst(V(c.x + cos(a) * 3.6, 2.9 + sin(a) * 3.6, c.z + rand(0, 1.5)), FEL, 6, .8, .5); }
    for (const f of this.fires) { const q = .88 + .08 * sin(t * 11 + f.p.x) + .06 * sin(t * 23.7 + f.p.z); f.light.intensity = 8 * q * (own === f.team ? 1.25 : .75); if ((f.next -= dt) < 0) { f.next = .12; this.burst(f.p, f.team > 0 ? ARCANE : EMBER, 1, .32, -.7); } }
    for (const { m, y, o } of this.bob) { m.position.y = y + sin(t * .32 + o) * .45; m.rotation.y = sin(t * .05 + o) * .12; } if ((this.smokeIn -= dt) < 0) { this.smokeIn = .28; this.puff(this.forge, { size: 1.3, alpha: .5, rise: 1.5, life: 6, color: '#5a4450', wide: .5 }); }
    this.fx = this.fx.filter(f => { f.t += dt / f.life; f.step(Math.min(1, f.t)); if (f.t < 1) return true; this.scene.remove(f.m); if (f.m.userData.own) { if (f.m.isGroup) f.m.children.forEach(c => c.geometry.dispose()); } else f.m.material.dispose(); return false; });
    this.dragon.update(dt, t, () => { for (const s of [1, -1]) this.order?.('present', s); }); // both armies raise their weapons at it
    if (!this.fly) return; const f = this.fly, g = this.riders(f.side), R = f.low ? 6.6 : 9.6, H = f.low ? 3.6 : 3.2; f.t += dt / (f.low ? 10 : 11); if (f.t >= 1) { this.fly = null; g.visible = false; return; } g.visible = true;
    for (const h of g.userData.men) { const d = h.userData, l = d.l, way = v => { const a = f.a + v * TAU, r = R + d.off * 1.15; return V(cos(a) * r, H + sin(a * 2 + d.o) * .4 + Math.pow(Math.abs(v * 2 - 1), 5) * 11, sin(a) * r); }, u = f.t - d.lag * .035, flap = sin(t * 8 + d.o); h.visible = u > 0; h.position.copy(way(u)); h.lookAt(way(u + .012)); if (l.wingL) { l.wingL.rotation.set(.45, .25, -.85 + flap * .55); l.wingR.rotation.set(.45, -.25, .85 - flap * .55); l.foreL.rotation.x = l.foreR.rotation.x = .7; l.hindL.rotation.x = l.hindR.rotation.x = .9; l.neck.rotation.x = .3; if (h.visible && rand() < .3) this.burst(h.position, ARCANE, 1, .2, .5); } else { l.legL.rotation.x = sin(t * 23 + d.o) * .4; l.legR.rotation.x = -sin(t * 23 + d.o) * .4; l.armL.rotation.set(-2.6, 0, sin(t * 17 + d.o) * .5); l.head.rotation.x = -.8; if (h.visible) { this.burst(h.position, EMBER, 2, .3, .5); if (rand() < .35) this.puff(h.position, { size: .32, alpha: .5, rise: .2, life: 1.3, color: '#8b8390' }); } } }
  }
}

// ---------- The board: pale stone and dark slate in a frame of two halves, with power running through the cracks ----------
export function makeRealmBoard(world) {
  const group = new THREE.Group(), S = 2048, speck = canvasTexture(512, (g, s) => { g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, s, s); for (let i = 0; i < 1500; i++) { const v = rand() < .5 ? 40 : 255; g.fillStyle = `rgba(${v},${v},${v},${rand(.03, .14)})`; g.beginPath(); g.ellipse(rand(0, s), rand(0, s), rand(1, 14), rand(1, 9), i, 0, 7); g.fill(); } }), gold = '#e8ae3a', iron = '#5a5762';
  const slab = new THREE.Mesh(new RoundedBoxGeometry(10.5, .72, 10.5, 5, .12), new THREE.MeshPhysicalMaterial({ color: '#3a3450', map: speck, bumpMap: speck, bumpScale: 1.5, roughness: .62, clearcoat: .25, clearcoatRoughness: .5 })); slab.position.y = -.44; slab.castShadow = slab.receiveShadow = true; group.add(slab);
  const U = S / 8.24, o = (S - 8 * U) / 2, squares = bump => canvasTexture(S, g => {
    g.fillStyle = bump ? '#808080' : '#1a1524'; g.fillRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round'; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const x = o + f * U, y = o + (7 - r) * U, dark = (r + f) % 2 === 0, m = 5; g.save(); g.beginPath(); g.roundRect(x + m, y + m, U - m * 2, U - m * 2, 9); g.clip(); g.fillStyle = bump ? '#a0a0a0' : dark ? ['#4b4766', '#474360', '#504b6a'][(r * 5 + f) % 3] : ['#d9c9a4', '#d3c19a', '#dfd0ae'][(r * 3 + f) % 3]; g.fillRect(x, y, U, U);
      for (let i = 0; i < 90; i++) { const v = rand() < .5 ? (dark ? '0,0,10' : '90,60,30') : '255,255,255', q = rand(4, 46); g.fillStyle = `rgba(${v},${rand(.02, .08)})`; g.beginPath(); g.ellipse(x + rand(0, U), y + rand(0, U), q, q * rand(.2, .7), rand(0, 3), 0, 7); g.fill(); }
      // a chiselled border, and a cut star or fang in the middle
      const mark = (w, c, dx = 0) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.roundRect(x + 24 + dx, y + 24 + dx, U - 48, U - 48, 6); g.stroke(); const X = x + U / 2 + dx, Y = y + U / 2 + dx; g.beginPath(); if (r < 4) for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU, q = i % 2 ? 16 : 40; g[i ? 'lineTo' : 'moveTo'](X + sin(a) * q, Y - cos(a) * q); } else { for (const s of [-1, 1]) { g.moveTo(X + s * 10, Y + 24); g.quadraticCurveTo(X + s * 46, Y + 16, X + s * 34, Y - 34); g.quadraticCurveTo(X + s * 26, Y, X + s * 10, Y + 6); } } g.stroke(); };
      mark(7, bump ? 'rgba(25,25,25,.85)' : dark ? 'rgba(18,14,34,.55)' : 'rgba(110,78,40,.38)'); if (!bump) mark(3, dark ? 'rgba(170,165,215,.22)' : 'rgba(255,248,225,.5)', 4); g.restore();
    }
  }, !bump);
  const under = new THREE.Mesh(new RoundedBoxGeometry(8.24, .12, 8.24, 2, .02), new THREE.MeshStandardMaterial({ color: '#1a1524', roughness: .9 })); under.position.y = -.0615; under.receiveShadow = true; group.add(under);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(8.24, 8.24), new THREE.MeshStandardMaterial({ map: squares(false), color: '#c9c5cf', bumpMap: squares(true), bumpScale: 3, roughness: .66 })); sheet.rotation.x = -Math.PI / 2; sheet.receiveShadow = true; group.add(sheet);
  world.veins = { t: { value: 0 }, a: { value: 1 }, b: { value: .3 } }; const veins = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, uniforms: world.veins, vertexShader: 'varying vec2 w; void main(){ w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 w; uniform float t, a, b; ${NOISE} void main(){ vec2 c = floor(w + 4.), f = fract(w + 4.); float dark = step(.5, mod(c.x + 7. - c.y + 1., 2.)); float in_ = smoothstep(.02, .10, f.x) * smoothstep(.98, .90, f.x) * smoothstep(.02, .10, f.y) * smoothstep(.98, .90, f.y); vec2 p = w * 1.15 + (vec2(n(w * 2.3), n(w * 2.3 + 9.)) - .5) * .55; float d = crack(p), hot = smoothstep(.030, .004, d), glow = smoothstep(.16, .0, d), o = smoothstep(.9, -.9, w.y + (n(w * 1.3) - .5) * 1.6), run = .55 + .45 * sin(t * 1.4 + n(w * .8) * 12.); vec3 q = mix(vec3(.16,.55,1.5), vec3(1.7,.46,.07), o); gl_FragColor = vec4(q * (hot * .85 + glow * .20) * run * mix(a, b, o) * in_ * mix(.05, 1., dark) * .85, 1.);
      #include <colorspace_fragment>
    }` })); veins.position.y = .0032; group.add(veins);

  // The frame: gold and sapphires on the kingdom's half, iron, spikes and bone on the warband's.
  const k = new Kit(), turn = (i, x, y, z) => { const a = i * Math.PI / 2; return [cos(a) * x + sin(a) * z, y, -sin(a) * x + cos(a) * z]; };
  for (let i = 0; i < 4; i++) for (const h of [-1, 1]) { // each side in two halves; near the kingdom (z > 0) or near the warband
    const mid = turn(i, h * 2.6, 0, 4.9), hum = Math.abs(mid[2]) < .01 ? true : mid[2] > 0, ry = i * Math.PI / 2, col = hum ? gold : '#7f7b8a'; k.box('metal', col, turn(i, h * 2.09, -.03, 4.165), [4.18, .08, .055], .02, { r: [0, ry, 0] }); k.box('metal', col, turn(i, h * 2.6, -.075, 5.15), [5.05, .05, .07], .02, { r: [0, ry, 0] });
    for (let n = 0; n < 6; n++) { const x = h * (.45 + n * .82); if (hum) { const p = turn(i, x, -.42, 5.27); k.box('metal', gold, p, [.62, .36, .05], .03, { r: [0, ry, 0] }); k.box('glaze', '#2a62d8', turn(i, x, -.42, 5.29), [.5, .25, .05], .03, { r: [0, ry, 0] }); k.add('glow', new THREE.OctahedronGeometry(.075), '#6fc4ff', { p: turn(i, x, -.42, 5.325), r: [0, ry, 0], s: [1.2, 1.2, .5], g: .5 }); } else { k.box('cloth', iron, turn(i, x, -.42, 5.27), [.72, .42, .06], .02, { r: [0, ry, 0] }); const A = V(...turn(i, x, -.42, 5.28)), B = V(...turn(i, x, -.40, 5.62)), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())); k.add('cloth', new THREE.ConeGeometry(.09, .36, 7), '#eadcb6', { p: A.add(B).multiplyScalar(.5).toArray(), r: [q.x, q.y, q.z] }); for (const e of [-.29, .29]) k.ball('metal', '#a9a6b4', turn(i, x + e, -.3, 5.31), .03); } } }
  for (const [x, z] of [[-4.93, 4.93], [4.93, 4.93], [-4.93, -4.93], [4.93, -4.93]]) if (z > 0) { k.cyl('metal', gold, [x, -.05, z], .27, .3, .1, { seg: 8 }); k.cyl('glaze', '#2a62d8', [x, .005, z], .2, .22, .05, { seg: 8 }); for (let i = 0; i < 5; i++) { const a = i * 1.3; crystal(k, i % 2 ? '#8f6bff' : '#4fb0ff', [x + (i ? cos(a) * .08 : 0), 0, z + (i ? sin(a) * .08 : 0)], [x + (i ? cos(a) * .2 : 0), i ? .24 + (i % 2) * .06 : .46, z + (i ? sin(a) * .2 : 0)], i ? .045 : .07, .5); } } else { k.cyl('cloth', iron, [x, -.05, z], .28, .32, .12, { seg: 7 }); skullOf(k, [x, .13, z], .155, { eyes: '#ff8a2c', horns: true, ry: x > 0 ? -.6 : .6 }); }
  const m = k.mesh(); group.add(m);
  const T = 2048, W = T / 10.4, labels = canvasTexture(T, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${W * .44}px "Grenze", serif`; g.shadowColor = 'rgba(8,2,20,.9)'; g.shadowBlur = 6; g.shadowOffsetY = 2; for (const q of [0, 1]) { g.save(); g.translate(T / 2, T / 2); g.rotate(q * Math.PI); for (let i = 0; i < 8; i++) { const x = (i - 3.5) * W, n = q ? 7 - i : i; g.fillStyle = '#ffdf9a'; g.fillText('abcdefgh'[n], x, 4.55 * W); g.fillText(String(n + 1), -4.56 * W, -x); } g.restore(); } });
  const text = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4), new THREE.MeshStandardMaterial({ map: labels, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); text.rotation.x = -Math.PI / 2; text.position.y = -.074; text.receiveShadow = true; group.add(text); return group;
}

// Footprints that glow: blue circles for the kingdom, claw marks of fire for the warband.
export class SpellCover extends EmberCover {
  ink(side) { return side > 0 ? '90,170,255' : '150,255,60'; }
  glyph(g, U, side) { if (side > 0) { g.beginPath(); g.arc(0, 0, .3 * U, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU, q = (i % 2 ? .11 : .27) * U; g[i ? 'lineTo' : 'moveTo'](sin(a) * q, -cos(a) * q); } g.stroke(); } else for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * .15 * U - .06 * U, -.28 * U); g.quadraticCurveTo(i * .15 * U + .07 * U, 0, i * .15 * U - .02 * U, .28 * U); g.stroke(); } }
}
