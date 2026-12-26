// Life in the snow round the Christmas board: igloos, snowmen, campfires and Santa's sleigh waiting with its reindeer.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { knight, RED } from './pieces.js';

const ICE = '#b4c5ea', SNOW = '#cfdaf2', GOLD = '#ffc34d', FIRE = ['#ffd27a', '#ff9a3c', '#ff6a1f'];

// Lean first, then turn to face outwards.
const lean = (e, a) => { const r = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(-e, a, 0, 'YXZ'))); return [r.x, r.y, r.z]; };

// ---------- Igloo: courses of snow blocks round a dark dome, with a tunnel and a lamp burning inside ----------
function igloo() {
  const k = new Kit(), R = 1.7, tint = new THREE.Color();
  const block = (p, r, s) => { tint.set(ICE).lerp(new THREE.Color('#8fa5d6'), rand(0, .42)); k.box('cloth', '#' + tint.getHexString(), p, s, .06, { r }); };
  k.add('cloth', new THREE.SphereGeometry(R - .08, 28, 12, 0, 6.2832, 0, Math.PI / 2), '#5d74ad', {});
  for (let row = 0; row < 6; row++) {
    const e = .1 + row * .235, y = Math.sin(e) * R, q = Math.cos(e) * R, n = Math.max(5, Math.round(q * 6.283 / .72));
    for (let i = 0; i < n; i++) { const a = (i + (row % 2) * .5) / n * 6.283; if (row < 4 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .36) continue; block([Math.sin(a) * q, y, Math.cos(a) * q], lean(e, a), [q * 6.283 / n - .03, .375, .24]); }
  }
  k.add('cloth', new THREE.CylinderGeometry(.42, .5, .2, 12), ICE, { p: [0, R + .0, 0] }); k.lumps('cloth', SNOW, [[0, R + .1, 0, .3, [1.3, .4, 1.3]]]);
  // the way in
  for (const z of [1.72, 2.12]) for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI; block([Math.cos(a) * .72, Math.sin(a) * .8 + .02, z], [0, 0, a - Math.PI / 2], [.37, .24, .38]); }
  k.add('glow', new THREE.CircleGeometry(.64, 24, 0, Math.PI), '#ff9b3d', { p: [0, 0, 1.75], s: [1, 1.1, 1], g: .75, paint: (x, y, z, c) => c.multiplyScalar(1.15 - Math.hypot(x, y - .2) * 1.05) });
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .5) continue; k.lumps('cloth', SNOW, [[Math.sin(a) * (R + .12), -.05, Math.cos(a) * (R + .12), rand(.26, .42), [1.25, .5, 1.25]]]); }
  // skis and a pole left by the door, and a lantern
  for (const [x, c] of [[1.12, '#c4161f'], [1.3, '#c4161f']]) k.tube('glaze', c, [[x, -.1, 1.75], [x + .05, 1.0, 1.55], [x + .07, 1.85, 1.42], [x + .07, 2.05, 1.52]], .045, { sides: 6 });
  k.cyl('glaze', '#4a2f1f', [-1.15, .5, 1.95], .03, .03, 1.2); k.cyl('metal', GOLD, [-1.15, 1.32, 1.95], .02, .13, .1); k.cyl('glow', '#ffb648', [-1.15, 1.16, 1.95], .09, .08, .22, { g: 1.5 }); k.cyl('metal', GOLD, [-1.15, 1.03, 1.95], .12, .1, .04);
  return k;
}

