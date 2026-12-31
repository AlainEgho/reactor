// Under and around the bridge: the water, the real shore of San Francisco (shore.js) and a few boats.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { LAND, SKY, CLOUD, U } from './skin.js';
import { SEA } from './bridge.js';
import { dice } from './paths.js';
import { shore } from './shore.js';
import SHORE from './shore-data.js';

function water(mirror) {
  const geo = new THREE.CircleGeometry(16000, 64); geo.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, tMirror: mirror.map, uMirror: mirror.matrix, uGlass: { value: 0 } },
    vertexShader: 'varying vec3 vWPos; void main() { vec4 p = modelMatrix * vec4(position, 1.); vWPos = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */`varying vec3 vWPos; uniform sampler2D tMirror; uniform mat4 uMirror; uniform float uGlass; ${SKY} ${CLOUD}
      // Many small waves from many directions, bent by slow noise so no line runs straight.
      vec2 slope(vec2 p, float t) { p += (vec2(noise1(p * .31), noise1(p * .27 + 9.)) - .5) * 3.4; vec2 g = vec2(0.); float a = 1., k = 1., th = .6; for (int i = 0; i < 9; i++) { vec2 d = vec2(cos(th), sin(th)); g += d * a * cos(dot(p, d) * k + t * sqrt(k) * 1.9 + float(i) * 1.7); a *= .8; k *= 1.31; th += 2.4; } return g * .42; }
      void main() {
        vec3 ray = vWPos - cameraPosition; float d = length(ray); vec3 v = -ray / d; vec2 p = vec2(vWPos.x, vWPos.z - uFar); float calm = 1. / (1. + d * .0011);
        vec2 g = slope(p * .11, uTime * .5) * .13 * calm + slope(p * .021, uTime * .22) * .055 * calm; vec3 n = normalize(vec3(-g.x, 1., -g.y));
        float c = max(dot(n, v), 0.), fr = .03 + .97 * pow(1. - c, 5.); fr = min(fr, .86); vec3 r = reflect(-v, n); r.y = abs(r.y);
        vec3 deep = mix(vec3(.002, .006, .014), vec3(.012, .06, .075), uDay) + uMid * .03, sky = skyBase(r); { vec4 k = clouds(r); sky = sky * (1. - k.a) + k.rgb; }
        // Sunlight that enters the back of a wave comes out green at its crest.
        vec3 through = vec3(.015, .16, .13) * (uSunC * .25 + uGlow * .3) * uDay * pow(max(dot(ray / d, normalize(vec3(uSun.x, .12, uSun.z))), 0.), 3.) * smoothstep(.0, .16, length(g)) * (.4 + .6 * c); vec3 col = mix(deep + through, sky, fr);
        if (uGlass > .5) { vec4 q = uMirror * vec4(vWPos, 1.); vec2 uv = q.xy / q.w + g * vec2(.10, .34); vec3 s = vec3(0.); for (int i = 0; i < 5; i++) s += textureLod(tMirror, clamp(uv + vec2(0., (float(i) - 2.) * .012), .002, .998), 2.).rgb; col = mix(deep, min(s / 5., vec3(8.)), clamp(fr * 1.5 + .06, 0., .9)); }
        // The glitter path: every wavelet that happens to tilt the sun into the eye.
        vec3 sun = normalize(vec3(uSun.x, max(uSun.y, .012), uSun.z)), h = normalize(sun + v); vec2 sl = h.xz / h.y + g * .5; float w = .011 + .03 * calm, path = exp(-dot(sl * vec2(1., .55), sl * vec2(1., .55)) / w);
        float spark = noise1(p * .35 + uTime * vec2(.9, .6)) * noise1(p * .83 - uTime * vec2(.7, 1.1)); spark = mix(smoothstep(.22, .5, spark) * 3.2, 1., smoothstep(700., 3200., d)); col += uGlow * path * spark * (1.8 * smoothstep(-.03, .02, uSun.y) * uDay + .1 * uDay);
        // City light in long columns at night, and the moon's own path.
        vec3 md = normalize(vec3(-.42, .36, -.84)), mh = normalize(md + v); vec2 ms = mh.xz / mh.y + g * .6; col += vec3(.5, .6, .8) * exp(-dot(ms, ms) / .02) * spark * uNight * .28;
        float f = 1. - exp(-pow(d * uFog * .62, 1.35)); float bank = noise1(p * .0011 + uTime * .006) * noise1(p * .0031 - uTime * .004); f = clamp(f + smoothstep(.22, .55, bank) * .5 * smoothstep(300., 1500., d), 0., 1.); gl_FragColor = vec4(mix(col, haze(ray / d), f), 1.);
      }`,
  });
  const mesh = new THREE.Mesh(geo, m); mesh.position.y = SEA; mesh.frustumCulled = false; return mesh;
}

function sail(c) { const k = new Kit(); k.loft('satin', '#f3efe6', [[-7, 1, 2, .15], [-4, .2, 2, 1.3], [3, 0, 2, 1.9], [6, .4, 2, 1.5]], { sq: 3, sides: 12 }).rod('metal', '#ddd', [0, 2, -.6], [0, 19, -.4], .12); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([0, 3, 0, .8, 3.2, 6, 0, 18, 0, 0, 3, 0, 0, 18, 0, .8, 3.2, 6, 0, 2.6, -6.4, .5, 3, -1, 0, 15, -.7, 0, 2.6, -6.4, 0, 15, -.7, .5, 3, -1], 3)); s.computeVertexNormals(); k.add('cloth', s, c); k.ball('lamp', '#ffe2a8', [0, 19.2, -.4], .5, 1, { seg: 6 }); return k.geometry(); }
function freighter() { const k = new Kit(), r = dice(77), C = ['#b5432c', '#2f6690', '#d7a438', '#6b7f56', '#8d8d8d', '#a33b52']; k.loft('satin', '#7a2320', [[-130, 6, 22, 1], [-112, 1, 20, 12], [-80, 0, 17, 18], [100, 0, 17, 18], [122, 2, 18, 15], [126, 6, 18, 13]], { sq: 5, sides: 20 }).box('satin', '#efeae0', [0, 32, 92], [30, 32, 15], .5).box('glass', '#111', [0, 44, 84.2], [30, 4, .5], 0).box('satin', '#d98a2b', [0, 50, 100], [8, 16, 8], 1); for (let i = 0; i < 13; i++) for (let j = 0; j < 5; j++) for (let h = 0; h < 2 + r() * 4; h++) k.box('dull', r.of(C), [-14 + j * 7, 20 + h * 6, -92 + i * 13], [6.6, 5.8, 12.4], 0); for (let i = 0; i < 8; i++) k.box('lamp', '#ffd9a0', [0, 21 + (i > 6 ? 26 : 0), -110 + i * 28], [2, 1.4, 1], 0); return k.geometry(); }

export class Bay {
  constructor(mirror) {
    this.group = new THREE.Group(); this.water = water(mirror); this.group.add(this.water); this.far = new THREE.Group(); this.fleet = new THREE.Group(); this.group.add(this.far, this.fleet); const put = g => { const m = new THREE.Mesh(g, LAND); m.frustumCulled = false; this.far.add(m); return m; }; put(shore(SHORE, SEA));
    this.boats = []; const r = dice(5); for (const [x, z, c, v] of [[-420, -700, '#f6f1e6', 3], [-560, -150, '#e8622c', 2.4], [-820, -520, '#f6f1e6', 2], [150, -420, '#f2d9a0', -2.6], [230, 80, '#f6f1e6', 2.2], [-250, -380, '#d8e4ea', -2.8], [205, -300, '#c94a3a', 2.5]]) { const m = new THREE.Mesh(sail(c), LAND); m.position.set(x, SEA, z); m.scale.setScalar(1.7); m.rotation.y = r() * 6; this.boats.push({ m, x, z, v, heel: r() }); this.fleet.add(m); }
    this.ship = new THREE.Mesh(freighter(), LAND); this.ship.position.set(-900, SEA, -900); this.ship.rotation.y = -1.15; this.fleet.add(this.ship);
  }
  // The bridge has no end, so the far shore only sways a little as the metres go by; the boats drift past and come round again.
  move(s, t) {
    const slow = (1 - Math.cos(s / 14000)) * 160; this.far.position.z = slow; U.uFar.value = s % 60000; this.water.material.uniforms.uGlass.value = this.glass ? 1 : 0;
    for (const b of this.boats) { const z = b.z + t * b.v + (s * .5) % 1400; b.m.position.z = ((z + 700) % 1400 + 1400) % 1400 - 700; b.m.rotation.z = Math.sin(t * .7 + b.heel * 6) * .05 + .12; } this.ship.position.x = -900 + ((t * 5) % 700) - 200; this.ship.position.z = -900 + slow * .4;
  }
}
