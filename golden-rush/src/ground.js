// What cars do to the road under them: a soft shadow that sets them down on it, light from their lamps, and the glare of a lamp that looks at you.
import * as THREE from 'three';
import { KINDS } from './kinds.js';
import { U } from './skin.js';

const MAX = 90;
class Layer {
  constructor(max, fragment, { add = true, flat = true, order = 1 } = {}) {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.max = max; this.n = 0;
    const attr = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }; this.a = attr('aAt', 4); this.b = attr('aBox', 4); this.c = attr('aCol', 4);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, /* light adds up, but leaves alone the number air.js keeps in alpha: how a surface moves */ ...(add ? { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}), polygonOffset: flat, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: flat ? `attribute vec4 aAt, aBox, aCol; varying vec2 vUv; varying vec4 vCol, vBox; varying float vD; void main() { vUv = position.xy; vCol = aCol; vBox = aBox; float s = sin(aAt.w), c = cos(aAt.w); vec2 q = position.xy * aBox.xy; q.y += aBox.z; vec3 w = vec3(aAt.x + q.x * c + q.y * s, .014, aAt.z + q.x * s - q.y * c); vD = distance(w, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`
        : `attribute vec4 aAt, aBox, aCol; varying vec2 vUv; varying vec4 vCol, vBox; varying float vD; void main() { vUv = position.xy; vCol = aCol; vBox = aBox; vec4 m = viewMatrix * vec4(aAt.xyz, 1.); vD = -m.z; m.xyz *= 1. - min(.35 / max(vD, 1.), .5); m.xy += position.xy * aBox.xy; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec2 vUv; varying vec4 vCol, vBox; varying float vD; uniform float uWet, uTime; ${fragment}`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.visible = false;
  }
  put(x, y, z, yaw, w, l, off, kind, r, g, b, a) { if (this.n >= this.max) return; const i = this.n++; this.a.setXYZW(i, x, y, z, yaw); this.b.setXYZW(i, w, l, off, kind); this.c.setXYZW(i, r, g, b, a); }
  done() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const a of [this.a, this.b, this.c]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } this.n = 0; }
}

