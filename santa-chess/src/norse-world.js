// An island in a fjord on the night of Ragnarok: northern lights, the rainbow bridge to Valhalla, the World Tree, a burning ship and the World Serpent.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, rand } from './kit.js';
import { World, GROUND, noise } from './world.js';
import { canvasTexture, crumb } from './board.js';
import { flames, FLAME } from './village.js';
import { AES, HEL, ship, valkyrie, seeress, shield, axe, raven, feather } from './norse-pieces.js';
import { flag } from './war-pieces.js';
import { drawRune, runeLines, CARVED } from './runes.js';
import { Serpent } from './serpent.js';

const UP = new THREE.Vector3(0, 1, 0), WATER = -1.3, FIRE = ['#fff2c0', '#ffb347', '#ff7a2a'], GHOST = ['#eafff8', '#7dffe0', '#22c9a6'], clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
export const TINT = { 1: new THREE.Color('#ff9a2e'), [-1]: new THREE.Color('#2effc4') };
// The island is a square with round corners, a little longer than it is wide, so the sea shows beside the board.
const ring = (x, z) => Math.pow(Math.pow(Math.abs(x) * 1.04, 6) + Math.pow(Math.abs(z), 6), 1 / 6);
export function landAt(x, z) {
  const r = ring(x, z) + (noise(x * .55 + 3, z * .55) - .5) * .9, t = smooth(r, 7.35, 9.7), rock = noise(x * 1.7, z * 1.7) * .5 + noise(x * 3.9, z * 3.9) * .22 - .3;
  return GROUND + (noise(x * 1.1, z * 1.1) - .5) * .1 - t * 2.7 + rock * smooth(r, 7.2, 8.2) * 1.05;
}
const pathAt = (a, k, out) => { const c = Math.cos(a), s = Math.sin(a), r = 9.55 * k / Math.pow(Math.pow(Math.abs(c) * 1.04, 6) + Math.pow(Math.abs(s), 6), 1 / 6); return out.set(c * r, 0, s * r); };
// The far shore: a beach with a village to the north, mountains behind, and the open sea to the east.
function shoreAt(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), sea = smooth(Math.abs(Math.atan2(Math.sin(a - .15), Math.cos(a - .15))), .28, .75), near = 25.5 + noise(a * 3 + 20, 4) * 5, ridge = 1 - Math.abs(noise(x * .055 + 31, z * .055 + 7) * 2 - 1), n = noise(x * .16, z * .16);
  const north = smooth(Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))), .22, .55);
  return -3.4 + smooth(r, near - 3, near + 2.5) * (2.9 + n * .9) * sea + smooth(r, near + 3 + (1 - north) * 9, 62) * (ridge * ridge * 15 + n * 5 + noise(x * .5, z * .5) * 2.2) * (.12 + .88 * sea) * (.45 + .55 * north);
}

const AURORA = `
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  const vec3 MOON = vec3(-.12, .235, -.96);
  vec3 heaven(vec3 v, float t){
    float y = max(v.y, 0.), az = atan(v.z, v.x);
    vec3 c = mix(vec3(.085,.135,.215), vec3(.020,.045,.115), smoothstep(0., .32, y)); c = mix(c, vec3(.006,.010,.040), smoothstep(.25,.95,y));
    // the fires of Muspelheim glow low in the south
    float s = pow(max(dot(normalize(v.xz + 1e-4), normalize(vec2(.35,.94))), 0.), 5.); c += vec3(.62,.16,.03) * s * exp(-y*9.) * (.75 + .25*n(vec2(az*9., t*.4)));
    for (int i = 0; i < 3; i++) {
      float k = float(i), w = n(vec2(az*2.1 + k*7., t*.06 + k)) * .20 + sin(az*3. + t*.07 + k*2.1) * .05, dy = y - (.10 + k*.10 + w * .75);
      float ray = .35 + .65*n(vec2(az*30. + k*50. + t*.12, t*.4)), band = smoothstep(-.02,.03,dy) * exp(-max(dy,0.)*6.5) * ray * smoothstep(.12,.55, n(vec2(az*1.5 - t*.025, k*5.)));
      c += band * mix(vec3(.06,.95,.50), vec3(.55,.18,.95), clamp(dy*4.2 + k*.22, 0., 1.)) * .95;
    }
    float q = max(dot(v, normalize(MOON)), 0.); c += vec3(.55,.66,.85) * (pow(q, 220.)*.35 + pow(q, 18.)*.07); return c;
  }`;

function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, bolt: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t, bolt; ${AURORA}
      void main(){
        vec3 v = normalize(d), c = heaven(v, t); float y = max(v.y, 0.), az = atan(v.z, v.x);
        vec2 g = vec2(az*70., asin(v.y)*70.), id = floor(g), o = fract(g) - .5 - (vec2(h(id+3.), h(id+9.)) - .5) * .6; float s = h(id);
        c += step(.91, s) * smoothstep(.11, .0, length(o)) * (.6 + .4*sin(t*2. + s*400.)) * smoothstep(.08,.3,y) * vec3(.9,.95,1.);
        // the moon, and the wolf Hati that hunts it
        vec3 m = normalize(MOON), rx = normalize(cross(vec3(0,1,0), m)), ry = cross(m, rx); vec2 p = vec2(dot(v,rx), dot(v,ry)) / .085; float q = dot(v, m);
        if (q > .9) { float disc = smoothstep(1., .96, length(p)); c = mix(c, vec3(.95,.93,.82) * (1. - .30*n(p*3.5+4.) - .16*n(p*9.)) , disc); }
        c += vec3(.55,.65,.9) * bolt * (.25 + .5*n(vec2(az*4., y*7.))) * .55;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}
