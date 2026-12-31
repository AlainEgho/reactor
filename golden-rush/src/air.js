// Everything that happens to the picture after the scene is drawn. Depth tells where each point is, and from that come:
// ambient occlusion (corners and gaps get less sky), volumetric light (sun shafts through the bridge, cones under the lamps), and motion blur (how far each point moved).
import * as THREE from 'three';
import { U } from './skin.js';

const VERT = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const COMMON = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uProjI, uCam; uniform vec2 uNF;
float away(float z) { return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); }
vec3 seen(vec2 uv, float z) { vec4 p = uProjI * vec4(uv * 2. - 1., z * 2. - 1., 1.); return p.xyz / p.w; }
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

const AIR = /* glsl */`${COMMON}
uniform sampler2D tShade; uniform mat4 uShadeM, uProj; uniform vec2 uTexel; uniform vec3 uSunDir, uSunCol, uHeadP, uHeadD; uniform vec3 uHeadC; uniform float uHead, uMist, uS, uLamp, uTime, uRain, uHasShade; uniform int uSteps;
float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float drift(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + 1.), f.x), f.y), f.z); }
void main() {
  float z = texture2D(tDepth, vUv).r; vec3 p = seen(vUv, min(z, .99999)); float d = length(p), jit = dither(gl_FragCoord.xy), ao = 1.;
  if (d < 70.) {
    // The surface's own direction, from the nearer neighbour on each side so edges stay clean.
    vec3 r = seen(vUv + vec2(uTexel.x, 0.), texture2D(tDepth, vUv + vec2(uTexel.x, 0.)).r) - p, l = p - seen(vUv - vec2(uTexel.x, 0.), texture2D(tDepth, vUv - vec2(uTexel.x, 0.)).r), t = seen(vUv + vec2(0., uTexel.y), texture2D(tDepth, vUv + vec2(0., uTexel.y)).r) - p, b = p - seen(vUv - vec2(0., uTexel.y), texture2D(tDepth, vUv - vec2(0., uTexel.y)).r);
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)); float R = .16 + min(d, 24.) * .042, size = min(R * uProj[1][1] * .5 / -p.z, .16), sum = 0.; vec2 asp = vec2(uTexel.x / uTexel.y, 1.);
    for (int i = 0; i < 9; i++) { float a = (float(i) + jit) * 2.39996 + jit * 6.283, k = sqrt((float(i) + .5) / 9.); vec2 uv = vUv + vec2(cos(a), sin(a)) * k * size * asp; vec3 v = seen(uv, texture2D(tDepth, uv).r) - p; float vv = dot(v, v), f = max(R * R - vv, 0.) / (R * R); sum += f * f * max(dot(v, n) - .012 * -p.z * .12 - .006, 0.) / (sqrt(vv) + .02); }
    ao = pow(clamp(1. - sum * .36, 0., 1.), 1.5); ao = mix(ao, 1., smoothstep(35., 70., d));
  }
  vec3 dir = p / d, wd = mat3(uCam) * dir, eye = uCam[3].xyz, light = vec3(0.); float far = min(d, 150.), last = 0., g = dot(wd, uSunDir), phase = .1 + .95 * pow(max(g, 0.), 6.) + 2.2 * pow(max(g, 0.), 40.), thin = 1.;
  for (int i = 0; i < 16; i++) { if (i >= uSteps) break; float q = (float(i) + jit) / float(uSteps), at = far * q * (.35 + .65 * q), step_ = at - last; last = at; vec3 w = eye + wd * at; if (w.y < -.1) break;
    float rho = uMist * exp(-max(w.y, 0.) * .035) * (.45 + 1.1 * drift(vec3(w.x, w.y * 1.6, w.z - uS) * .12 + uTime * .05)); vec3 in_ = vec3(0.);
    float lit = 1.; if (uHasShade > .5) { vec4 s = uShadeM * vec4(w, 1.); vec3 c = s.xyz / s.w; if (all(greaterThan(c, vec3(0.))) && all(lessThan(c, vec3(1.)))) lit = step(c.z - .001, textureLod(tShade, c.xy, 0.).r); } in_ += uSunCol * phase * lit;
    if (uLamp > .02) { float dz = mod(uS - w.z + 25., 50.) - 25., up = 8.4 - w.y; if (up > 0.) for (int k = 0; k < 2; k++) { float x = w.x - (k == 0 ? -12.6 : 12.6), l2 = x * x + dz * dz + up * up, c = up / sqrt(l2); in_ += vec3(1., .62, .3) * uLamp * smoothstep(.66, .93, c) * 34. / (l2 + 7.); } }
    if (uHead > .01) { vec3 v = w - uHeadP; float l = length(v), c = dot(v / l, uHeadD); in_ += uHeadC * uHead * smoothstep(.86, .985, c) * 2.2 / (6. + l * l * .06) * (1. - smoothstep(0., 3., w.y - 1.6 - l * .04)); }
    light += in_ * rho * step_ * thin; thin *= exp(-rho * step_ * .6);
  }
  gl_FragColor = vec4(min(light, vec3(6.)), ao);
}`;
// Smooths the grain of the pass above without crossing the edge of an object.
const SMOOTH = /* glsl */`${COMMON} uniform sampler2D tAir; uniform vec2 uTexel;
void main() { float z = away(texture2D(tDepth, vUv).r), sum = 0.; vec4 c = vec4(0.); for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) { vec2 uv = vUv + (vec2(x, y) - .5) * uTexel; float q = away(texture2D(tDepth, uv).r), w = exp(-abs(q - z) / (.02 * z + .04)) + 1e-4; c += texture2D(tAir, uv) * w; sum += w; } gl_FragColor = c / sum; }`;
const DOWN = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel; uniform float uFirst;
vec3 get(vec2 o) { vec3 c = min(texture2D(tMap, vUv + o * uTexel).rgb, vec3(9.)); if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)), k = max(l - 1.05, 0.); c *= k / (l + 1e-4); c /= 1. + max(c.r, max(c.g, c.b)) * .12; } return c; }
void main() { gl_FragColor = vec4(get(vec2(0.)) * .25 + (get(vec2(-1., -1.)) + get(vec2(1., -1.)) + get(vec2(-1., 1.)) + get(vec2(1., 1.))) * .1875, 1.); }`;
const UP = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel; uniform float uK;
void main() { vec3 c = texture2D(tMap, vUv).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 a = i == 0 ? vec2(1., 0.) : i == 1 ? vec2(-1., 0.) : i == 2 ? vec2(0., 1.) : vec2(0., -1.); vec2 b = i == 0 ? vec2(1.) : i == 1 ? vec2(-1., 1.) : i == 2 ? vec2(1., -1.) : vec2(-1.); c += texture2D(tMap, vUv + a * uTexel).rgb * 2. + texture2D(tMap, vUv + b * uTexel).rgb; } gl_FragColor = vec4(c / 16. * uK, 1.); }`;