export class Ground {
  constructor() {
    this.group = new THREE.Group();
    this.shade = new Layer(MAX, 'void main() { vec2 q = abs(vUv) * vBox.xy, b = vBox.xy - .62; float d = length(max(q - b, 0.)); float a = vCol.a * (1. - smoothstep(-.05, .62, d)); gl_FragColor = vec4(.006, .007, .012, a * (1. - smoothstep(60., 130., vD))); }', { add: false, order: 1 });
    // kind 0: two overlapping beams in front of a car; 1: a soft round glow. Wet asphalt swallows most of a beam and mirrors the rest.
    this.light = new Layer(MAX * 4, `void main() { float a; if (vBox.w < .5) { float t = vUv.y * .5 + .5, w = .16 + .62 * t; a = 0.; for (int i = 0; i < 2; i++) { float x = (vUv.x - (i == 0 ? -.2 : .2)) / w; a += exp(-x * x * 3.4); } a *= smoothstep(0., .1, t) * pow(clamp(1. - t, 0., 1.), 1.5) * 1.5 * mix(1., .5, uWet); } else a = exp(-dot(vUv, vUv) * 4.2) * (1. - smoothstep(.75, 1., length(vUv))) * mix(1., 1.35, uWet); gl_FragColor = vec4(vCol.rgb * vCol.a * a * (1. - smoothstep(170., 320., vD)), 1.); }`, { order: 2 });
    this.glare = new Layer(MAX * 4, 'void main() { float r = length(vUv), c = exp(-r * r * 26.) * 1.1 + exp(-r * 6.5) * .34, h = exp(-abs(vUv.y) * 34.) * exp(-abs(vUv.x) * 4.5) * .4 * step(.5, vBox.w); gl_FragColor = vec4(vCol.rgb * vCol.a * (c + h) * (1. - smoothstep(.7, 1., r)), 1.); }', { flat: false, order: 6 });
    this.group.add(this.shade.mesh, this.light.mesh, this.glare.mesh);
  }
  // One car. x, z on the road; dir -1 comes towards us. lamp: how bright its lights are now (above 1: high beams).
  car(c, k, s0, { lamp = 0, brake = 0, signal = 0, blink = false, siren = 0, slip = 0 } = {}) {
    if (c.tumble) { if (c.tumble.p[1] < 3) this.shade.put(c.x, 0, -(c.s - s0), 0, c.len * .4, c.len * .4, 0, 0, 0, 0, 0, .5 * (1 - c.tumble.p[1] / 3)); return; }
    const K = KINDS[c.kind], x = c.px + (c.x - c.px) * k, z = -(c.ps + (c.s - c.ps) * k - s0), d = c.dir || 1, yaw = c.yaw + slip + (d < 0 ? Math.PI : 0), sn = Math.sin(yaw), cs = Math.cos(yaw), half = K.len / 2, bike = c.kind === 'bike', near = Math.abs(z) < 130, S = (l, f) => [x + l * cs + f * sn, z + l * sn - f * cs];
    if (near) { this.shade.put(x, 0, z, yaw, K.wid / 2 + .34, half + .3, 0, 0, 0, 0, 0, .62); this.shade.put(x, 0, z, yaw, K.wid / 2 + .02, half - .02, 0, 0, 0, 0, 0, .6); }
    const dark = U.uLamp.value, vis = .1 + .9 * dark; if (lamp > .05 && z > -300) this.light.put(x, 0, z, yaw, bike ? 1.7 : 3, lamp > 1.2 ? 17 : 10.5, half + (lamp > 1.2 ? 16.6 : 10.1), 0, 1, .87, .66, .34 * lamp * dark);
    if (near && (brake > .1 || lamp > .05)) { const b = brake > .1 ? .42 * vis + .06 : .1 * lamp * dark; this.light.put(x, 0, z, yaw, K.wid * .95, 2.6, -half - 1.1, 1, 1, .035, .02, b); }
    if (near && signal && blink) for (const q of signal === 2 ? [-1, 1] : [signal]) this.light.put(x, 0, z, yaw, 1.2, 1.4, half * .9, 1, 1, .42, .04, .3 * vis);
    // Glare: the lamps that face the camera.
    const hy = K.hgt > 2.6 ? .85 : bike ? .86 : K.hgt > 1.7 ? .84 : c.kind === 'sport' ? .57 : .66, ty = K.hgt > 2.2 ? 1.05 : bike ? .92 : c.kind === 'sport' ? .66 : .74, face = d < 0 ? 1 : -1, w = bike ? 0 : K.wid * .36;
    if (face > 0 && lamp > .05 && z < 4) for (const l of bike ? [0] : [-w, w]) { const [a, b] = S(l, half); const far = Math.min(1, -z / 60), size = (.42 + .75 * far) * (lamp > 1.2 ? 1.9 : 1); this.glare.put(a, hy, b, 0, size * 1.5, size, 0, lamp > 1.2 ? 1 : 0, 1, .9, .74, (.16 + .62 * dark) * lamp); }
    if (c.id !== 'me' && face < 0 && z < 6 && (brake > .1 || lamp * dark > .05)) for (const l of bike ? [0] : [-w, w]) { const [a, b] = S(l, -half); const size = brake > .1 ? .62 : .36; this.glare.put(a, ty, b, 0, size * 1.4, size, 0, 0, 1, .06, .03, (brake > .1 ? .75 : .34) * vis); }
    if (siren) for (const q of [-1, 1]) if ((q < 0) === (siren === 1)) { const [a, b] = S(q * .36, 0); this.glare.put(a, 1.63, b, 0, 2.6, 1.7, 0, 1, q < 0 ? 1 : .06, .08, q < 0 ? .1 : 1, .5 + .5 * dark); }
  }
  done() { this.shade.done(); this.light.done(); this.glare.done(); }
}

// The player's lamps thrown on the road: two pools with a sharp upper edge for low beams, one long bright field for high beams.
export function beamPicture(high) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5) / N * 2 - 1, y = 1 - (j + .5) / N * 2; let v = 0; for (const s of [-1, 1]) { const dx = x - s * (high ? .1 : .2); v += high ? Math.exp(-(dx * dx) / .09 - ((y - .06) ** 2) / .075) : Math.exp(-(dx * dx) / .12 - ((y + .16) ** 2) / .05) * (1 / (1 + Math.exp((y - .015 - Math.max(0, x) * .12) * 60))); }
    v = Math.min(1, v * .8) * Math.max(0, 1 - Math.hypot(x, y) ** 6); const k = (j * N + i) * 4; im.data[k] = 255 * v; im.data[k + 1] = 250 * v; im.data[k + 2] = 238 * v; im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