function sea(fog) {
  const geo = new THREE.CircleGeometry(92, 72).rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, bolt: { value: 0 }, fogC: { value: fog.color }, fogD: { value: fog.density }, glow: { value: [new THREE.Vector3(18.5, 1.5, -8), new THREE.Vector3(2, 1, -25), new THREE.Vector3(-6.9, .6, 3.6), new THREE.Vector3(6.9, .6, -3.6)] }, tint: { value: [new THREE.Color('#ff7a24').multiplyScalar(2.6), new THREE.Color('#ff9a3c').multiplyScalar(1.6), new THREE.Color('#ff7a24').multiplyScalar(.5), new THREE.Color('#22d9b0').multiplyScalar(.5)] } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform float t, bolt, fogD; uniform vec3 fogC, glow[4], tint[4]; ${AURORA}
      float wave(vec2 p){ return n(p*.55 + vec2(t*.16, t*.11))*.55 + n(p*1.4 - vec2(t*.22, -t*.17))*.28 + n(p*3.7 + vec2(-t*.38, t*.30))*.13 + n(p*8.5 + t*.6)*.05; }
      void main(){
        vec2 p = w.xz; float d = distance(w, cameraPosition), e = .06 + d*.004, a = wave(p), lod = 1. / (1. + d*.035); vec3 N = normalize(vec3((a - wave(p + vec2(e,0.)))/e * .42 * lod, 1., (a - wave(p + vec2(0.,e)))/e * .42 * lod));
        vec3 V = normalize(cameraPosition - w), R = reflect(-V, N); R.y = abs(R.y); float F = .06 + .94 * pow(1. - max(dot(N, V), 0.), 4.);
        vec3 deep = mix(vec3(.012,.055,.075), vec3(.03,.13,.15), a), c = mix(deep, heaven(normalize(R), t) * 1.25, clamp(F * .95 + .07, 0., 1.));
        for (int i = 0; i < 4; i++) { vec3 L = glow[i] - w; float q = max(dot(R, normalize(L)), 0.), l = length(L); c += tint[i] * (pow(q, 60.) * .9 + pow(q, 9.) * .07) / (1. + l*l*.012); }
        float q = max(dot(R, normalize(MOON)), 0.); c += vec3(.8,.9,1.) * (pow(q, 420.) * 1.4 + pow(q, 60.) * .12);
        // surf where the sea meets the island
        float r = pow(pow(abs(p.x)*1.04, 6.) + pow(abs(p.y), 6.), 1./6.) + (n(p*.55 + vec2(3.,0.)) - .5)*.9, x = r - 8.15 + n(p*2.)*.4, line = smoothstep(.55, 1., sin(x*7.5 - t*1.1 + n(p*1.6)*5.)) * smoothstep(1.7, .1, x) * .55 + smoothstep(.30, .0, abs(x - .10 - .12*sin(t*.8 + n(p*.7)*6.))); 
        float foam = clamp(line * smoothstep(.22, .75, n(p*5. + t*.3)*.6 + n(p*14. - t*.4)*.45), 0., 1.) * step(-1.2, x); c = mix(c, vec3(.62,.78,.82), foam * .62);
        c += vec3(.30,.36,.5) * bolt * .30; float f = 1. - exp(-fogD*fogD*d*d); c = mix(c, fogC, f); gl_FragColor = vec4(c, mix(.80, .97, clamp(F*2. + foam, 0., 1.)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}
// Bifrost: a ribbon of coloured light, solid enough to ride a horse over.
function bridge(points) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), n = 140, geo = new THREE.PlaneGeometry(1, 1, n, 8), a = geo.attributes.position, T = new THREE.Vector3(), S = new THREE.Vector3(), W = 1.5;
  for (let i = 0; i < a.count; i++) { const u = a.getX(i) + .5, v = a.getY(i), c = curve.getPoint(u); curve.getTangent(u, T); S.crossVectors(T, UP).normalize(); a.setXYZ(i, c.x + S.x * v * W * 2, c.y + (.25 - v * v) * .7, c.z + S.z * v * W * 2); }
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float t; void main(){ float k = u.y * 6.; vec3 c = clamp(abs(mod(k*.88 + vec3(0.,4.,2.), 6.) - 3.) - 1., 0., 1.); c = mix(c, vec3(1.), .16);
      float edge = smoothstep(0.,.06,u.y) * smoothstep(1.,.94,u.y), run = .62 + .38*sin(u.x*70. - t*3.) * sin(u.x*23. + t*1.3), spark = step(.965, fract(sin(dot(floor(vec2(u.x*220. - t*2., u.y*7.)), vec2(12.99,78.2))) * 43758.5)); gl_FragColor = vec4(c * (.42 + .3*run) + spark * .8, edge * smoothstep(0.,.10,u.x) * smoothstep(1.,.97,u.x) * .85);
      #include <colorspace_fragment>
    }`,
  }));
}

// ---------- Scenery ----------
// A longhall: curved roof ridge, shingles, crossed dragon heads on the gables, and firelight in the door.
function hall({ gold, w = 9 } = {}) {
  const k = new Kit(), wall = gold ? '#d9a441' : '#6b4527', roof = gold ? ['#e8b84e', '#f3cd72', '#c98f2f', '#ffdf90'] : ['#4d3a2b', '#5b4431', '#3f3025', '#665040'], D = 3.6, H = 1.5, bulge = u => 1 - .3 * (2 * u - 1) ** 2, top = u => H + 2.7 * (.86 + .22 * (2 * u - 1) ** 2);
  for (let i = 0; i < 20; i++) { const u = (i + .5) / 20, x = (u - .5) * w; for (const s of [-1, 1]) { k.box('cloth', i % 2 ? wall : new THREE.Color(wall).multiplyScalar(.8), [x, H / 2, s * D / 2 * bulge(u)], [w / 20 * .98, H, .2], .03); if (i % 4 === 2) k.box('glow', gold ? '#ffe2a0' : '#ff9a3c', [x, H * .58, s * (D / 2 * bulge(u) + .09)], [.28, .4, .06], .02, { g: .6 }); } }
  const rows = 9, cols = 22; for (const f of [-1, 1]) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const u = (j + .5) / cols, x = (u - .5) * (w + .7), v = (i + .5) / rows, half = D / 2 * bulge(u) + .45, y1 = top(u), y = y1 - v * (y1 - H + .35), z = f * half * v, tilt = Math.atan2(y1 - H + .35, half); k.box('cloth', roof[Math.floor(rand(0, 4))], [x, y, z], [(w + .7) / cols * 1.02, .1, Math.hypot(half, y1 - H + .35) / rows * 1.25], .02, { r: [f * tilt, 0, 0] }); }
  const spine = []; for (let i = 0; i <= 14; i++) spine.push([(i / 14 - .5) * (w + .8), top(i / 14) + .06, 0]); k.tube('cloth', gold ? '#ffd36a' : '#7d5533', spine, .13, { sides: 8, len: 30 });
  for (const s of [-1, 1]) { const x = s * (w / 2 + .32), hh = D / 2 * bulge(0); const g = new THREE.Shape([[-hh, H - .1], [hh, H - .1], [0, top(0) - .1]].map(q => new THREE.Vector2(...q))); k.add('cloth', new THREE.ExtrudeGeometry(g, { depth: .12, bevelEnabled: false }), wall, { p: [s * w / 2 - .06, 0, 0], r: [0, Math.PI / 2, 0] }); k.box('cloth', wall, [s * w / 2, H / 2, 0], [.16, H, hh * 2], .03);
    for (const f of [-1, 1]) { const col = gold ? '#fff0c2' : '#a3703f'; k.tube('cloth', col, [[x, H - .2, f * (hh + .42)], [x, top(0), 0], [x, top(0) + .55, -f * .42], [x + s * .1, top(0) + 1.0, -f * .5], [x + s * .35, top(0) + 1.15, -f * .38]], .12, { taper: .7, sides: 7, len: 26 }); k.ball('cloth', col, [x + s * .42, top(0) + 1.15, -f * .36], .15, [1.5, .8, .8]); }
    k.box('cloth', gold ? '#fff0c2' : '#a3703f', [s * (w / 2 + .1), .72, 0], [.12, 1.45, 1.15], .04); k.box('glow', gold ? '#ffe9b0' : '#ff8a2c', [s * (w / 2 + .15), .66, 0], [.1, 1.25, .85], .03, { g: gold ? 1.1 : .75 }); shield(k, AES, [s * (w / 2 + .18), 2.15, 0], .42, [0, s * Math.PI / 2, 0]); }
  return k;
}
function tree() { // Yggdrasil
  const k = new Kit(), bark = '#6a4a33', dark = new THREE.Color('#33251c'), glow = '#ffd98a', paint = (x, y, z, c) => c.lerp(dark, Math.max(0, Math.sin(Math.atan2(z, x) * 7 + y * 2.2)) * .7), tips = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, q = t => [Math.cos(a + t * 3.1) * (.95 - t * .35), t * 9, Math.sin(a + t * 3.1) * (.95 - t * .35)]; k.tube('cloth', bark, [[Math.cos(a - .4) * 4.6, -1.2, Math.sin(a - .4) * 4.6], [Math.cos(a - .2) * 2.3, .3, Math.sin(a - .2) * 2.3], ...[.08, .3, .5, .72, .95].map(q)], .85, { taper: .62, sides: 9, len: 40, paint }); }
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 4 + (i % 4) * 1.5, y = 10.5 + (i % 5) * 1.5, end = [Math.cos(a) * r, y + 1.5, Math.sin(a) * r]; k.tube('cloth', bark, [[Math.cos(a) * .3, 7.6 + (i % 3) * .7, Math.sin(a) * .3], [Math.cos(a) * r * .4, y - 1.2, Math.sin(a) * r * .4], [Math.cos(a + .2) * r * .75, y, Math.sin(a + .2) * r * .75], end], .42, { taper: .25, sides: 7, len: 22, paint }); tips.push(end, [Math.cos(a + .2) * r * .7, y + .9, Math.sin(a + .2) * r * .7]); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, y = .9 + (i % 4) * .8, r = 1.75 - y * .17; for (const l of runeLines(CARVED[(i * 5) % 19], 0, 0, .95)) k.tube('glow', glow, l.map(([u, v]) => [Math.cos(a + u / r) * r, y + v + .5, Math.sin(a + u / r) * r]), .055, { sides: 5, len: l.length * 3, g: .55 }); }
  return { k, tips };
}
function stone(i, team) { // a standing stone: grey, mossy, with a line of runes down its face
  const k = new Kit(), c = team > 0 ? AES : HEL, h = 2.15, body = new THREE.Shape(); body.moveTo(-.44, -.5); body.lineTo(-.5, .9); body.quadraticCurveTo(-.52, h * .86, -.2, h * .99); body.quadraticCurveTo(.1, h * 1.06, .34, h * .86); body.quadraticCurveTo(.52, h * .6, .46, -.5);
  const geo = new THREE.ExtrudeGeometry(body, { depth: .22, bevelSize: .06, bevelThickness: .07, bevelSegments: 2, curveSegments: 14 }), a = geo.attributes.position; for (let j = 0; j < a.count; j++) { const q = (noise(a.getX(j) * 5 + i * 7, a.getY(j) * 5) - .5) * .07; a.setZ(j, a.getZ(j) + q); a.setX(j, a.getX(j) + q); } geo.computeVertexNormals();
  k.add('cloth', geo, '#7d8590', { p: [0, 0, -.11], paint: (x, y, z, col) => { const q = noise(x * 6 + i, y * 6); col.multiplyScalar(.7 + q * .5); if (noise(x * 2.4 + i * 3, y * 2.4) > .56 || y < .25) col.lerp(new THREE.Color(team > 0 ? '#5d7a3a' : '#3d5a5c'), .6); if (y > h * .9) col.lerp(new THREE.Color('#e8f1fb'), .75); } });
  const cut = new Kit(); for (const f of [1, -1]) for (let n = 0; n < 5; n++) for (const l of runeLines(CARVED[(i * 6 + n * 4) % 19], 0, h * .82 - n * .36, .27)) cut.tube('glow', '#ffffff', l.map(([x, y]) => [f * x, y, f * .2]), .021, { sides: 5, len: l.length * 3, g: 1 });
  void c; return { k, cut };
}

export class NorseWorld extends World {
  flakes(v) { this.motes.material.uniforms.px.value = v; }

  build(scene) {
    this.fog = new THREE.FogExp2('#152a3b', .0125); this.side = 1; this.hot = { 1: 1, [-1]: .3 }; this.boltIn = 0;
    this.sky = sky(); scene.add(this.sky); this.sea = sea(this.fog); this.sea.position.y = WATER; this.sea.renderOrder = 1; scene.add(this.sea);
    scene.add(new THREE.HemisphereLight('#b9d4f2', '#5b5a52', .5)); const key = this.key = new THREE.SpotLight('#ffdfb2', 4.15, 0, .43, .75, 0);
    key.position.set(13, 13.5, 3.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.camera.near = 8; key.shadow.camera.far = 36;
    const moon = new THREE.DirectionalLight('#8fc4ff', .8); moon.position.set(-10, 8, -15); scene.add(key, moon); this.storm = new THREE.DirectionalLight('#cfe0ff', 0); this.storm.position.set(-3, 12, -4); scene.add(this.storm);
    this.island(); this.coast(); this.fires = []; this.stones(); this.camp(); this.pyre(); this.fleet();
    const put = (kit, x, y, z, s, ry) => { const m = kit.mesh(false); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); return m; };
    // the village on the beach
    for (const [x, z, s, ry, w] of [[-8.5, -30, .8, .3, 9], [8.2, -30.5, .72, -.35, 8], [0, -33, 1.05, .04, 11]]) put(hall({ w }), x, shoreAt(x, z) - .1, z, s, ry); this.chimney = new THREE.Vector3(.8, shoreAt(.8, -34.5) + 6, -34.5); this.smokeIn = 0;
    const warm = new THREE.PointLight('#ff9d4c', 40, 20, 1.7); warm.position.set(1, 2.4, -27); scene.add(warm);
    // Valhalla on its peak, and the bridge that leads there
    const V = [-29, 8.6, -34], peak = new THREE.Mesh(new THREE.ConeGeometry(12, 22, 40, 14), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })), pa = peak.geometry.attributes.position, pc = new Float32Array(pa.count * 3), col = new THREE.Color(); for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), x = pa.getX(i), z = pa.getZ(i), q = noise(x * .7 + 5, z * .7 + y * .3); if (y < 10.9) { pa.setX(i, x * (.8 + q * .5) + Math.sign(x) * .9); pa.setZ(i, z * (.8 + q * .5) + Math.sign(z) * .9); } if (y > 5) pa.setY(i, 5); col.set(y > 1 + q * 7 ? '#dfeaf6' : q > .5 ? '#46505c' : '#333c48').toArray(pc, i * 3); } peak.geometry.setAttribute('color', new THREE.BufferAttribute(pc, 3)); peak.geometry.computeVertexNormals(); peak.position.set(V[0], V[1] - 4.9, V[2]); scene.add(peak);
    put(hall({ gold: true, w: 9 }), V[0], V[1], V[2], .72, .75); const holy = new THREE.PointLight('#ffd27a', 60, 16, 1.6); holy.position.set(V[0] + 3, V[1] + 3, V[2] + 4); scene.add(holy); const halo = this.halo(V[0], V[1] + 1.8, V[2], 13, '#ffcf70', .5); void halo;
    this.bifrost = bridge([[23, -1.4, -21], [17, 4.6, -27], [6, 9.6, -33], [-8, 12.3, -37], [-20, 11.4, -37], [-27, 9.0, -34.5]]); scene.add(this.bifrost);
    const { k, tips } = tree(); this.tree = put(k, -31, shoreAt(-31, 17) + .4, 17, .78, .4); this.leaves(tips);
    this.motesIn(); this.birds(); this.arrows = []; this.nextVolley = 4; this.troops = {}; this.serpent = new Serpent(this, pathAt, WATER);
  }
  halo(x, y, z, s, color, a) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ color, map: this.glowMap ||= canvasTexture(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.3, 'rgba(255,255,255,.32)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }), transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); this.scene.add(m); return m; }

  island() {
    const N = 130, geo = new THREE.PlaneGeometry(27, 27, N, N).rotateX(-Math.PI / 2), a = geo.attributes.position, col = new Float32Array(a.count * 3), c = new THREE.Color(), rock = new THREE.Color('#59626e'), dark = new THREE.Color('#2b323b'), moss = new THREE.Color('#4f6a35'), snow = new THREE.Color('#c9d9ec'), wet = new THREE.Color('#141c22');
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = landAt(x, z), r = ring(x, z), p = noise(x * .8 + 50, z * .8), q = noise(x * 2.6, z * 2.6); a.setY(i, y); c.copy(rock).lerp(dark, q * .8); c.lerp(moss, smooth(p, .42, .58) * (1 - smooth(r, 7.2, 8.2)) * .85); c.lerp(snow, smooth(noise(x * .6 + 9, z * .6 + 30), .55, .68) * (1 - smooth(r, 7.6, 8.4)) * .75); c.lerp(wet, 1 - smooth(y, WATER - .15, WATER + .35)); c.toArray(col, i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a.getX(i) / 5, a.getZ(i) / 5);
    const grit = canvasTexture(512, (g, s) => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { const x = rand(0, s), y = rand(0, s), r = rand(2, 13), v = rand() < .5 ? 70 : 250; for (const u of [-s, 0, s]) for (const w of [-s, 0, s]) { g.fillStyle = `rgba(${v},${v},${v},.22)`; g.beginPath(); g.ellipse(x + u, y + w, r, r * .6, i, 0, 7); g.fill(); } } }); grit.wrapS = grit.wrapT = THREE.RepeatWrapping;
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: grit, bumpMap: grit, bumpScale: 3, roughness: .92 })); land.receiveShadow = true; this.scene.add(land);
    const k = new Kit(); for (let i = 0; i < 74; i++) { const w = i / 74 * 6.283 + rand(-.05, .05), p = pathAt(w, rand(.83, .93), new THREE.Vector3()), s = rand(.16, .5), g = new THREE.IcosahedronGeometry(s, 1), b = g.attributes.position; for (let j = 0; j < b.count; j++) { const q = .75 + noise(b.getX(j) * 5 + i, b.getZ(j) * 5 + b.getY(j) * 4) * .5; b.setXYZ(j, b.getX(j) * q * 1.25, b.getY(j) * q * .8, b.getZ(j) * q); } g.computeVertexNormals(); k.add('cloth', g, '#5a636f', { p: [p.x, landAt(p.x, p.z) + s * .2, p.z], r: [0, i, 0], paint: (x, y, z, col) => { if (y > s * .32) col.set('#bccbdd'); else col.multiplyScalar(.8 + y); } }); } const m = k.mesh(); m.castShadow = false; this.scene.add(m);
  }
  coast() {
    const R = 46, A = 260, pos = [], col = [], idx = [], c = new THREE.Color(), rock = new THREE.Color('#39444f'), cliff = new THREE.Color('#222b35'), snow = new THREE.Color('#cfdef0'), grass = new THREE.Color('#33482f'), sand = new THREE.Color('#6d675a');
    for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const r = 21 + 66 * (i / R) ** 1.35, w = j / A * 6.2832, x = Math.cos(w) * r, z = Math.sin(w) * r, y = shoreAt(x, z), e = .8, s = Math.hypot(shoreAt(x + e, z) - y, shoreAt(x, z + e) - y) / e, q = noise(x * .4, z * .4); pos.push(x, y, z); c.copy(rock).lerp(cliff, clamp(s * .7, 0, 1)).lerp(grass, (1 - smooth(y, 1, 6)) * (1 - clamp(s, 0, 1)) * .8); c.lerp(sand, 1 - smooth(y, -1.1, -.2)); c.lerp(snow, smooth(y + q * 4, 5, 8.5) * (1 - smooth(s, 1.1, 2.4))); col.push(c.r, c.g, c.b); if (i < R && j < A) { const o = i * (A + 1) + j; idx.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); this.scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: THREE.DoubleSide })));
    // pine woods on the lower slopes
    const pine = new Kit(); pine.cyl('cloth', '#3a2a1f', [0, .3, 0], .09, .13, .7, { seg: 6 }); for (let i = 0; i < 4; i++) pine.add('cloth', new THREE.ConeGeometry(.85 - i * .19, 1.15, 9), '#1e4a3a', { p: [0, .95 + i * .62, 0], r: [0, i, 0], paint: (x, y, z, q) => q.lerp(new THREE.Color('#dbe8f6'), clamp((y + .25) * .9, 0, .75)) });
    const spots = []; for (let i = 0; i < 2600 && spots.length < 230; i++) { const w = rand(0, 6.283), r = rand(25, 48), x = Math.cos(w) * r, z = Math.sin(w) * r, y = shoreAt(x, z); if (y < -.3 || y > 5.5 || (Math.abs(x - 1) < 14 && z < -22 && z > -40 && Math.abs(x) < 13) || Math.hypot(x + 31, z - 17) < 7 || spots.some(s => Math.hypot(s[0] - x, s[2] - z) < 1.5)) continue; spots.push([x, y - .2, z]); }
    const { geometry, materials } = pine.build(), mesh = new THREE.InstancedMesh(geometry, materials, spots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(); spots.forEach((p, i) => { const s = rand(.55, 1.15); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...p), q.setFromAxisAngle(UP, rand(0, 6)), new THREE.Vector3(s, s * rand(1, 1.4), s))); }); mesh.frustumCulled = false; this.scene.add(mesh);
  }
  stones() {
    this.cut = { 1: new THREE.MeshBasicMaterial({ color: TINT[1] }), [-1]: new THREE.MeshBasicMaterial({ color: TINT[-1] }) };
    [[-6.55, 6.65, 1, .75], [6.55, 6.65, 1, -.75], [6.55, -6.65, -1, -2.4], [-6.55, -6.65, -1, 2.4]].forEach(([x, z, team, ry], i) => { const { k, cut } = stone(i, team), g = new THREE.Group(), m = k.mesh(), r = new THREE.Mesh(cut.build().geometry, this.cut[team]); m.castShadow = false; g.add(m, r); g.position.set(x, landAt(x, z) - .08, z); g.rotation.set(rand(-.05, .05), ry, rand(-.07, .07)); this.scene.add(g); });
    this.board = null;
  }
  camp() {
    const k = new Kit(), iron = '#4a4f58', at = (x, z) => landAt(x, z);
    // an iron fire basket for each side
    this.ghost = FLAME.clone(); this.ghost.fragmentShader = FLAME.fragmentShader.replace('vec3(1.15, .34, .02)', 'vec3(.05, .85, .62)').replace('vec3(.95, .10, .01)', 'vec3(.02, .35, .55)').replace('vec3(1.35, .88, .20)', 'vec3(.60, 1.30, 1.05)'); this.ghost.uniforms = { t: FLAME.uniforms.t };
    for (const [x, z, team] of [[-6.9, 3.6, 1], [6.9, -3.6, -1]]) {
      const y = at(x, z); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; k.tube('metal', iron, [[x + Math.cos(a) * .42, y - .05, z + Math.sin(a) * .42], [x + Math.cos(a) * .12, y + .5, z + Math.sin(a) * .12], [x + Math.cos(a) * .34, y + 1.0, z + Math.sin(a) * .34]], .028, { sides: 6 }); }
      k.turn('metal', iron, [[0, .72], [.2, .74], [.36, .92], [.38, 1.0], [.33, 1.0], [.3, .93], [0, .86]], { p: [x, y, z], sharp: true, seg: 22 }); for (let i = 0; i < 7; i++) { const a = i * 2.4; k.cyl('cloth', '#2b1c13', [x + Math.cos(a) * .12, y + .98, z + Math.sin(a) * .12], .04, .05, .36, { r: [1.3, a, 0], seg: 6 }); }
      const f = flames(team > 0 ? FLAME : this.ghost); f.position.set(x, y + .88, z); f.scale.setScalar(.95); this.scene.add(f); const light = new THREE.PointLight(team > 0 ? '#ff8f3c' : '#35e8c0', 7, 8, 1.7); light.position.set(x * 1.0, y + 1.7, z); this.scene.add(light); this.fires.push({ p: new THREE.Vector3(x, y + 1.2, z), light, base: 7, team, next: 0 });
    }
    // Odin's side: ale, shields, spears with a banner. Loki's side: skulls on stakes, bones, a broken shield.
    const barrel = (x, z) => { const y = at(x, z); k.turn('cloth', '#8a5a33', [[0, 0], [.25, 0], [.31, .32], [.25, .64], [0, .64]], { p: [x, y, z], sharp: true, seg: 16 }); for (const h of [.1, .54]) k.ring('metal', '#8a8f98', [x, y + h, z], .28, .018); }; barrel(6.45, 5.3); barrel(6.95, 4.85); k.turn('metal', '#e2b657', [[0, 0], [.09, 0], [.1, .14], [.085, .14], [.075, .03], [0, .03]], { p: [6.4, at(6.45, 5.3) + .64, 5.25], sharp: true, seg: 14 });
    shield(k, AES, [-6.0, at(-6, 6.3) + .42, 6.35], .46, [-.35, .3, 0]); shield(k, { ...AES, main: '#d9a441', trim: '#5f1410' }, [-5.15, at(-5.1, 6.5) + .36, 6.5], .4, [-.45, -.1, .4]); axe(k, AES, [5.9, at(5.9, 6.4), 6.2], [6.2, at(5.9, 6.4) + 1.35, 6.45], { size: 2.4 });
    for (const [x, z, c] of [[-3.2, 7.0, AES], [3.2, 7.0, AES], [-3.2, -7.0, HEL], [3.2, -7.0, HEL]]) { const y = at(x, z); k.cyl('cloth', '#6d4526', [x, y + 1.1, z], .03, .04, 2.3, { seg: 7 }); k.add('metal', new THREE.ConeGeometry(.08, .3, 4), '#dfe6ee', { p: [x, y + 2.4, z], s: [1, 1, .4] }); const f = new Kit(), w = .95, h = .6; flag(f, [0, 0, 0], x > 0 ? w : -w, h, (u, v) => { const d = Math.hypot((u - .5) * 1.58, v - .5); return v > .9 || v < .1 || u > .94 ? c.metal : d < .1 ? c.main : d < .2 ? c.metal : d < .3 ? c.deep : Math.abs((u - .5) * 1.58) < .035 || Math.abs(v - .5) < .035 ? c.deep : c.main; }, 48, 30); const m = f.mesh(); m.castShadow = false; m.position.set(x, y + 1.85, z); m.rotation.y = z > 0 ? -.2 : .2; this.scene.add(m); }
    for (const [x, z, h] of [[-5.7, -6.6, 1.0], [-5.0, -7.0, .75], [5.5, -6.8, .9]]) { const y = at(x, z); k.cyl('cloth', '#4c4038', [x, y + h / 2, z], .03, .045, h, { seg: 6 }); k.ball('cloth', '#dcd7c0', [x, y + h + .12, z], .15, [1, 1, 1.1]); k.box('cloth', '#dcd7c0', [x, y + h + .01, z + .08], [.14, .1, .14], .02); for (const s of [-1, 1]) { k.ball('cloth', '#10191c', [x + s * .055, y + h + .12, z + .125], .042); k.ball('glow', HEL.glow, [x + s * .055, y + h + .12, z + .15], .016, 1, { g: .8 }); } }
    shield(k, HEL, [6.2, at(6.2, -5.6) + .12, -5.6], .42, [-1.25, .4, 0], { torn: true }); for (let i = 0; i < 6; i++) k.tube('cloth', '#d9d3ba', [[-6.9, at(-6.9, -4.6) + .02, -5.2 + i * .2], [-6.75 + i * .01, at(-6.9, -4.6) + .5 - i * .05, -5.2 + i * .2], [-6.35, at(-6.9, -4.6) + .46 - i * .05, -5.15 + i * .2]], .035, { taper: .5, sides: 6 });
    const m = k.mesh(); m.castShadow = false; this.scene.add(m);
  }
  pyre() { // a chieftain's last voyage
    const g = this.boat = new THREE.Group(), m = ship(AES, { big: true }).mesh(false); m.scale.setScalar(5.2); g.add(m); for (const [z, s, y] of [[-1.3, 1.6, 1.0], [0, 2.3, .95], [1.25, 1.5, 1.0], [.6, 1.4, 3.0]]) { const f = flames(); f.scale.setScalar(s); f.position.set(0, y, z); g.add(f); } g.position.set(18.5, WATER - 1.0, -8); g.rotation.y = .7; this.scene.add(g);
    const l = this.pyreLight = new THREE.PointLight('#ff8a3a', 46, 26, 1.6); l.position.set(18, 2.4, -7.5); this.scene.add(l); this.pyreHalo = this.halo(18.5, 1.8, -8, 11, '#ff7a2a', .42); this.pyreIn = 0;
  }
  fleet() { // two longships rowing round the fjord, each a body with oars that swing
    this.ships = [AES, HEL].map((c, i) => { const kit = ship(c, { big: true }), body = kit.build(''), g = new THREE.Group(); g.add(new THREE.Mesh(body.geometry, body.materials)); g.userData.limbs = {}; for (const l of kit.rig().limbs) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); g.add(m); g.userData.limbs[l.tag] = m; } g.scale.setScalar(4.6); g.userData.a = i * Math.PI + 2.4; g.userData.R = 16.2 + i * 1.9; g.userData.o = i * 1.7; this.scene.add(g); return g; });
  }
  leaves(tips) {
    const n = 900, pos = [], r = []; for (let i = 0; i < n; i++) { const t = tips[i % tips.length], q = 2.5 * Math.cbrt(rand()), a = rand(0, 6.283), v = rand(-1, 1), w = Math.sqrt(1 - v * v); pos.push(t[0] + Math.cos(a) * w * q, t[1] + v * q * .75, t[2] + Math.sin(a) * w * q); r.push(rand()); }
    const bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#8fa63e', emissive: '#c08a24', emissiveIntensity: .32, roughness: 1 }), tips.length), m = new THREE.Matrix4(); tips.forEach((t, i) => bush.setMatrixAt(i, m.compose(new THREE.Vector3(t[0], t[1] + .3, t[2]), new THREE.Quaternion(), new THREE.Vector3(1.9 + (i % 3) * .35, 1.15 + (i % 2) * .3, 1.9 + (i % 4) * .25)))); this.tree.add(bush);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('r', new THREE.Float32BufferAttribute(r, 1));
    this.glitter = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 900 } }, vertexShader: 'attribute float r; uniform float t, px; varying float a; void main(){ vec3 p = position; float f = step(.82, r) * mod(t*.35 + r*40., 9.); p.y -= f; p.x += sin(t*.8 + r*50.)*(.1 + f*.12); vec4 q = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp((.16 + r*.2) * px / -q.z, 1.5, 9.); a = .35 + .65*abs(sin(t*(.6 + r) + r*80.)); }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.,.80,.34) * a * 1.3, smoothstep(.5,.05,d));\n#include <colorspace_fragment>\n}' })); this.glitter.frustumCulled = false; this.tree.add(this.glitter); const p = this.tree.position; this.halo(p.x, p.y + 9.5, p.z, 24, '#e8b84a', .3);
  }
  motesIn() { // light snow, with sparks from the fires among it
    const n = 420, pos = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { pos.set([rand(-20, 20), rand(0, 14), rand(-20, 20)], i * 3); r[i] = rand(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('r', new THREE.BufferAttribute(r, 1));
    this.motes = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 1 } },
      vertexShader: 'attribute float r; uniform float t, px; varying float a, w; void main(){ vec3 p = position; w = step(.8, r); p.y = mod(p.y + t * mix(-(.45 + r*.5), .35 + r*.3, w), 14.) - .8; p.x += sin(t*.5 + r*40.)*.7; p.z += cos(t*.4 + r*70.)*.7; vec4 q = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp((.035 + r*.035) * px / -q.z, 1., 10.); a = mix(.2 + r*.3, .3 + .6*abs(sin(t*2. + r*90.)), w) * smoothstep(2., 6., -q.z); }',
      fragmentShader: 'varying float a, w; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(.86,.93,1.), vec3(1.6,.62,.18), w), a * smoothstep(.5,.1,d));\n#include <colorspace_fragment>\n}' })); this.motes.frustumCulled = false; this.scene.add(this.motes);
  }
  birds() { // Huginn and Muninn, always overhead
    const body = new Kit(); raven(body, [0, 0, 0], 1, 0); const wing = new Kit(); for (let i = 0; i < 6; i++) feather(wing, 'glaze', i % 2 ? '#2b2c3c' : '#474f74', [.02 + i * .05, .1, .03 - i * .004], [.09 + i * .068, .1, -.17 + i * .022], .032, .3); feather(wing, 'glaze', '#1d1e2a', [.0, .11, .05], [.32, .115, .06], .035, .5);
    const b = body.build(), w = wing.build(); this.ravens = [0, 1].map(i => { const g = new THREE.Group(), m = new THREE.Mesh(b.geometry, b.materials), l = new THREE.Mesh(w.geometry, w.materials), r = new THREE.Mesh(w.geometry, w.materials.map(x => { const y = x.clone(); y.side = THREE.DoubleSide; return y; })); r.scale.x = -1; m.castShadow = l.castShadow = r.castShadow = true; g.add(m, l, r); g.scale.setScalar(1.45); g.userData = { l, r, o: i * Math.PI + .6 }; this.scene.add(g); return g; });
  }

  // ---------- What happens during the game ----------
  // The carved runes burn for the side whose turn it is.
  mood(side, check) { this.side = side; this.check = check; }
  // A piece has been taken: thunder from Odin, cold fire from the dead.
  struck(p, side) {
    if (this.calm) return; if (side < 0) { for (let i = 0; i < 26; i++) { const a = i * .55, r = .42 * (1 - i / 40); this.puff(p.clone().add(new THREE.Vector3(Math.cos(a) * r, i * .055, Math.sin(a) * r)), { size: .2, alpha: .5, rise: 1.1, life: 1.3, color: i % 2 ? '#2fe0b4' : '#1b8f86', wide: .02 }); } this.burst(p, GHOST, 40, 1.1, 1.2); this.cold = 1; return; }
    if (this.t < this.boltIn) return; this.boltIn = this.t + 1.1; this.bolt(p); this.boom?.('thunder', 1);
  }
  bolt(p) {
    if (this.flash) { this.scene.remove(this.flash); this.flash.traverse(m => m.geometry?.dispose()); } const g = this.flash = new THREE.Group(), mat = this.boltMat ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 6.5, 9), transparent: true, fog: false }), top = p.clone().add(new THREE.Vector3(rand(-3, 3), 13, rand(-4, -1)));
    const run = (a, b, n, wide, r) => { const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, q = a.clone().lerp(b, u); if (i && i < n) q.add(new THREE.Vector3(rand(-wide, wide), rand(-.2, .2), rand(-wide, wide))); pts.push(q); } const c = new THREE.CurvePath(); for (let i = 0; i < n; i++) c.add(new THREE.LineCurve3(pts[i], pts[i + 1])); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, n * 3, r, 5), mat)); return pts; };
    const main = run(top, p.clone().setY(.05), 15, .42, .038); for (const i of [5, 8, 11]) run(main[i], main[i].clone().add(new THREE.Vector3(rand(-2, 2), -rand(1.2, 2.6), rand(-1.5, 1.5))), 6, .22, .016); g.userData.t = 0; this.scene.add(g); this.burst(p, ['#ffffff', '#cfe4ff', '#ffd98a'], 46, 1.2);
  }

  riders(side) {
    if (this.troops[side]) return this.troops[side]; const { body, limbs } = (side > 0 ? valkyrie(AES, true) : seeress(HEL, true)).rig(), g = new THREE.Group(); g.visible = false;
    g.userData.men = [[0, 0], [1, .6], [-1, .6], [2, 1.2], [-2, 1.2]].map(([off, lag], i) => { const h = new THREE.Group(), tilt = new THREE.Group(), l = {}; tilt.add(new THREE.Mesh(body.geometry, body.materials)); for (const q of limbs) { const m = new THREE.Mesh(q.geometry, q.materials); m.position.set(...q.p); tilt.add(m); l[q.tag] = m; } tilt.rotation.x = 1.0; tilt.position.y = -.5; h.add(tilt); h.scale.setScalar(1.25); h.userData = { l, off, lag, o: i * .9 }; g.add(h); return h; }); this.scene.add(g); return this.troops[side] = g;
  }
  parade(low = false, side = rand() < .5 ? 1 : -1) { if (!this.fly) { this.fly = { t: 0, low, a: rand(0, 6.28), side }; this.riders(side); if (low && side < 0) this.serpent.rise(9); else if (!low) this.boom?.('horn', .5); } }
  volley() { const a = new THREE.Vector3(2, 1.2, -26); for (let i = 0; i < 6; i++) this.arrows.push({ a: a.clone().add(new THREE.Vector3(i * .5 - 1.5, 0, rand(-.3, .3))), b: new THREE.Vector3(18.5 + rand(-1.6, 1.6), -.3, -8 + rand(-1.6, 1.6)), t: -i * .09 }); }

  live(dt, t) {
    const own = this.side; for (const s of [1, -1]) { const beat = this.check && s === own ? 1.5 + .9 * Math.sin(t * 7) : 1.15 + .22 * Math.sin(t * 1.9), goal = s === own ? beat : .22; this.hot[s] += (goal - this.hot[s]) * Math.min(1, dt * 4); this.cut[s].color.copy(TINT[s]).multiplyScalar(this.hot[s] * 1.7); this.rim?.[s]?.color.copy(TINT[s]).multiplyScalar(this.hot[s] * 1.7); }
    if (this.calm) return; const U = this.sky.material.uniforms, W = this.sea.material.uniforms; U.t.value = W.t.value = FLAME.uniforms.t.value = this.bifrost.material.uniforms.t.value = this.motes.material.uniforms.t.value = this.glitter.material.uniforms.t.value = t;
    if (this.flash) { const f = this.flash, q = f.userData.t += dt, on = q < .09 || (q > .15 && q < .3); f.visible = on; this.storm.intensity = q < .5 ? 2.2 * Math.exp(-q * 7) : 0; U.bolt.value = W.bolt.value = Math.exp(-q * 6) * .9; if (q > 1) { this.scene.remove(f); f.traverse(m => m.geometry?.dispose()); this.flash = null; this.storm.intensity = U.bolt.value = W.bolt.value = 0; } }
    for (const f of this.fires) { const q = .88 + .08 * Math.sin(t * 11 + f.p.x) + .06 * Math.sin(t * 23.7 + f.p.z); f.light.intensity = f.base * q * (own === f.team ? 1.25 : .75); if ((f.next -= dt) < 0) { f.next = .12; this.burst(f.p, f.team > 0 ? FIRE : GHOST, 1, .32, -.7); if (rand() < .3) this.puff(f.p, { size: .24, alpha: .3, rise: .8, life: 2, color: f.team > 0 ? '#8b837c' : '#4f8f88' }); } }
    // the burning ship drifts and rocks
    const b = this.boat; b.position.y = WATER - 1.0 + Math.sin(t * .7) * .12; b.rotation.set(Math.sin(t * .6) * .03, .7 + Math.sin(t * .11) * .12, Math.sin(t * .8 + 1) * .05); this.pyreLight.intensity = 42 + Math.sin(t * 9) * 6 + Math.sin(t * 21) * 4; if ((this.pyreIn -= dt) < 0) { this.pyreIn = .15; const p = b.position.clone().add(new THREE.Vector3(rand(-.8, .8), 3.4, rand(-.8, .8))); this.puff(p, { size: 1.1, alpha: .5, rise: 1.6, life: 5.5, color: '#4d4748', wide: .4 }); this.burst(p, FIRE, 2, .8, -.4); }
    if ((this.smokeIn -= dt) < 0) { this.smokeIn = .3; this.puff(this.chimney, { size: .9, alpha: .4, rise: 1, life: 6, color: '#8f98a8', wide: .2 }); }
    if ((this.nextVolley -= dt) < 0) { this.nextVolley = rand(7, 13); this.volley(); } this.arrows = this.arrows.filter(a => { a.t += dt / 1.7; if (a.t < 0) return true; const p = a.a.clone().lerp(a.b, Math.min(1, a.t)); p.y += Math.sin(Math.PI * Math.min(1, a.t)) * 6.5; this.burst(p, FIRE, 2, .16, .4); if (a.t >= 1) { this.burst(a.b, FIRE, 9, .7, 2); return false; } return true; });
    for (const g of this.ships) { const d = g.userData, l = d.limbs; d.a -= dt * .034; const x = Math.cos(d.a) * d.R, z = Math.sin(d.a) * d.R, q = t * 1.9 + d.o, pull = Math.sin(q); g.position.set(x, WATER - .85 + Math.sin(t * .9 + d.o) * .08, z); g.rotation.set(Math.sin(t * .8 + d.o) * .035, -d.a + Math.PI, Math.sin(t * .6 + d.o) * .04); for (const [m, s] of [[l.oarL, -1], [l.oarR, 1]]) m.rotation.set(0, pull * .3 * s, Math.cos(q) * .16 * s); l.sail.rotation.y = Math.sin(t * .5) * .08; if (pull > .96 && rand() < .3) for (const s of [-1, 1]) this.burst(new THREE.Vector3(x + Math.cos(d.a) * s * 1.7, WATER + .1, z + Math.sin(d.a) * s * 1.7), ['#dff5ff', '#9fd0de'], 4, .4); }
    this.ravens.forEach((g, i) => { const { l, r, o } = g.userData, a = t * .34 * (i ? -1 : 1) + o, R = 8.0 + Math.sin(t * .23 + o) * .6, y = 3.1 + Math.sin(t * .5 + o * 2) * .5 + i * .6, flap = Math.sin(t * 9 + o) * (Math.sin(t * .7 + o) > -.2 ? .75 : .12) + .12; g.position.set(Math.cos(a) * R, y, Math.sin(a) * R); g.rotation.set(0, i ? Math.PI - a : -a, 0); g.rotateZ((i ? -1 : 1) * .25); l.rotation.z = flap; r.rotation.z = -flap; });
    this.serpent.update(dt, this.eye?.() || { az: 0 }, k => { this.boom?.(k, 1); for (const s of [1, -1]) this.order?.('present', s); }); // both front ranks raise their axes at it
    if (!this.fly) return; const f = this.fly, g = this.riders(f.side), R = f.low ? 8.4 : 11.5, H = f.low ? 2.5 : 4.4, fire = f.side > 0 ? ['#ffe9a8', '#ffc45a', '#fff8e0'] : GHOST; f.t += dt / (f.low ? 10 : 11); if (f.t >= 1) { this.fly = null; g.visible = false; return; } g.visible = true;
    for (const h of g.userData.men) { const d = h.userData, at = v => { const a = f.a + v * 6.283, r = R + d.off * .95; return new THREE.Vector3(Math.cos(a) * r, H + Math.sin(a * 2 + d.o) * .35 + Math.pow(Math.abs(v * 2 - 1), 5) * 11, Math.sin(a) * r); }, u = f.t - d.lag * .035, flap = Math.sin(t * 7 + d.o); h.visible = u > 0; h.position.copy(at(u)); h.lookAt(at(u + .012)); const l = d.l; if (l.wingL) { l.wingL.rotation.set(0, .5, -1.0 + flap * .45); l.wingR.rotation.set(0, -.5, 1.0 - flap * .45); l.legL.rotation.x = .15 + flap * .06; l.legR.rotation.x = .25; } l.staff.rotation.x = .5; l.sack?.rotation.set(-.12 + flap * .1, 0, 0); if (h.visible && rand() < .6) this.burst(h.position, fire, 1, .22, .5); }
  }
}

// ---------- The board: oak and slate, bound by a bronze serpent that bites its own tail ----------
export function makeRuneBoard(world) {
  const group = new THREE.Group(), S = 2048, grain = (lo, seed) => canvasTexture(512, (g, s) => { g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, s, s); for (let i = 0; i < 520; i++) { const y = rand(0, s), v = Math.floor(rand(lo, 255)); g.strokeStyle = `rgba(${v},${v},${v},${rand(.08, .32)})`; g.lineWidth = rand(.5, 3); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x * .0123 * 2 + y * .05 + seed) * 7); g.stroke(); } });
  const slab = new THREE.Mesh(new RoundedBoxGeometry(10.5, .72, 10.5, 5, .14), new THREE.MeshPhysicalMaterial({ color: '#4a2c1a', map: grain(50, 0), roughness: .6, clearcoat: .25, clearcoatRoughness: .5 })); slab.position.y = -.44; slab.castShadow = slab.receiveShadow = true; group.add(slab);
  const U = S / 8.24, o = (S - 8 * U) / 2, squares = bump => canvasTexture(S, g => {
    g.fillStyle = bump ? '#808080' : '#2a1a10'; g.fillRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round';
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const x = o + f * U, y = o + (7 - r) * U, dark = (r + f) % 2 === 0, m = 5; g.save(); g.beginPath(); g.roundRect(x + m, y + m, U - m * 2, U - m * 2, 12); g.clip(); g.fillStyle = bump ? '#a0a0a0' : dark ? '#4a5763' : '#d6b67e'; g.fillRect(x, y, U, U);
      // pale ash wood on the light squares, chipped slate on the dark ones
      if (dark) for (let i = 0; i < 70; i++) { const v = rand() < .5 ? 0 : 255, a = rand(0, 6.28), px = x + rand(0, U), py = y + rand(0, U), q = rand(10, 60); g.fillStyle = `rgba(${v},${v},${v},${rand(.02, .07)})`; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); g.lineTo(px + Math.cos(a + 1.1) * q * .7, py + Math.sin(a + 1.1) * q * .7); g.fill(); }
      else for (let i = 0; i < 46; i++) { const py = y + i / 46 * U + rand(-3, 3), w = rand(4, 16), v = bump ? '60,60,60' : '110,68,28'; g.strokeStyle = `rgba(${v},${rand(.08, .3)})`; g.lineWidth = rand(1, 3); g.beginPath(); g.moveTo(x, py); g.bezierCurveTo(x + U * .3, py + w, x + U * .6, py - w, x + U, py + rand(-4, 4)); g.stroke(); }
      // a rune cut into every square
      const i = CARVED[(r * 8 + f * 5 + r) % 19]; g.lineWidth = 15; g.strokeStyle = bump ? 'rgba(20,20,20,.9)' : dark ? 'rgba(14,20,26,.62)' : 'rgba(92,54,22,.42)'; drawRune(g, i, x + U / 2, y + U / 2, U * .56); if (!bump) { g.lineWidth = 4; g.strokeStyle = dark ? 'rgba(150,175,195,.28)' : 'rgba(255,240,205,.45)'; drawRune(g, i, x + U / 2 + 6, y + U / 2 + 6, U * .56); }
      g.restore(); if (!bump) { g.strokeStyle = dark ? 'rgba(170,190,205,.22)' : 'rgba(255,238,200,.35)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x + m + 2, y + m + 2, U - m * 2 - 4, U - m * 2 - 4, 11); g.stroke(); }
    }
  }, !bump);
  const under = new THREE.Mesh(new RoundedBoxGeometry(8.24, .12, 8.24, 2, .02), new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: .9 })); under.position.y = -.0615; under.receiveShadow = true; group.add(under);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(8.24, 8.24), new THREE.MeshStandardMaterial({ map: squares(false), color: '#cfcac2', bumpMap: squares(true), bumpScale: 3.2, roughness: .72 })); sheet.rotation.x = -Math.PI / 2; sheet.receiveShadow = true; group.add(sheet);

  const k = new Kit(), bronze = '#b97f35', gold = '#e2b657', turn = (i, x, y, z) => { const a = i * Math.PI / 2; return [Math.cos(a) * x + Math.sin(a) * z, y, -Math.sin(a) * x + Math.cos(a) * z]; };
  for (let i = 0; i < 4; i++) { k.box('metal', gold, turn(i, 0, -.03, 4.165), [8.4, .08, .05], .02, { r: [0, i * Math.PI / 2, 0] });
    // rope knotwork: two cords that cross all the way along the outer edge of the slab
    for (const s of [-1, 1]) { const p = []; for (let n = 0; n <= 90; n++) { const u = n / 90; p.push(turn(i, (u - .5) * 9.9, -.45 + Math.sin(u * 6.283 * 9) * .17 * s, 5.262 + Math.cos(u * 6.283 * 9) * .012 * s)); } k.tube('glaze', s > 0 ? '#c08a45' : '#8d5d2c', p, .034, { sides: 6, len: 180 }); }
    const [sx, , sz] = turn(i, 4.93, 0, 4.93); shield(k, i === 0 || i === 3 ? AES : HEL, [sx, -.045, sz], .25, [-Math.PI / 2, 0, 0]); }
  // the serpent: round the board once, head and tail meeting at the near side
  const loop = [], E = 5.0, C = .85, side = E - C; for (let i = 0; i < 4; i++) { for (let n = 0; n < 10; n++) loop.push(turn(i, -side + n / 10 * 2 * side, .0, E)); for (let n = 0; n < 5; n++) { const a = n / 5 * Math.PI / 2; loop.push(turn(i, side + Math.sin(a) * C, 0, side + Math.cos(a) * C)); } }
  const L = loop.slice(1), n = 520, curve = new THREE.CatmullRomCurve3([...L, loop[0]].map(p => new THREE.Vector3(...p))), geo = new THREE.TubeGeometry(curve, n, .1, 12), a = geo.attributes.position; for (let i = 0; i <= n; i++) { const c = curve.getPointAt(i / n), q = i / n, w = q < .1 ? .5 + q * 5 : q > .97 ? 1.12 : 1; for (let j = 0; j <= 12; j++) { const v = i * 13 + j; a.setXYZ(v, c.x + (a.getX(v) - c.x) * w, c.y - .03 + (a.getY(v) - c.y) * w * .85, c.z + (a.getZ(v) - c.z) * w); } } geo.computeVertexNormals();
  k.add('metal', geo, bronze, { paint: (x, y, z, c, i) => { const f = Math.floor(i / 6), s = Math.floor(f / 12), j = f % 12; if ((s + j) % 2) c.multiplyScalar(.5); if (Math.floor(s / 13) % 2 && j % 6 < 3) c.set('#2f7f72'); } });
  const H = curve.getPointAt(1), hx = H.x, hz = H.z; k.ball('metal', gold, [hx - .06, .02, hz], .15, [1.35, .8, 1]); k.tube('metal', gold, [[hx, .04, hz], [hx + .2, .05, hz], [hx + .36, .02, hz]], .1, { taper: .65, sides: 10 }); k.tube('metal', bronze, [[hx, -.04, hz], [hx + .2, -.05, hz], [hx + .32, -.045, hz]], .07, { taper: .6, sides: 9 }); for (const s of [-1, 1]) { k.ball('glow', '#ffcf5a', [hx + .08, .1, hz + s * .085], .026, 1, { g: .8 }); k.tube('metal', gold, [[hx - .05, .1, hz + s * .08], [hx - .2, .2, hz + s * .15], [hx - .36, .2, hz + s * .12]], .03, { taper: .25, sides: 6 }); }
  const trim = k.mesh(); group.add(trim);

  // Glowing runes along the four sides, and the letters and numbers on top.
  world.rim = {}; for (const s of [1, -1]) { const q = new Kit(); for (const [i, from, to] of s > 0 ? [[0, -11, 11], [1, -11, -1], [3, 1, 11]] : [[2, -11, 11], [1, 1, 11], [3, -11, -1]]) for (let n = from; n <= to; n++) for (const l of runeLines(CARVED[(n + 40) % 19], n * .21, 0, .17)) q.tube('glow', '#ffffff', l.map(([x, y]) => turn(i, x, -.076, 4.86 - y - .06)), .009, { sides: 4, len: l.length * 2, g: 1 }); const mat = world.rim[s] = new THREE.MeshBasicMaterial({ color: TINT[s] }); group.add(new THREE.Mesh(q.build().geometry, mat)); }
  const T = 2048, V = T / 10.4, labels = canvasTexture(T, g => { g.fillStyle = '#f3d28c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${V * .42}px "Alegreya", serif`; g.shadowColor = 'rgba(10,4,0,.85)'; g.shadowBlur = 5; g.shadowOffsetY = 2; for (const q of [0, 1]) { g.save(); g.translate(T / 2, T / 2); g.rotate(q * Math.PI); for (let i = 0; i < 8; i++) { const x = (i - 3.5) * V, n = q ? 7 - i : i; g.fillText('abcdefgh'[n], x, 4.42 * V); g.fillText(String(n + 1), -4.45 * V, -x); } g.restore(); } });
  const text = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4), new THREE.MeshStandardMaterial({ map: labels, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); text.rotation.x = -Math.PI / 2; text.position.y = -.074; text.receiveShadow = true; group.add(text); void crumb; return group;
}

