// Day, sunset, night and dawn. Everything about the light hangs on one number: how high the sun stands. From Golden Gate Rush; here the sun may stand anywhere.
import * as THREE from 'three';
import { U, SKY, CLOUD } from './look.js';

// The sky is a high dynamic range panorama, worked out here instead of photographed, so it can follow the sun. Clouds are too costly to work out sixty times a second:
// they are marched through once, a few columns a frame, into a wide picture (light, and how much of the sky it hides), and the old picture fades into the new one.
const WIDE = 3072, TALL = 384, SLICES = 48;
const PANORAMA = /* glsl */`varying vec2 vUv; uniform float uSeed; ${SKY}
  float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise1(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; a *= .5; } return s; }
  float thick(vec2 p, float h) { float n = fbm(p * vec2(.62, 1.15) + uSeed), m = fbm(p * 3.1 - uSeed * .7); float body = smoothstep(.52 + .16 * h * h, .8, n + (m - .5) * (.2 + .22 * h)); return body * smoothstep(0., .12, h) * (1. - smoothstep(.7, 1., h)); }
  void main() {
    float a = vUv.x * 6.2831853, y = vUv.y * vUv.y, c = sqrt(1. - y * y); vec3 d = vec3(sin(a) * c, y, -cos(a) * c), sun = normalize(vec3(uSun.x, max(uSun.y, .05), uSun.z)); if (uNight > .6) sun = normalize(uMoon);
    float g = max(dot(d, sun), 0.), hg = .32 + .5 * pow(g, 4.) + 1.7 * pow(g, 26.); vec2 base = d.xz / (y + .16), dir = d.xz / (y + .16) * .22, sl = sun.xz / (sun.y + .35) * .11; vec3 light = vec3(0.); float left = 1.;
    vec3 amb = mix(uMid, uZen, .35) * .85 + uHor * .12, key = uSunC * .26;
    for (int i = 0; i < 9; i++) { float h = (float(i) + .5) / 9.; vec2 p = base + dir * h; float t = thick(p, h); if (t < .01) continue; float s = thick(p + sl, min(h + .16, .95)) + thick(p + sl * 2.4, min(h + .36, .95)); float beer = exp(-s * 1.9), powder = 1. - .6 * exp(-t * 3.); vec3 q = key * beer * powder * hg * 2.1 + amb * (.45 + .6 * h); float k = 1. - exp(-t * 1.15); light += left * k * q; left *= 1. - k; if (left < .02) break; }
    float low = smoothstep(.012, .11, y), wisp = smoothstep(.5, .95, fbm(d.xz / (y + .3) * vec2(1.1, 5.) + 40. + uSeed)) * .3 * smoothstep(.06, .3, y); light = light * low + left * wisp * (key * hg * .8 + amb * .5); gl_FragColor = vec4(light, clamp((1. - left) * low + left * wisp, 0., 1.));
  }`;

//        height  zenith     middle     horizon    far side   glow      g    sunlight   s    sky fill   ground     f    env
const KEY = [
  [30, '#1a55aa', '#4f8fcb', '#a9cbe0', '#93b9d6', '#fff0d2', .5, '#fff0da', 5, '#9fc0ea', '#5f5a52', .8, .62],
  [20, '#245fae', '#6a9fce', '#e2d2b4', '#a9c4d6', '#ffd79a', .65, '#ffe6bf', 4.7, '#aecbea', '#6e6658', .98, .68],
  [15, '#3a74b8', '#86b1d2', '#ffd79a', '#c4d3dc', '#ffb45e', .8, '#ffd9a2', 4.4, '#a8c6e6', '#6e6050', .95, .62],
  [7, '#3967aa', '#b3a8b0', '#ffb765', '#d8bcae', '#ff9a44', 1.3, '#ffb969', 4.2, '#a5b2d0', '#7a5a44', .85, .58],
  [2, '#30498a', '#b9788c', '#ff8a3a', '#ad8aa4', '#ff6d26', 1.7, '#ff8740', 3.1, '#9187b4', '#6e4638', .75, .54],
  [-.6, '#253770', '#93588a', '#ff6a2c', '#75628e', '#ff5520', 1.4, '#ff6a2c', .9, '#77699e', '#4c3036', .62, .46],
  [-4, '#131d47', '#4b3672', '#d94a36', '#322f5c', '#ff3f22', .6, '#ff5a30', 0, '#3f3f7c', '#241c2e', .5, .34],
  [-8, '#070c22', '#141a42', '#3a2453', '#12183a', '#5a2a50', .12, '#90b0ff', .35, '#26305e', '#14121f', .42, .24],
  [-14, '#03060f', '#0a1029', '#171738', '#0a1026', '#201a40', .03, '#90b0ff', .45, '#222c58', '#12101c', .4, .2],
].map(k => k.map(v => typeof v === 'string' ? new THREE.Color(v) : v));

