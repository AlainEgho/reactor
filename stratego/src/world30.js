// The Nile at the end of the age of the pharaohs: pyramids behind the river, a temple, a sphinx that is not asleep, palms, boats, and two armies in the sand.
// Everything that grows or stands here is in ../../egypt, shared with the chess set.
import * as THREE from 'three';
import { Kit, rand, detail, FINISH } from './kit.js';
import { World, sky, groundAt, noise, NOISE, paintLand } from './world.js';
import { canvasTexture } from './board.js';
import { SUN, TOD, TOD_GLSL } from './light.js';
import { NILE } from './era.js';
import { figure } from './world97.js';
import { EGY, ROM, GOLD, LAPIS, TURQ, CARN, finer, spear, banner, rod } from '../../egypt/dress.js';
import { chariot, eques } from '../../egypt/men.js';
import { tiny, sphinx, ballista, siegeTower, bolt } from '../../egypt/engines.js';
import { trumpeter, drummer, standard } from '../../egypt/ranks.js';
import { pyramid, obelisk, temple, colossi, palm, papyrus, lotus, tuft, barque, galley, legionTent, canopy, jars, brazier, rack, camel, croc, ibis, horus, aquilaBird } from '../../egypt/land.js';
import { eagle } from '../../scots/land.js';

const UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z), FLASH = ['#fff2c0', '#ffb347', '#ff7a2a'], SAND = ['#e0bd84', '#c79c5e', '#f0d49c'], SUNNY = ['#fff6d0', '#ffd25a', '#ffab2e'], sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const HALF = 4.6, WATER = -1.05, riverAt = x => -27.5 + 1.7 * sin(x * .09 + .6);
const bankAt = (x, z) => Math.abs(z - riverAt(x)) - HALF;
export function nileAt(x, z) {
  const r = Math.hypot(x, z), dune = smooth(r, 18, 40) * (sin(x * .15 + z * .07 + 2.2 * noise(x * .06, z * .06)) * 1.1 + 1.0); let y = lerp(groundAt(x, z), -.12 + noise(x * .2, z * .2) * .5, smooth(r, 10, 20)) + dune; y = lerp(y, .1 + noise(x * .3, z * .3) * .25, smooth(-z, 16, 22)); if (z < -44) y += smooth(-z, 58, 70) * 1.5;
  return lerp(-1.9, y, smooth(bankAt(x, z), -1.2, 1.5));
}
// ---------- What this field shares with the others that are not in Europe ----------
// The ground: drawn finer near the board; tint gives every spot its colour, tex is laid over it.
export function terrain(world, land, tex, size) {
  const N = 230, geo = new THREE.PlaneGeometry(170, 170, N, N).rotateX(-PI / 2), a = geo.attributes.position, n = N + 1, col = new Float32Array(a.count * 3), run = new Float32Array(a.count), c = new THREE.Color();
  for (let i = 0; i < a.count; i++) { const x0 = a.getX(i), z0 = a.getZ(i), k = .3 + .7 * Math.max(Math.abs(x0), Math.abs(z0)) / 85, x = x0 * k, z = z0 * k, y = land(x, z); a.setXYZ(i, x, y, z); run[i] = i < n ? 0 : run[i - n] + Math.hypot(z - a.getZ(i - n), y - a.getY(i - n)); world.tint(c, x, z, y); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a.getX(i) / size, run[i] / size); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; world.soil = tex;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: .96 })); m.receiveShadow = true; world.scene.add(m); world.soaks.push(m.material); return m;
}
// The same thing in many places, in four quarters of the field, so that the ones behind the camera cost nothing.
export function scatter(scene, kit, all, sink, land) {
  const { geometry, materials } = kit.build(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 4; i++) { const list = all.filter(([x, z]) => (x > 0) + (z > 0) * 2 === i); if (!list.length) continue; const mesh = new THREE.InstancedMesh(geometry, materials, list.length); list.forEach(([x, z, s = 1, ry], j) => mesh.setMatrixAt(j, m.compose(V(x, land(x, z) - sink, z), q.setFromAxisAngle(UP, ry ?? rand(0, TAU)), V(s, s * (ry === undefined ? rand(.88, 1.14) : 1), s)))); mesh.computeBoundingSphere(); scene.add(mesh); }
}
export const lean = (f, v = .5) => { const was = finer(v), k = f(); finer(was); return k; };
// Seven on horses, or whatever they ride, one behind the other round the field.
export function troop(scene, kit, n = 7, size = 1.3) {
  const body = kit.build(''), rig = kit.rig(), limbs = rig.limbs.some(q => q.tag === 'tail') || !kit.pivots.tail ? rig.limbs : [...rig.limbs, kit.part('tail')], g = new THREE.Group(); g.visible = false; g.userData.size = size;
  g.userData.men = Array.from({ length: n }, (_, i) => { const h = new THREE.Group(); h.add(new THREE.Mesh(body.geometry, body.materials)); h.userData.limbs = {}; h.userData.o = i * 1.3; h.userData.lag = i * .02 * 7 / n + (i % 2) * .008; h.userData.off = [0, 1.5, -1.5, .4, 1.9, -1.1, .6][i]; for (const l of limbs) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); h.add(m); h.userData.limbs[l.tag] = m; } h.scale.setScalar(size); g.add(h); return h; }); scene.add(g); return g;
}
// One step of their ride. Returns false when the last one is home.
export function ride(world, dt, t, land, dust, each) {
  const f = world.fly, R = f.low ? 10.9 : 14.6, g = world.squadron(f.side), S = g.userData.size; f.t += dt / (f.low ? 10 : 12); if (f.t >= 1) { world.fly = null; g.visible = false; return false; } g.visible = true;
  for (const h of g.userData.men) {
    const u = f.t * 1.16 - h.userData.lag * (f.low ? 1.6 : 1.2), at = v => { const a = f.a + v * TAU, r = R + h.userData.off * .7; return V(cos(a) * r, 0, sin(a) * r * (f.low ? 1 : .95)); }, p = at(u), k = t * 13 + h.userData.o, up = Math.abs(sin(k / 2)), show = smooth(u, .02, .06) * (1 - smooth(u, .95, 1)), l = h.userData.limbs, s = sin(k), car = !!l.wheels; h.visible = show > .01; h.scale.setScalar(S * show || .001);
    p.y = land(p.x, p.z) + up * (car ? .08 : .26); h.position.copy(p); h.lookAt(at(u + .01).setY(p.y)); if (!car) h.rotateX(-cos(k / 2) * Math.sign(sin(k / 2)) * .14); if (each) each(h, l, k, s); else { l.foreL.rotation.x = -.5 + s * .8; l.foreR.rotation.x = -.35 + sin(k + .7) * .8; l.hindL.rotation.x = .35 - s * .8; l.hindR.rotation.x = .2 - sin(k + .7) * .8; if (l.tail) l.tail.rotation.set(-.7, 0, sin(t * 8 + h.userData.o) * .3); if (car) l.wheels.rotation.x = t * 15; else if (l.sabre) l.sabre.rotation.x = .85; }
    if (h.visible && rand() < .45) world.puff(p.clone().setY(land(p.x, p.z) + .1), { size: .45, alpha: .42, rise: .25, life: 1.7, color: dust, wide: .22 });
  } return true;
}
// ---------- Signs ----------
const eyeSign = (u, v, a = 1.55) => { const x = (u - .5) * a * 1.15, y = (v - .5) * 1.15, d = Math.hypot(x, y); if (u < .05 || u > .95 || v < .07 || v > .93) return GOLD; if (d < .15) return '#e0482c'; if (d < .205) return GOLD; const w = Math.abs(x), top = .2 + w * .12 - w * w * .5, low = -.2 + w * .1 + w * w * .55; return w < .69 && y < top && y > low ? (y > top - .07 ? '#ffd25a' : y > (top + low) / 2 ? (Math.floor(w * 15) % 2 ? '#2a5cc0' : '#1c3f8f') : Math.floor(w * 15 + y * 4) % 2 ? '#fbf0d2' : '#d5402a') : '#12939d'; };
const spqr = (u, v, a = 1.55) => { const x = (u - .5) * a, y = v - .5, d = Math.hypot(x, y); if (u < .05 || u > .95 || v < .08 || v > .92) return GOLD; if (d > .27 && d < .36 && !(y > .22 && Math.abs(x) < .07)) return sin(Math.atan2(y, x) * 14) > -.2 ? GOLD : '#c0202b'; return Math.abs(y) < .17 && (Math.abs(Math.abs(x) - Math.abs(y) * .82) < .036 || Math.abs(y) > .145 && Math.abs(x) < .185 && Math.abs(x) > .085) ? '#ffe08a' : '#b51c28'; };
export { eyeSign, spqr };
const pole = (f, w = .86, h = .56, H = 2.3) => { const k = new Kit(); rod(k, 'cloth', '#7a5230', [0, 0, 0], [0, H, 0], .024, .018, 7); k.ball('metal', '#f0b64c', [0, H + .03, 0], .045); banner(k, [0, H - h / 2 - .06, 0], w, h, f, 56, 38); return k; };

