// Sparks, smoke, debris and fire: one pool of quads that the graphics card moves by itself. From Golden Gate Rush; here every particle keeps its place in the world.
import * as THREE from 'three';
import { U, SKY, BLAST } from './look.js';

const MAX = 10000;
export const KIND = { spark: 0, smoke: 1, spray: 2, glass: 3, flame: 4, fire: 5, ember: 6 };

export class Particles {
  constructor() {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = MAX; this.at = 0; this.lo = MAX; this.hi = -1; this.t = 0; this.rich = 1;
    const attr = (n, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.a = attr('aPos', 4); this.b = attr('aVel', 4); this.c = attr('aLook', 4); this.d = attr('aCol', 4); for (let i = 0; i < MAX; i++) this.a.array[i * 4 + 3] = -99;
    this.u = { uNow: { value: 0 }, uFloor: { value: .02 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...U, ...this.u }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */`attribute vec4 aPos, aVel, aLook, aCol; uniform float uNow, uFloor; varying vec2 vUv; varying vec4 vCol; varying float vKind, vAge; varying vec3 vWPos; varying float vUp;
        void main() {
          float age = uNow - aPos.w, life = aLook.y, t = age / life; vKind = aLook.z; vAge = t; vUv = position.xy; vCol = aCol; if (t < 0. || t > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          float drag = vKind < .5 ? .5 : vKind < 1.5 ? 1.9 : vKind < 2.5 ? 1.3 : vKind < 3.5 ? .25 : vKind < 4.5 ? 3. : vKind < 5.5 ? 2.6 : 1.3, fall = vKind < .5 ? 9.8 : vKind < 1.5 ? -.75 : vKind < 2.5 ? 5.5 : vKind < 3.5 ? 9.8 : vKind < 4.5 ? -.6 : vKind < 5.5 ? -2.4 : 1.1, grow = vKind < .5 ? 0. : vKind < 1.5 ? 2.2 : vKind < 2.5 ? 1.7 : vKind < 3.5 ? 0. : vKind < 4.5 ? .4 : vKind < 5.5 ? 1.5 : -.6;
          float k = (1. - exp(-drag * age)) / drag; vec3 p = aPos.xyz + aVel.xyz * k; p.y -= .5 * fall * age * age; vec3 v = aVel.xyz * exp(-drag * age); v.y -= fall * age;
          if (vKind > 5.5) { float q = aLook.w * 7.; p += vec3(sin(age * 3.1 + q), sin(age * 2.3 + q * 1.7) * .5, cos(age * 2.7 + q * 2.3)) * min(age, 1.6) * 1.6; } // embers ride the hot air
          if (vKind < .5 || (vKind > 2.5 && vKind < 3.5)) { // hard bits bounce once and skid
            float fl = uFloor; if (p.y < fl) { p.y = fl + abs(p.y - fl) * .22; v.y = abs(v.y) * .3; } }
          else p.y = max(p.y, .3);
          float size = aLook.x * (1. + grow * t); vWPos = p; vec4 mv = viewMatrix * vec4(p, 1.);
          if (vKind < .5) { vec3 e = (viewMatrix * vec4(v - vec3(0., 0., aVel.w), 0.)).xyz; vec2 dir = normalize(e.xy + 1e-4); float l = size + length(e) * .02; mv.xy += dir * position.y * l + vec2(-dir.y, dir.x) * position.x * size; }
          else { float a = aLook.w + age * (vKind > 2.5 && vKind < 3.5 ? 9. : .6), s = sin(a), c = cos(a); mv.xy += mat2(c, s, -s, c) * position.xy * size * (vKind > 2.5 && vKind < 3.5 ? vec2(1., abs(cos(a * 1.7)) + .1) : vec2(1.)); }
          vUp = (inverse(viewMatrix) * mv).y; gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`varying vec2 vUv; varying vec4 vCol; varying float vKind, vAge; varying vec3 vWPos; varying float vUp; ${SKY} ${BLAST}
        float puffy(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise1(p); p = p * 2.1 + 11.3; a *= .5; } return s; }
        void main() {
          float r = length(vUv); vec3 amb = (uMid * .5 + uAway * .35 + uGlow * .12) * (.4 + .6 * uDay) + vec3(.1, .07, .045) * uLamp + blastAt(vWPos, vec3(0., 1., 0.)) * .5; amb *= 1. - .6 * uCover;
          if (vKind < .5) { float a = (1. - abs(vUv.x)) * (1. - vUv.y * vUv.y); vec3 c = mix(vec3(1., .82, .45), vec3(1., .26, .05), vAge) * vCol.rgb; gl_FragColor = vec4(c * a * (1. - vAge * vAge) * 9. * vCol.a, 0.); return; }
          if (vKind < 1.5) { // Smoke has a body: noise shapes it, the sun lights the side it stands on and shines through the thin edges, and it lies down softly on the road.
            vec2 q = vUv * 1.7 + vCol.a * 30. + vWPos.xz * .15; float n = puffy(q + vAge), h = clamp(1. - r * r + (n - .5) * 1.5, 0., 1.), nx = puffy(q + vAge + vec2(.22, 0.)) - n, ny = puffy(q + vAge + vec2(0., .22)) - n; vec3 sn = normalize(vec3(vUv.x * .7 - nx * 2.6, vUv.y * .7 - ny * 2.6, .55)), sd = normalize((viewMatrix * vec4(uSun, 0.)).xyz);
            float a = smoothstep(.12, .85, h) * (1. - vAge) * smoothstep(0., .08, vAge) * vCol.a * smoothstep(-.02, .3, vUp), lit = max(dot(sn, sd) * .6 + .4, 0.), thru = pow(max(-sd.z, 0.), 3.) * (1. - h) * 1.4; gl_FragColor = vec4(vCol.rgb * (amb * (.55 + .45 * h) + uSunC * .11 * (lit + thru) * uDay) * a, a); return; }
          if (vKind < 2.5) { float a = smoothstep(1., .1, r) * (.35 + .65 * noise1(vUv * 5. + vCol.a * 50.)) * (1. - vAge) * vCol.a; gl_FragColor = vec4((amb * 1.25 + .02) * vCol.rgb * a, a * .8); return; }
          if (vKind < 3.5) { if (max(abs(vUv.x), abs(vUv.y)) > .8) discard; float a = (1. - vAge * vAge) * .9; gl_FragColor = vec4((amb * 1.6 + uGlow * .3) * vCol.rgb * a, a); return; }
          if (vKind > 5.5) { float a = smoothstep(1., 0., r), on = .55 + .45 * sin(vAge * 60. + vCol.g * 90.); gl_FragColor = vec4(vCol.rgb * a * a * (1. - vAge * vAge) * on * 11. * vCol.a, 0.); return; }
          if (vKind > 4.5) { // Fire: white in the middle, orange, then red at the torn edges, and soot where it has gone out. b: which piece of noise it is cut from.
            vec2 q = vUv * 1.25 + vCol.b * 37.; float n = puffy(q + vec2(0., -vAge * 1.3)), n2 = puffy(q * 2.3 + 7. + vAge), h = clamp(1. - r * r + (n - .5) * 1.5 + (n2 - .5) * .7, 0., 1.), heat = clamp(h * 1.55 - vAge * 1.55 + (n2 - .5) * .7, 0., 1.);
            vec3 f = mix(vec3(.75, .04, .004), vec3(1., .27, .025), smoothstep(.05, .5, heat)); f = mix(f, vec3(1., .66, .24), smoothstep(.6, 1.05, heat)); float a = smoothstep(.14, .5, h) * (1. - smoothstep(.5, 1., vAge)) * smoothstep(-.02, .25, vUp) * vCol.a; gl_FragColor = vec4((f * heat * heat * 3.3 + amb * vec3(.05, .045, .04)) * a, a * mix(.75, .45, heat)); return; }
          float a = smoothstep(1., 0., r) * (1. - vAge); gl_FragColor = vec4(vCol.rgb * a * a * 6. * vCol.a, 0.);
        }`,
    });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  // kind, place, speed, size, life in seconds, colour, strength.
  one(kind, p, v, size, life, col = [1, 1, 1], a = 1, seen = 0) {
    const i = this.at; this.at = (i + 1) % MAX; this.a.array.set([p[0], p[1], p[2], this.t], i * 4); this.b.array.set([v[0], v[1], v[2], seen], i * 4); this.c.array.set([size, life, KIND[kind], Math.random() * 6.28], i * 4); this.d.array.set([col[0], col[1], col[2], a], i * 4); this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i);
  }
  burst(kind, n, p, v, spread, size, life, col, a, seen) { const r = () => Math.random() * 2 - 1; n = Math.max(1, Math.round(n * this.rich)); for (let i = 0; i < n; i++) this.one(kind, [p[0] + r() * size * .5, Math.max(.05, p[1] + r() * size * .5), p[2] + r() * size * .5], [v[0] + r() * spread[0], v[1] + r() * spread[1], v[2] + r() * spread[2]], size * (.6 + Math.random() * .8), life * (.55 + Math.random() * .7), col, a, seen); }
  reset() { this.a.array.fill(-99); this.lo = 0; this.hi = MAX - 1; }
  update(dt) {
    this.t += dt; this.u.uNow.value = this.t; if (this.hi >= 0) { for (const q of [this.a, this.b, this.c, this.d]) { q.clearUpdateRanges(); q.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); q.needsUpdate = true; } this.lo = MAX; this.hi = -1; }
  }
}


// Rain, and dust that turns into streaks at speed. Both fill a box around the eye and cost nothing while hidden.
export class Veil {
  constructor(n, box, rain) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = this.n = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4)); this.g = g; this.u = { uEye: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uMuch: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...this.u }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute vec4 aSeed; uniform float uTime, uMuch; uniform vec3 uEye, uVel; varying float vA; varying vec2 vUv; void main() { vUv = position.xy; vec3 box = vec3(${box.map(v => v.toFixed(1))}), p = aSeed.xyz * box; ${rain ? 'p.y -= uTime * (26. + aSeed.w * 8.); vec3 own = vec3(2., -30., 0.);' : 'p += sin(uTime * .3 + aSeed.w * 60.) * 1.5; vec3 own = vec3(0.);'} vec3 lo = uEye - box * .5; p = lo + mod(p - lo, box); vec3 v = (own - uVel) * ${rain ? '.011' : '.016'}; vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p + v, 1.); vec2 d = normalize(b.xy / max(-b.z, .1) - a.xy / max(-a.z, .1) + 1e-5); vec4 q = mix(a, b, position.y); q.xy += vec2(-d.y, d.x) * position.x * ${rain ? '.008' : '.016'} * (1. + max(0., -a.z) * .035); float far = -a.z; vA = step(aSeed.w, uMuch) * smoothstep(3., 10., far) * (1. - smoothstep(${(box[2] * .3).toFixed(1)}, ${(box[2] * .5).toFixed(1)}, far)); gl_Position = b.z > -.5 || a.z > -.5 ? vec4(2., 2., 2., 1.) : projectionMatrix * q; }`,
      fragmentShader: `varying float vA; varying vec2 vUv; ${SKY} void main() { vec3 c = (uMid * .5 + uAway * .3 + uHor * .1) * (.35 + .65 * uDay) + vec3(.16, .12, .08) * uLamp + uBolt * .4; gl_FragColor = vec4(c * vA * (1. - abs(vUv.x)) * ${rain ? '.6' : '.75 * sin(3.14 * vUv.y)'}, 1.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
  }
  update(eye, vel, much) { this.mesh.visible = much > .01; this.u.uMuch.value = much; this.u.uEye.value.copy(eye); this.u.uVel.value.copy(vel); }
}