export const REACH = 330; // metres of shadow to each side
export class Sky {
  constructor(renderer, scene) {
    this.renderer = renderer; this.scene = scene; this.height = 11; this.c = new THREE.Color();
    this.sun = new THREE.DirectionalLight('#fff', 4); const s = this.sun.shadow; this.sun.castShadow = true; s.mapSize.set(4096, 4096); Object.assign(s.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 2400 }); s.bias = -.0006; s.normalBias = .5; this.az = 0;
    this.fill = new THREE.HemisphereLight('#fff', '#444', 1); scene.add(this.sun, this.sun.target, this.fill);
    const mat = this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { ...U, uEnv: { value: 0 }, uCloud: { value: 1 } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; gl_Position.z = p.w * .999999; }',
      fragmentShader: /* glsl */`varying vec3 vDir; uniform float uEnv, uCloud; ${SKY} ${CLOUD}
        void main() {
          vec3 d = normalize(vDir), sun = normalize(uSun), c = skyBase(d); float g = max(dot(d, sun), 0.);
          if (d.y > 0. || uEnv < .5) {
            float up = max(d.y, 0.);
            // Stars, then the sun, then cloud in front of both.
            if (uNight > .05) { vec3 q = d * 190.; vec3 i = floor(q); float r = hash1(i.xy + i.z * 3.7), tw = .7 + .3 * sin(uTime * 2. + r * 90.); c += vec3(.8, .88, 1.) * smoothstep(.9975, 1., r) * (1. - smoothstep(.1, .45, length(fract(q) - .5))) * uNight * tw * smoothstep(.02, .2, d.y) * 1.6;
              vec3 md = normalize(uMoon); float mg = dot(d, md); float disc = smoothstep(.99972, .99979, mg); c += disc * vec3(1., .95, .84) * uNight * uNight * (1.4 + .5 * noise1(d.xy * 160.)) + vec3(.35, .42, .6) * pow(max(mg, 0.), 220.) * .35 * uNight; }
            c += uGlow * smoothstep(.99965, .99978, g) * 9. * smoothstep(-.035, .0, uSun.y) * uDay;
            vec4 k = clouds(d) * uCloud; c = c * (1. - k.a) + k.rgb + uBolt * (.25 + 2.2 * k.a) * (.3 + .7 * pow(max(dot(d, uBoltD), 0.), 3.)); c += uSmog * (1. - smoothstep(0., .42, d.y)) * (.7 + .6 * noise1(d.xz * 7. + uTime * .05));
            c = mix(c, mix(uZen, uAway, .5) * .55, uRain * .55 * smoothstep(-.02, .5, d.y + .1));
          }
          if (uEnv > .5) { if (d.y < 0.) c = mix(c * .4, vec3(.05, .05, .055) + uHor * .06, smoothstep(0., .15, -d.y));
            // At night the paint of the cars also mirrors the signs they pass.
            float a = atan(d.x, -d.z), b = smoothstep(.05, .2, d.y) * (1. - smoothstep(.3, .6, d.y)); c += uNeon * b * (vec3(1., .1, .5) * pow(max(sin(a * 3. + 1.), 0.), 6.) + vec3(.05, .75, 1.) * pow(max(sin(a * 3. - 1.6), 0.), 6.) + vec3(1., .5, .15) * pow(max(sin(a * 2. + .3), 0.), 10.)) * 1.5; }
          gl_FragColor = vec4(c, 1.);
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.pm = new THREE.PMREMGenerator(renderer); this.small = new THREE.Scene(); this.small.add(new THREE.Mesh(this.dome.geometry, mat)); this.last = 99; this.wait = 0;
  }
  // The panorama: all of it at once, or the next few columns.
  paint(renderer, all) {
    if (!this.pan) { const rt = () => { const q = new THREE.WebGLRenderTarget(WIDE, TALL, { type: THREE.HalfFloatType, depthBuffer: false }); q.texture.wrapS = THREE.RepeatWrapping; return q; }; this.pan = [rt(), rt()]; this.brush = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...U, uSeed: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PANORAMA })); this.brush.frustumCulled = false; this.easel = new THREE.Scene(); this.easel.add(this.brush); this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.now = 0; this.col = SLICES; this.at = 99; this.seed = 0; }
    const draw = (to, from, n) => { const q = this.pan[to], w = WIDE / SLICES, auto = renderer.autoClear; renderer.autoClear = false; this.brush.material.uniforms.uSeed.value = this.seed; q.scissorTest = true; q.scissor.set(from * w, 0, n * w, TALL); q.viewport.set(0, 0, WIDE, TALL); renderer.setRenderTarget(q); renderer.render(this.easel, this.flat); renderer.setRenderTarget(null); renderer.autoClear = auto; };
    if (all) { this.seed = 0; draw(this.now, 0, SLICES); U.tSkyA.value = U.tSkyB.value = this.pan[this.now].texture; U.uSkyMix.value = 0; this.at = this.height; this.col = SLICES; this.fade = 0; return; }
    if (this.fade > 0) { this.fade -= 1 / 150; U.uSkyMix.value = 1 - Math.max(0, this.fade); if (this.fade <= 0) { this.now = 1 - this.now; U.tSkyA.value = this.pan[this.now].texture; U.uSkyMix.value = 0; } return; }
    if (this.col < SLICES) { draw(1 - this.now, this.col, 1); if (++this.col === SLICES) { U.tSkyB.value = this.pan[1 - this.now].texture; this.fade = 1; } return; }
    if (Math.abs(this.height - this.at) > .4) { this.at = this.height; this.seed += .035; this.col = 0; }
  }
  // The light for a sun this many degrees above the sea.
  set(h, wetness = 0, az = this.az, storm = 0) {
    const AZ = this.az = az;
    this.height = h; let i = 0; while (i < KEY.length - 2 && h < KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = Math.max(0, Math.min(1, (a[0] - h) / (a[0] - b[0]))), mix = n => a[n] instanceof THREE.Color ? this.c.copy(a[n]).lerp(b[n], t) : a[n] + (b[n] - a[n]) * t;
    const e = h * Math.PI / 180; U.uSun.value.set(Math.sin(AZ) * Math.cos(e), Math.sin(e), -Math.cos(AZ) * Math.cos(e));
    U.uZen.value.copy(mix(1)); U.uMid.value.copy(mix(2)); U.uHor.value.copy(mix(3)); U.uAway.value.copy(mix(4)); U.uGlow.value.copy(mix(5)).multiplyScalar(mix(6));
    const moon = h < -4, dull = 1 - .65 * wetness; this.sun.color.copy(mix(7)); this.sun.intensity = mix(8) * (moon ? 1 : dull); U.uSunC.value.copy(this.sun.color).multiplyScalar(this.sun.intensity); this.fill.color.copy(mix(9)); this.fill.groundColor.copy(mix(10)); this.fill.intensity = mix(11) * 1.5; this.scene.environmentIntensity = mix(12) * (1 - .2 * wetness);
    const el = moon ? .75 : Math.max(e, .07), a2 = moon ? AZ - .9 : AZ; this.way = this.way || new THREE.Vector3(); this.way.set(Math.sin(a2) * Math.cos(el), Math.sin(el), -Math.cos(a2) * Math.cos(el));
    U.uMoon.value.copy(moon ? this.way : this.way).setY(.42).normalize();
    const night = Math.max(0, Math.min(1, (-1.5 - h) / 6)); U.uNight.value = night; U.uDay.value = Math.max(0, Math.min(1, (h + 3) / 6)); U.uLamp.value = Math.max(0, Math.min(1, (2.2 - h) / 4)); U.uNeon.value = Math.max(0, Math.min(1, (1.6 - h) / 4.5));
  }
  // The shadow picture follows the aircraft in whole steps, so its edges do not crawl.
  follow(x, y, z) { const d = 1150, t = this.sun.target.position, s = this.sun.shadow, px = REACH * 2 / s.mapSize.x, r = this._r ||= new THREE.Vector3(), u = this._u ||= new THREE.Vector3(), w = this.way; r.set(w.z, 0, -w.x).normalize(); u.crossVectors(w, r); t.set(x, y, z); const a = t.dot(r), b = t.dot(u); t.addScaledVector(r, Math.round(a / px) * px - a).addScaledVector(u, Math.round(b / px) * px - b); this.sun.position.copy(t).addScaledVector(w, d); t.y += 0; this.sun.target.updateMatrixWorld(); }
  // The sky also lights the cars; that picture is made again when it has changed enough.
  bake(force) {
    this.paint(this.renderer, force);
    if (!force && Math.abs(this.height - this.last) < .45) return; this.last = this.height; this.mat.uniforms.uEnv.value = 1; const old = this.rt; this.rt = this.pm.fromScene(this.small, 0, .1, 10); this.scene.environment = this.rt.texture; old?.dispose(); this.mat.uniforms.uEnv.value = 0;
  }
}