// Every step leaves a mark that burns for a while in the colour of the side that made it.
export class EmberCover {
  constructor(scene) {
    const c = this.canvas = document.createElement('canvas'); c.width = c.height = this.S = 1024; this.g = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.hot = 0; this.acc = 0; this.n = 0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex, color: new THREE.Color(1.7, 1.7, 1.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.y = .0045; m.renderOrder = 1; scene.add(m); this.mesh = m; this.reset();
  }
  reset() { this.g.globalCompositeOperation = 'source-over'; this.g.fillStyle = '#000'; this.g.fillRect(0, 0, this.S, this.S); this.tex.needsUpdate = true; this.hot = 0; this.mesh.visible = false; }
  fall(dt) { if (this.hot <= 0) return; this.hot -= dt; if ((this.acc += dt) < .1) return; const g = this.g; g.fillStyle = `rgba(0,0,0,${Math.min(1, this.acc * .42)})`; g.fillRect(0, 0, this.S, this.S); this.acc = 0; this.tex.needsUpdate = true; if (this.hot <= 0) this.reset(); }
  ink(side) { return side > 0 ? '255,132,38' : '40,235,185'; }
  glyph(g, U) { drawRune(g, CARVED[this.n++ % 19], 0, 0, .52 * U); }
  print(x, z, dir, kind, n = 0, side = 1) {
    const g = this.g, U = this.S / 8.2, c = this.ink(side); g.save(); g.translate((x / 8.2 + .5) * this.S, (z / 8.2 + .5) * this.S); g.lineCap = g.lineJoin = 'round'; g.shadowColor = `rgb(${c})`; g.shadowBlur = 22; g.fillStyle = `rgba(${c},.85)`; g.strokeStyle = `rgb(${c})`;
    if (kind === 'boots') { g.rotate(Math.atan2(dir.z, dir.x)); g.beginPath(); g.ellipse(0, (n % 2 ? .13 : -.13) * U, .12 * U, .06 * U, 0, 0, 7); g.fill(); } else if (kind === 'keel') { g.rotate(Math.atan2(dir.z, dir.x)); g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(.2 * U, s * .06 * U); g.quadraticCurveTo(-.1 * U, s * .16 * U, -.42 * U, s * .34 * U); g.stroke(); } } else { g.lineWidth = 9; this.glyph(g, U, side); }
    g.restore(); this.hot = 11; this.mesh.visible = true; this.tex.needsUpdate = true;
  }
}