// ---------- Snowmen ----------
function snowman({ scarf = '#c4161f', hat = 'top', stick = false }) {
  const k = new Kit(), coal = '#15131a';
  k.ball('cloth', SNOW, [0, .4, 0], .5, [1, .9, 1]); k.ball('cloth', SNOW, [0, 1.04, 0], .36, [1, .94, 1]); k.lumps('cloth', SNOW, [[-.4, .06, .1, .2, [1.3, .6, 1]], [.38, .05, -.12, .22, [1.3, .6, 1]]]);
  for (const [y, z] of [[1.18, .32], [1.02, .352], [.86, .325]]) k.ball('glaze', coal, [0, y, z], .038);
  k.ring('cloth', scarf, [0, 1.33, 0], .2, .07); k.box('cloth', scarf, [.14, 1.14, .3], [.13, .36, .05], .02, { r: [-.12, 0, .16] }); k.box('cloth', '#fff1dc', [.165, 1.0, .317], [.135, .05, .055], .01, { r: [-.12, 0, .16] });
  const twig = (s, tag, up) => {
    const a = [s * .3, 1.1, .04], b = [s * .66, 1.1 + up, .14], c = [s * .88, 1.16 + up * 1.7, .2]; k.limb(tag, a); k.tube('cloth', '#4b3020', [a, b, c], .028, { taper: .5, sides: 6 });
    k.tube('cloth', '#4b3020', [b, [s * .78, 1.3 + up, .1]], .017, { taper: .5, sides: 5 }); k.ball('cloth', scarf, c, .075, [1, 1.15, .8]);
    if (stick && s > 0) { k.tube('cloth', '#6b4630', [c, [s * .8, 1.02, .75], [s * .72, .92, 1.15]], .014, { sides: 5 }); k.cyl('cloth', '#fff4e2', [s * .725, .925, 1.13], .055, .055, .1, { r: [1.3, 0, 0], seg: 12 }); k.cyl('cloth', '#d79a5a', [s * .71, .905, 1.2], .056, .056, .03, { r: [1.3, 0, 0], seg: 12 }); }
    k.limb();
  };
  twig(-1, 'armL', .12); twig(1, 'armR', stick ? -.04 : .06);
  k.limb('head', [0, 1.4, 0]); k.ball('cloth', SNOW, [0, 1.56, 0], .26);
  for (const s of [-1, 1]) { k.ball('glaze', coal, [s * .09, 1.63, .23], .034); k.ball('cloth', '#e88d8d', [s * .16, 1.52, .2], .036, [1, .7, .5]); }
  for (let i = 0; i < 5; i++) { const a = (i - 2) * .36; k.ball('glaze', coal, [Math.sin(a) * .13, 1.5 - Math.cos(a) * .045, .243 - Math.abs(a) * .03], .018); }
  k.add('cloth', new THREE.ConeGeometry(.04, .3, 10), '#ff8a2b', { p: [0, 1.56, .38], r: [Math.PI / 2, 0, 0] });
  if (hat === 'top') { k.cyl('glaze', '#1c1a24', [0, 1.77, -.01], .28, .28, .03, { seg: 28, r: [-.06, 0, .06] }); k.cyl('glaze', '#1c1a24', [.01, 1.94, -.02], .185, .17, .34, { seg: 28, r: [-.06, 0, .06] }); k.cyl('cloth', scarf, [0, 1.82, -.012], .182, .182, .07, { seg: 28, r: [-.06, 0, .06] }); k.lumps('cloth', '#2f9657', [[.13, 1.84, .13, .045, [1.4, .7, .6]]]); k.ball('glaze', '#e8202a', [.09, 1.84, .165], .025); }
  else if (hat === 'santa') { k.add('cloth', new THREE.ConeGeometry(.22, .42, 20), '#c4161f', { p: [0, 1.93, -.02], r: [-.2, 0, .12] }); k.fluff('#fff4e4', 1.76, .2, .065, 12); k.ball('cloth', '#fff4e4', [-.04, 2.16, -.07], .07); }
  else { k.add('cloth', new THREE.SphereGeometry(.265, 24, 12, 0, 6.2832, 0, Math.PI / 2), scarf, { p: [0, 1.63, -.01], s: [1, 1.05, 1], paint: (x, y, z, c) => { if (Math.floor(y * 16) % 2) c.set('#fff1dc'); } }); k.ring('cloth', scarf, [0, 1.65, -.01], .25, .05); k.ball('cloth', '#fff1dc', [0, 1.95, -.01], .085); for (const s of [-1, 1]) k.ball('cloth', scarf, [s * .26, 1.56, 0], .085, [.6, 1, 1]); }
  k.limb(); return k;
}

