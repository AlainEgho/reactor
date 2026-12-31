// The bank of the Nile near the pyramids, 30 BC, an hour before sunset: two armies, the ships of both sides, and a sphinx that is not only stone. And the table of alabaster and blue faience the game is played on.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, rand } from './kit.js';
import { groundAt, noise } from './world.js';
import { WarWorld } from './war-world.js';
import { canvasTexture, crumb } from './board.js';
import { Band, scatter, figure, pole } from './scots-world.js';
import { TUNE_NILE } from '../../egypt/tunes.js';
import { EGY, ROM, GOLD, LAPIS, TURQ, CARN, finer, spear } from '../../egypt/dress.js';
import { spearman, legionary, chariot, eques } from '../../egypt/men.js';
import { tiny, sphinx, ballista, siegeTower, bolt } from '../../egypt/engines.js';
import { trumpeter, drummer, standard } from '../../egypt/ranks.js';
import { pyramid, obelisk, temple, colossi, palm, papyrus, lotus, tuft, barque, galley, legionTent, canopy, jars, brazier, rack, camel, croc, ibis, horus, aquilaBird } from '../../egypt/land.js';
import { eagle } from '../../scots/land.js';

const UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z), FLASH = ['#fff2c0', '#ffb347', '#ff7a2a'], SAND = ['#e0bd84', '#c79c5e', '#f0d49c'], SUN = ['#fff6d0', '#ffd25a', '#ffab2e'], sin = Math.sin, cos = Math.cos, PI = Math.PI, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
// The river lies behind the Romans; beyond it the plain is level, so that the pyramids stand straight.
const riverAt = x => -27 + 1.8 * sin(x * .09 + .6), WATER = -.95, HALF = 6.2;
export function nileAt(x, z) {
  const r = Math.hypot(x, z), dune = smooth(r, 15, 34) * (sin(x * .16 + z * .07 + 2.2 * noise(x * .06, z * .06)) * 1.1 + 1.0); let y = lerp(groundAt(x, z), -.1 + noise(x * .2, z * .2) * .5, smooth(r, 9, 18)) + dune; y = lerp(y, .1 + noise(x * .3, z * .3) * .25, smooth(-z, 13, 19)); if (z < -38) y += smooth(-z, 52, 64) * 1.5;
  return lerp(-1.8, y, smooth(Math.abs(z - riverAt(x)), HALF - 1.2, HALF + 1.5));
}
// ---------- Signs and banners ----------
const eyeSign = (u, v, a = 1.55) => { const x = (u - .5) * a * 1.15, y = (v - .5) * 1.15, d = Math.hypot(x, y); if (u < .05 || u > .95 || v < .07 || v > .93) return GOLD; if (d < .15) return '#e0482c'; if (d < .205) return GOLD; const w = Math.abs(x), top = .2 + w * .12 - w * w * .5, low = -.2 + w * .1 + w * w * .55; return w < .69 && y < top && y > low ? (y > top - .07 ? '#ffd25a' : y > (top + low) / 2 ? (Math.floor(w * 15) % 2 ? '#2a5cc0' : '#1c3f8f') : Math.floor(w * 15 + y * 4) % 2 ? '#fbf0d2' : '#d5402a') : '#12939d'; };
const spqr = (u, v, a = 1.55) => { const x = (u - .5) * a, y = v - .5, d = Math.hypot(x, y); if (u < .05 || u > .95 || v < .08 || v > .92) return GOLD; if (d > .27 && d < .36 && !(y > .22 && Math.abs(x) < .07)) return Math.sin(Math.atan2(y, x) * 14) > -.2 ? GOLD : '#c0202b'; return Math.abs(y) < .17 && (Math.abs(Math.abs(x) - Math.abs(y) * .82) < .036 || Math.abs(y) > .145 && Math.abs(x) < .185 && Math.abs(x) > .085) ? '#ffe08a' : '#b51c28'; };

function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(140, 64, 40), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      varying vec3 d; uniform float t;
      float h(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.), az = atan(v.z, v.x);
        vec3 sun = normalize(vec3(-.50, .17, -.85)); float q = max(dot(v, sun), 0.), side = pow(q, 3.);
        vec3 low = mix(vec3(.86,.58,.44), vec3(1.0,.66,.28), side), mid = mix(vec3(.52,.50,.60), vec3(.93,.62,.42), side), top = vec3(.10,.24,.44);
        vec3 c = mix(low, mid, smoothstep(0., .22, y)); c = mix(c, top, smoothstep(.12, .75, y));
        // long thin clouds, combed by the desert wind
        vec2 g = v.xz / (y + .16); float cl = fbm(vec2(g.x*.55 + g.y*.3 + t*.006, g.y*2.3 - g.x*.9)), wisp = smoothstep(.50, .78, cl) * smoothstep(.03, .2, y) * (1. - smoothstep(.55, .95, y));
        c = mix(c, mix(vec3(.80,.50,.46), vec3(1.0,.80,.50), side), wisp * .75);
        // a huge low sun, and its rays through the dust
        float disc = smoothstep(.9958, .9966, q); c = mix(c, vec3(1.0,.93,.70)*1.25, disc); c += vec3(1.,.72,.36) * (pow(q, 60.) * .38 + pow(q, 9.) * .24);
        vec2 e = vec2(dot(v, normalize(cross(sun, vec3(0,1,0)))), v.y - sun.y); float ray = n(vec2(atan(e.y, e.x) * 9., t*.05)); c += vec3(1.,.76,.42) * smoothstep(.45,.95,ray) * pow(q, 7.) * .12;
        // the first stars, high up
        vec2 s = vec2(az * 60., v.y * 90.); float st = step(.985, h(floor(s))) * smoothstep(.45, .1, length(fract(s) - .5)); c += st * smoothstep(.45, .85, y) * (.5 + .5*sin(t*2. + h(floor(s))*60.)) * .6;
        // cliffs of the western desert: flat tops, steep sides, paler with distance
        vec2 r = vec2(cos(az), sin(az));
        for (int i = 0; i < 2; i++) { float k = float(i), f = fbm(r*(3.2 + k*2.4) + k*7.), mesa = .035 + smoothstep(.40,.47,f)*.030 + smoothstep(.55,.60,f)*.028 - k*.018 + (fbm(r*22.+k)-.5)*.008;
          float m = smoothstep(mesa + .0015, mesa - .0015, v.y); vec3 far = mix(vec3(.72,.50,.44), vec3(.62,.42,.32), k); far = mix(far, vec3(1.,.68,.38), side*.6); far *= .9 + .2*n(vec2(az*70., v.y*160.)); far = mix(far, low, smoothstep(mesa, mesa - .06, v.y)*.8); c = mix(c, far, m); }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}
