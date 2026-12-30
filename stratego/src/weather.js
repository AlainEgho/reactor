// The weather and the hour. Here they only change how things look; what mist and mud do to the game with special weapons is in engine.js.
// It is night, or day, or the hours pass: then a day lasts five minutes. The weather turns about once a minute; switched off, the sky clears.
import * as THREE from 'three';
import { SUN, SUNRISE, TOD } from './light.js';
import { MARS } from './era.js';

export const DAY = 300;
const { smoothstep: ss, lerp } = THREE.MathUtils, V = (...a) => new THREE.Vector3(...a), C = s => new THREE.Color(s), any = (a, b) => a + Math.random() * (b - a);
// sky and earth: light from above and below; key: the light that throws the shadows; low: along the ground, out of the sun; env: reflections
const LOOK = {
  dawn: { sky: C('#c9d6f2'), earth: C('#7a5c3c'), amb: .72, key: C('#ffe0b0'), keyI: 4.4, low: C('#ffab62'), lowI: 1.5, fog: C('#8d7176'), thick: .0125, env: .2, at: V(13, 14.5, 4) },
  day: { sky: C('#dfeaff'), earth: C('#8a7a58'), amb: 1.05, key: C('#fff4e0'), keyI: 4.9, low: C('#c4d6ff'), lowI: .6, fog: C('#a3b6c6'), thick: .0095, env: .28, at: V(5, 18.6, 5) },
  dusk: { sky: C('#d0b4cc'), earth: C('#6e4632'), amb: .66, key: C('#ffcda4'), keyI: 3.9, low: C('#ff8a5e'), lowI: 1.4, fog: C('#7d5464'), thick: .013, env: .18, at: V(-12.5, 14.6, 5) },
  night: { sky: C('#8ea6e6'), earth: C('#2e3450'), amb: .78, key: C('#b4caff'), keyI: 2.5, low: C('#5c7ccc'), lowI: .8, fog: C('#161d33'), thick: .015, env: .14, at: V(-5, 18, 7.5) },
};
const FIXED = { night: .8, day: .3 }; // the hour it stays at
const HOURS = [[0, 'dawn'], [.06, 'dawn'], [.17, 'day'], [.44, 'day'], [.56, 'dusk'], [.61, 'dusk'], [.70, 'night'], [.91, 'night'], [1, 'dawn']];
// over: how much cloud; rain, mist, bolts: how much of each; next: what may follow
const KIND = {
  clear: { over: 0, rain: 0, mist: 0, bolts: 0, sec: [38, 62], next: ['cloud', 'cloud', 'mist', 'rain'] }, cloud: { over: .7, rain: 0, mist: .1, bolts: 0, sec: [22, 36], next: ['rain', 'rain', 'storm', 'clear'] },
  rain: { over: .85, rain: .6, mist: .25, bolts: 0, sec: [30, 48], next: ['storm', 'cloud', 'clear', 'mist'] }, storm: { over: 1, rain: 1, mist: .3, bolts: 1, sec: [30, 45], next: ['rain', 'cloud', 'clear'] }, mist: { over: .35, rain: 0, mist: 1, bolts: 0, sec: [28, 42], next: ['clear', 'clear', 'cloud'] },
};

const DROPS = 1500, RINGS = 420, HALF = 13;
function drops() {
  const p = new Float32Array(DROPS * 12), q = new Float32Array(DROPS * 12), idx = []; for (let i = 0; i < DROPS; i++) { const x = any(-HALF, HALF), y = any(0, 16), z = any(-HALF, HALF), r = i / DROPS; for (let k = 0; k < 4; k++) { p.set([x, y, z], (i * 4 + k) * 3); q.set([k % 2 ? 1 : -1, k > 1 ? 1 : 0, r], (i * 4 + k) * 3); } const o = i * 4; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, mid: { value: V(0, 0, 0) }, rain: TOD.rain, night: TOD.night, bolt: TOD.bolt },
    vertexShader: `attribute vec3 q; uniform float t, rain; uniform vec3 mid; varying float a; void main(){
      float sp = 15. + fract(q.z * 91.7) * 5.; vec3 way = normalize(vec3(.16, -1., .07)), p = position; float y = mod(p.y - t * sp, 16.); p = vec3(p.x + mid.x - (y - 8.) * .16, y - .5, p.z + mid.z - (y - 8.) * .07);
      vec4 A = viewMatrix * vec4(p, 1.), B = viewMatrix * vec4(p - way * (.5 + fract(q.z * 37.3) * .4), 1.); vec3 s = normalize(cross(B.xyz - A.xyz, A.xyz)); vec4 v = mix(A, B, q.y); v.xyz += s * q.x * max(.009, -v.z * .00055);
      a = step(q.z, rain) * smoothstep(3., 10., -v.z) * (1. - q.y * .8); gl_Position = a > 0. ? projectionMatrix * v : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying float a; uniform float night, bolt; void main(){ gl_FragColor = vec4(${MARS ? 'mix(vec3(.66,.95,.32), vec3(.50,1.0,.20), night) + bolt * .4, a * .5' : 'mix(vec3(.80,.87,.96), vec3(.46,.56,.78), night) + bolt * .5, a * .34'}); }` }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false; return m;
}
function splashes() { // where the drops land: small rings, each time somewhere else
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), r = new Float32Array(RINGS); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; for (let i = 0; i < RINGS; i++) r[i] = (i + .5) / RINGS; g.setAttribute('r', new THREE.InstancedBufferAttribute(r, 1)); g.instanceCount = RINGS;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { t: { value: 0 }, rain: TOD.rain, night: TOD.night },
    vertexShader: `#include <hills>
attribute float r; uniform float t, rain; varying vec2 q; varying float a; float h(float x){ return fract(sin(x * 127.1) * 43758.5453); } void main(){ q = uv * 2. - 1.; float k = t * (2.2 + h(r) * 1.2) + h(r + 3.) * 9., n = floor(k), u = fract(k); vec2 p = vec2(h(r * 7. + n * .173), h(r * 13. + n * .311)) * 12.6 - 6.3; a = step(h(r + 5.), rain) * (1. - u) * .55; gl_Position = projectionMatrix * viewMatrix * lift(vec4(position * (.05 + u * .2) + vec3(p.x, .03, p.y), 1.)); }`,
    fragmentShader: `varying vec2 q; varying float a; uniform float night; void main(){ float d = length(q); gl_FragColor = vec4(${MARS ? 'mix(vec3(.72,1.,.40), vec3(.5,1.,.25), night)' : 'mix(vec3(.85,.9,.96), vec3(.5,.6,.8), night)'}, a * smoothstep(.55, .8, d) * smoothstep(1., .85, d)); }` }));
  m.frustumCulled = false; m.renderOrder = 2; m.visible = false; return m;
}