// ---------- Campfire ----------
function hearth(seats) {
  const k = new Kit(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; k.lumps('cloth', i % 2 ? '#6d6a78' : '#565463', [[Math.cos(a) * .58, .04, Math.sin(a) * .58, rand(.12, .17), [1, .8, 1]]]); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3; k.cyl('cloth', i % 2 ? '#4a2c1b' : '#5b3822', [Math.cos(a) * .17, .25, Math.sin(a) * .17], .055, .07, .72, { r: [Math.sin(a) * -.75, 0, Math.cos(a) * .75], seg: 8 }); }
  k.ball('glow', '#ff4a10', [0, .07, 0], .32, [1, .35, 1], { g: .42 });
  for (const a of seats) { const x = Math.sin(a) * 1.35, z = Math.cos(a) * 1.35; k.cyl('cloth', '#6b4529', [x, .15, z], .19, .19, 1.15, { r: [0, a, Math.PI / 2], seg: 12 }); for (const s of [-1, 1]) k.cyl('cloth', '#c99a66', [x + Math.cos(a) * s * .58, .15, z - Math.sin(a) * s * .58], .165, .165, .02, { r: [0, a, Math.PI / 2], seg: 12 }); k.lumps('cloth', SNOW, [[x + Math.cos(a) * .3, .32, z - Math.sin(a) * .3, .16, [1.5, .35, .9]]]); }
  return k;
}
// Three tongues of flame, bent by the wind on the graphics card.
export const FLAME = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
  vertexShader: `uniform float t; varying float h; varying float f; void main(){ h = position.y; vec3 p = position; float o = modelMatrix[3].x * 3. + modelMatrix[3].z * 5. + position.x * 2.;
      float b = h * h * .22; p.x += sin(t * 9. + o + h * 5.) * b; p.z += cos(t * 7.3 + o * 1.7 + h * 4.) * b; p.y *= .86 + .16 * sin(t * 11. + o) + .1 * sin(t * 17. + o * 2.);
      vec4 q = modelViewMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * normal); f = abs(dot(n, normalize(-q.xyz))); gl_Position = projectionMatrix * q; }`,
  fragmentShader: `varying float h; varying float f; void main(){ float core = smoothstep(.35, 1., f) * smoothstep(.75, .1, h); vec3 c = mix(mix(vec3(1.15, .34, .02), vec3(.95, .10, .01), smoothstep(.3, 1., h)), vec3(1.35, .88, .20), core); gl_FragColor = vec4(c, smoothstep(.05, .5, f) * smoothstep(1.02, .7, h) * .85);
    #include <colorspace_fragment>
  }`,
});
export function flames(mat = FLAME) {
  const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(u, .62)) * .3 * (1 - u * .35) + .002, u)); }
  const g = new THREE.Group(), geo = new THREE.LatheGeometry(pts, 16); for (const [x, z, s, y] of [[-.15, -.08, .75, .85], [.15, -.05, .7, .95], [0, 0, 1.0, 1.35], [.05, .14, .6, .7]]) { const m = new THREE.Mesh(geo, mat); m.position.set(x, .1, z); m.scale.set(s, y, s); g.add(m); }
  return g;
}