function water() {
  const geo = new THREE.PlaneGeometry(130, HALF * 2 + 2, 60, 6).rotateX(-PI / 2), a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i), WATER, a.getZ(i) + riverAt(a.getX(i)));
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w; varying float z; varying vec3 e; void main(){ w = position; e = normalize(position - cameraPosition); vec4 q = modelViewMatrix * vec4(position,1.); z = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec3 w; varying float z; varying vec3 e; uniform float t; float h(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = w.xz * vec2(.45, 1.9); float a = n(p + vec2(t*.4, 0.)), b = n(p*2.3 - vec2(t*.3, t*.12)); float path = pow(max(dot(normalize(vec2(e.x, e.z)), normalize(vec2(-.50,-.85))), 0.), 26.);
        float g = smoothstep(.70, .90, n(p*vec2(1.6,3.) + vec2(t*.8, sin(t*.3)))*.6 + b*.5);
        vec3 c = mix(vec3(.03,.19,.23), vec3(.24,.40,.38), a*.55 + b*.35); c = mix(c, vec3(.92,.58,.30), .10 + path*.38); c += g * vec3(1.,.70,.34) * (.16 + path*1.0); c = mix(c, vec3(.86,.62,.44), (1. - exp(-pow(z*.009, 2.)))*.6); gl_FragColor = vec4(c, .95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
}
const lean = (f, v = .5) => { const was = finer(v), k = f(); finer(was); return k; };
const CAST = { lead: s => s > 0 ? spearman(EGY, { arms: 'khopesh', head: 'wig', armour: 'scales' }) : legionary(ROM, { crest: 'fore', arms: 'gladius' }), wind: s => trumpeter(s > 0 ? EGY : ROM), drum: s => drummer(s > 0 ? EGY : ROM), flag: s => pole(s > 0 ? eyeSign : spqr, .8, .54, 1.95), tune: s => TUNE_NILE.parade(s) };

export class NileWorld extends WarWorld {
  build(scene) {
    this.fog = new THREE.FogExp2('#d9a274', .0105); this.sky = sky(); scene.add(this.sky);
    scene.add(new THREE.HemisphereLight('#ffeedd', '#b98a54', 1.0));
    const key = this.key = new THREE.SpotLight('#ffe0b0', 4.2, 0, .43, .75, 0); key.position.set(13, 13.5, 3.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.camera.near = 8; key.shadow.camera.far = 36;
    const low = new THREE.DirectionalLight('#ffab5e', .85); low.position.set(-7, 4.5, -12); scene.add(key, low);
    this.land(scene); this.river = water(); scene.add(this.river); this.plants(); this.armies(); this.fires = [];
    const still = (kit, x, z, s = 1, ry = 0, sink = .06, y) => { const m = kit.mesh(); m.castShadow = false; m.position.set(x, (y ?? nileAt(x, z)) - sink, z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); return m; };
    // three kings, and the small tombs of their queens; the sun goes down behind the greatest
    still(pyramid(10, 6.6, { cap: .24, courses: 46 }), -29, -60, 2.2, .16, .4); still(pyramid(10, 6.6, { cap: .5, gold: true, courses: 38 }), 0, -63, 1.6, .16, .4); still(pyramid(10, 6.2, { cap: .05, courses: 26 }), 21, -60, 1.1, .16, .4); for (const [x, z] of [[-9.5, -50], [-5.6, -51], [31, -56]]) still(pyramid(5, 3, { cap: .1, courses: 9 }), x, z, .9, .16, .2);
    // the temple by the landing place, with its needles of stone and two kings on their thrones
    still(temple(), 19.6, -14.4, 1.28, -.86, .1); still(obelisk(3), 13.4, -11.2, 1.75, -.86, .05); still(obelisk(3), 16.6, -7.2, 1.75, -.86, .05); still(colossi(), 16.6, 2.6, 1.9, -1.35, .1); still(colossi(), 16.2, 5.9, 1.9, -1.5, .1);
    for (const [x, z, ry, a, b] of [[-8.8, -18.6, .4, '#b8432f', '#f0deb4'], [-4.8, -18.9, .1, '#f0deb4', '#b8432f'], [1.0, -19.0, -.1, '#b8432f', '#f0deb4'], [5.4, -18.7, -.3, '#f0deb4', '#b8432f']]) still(legionTent(a, b), x, z, 1.15, ry); { const m = still(lean(() => siegeTower(ROM), .4), 9.8, -18.2, 4.0, -.25, .05); m.castShadow = false; }
    for (const [x, z, ry, a, b] of [[-7.8, 20.6, .3, TURQ, '#fbf4e2'], [-2.6, 21.4, .1, LAPIS, '#ffd25a'], [2.9, 21.2, -.1, CARN, '#fbf4e2'], [8, 20.4, -.3, TURQ, '#ffd25a']]) still(canopy(a, b), x, z, 1.5, ry);
    still(rack(EGY), -9.4, 9.3, 1.1, .75); still(rack(ROM), 9.4, -9.4, 1.1, .75 + PI); still(jars(), 9.9, 9.6, 1.5, .4); still(jars(), 11.2, 8.6, 1.2, 1.9); still(jars(), -10.8, -9.2, 1.3, 2.4); const near = new Kit(); this.clutter(near); const nm = near.mesh(); nm.castShadow = false; scene.add(nm);
    for (const [x, z] of [[-10.6, 11.6], [10.8, 12.2], [-10.9, -11.4], [10.2, -12.6]]) { still(brazier(1.5), x, z, 1.35); this.fires.push({ p: V(x, nileAt(x, z) + 2.05, z), next: 0, big: true }); } this.camp(-3.5, 13); this.camp(3.6, -13);
    for (const [x, z, f] of [[-.1, 14.9, eyeSign], [0, -14.9, spqr], [-9.6, -9.8, spqr], [9.7, 10.6, eyeSign]]) still(pole(f), x, z, 2, z > 0 ? -.35 : .3); still(standard(EGY), -2.1, 15.2, 1.7, PI); still(standard(ROM), 2.1, -15.2, 1.7, 0);
    const glow = this.glow = new THREE.PointLight('#ff9a45', 14, 12, 1.8); glow.position.set(-10.2, 2.6, 10.6); scene.add(glow);
    this.guardian(); this.engines(); this.beasts(); this.ships(); this.storms(); this.troops = {}; this.makeEmbers(); this.drums = new Band(this, CAST); this.flash = new THREE.PointLight('#ffb45a', 0, 16, 1.7); scene.add(this.flash); this.battery = []; this.nextStorm = 7; this.nextBolt = 4; this.nextWake = 9; this.gust = 0;
  }
  land(scene) {
    const N = 220, geo = new THREE.PlaneGeometry(140, 140, N, N).rotateX(-PI / 2), a = geo.attributes.position, col = new Float32Array(a.count * 3), run = new Float32Array(a.count), c = new THREE.Color(), C = q => new THREE.Color(q), sand = C('#ecc98c'), pale = C('#fbe6b8'), red = C('#d29d62'), green = C('#93a350'), mud = C('#6b5335'), trod = C('#d6b07a');
    for (let i = 0; i < a.count; i++) {
      const x0 = a.getX(i), z0 = a.getZ(i), k = .35 + .65 * Math.max(Math.abs(x0), Math.abs(z0)) / 70, x = x0 * k, z = z0 * k, r = Math.hypot(x, z), y = nileAt(x, z); a.setXYZ(i, x, y, z); run[i] = i <= N ? 0 : run[i - N - 1] + Math.hypot(z - a.getZ(i - N - 1), y - a.getY(i - N - 1));
      const f = noise(x * .13 + 31, z * .13), n = noise(x * .9, z * .9), slope = nileAt(x + .5, z) - nileAt(x - .5, z), bank = Math.abs(z - riverAt(x)) - HALF;
      c.copy(sand).lerp(pale, smooth(f, .4, .7) * .8).lerp(red, THREE.MathUtils.clamp(slope * 1.1, 0, .55)).lerp(trod, THREE.MathUtils.clamp(1.1 - r / 12 + (n - .5) * .8, 0, .75)).lerp(green, (1 - smooth(bank, 1.4, 4.4 + n * 2)) * .85 * (z > riverAt(x) || n > .3 ? 1 : .5)).lerp(pale, noise(x * 2.3, z * 2.3) * .22); if (y < WATER + .4 && bank < 2) c.lerp(mud, .85); col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a.getX(i) / 6, run[i] / 6);
    // sand combed into ripples by the wind
    const S = 1024, ripple = canvasTexture(S, (g, s) => { const im = g.createImageData(s, s), T = 2 * PI / s; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const w = sin(y * T * 26 + 1.7 * sin(x * T * 3) + .9 * sin(x * T * 7 + y * T * 2)), v = 226 + w * 10 + (Math.random() - .5) * 26, i = (y * s + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }); ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping;
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: ripple, roughness: .95 })); m.receiveShadow = true; scene.add(m);
  }
  plants() {
    const bank = (x, z) => Math.abs(z - riverAt(x)) - HALF, keep = [[19.6, -14.4, 8.5], [16.4, 4.2, 4], [-15.5, -9, 6], [13.4, -11.2, 2], [16.6, -7.2, 2], [-14, 4.5, 3.5], [9.8, -18.2, 3]], far = (x, z) => !keep.some(([a, b, d]) => Math.hypot(x - a, z - b) < d), P = [];
    for (let i = 0; i < 2600 && P.length < 74; i++) { const wild = i % 3 === 0, x = rand(-50, 50), z = wild ? rand(-14, 40) : riverAt(x) + (rand() < .55 ? 1 : -1) * (HALF + rand(1.6, 5)); if (bank(x, z) < 1.3 || !far(x, z) || Math.abs(x) < 12.5 && z > -24 && z < 24 || P.some(s => Math.hypot(s[0] - x, s[1] - z) < 1.7)) continue; if (wild && noise(x * .12 + 4, z * .12) < .55) continue; if (z < -34 && Math.abs(x + 12) < 9 && rand() < .6) continue; P.push([x, z, rand(1.1, 1.75)]); }
    const put = (k, l, sink = .05) => scatter(this.scene, k, l, sink, true, nileAt); put(palm(4.2, .5), P.filter((_, i) => i % 3 === 0), .12); put(palm(3.3, .9), P.filter((_, i) => i % 3 === 1), .12); put(palm(5.0, .3), P.filter((_, i) => i % 3 === 2), .12);
    const R = []; for (let i = 0; i < 230; i++) { const x = rand(-44, 44), s = rand() < .7 ? 1 : -1, z = riverAt(x) + s * (HALF + rand(-.35, 1.3)); if (noise(x * .35, s * 3) > .42) R.push([x, z, rand(.9, 1.7)]); } put(papyrus(), R);
    const L = []; for (let i = 0; i < 70; i++) { const x = rand(-34, 34); if (noise(x * .3 + 8, 2) > .45) L.push([x, riverAt(x) + (rand() < .75 ? 1 : -1) * rand(HALF - 2.2, HALF - .7), rand(.9, 1.6)]); } scatter(this.scene, lotus(), L, 0, true, () => WATER + .02);
    const lane = (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); return m > 8.1 || m < 6.5; }, T = []; for (let i = 0; i < 5200 && T.length < 420; i++) { const a = rand(0, 6.283), r = 6.4 + rand() ** 1.3 * 26, x = cos(a) * r, z = sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 6.1 || bank(x, z) < 1 || !lane(x, z) || noise(x * .3 + 31, z * .3) < .5 && rand() < .75) continue; T.push([x, z, rand(.8, 1.9)]); } put(tuft(), T, .02);
    const boulder = new Kit(); boulder.add('cloth', new THREE.IcosahedronGeometry(.4, 1), '#c99f68', { s: [1.2, .7, 1], paint: (x, y, z, c) => { c.multiplyScalar(.86 + .22 * noise(x * 6 + 3, y * 14)); } }); const B = []; for (let i = 0; i < 700 && B.length < 58; i++) { const a = rand(0, 6.283), r = 7.5 + rand() * 26, x = cos(a) * r, z = sin(a) * r; if (bank(x, z) > 1 && lane(x, z) && far(x, z)) B.push([x, z, rand(.3, 1.3)]); } put(boulder, B, .06);
  }
  clutter(k) { // round the board: Roman stakes on one side, a line of offerings on the other, and spears everywhere that somebody missed with
    const D = 8.3; for (const sx of [-1, 1]) { for (let i = 0; i < 6; i++) { const t = i / 5 * PI / 2, x = sx * (D - 1.4 + sin(t) * 1.9), z = -(D - 1.4 + cos(t) * 1.9), y = groundAt(x, z), a = Math.atan2(sx * sin(t), -cos(t)); for (const s of [-1, 1]) { const q = a + PI / 2, X = x + sin(q) * s * .3, Z = z + cos(q) * s * .3; k.cyl('cloth', '#7a5432', [X, y + .32, Z], .012, .05, 1.0, { r: [cos(a) * .6 + s * .3 * sin(a), 0, -sin(a) * .6 + s * .3 * cos(a)], seg: 7 }); } }
      for (let i = 0; i < 5; i++) { const t = i / 4 * PI / 2, x = sx * (D - 1.4 + sin(t) * 1.9), z = D - 1.4 + cos(t) * 1.9, y = groundAt(x, z); k.turn('glaze', ['#b8683a', '#1f8f98', '#d9b074'][i % 3], [[0, 0], [.07, .02], [.15, .2], [.09, .38], [.1, .44], [0, .44]], { p: [x, y - .02, z], seg: 14 }); k.ring('metal', GOLD, [x, y + .4, z], .1, .012); if (i % 2) for (let j = 0; j < 5; j++) k.ball('glaze', j % 2 ? '#e6574a' : '#ffd25a', [x + cos(j * 1.3) * .05, y + .46 + (j % 2) * .03, z + sin(j * 1.3) * .05], .035); }
      const x = sx * (D - 2.3); for (let i = 0; i < 5; i++) { const a = i * 1.26, X = x + cos(a) * .2, Z = D + .7 + sin(a) * .2, y = groundAt(X, Z); spear(k, [X, y, Z], [X + cos(a) * .12, y + 1.75, Z + sin(a) * .12], { r: .017, w: .045, tuft: i ? undefined : '#12a3ab' }); } }
    for (let i = 0; i < 22; i++) { const a = rand(0, 6.283), r = rand(7.2, 12), x = cos(a) * r, z = sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 6.6) continue; const y = groundAt(x, z), w = rand(-.25, .25); spear(k, [x + w, y + .95, z + (z > 0 ? -.4 : .4)], [x, y - .06, z], { r: .012, w: .03, head: .12 }); }
  }
  // Egypt in long lines behind painted shields; the cohorts of Rome in blocks, with one of them under its shields like a tortoise.
  armies() {
    const E = [tiny(EGY, { arms: 'spear', hat: 'nemes', hide: 'black' }), tiny(EGY, { arms: 'spear', hat: 'wig', hide: 'red', skin: '#7a4a30' }), tiny(EGY, { arms: 'bow', hat: 'wig', shield: false }), tiny(EGY, { arms: 'spear', hat: 'nemes', hide: 'leopard' })], R = [tiny(ROM, { arms: 'spear', hat: 'galea' }), tiny(ROM, { arms: 'sword', hat: 'galea' }), tiny(ROM, { arms: 'eagle', hat: 'crest', shield: false }), tiny(ROM, { arms: 'none', hat: 'galea', up: 1 })], e = [[], [], [], []], r = [[], [], [], []];
    for (const cx of [-6, 6]) for (let q = 0; q < 4; q++) for (let i = 0; i < 12; i++) e[q === 2 ? 2 : q === 0 ? (i % 4 === 1 ? 3 : 0) : 1].push([cx + (i - 5.5) * .64 + (q % 2) * .3 + rand(-.05, .05), 15.4 + q * .82, rand(1.0, 1.1), PI + rand(-.09, .09)]);
    for (const cx of [-5.8, 5.8]) for (let q = 0; q < 4; q++) for (let i = 0; i < 12; i++) r[q === 0 ? 1 : 0].push([cx + (i - 5.5) * .62 + rand(-.03, .03), -14.6 - q * .74, rand(1.0, 1.07), rand(-.05, .05)]); r[2].push([-5.8, -13.7, 1.15, 0], [5.8, -13.7, 1.15, 0]); for (let q = 0; q < 4; q++) for (let i = 0; i < 5; i++) r[3].push([-14.6 + i * .42, -15.4 - q * .5, 1.0, .5]);
    const put = (k, l) => l.length && scatter(this.scene, k, l, .03, true, nileAt); E.forEach((k, i) => put(k, e[i])); R.forEach((k, i) => put(k, r[i]));
  }
  // The great sphinx. Now and then it opens its eyes, and looks to see who is winning.
  guardian() { const g = this.lion = figure(sphinx(EGY), 7.2), x = -15.2, z = -8.4; g.position.set(x, nileAt(x, z) - .5, z); g.rotation.y = 1.0; for (const o of g.children) o.castShadow = false; this.scene.add(g); this.awake = 0; this.gazeLight = new THREE.PointLight('#ffc95a', 0, 16, 1.6); this.gazeLight.position.set(-11.4, 5.4, -5.6); this.scene.add(this.gazeLight); this.look(0, 0); }
  look(w, y, x = 0) { const l = this.lion.userData.l, h = l.eyes.userData.home; l.head.rotation.set(x, y, 0); l.eyes.rotation.set(x, y, 0); l.eyes.position.set(h[0] + sin(y) * .078 * w, h[1], h[2] + cos(y) * .078 * w); l.eyes.visible = w > .05; }
  wake() { if (this.awake) return; this.awake = 1e-4; this.boom?.('grind', .6); }
  engines() {
    this.warwolves = [[-11.6, -13.4, .55], [12.2, -14.8, -.5]].map(([x, z, ry]) => { const g = figure(ballista(ROM), 2.3); g.position.set(x, nileAt(x, z) - .04, z); g.rotation.y = ry; this.scene.add(g); return { g, k: 0 }; });
    this.stones = Array.from({ length: 3 }, () => { const k = new Kit(); bolt(k, [0, 0, -.55], [0, 0, .55]); for (let i = 0; i < 9; i++) k.ball('glow', ['#ff4a10', '#ff8a24', '#ffb13c'][i % 3], [cos(i * 2.4) * .05, sin(i * 2.4) * .05, .26 + (i % 3) * .07], .055, [1, 1, 1.5], { g: .9 }); const m = k.mesh(false); m.scale.setScalar(1.4); m.visible = false; this.scene.add(m); return { m, t: -1 }; });
  }
  loose(e = this.warwolves[Math.floor(rand(0, 2))]) { if (e.k > 0) return; const s = this.stones.find(s => s.t < 0); if (!s) return; e.k = 1e-4; e.stone = s; this.boom?.('creak', .4); }
  storms() { const k = new Kit(); k.cyl('cloth', '#c9a066', [0, 0, 0], .009, .009, .62, { r: [PI / 2, 0, 0], seg: 5 }); k.add('metal', new THREE.ConeGeometry(.022, .09, 4), '#e3b04a', { p: [0, 0, .34], r: [PI / 2, 0, 0] }); for (const s of [0, 1]) k.box('cloth', '#fbf0d2', [0, 0, -.26], s ? [.07, .003, .12] : [.003, .07, .12], .001); const { geometry, materials } = k.build(); this.flight = new THREE.InstancedMesh(geometry, materials, 90); this.flight.frustumCulled = false; this.flight.visible = false; this.scene.add(this.flight); this.air = null; }
  storm(dir = rand() < .65 ? 1 : -1) { if (this.air) return; this.air = { t: 0, l: Array.from({ length: 90 }, () => { const cx = rand() < .5 ? -5.8 : 5.8, a = V(cx + rand(-3.8, 3.8), 1.6, dir * 15), x = cx + rand(-3.6, 3.6), z = -dir * rand(11, 13.6); return { a, b: V(x, nileAt(x, z) + .12, z), o: rand(0, .55), h: rand(7.5, 9.5) }; }) }; this.flight.visible = true; this.boom?.('volley', dir); }
  command(side) { if (side > 0) { this.boom?.('roar', 1); this.wake(); this.storm(1); } else { this.boom?.('trumpet', -1); this.loose(this.warwolves[0]); this.loose(this.warwolves[1]); } }
  beasts() {
    const put = (k, x, z, s, ry, o = 0, sink = .03) => { const g = figure(k, s); g.position.set(x, nileAt(x, z) - sink, z); g.rotation.y = ry; g.userData.o = o; for (const c of g.children) c.castShadow = false; this.scene.add(g); return g; };
    this.camels = [[-13.6, 3.6, 1.0, 1], [-14.9, 6.4, 1.9, 1], [13.6, 9.4, -2.1, 0]].map(([x, z, ry, l], i) => put(camel({ load: !!l }), x, z, 1.15, ry, i * 2.1));
    const m = lean(() => camel({ load: true }), .5); this.caravan = Array.from({ length: 6 }, (_, i) => put(m, 0, -36, 1.35, PI / 2, i * 1.3));
    this.crocs = [[-12.4, .6, .5], [-1.8, .4, 2.7], [12.6, .5, -.7], [-20, .8, 1.2]].map(([x, d, ry], i) => put(croc(), x, riverAt(x) + HALF + d, 1.15, ry, i * 1.9, .02));
    this.waders = [[-13, .1], [-12.2, .5], [3.2, .2], [4.1, .0], [16, .3]].map(([x, d], i) => put(ibis(), x, riverAt(x) + HALF + d, 1.05, i * 1.7, i * 1.1, 0));
    this.birds = [0, 1, 2].map(i => { const g = figure(eagle(i === 2 ? aquilaBird : horus), 1.5 - i * .15); g.userData.o = i * 2.3; this.scene.add(g); return g; });
  }
  ships() { this.fleet = [[barque(), 1.3, .55, 2.2, 0], [barque(), 1.15, .42, -1.6, 34], [galley(), 1.45, -.5, .4, 62], [galley(), 1.25, -.38, 3.0, 92]].map(([k, s, v, d, o]) => { const m = k.mesh(); m.castShadow = false; m.scale.setScalar(s); this.scene.add(m); return { m, v, d, o }; }); }
  mount(side) { return lean(() => side > 0 ? chariot(EGY) : eques(ROM), .4); }
  fire() { this.loose(); } volley(d) { this.storm(d); }
  live(dt, t) {
    this.flash.intensity *= Math.exp(-dt * 7); if (this.calm) return; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), X = V(1, 1, 1); this.sky.material.uniforms.t.value = this.river.material.uniforms.t.value = this.embers.material.uniforms.t.value = t; this.glow.intensity = 13 + sin(t * 11) * 2.4 + sin(t * 23) * 1.6;
    for (const f of this.fires) if ((f.next -= dt) < 0) { f.next = f.big ? .09 : .1; this.burst(f.p, FLASH, f.big ? 2 : 1, f.big ? .36 : .33, -.8); if (rand() < .2) this.puff(f.p, { size: .4, alpha: .22, rise: .9, life: 3, color: '#9b8878' }); }
    if ((this.gust -= dt) < 0) { this.gust = rand(.5, 1.1); const a = rand(0, 6.28), r = rand(10, 30), x = cos(a) * r, z = Math.max(-19, sin(a) * r); this.puff(V(x, nileAt(x, z) + .3, z), { size: 2.6, alpha: .17, rise: .1, life: 6, color: '#ecc893', wide: 1.6 }); } // sand on the wind
    for (const s of this.fleet) { const x = ((s.o + t * s.v + 1e4) % 124) - 62, dx = Math.sign(s.v), z = riverAt(x) + s.d * .8 - .4; s.m.position.set(x, WATER + .02 + sin(t * .9 + s.o) * .05, z); s.m.rotation.set(sin(t * .8 + s.o) * .015, Math.atan2(dx, riverAt(x + dx) - riverAt(x)), sin(t * 1.1 + s.o) * .03); }
    this.caravan.forEach((g, i) => { const x = ((t * .55 - i * 3.3 + 1e4) % 96) - 48, z = -36.2 + sin(x * .12) * .8, l = g.userData.l, w = t * 2.6 + g.userData.o; g.position.set(x, nileAt(x, z) + Math.abs(sin(w)) * .05, z); g.rotation.set(0, PI / 2, sin(w) * .02); l.foreL.rotation.x = l.hindL.rotation.x = sin(w) * .4; l.foreR.rotation.x = l.hindR.rotation.x = -sin(w) * .4; l.head.rotation.x = sin(w * 2) * .06; });
    for (const c of this.camels) { const o = t * .5 + c.userData.o, l = c.userData.l; l.head.rotation.set(.12 * sin(o * .7), sin(o * 1.3) * .5, sin(t * 4 + c.userData.o) * .03); l.tail.rotation.set(0, 0, sin(t * 3 + c.userData.o) * .5 * Math.max(0, sin(o * 2))); }
    for (const c of this.crocs) { const o = t * .3 + c.userData.o, l = c.userData.l, snap = Math.max(0, sin(o * 1.3)); l.head.rotation.x = -.45 * smooth(snap, .55, .7) * (1 - smooth(snap, .96, .985)); l.tail.rotation.y = sin(t * 1.3 + c.userData.o) * .22; }
    for (const b of this.waders) { const o = t * .6 + b.userData.o; b.userData.l.head.rotation.x = .9 * smooth(sin(o), .3, .6) + sin(t * 7) * .05; }
    for (const b of this.birds) { const o = b.userData.o, a = t * .17 + o, R = 11 + o * 1.8; b.position.set(cos(a) * R - 5, 8.6 + sin(t * .3 + o) * 1.2 + o, sin(a) * R * .7 - 25); b.rotation.set(0, -a, -.35); const f = Math.max(0, sin(t * .5 + o)) ** 3 * sin(t * 7) * .55 + .12; b.userData.l.wingL.rotation.z = -f; b.userData.l.wingR.rotation.z = f; }
    if (this.awake) { this.awake += dt; const k = this.awake, w = smooth(k, .5, 1.6) * (1 - smooth(k, 8.2, 9.4)); this.look(w, w * (sin((k - 1) * .8) * .5 + .1), -.05 * w); this.lion.userData.l.tail.rotation.y = sin(t * 3) * .5 * w; this.gazeLight.intensity = 26 * w * (1 + .1 * sin(t * 13)); if (k < 2.4 && rand() < .5) this.puff(V(-14.6 + rand(-1.4, 1.4), rand(3.4, 6), -7.6 + rand(-1, 1)), { size: .7, alpha: .5, rise: -.5, life: 2.4, color: '#e0bd84', wide: .3 }); if (rand() < .12 * w) this.burst(V(-13.0, 5.4, -6.6), SUN, 1, .4, -.3); if (k > 9.5) { this.awake = 0; this.look(0, 0); this.nextWake = rand(20, 34); } } else if ((this.nextWake -= dt) < 0) this.wake();
    for (const e of this.warwolves) { const { g } = e, l = g.userData.l, set = w => { l.bowL.rotation.y = .75 * w; l.bowR.rotation.y = -.75 * w; l.cord.visible = w < .5; l.slack.visible = w >= .5; }; if (!e.k) { set(0); l.bolt.visible = true; continue; } e.k += dt; const k = e.k; set(k < .5 ? 0 : k < .56 ? (k - .5) / .06 : Math.max(0, 1 - (k - 1.6) / 2.4)); l.crank.rotation.x = k > 1.6 && k < 4 ? -k * 7 : l.crank.rotation.x; l.bolt.visible = k < .52 || k > 4.1; if (e.stone && k > .52) { const s = e.stone; e.stone = null; s.t = 0; s.a = V(0, 1.6, .9).applyAxisAngle(UP, g.rotation.y).add(g.position); const x = rand(9.4, 12.5) * Math.sign(g.position.x); s.b = V(x, 0, rand(9, 13)); s.b.y = nileAt(s.b.x, s.b.z) + .1; this.burst(s.a, FLASH, 8, .5, 2); this.boom?.('fling', .5); } if (k > 4.4) e.k = 0; }
    for (const s of this.stones) if (s.t >= 0) { s.t += dt / 1.35; const u = Math.min(1, s.t); s.m.visible = s.t < 1; s.m.position.lerpVectors(s.a, s.b, u); s.m.position.y += sin(PI * u) * 4.6; const d = s.b.clone().sub(s.a); d.y += PI * cos(PI * u) * 4.6; s.m.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); if (s.t < 1) { if (rand() < .9) this.puff(s.m.position, { size: .32, alpha: .45, rise: .2, life: 1.2, color: '#6d5f52' }); if (rand() < .6) this.burst(s.m.position, FLASH, 1, .3, 1); } else { s.t = -1; this.burst(s.b, [...FLASH, ...SAND], 60, 1.4, 5); for (let i = 0; i < 6; i++) this.puff(s.b, { size: .9, alpha: .5, rise: .7, life: 3, color: '#d9b684', wide: .5 }); this.flash.position.copy(s.b).setY(1.5); this.flash.intensity = 46; this.boom?.('land', .5); } }
    if (this.air) { const A = this.air; A.t += dt / 1.9; let i = 0; for (const f of A.l) { const u = Math.min(1, Math.max(0, A.t - f.o * .35)), p = V(0, 0, 0).lerpVectors(f.a, f.b, u); p.y += sin(PI * u) * f.h; const d = f.b.clone().sub(f.a); d.y += PI * cos(PI * u) * f.h; q.setFromUnitVectors(V(0, 0, 1), d.normalize()); const s = u <= 0 ? .001 : A.t > 3.4 ? Math.max(.001, 1.5 * (4 - A.t) / .6) : 1.5; this.flight.setMatrixAt(i++, m.compose(p, q, X.setScalar(s))); } this.flight.instanceMatrix.needsUpdate = true; if (!A.hit && A.t > 1) { A.hit = true; this.boom?.('rain', .5); } if (A.t > 4) { this.air = null; this.flight.visible = false; } }
    if ((this.nextStorm -= dt) < 0) { this.nextStorm = rand(11, 19); this.storm(); } if ((this.nextBolt -= dt) < 0) { this.nextBolt = rand(7, 14); this.loose(); }
    this.drums.update(dt, !this.fly, () => this.eye?.() || { az: 0 }); this.gallop(dt, t);
  }
}