const LAST = /* glsl */`${COMMON}
uniform sampler2D tMap, tAir, tGlow; uniform mat4 uWas; uniform vec2 uTexel, uAirTexel; uniform vec3 uLift, uGamma, uGain, uCold, uWarm; uniform float uAirOn, uGlowK, uMoved, uShutter, uRush, uSlow, uHurt, uAspect, uSat, uCon, uExp, uTime, uGrain;
vec3 film(vec3 c) { c *= uExp / .6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .432951) + .238081; c = a / b; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
void main() {
  vec4 here = texture2D(tMap, vUv); float z = texture2D(tDepth, vUv).r, own = clamp(here.a, 0., 2.), jit = dither(gl_FragCoord.xy); vec3 c = here.rgb;
  // Motion blur: where was this point one frame ago? a: how fast its surface runs towards us (0 rides along with us, 1 stands still on the bridge, more: oncoming).
  if (uShutter > 0. && own > .05) { vec3 p = (uCam * vec4(seen(vUv, z), 1.)).xyz; vec4 q = uWas * vec4(p - vec3(0., 0., uMoved * own), 1.); vec2 run = (vUv - (q.xy / q.w * .5 + .5)) * uShutter; float l = length(run); run *= min(1., .045 / max(l, 1e-5)); l = length(run / uTexel);
    if (l > 1.2) { vec3 s = c; float w = 1.; for (int i = 0; i < 9; i++) { float k = (float(i) + jit) / 9. - .5; vec4 t = texture2D(tMap, clamp(vUv - run * k, uTexel, 1. - uTexel)); float ok = smoothstep(.05, .4, t.a); s += min(t.rgb, vec3(14.)) * ok; w += ok; } c = s / w; } }
  if (uAirOn > .5) { // the half-size pass, brought up along the edges
    vec2 f = fract(vUv / uAirTexel - .5), b = (floor(vUv / uAirTexel - .5) + .5) * uAirTexel; float zz = away(z), sum = 0.; vec4 a = vec4(0.);
    for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1), uv = b + o * uAirTexel; float w = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) * (exp(-abs(away(texture2D(tDepth, uv).r) - zz) / (.03 * zz + .05)) + .002); a += texture2D(tAir, uv) * w; sum += w; } a /= max(sum, 1e-5);
    float l = dot(c, vec3(.2126, .7152, .0722)); c = c * mix(a.a, 1., smoothstep(.8, 2.5, l)) + a.rgb; }
  c += texture2D(tGlow, vUv).rgb * uGlowK; c = film(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  // The grade: lift, gamma and gain, a little contrast, cool shadows against warm lights.
  c = pow(clamp(c * uGain + uLift * (1. - c), 0., 1.), uGamma); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uSat); c += uCold * (1. - smoothstep(0., .5, l)) * smoothstep(0., .12, l) + uWarm * smoothstep(.45, .95, l) * (1. - l * .6); c = mix(c, c * c * (3. - 2. * c), uCon);
  vec2 d = vUv - vec2(.5, .54); float r = length(d * vec2(min(uAspect, 1.6), 1.)); l = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, mix(vec3(l), c, .72) * vec3(.93, 1., 1.1), uSlow * .55); c *= 1. - (.3 + .3 * uSlow) * smoothstep(.42, 1.05, r); c = mix(c, vec3(.75, .03, .02), uHurt * smoothstep(.3, .95, r) * .6);
  float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5; c += n * (uGrain * (1. - l) + 1. / 255.); gl_FragColor = vec4(c, 1.);
}`;