// ---------- Santa's sleigh ----------
function sleigh() {
  const k = new Kit(), red = '#c4161f', edge = [[-1.0, .36], [-.2, .33], [.62, .36], [.98, .56], [1.08, .86], [.98, 1.05], [.8, 1.0], [.72, .84], [.46, .7], [.05, .68], [-.3, .84], [-.62, 1.24], [-.96, 1.46], [-1.16, 1.4], [-1.12, 1.0], [-1.08, .6]];
  const shape = new THREE.Shape(); shape.moveTo(...edge[0]); shape.splineThru([...edge.slice(1), edge[0]].map(q => new THREE.Vector2(...q)));
  for (const s of [-1, 1]) {
    k.add('glaze', new THREE.ExtrudeGeometry(shape, { depth: .05, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 40 }), red, { p: [s * .47 + .025, 0, 0], r: [0, -Math.PI / 2, 0] });
    k.tube('metal', GOLD, [...edge, edge[0]].map(([z, y]) => [s * .5, y, z]), .026, { sides: 8, len: 90 });
    // runners that curl up in front, on three struts
    k.tube('metal', GOLD, [[s * .46, .05, -1.25], [s * .46, .04, -.4], [s * .46, .04, .6], [s * .46, .1, 1.15], [s * .46, .36, 1.46], [s * .46, .68, 1.42], [s * .46, .76, 1.2], [s * .46, .62, 1.1], [s * .46, .54, 1.2]], .036, { len: 70 });
    for (const z of [-.8, 0, .7]) k.tube('metal', GOLD, [[s * .46, .05, z - .08], [s * .43, .22, z], [s * .46, .37, z + .05]], .022, { sides: 6 });
    // a gold swirl and bells along the side
    k.tube('metal', GOLD, [[s * .53, .52, .5], [s * .535, .5, .1], [s * .535, .6, -.35], [s * .535, .9, -.62], [s * .535, 1.02, -.8], [s * .535, .9, -.9], [s * .535, .8, -.78]], .018, { sides: 6, len: 50 }); for (let i = 0; i < 5; i++) k.ball('metal', GOLD, [s * .55, .47 + Math.abs(i - 2) * .012, .62 - i * .18], .036);
  }
  k.box('glaze', '#8f0e17', [0, .38, -.02], [.94, .08, 2.0], .03); k.box('glaze', red, [0, .95, -1.08], [.94, 1.0, .08], .03, { r: [-.06, 0, 0] }); k.box('glaze', red, [0, .72, 1.0], [.94, .62, .07], .03, { r: [.12, 0, 0] });
  k.box('cloth', '#1f7a45', [0, .62, -.72], [.84, .2, .56], .08); k.box('cloth', '#1f7a45', [0, 1.06, -.98], [.84, .7, .14], .06); for (const x of [-.22, 0, .22]) for (const y of [.92, 1.18]) k.ball('metal', GOLD, [x, y, -.9], .022);
  for (let i = 0; i < 8; i++) k.lumps('cloth', '#fff4e4', [[-.42 + i * .12, 1.46, -1.1, .075]]);
  // the sack, full to the top, and presents all round it
  k.ball('cloth', '#8a5a33', [0, .92, -.08], .42, [.95, 1.12, .95]); k.ring('cloth', '#6d4425', [0, 1.33, -.08], .24, .05); k.ring('metal', GOLD, [0, 1.27, -.08], .27, .02);
  const gift = (c, r, [x, y, z], w, a = 0, h = w) => { const o = { r: [0, a, 0] }; k.box('glaze', c, [x, y, z], [w, h, w], .02, o); k.box('glaze', r, [x, y, z], [w * .2, h + .012, w + .012], .008, o); k.box('glaze', r, [x, y, z], [w + .012, h + .012, w * .2], .008, o); for (const s of [-1, 1]) k.add('glaze', new THREE.TorusGeometry(w * .17, w * .055, 6, 14), r, { p: [x + s * w * .17, y + h / 2 + w * .12, z], r: [0, 0, s * .5] }); };
  gift('#2f9657', '#ffe9c2', [-.11, 1.45, -.1], .24, .4); gift('#3a7bd5', '#fff', [.14, 1.43, -.02], .2, .9); gift('#ffc34d', red, [.02, 1.47, -.27], .2, .1); gift('#7a4bc0', '#ffd45a', [-.24, .58, .62], .32, .2); gift('#f4e6cf', red, [.2, .56, .66], .28, -.3, .26); gift('#2f9657', '#ffc34d', [.0, .83, .62], .24, .7);
  k.candy([[.28, 1.1, .2], [.3, 1.62, .16], [.27, 1.76, .15], [.18, 1.79, .15], [.12, 1.7, .15]], .03, '#fff6ea', red, 8, { len: 50 });
  // the lantern on the nose
  k.tube('metal', GOLD, [[0, 1.0, 1.02], [0, 1.34, 1.1], [0, 1.4, 1.26], [0, 1.34, 1.33]], .018, { sides: 6 }); k.cyl('metal', GOLD, [0, 1.3, 1.33], .02, .1, .07); k.cyl('glow', '#ffb648', [0, 1.18, 1.33], .07, .065, .17, { g: 1.6 }); k.cyl('metal', GOLD, [0, 1.08, 1.33], .09, .075, .03);
  k.lumps('cloth', SNOW, [[-.46, 0, -.9, .17, [1, .45, 2]], [.46, 0, .2, .16, [1, .45, 2.2]], [.46, 0, -1.2, .18, [1, .5, 1.4]]]);
  // traces to the two reindeer
  for (const s of [-1, 1]) k.tube('cloth', '#5a2d18', [[s * .3, .62, 1.05], [s * .38, .56, 1.7], [s * .36, .74, 2.55]], .016, { sides: 5 });
  return k;
}