// ---------- The board: alabaster and blue faience in a frame of sandstone ----------
const lines = (g, P) => { g.beginPath(); for (const p of P) p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
const CARVED = { // each about 150 across, drawn round the middle
  eye(g) { g.beginPath(); g.moveTo(-66, -4); g.quadraticCurveTo(-8, -48, 58, -4); g.quadraticCurveTo(0, 30, -66, -4); g.moveTo(-70, -34); g.quadraticCurveTo(-6, -76, 66, -26); g.moveTo(-16, 16); g.lineTo(-20, 62); g.lineTo(-4, 44); g.moveTo(2, 17); g.quadraticCurveTo(14, 60, 46, 58); g.bezierCurveTo(70, 54, 60, 30, 46, 40); g.stroke(); g.beginPath(); g.arc(-4, -8, 17, 0, 7); g.fill(); },
  ankh(g) { g.beginPath(); g.moveTo(0, 70); g.lineTo(0, -4); g.moveTo(-42, 2); g.lineTo(42, 2); g.moveTo(0, -4); g.bezierCurveTo(-46, -40, -26, -76, 0, -76); g.bezierCurveTo(26, -76, 46, -40, 0, -4); g.stroke(); },
  scarab(g) { g.beginPath(); g.ellipse(0, 16, 32, 42, 0, 0, 7); g.moveTo(0, -20); g.lineTo(0, 58); g.moveTo(-28, -6); g.quadraticCurveTo(0, -24, 28, -6); g.stroke(); g.beginPath(); g.arc(0, -34, 16, PI, 0); g.stroke(); g.beginPath(); g.arc(0, -66, 11, 0, 7); g.fill(); for (const s of [-1, 1]) lines(g, [[[s * 30, 4], [s * 54, -12], [s * 50, -40]], [[s * 32, 20], [s * 62, 20]], [[s * 28, 38], [s * 52, 54], [s * 50, 70]]]); },
  wreath(g) { for (const s of [-1, 1]) { g.beginPath(); g.arc(0, 0, 52, PI / 2, PI / 2 + s * 2.6, s < 0); g.stroke(); for (let i = 0; i < 8; i++) { const a = PI / 2 + s * (.3 + i * .3), x = cos(a) * 52, y = sin(a) * 52; for (const o of [-1, 1]) { g.beginPath(); g.ellipse(x + cos(a) * o * 10, y + sin(a) * o * 10, 14, 5, a + s * (PI / 2) - s * o * .5, 0, 7); g.fill(); } } } g.font = '700 46px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SP', 0, -17); g.fillText('QR', 0, 23); },
  bolt(g) { g.beginPath(); g.ellipse(0, 0, 15, 12, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { lines(g, [[[0, s * 10], [-13, s * 34], [8, s * 40], [0, s * 74]], [[-10, s * 60], [0, s * 76], [10, s * 60]]]); g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(s * 14, -4 + i * 3); g.quadraticCurveTo(s * 40, -26 + i * 6, s * (70 - i * 8), -20 + i * 13); } g.stroke(); } },
  sword(g) { lines(g, [[[-50, 50], [40, -40], [52, -56], [38, -46], [-54, 44]], [[-34, 14], [-12, 40]], [[50, 50], [-40, -40], [-52, -56], [-38, -46], [54, 44]], [[34, 14], [12, 40]]]); g.beginPath(); g.arc(-58, 58, 8, 0, 7); g.arc(58, 58, 8, 0, 7); g.fill(); },
  sun(g) { g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); g.beginPath(); g.arc(0, 0, 33, 0, 7); g.stroke(); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; lines(g, [[[cos(a) * 42, sin(a) * 42], [cos(a) * (i % 2 ? 58 : 74), sin(a) * (i % 2 ? 58 : 74)]]]); } },
};
export function makeNileBoard() {
  const group = new THREE.Group(), stone = canvasTexture(512, (g, s) => { g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { const y = rand(0, s), v = Math.floor(rand(120, 255)); g.strokeStyle = `rgba(${v},${v},${v},${rand(.12, .4)})`; g.lineWidth = rand(1, 9); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + sin(x * .01227 + y * .03) * 14 + sin(x * .0368 + y) * 5); g.stroke(); } g.fillStyle = 'rgba(226,226,226,.5)'; g.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { const v = Math.floor(rand(90, 255)); g.fillStyle = `rgba(${v},${v},${v},${rand(.08, .28)})`; g.beginPath(); g.ellipse(rand(0, s), rand(0, s), rand(.6, 3), rand(.5, 1.6), 0, 0, 7); g.fill(); } }), bump = canvasTexture(512, crumb(40, 170, 7000), false);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(10.5, .72, 10.5, 4, .06), new THREE.MeshStandardMaterial({ color: '#c08a52', map: stone, bumpMap: bump, bumpScale: 2, roughness: .9 })); slab.position.y = -.44; slab.castShadow = slab.receiveShadow = true; group.add(slab);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(8.2, .08, 8.2), new THREE.MeshStandardMaterial({ color: '#c9973f', metalness: .75, roughness: .35 })); bed.position.y = -.066; bed.receiveShadow = true; group.add(bed); // gold in the joints
  const tile = new RoundedBoxGeometry(.966, .12, .966, 3, .022), m = new THREE.Matrix4(); for (const light of [true, false]) { const mesh = new THREE.InstancedMesh(tile, new THREE.MeshPhysicalMaterial({ color: light ? '#e9d8b4' : '#1c5c70', map: stone, bumpMap: bump, bumpScale: light ? .8 : .5, roughness: light ? .6 : .42, clearcoat: light ? 0 : .35, clearcoatRoughness: .35 }), 32); let i = 0; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (((r + f) & 1) === (light ? 1 : 0)) { mesh.setMatrixAt(i, m.makeRotationY(Math.floor(rand(0, 4)) * PI / 2).setPosition(f - 3.5, -.06 + rand(-.003, .001), 3.5 - r)); mesh.setColorAt(i++, new THREE.Color().setScalar(rand(.9, 1.08))); } mesh.receiveShadow = true; group.add(mesh); }
  const U = 256, cut = canvasTexture(2048, g => { for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (!((r + f) & 1)) { g.save(); g.translate((f + .5) * U, (7.5 - r) * U); if (r > 3) g.rotate(PI); const what = r === 3 || r === 4 ? 'sun' : r < 3 ? ['eye', 'ankh', 'scarab'][(r + (f >> 1)) % 3] : ['wreath', 'bolt', 'sword'][(r + (f >> 1)) % 3]; g.lineCap = g.lineJoin = 'round'; for (const [c, w, o] of [['rgba(4,16,24,.55)', 9, 2.5], ['rgba(244,196,92,.62)', 5, 0]]) { g.save(); g.translate(0, o); g.strokeStyle = g.fillStyle = c; g.lineWidth = w; CARVED[what](g); g.restore(); } g.restore(); } });
  const marks = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: cut, transparent: true, roughness: .5, metalness: .3, polygonOffset: true, polygonOffsetFactor: -1 })); marks.rotation.x = -PI / 2; marks.position.y = .0012; marks.receiveShadow = true; group.add(marks);
  // corners: a winged sun for Egypt, an eagle's wreath for Rome; signs cut into the sides
  const k = new Kit(); for (let i = 0; i < 4; i++) { const a = i * PI / 2, put = (x, y, z) => [cos(a) * x + sin(a) * z, y, -sin(a) * x + cos(a) * z]; k.box('metal', '#e0ab44', put(0, -.045, 4.14), [8.34, .07, .06], .02, { r: [0, a, 0] }); k.box('metal', '#c98f36', put(0, -.1, 5.24), [10.4, .05, .05], .015, { r: [0, a, 0] }); const P = put(4.62, -.065, 4.62), egypt = P[2] > 0; k.cyl('metal', '#d9a441', P, .34, .37, .05, { seg: 28 }); k.ring('metal', '#ffd98a', [P[0], -.04, P[2]], .27, .022); k.ball('glaze', egypt ? '#1fb0b4' : '#c0202b', [P[0], -.04, P[2]], .13, [1, .6, 1]); for (let j = 0; j < 12; j++) { const q = j / 12 * 6.283; k.ball(egypt ? 'glaze' : 'metal', egypt ? (j % 2 ? '#d5402a' : '#1c3f8f') : '#ffe08a', [P[0] + cos(q) * .2, -.04, P[2] + sin(q) * .2], .024, egypt ? 1 : [1.5, .7, .9]); }
    for (let j = 0; j < 26; j++) k.box('glaze', [LAPIS, GOLD, TURQ, CARN][j % 4], put(-5 + j * .4, -.68, 5.262), [.3, .1, .02], .008, { r: [0, a, 0] }); }
  group.add(k.mesh());
  const L = 2048, W = L / 10.4, labels = canvasTexture(L, g => { for (let i = 0; i < 4; i++) { g.save(); g.translate(L / 2, L / 2); g.rotate(i * PI / 2); const y = 4.97 * W, n = 32, s = 8.24 * W / n; for (let j = 0; j < n; j++) { const x = -4.12 * W + j * s; if (i % 2 ? false : i === 0) { g.fillStyle = ['#173f8c', '#1aa0a8', '#c9452e'][j % 3]; g.beginPath(); g.moveTo(x + s * .08, y + s * .42); g.quadraticCurveTo(x + s * .1, y - s * .3, x + s * .5, y - s * .5); g.quadraticCurveTo(x + s * .9, y - s * .3, x + s * .92, y + s * .42); g.fill(); g.strokeStyle = '#ffd98a'; g.lineWidth = 3; g.stroke(); } else { g.strokeStyle = i === 2 ? '#8f1a22' : '#7a4a22'; g.lineWidth = s * .13; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x, y + s * .42); g.lineTo(x, y - s * .42); g.lineTo(x + s * .82, y - s * .42); g.lineTo(x + s * .82, y + s * .16); g.lineTo(x + s * .32, y + s * .16); g.lineTo(x + s * .32, y - s * .12); g.lineTo(x + s * .56, y - s * .12); g.stroke(); g.beginPath(); g.moveTo(x, y + s * .42); g.lineTo(x + s, y + s * .42); g.stroke(); } } g.restore(); }
    g.fillStyle = '#4a2a10'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${W * .33}px Cinzel, serif`; g.shadowColor = 'rgba(255,236,190,.7)'; g.shadowBlur = 0; g.shadowOffsetY = 2; for (const turn of [0, 1]) { g.save(); g.translate(L / 2, L / 2); g.rotate(turn * PI); for (let i = 0; i < 8; i++) { const x = (i - 3.5) * W, n = turn ? 7 - i : i; g.fillText('ABCDEFGH'[n], x, 4.49 * W); g.fillText(String(n + 1), -4.5 * W, -x); } g.restore(); } });
  const text = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4), new THREE.MeshStandardMaterial({ map: labels, transparent: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2 })); text.rotation.x = -PI / 2; text.position.y = -.074; text.receiveShadow = true; group.add(text);
  return group;
}