const v3 = (...a) => new THREE.Vector3(...a);
// The grade by height of the sun: [height, lift, gamma, gain, saturation, contrast, cold shadows, warm lights]
const LOOK = [
  [30, [.004, .008, .016], [1, 1, 1], [1.02, 1, .975], 1.06, .16, [-.012, .002, .016], [.018, .008, -.012]],
  [11, [.004, .007, .018], [.99, 1, 1.01], [1.05, 1, .93], 1.08, .2, [-.014, .004, .022], [.03, .012, -.018]],
  [2, [.006, .006, .02], [.98, 1, 1], [1.07, .99, .92], 1.1, .22, [-.012, .002, .028], [.034, .008, -.016]],
  [-4, [.004, .005, .02], [1, 1, .98], [1.02, .99, 1.03], 1.1, .2, [-.01, .002, .028], [.024, .006, -.006]],
  [-14, [.002, .006, .016], [1, 1, .98], [.99, 1.01, 1.04], 1.12, .2, [-.01, .006, .022], [.022, .008, -.01]],
];

export class Air {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false; this.scene.add(this.quad); this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.on = true; this.glow = true; this.steps = 10; this.shutter = 1;
    const half = { type: THREE.HalfFloatType, depthBuffer: false }; this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.a = new THREE.WebGLRenderTarget(2, 2, half); this.b = new THREE.WebGLRenderTarget(2, 2, half); this.mips = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(2, 2, half));
    const u = this.u = { tDepth: { value: this.main.depthTexture }, uProjI: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() }, uNF: { value: new THREE.Vector2(.25, 20000) } }, make = (f, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    this.air = make(AIR, { ...u, tShade: { value: null }, uShadeM: { value: new THREE.Matrix4() }, uTexel: { value: new THREE.Vector2() }, uSunDir: { value: v3(0, 1, 0) }, uSunCol: { value: v3() }, uHeadP: { value: v3() }, uHeadD: { value: v3(0, 0, -1) }, uHeadC: { value: v3(1, .92, .8) }, uHead: { value: 0 }, uMist: { value: .004 }, uHasShade: { value: 0 }, uSteps: { value: 10 }, uS: U.uS, uLamp: U.uLamp, uTime: U.uTime, uRain: U.uRain });
    this.smooth = make(SMOOTH, { ...u, tAir: { value: this.a.texture }, uTexel: { value: new THREE.Vector2() } }); this.down = make(DOWN, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 } }); this.up = make(UP, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uK: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.last = make(LAST, { ...u, tMap: { value: this.main.texture }, tAir: { value: this.b.texture }, tGlow: { value: this.mips[0].texture }, uWas: { value: new THREE.Matrix4() }, uTexel: { value: new THREE.Vector2() }, uAirTexel: { value: new THREE.Vector2() }, uLift: { value: v3() }, uGamma: { value: v3(1, 1, 1) }, uGain: { value: v3(1, 1, 1) }, uCold: { value: v3() }, uWarm: { value: v3() }, uAirOn: { value: 1 }, uGlowK: { value: .2 }, uMoved: { value: 0 }, uShutter: { value: 0 }, uRush: { value: 0 }, uSlow: { value: 0 }, uHurt: { value: 0 }, uAspect: { value: 1 }, uSat: { value: 1 }, uCon: { value: 0 }, uExp: { value: 1.06 }, uTime: U.uTime, uGrain: { value: .035 } });
    this.eyeWas = v3(); this.ref = v3();
  }
  resize(w, h) { this.main.setSize(w, h); const a = Math.max(2, w >> 1), b = Math.max(2, h >> 1); this.a.setSize(a, b); this.b.setSize(a, b); this.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.air.uniforms.uTexel.value.set(1 / a, 1 / b); this.smooth.uniforms.uTexel.value.set(1 / a, 1 / b); this.last.uniforms.uAirTexel.value.set(1 / a, 1 / b); this.last.uniforms.uTexel.value.set(1 / w, 1 / h); this.last.uniforms.uAspect.value = w / h; this.fresh = true; }
  pass(m, target) { this.quad.material = m; const r = this.r, auto = r.autoClear; r.autoClear = false; r.setRenderTarget(target); r.render(this.scene, this.eye); r.autoClear = auto; }
  // The colour of the hour. h: height of the sun in degrees.
  grade(h, rain) { let i = 0; while (i < LOOK.length - 2 && h < LOOK[i + 1][0]) i++; const a = LOOK[i], b = LOOK[i + 1], t = Math.max(0, Math.min(1, (a[0] - h) / (a[0] - b[0]))), n = k => a[k] + (b[k] - a[k]) * t, v = (u, k) => u.value.set(...a[k].map((x, j) => x + (b[k][j] - x) * t)), u = this.last.uniforms; v(u.uLift, 1); v(u.uGamma, 2); v(u.uGain, 3); u.uSat.value = n(4) * (1 - .12 * rain); u.uCon.value = n(5); v(u.uCold, 6); v(u.uWarm, 7); }
  // moved: metres the bridge ran back since the last frame; real: seconds it took.
  render(scene, camera, { moved = 0, real = .016, sun, head, still = false } = {}) {
    const r = this.r, u = this.u, L = this.last.uniforms, A = this.air.uniforms; r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    u.uProjI.value.copy(camera.projectionMatrixInverse); u.uProj.value.copy(camera.projectionMatrix); u.uCam.value.copy(camera.matrixWorld); u.uNF.value.set(camera.near, camera.far);
    // A cut to another view is not a movement.
    const cut = this.fresh || this.eyeWas.distanceTo(this.ref.setFromMatrixPosition(camera.matrixWorld)) > 2.5 || Math.abs(moved) > 6; this.fresh = false; this.eyeWas.copy(this.ref); L.uMoved.value = moved; L.uShutter.value = cut || still || real <= 0 ? 0 : Math.min(1.6, .0105 / real) * this.shutter * (1 + 1.1 * L.uRush.value);
    if (this.on) { const s = sun?.shadow?.map?.depthTexture; A.uHasShade.value = s && r.shadowMap.enabled ? 1 : 0; A.tShade.value = s || null; if (s) A.uShadeM.value.copy(sun.shadow.matrix); A.uSunCol.value.set(U.uSunC.value.r, U.uSunC.value.g, U.uSunC.value.b).multiplyScalar(.5); A.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize(); if (head) { A.uHeadP.value.copy(head.position); A.uHeadD.value.copy(head.target.position).sub(head.position).normalize(); A.uHead.value = head.intensity / 300; } A.uSteps.value = this.steps; this.pass(this.air, this.a); this.pass(this.smooth, this.b); }
    L.uAirOn.value = this.on ? 1 : 0;
    if (this.glow) { const D = this.down.uniforms, P = this.up.uniforms, M = this.mips; let from = this.main; M.forEach((m, i) => { D.tMap.value = from.texture; D.uTexel.value.set(1 / from.width, 1 / from.height); D.uFirst.value = i ? 0 : 1; this.pass(this.down, m); from = m; }); for (let i = M.length - 1; i > 0; i--) { P.tMap.value = M[i].texture; P.uTexel.value.set(1 / M[i].width, 1 / M[i].height); P.uK.value = .92; this.pass(this.up, M[i - 1]); } }
    L.uGlowK.value = this.glow ? .17 : 0; this.pass(this.last, null); L.uWas.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  }
}