// The sky of the other wars, warmer near the ground, with the flat-topped cliffs of the western desert under it.
function desert() {
  const m = sky(), s = m.material, mark = 'gl_FragColor = vec4(c, 1.);'; if (!s.fragmentShader.includes(mark)) throw Error('the sky has changed');
  s.fragmentShader = s.fragmentShader.replace(mark, `
        { vec3 warm = mix(mix(vec3(.80,.52,.38), vec3(1.05,.66,.30), side), vec3(.86,.78,.62), day); c = mix(c, mix(warm, warm * vec3(1.05,.74,.84), dusk), smoothstep(.26, .0, y) * .55 * (1. - night) * (1. - over * .5));
          vec2 rr = normalize(v.xz + 1e-4); for (int i = 0; i < 3; i++) { float k = float(i), f = fbm(rr * (2.8 + k * 2.3) + k * 7.), top = .034 + smoothstep(.40, .47, f) * .034 + smoothstep(.55, .60, f) * .030 - k * .016 + (fbm(rr * 22. + k) - .5) * .008, hm = smoothstep(top + .0015, top - .0015, v.y); if (hm <= 0.) continue;
          float beds = n(vec2(atan(v.z, v.x) * 60., v.y * 190.)); vec3 far = mix(vec3(.66,.46,.44), vec3(.60,.40,.30), k * .5); far = mix(far, vec3(1.02,.66,.36), side * .6); far = mix(far, mix(vec3(.80,.66,.52), vec3(.78,.60,.42), k * .5), day); far = mix(far, far * vec3(1.05,.70,.80), dusk * .7); far *= .88 + beds * .24;
          far = mix(far, warm, smoothstep(top, top - .07, v.y) * .6); far = mix(far, vec3(.45,.44,.44), over * .5); far = mix(far, vec3(.034,.040,.072) * (1.3 - k * .3), night) + bolt * vec3(.10,.12,.16); c = mix(c, far, hm); } }
        ${mark}`); return m;
}
function water() { // green and slow; it holds the sky
  const geo = new THREE.PlaneGeometry(160, HALF * 2 + 2, 70, 6).rotateX(-PI / 2), a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i), WATER, a.getZ(i) + riverAt(a.getX(i)));
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, sun: { value: SUN }, ...TOD }, vertexShader: 'varying vec3 w; varying float z; void main(){ w = position; vec4 q = modelViewMatrix * vec4(position,1.); z = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec3 w; varying float z; uniform float t; uniform vec3 sun, moon; ${TOD_GLSL} ${NOISE}
      void main(){ vec2 p = w.xz * vec2(.45, 1.8); float a = n(p + vec2(t*.4, 0.)), b = n(p*2.3 - vec2(t*.3, t*.12)), g = smoothstep(.76, .92, n(p*vec2(1.5,3.) + vec2(t*.8, sin(t*.3)))*.6 + b*.5);
        vec3 v = normalize(w - cameraPosition), f = reflect(v, normalize(vec3((a - .5) * .3, 1., (b - .5) * .3))); float path = pow(max(dot(normalize(v.xz), normalize(sun.xz + 1e-4)), 0.), 24.) * (1. - night) * smoothstep(-.05, .1, sun.y);
        vec3 c = mix(vec3(.03,.17,.19), vec3(.22,.36,.33), a*.55 + b*.35); c = mix(c, vec3(.90,.56,.30), (.08 + path * .30) * (1. - night)); c += g * vec3(1.,.70,.36) * (.14 + path * .9) + vec3(1.2,.72,.38) * pow(max(dot(f, sun), 0.), 40.) * (1. - night); c = tod(c) + night * vec3(.8,.9,1.1) * pow(max(dot(f, moon), 0.), 60.) * .7;
        c = mix(c, tod(vec3(.66,.48,.38)), (1. - exp(-pow(z*.0115, 2.))) * .8); gl_FragColor = vec4(c, .95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
}
const CAMP = { sand: '#e6c080', pale: '#f7dfae', red: '#c98f55', green: '#8b9c4a', mud: '#6b5335', trod: '#cda56c' };

if (NILE) { FINISH.metal.roughness = .38; FINISH.metal.envMapIntensity = .85; } // so much bronze and gold: it shines, but not everywhere at once
export class NileWorld extends World {
  build(scene) {
    this.fog = new THREE.FogExp2('#8d7176', .0125); this.sky = desert(); scene.add(this.sky);
    scene.add(this.hemi = new THREE.HemisphereLight('#c9d6f2', '#7a5c3c', .72)); this.soaks = []; this.beamK = this.glowK = 1; // weather.js turns these with the hour
    const key = this.key = new THREE.SpotLight('#ffe0b0', 4.4, 0, .49, .7, 0); key.position.set(13, 14.5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.camera.near = 8; key.shadow.camera.far = 38;
    const low = this.low = new THREE.DirectionalLight('#ffab62', 1.5); low.position.copy(SUN).multiplyScalar(20).setY(6); scene.add(key, low);
    paintLand((c, x, z) => this.tint(c, x, z)); this.land(); this.river = water(); scene.add(this.river); this.plants(); this.armies(); this.fires = [];
    const still = (kit, x, z, s = 1, ry = 0, sink = .06, y) => { const m = kit.mesh(); m.castShadow = false; m.position.set(x, (y ?? nileAt(x, z)) - sink, z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); return m; };
    // three kings, and the small tombs of their queens
    still(pyramid(10, 6.6, { cap: .24, courses: 46 }), -33, -70, 2.45, .16, .4); still(pyramid(10, 6.6, { cap: .5, gold: true, courses: 38 }), 0, -73, 1.8, .16, .4); still(pyramid(10, 6.2, { cap: .05, courses: 26 }), 24, -69, 1.3, .16, .4); for (const [x, z] of [[-11.5, -58], [-7, -59], [36, -64]]) still(pyramid(5, 3, { cap: .1, courses: 9 }), x, z, 1.05, .16, .2);
    // the temple by the landing place, with its needles of stone and two kings on their thrones
    still(temple(), 22.4, -15.6, 1.34, -.9, .1); still(obelisk(3), 15.2, -12.8, 1.85, -.9, .05); still(obelisk(3), 18.6, -8.0, 1.85, -.9, .05); still(colossi(), 18.6, 3.2, 2.0, -1.4, .1); still(colossi(), 18.2, 6.9, 2.0, -1.5, .1);
    for (const [x, z, ry, a, b] of [[-10.4, -20.6, .4, '#b8432f', '#f0deb4'], [-6.2, -21, .1, '#f0deb4', '#b8432f'], [-2, -21.2, 0, '#b8432f', '#f0deb4'], [2.4, -21.1, -.1, '#f0deb4', '#b8432f'], [6.6, -20.6, -.3, '#b8432f', '#f0deb4']]) still(legionTent(a, b), x, z, 1.2, ry); still(lean(() => siegeTower(ROM), .4), 11.4, -20, 4.2, -.25, .05);
    for (const [x, z, ry, a, b] of [[-8.6, 22.6, .3, TURQ, '#fbf4e2'], [-3, 23.4, .1, LAPIS, '#ffd25a'], [3.2, 23.2, -.1, CARN, '#fbf4e2'], [8.8, 22.4, -.3, TURQ, '#ffd25a']]) still(canopy(a, b), x, z, 1.55, ry);
    still(rack(EGY), -11.6, 8.6, 1.1, .9); still(rack(ROM), 11.6, -8.6, 1.1, .9 + PI); still(jars(), 11.4, 9.4, 1.5, .4); still(jars(), 12.8, 8.0, 1.2, 1.9); still(jars(), -12.4, -9.8, 1.3, 2.4); const near = new Kit(); this.clutter(near); const nm = near.mesh(); nm.castShadow = false; scene.add(nm);
    for (const [x, z] of [[-12, 12.6], [12.4, 12.8], [-12.6, -12.2], [12, -13.4]]) { still(brazier(1.5), x, z, 1.4); this.fires.push({ p: V(x, nileAt(x, z) + 2.12, z), next: 0, big: true }); } this.camp(-3.5, 13.6); this.camp(3.8, -13.8);
    for (const [x, z, f] of [[0, 15.6, eyeSign], [0, -15.4, spqr], [-10.9, -11.2, spqr], [10.9, 11.2, eyeSign]]) still(pole(f), x, z, 2, z > 0 ? -.35 : .3); still(standard(EGY), -2.3, 16.6, 1.8, PI); still(standard(ROM), 2.3, -16.6, 1.8, 0);
    const glow = this.glow = new THREE.PointLight('#ff9a45', 14, 13, 1.8); glow.position.set(-11.6, 2.7, 11.8); scene.add(glow);
    this.guardian(); this.engines(); this.beasts(); this.ships(); this.storms(); this.players(); this.troops = {}; this.makeEmbers(); this.makeMist(); this.flash = new THREE.PointLight('#ffb45a', 0, 16, 1.7); scene.add(this.flash); this.battery = []; this.nextStorm = 7; this.nextBolt = 4; this.nextWake = 9; this.gust = 0;
  }
  land() { // sand combed into ripples by the wind
    terrain(this, nileAt, canvasTexture(1024, (g, s) => { const im = g.createImageData(s, s), T = TAU / s; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const w = sin(y * T * 26 + 1.7 * sin(x * T * 3) + .9 * sin(x * T * 7 + y * T * 2)), v = 222 + w * 11 + (rand() - .5) * 28, i = (y * s + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }), 6);
  }
  tint(c, x, z, y = nileAt(x, z)) {
    const T = this.T ||= Object.fromEntries(Object.entries(CAMP).map(([k, v]) => [k, new THREE.Color(v)])), r = Math.hypot(x, z), f = noise(x * .13 + 31, z * .13), n = noise(x * .9, z * .9), slope = nileAt(x + .5, z) - nileAt(x - .5, z), bank = bankAt(x, z);
    c.copy(T.sand).lerp(T.pale, smooth(f, .4, .7) * .8).lerp(T.red, clamp(slope * 1.1, 0, .55)).lerp(T.trod, clamp(1.1 - r / 13 + (n - .5) * .8, 0, .75)).lerp(T.green, (1 - smooth(bank, 1.4, 4.6 + n * 2)) * .85 * (z > riverAt(x) || n > .3 ? 1 : .5)).lerp(T.pale, noise(x * 2.3, z * 2.3) * .22); return y < WATER + .4 && bank < 2 ? c.lerp(T.mud, .85) : c;
  }
  tone(m) { m.fog.lerp(this.dust ||= new THREE.Color('#c99a6c'), .38); m.earth.lerp(this.warm ||= new THREE.Color('#b98a54'), .4); m.thick *= .9; } // the light of the desert, whatever the hour
  plants() {
    const keep = [[22.4, -15.6, 9.5], [18.4, 5, 4.6], [-17.5, -10, 7], [15.2, -12.8, 2.2], [18.6, -8, 2.2], [-16, 5.4, 4], [11.4, -20, 3.4]], far = (x, z) => !keep.some(([a, b, d]) => Math.hypot(x - a, z - b) < d), P = [];
    for (let i = 0; i < 3000 && P.length < 84; i++) { const wild = i % 3 === 0, x = rand(-58, 58), z = wild ? rand(-16, 46) : riverAt(x) + (rand() < .55 ? 1 : -1) * (HALF + rand(1.6, 5)); if (bankAt(x, z) < 1.3 || !far(x, z) || Math.abs(x) < 14.5 && z > -26 && z < 26 || P.some(s => Math.hypot(s[0] - x, s[1] - z) < 1.8)) continue; if (wild && noise(x * .12 + 4, z * .12) < .55) continue; if (z < -38 && Math.abs(x + 13) < 10 && rand() < .6) continue; P.push([x, z, rand(1.15, 1.85)]); }
    const put = (k, l, sink = .05) => scatter(this.scene, k, l, sink, nileAt); put(palm(4.2, .5), P.filter((_, i) => i % 3 === 0), .12); put(palm(3.3, .9), P.filter((_, i) => i % 3 === 1), .12); put(palm(5.0, .3), P.filter((_, i) => i % 3 === 2), .12);
    const R = []; for (let i = 0; i < 260; i++) { const x = rand(-50, 50), s = rand() < .7 ? 1 : -1, z = riverAt(x) + s * (HALF + rand(-.35, 1.3)); if (noise(x * .35, s * 3) > .42) R.push([x, z, rand(.9, 1.7)]); } put(papyrus(), R);
    const L = []; for (let i = 0; i < 80; i++) { const x = rand(-40, 40); if (noise(x * .3 + 8, 2) > .45) L.push([x, riverAt(x) + (rand() < .75 ? 1 : -1) * rand(HALF - 2.2, HALF - .7), rand(.9, 1.6)]); } scatter(this.scene, lotus(), L, 0, () => WATER + .02);
    // nothing grows where the engines and the watchtowers stand
    const clear = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 9.3, T = []; for (let i = 0; i < 5200 && T.length < 440; i++) { const a = rand(0, TAU), r = 9.4 + rand() ** 1.3 * 27, x = cos(a) * r, z = sin(a) * r; if (!clear(x, z) || bankAt(x, z) < 1 || noise(x * .3 + 31, z * .3) < .5 && rand() < .75) continue; T.push([x, z, rand(.8, 1.9)]); } put(tuft(), T, .02);
    const boulder = new Kit(); boulder.add('cloth', new THREE.IcosahedronGeometry(.4, 1), '#c99f68', { s: [1.2, .7, 1], paint: (x, y, z, c) => { c.multiplyScalar(.86 + .22 * noise(x * 6 + 3, y * 14)); } }); const B = []; for (let i = 0; i < 800 && B.length < 62; i++) { const a = rand(0, TAU), r = 9.8 + rand() * 28, x = cos(a) * r, z = sin(a) * r; if (bankAt(x, z) > 1 && clear(x, z) && far(x, z)) B.push([x, z, rand(.3, 1.4)]); } put(boulder, B, .06);
  }
  clutter(k) { // round the board: Roman stakes on one side, a line of offerings on the other, and spears everywhere that somebody missed with
    const D = 10.4; for (const sx of [-1, 1]) { for (let i = 0; i < 7; i++) { const t = i / 6 * PI / 2, x = sx * (D - 1.4 + sin(t) * 1.9), z = -(D - 1.4 + cos(t) * 1.9), y = groundAt(x, z), a = Math.atan2(sx * sin(t), -cos(t)); for (const s of [-1, 1]) { const q = a + PI / 2, X = x + sin(q) * s * .3, Z = z + cos(q) * s * .3; k.cyl('cloth', '#7a5432', [X, y + .32, Z], .012, .05, 1.0, { r: [cos(a) * .6 + s * .3 * sin(a), 0, -sin(a) * .6 + s * .3 * cos(a)], seg: 7 }); } }
      for (let i = 0; i < 6; i++) { const t = i / 5 * PI / 2, x = sx * (D - 1.4 + sin(t) * 1.9), z = D - 1.4 + cos(t) * 1.9, y = groundAt(x, z); k.turn('glaze', ['#b8683a', '#1f8f98', '#d9b074'][i % 3], [[0, 0], [.07, .02], [.15, .2], [.09, .38], [.1, .44], [0, .44]], { p: [x, y - .02, z], seg: 14 }); k.ring('metal', GOLD, [x, y + .4, z], .1, .012); if (i % 2) for (let j = 0; j < 5; j++) k.ball('glaze', j % 2 ? '#e6574a' : '#ffd25a', [x + cos(j * 1.3) * .05, y + .46 + (j % 2) * .03, z + sin(j * 1.3) * .05], .035); }
      const x = sx * (D - 3.4); for (let i = 0; i < 5; i++) { const a = i * 1.26, X = x + cos(a) * .2, Z = D + .5 + sin(a) * .2, y = groundAt(X, Z); spear(k, [X, y, Z], [X + cos(a) * .12, y + 1.75, Z + sin(a) * .12], { r: .017, w: .045, tuft: i ? undefined : '#12a3ab' }); } }
    for (let i = 0; i < 26; i++) { const a = rand(0, TAU), r = rand(9.4, 14), x = cos(a) * r, z = sin(a) * r, y = groundAt(x, z), w = rand(-.25, .25); spear(k, [x + w, y + .95, z + (z > 0 ? -.4 : .4)], [x, y - .06, z], { r: .012, w: .03, head: .12 }); }
  }
  // Egypt in long lines behind painted shields; the cohorts of Rome in blocks, with one of them under its shields like a tortoise.
  armies() {
    detail(.4); const E = [tiny(EGY, { arms: 'spear', hat: 'nemes', hide: 'black' }), tiny(EGY, { arms: 'spear', hat: 'wig', hide: 'red', skin: '#7a4a30' }), tiny(EGY, { arms: 'bow', hat: 'wig', shield: false }), tiny(EGY, { arms: 'spear', hat: 'nemes', hide: 'leopard' })], R = [tiny(ROM, { arms: 'spear', hat: 'galea' }), tiny(ROM, { arms: 'sword', hat: 'galea' }), tiny(ROM, { arms: 'eagle', hat: 'crest', shield: false }), tiny(ROM, { arms: 'none', hat: 'galea', up: 1 })], e = [[], [], [], []], r = [[], [], [], []]; detail(1);
    for (const cx of [-6, 6]) for (let q = 0; q < 4; q++) for (let i = 0; i < 12; i++) e[q === 2 ? 2 : q === 0 ? (i % 4 === 1 ? 3 : 0) : 1].push([cx + (i - 5.5) * .66 + (q % 2) * .3 + rand(-.05, .05), 16.6 + q * .86, rand(1.05, 1.16), PI + rand(-.09, .09)]);
    for (const cx of [-5.8, 5.8]) for (let q = 0; q < 4; q++) for (let i = 0; i < 12; i++) r[q === 0 ? 1 : 0].push([cx + (i - 5.5) * .64 + rand(-.03, .03), -15.8 - q * .78, rand(1.05, 1.14), rand(-.05, .05)]); r[2].push([-5.8, -14.9, 1.22, 0], [5.8, -14.9, 1.22, 0]); for (let q = 0; q < 4; q++) for (let i = 0; i < 5; i++) r[3].push([-15.8 + i * .42, -16.6 - q * .5, 1.06, .5]);
    const put = (k, l) => scatter(this.scene, k, l, .03, nileAt); E.forEach((k, i) => put(k, e[i])); R.forEach((k, i) => put(k, r[i]));
  }
  // The great sphinx. Now and then it opens its eyes, and looks to see who is winning.
  guardian() { const g = this.lion = figure(sphinx(EGY), 7.6), x = -17.4, z = -9.6; g.position.set(x, nileAt(x, z) - .5, z); g.rotation.y = 1.0; for (const o of g.children) o.castShadow = false; this.scene.add(g); this.awake = 0; this.gazeLight = new THREE.PointLight('#ffc95a', 0, 16, 1.6); this.gazeLight.position.set(-13.2, 5.8, -6.6); this.scene.add(this.gazeLight); this.look(0, 0); }
  look(w, y, x = 0) { const l = this.lion.userData.l, h = l.eyes.userData.home; l.head.rotation.set(x, y, 0); l.eyes.rotation.set(x, y, 0); l.eyes.position.set(h[0] + sin(y) * .078 * w, h[1], h[2] + cos(y) * .078 * w); l.eyes.visible = w > .05; }
  wake() { if (this.awake) return; this.awake = 1e-4; this.boom?.('grind', .6); }
  engines() {
    this.warwolves = [[-13.4, -14.8, .55], [13.8, -17, -.5]].map(([x, z, ry]) => { const g = figure(ballista(ROM), 2.4); for (const o of g.children) o.castShadow = false; g.position.set(x, nileAt(x, z) - .04, z); g.rotation.y = ry; this.scene.add(g); return { g, k: 0 }; });
    this.stones = Array.from({ length: 3 }, () => { const m = fireBolt().mesh(false); m.scale.setScalar(1.5); m.visible = false; this.scene.add(m); return { m, t: -1 }; });
  }
  loose(e = this.warwolves[Math.floor(rand(0, 2))]) { if (e.k > 0) return; const s = this.stones.find(s => s.t < 0); if (!s) return; e.k = 1e-4; e.stone = s; this.boom?.('creak', .35); }
  storms() { const { geometry, materials } = quill().build(); this.flight = new THREE.InstancedMesh(geometry, materials, 90); this.flight.frustumCulled = false; this.flight.visible = false; this.scene.add(this.flight); this.air = null; }
  storm(dir = rand() < .65 ? 1 : -1) { if (this.air) return; this.air = { t: 0, l: Array.from({ length: 90 }, () => { const cx = rand() < .5 ? -5.8 : 5.8, a = V(cx + rand(-3.8, 3.8), 1.6, dir * 15.4), x = cx + rand(-3.6, 3.6), z = -dir * rand(12, 14.6); return { a, b: V(x, nileAt(x, z) + .12, z), o: rand(0, .55), h: rand(8, 10) }; }) }; this.flight.visible = true; this.boom?.('volley', dir); }
  beasts() {
    const put = (k, x, z, s, ry, o = 0, sink = .03) => { const g = figure(k, s, false); g.position.set(x, nileAt(x, z) - sink, z); g.rotation.y = ry; g.userData.o = o; this.scene.add(g); return g; };
    this.camels = [[-15.6, 4.4, 1.0, 1], [-16.8, 7.4, 1.9, 1], [15.4, 11, -2.1, 0]].map(([x, z, ry, l], i) => put(camel({ load: !!l }), x, z, 1.2, ry, i * 2.1));
    const m = lean(() => camel({ load: true }), .5); this.caravan = Array.from({ length: 6 }, (_, i) => put(m, 0, -41, 1.45, PI / 2, i * 1.3));
    this.crocs = [[-13.4, .6, .5], [-1.8, .4, 2.7], [14.6, .5, -.7], [-23, .8, 1.2]].map(([x, d, ry], i) => put(croc(), x, riverAt(x) + HALF + d, 1.2, ry, i * 1.9, .02)); this.waders = [[-15, .1], [-14.2, .5], [3.2, .2], [4.1, .0], [18, .3]].map(([x, d], i) => put(ibis(), x, riverAt(x) + HALF + d, 1.1, i * 1.7, i * 1.1, 0));
    this.birds = [0, 1, 2].map(i => { const g = figure(eagle(i === 2 ? aquilaBird : horus), 1.5 - i * .15, false); g.userData.o = i * 2.3; this.scene.add(g); return g; });
  }
  ships() { this.fleet = [[barque(), 1.4, .55, 2.2, 0], [barque(), 1.25, .42, -1.6, 34], [galley(), 1.55, -.5, .4, 62], [galley(), 1.35, -.38, 3.0, 92]].map(([k, s, v, d, o]) => { const m = k.mesh(false); m.scale.setScalar(s); this.scene.add(m); return { m, v, d, o }; }); }
  // A trumpeter and a drummer with each army; they play when somebody's tune is heard.
  players() { this.band = []; for (const [f, c, x, z, ry] of [[trumpeter, EGY, -1.5, 14.7, PI], [drummer, EGY, 1.4, 14.9, PI + .2], [trumpeter, ROM, -1.6, -14.4, 0], [drummer, ROM, 1.3, -14.6, -.2]]) { const g = figure(lean(() => f(c)), 1.2, false); g.position.set(x, nileAt(x, z) - .02, z); g.rotation.y = ry; g.userData.side = Math.sign(z); g.userData.drum = f === drummer; this.scene.add(g); this.band.push(g); } }
  squadron(side) { if (this.troops[side]) return this.troops[side]; detail(.4); const kit = lean(() => side > 0 ? chariot(EGY) : eques(ROM), .3), g = troop(this.scene, kit, side > 0 ? 5 : 7, side > 0 ? 1.35 : 1.3); detail(1); return this.troops[side] = g; }
  makeMist() { super.makeMist(); for (const m of this.mist) m.material.fragmentShader = m.material.fragmentShader.replace('vec3(.50,.43,.50), vec3(1.05,.68,.42)', 'vec3(.66,.47,.32), vec3(1.08,.70,.38)'); } // what hangs in the air here is dust
  fire() { this.loose(); } volley(d) { this.storm(d); }
  live(dt, t) {
    this.flash.intensity *= Math.exp(-dt * 7); if (this.calm) { if (!this.once) { this.once = true; this.mistT.value = 3; } return; } const m = this.m4 ||= new THREE.Matrix4(), q = new THREE.Quaternion(), X = V(1, 1, 1); this.mistT.value = this.sky.material.uniforms.t.value = this.river.material.uniforms.t.value = this.embers.material.uniforms.t.value = t; this.glow.intensity = (13 + sin(t * 11) * 2.4 + sin(t * 23) * 1.6) * this.glowK;
    for (const f of this.fires) if ((f.next -= dt) < 0) { f.next = f.big ? .09 : .1; this.burst(f.p, FLASH, f.big ? 2 : 1, f.big ? .38 : .33, -.8); if (rand() < .22) this.puff(f.p, { size: .4, alpha: .24, rise: .9, life: 3, color: '#9b8878' }); }
    if ((this.gust -= dt) < 0) { this.gust = rand(.5, 1.1) / (1 + 2 * TOD.haze.value); const a = rand(0, TAU), r = rand(12, 34), x = cos(a) * r, z = Math.max(-21, sin(a) * r); this.puff(V(x, nileAt(x, z) + .3, z), { size: 2.6, alpha: .15 + .1 * TOD.haze.value, rise: .1, life: 6, color: '#dcb784', wide: 1.6 }); } // sand on the wind
    for (const s of this.fleet) { const x = ((s.o + t * s.v + 1e4) % 136) - 68, dx = Math.sign(s.v), z = riverAt(x) + s.d - .4; s.m.position.set(x, WATER + .02 + sin(t * .9 + s.o) * .05, z); s.m.rotation.set(sin(t * .8 + s.o) * .015, Math.atan2(dx, riverAt(x + dx) - riverAt(x)), sin(t * 1.1 + s.o) * .03); }
    this.caravan.forEach((g, i) => { const x = ((t * .55 - i * 3.5 + 1e4) % 108) - 54, z = -41.4 + sin(x * .12) * .8, l = g.userData.l, w = t * 2.6 + g.userData.o; g.position.set(x, nileAt(x, z) + Math.abs(sin(w)) * .05, z); g.rotation.set(0, PI / 2, sin(w) * .02); l.foreL.rotation.x = l.hindL.rotation.x = sin(w) * .4; l.foreR.rotation.x = l.hindR.rotation.x = -sin(w) * .4; l.head.rotation.x = sin(w * 2) * .06; });
    for (const c of this.camels) { const o = t * .5 + c.userData.o, l = c.userData.l; l.head.rotation.set(.12 * sin(o * .7), sin(o * 1.3) * .5, sin(t * 4 + c.userData.o) * .03); l.tail.rotation.set(0, 0, sin(t * 3 + c.userData.o) * .5 * Math.max(0, sin(o * 2))); }
    for (const c of this.crocs) { const o = t * .3 + c.userData.o, l = c.userData.l, snap = Math.max(0, sin(o * 1.3)); l.head.rotation.x = -.45 * smooth(snap, .55, .7) * (1 - smooth(snap, .96, .985)); l.tail.rotation.y = sin(t * 1.3 + c.userData.o) * .22; }
    for (const b of this.waders) { const o = t * .6 + b.userData.o; b.userData.l.head.rotation.x = .9 * smooth(sin(o), .3, .6) + sin(t * 7) * .05; }
    for (const g of this.band) { const l = g.userData.l, on = this.playing === g.userData.side ? 1 : 0, b = t * 7; if (g.userData.drum) { l.staff.rotation.x = -Math.max(0, sin(b)) * .6 * on; l.armL.rotation.x = -Math.max(0, -sin(b)) * .6 * on; } else { const w = -.12 * on + sin(b * .5) * .05 * on; l.staff.rotation.x = l.armL.rotation.x = w; } l.head.rotation.y = sin(t * .6 + g.position.x) * .25 * (1 - on) * (g.userData.drum ? 1 : .2); g.position.y = nileAt(g.position.x, g.position.z) - .02 + Math.abs(sin(b * .5)) * .04 * on; }
    for (const b of this.birds) { const o = b.userData.o, a = t * .17 + o, R = 12 + o * 2; b.position.set(cos(a) * R - 5, 9 + sin(t * .3 + o) * 1.2 + o, sin(a) * R * .7 - 28); b.rotation.set(0, -a, -.35); const f = Math.max(0, sin(t * .5 + o)) ** 3 * sin(t * 7) * .55 + .12; b.userData.l.wingL.rotation.z = -f; b.userData.l.wingR.rotation.z = f; }
    if (this.awake) { this.awake += dt; const k = this.awake, w = smooth(k, .5, 1.6) * (1 - smooth(k, 8.2, 9.4)); this.look(w, w * (sin((k - 1) * .8) * .5 + .1), -.05 * w); this.lion.userData.l.tail.rotation.y = sin(t * 3) * .5 * w; this.gazeLight.intensity = 26 * w * (1 + .1 * sin(t * 13)); if (k < 2.4 && rand() < .5) this.puff(V(-16.6 + rand(-1.4, 1.4), rand(3.6, 6.4), -8.8 + rand(-1, 1)), { size: .7, alpha: .5, rise: -.5, life: 2.4, color: '#e0bd84', wide: .3 }); if (rand() < .12 * w) this.burst(V(-15.0, 5.8, -7.8), SUNNY, 1, .4, -.3); if (k > 9.5) { this.awake = 0; this.look(0, 0); this.nextWake = rand(20, 34); } } else if ((this.nextWake -= dt) < 0) this.wake();
    for (const e of this.warwolves) { const { g } = e, l = g.userData.l, set = w => { l.bowL.rotation.y = .75 * w; l.bowR.rotation.y = -.75 * w; l.cord.visible = w < .5; l.slack.visible = w >= .5; }; if (!e.k) { set(0); l.bolt.visible = true; continue; } e.k += dt; const k = e.k; set(k < .5 ? 0 : k < .56 ? (k - .5) / .06 : Math.max(0, 1 - (k - 1.6) / 2.4)); if (k > 1.6 && k < 4) l.crank.rotation.x = -k * 7; l.bolt.visible = k < .52 || k > 4.1; if (e.stone && k > .52) { const s = e.stone; e.stone = null; s.t = 0; s.a = V(0, 1.7, .95).applyAxisAngle(UP, g.rotation.y).add(g.position); const x = rand(9.8, 13.5) * Math.sign(g.position.x); s.b = V(x, 0, rand(11, 14.5)); s.b.y = nileAt(s.b.x, s.b.z) + .1; this.burst(s.a, FLASH, 8, .5, 2); this.boom?.('bolt', .5); } if (k > 4.4) e.k = 0; }
    for (const s of this.stones) if (s.t >= 0) { s.t += dt / 1.5; const u = Math.min(1, s.t); s.m.visible = s.t < 1; s.m.position.lerpVectors(s.a, s.b, u); s.m.position.y += sin(PI * u) * 5.4; const d = s.b.clone().sub(s.a); d.y += PI * cos(PI * u) * 5.4; s.m.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); if (s.t < 1) { if (rand() < .9) this.puff(s.m.position, { size: .34, alpha: .45, rise: .2, life: 1.2, color: '#6d5f52' }); if (rand() < .6) this.burst(s.m.position, FLASH, 1, .3, 1); } else { s.t = -1; this.burst(s.b, [...FLASH, ...SAND], 60, 1.4, 5); for (let i = 0; i < 6; i++) this.puff(s.b, { size: .9, alpha: .5, rise: .7, life: 3, color: '#d9b684', wide: .5 }); this.flash.position.copy(s.b).setY(1.5); this.flash.intensity = 46; this.boom?.('land', .5); } }
    if (this.air) { const A = this.air; A.t += dt / 1.9; let i = 0; for (const f of A.l) { const u = Math.min(1, Math.max(0, A.t - f.o * .35)), p = V(0, 0, 0).lerpVectors(f.a, f.b, u); p.y += sin(PI * u) * f.h; const d = f.b.clone().sub(f.a); d.y += PI * cos(PI * u) * f.h; q.setFromUnitVectors(V(0, 0, 1), d.normalize()); const s = u <= 0 ? .001 : A.t > 3.4 ? Math.max(.001, 1.5 * (4 - A.t) / .6) : 1.5; this.flight.setMatrixAt(i++, m.compose(p, q, X.setScalar(s))); } this.flight.instanceMatrix.needsUpdate = true; if (!A.hit && A.t > 1) { A.hit = true; this.boom?.('rain', .5); } if (A.t > 4) { this.air = null; this.flight.visible = false; } }
    if ((this.nextStorm -= dt) < 0) { this.nextStorm = rand(12, 21); this.storm(); } if ((this.nextBolt -= dt) < 0) { this.nextBolt = rand(8, 15); this.loose(); } if (this.fly) ride(this, dt, t, nileAt, '#d3ac74');
  }
}
// An arrow pointing to +z, and a great bolt with burning pitch behind its head.
export function quill(glow) { const k = new Kit(); k.cyl('cloth', '#c9a066', [0, 0, 0], .009, .009, .62, { r: [PI / 2, 0, 0], seg: 5 }); k.add(glow ? 'cloth' : 'metal', new THREE.ConeGeometry(.022, .09, 4), '#e3b04a', { p: [0, 0, .34], r: [PI / 2, 0, 0] }); for (const s of [0, 1]) k.box('cloth', '#fbf0d2', [0, 0, -.26], s ? [.07, .003, .12] : [.003, .07, .12], .001); if (glow) k.ball('glow', '#ff9a2e', [0, 0, .24], .035, [1, 1, 1.6], { g: .9 }); return k; }
export function fireBolt(c = ROM) { const k = new Kit(); bolt(k, [0, 0, -.55], [0, 0, .55], c); for (let i = 0; i < 9; i++) k.ball('glow', ['#ff4a10', '#ff8a24', '#ffb13c'][i % 3], [cos(i * 2.4) * .05, sin(i * 2.4) * .05, .26 + (i % 3) * .07], .055, [1, 1, 1.5], { g: .9 }); return k; }