export class Weather {
  // on.weather: a switch; on.time: 'night', 'day' or 'live'
  constructor({ stage, world, table, sound, calm }) {
    Object.assign(this, { stage, world, table, sound, calm, on: { weather: false, time: 'live' }, t: 0, hour: 0, goal: null, kind: 'clear', left: 22, wet: 0, bolt: 0, next: 6, claps: [], ring: 0 });
    this.now = { over: 0, rain: 0, mist: 0, bolts: 0 }; this.mix = {}; for (const k of Object.keys(LOOK.dawn)) { const v = LOOK.dawn[k]; this.mix[k] = v.clone ? v.clone() : v; }
    this.drops = drops(); this.rings = splashes(); world.scene.add(this.drops, this.rings); this.dir = V(0, 0, 0); this.grey = C('#7c8590'); this.soaked = new Map(); this.apply();
  }
  set(what, on, quick) { // pressing a switch shows something at once
    if (this.on[what] === on) return; this.on[what] = on; if (what === 'weather') { this.kind = 'clear'; this.left = on && quick ? 1.5 : 22; return; }
    // The hours run ahead to the one that was asked for; when they are to pass by themselves, to just before the next change.
    const h = this.hour, to = FIXED[on] ?? (h > .44 && h < .91 ? .9 : .43); if (quick && !this.calm) this.goal = to; else { this.hour = FIXED[on] ?? 0; this.goal = null; }
  }
  // For the end of a battle: the clouds go, the hours run on to the night and stay there. Afterwards it is what it was.
  gala(on) {
    if (on === !!this.party) return; if (on) { this.party = { hour: this.hour }; if (this.part().night > .95) this.goal = null; else if (this.calm) this.hour = FIXED.night; else this.goal = FIXED.night; return; }
    const to = FIXED[this.on.time] ?? this.party.hour; this.party = null; if (this.calm) this.hour = to; else this.goal = to;
  }
  turn(kind) { const K = KIND[kind]; this.kind = kind; this.left = any(...K.sec); this.next = any(4, 7); }
  update(dt, { quiet } = {}) {
    this.t += dt; const n = this.now, ease = 1 - Math.exp(-dt * .38), W = this.on.weather && !this.party;
    if (this.goal !== null) { const left = (this.goal - this.hour + 1) % 1, step = dt * (this.party ? .3 : .2); if (step >= left) { this.hour = this.goal; this.goal = null; } else this.hour = (this.hour + step) % 1; } else if (this.on.time === 'live' && !this.party) this.hour = (this.hour + dt / DAY) % 1;
    if (W && (this.left -= dt) < 0) { const q = KIND[this.kind].next; this.turn(q[Math.floor(Math.random() * q.length)]); }
    const K = KIND[W ? this.kind : 'clear'], quick = W ? ease : 1 - Math.exp(-dt * 1.6); for (const k of ['over', 'mist', 'bolts']) n[k] += (K[k] - n[k]) * quick; n.rain += ((n.over > .5 || !K.rain ? K.rain : 0) - n.rain) * quick; for (const k in n) if (n[k] < .003) n[k] = 0;
    this.wet += (Math.min(1, n.rain * 1.6) - this.wet) * (1 - Math.exp(-dt * (n.rain > .05 ? .25 : W ? .05 : 1))); if (this.wet < .003) this.wet = 0;
    // Lightning: a soft double flicker, never more than that, and none at all for anyone who asked for less motion. The thunder comes after it.
    this.bolt *= Math.exp(-dt * 7); if (K.bolts && n.rain > .5 && !this.calm && (this.next -= dt) < 0) { this.next = any(7, 15); this.bolt = 1; this.again = .16; this.claps.push(any(.5, 2)); } if (this.again > 0 && (this.again -= dt) <= 0) this.bolt = Math.max(this.bolt, .7);
    for (let i = this.claps.length; i--;) if ((this.claps[i] -= dt) < 0) { this.claps.splice(i, 1); if (!quiet) this.sound.play('thunder'); }
    this.sound.rain(quiet ? 0 : n.rain); if (n.rain > .1 && !this.calm && (this.ring -= dt) < 0) { this.ring = .3 / n.rain; const x = this.table.userData.pools[Math.random() < .5 ? 0 : 1]; this.table.userData.ripple(x + any(-.8, .8), any(-.8, .8), this.world.t); }
    this.apply();
  }
  // How much of each part of the day it is.
  part() { const h = this.hour, w = { dawn: 0, day: 0, dusk: 0, night: 0 }; for (let i = 0; i < HOURS.length - 1; i++) { const [a, p] = HOURS[i], [b, q] = HOURS[i + 1]; if (h >= a && h <= b) { const u = ss(h, a, b); w[p] += 1 - u; w[q] += u; break; } } return w; }
  apply() {
    const { world: W, stage: S, now: n, mix: m } = this, w = this.part(), keys = Object.keys(w); this.parts = w;
    for (const k of Object.keys(LOOK.dawn)) { if (m[k].clone) { m[k][m[k].isColor ? 'setRGB' : 'set'](0, 0, 0); for (const p of keys) if (w[p]) m[k].isColor ? (m[k].r += LOOK[p][k].r * w[p], m[k].g += LOOK[p][k].g * w[p], m[k].b += LOOK[p][k].b * w[p]) : m[k].addScaledVector(LOOK[p][k], w[p]); } else m[k] = keys.reduce((a, p) => a + LOOK[p][k] * w[p], 0); }
    W.tone?.(m); // another country, another light
    // The sun rises where the picture was drawn, climbs over the field and goes down on the other side.
    const a = lerp(.1506, Math.PI + .02, Math.min(1, this.hour / .6)) + (this.hour > .6 ? (this.hour - .6) / .4 * (Math.PI + .13) : 0), s = Math.sin(a), tilt = .5 * Math.max(0, s - .15); this.dir.set(SUNRISE.x * Math.cos(a) / .9887 - SUNRISE.z * tilt, s, SUNRISE.z * Math.cos(a) / .9887 + SUNRISE.x * tilt); SUN.copy(this.dir); if (SUN.lengthSq() < .01) SUN.set(0, 1, .1); SUN.normalize();
    // veil: held in the hand and seen from above, the field is far away and fog would lie over all of it; so there is none.
    const hand = S.hand, pale = hand ? 1 + .35 * w.night : 1, veil = S.touch ? 1 - ss(S.at.el, 22, 42) : 1, haze = n.mist * (hand ? .5 : 1) * veil, o = n.over, b = this.bolt * (hand ? .5 : 1), dim = 1 - .3 * o; TOD.day.value = w.day; TOD.night.value = w.night; TOD.dusk.value = w.dusk; TOD.over.value = o; TOD.rain.value = this.calm ? 0 : n.rain; TOD.haze.value = haze; TOD.bolt.value = b * (.35 + .65 * w.night);
    W.hemi.color.copy(m.sky).lerp(this.grey, o * .25); W.hemi.groundColor.copy(m.earth); W.hemi.intensity = m.amb * (1 + .22 * o) * pale + b * .7; W.key.color.copy(m.key).lerp(this.grey, o * .3 * (1 - w.night)); W.key.intensity = m.keyI * dim * pale + b * 1.2; W.key.position.copy(m.at);
    W.low.color.copy(m.low); W.low.intensity = m.lowI * (1 - .7 * o); W.low.position.set(SUN.x * 20, 6, SUN.z * 20); W.fog.color.copy(m.fog).lerp(this.grey, o * .45 * (1 - w.night)); W.fog.density = m.thick * (1 + .25 * o + .75 * haze) * veil; for (const q of W.mist) q.visible = veil > .01; S.scene.environmentIntensity = m.env * (1 + .5 * this.wet); W.beamK = lerp(1, 3.2, w.night) * (1 - w.day) * (hand ? .5 : 1); W.glowK = 1 + 1.1 * w.night;
    this.drops.visible = this.rings.visible = TOD.rain.value > .01; if (this.drops.visible) { const f = S.at; this.drops.material.uniforms.t.value = this.rings.material.uniforms.t.value = this.t; this.drops.material.uniforms.mid.value.set(f.x || 0, 0, f.z || 0); }
    for (const q of W.soaks) { let k = this.soaked.get(q); if (!k) this.soaked.set(q, k = { c: q.color.clone(), r: q.roughness }); q.color.copy(k.c).multiplyScalar(1 - .3 * this.wet); q.roughness = k.r - .38 * this.wet; }
  }
}
