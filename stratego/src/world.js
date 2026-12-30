// The field of Waterloo at first light, after a night of rain: two armies drawn up in the mist, a farm on fire, a mill turning on the ridge.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { canvasTexture } from './board.js';
import { FR, UK, TEAM, rider, cannon, flag, tricolour, union } from './figures.js';
import { ranker as ranker44 } from './figures44.js';
import { ARMY } from './armies.js';
import { barrage, fieldGun, clutter44, parked, column, searchlights } from './world44.js';
import { WW2 } from './era.js';
import { SUN, TOD, TOD_GLSL } from './light.js';

export const GROUND = -.62;
const UP = new THREE.Vector3(0, 1, 0), FLASH = ['#fff2c0', '#ffb347', '#ff7a2a'];
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
// What grows, or used to grow, at a spot: trampled rye, mud and wet grass.
const TINT = Object.fromEntries(Object.entries({ mud: '#7a6044', grass: '#7f8f45', lush: '#5f7d3a', rye: '#c29c4c', dark: '#40352a', way: '#a68c64' }).map(([k, v]) => [k, new THREE.Color(v)]));
export let landColour = trampled;
export const paintLand = f => { landColour = f; }; // another country, another colour
function trampled(c, x, z) {
  const r = Math.hypot(x, z), f = noise(x * .11 + 40, z * .11), n = noise(x * .9, z * .9), road = Math.abs(x + 13.5 + Math.sin(z * .08) * 1.5);
  c.copy(TINT.grass).lerp(TINT.lush, noise(x * .3 + 8, z * .3)).lerp(TINT.rye, THREE.MathUtils.smoothstep(f, .45, .58) * THREE.MathUtils.smoothstep(r, 14, 20)).lerp(TINT.mud, THREE.MathUtils.clamp(1.2 - r / 14 + (n - .5) * 1.1, 0, 1)).lerp(TINT.dark, noise(x * 2.3, z * 2.3) * .3);
  return road < 1.7 ? c.lerp(TINT.way, (1 - road / 1.7) * .85) : c;
}
export function groundAt(x, z) {
  const r = Math.hypot(x, z), k = THREE.MathUtils.smoothstep(r, 9, 27);
  return GROUND + (noise(x * .13, z * .13) * 3.2 + noise(x * .4 + 9, z * .4) * .7 - .5) * k + (noise(x * 1.1, z * 1.1) - .5) * .1 + THREE.MathUtils.smoothstep(r, 34, 60) * 3.5 * noise(x * .05 + 3, z * .05);
}
export const NOISE = `float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(floor(i+.5)),h(floor(i+vec2(1.5,.5))),f.x), mix(h(floor(i+vec2(.5,1.5))),h(floor(i+1.5)),f.x), f.y); }
  float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }`;
const END = `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;
export function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, sun: { value: SUN }, ...TOD },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t, day, night, dusk, over, bolt; uniform vec3 sun, moon; ${NOISE}
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.), q = max(dot(v, sun), 0.), side = .5 + .5 * dot(normalize(v.xz + 1e-4), normalize(sun.xz));
        vec3 low = mix(vec3(.50,.38,.46), vec3(1.05,.56,.24), pow(side, 2.5)), c = mix(low, mix(vec3(.30,.34,.52), vec3(.62,.44,.44), side * side), smoothstep(.0, .20, y)); c = mix(c, vec3(.13,.23,.44), smoothstep(.14, .55, y)); c = mix(c, vec3(.05,.10,.25), smoothstep(.45, 1., y));
        vec3 blue = mix(mix(vec3(.66,.76,.86), vec3(.34,.54,.84), smoothstep(.0, .24, y)), vec3(.12,.30,.68), smoothstep(.16, .8, y)), dark = mix(mix(vec3(.050,.066,.125), vec3(.024,.038,.092), smoothstep(.0, .24, y)), vec3(.008,.014,.044), smoothstep(.2, .9, y)); c = mix(c * mix(vec3(1.), vec3(1.10,.74,.86), dusk), blue, day);
        if (night > .01) { vec2 sg = vec2(atan(v.z, v.x) * 40., asin(clamp(v.y, -1., 1.)) * 40.), si = floor(sg); float sh = h(si + 17.), sd = length(fract(sg) - .5 - (vec2(h(si + 3.), h(si + 9.)) - .5) * .6); float m = max(dot(v, moon), 0.); dark += step(.80, sh) * smoothstep(.11 * sh, .0, sd) * vec3(.85,.92,1.1) * (.55 + .45 * sin(t * 2. + sh * 90.)) * smoothstep(.02, .2, y); dark += vec3(.62,.72,.95) * (pow(m, 24.) * .10 + pow(m, 240.) * .28) + vec3(1.25,1.28,1.2) * smoothstep(.99905, .9993, m) * (.80 + .2 * fbm(v.xy * 60.)); c = mix(c, dark, night); }
        // the rain clouds are breaking up, and the sun gets under them
        vec2 g = v.xz / (y + .17); float a = fbm(g * .95 + vec2(t * .010, t * .004)), b = fbm(g * .95 + vec2(t * .010, t * .004) + sun.xz * .13), thick = smoothstep(.44 - .34 * over, .72 - .30 * over, a), lit = clamp((a - b) * 5.5 + .35, 0., 1.);
        vec3 cloud = mix(vec3(.17,.17,.27), vec3(.34,.27,.36), side); cloud += lit * mix(vec3(.40,.24,.28), vec3(1.25,.62,.26), pow(side, 1.6)) * (1. - thick * .35); cloud = mix(cloud * mix(vec3(1.), vec3(1.1,.72,.86), dusk), vec3(.60,.66,.74) + lit * .42, day); cloud = mix(cloud, mix(vec3(.30,.31,.35), vec3(.46,.50,.55), day) * (.72 + .5 * lit), over * .85); cloud = mix(cloud, vec3(.022,.028,.050) + lit * vec3(.045,.055,.090), night) + bolt * vec3(.42,.48,.62) * (.4 + a); c = mix(c, cloud, thick * .88 * smoothstep(.015, .11, y));
        vec2 w = v.xz / (y + .30) * vec2(1.4, 3.6); c += smoothstep(.55, .85, fbm(w + 3.)) * mix(vec3(.42,.26,.24), vec3(.22), day) * smoothstep(.12, .4, y) * (1. - thick) * (1. - night) * (1. - over);
        float shine = (1. - night) * (1. - over * .92) * smoothstep(-.10, .04, sun.y);
        // shafts of light fanning out from behind the clouds
        vec3 r = normalize(cross(vec3(0,1,0), sun)), u = cross(sun, r); float an = atan(dot(v, u), dot(v, r)), ray = fbm(vec2(an * 5.5 + t * .018, t * .02)) * fbm(vec2(an * 13. - t * .01, 4.)); c += vec3(1.,.66,.32) * smoothstep(.16, .42, ray) * pow(q, 5.) * .75 * shine * (1. - day * .85);
        c += mix(vec3(1.,.72,.38), vec3(1.,.95,.84), day) * shine * (smoothstep(.9982, .9988, q) * 2.6 + pow(q, 260.) * .9 + pow(q, 22.) * .34 + pow(q, 5.) * .12); gl_FragColor = vec4(c, 1.);${END}`,
  }));
}
// The mill on the ridge of Mont-Saint-Jean. Its sails are a part of their own.
function mill() {
  const k = new Kit(), brick = ['#a8664a', '#98583e', '#b57355'];
  k.add('cloth', new THREE.CylinderGeometry(1.05, 1.6, 4.6, 20, 18), brick[0], { p: [0, 2.1, 0], paint: (x, y, z, c) => { const r = Math.floor((y + 3) * 5); c.set(brick[(r * 3 + Math.floor(Math.atan2(z, x) * 6 + (r % 2) * .5 + 30)) % 3]); } }); k.cyl('cloth', '#e3d8c2', [0, 4.45, 0], 1.12, 1.12, .2); k.add('cloth', new THREE.SphereGeometry(1.08, 20, 10, 0, 6.3, 0, 1.6), '#4a3a34', { p: [0, 4.5, 0], s: [1, 1.05, 1] });
  k.box('cloth', '#4c3524', [0, .75, 1.45], [.8, 1.5, .3], .04); for (const [y, z] of [[2.2, 1.3], [3.5, 1.14]]) { k.box('cloth', '#f1e9d8', [0, y, z], [.5, .62, .12], .02); k.box('glaze', '#241d1b', [0, y, z + .04], [.36, .48, .12], .01); } k.cyl('cloth', '#3a2a20', [0, 4.75, 1.15], .1, .13, .9, { r: [Math.PI / 2, 0, 0] });
  k.limb('sails', [0, 4.75, 1.55]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, 4.75 + s * u + c * v, 1.55]; k.box('cloth', '#4a3526', at(1.75, 0), [3.4, .09, .09], .01, { r: [0, 0, a] }); k.box('cloth', '#ece2cb', at(2.05, .3), [2.5, .5, .025], .005, { r: [.1, 0, a] }); for (let j = 0; j < 6; j++) k.box('cloth', '#5b4331', at(.9 + j * .46, .3), [.035, .56, .05], .005, { r: [0, 0, a] }); k.box('cloth', '#5b4331', at(2.05, .57), [2.5, .035, .05], .005, { r: [0, 0, a] }); } k.ball('metal', '#8a6a3a', [0, 4.75, 1.64], .15); k.limb(); return k;
}

