// Sparks, smoke, spray, glass and flame: one pool of quads that the graphics card moves by itself. Rain is a second, simpler one.
import * as THREE from 'three';
import { U, SKY, LAMPS } from './skin.js';

const MAX = 5200;
export const KIND = { spark: 0, smoke: 1, spray: 2, glass: 3, flame: 4 };

export class Particles {
  constructor() {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = MAX; this.at = 0; this.lo = MAX; this.hi = -1; this.t = 0; this.s0 = 0;
    const attr = (n, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.a = attr('aPos', 4); this.b = attr('aVel', 4); this.c = attr('aLook', 4); this.d = attr('aCol', 4); for (let i = 0; i < MAX; i++) this.a.array[i * 4 + 3] = -99;
    this.u = { uNow: { value: 0 }, uHere: { value: 0 }, uFloor: { value: .02 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...U, ...this.u }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */`attribute vec4 aPos, aVel, aLook, aCol; uniform float uNow, uHere, uFloor; varying vec2 vUv; varying vec4 vCol; varying float vKind, vAge; varying vec3 vWPos; varying float vUp;
        void main() {
          float age = uNow - aPos.w, life = aLook.y, t = age / life; vKind = aLook.z; vAge = t; vUv = position.xy; vCol = aCol; if (t < 0. || t > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          float drag = vKind < .5 ? .5 : vKind < 1.5 ? 1.9 : vKind < 2.5 ? 1.3 : vKind < 3.5 ? .25 : 3., fall = vKind < .5 ? 9.8 : vKind < 1.5 ? -.75 : vKind < 2.5 ? 5.5 : vKind < 3.5 ? 9.8 : -.6, grow = vKind < .5 ? 0. : vKind < 1.5 ? 2.6 : vKind < 2.5 ? 1.7 : vKind < 3.5 ? 0. : .4;
          float k = (1. - exp(-drag * age)) / drag; vec3 p = vec3(aPos.xy, aPos.z + uHere) + aVel.xyz * k; p.y -= .5 * fall * age * age; vec3 v = aVel.xyz * exp(-drag * age); v.y -= fall * age;
          if (vKind < .5 || (vKind > 2.5 && vKind < 3.5)) { // hard bits bounce once and skid
            float fl = uFloor; if (p.y < fl) { p.y = fl + abs(p.y - fl) * .22; v.y = abs(v.y) * .3; } }
          else p.y = max(p.y, .06);
          float size = aLook.x * (1. + grow * t); vWPos = p; vec4 mv = viewMatrix * vec4(p, 1.);
          if (vKind < .5) { vec3 e = (viewMatrix * vec4(v - vec3(0., 0., aVel.w), 0.)).xyz; vec2 dir = normalize(e.xy + 1e-4); float l = size + length(e) * .013; mv.xy += dir * position.y * l + vec2(-dir.y, dir.x) * position.x * size; }
          else { float a = aLook.w + age * (vKind > 2.5 && vKind < 3.5 ? 9. : .6), s = sin(a), c = cos(a); mv.xy += mat2(c, s, -s, c) * position.xy * size * (vKind > 2.5 && vKind < 3.5 ? vec2(1., abs(cos(a * 1.7)) + .1) : vec2(1.)); }
          vUp = (inverse(viewMatrix) * mv).y; gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`varying vec2 vUv; varying vec4 vCol; varying float vKind, vAge; varying vec3 vWPos; varying float vUp; ${SKY} ${LAMPS}
        float puffy(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise1(p); p = p * 2.1 + 11.3; a *= .5; } return s; }
        void main() {
          float r = length(vUv); vec3 amb = (uMid * .5 + uAway * .35 + uGlow * .12) * (.4 + .6 * uDay) + vec3(1., .64, .32) * lampAt(vWPos) * uLamp * .8 + poolAt(vWPos) * .8;
          if (vKind < .5) { float a = (1. - abs(vUv.x)) * (1. - vUv.y * vUv.y); vec3 c = mix(vec3(1., .82, .45), vec3(1., .26, .05), vAge) * vCol.rgb; gl_FragColor = vec4(c * a * (1. - vAge * vAge) * 9. * vCol.a, 0.); return; }
          if (vKind < 1.5) { // Smoke has a body: noise shapes it, the sun lights the side it stands on and shines through the thin edges, and it lies down softly on the road.
            vec2 q = vUv * 1.7 + vCol.a * 30. + vWPos.xz * .15; float n = puffy(q + vAge), h = clamp(1. - r * r + (n - .5) * 1.5, 0., 1.), nx = puffy(q + vAge + vec2(.22, 0.)) - n, ny = puffy(q + vAge + vec2(0., .22)) - n; vec3 sn = normalize(vec3(vUv.x * .7 - nx * 2.6, vUv.y * .7 - ny * 2.6, .55)), sd = normalize((viewMatrix * vec4(uSun, 0.)).xyz);
            float a = smoothstep(.12, .85, h) * (1. - vAge) * smoothstep(0., .08, vAge) * vCol.a * smoothstep(-.02, .3, vUp), lit = max(dot(sn, sd) * .6 + .4, 0.), thru = pow(max(-sd.z, 0.), 3.) * (1. - h) * 1.4; gl_FragColor = vec4(vCol.rgb * (amb * (.55 + .45 * h) + uSunC * .11 * (lit + thru) * uDay) * a, a); return; }
          if (vKind < 2.5) { float a = smoothstep(1., .1, r) * (.35 + .65 * noise1(vUv * 5. + vCol.a * 50.)) * (1. - vAge) * vCol.a; gl_FragColor = vec4((amb * 1.25 + .02) * vCol.rgb * a, a * .8); return; }
          if (vKind < 3.5) { if (max(abs(vUv.x), abs(vUv.y)) > .8) discard; float a = (1. - vAge * vAge) * .9; gl_FragColor = vec4((amb * 1.6 + uGlow * .3) * vCol.rgb * a, a); return; }
          float a = smoothstep(1., 0., r) * (1. - vAge); gl_FragColor = vec4(vCol.rgb * a * a * 6. * vCol.a, 0.);
        }`,
    });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  // p: [x, y, z] with z measured along the road (minus is ahead), v: metres a second.
  one(kind, p, v, size, life, col = [1, 1, 1], a = 1, seen = 0) {
    const i = this.at; this.at = (i + 1) % MAX; this.a.array.set([p[0], p[1], p[2] + this.s0, this.t], i * 4); this.b.array.set([v[0], v[1], v[2], seen], i * 4); this.c.array.set([size, life, KIND[kind], Math.random() * 6.28], i * 4); this.d.array.set([col[0], col[1], col[2], a], i * 4); this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i);
  }
  burst(kind, n, p, v, spread, size, life, col, a, seen) { const r = () => Math.random() * 2 - 1; for (let i = 0; i < n; i++) this.one(kind, [p[0] + r() * .12, Math.max(.05, p[1] + r() * .1), p[2] + r() * .12], [v[0] + r() * spread[0], v[1] + Math.random() * spread[1], v[2] + r() * spread[2]], size * (.6 + Math.random() * .8), life * (.55 + Math.random() * .7), col, a, seen); }
  reset(s) { this.s0 = s; this.a.array.fill(-99); this.lo = 0; this.hi = MAX - 1; }
  // here: metres driven. Every particle keeps its place on the road while the road runs back.
  update(dt, here) {
    this.t += dt; this.u.uNow.value = this.t; this.u.uHere.value = here - this.s0; if (this.hi >= 0) { for (const q of [this.a, this.b, this.c, this.d]) { q.clearUpdateRanges(); q.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); q.needsUpdate = true; } this.lo = MAX; this.hi = -1; }
  }
}

export class Rain {
  constructor(n = 2600) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4)); this.u = { uV: { value: 0 }, uEye: { value: new THREE.Vector3() }, uMove: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...this.u }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute vec4 aSeed; uniform float uTime, uV, uRain, uMove; uniform vec3 uEye; varying float vA; varying vec3 vWPos; void main() { vec3 box = vec3(26., 14., 44.); vec3 p = aSeed.xyz * box; p.y -= uTime * (19. + aSeed.w * 6.); p.z += uMove; p.x += uTime * 1.5; vec3 lo = vec3(uEye.x - 13., uEye.y - 5., uEye.z - 38.); p = lo + mod(p - lo, box); vec3 v = vec3(1.5, -21., uV) * .016; vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p + v, 1.); vec2 d = normalize(b.xy - a.xy + 1e-5); vec4 q = mix(a, b, position.y); q.xy += vec2(-d.y, d.x) * position.x * .0055 * (1. + max(0., -a.z) * .05); vWPos = p; vA = step(aSeed.w, uRain) * smoothstep(.6, 3., -a.z); gl_Position = projectionMatrix * q; }`,
      fragmentShader: `varying float vA; varying vec3 vWPos; ${SKY} ${LAMPS} void main() { vec3 c = (uMid * .45 + uAway * .3) * (.3 + .7 * uDay) + vec3(1., .66, .35) * lampAt(vWPos) * uLamp * .7 + poolAt(vWPos) * .5; gl_FragColor = vec4(c * vA * .42, 1.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
  }
  update(eye, v, s) { this.mesh.visible = U.uRain.value > .01; this.u.uEye.value.copy(eye); this.u.uV.value = v; this.u.uMove.value = s % 44; }
}

// Dust and sea mist hanging in the air: hardly there, until the sun stands behind it or a lamp shines through it.
export class Motes {
  constructor(n = 420) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4)); this.u = { uEye: { value: new THREE.Vector3() }, uMove: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...this.u }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute vec4 aSeed; uniform float uMove; uniform vec3 uEye; varying float vA; varying vec2 vUv; varying vec3 vC; ${SKY} ${LAMPS} void main() { vUv = position.xy; vec3 box = vec3(24., 9., 40.), p = aSeed.xyz * box; p.z += uMove; p += vec3(sin(uTime * .5 + aSeed.w * 40.), sin(uTime * .37 + aSeed.w * 70.) * .6, cos(uTime * .43 + aSeed.w * 90.)) * .8; vec3 lo = vec3(uEye.x - 12., -.2, uEye.z - 38.); p = lo + mod(p - lo, box); vec3 d = normalize(p - uEye); vec4 q = viewMatrix * vec4(p, 1.); float g = max(dot(d, normalize(uSun)), 0.); vC = uSunC * uDay * (.05 + .5 * pow(g, 6.)) + vec3(1., .66, .35) * lampAt(p) * uLamp * .8 + poolAt(p); vA = smoothstep(1.2, 4., -q.z) * (1. - smoothstep(26., 38., -q.z)) * (1. - uRain) * (.3 + .7 * abs(sin(uTime * 1.3 + aSeed.w * 50.))); q.xy += position.xy * (.006 + .012 * aSeed.w * aSeed.w); gl_Position = projectionMatrix * q; }`,
      fragmentShader: 'varying float vA; varying vec2 vUv; varying vec3 vC; void main() { float r = 1. - smoothstep(.1, 1., length(vUv)); gl_FragColor = vec4(vC * r * vA * .55, 1.); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  update(eye, s) { this.u.uEye.value.copy(eye); this.u.uMove.value = s % 40; this.mesh.visible = U.uRain.value < .9; }
}
