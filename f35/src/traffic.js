// Cars on the avenue, cars in the streets behind it, and lanes of flying cars in the newest towns. The graphics card moves them all; each keeps its own place in the world.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress, U } from './look.js';
import { WAY } from './ground.js';
import { rng } from './math.js';

function car() { // x right, y up, front at -z. lamp: 1 head, 2 tail, 3 paint, 4 glass
  const out = [], add = (w, h, d, x, y, z, lamp, squash = 1) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setZ(i, p.getZ(i) * squash); p.setX(i, p.getX(i) * (squash < 1 ? .84 : 1)); } g.translate(x, y, z); g.computeVertexNormals(); g.setAttribute('lamp', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(lamp), 1)); out.push(g); };
  add(1.9, .62, 4.5, 0, .62, 0, 3); add(1.7, .58, 2.5, 0, 1.2, .25, 4, .66); for (const k of [-1, 1]) { add(.42, .2, .1, k * .66, .68, -2.28, 1); add(.48, .2, .1, k * .66, .74, 2.28, 2); } return mergeGeometries(out);
}
const HEAD = /* glsl */`attribute float lamp; attribute vec4 iCar, iHue; varying float vLamp; varying vec3 vHue; uniform sampler2D tLine; uniform vec4 uLine; uniform vec3 uHere; uniform float uBig; ${WAY}
vec4 lineAt(float s) { float f = clamp((s - uLine.y) / uLine.z, 0., uLine.x - 1.01); int i = int(f); return mix(texelFetch(tLine, ivec2(i, 0), 0), texelFetch(tLine, ivec2(i + 1, 0), 0), fract(f)); }
float wrapAt(float a, float mid, float range) { return mod(a - mid + range * .5, range) + mid - range * .5; }`;
// iCar: kind (0 avenue, 1 street along z, 2 street along x, 3 in the air), start, lane, speed.
const PLACE = /* glsl */`vLamp = lamp; vHue = iHue.rgb; float yaw = 0.; vec3 at = vec3(0., .05, 0.); float ok = 1., k = iCar.x; bool back = iCar.w < 0.;
  if (k < .5) { float s = wrapAt(iCar.y + iCar.w * uTime, uHere.z + 700., 2600.); vec4 q = lineAt(s); float l = iCar.z; at.xz = q.xy + vec2(cos(q.z), sin(q.z)) * l; yaw = q.z + (back ? 3.14159 : 0.); ok = step(abs(l) + 2., q.w) * (1. - step(uRunway.x - 60., s) * step(s, uRunway.y + 900.)) * step(at.z, uShore.x - 40.); }
  else if (k < 2.5) { float R = 3120., row = floor(wrapAt(iHue.w * 120. + 60., k < 1.5 ? uHere.x : uHere.y, R) / 120.) * 120., a = wrapAt(iCar.y + iCar.w * uTime, k < 1.5 ? uHere.y : uHere.x, R); at.xz = k < 1.5 ? vec2(row + iCar.z, a) : vec2(a, row + iCar.z); yaw = k < 1.5 ? (back ? 0. : 3.14159) : (back ? -1.5708 : 1.5708); vec4 w = wayAt(at.xz); ok = step(118., abs(w.x)) * step(at.z, uShore.x - 40.) * step(uShore.y + 60., at.z); }
  else { float R = 3400., row = wrapAt(iHue.w * 120., uHere.y, R), a = wrapAt(iCar.y + iCar.w * uTime, uHere.x, R); at = vec3(a, iCar.z, row + sin(a * .004 + iHue.w) * 60.); yaw = back ? -1.5708 : 1.5708; }
  float cs = cos(yaw), sn = sin(yaw), far_ = 1. + uBig * smoothstep(300., 1600., distance(at, cameraPosition)); vec3 t2 = transformed * ok * (lamp < 2.5 ? far_ : 1.); transformed = vec3(t2.x * cs - t2.z * sn, t2.y * (lamp < 2.5 ? 1. : 1.), t2.x * sn + t2.z * cs) + at;`;