// ---------- Scenery ----------
function oak() {
  const k = new Kit(); k.cyl('cloth', '#3f2d20', [0, .55, 0], .11, .2, 1.3, { seg: 8 });
  for (const [x, y, z, r] of [[0, 1.75, 0, .78], [.55, 1.45, .2, .5], [-.5, 1.5, -.2, .55], [.1, 1.45, -.55, .48], [-.15, 1.4, .55, .46], [.2, 2.3, .1, .5]]) {
    const g = new THREE.IcosahedronGeometry(r, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const q = .86 + noise(a.getX(i) * 6 + x * 9, a.getZ(i) * 6 + a.getY(i) * 5) * .3; a.setXYZ(i, a.getX(i) * q, a.getY(i) * q, a.getZ(i) * q); }
    k.add('cloth', g, '#4b5a2c', { p: [x, y, z], paint: (X, Y, Z, c) => c.offsetHSL(noise(X * 5, Z * 5) * .04 - .02, 0, Y / r * .06) });
  }
  return k;
}
function poplar() {
  const k = new Kit(); k.cyl('cloth', '#4a3525', [0, .3, 0], .07, .12, .8, { seg: 7 });
  const g = new THREE.SphereGeometry(.5, 14, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const q = .85 + noise(a.getX(i) * 9, a.getZ(i) * 9 + a.getY(i) * 8) * .3; a.setXYZ(i, a.getX(i) * q, a.getY(i) * 4.2, a.getZ(i) * q); }
  k.add('cloth', g, '#46582f', { p: [0, 2.6, 0], paint: (X, Y, Z, c) => c.offsetHSL(0, 0, Y * .02 + noise(X * 7, Y * 3) * .05 - .03) }); return k;
}
// La Haye Sainte: whitewashed walls, red tiles, a big gate, and part of the roof gone.
function farm() {
  const k = new Kit(), wall = '#d9cfbb', tile = '#9a4a33', dark = '#1a1412';
  const house = (x, z, w, d, h, ry, burnt) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (a, y, b) => [x + a * c + b * s, y, z - a * s + b * c], r = [0, ry, 0];
    k.box('cloth', wall, at(0, h / 2, 0), [w, h, d], .03, { r }); k.box('cloth', '#8d8372', at(0, .15, 0), [w + .08, .3, d + .08], .02, { r });
    const g = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, d * .52]].map(q => new THREE.Vector2(...q))), end = new THREE.ExtrudeGeometry(g, { depth: .08, bevelEnabled: false });
    for (const q of [-w / 2, w / 2 - .08]) k.add('cloth', end, wall, { p: at(q, h, 0), r: [0, ry + Math.PI / 2, 0] });
    const slope = Math.hypot(d / 2, d * .52) + .22, tilt = Math.atan2(d * .52, d / 2), rows = 7, cols = Math.round(w * 1.6);
    for (const f of [-1, 1]) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      if (burnt && f > 0 && Math.hypot(j / cols - .62, (i - 3.5) / 9) < .2 + rand(-.03, .04)) continue;
      const u = (i + .5) / rows * slope, a = (j + .5) / cols * (w + .3) - (w + .3) / 2;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(f * tilt, 0, 0))), e = new THREE.Euler().setFromQuaternion(q);
      k.add('cloth', new THREE.BoxGeometry((w + .3) / cols * .97, .07, slope / rows * 1.12), ['#9a4a33', '#8a3f2b', '#a9563c', '#7c3a29'][Math.floor(rand(0, 4))], { p: at(a, h + d * .52 + .06 - Math.sin(tilt) * u, f * Math.cos(tilt) * u), r: [e.x, e.y, e.z] });
    }
    if (burnt) { k.box('cloth', dark, at(0, h + .1, 0), [w * .9, .2, d * .7], .02, { r }); for (let i = 0; i < 4; i++) k.box('cloth', '#241812', at(w * (.02 + i * .07), h + d * .28, d * .22), [.09, .1, slope * .9], .01, { r: [0, ry, 0] }); k.box('glow', '#ff7a24', at(w * .12, h + .24, d * .18), [w * .24, .08, d * .3], .03, { r, g: .7 }); }
    for (let i = 0; i < Math.round(w / 1.5); i++) { const a = -w / 2 + .8 + i * 1.5; k.box('cloth', '#3d4c3a', at(a, h * .55, d / 2 + .02), [.62, .74, .06], .01, { r }); k.box('glaze', dark, at(a, h * .55, d / 2 + .05), [.42, .58, .04], .01, { r }); }
  };
  house(0, 0, 6.2, 2.8, 2.1, 0, true); house(5.1, 2.7, 6.0, 2.6, 1.9, Math.PI / 2); house(-3.2, 3.4, 3.2, 2.2, 1.6, Math.PI / 2);
  // yard wall and gate
  for (const [x, w] of [[-1.2, 2.6], [3.2, 2.2]]) { k.box('cloth', wall, [x, .8, 6.1], [w, 1.6, .3], .02); k.box('cloth', tile, [x, 1.64, 6.1], [w + .1, .12, .5], .02); }
  k.box('cloth', wall, [1.1, 1.3, 6.1], [2.1, 2.6, .4], .03); k.box('cloth', tile, [1.1, 2.66, 6.1], [2.4, .16, .7], .02); k.box('cloth', '#4c3524', [1.1, .95, 6.32], [1.4, 1.9, .08], .02);
  k.box('cloth', '#a9917a', [-1.7, 3.95, -.3], [.6, 1.5, .6], .03);
  for (let i = 0; i < 26; i++) k.lumps('cloth', i % 3 ? '#a79c88' : '#8a4532', [[rand(-2, 4), .06, rand(1.7, 3.4), rand(.07, .2), [1.2, .7, 1]]]);
  return k;
}
function tent(c) {
  const k = new Kit(), a = WW2 ? (c.hat ? c.leg : c.us ? '#9a955c' : '#85929b') : '#e4dcc6', b = WW2 ? (c.hat ? c.cloak : c.us ? '#7d7a45' : '#6b7882') : c.fr ? '#4a6fb8' : '#b8514c';
  const cone = new THREE.ConeGeometry(1.1, 1.5, 16, 1, true); k.add('cloth', cone, a, { p: [0, 1.15, 0], paint: (x, y, z, col, i) => { if (Math.floor(i / 6) % 4 === 0) col.set(b); } });
  k.cyl('cloth', a, [0, .22, 0], 1.1, 1.14, .46, { seg: 16 }); k.add('cloth', new THREE.ConeGeometry(.34, 1.05, 3), '#2a2019', { p: [0, .5, 1.0], r: [-.24, 0, 0], s: [1, 1, .3] });
  k.cyl('cloth', '#5a3d27', [0, 1.98, 0], .03, .03, .3); k.add('cloth', new THREE.ConeGeometry(.1, .36, 4), b, { p: [.18, 2.05, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, .3] });
  return k;
}
// A soldier in the ranks, simple enough to draw by the hundred.
function ranker(c) {
  const k = new Kit(), box = (col, p, s) => k.add('cloth', new THREE.BoxGeometry(...s), col, { p });
  for (const s of [-1, 1]) { box(c.trim, [s * .07, .3, 0], [.11, .26, .13]); box(c.boot, [s * .07, .1, .02], [.11, .2, .17]); box(c.main, [s * .2, .6, .03], [.09, .34, .12]); }
  k.add('cloth', new THREE.CylinderGeometry(.13, .15, .42, 7), c.main, { p: [0, .62, 0] }); box(c.trim, [0, .66, .11], [.13, .26, .06]); box('#8a5a36', [0, .68, -.17], [.2, .2, .1]);
  k.add('cloth', new THREE.IcosahedronGeometry(.115, 1), c.skin, { p: [0, .95, 0] }); k.add('cloth', new THREE.CylinderGeometry(.13, .12, .22, 8), c.felt, { p: [0, 1.12, 0] }); box(c.plume, [0, 1.3, .07], [.045, .15, .045]);
  k.add('cloth', new THREE.CylinderGeometry(.016, .02, .85, 4), '#6b4a30', { p: [.21, .86, .07], r: [-.12, 0, 0] }); k.add('metal', new THREE.ConeGeometry(.016, .24, 4), '#dfe5ee', { p: [.21, 1.4, .0], r: [-.12, 0, 0] });
  return k;
}
function clutter(k) { // round the board: baskets of earth, drums, shot, a barrel
  const gabion = (x, z, h = .95) => {
    const y = groundAt(x, z); k.cyl('cloth', '#7a5a38', [x, y + h / 2, z], .42, .38, h, { seg: 18, paint: (X, Y, Z, c) => { if ((Math.floor((Y + 1) * 16) + Math.floor(Math.atan2(Z, X) * 5)) % 2) c.multiplyScalar(.62); } });
    k.ring('cloth', '#8f6c45', [x, y + h, z], .42, .045); k.lumps('cloth', '#54412c', [[x, y + h, z, .37, [1, .4, 1]]]);
  };
  const D = 9.6; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    gabion(sx * D, sz * D); gabion(sx * (D - .95), sz * (D + .2), .85); gabion(sx * (D + .15), sz * (D - .95), .88);
    const fr = sz > 0, c = fr ? FR : UK, x = sx * (D - .15), z = sz * (D - 2.1), y = groundAt(x, z);
    k.cyl('glaze', c.main, [x, y + .3, z], .27, .27, .42, { seg: 24 }); for (const h of [.1, .5]) k.cyl('cloth', c.trim, [x, y + h, z], .285, .285, .06, { seg: 24 }); k.cyl('cloth', '#efe6d0', [x, y + .53, z], .26, .26, .02, { seg: 24 });
    for (const a of [.5, -.4]) k.tube('cloth', '#8a5a36', [[x - .2, y + .565, z + a * .3], [x + .3, y + .6, z - a * .3]], .016, { sides: 5 });
    const bx = sx * (D + 1.4), bz = sz * (D - 1.4), by = groundAt(bx, bz);
    for (let i = 0; i < 10; i++) { const l = i < 6 ? 0 : i < 9 ? 1 : 2, q = [[-.2, -.13], [0, -.13], [.2, -.13], [-.1, .05], [.1, .05], [0, .22], [-.1, -.07], [.1, -.07], [0, .1], [0, 0]][i]; k.ball('glaze', '#25272e', [bx + q[0], by + .1 + l * .16, bz + q[1]], .1); }
  }
  for (const [x, z] of [[-12, 2], [12.2, -2.5]]) { const y = groundAt(x, z); k.turn('cloth', '#7a4d2c', [[0, 0], [.3, 0], [.38, .4], [.3, .8], [0, .8]], { p: [x, y, z], sharp: true, seg: 18 }); for (const h of [.14, .66]) k.ring('metal', '#6b6f78', [x, y + h, z], .345, .02); }
}
function balloon() { // the French army really did fly one
  const k = new Kit(), g = new THREE.SphereGeometry(1, 40, 24), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const y = a.getY(i), q = y < 0 ? 1 - y * y * .45 : 1; a.setXYZ(i, a.getX(i) * q, y * 1.18, a.getZ(i) * q); } g.computeVertexNormals();
  k.add('cloth', g, '#2f62cc', { paint: (x, y, z, c) => { if (Math.abs(y - .1) < .16) c.set('#f0b64c'); else if (Math.sin(Math.atan2(z, x) * 8) > .3) c.set('#e8dfc8'); } });
  for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283; k.tube('cloth', '#6b4a30', [[Math.cos(q) * .62, -.86, Math.sin(q) * .62], [Math.cos(q) * .2, -1.75, Math.sin(q) * .2]], .012, { sides: 4 }); }
  k.box('cloth', '#8a5f38', [0, -1.9, 0], [.44, .32, .44], .05); k.box('cloth', '#c3212d', [0, -1.78, 0], [.48, .07, .48], .02); return k;
}