// Where everything stands. Nothing taller than a child goes under the strings of lights at 8.6.
const IGLOOS = [[-1.6, -14.2, 1.15, .12], [-14.2, -2.4, 1.2, 1.4], [14, 3.4, 1.05, -1.75], [3.6, 14.4, .95, 3.4]];
const FIRES = [[-7.75, 4.15, .85, [-1.3, -2.8]], [2.6, -11.3, 1.1, [.5, -1.9, 2.9]], [10.9, 5.6, 1.05, [1.3, -.2, -2.2]]];
const SLEIGH = [-7.75, -1.5, 1.12, 0];
const MEN = [
  // x, z, size, facing, looks
  [-8.75, 5.35, .78, 2.35, { scarf: '#c4161f', hat: 'top', stick: true }], [-9.0, 3.2, .62, 1.05, { scarf: '#2f9657', hat: 'beanie' }],
  [7.75, -2.6, .82, -1.35, { scarf: '#7a4bc0', hat: 'santa' }], [8.05, -4.1, .6, -1.0, { scarf: '#3a7bd5', hat: 'beanie' }],
  [-2.9, 7.45, .72, 2.9, { scarf: '#2f9657', hat: 'santa' }], [2.7, 7.6, .8, -2.8, { scarf: '#c4161f', hat: 'top' }],
  [4.6, -11.7, 1.05, -1.3, { scarf: '#2f9657', hat: 'top' }], [12.4, 7.2, 1.0, -2.3, { scarf: '#c4161f', hat: 'santa' }], [-11.6, -5.8, 1.05, 1.1, { scarf: '#3a7bd5', hat: 'top' }],
];
// Trees keep clear of these: x, z, how far.
export const KEEP = [...IGLOOS.map(([x, z, s]) => [x, z, 3.4 * s + 1.2]), ...FIRES.map(([x, z]) => [x, z, 3.2]), [-11.6, -5.8, 2.2]];