export class Traffic {
  constructor(scene) {
    const g = this.g = new THREE.InstancedBufferGeometry(), c = car(); for (const k of ['position', 'normal', 'lamp']) g.setAttribute(k, c.attributes[k]); this.u = { tLine: { value: null }, uLine: { value: new THREE.Vector4() }, uHere: { value: new THREE.Vector3() }, uBig: { value: 1.6 }, tWay: { value: null }, uWayBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uShore: { value: new THREE.Vector2() }, uRunway: { value: new THREE.Vector2() }, uKind: { value: 0 } };
    const m = dress(new THREE.MeshStandardMaterial({ roughness: .3, metalness: .4 }), { vhead: HEAD, head: 'varying float vLamp; varying vec3 vHue;', uniforms: this.u, begin: PLACE, vchunks: { beginnormal_vertex: 'vec3 objectNormal = normal; { float k = iCar.x; bool b = iCar.w < 0.; float y = k < .5 ? lineAt(wrapAt(iCar.y + iCar.w * uTime, uHere.z + 700., 2600.)).z + (b ? 3.14159 : 0.) : k < 1.5 ? (b ? 0. : 3.14159) : (b ? -1.5708 : 1.5708); float c = cos(y), s = sin(y); objectNormal = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c); }' },
      chunks: { color_fragment: 'diffuseColor.rgb = vLamp > 3.5 ? vec3(.015) : vLamp > 2.5 ? vHue : vec3(.1);', emissivemap_fragment: 'if (vLamp < 1.5) totalEmissiveRadiance += vec3(1., .88, .66) * (.3 + 9. * uLamp); else if (vLamp < 2.5) totalEmissiveRadiance += vec3(1., .03, .015) * (.25 + 5. * uLamp);' } });
    const vh = m.onBeforeCompile; m.onBeforeCompile = s => { vh(s); s.vertexShader = s.vertexShader.replace('#include <common>\n', '#include <common>\nuniform float uTime;\n'); }; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = false; scene.add(this.mesh);
  }
  set(way, ground, { air = 0, road = 420, street = 900, seed = 1 } = {}) {
    Object.assign(this.u, { tWay: ground.u.tWay, uWayBox: ground.u.uWayBox, uShore: ground.u.uShore, uRunway: ground.u.uRunway }); const sh = this.mesh.material.userData.shader; if (sh) Object.assign(sh.uniforms, { tWay: ground.u.tWay, uWayBox: ground.u.uWayBox, uShore: ground.u.uShore, uRunway: ground.u.uRunway }); this.u.tLine.value?.dispose(); this.u.tLine.value = way.t; this.u.uLine.value.set(way.n, way.from, way.step, 0); const r = rng(seed * 13 + 5), n = road + street + air, a = new Float32Array(n * 4), h = new Float32Array(n * 4), P = [[.75, .75, .76], [.05, .05, .055], [.35, .37, .4], [.45, .03, .02], [.03, .1, .3], [.6, .42, .05], [.85, .84, .8], [.06, .2, .16]];
    for (let i = 0; i < n; i++) { const d = r.chance(.5) ? 1 : -1; if (i < road) a.set([0, r.in(0, 2600), d * (5.2 + 3.9 * r.int(0, 6)), d * r.in(13, 24)], i * 4); else if (i < road + street) { const k = r.chance(.5) ? 1 : 2; a.set([k, r.in(0, 3120), (k === 1 ? -d : d) * r.pick([2.7, 7]), d * r.in(9, 16)], i * 4); } else a.set([3, r.in(0, 3400), 205 + 14 * r.int(0, 3), (i % 2 ? 1 : -1) * r.in(34, 46)], i * 4); h.set([...r.pick(P), i < road + street ? r.int(0, 25) : r.int(0, 28) + (i % 2) * .12], i * 4); }
    this.g.setAttribute('iCar', new THREE.InstancedBufferAttribute(a, 4)); this.g.setAttribute('iHue', new THREE.InstancedBufferAttribute(h, 4)); this.g.instanceCount = this.all = n;
  }
  move(x, z, s) { this.u.uHere.value.set(x, z, s); }
}