export class World {
  constructor(calm) { this.scene = new THREE.Group(); this.calm = calm; this.t = 0; this.makeSmoke(); this.makeSparks(); this.build(this.scene); }
  // Pixels per unit at one metre, for the sizes of flakes and puffs.
  px(v) { this.smoke.material.uniforms.px.value = v; this.embers.material.uniforms.px.value = v; }

  build(scene) {
    this.fog = new THREE.FogExp2('#8d7176', .0125); this.sky = sky(); scene.add(this.sky);
    scene.add(this.hemi = new THREE.HemisphereLight('#c9d6f2', '#7a5c3c', .72)); this.soaks = []; this.beamK = this.glowK = 1; // weather.js turns these with the hour
    const key = this.key = new THREE.SpotLight('#ffe0b0', 4.4, 0, .49, .7, 0);
    key.position.set(13, 14.5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.camera.near = 8; key.shadow.camera.far = 38;
    const low = this.low = new THREE.DirectionalLight('#ffab62', 1.5); low.position.copy(SUN).multiplyScalar(20).setY(6); scene.add(key, low);

    // Trampled rye, mud and wet grass.
    const geo = new THREE.PlaneGeometry(170, 170, 220, 220).rotateX(-Math.PI / 2), a = geo.attributes.position, col = new Float32Array(a.count * 3), c = new THREE.Color();
    for (let i = 0; i < a.count; i++) {
      const x0 = a.getX(i), z0 = a.getZ(i), k = .3 + .7 * Math.max(Math.abs(x0), Math.abs(z0)) / 85, x = x0 * k, z = z0 * k; a.setXYZ(i, x, groundAt(x, z), z); landColour(c, x, z); col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a.getX(i) / 9, a.getZ(i) / 9);
    const soil = this.soil = canvasTexture(1024, (g, s) => {
      g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, s, s); const round = (x, y, f) => { for (const u of [-s, 0, s]) for (const v of [-s, 0, s]) f(x + u, y + v); };
      for (let i = 0; i < 1500; i++) { const x = rand(0, s), y = rand(0, s), r = rand(3, 22), v = rand() < .55 ? 60 : 250, q = rand(.1, .38); round(x, y, (X, Y) => { g.fillStyle = `rgba(${v},${v},${v},${q})`; g.beginPath(); g.ellipse(X, Y, r, r * .6, i, 0, 7); g.fill(); }); }
      for (let i = 0; i < 2600; i++) { const x = rand(0, s), y = rand(0, s), w = rand(0, 6.28), l = rand(8, 30), v = rand() < .4 ? 255 : 80; round(x, y, (X, Y) => { g.strokeStyle = `rgba(${v},${v},${v},.42)`; g.lineWidth = 2; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(w) * l, Y + Math.sin(w) * l); g.stroke(); }); }
    }); soil.wrapS = soil.wrapT = THREE.RepeatWrapping;
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: soil, roughness: .92 })); land.receiveShadow = true; scene.add(land); this.soaks.push(land.material);

    this.trees(); this.armies(); this.fires = [];
    const still = (kit, x, z, s = 1, ry = 0, sink = .05) => { const m = kit.mesh(); m.castShadow = false; m.position.set(x, groundAt(x, z) - sink, z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); return m; };
    still(farm(), 16, -18, 1.12, -.5, .15); this.roof = new THREE.Vector3(16.6, groundAt(16, -18) + 3.4, -17.2); this.roofPuff = 0; const glow = this.glow = new THREE.PointLight('#ff8a3a', 24, 15, 1.8); glow.position.set(15.5, 3.2, -14); scene.add(glow);
    for (const [x, z, ry] of [[-6.5, 22, 2.6], [-2.6, 23.6, 3.0], [1.6, 23, 3.3], [5.4, 22.2, 3.6]]) still(tent(TEAM[1]), x, z, 1.25, ry); for (const [x, z, ry] of [[-7.5, -22.5, .5], [-3.6, -24, .2], [.5, -23.4, -.1], [4.4, -23.5, -.3]]) still(tent(TEAM[-1]), x, z, 1.25, ry);
    { const kit = mill(), { body, limbs } = kit.rig(), g = new THREE.Group(), x = -22, z = -26, y = groundAt(x, z) - .3; g.add(new THREE.Mesh(body.geometry, body.materials)); this.sails = new THREE.Mesh(limbs[0].geometry, limbs[0].materials); this.sails.position.set(...limbs[0].p); g.add(this.sails); g.position.set(x, y, z); g.scale.setScalar(1.55); g.rotation.y = .72; scene.add(g); }
    const k = new Kit(); WW2 ? clutter44(k, groundAt) : clutter(k); const m = k.mesh(); m.castShadow = false; scene.add(m); this.colours(); this.guns(); this.camp(-3.5, 13.8); this.camp(3.8, -14);
    const b = this.balloon = (WW2 ? barrage() : balloon()).mesh(false); b.scale.setScalar(2.4); scene.add(b); this.troops = {}; this.makeEmbers(); this.makeGrass(); this.makePuddles(); this.makeMist(); this.makeBirds();
    if (WW2) { parked(scene, groundAt); this.beams = searchlights(scene, groundAt); this.beams(2); }
  }
  makeGrass() { // tufts of wet rye all over the near field
    const k = new Kit(); for (let i = 0; i < 6; i++) k.add('cloth', new THREE.ConeGeometry(.022, .42, 3).translate(0, .19, 0), i % 3 ? '#a3a352' : '#cdb062', { p: [Math.cos(i * 1.1) * .07, 0, Math.sin(i * 1.1) * .07], r: [Math.sin(i * 1.1) * .4, 0, -Math.cos(i * 1.1) * .4] });
    const { geometry, materials } = k.build(), list = []; for (let i = 0; i < 6000 && list.length < 1500; i++) { const a = rand(0, 6.283), r = 8.6 + rand() ** .8 * 17, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 7.3 || noise(x * .5 + 20, z * .5) < .42 || Math.abs(x + 13.5) < 1.8) continue; list.push([x, z]); }
    const m = new THREE.InstancedMesh(geometry, materials, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach(([x, z], i) => { const s = rand(.7, 1.6); m.setMatrixAt(i, M.compose(new THREE.Vector3(x, groundAt(x, z) - .03, z), q.setFromAxisAngle(UP, rand(0, 6)), new THREE.Vector3(s, s, s))); }); m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m);
  }
  makePuddles() { // last night's rain, holding the sky
    const pos = [], uv = [], idx = []; for (let i = 0, n = 0; i < 400 && n < 34; i++) { const a = rand(0, 6.283), r = 8.6 + rand() * 11, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 7.8) continue; n++; const w = rand(.5, 1.5), d = w * rand(.35, .7), t = rand(0, 3), y = groundAt(x, z) + .035, o = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = u * w, Z = v * d; pos.push(x + X * Math.cos(t) - Z * Math.sin(t), y, z + X * Math.sin(t) + Z * Math.cos(t)); uv.push(u, v); } idx.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, this.wet = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { sun: { value: SUN }, ...TOD }, vertexShader: '#include <hills>\nvarying vec2 q; varying vec3 w; void main(){ q = uv; w = position; gl_Position = projectionMatrix * viewMatrix * lift(modelMatrix * vec4(position, 1.)); }', fragmentShader: `varying vec2 q; varying vec3 w; uniform vec3 sun; ${TOD_GLSL} ${NOISE} void main(){ float r = length(q) + (n(w.xz * 2.2) - .5) * .9; vec3 v = normalize(w - cameraPosition), f = reflect(v, vec3(0,1,0)); float s = max(dot(f, sun), 0.), side = .5 + .5 * dot(normalize(f.xz), normalize(sun.xz)), k = .10 + .62 * pow(1. - abs(v.y), 2.5); vec3 c = mix(vec3(.16,.20,.32), vec3(.66,.42,.30), side * side) * k * .72 + vec3(1.,.7,.36) * (pow(s, 90.) * .8 + pow(s, 10.) * .06); gl_FragColor = vec4(tod(c), smoothstep(.92, .58, r) * mix(.62, .85, 1. - abs(v.y)));${END}` })); m.renderOrder = 1; this.scene.add(m);
  }
  makeMist() { // sheets of morning mist lying in the hollows, never over the board itself
    const list = [[-20, 1.2, -14, 26], [14, 1.0, -27, 30], [-3, 1.4, -31, 34], [24, 1.1, 2, 28], [-25, 1.1, 10, 30], [4, 1.2, 29, 32], [-34, 2.4, -33, 40], [28, 2.2, -36, 40]], u = this.mistT = { value: 0 }; this.mist = list.map(([x, y, z, s], i) => { const m = new THREE.Mesh(this.sheet ||= new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: u, o: { value: i * 3.7 }, sun: { value: SUN }, ...TOD }, vertexShader: 'varying vec2 q; varying vec3 w; void main(){ q = uv * 2. - 1.; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec2 q; varying vec3 w; uniform float t, o; uniform vec3 sun; ${TOD_GLSL} ${NOISE} void main(){ float a = fbm(vec2(q.x * 3. + t * .035 + o, q.y * 1.1 + o)), e = smoothstep(1., .35, abs(q.x)) * smoothstep(1., .1, abs(q.y + .15)); vec3 v = normalize(w - cameraPosition); float s = pow(max(dot(v, sun), 0.), 4.); gl_FragColor = vec4(tod(mix(vec3(.50,.43,.50), vec3(1.05,.68,.42), .25 + s * .75)), smoothstep(.30 - .2 * haze, .75 - .25 * haze, a) * e * (.62 + .28 * haze) * (1. - .55 * day * (1. - haze)) * smoothstep(3., 12., distance(w, cameraPosition)));${END}` })); m.position.set(x, groundAt(x, z) + y, z); m.scale.set(s, 5.2, 1); m.rotation.y = Math.atan2(x, z); m.renderOrder = 4; this.scene.add(m); return m; });
  }
  makeBirds() { // crows, put up by the first guns
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .34, .07, 0, 0, -.07, 0, 0, .07, 0, 0, 0, 0, -.42, -.07, 0, 0, 0, 0, .13, .42, 0, .10, 0, 0, -.13, .42, 0, .10, .95, 0, -.16, .30, 0, -.12, 0, 0, .13, 0, 0, -.13, -.42, 0, .10, -.42, 0, .10, -.30, 0, -.12, -.95, 0, -.16], 3)); this.birds = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: this.mistT }, vertexShader: 'uniform float t; void main(){ vec3 p = position; float o = instanceMatrix[3][0] * .7 + instanceMatrix[3][1]; float w = t * (6.5 + mod(float(gl_InstanceID), 5.) * .5) + float(gl_InstanceID) * 2.1, glide = smoothstep(-.3, .4, sin(t * .7 + float(gl_InstanceID) * 1.3)); p.y += abs(p.x) * mix(.22, sin(w) * .75, glide); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(.045, .035, .05, 1.); }' }), 26); this.birds.frustumCulled = false; this.scene.add(this.birds);
  }
  dawn(dt, t) {
    this.sails.rotation.z = -t * .42; this.mistT.value = t; const M = this.M ||= new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Vector3(), way = (i, v) => { const a = v * .16 + (i % 5) * .11 + Math.floor(i / 13) * 3.1, r = 20 + (i % 7) * 1.1 + Math.sin(v * .3 + i) * 2; return [Math.cos(a) * r, 8.5 + (i % 4) * .7 + Math.sin(v * .5 + i * 1.7) * 1.1, Math.sin(a) * r]; };
    for (let i = 0; i < 26; i++) { p.set(...way(i, t)); q.set(...way(i, t + .15)); M.lookAt(q, p, UP).setPosition(p); this.birds.setMatrixAt(i, M); } this.birds.instanceMatrix.needsUpdate = true;
  }

  makeSmoke() {
    const n = this.mn = WW2 ? 900 : 420, geo = new THREE.BufferGeometry(); this.mi = 0; this.mv = Array.from({ length: n }, () => ({ life: 0 }));
    this.mp = new Float32Array(n * 3).fill(-99); this.ma = new Float32Array(n * 2); this.mc = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.mp, 3)); geo.setAttribute('sa', new THREE.BufferAttribute(this.ma, 2)); geo.setAttribute('tint', new THREE.BufferAttribute(this.mc, 3));
    this.smoke = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { px: { value: 1 }, ...TOD },
      vertexShader: 'attribute vec2 sa; attribute vec3 tint; uniform float px; varying float a; varying vec3 c; varying float k; void main(){ vec4 q = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * q; gl_PointSize = min(sa.x * px / -q.z, 400.); a = sa.y; c = tint; k = position.x * 3. + position.z * 5.; }',
      fragmentShader: `varying float a; varying vec3 c; varying float k; uniform float night, bolt;
        void main(){ vec2 p = gl_PointCoord - .5; float w = atan(p.y, p.x), d = length(p) * (1. + .13*sin(w*3. + k) + .08*sin(w*5. - k*2.)); float s = smoothstep(.5, .08, d);
          gl_FragColor = vec4(c * (.82 + .3*(-p.y + .5)) * mix(vec3(1.), vec3(.30,.38,.58), night) * (1. + bolt), a * s);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.smoke.frustumCulled = false; this.smoke.renderOrder = 5; this.scene.add(this.smoke);
  }
  puff(p, { size = .16, color = '#b9b6c8', alpha = .8, rise = .5, life = 2.2, wide = .03 } = {}) {
    const j = this.mi = (this.mi + 1) % this.mn, c = new THREE.Color(color);
    this.mp.set([p.x + rand(-wide, wide), p.y, p.z + rand(-wide, wide)], j * 3); this.mc.set([c.r, c.g, c.b], j * 3);
    this.mv[j] = { life, max: life * rand(.8, 1.2), size: size * rand(.8, 1.25), alpha, rise: rise * rand(.8, 1.2), o: rand(0, 6) }; this.mv[j].life = this.mv[j].max;
  }
  smokeStep(dt) {
    for (let j = 0; j < this.mn; j++) {
      const s = this.mv[j]; if (s.life <= 0) continue; s.life -= dt; const k = 1 - Math.max(0, s.life) / s.max;
      if (s.life <= 0) { this.mp[j * 3 + 1] = -99; this.ma[j * 2 + 1] = 0; continue; }
      this.mp[j * 3] += (.1 + .32 * k + Math.sin(this.t * 1.3 + s.o) * .12) * s.rise * dt; this.mp[j * 3 + 1] += s.rise * (1 - k * .55) * dt; this.mp[j * 3 + 2] += Math.cos(this.t + s.o) * .09 * dt;
      this.ma[j * 2] = s.size * (1 + k * 2.6); this.ma[j * 2 + 1] = s.alpha * Math.min(1, k * 7) * (1 - k) ** 1.2;
    }
    for (const q of ['position', 'sa', 'tint']) this.smoke.geometry.attributes[q].needsUpdate = true;
  }

  makeSparks() {
    const n = this.sn = WW2 ? 1300 : 640, geo = new THREE.BufferGeometry();
    this.sp = new Float32Array(n * 3).fill(-99); this.sc = new Float32Array(n * 3); this.sv = Array.from({ length: n }, () => ({ v: new THREE.Vector3(), life: 0, max: 1, g: 6, c: new THREE.Color() })); this.si = 0;
    geo.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.sc, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    q.addColorStop(0, '#fff'); q.addColorStop(.4, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32);
    this.sparks = new THREE.Points(geo, new THREE.PointsMaterial({ size: .17, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false }));
    this.sparks.frustumCulled = false; this.scene.add(this.sparks);
  }
  burst(p, colors, n = 34, power = 1, gravity = 6) {
    for (let i = 0; i < n; i++) {
      const j = this.si = (this.si + 1) % this.sn, s = this.sv[j], a = rand(0, 6.28), u = rand(.3, 1);
      this.sp.set([p.x + rand(-.15, .15), p.y + rand(0, .3), p.z + rand(-.15, .15)], j * 3);
      s.v.set(Math.cos(a) * u * 1.7 * power, rand(1, 3.6) * power, Math.sin(a) * u * 1.7 * power); s.life = s.max = rand(.5, 1.2) * Math.sqrt(power); s.g = gravity;
      s.c.set(colors[i % colors.length]);
    }
  }

  update(dt) { this.t += dt; this.smokeStep(dt); this.sparkStep(dt); this.live(dt, this.t); }
  sparkStep(dt) {
    for (let j = 0; j < this.sn; j++) {
      const s = this.sv[j]; if (s.life <= 0) continue;
      s.life -= dt; s.v.y -= s.g * dt; const k = Math.max(0, s.life / s.max);
      if (s.life <= 0) this.sp[j * 3 + 1] = -99;
      else { this.sp[j * 3] += s.v.x * dt; this.sp[j * 3 + 1] = Math.max(-.55, this.sp[j * 3 + 1] + s.v.y * dt); this.sp[j * 3 + 2] += s.v.z * dt; }
      this.sc[j * 3] = s.c.r * k; this.sc[j * 3 + 1] = s.c.g * k; this.sc[j * 3 + 2] = s.c.b * k;
    }
    this.sparks.geometry.attributes.position.needsUpdate = this.sparks.geometry.attributes.color.needsUpdate = true;
  }

  trees() {
    const spots = []; for (let i = 0; i < 700 && spots.length < 92; i++) {
      const a = rand(0, 6.283), r = 24 + rand() ** .7 * 24, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x - 15, z + 15) < 10 || Math.abs(x + 12.5) < 3 || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 2.6)) continue; spots.push([x, z]);
    }
    const line = []; for (let i = 0; i < 16; i++) { const z = -44 + i * 5.6; if (Math.abs(z) > 9) line.push([-14.9 - Math.sin(z * .08) * 1.5, z]); }
    for (const [kit, list, lo, hi] of [[oak(), spots, 1.3, 2.3], [poplar(), line, 1.15, 1.6]]) {
      const { geometry, materials } = kit.build(), mesh = new THREE.InstancedMesh(geometry, materials, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      list.forEach(([x, z], i) => { const s = rand(lo, hi); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, groundAt(x, z) - .15, z), q.setFromAxisAngle(UP, rand(0, 6)), new THREE.Vector3(s, s * rand(.9, 1.15), s))); });
      mesh.frustumCulled = false; this.scene.add(mesh);
    }
  }
  // The French behind the first player, the British behind the second, three ranks deep.
  armies() {
    for (const [c, dir] of [[TEAM[1], 1], [TEAM[-1], -1]]) {
      const { geometry, materials } = (WW2 ? ranker44 : ranker)(c).build(), list = [], j = WW2 ? .16 : .03;
      for (const cx of [-5.4, 5.4]) for (let rank = 0; rank < 3; rank++) for (let i = 0; i < 15; i++) list.push([cx + (i - 7) * .56 + rand(-j, j), dir * (16.6 + rank * .72 + rand(-j, j))]);
      const mesh = new THREE.InstancedMesh(geometry, materials, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      list.forEach(([x, z], i) => { const s = rand(1.18, 1.3); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, groundAt(x, z) - .03, z), q.setFromAxisAngle(UP, (dir > 0 ? Math.PI : 0) + rand(-j * 2.6, j * 2.6)), new THREE.Vector3(s, s, s))); });
      mesh.frustumCulled = false; this.scene.add(mesh);
    }
  }
  colours() {
    for (const [x, z, f, n] of WW2 ? [[0, 16.4, 1], [0, -16.4, -1], [10.9, 11.2, 1], [-10.9, -11.2, -1]].map(([x, z, s], i) => { const [f, ...n] = i === 2 && ARMY[1].key === 'us' ? [union, 56, 36] : i === 3 && ARMY[-1].key === 'us' ? [union, 56, 36] : ARMY[s].flag; return [x, z, f, n]; }) : [[0, 16.4, tricolour, [24, 10]], [0, -16.4, union, [56, 36]], [10.9, 11.2, tricolour, [24, 10]], [-10.9, -11.2, union, [56, 36]]]) {
      const k = new Kit(); k.cyl('cloth', '#5b3d26', [0, 1.15, 0], .018, .024, 2.3); k.ball('metal', '#f0b64c', [0, 2.33, 0], .045); flag(k, [0, 1.98, 0], .86, .56, f, ...n);
      const m = k.mesh(); m.castShadow = false; m.position.set(x, groundAt(x, z) - .05, z); m.scale.setScalar(2); m.rotation.y = z > 0 ? -.35 : .3; this.scene.add(m); m.userData.high = m.position.y; (this.standards ||= { 1: [], [-1]: [] })[z > 0 ? 1 : -1].push(m);
    }
  }
  guns() {
    this.battery = []; for (const [c, dir] of [[TEAM[1], 1], [TEAM[-1], -1]]) {
      const kit = WW2 ? fieldGun(c) : cannon(c, true), { geometry, materials } = kit.build(); this.tip = kit.marks.tip || [0, .53, .52];
      for (const x of [-16, 13, 15.8, 18.6]) { const m = new THREE.Mesh(geometry, materials), z = dir * (11.4 + (Math.abs(x) - 14) * .3); m.position.set(x, groundAt(x, z), z); m.scale.setScalar(2.1); m.rotation.y = (dir > 0 ? Math.PI : 0) + dir * x * .02; m.userData.home = z; this.scene.add(m); this.battery.push({ m, dir, back: 0 }); }
    }
    this.nextShot = 3; this.nextVolley = 6; this.flash = new THREE.PointLight('#ffb45a', 0, 16, 1.7); this.scene.add(this.flash);
  }
  camp(x, z) {
    const k = new Kit(), y = groundAt(x, z); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.cyl('cloth', '#2b1c13', [x + Math.cos(a) * .16, y + .16, z + Math.sin(a) * .16], .05, .06, .62, { r: [Math.sin(a) * -.95, 0, Math.cos(a) * .95], seg: 7 }); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.lumps('cloth', '#5f5a55', [[x + Math.cos(a) * .52, y + .05, z + Math.sin(a) * .52, .13, [1, .8, 1]]]); }
    k.ball('glow', '#ff7a1c', [x, y + .12, z], .2, [1, .5, 1], { g: .8 }); const m = k.mesh(); m.castShadow = false; this.scene.add(m);
    this.fires.push({ p: new THREE.Vector3(x, y + .25, z), next: 0 });
  }

  // A squadron at the gallop; whose side it rides for depends on who is winning.
  squadron(side) {
    if (this.troops[side]) return this.troops[side];
    if (WW2) { const g = column(side); this.scene.add(g); return this.troops[side] = g; }
    const kit = rider(side > 0 ? FR : UK, true), body = kit.build(''), limbs = [...kit.rig().limbs, kit.part('tail')], g = new THREE.Group(); g.visible = false;
    g.userData.men = Array.from({ length: 7 }, (_, i) => {
      const h = new THREE.Group(), b = new THREE.Mesh(body.geometry, body.materials); h.add(b); h.userData.limbs = {}; h.userData.o = i * 1.3; h.userData.lag = i * .02 + (i % 2) * .008; h.userData.off = [(0), 1.5, -1.5, .4, 1.9, -1.1, .6][i];
      for (const l of limbs) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); h.add(m); h.userData.limbs[l.tag] = m; } h.scale.setScalar(1.45); g.add(h); return h;
    });
    this.scene.add(g); return this.troops[side] = g;
  }
  parade(low = false, side = rand() < .5 ? 1 : -1) { if (!this.fly) { this.fly = { t: 0, low, a: rand(0, 6.28), side }; this.squadron(side); } }
  fire(gun = this.battery[Math.floor(rand(0, this.battery.length))]) {
    const m = gun.m, tip = new THREE.Vector3(...this.tip).multiplyScalar(2.1).applyAxisAngle(UP, m.rotation.y).add(m.position), dir = new THREE.Vector3(0, .1, 1).applyAxisAngle(UP, m.rotation.y);
    gun.back = 1; this.burst(tip, FLASH, 22, .8, 3); this.flash.position.copy(tip); this.flash.intensity = 60;
    for (let i = 0; i < 9; i++) this.puff(tip.clone().addScaledVector(dir, i * .3), { size: .75 + i * .09, alpha: .62, rise: .55, life: 4.5, color: '#9d948c', wide: .2 });
    this.boom?.('far');
  }
  // A whole battalion lets go along its front rank.
  volley(dir = rand() < .5 ? 1 : -1, cx = rand() < .5 ? -5.4 : 5.4) {
    for (let i = 0; i < 15; i++) { const x = cx + (i - 7) * .56, z = dir * 15.8, p = new THREE.Vector3(x, groundAt(x, z) + 1.12, z); if (i % 2) this.burst(p, FLASH, 3, .4, 3); this.puff(p, { size: .62, alpha: .55, rise: .45, life: 3.6, color: '#a39b92', wide: .2 }); }
    this.boom?.('volley');
  }

  makeEmbers() {
    const n = 260, pos = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { pos.set([rand(-20, 20), rand(0, 12), rand(-20, 20)], i * 3); r[i] = rand(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('r', new THREE.BufferAttribute(r, 1));
    this.embers = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 1 } },
      vertexShader: `attribute float r; uniform float t, px; varying float a; varying float w;
        void main(){ vec3 p = position; p.y = mod(p.y + t*(.18 + r*.35), 12.) - .5; p.x += sin(t*.4 + r*40.)*.9 + t*.0; p.z += cos(t*.33 + r*70.)*.9; w = step(.62, r);
          vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp((.022 + r*.03) * px / -q.z, 1., 7.); a = (.25 + .5*abs(sin(t*2. + r*90.))) * smoothstep(2., 6., -q.z) * smoothstep(11.5, 7., p.y); }`,
      fragmentShader: `varying float a; varying float w; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(.42,.38,.35), vec3(1.6,.62,.18), w), a * mix(.55, 1., w) * smoothstep(.5, .1, d));
        #include <colorspace_fragment>
      }` }));
    this.embers.frustumCulled = false; this.scene.add(this.embers);
  }

  live(dt, t) {
    const b = this.balloon; b.position.set(-13 + Math.sin(t * .05) * 2, 9.6 + Math.sin(t * .4) * .35, -30); b.rotation.y = t * .04;
    this.flash.intensity *= Math.exp(-dt * 9);
    for (const g of this.battery) if (g.back > .001) { g.back *= Math.exp(-dt * 2.2); g.m.position.z = g.m.userData.home + g.dir * g.back * .7; }
    if (this.beams && !this.calm) this.beams(t, this.beamK);
    if (this.calm) { if (!this.once) { this.once = true; this.dawn(0, 3); } return; }
    this.sky.material.uniforms.t.value = this.embers.material.uniforms.t.value = t;
    if ((this.roofPuff -= dt) < 0) { this.roofPuff = .14; this.puff(this.roof, { size: 1.35, alpha: .6, rise: 1.5, life: 6.5, color: '#5b5350', wide: .5 }); if (rand() < .35) this.burst(this.roof, FLASH, 2, .7, .8); }
    this.glow.intensity = (21 + Math.sin(t * 11) * 3 + Math.sin(t * 23) * 3) * this.glowK;
    for (const f of this.fires) { if ((f.next -= dt) < 0) { f.next = .1; this.burst(f.p, FLASH, 1, .33, -.6); if (rand() < .3) this.puff(f.p, { size: .4, alpha: .3, rise: .9, life: 3, color: '#8b837c' }); } }
    if ((this.nextVolley -= dt) < 0) { this.nextVolley = rand(7, 13); this.volley(); }
    if ((this.nextShot -= dt) < 0) { this.nextShot = rand(5, 10); this.fire(); }
    this.dawn(dt, t);
    if (!this.fly) return;
    const f = this.fly, R = f.low ? 10.4 : 22.5, g = this.squadron(f.side); f.t += dt / (f.low ? 10 : 15); if (f.t >= 1) { this.fly = null; g.visible = false; return; }
    g.visible = true;
    for (const h of g.userData.men) {
      const u = f.t * 1.16 - h.userData.lag * (f.low ? 1.6 : .8), at = v => { const q = f.a + v * 6.283, r = R + h.userData.off * .7 + (f.low ? 0 : Math.sin(q * 3) * .6); return new THREE.Vector3(Math.cos(q) * r, 0, Math.sin(q) * r); }, p = at(u), q = t * 13 + h.userData.o, up = Math.abs(Math.sin(q / 2));
      p.y = groundAt(p.x, p.z) + up * .3 - (u < .04 || u > 1 ? 3 : 0); h.visible = u > .02 && u < 1; h.position.copy(p); h.lookAt(at(u + .01).setY(p.y)); h.rotateX(-Math.cos(q / 2) * Math.sign(Math.sin(q / 2)) * .14);
      if (WW2) { p.y = groundAt(p.x, p.z) + .02 + Math.abs(Math.sin(q * 2)) * .03 - (u < .04 || u > 1 ? 3 : 0); h.position.copy(p); h.lookAt(at(u + .01).setY(p.y)); h.rotateZ(Math.sin(q) * .02); const l = h.userData.limbs, w = t * 26; for (const k of ['axF', 'axB', 'wheelF', 'wheelB', 'wheelS']) if (l[k]) l[k].rotation.x = w; if (l.sack) l.sack.rotation.set(.2, Math.sin(t * 20 + h.userData.o) * .2, 0); if (h.visible && rand() < .45) this.puff(p.clone().setY(groundAt(p.x, p.z) + .15), { size: .5, alpha: .4, rise: .3, life: 1.7, color: '#8f7d62', wide: .25 }); continue; }
      const l = h.userData.limbs, s = Math.sin(q); l.foreL.rotation.x = -.5 + s * .8; l.foreR.rotation.x = -.35 + Math.sin(q + .7) * .8; l.hindL.rotation.x = .35 - s * .8; l.hindR.rotation.x = .2 - Math.sin(q + .7) * .8; l.tail.rotation.set(-.7, 0, Math.sin(t * 8 + h.userData.o) * .3);
      if (h.visible && rand() < .35) this.puff(p.clone().setY(groundAt(p.x, p.z) + .1), { size: .4, alpha: .4, rise: .25, life: 1.6, color: '#7c6a52', wide: .2 });
    }
  }
}