export class Village {
  constructor(world, groundAt) {
    const { scene } = this.world = world; this.groundAt = groundAt; this.fires = []; this.men = []; this.deer = [];
    const put = (m, x, z, s, ry, sink = .04, shadow = false) => { m.position.set(x, groundAt(x, z) - sink, z); m.scale.setScalar(s); m.rotation.y = ry; m.castShadow = shadow; m.receiveShadow = false; scene.add(m); return m; };
    const near = (x, z) => Math.hypot(x, z) < 10.5;
    const hut = igloo().build(); for (const [x, z, s, ry] of IGLOOS) { put(new THREE.Mesh(hut.geometry, hut.materials), x, z, s, ry, .12); this.pool(x + Math.sin(ry) * 2.5 * s, z + Math.cos(ry) * 2.5 * s, 2.2 * s, '#ff8a2c', .36); }
    FIRES.forEach(([x, z, s, seats], i) => {
      put(hearth(seats).mesh(), x, z, s, 0, .03, near(x, z)); const f = flames(); f.scale.setScalar(s); f.position.set(x, groundAt(x, z), z); scene.add(f);
      const pool = this.pool(x, z, 3.3 * s, '#ff8026', .6); let light = null; if (i < 2) { light = new THREE.PointLight('#ff8f3c', 9, 9, 1.8); light.position.set(x, groundAt(x, z) + 1.1, z); scene.add(light); }
      this.fires.push({ p: new THREE.Vector3(x, groundAt(x, z) + .4, z), s, pool, light, spark: 0, puff: rand(0, .4), o: i * 2.1 });
    });
    MEN.forEach(([x, z, s, ry, looks], i) => {
      const { body, limbs } = snowman(looks).rig(), g = put(new THREE.Mesh(body.geometry, body.materials), x, z, s, ry, .02, near(x, z)), l = {};
      for (const q of limbs) { const c = new THREE.Mesh(q.geometry, q.materials); c.position.set(...q.p); c.castShadow = near(x, z); g.add(c); l[q.tag] = c; } this.men.push({ g, l, ry, o: i * 1.9, stick: looks.stick, wave: rand(2, 12), w: 0 });
    });
    const [sx, sz, ss, sr] = SLEIGH; put(sleigh().mesh(), sx, sz, ss, sr, .03, true);
    [false, true].forEach((nose, i) => {
      const k = knight(RED, nose, true), whole = k.build(undefined, 'head'), h = k.part('head'), m = put(new THREE.Mesh(whole.geometry, whole.materials), sx + (i ? .34 : -.34), sz + 2.85, 1.12, 0, .1, true), c = new THREE.Mesh(h.geometry, h.materials);
      c.position.set(...h.p); c.castShadow = true; m.add(c); this.deer.push({ m, c, o: i * 2.4, breath: rand(1, 4) });
    });
  }
  // Firelight on the snow: a warm patch that follows the ground.
  pool(x, z, r, color, strength) {
    const geo = new THREE.PlaneGeometry(r * 2, r * 2, 14, 14).rotateX(-Math.PI / 2), a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, this.groundAt(x + a.getX(i), z + a.getZ(i)) + .05);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, k: { value: strength } }, vertexShader: 'varying vec2 u; void main(){ u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 c; uniform float k; varying vec2 u; void main(){ float d = max(0., 1. - length(u) * 2.); gl_FragColor = vec4(c, d * d * k);
        #include <colorspace_fragment>
      }` })); m.position.set(x, 0, z); m.userData.k = strength; this.world.scene.add(m); return m;
  }
  live(dt, t) {
    FLAME.uniforms.t.value = t; const w = this.world;
    for (const f of this.fires) {
      const flick = .86 + .09 * Math.sin(t * 11 + f.o) + .07 * Math.sin(t * 23.7 + f.o * 3); f.pool.material.uniforms.k.value = f.pool.userData.k * flick; if (f.light) f.light.intensity = 9 * flick;
      if ((f.spark -= dt) < 0) { f.spark = rand(.12, .5); w.burst(f.p, FIRE, 2, .42 * f.s, -.5); }
      if ((f.puff -= dt) < 0) { f.puff = .42; w.puff(f.p.clone().setY(f.p.y + .8 * f.s), { size: .3 * f.s, alpha: .22, rise: .8, life: 3, color: '#8d88a0', wide: .06 }); }
    }
    for (const m of this.men) {
      if ((m.wave -= dt) < 0) { m.wave = rand(7, 18); m.w = 2.4; } m.w = Math.max(0, m.w - dt); const up = Math.min(1, m.w * 3, (2.4 - m.w) * 3) * (m.w > 0 ? 1 : 0), sway = Math.sin(t * 1.3 + m.o);
      m.g.rotation.z = sway * .025 + Math.sin(t * 9) * .02 * up; m.l.head.rotation.set(sway * .04, Math.sin(t * .45 + m.o) * .4 * (1 - up), Math.sin(t * .8 + m.o) * .06);
      m.l.armL.rotation.z = -.75 * up + Math.sin(t * 11) * .3 * up + sway * .06; m.l.armR.rotation.z = m.stick ? 0 : -sway * .06; if (m.stick) m.l.armR.rotation.x = Math.sin(t * 1.1) * .05;
    }
    for (const d of this.deer) {
      const nod = Math.max(0, Math.sin(t * .5 + d.o)); d.c.rotation.set(nod * .3, Math.sin(t * .37 + d.o) * .3, 0); d.m.rotation.z = Math.sin(t * .9 + d.o) * .012;
      if ((d.breath -= dt) < 0) { d.breath = rand(2.4, 4.5); for (let i = 0; i < 3; i++) w.puff(new THREE.Vector3(d.m.position.x, d.m.position.y + 1.12, d.m.position.z + .62 + i * .06), { size: .1 + i * .03, alpha: .4, rise: .2, life: 1.2, color: '#d9dbe6', wide: .02 }); }
    }
  }
}
