// One look for everything: a few numbers per corner say how rough, how metallic, painted or lit a surface is,
// so a whole vehicle is a single mesh. The same sky colours the haze, the water and every surface far away.
import * as THREE from 'three';
import { surfaces, LAYER } from './maps.js';

// Soft shadows that behave like real ones: sharp where a thing touches the ground, wider the further the shadow has to fall. First find what stands in the way, then blur by its distance.
const SOFT = /* glsl */`float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
  vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, sum = 0., n = 0.; vec2 px = 1. / shadowMapSize;
  for (int i = 0; i < 6; i++) { float t = float(i) * 2.399963 + a, r = sqrt((float(i) + .5) / 6.) * 9.; float z = textureLod(shadowMap, c.xy + vec2(cos(t), sin(t)) * r * px, 0.).r; if (z < c.z - r * .00006) { sum += z; n++; } }
  if (n < .5) return 1.; float wide = clamp((c.z - sum / n) * 459. * .55, .9, 15.), s = 0.;
  for (int i = 0; i < 10; i++) { float t = float(i) * 2.399963 + a, r = sqrt((float(i) + .5) / 10.) * wide; s += step(c.z - r * .00006, textureLod(shadowMap, c.xy + vec2(cos(t), sin(t)) * r * px, 0.).r); }
  return mix(1., s / 10., shadowIntensity);
}`;
{ const k = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[k], i = c.lastIndexOf('float getShadow( sampler2D shadowMap'), j = c.indexOf('#endif', c.indexOf('return mix( 1.0, shadow, shadowIntensity );', i)); if (i > 0 && j > i) THREE.ShaderChunk[k] = c.slice(0, i) + SOFT + '\n' + c.slice(j); }
const surf = (() => { const s = surfaces(), t = new THREE.DataArrayTexture(s.data, s.size, s.size, s.count); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; })();

const C = () => new THREE.Color();
export const SPOTS = 8; // coloured pools of light on the road: underglow, police, flames
export const U = {
  uSun: { value: new THREE.Vector3(-.4, .2, -.9) }, uZen: { value: C() }, uMid: { value: C() }, uHor: { value: C() }, uAway: { value: C() }, uGlow: { value: C() },
  uNight: { value: 0 }, uNeon: { value: 0 }, uLamp: { value: 0 }, uTime: { value: 0 }, uS: { value: 0 }, uFar: { value: 0 }, uFog: { value: .00042 }, uWet: { value: 0 }, uRain: { value: 0 }, uDay: { value: 1 }, uSunC: { value: C() }, tSkyA: { value: null }, tSkyB: { value: null }, uSkyMix: { value: 0 }, tSurf: { value: surf },
  uSpot: { value: Array.from({ length: SPOTS }, () => new THREE.Vector4(0, 0, 1, 0)) }, uSpotC: { value: Array.from({ length: SPOTS }, C) },
};

export const SKY = /* glsl */`
uniform vec3 uSunC, uSun, uZen, uMid, uHor, uAway, uGlow; uniform float uNight, uNeon, uLamp, uTime, uS, uFar, uFog, uWet, uRain, uDay;
vec3 skyBase(vec3 d) {
  float h = max(d.y, 0.), t = dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5;
  vec3 c = mix(mix(uAway, uHor, t * t), uMid, smoothstep(0., .24, h)); c = mix(c, uZen, smoothstep(.12, .75, h));
  float g = max(dot(d, normalize(uSun)), 0.); return c + uGlow * (pow(g, 5.) * .16 + pow(g, 48.) * .42);
}
vec3 haze(vec3 d) { return skyBase(normalize(vec3(d.x, max(d.y, 0.) * .5 + .012, d.z))); }
float hash1(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash1(i), hash1(i + vec2(1, 0)), f.x), mix(hash1(i + vec2(0, 1)), hash1(i + 1.), f.x), f.y); }
`;
// The cloud panorama made in sky.js: light, and how much sky it hides. d looks up.
export const CLOUD = /* glsl */`uniform sampler2D tSkyA, tSkyB; uniform float uSkyMix; vec4 clouds(vec3 d) { if (d.y <= 0.) return vec4(0.); vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853, sqrt(d.y)); vec4 a = textureLod(tSkyA, uv, 0.); if (uSkyMix > 0.) a = mix(a, textureLod(tSkyB, uv, 0.), uSkyMix); return a; }`;
// Tilts a surface by a normal map without needing texture coordinates of its own: the way uv runs over the screen says where across and along are.
const RELIEF = /* glsl */`uniform highp sampler2DArray tSurf; vec4 gSurf = vec4(.5); float gNear = 0.;
vec3 relief(vec3 n, vec3 p, vec2 uv, vec2 g) { vec3 px = dFdx(p), py = dFdy(p); vec2 ux = dFdx(uv), uy = dFdy(uv); vec3 a = cross(py, n), b = cross(n, px), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; float d = max(dot(T, T), dot(B, B)); return d < 1e-20 ? n : normalize(n + (T * g.x + B * g.y) * inversesqrt(d) * (gl_FrontFacing ? 1. : -1.)); }
vec2 facing(vec3 p) { vec3 f = abs(normalize(cross(dFdx(p), dFdy(p)))); return f.x > .6 ? p.zy : f.y > .6 ? p.xz : p.xy; }`;
// Light that goes into a thing and comes out elsewhere: cloth and lamp glass glow when the sun is behind them, skin blushes where light turns to shadow.
const THROUGH = /* glsl */`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 { int k = int(vMat.w + .5); float deep = k == 12 ? .9 : k == 13 ? .8 : k >= 1 && k <= 6 ? .35 : k == 14 ? .3 : 0.; if (deep > 0.) { vec3 L = directLight.direction, tone = k == 13 ? diffuseColor.rgb * vec3(1.25, .45, .3) : diffuseColor.rgb; float nl = dot(normal, L), back = pow(saturate(dot(normalize(vViewPosition), -normalize(L + normal * .3))), 3.), around_ = saturate((nl + .55) / 1.55) - saturate(nl), behind = saturate(-nl); reflectedLight.directDiffuse += directLight.color * tone * deep * (back * 1.6 + around_ * .7 + behind * (k == 12 ? .55 : .12)) * RECIPROCAL_PI; } }
#endif`;
// Street lamps stand every 50 m on both sides; their light is worked out, not cast, so there can be any number of them.
export const LAMPS = /* glsl */`
uniform vec4 uSpot[${SPOTS}]; uniform vec3 uSpotC[${SPOTS}];
float lampAt(vec3 w) {
  float d = mod(uS - w.z + 25., 50.) - 25., e = d - sign(d) * 50., up = max(8.3 - w.y, 0.), l = 0.;
  for (int i = 0; i < 2; i++) { float x = w.x - (i == 0 ? -12.6 : 12.6), q = x * x + up * up; float a = q + d * d, b = q + e * e; l += up / (a * sqrt(a)) + up / (b * sqrt(b)); }
  return min(l * 82., 1.5);
}
vec3 poolAt(vec3 w) { vec3 c = vec3(0.); for (int i = 0; i < ${SPOTS}; i++) { if (uSpot[i].w <= 0.) continue; vec2 d = w.xz - uSpot[i].xy; float r = uSpot[i].z; c += uSpotC[i] * uSpot[i].w * exp(-dot(d * vec2(1., .62), d * vec2(1., .62)) / (r * r)) * exp(-max(w.y, 0.) * .9); } return c; }
`;
// What is seen through a car's glass: seats, heads, and the daylight on the far side. ro, rd: the ray in the car's own space.
const INSIDE = /* glsl */`
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec4 row(vec3 ro, vec3 rd, float z, float sill, float who, float rear) { // rgb, a: hit
  float t = (z - ro.z) / rd.z; if (t < 0.) return vec4(0.); vec2 p = (ro + rd * t).xy; float sx = p.x < 0. ? -1. : 1.; vec2 q = vec2(p.x - sx * .36, p.y - sill); vec4 c = vec4(0.);
  if (min(rbox(q - vec2(0., -.1), vec2(.235, .24), .09), rbox(q - vec2(0., .2), vec2(.12, .075), .05)) < 0.) c = vec4(vec3(.055, .052, .05) * (rear > .5 ? .7 : 1.), 1.);
  bool sat = rear < .5 ? (sx < 0. || fract(who * 7.3) > .55) : fract(who * 13.7 + sx * .21) > .72;
  if (sat) { float head = length((q - vec2(0., .235)) * vec2(1.12, .92)) - .1, body = rbox(q - vec2(0., -.13), vec2(.215, .22), .14); float k = fract(who * 31.1 + sx * .37); if (body < 0.) c = vec4(mix(vec3(.05, .07, .12), vec3(.22, .17, .13), k), 1.); if (head < 0.) c = vec4(mix(vec3(.05, .035, .025), vec3(.2, .12, .08), step(.6, k)), 1.); }
  return c;
}
vec3 inside(vec3 ro, vec3 rd, vec3 wd, float who, float hw) {
  vec3 amb = uMid * .5 + uAway * .4 + uGlow * .1 + vec3(1., .7, .4) * uLamp * .08; bool fwd = rd.z < 0.; vec4 a = row(ro, rd, fwd ? vCab.y : vCab.x, vCab.z, who, fwd ? 1. : 0.), b = row(ro, rd, fwd ? vCab.x : vCab.y, vCab.z, who, fwd ? 0. : 1.);
  if (vCab.x == vCab.y) b = vec4(0.); if (a.a > .5) return a.rgb * amb; if (b.a > .5) return b.rgb * amb * .85;
  vec3 lo = vec3(-hw * .86, vCab.z - .5, vCab.x - 1.25), hi = vec3(hw * .86, vCab.w, vCab.y + .75), tt = max((lo - ro) / rd, (hi - ro) / rd); float t = min(tt.x, min(tt.y, tt.z)); vec3 e = ro + rd * t;
  if (e.y > vCab.z + .03 && e.y < vCab.w - .03) return haze(wd) * vec3(.5, .53, .52); return vec3(.02, .019, .018) * amb * (e.y >= vCab.w - .03 ? 1.6 : 1.);
}
// The lamps over the road slide across paint and glass as a car passes under them.
float slide(vec3 w, vec3 r) { if (r.y < .06) return 0.; vec3 p = w + r * ((8.5 - w.y) / r.y); float d = mod(uS - p.z + 25., 50.) - 25., x = abs(p.x) - 12.6; return exp(-x * x * .5 - d * d * .12) * smoothstep(.06, .2, r.y); }
`;
const BODY = /* glsl */`
        { vec3 vd = normalize(vWPos - cameraPosition), wn = inverseTransformDirection(normal, viewMatrix); bool pane = vMat.y > .3 && vMat.y < .4; float who = fract(vLampI.w) * 2.5;
          if (pane) { metalnessFactor = 0.; diffuseColor.rgb = vec3(.004); if (vArch.w > .1 && vCab.x != 0.) totalEmissiveRadiance += inside(vObj, normalize(vObj - vEyeO), vd, who, vArch.w); }
          if (vMat.z > .5) { float low = 1. - smoothstep(.12, .62, vObj.y), grime = low * (.35 + .65 * noise1(vObj.zy * vec2(5., 9.) + who * 40.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .068, .06), grime * .5 * (1. - uWet * .6)); roughnessFactor = mix(roughnessFactor, .75, grime * .6); }
          diffuseColor.rgb *= mix(.42, 1., smoothstep(-.02, .34, vObj.y)); if (vMat.z > .5) diffuseColor.rgb *= mix(vec3(1.), diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), .001), .45); // deeper paint under the lacquer
          // Lacquer and glass mirror the sky itself, clouds and all, sharper than the blurred light around can.
          if (pane || vMat.z > .5) { vec3 rr = reflect(vd, wn); if (rr.y > .01) { vec4 k = clouds(rr); vec3 clear_ = skyBase(rr); float fr = .035 + .965 * pow(1. - clamp(-dot(vd, wn), 0., 1.), 5.); totalEmissiveRadiance += (clear_ * (1. - k.a) + k.rgb) * fr * (pane ? .75 : .5) * smoothstep(.01, .12, rr.y); } }
          if (uLamp > .02 && (pane || vMat.z > .5 || vMat.y > .9)) totalEmissiveRadiance += vec3(1., .68, .36) * slide(vWPos, reflect(vd, wn)) * uLamp * (.55 + 1.6 * pow(1. - abs(dot(vd, wn)), 3.)); }`;
const FOG = /* glsl */`
#ifndef CLEAR
#define CLEAR 1.
#endif
  { vec3 ray = vWPos - cameraPosition; float d = length(ray), low = exp(-max(vWPos.y + 40., 0.) * .03); float f = 1. - exp(-pow(d * uFog * CLEAR * (1. + 1.2 * low), 1.35)); gl_FragColor.rgb = mix(gl_FragColor.rgb, haze(ray / d), f); }
`;

// Prepare any lit material: world position, haze, lamps, and (with corner numbers) paint and lights.
export function dress(m, { lit = true, inst = false, car = false, bumps = '', flow = '1.', vertex = '', head = '', body = '', after = '', chunks = {} } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, m.userData.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vWPos; ${lit ? 'attribute vec4 vmat; varying vec4 vMat; varying vec4 vLampI; varying vec3 vObj;' : ''} ${inst ? 'attribute vec4 iLamp;' : ''} ${car ? 'attribute vec4 arch, cab; varying vec4 vArch, vCab; varying vec3 vEyeO; varying float vFlow;' : ''}`)
      .replace('#include <project_vertex>', `${vertex}\n#include <project_vertex>
      { vec4 wq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n#endif\n vWPos = (modelMatrix * wq).xyz; }
      ${lit ? `vMat = vmat; vObj = position; vLampI = ${inst ? 'iLamp' : 'vec4(0.)'};` : ''} ${car ? 'vArch = arch; vCab = cab; { mat4 im = mat4(1.);\n#ifdef USE_INSTANCING\n im = instanceMatrix;\n#endif\n vEyeO = (cameraPosition - im[3].xyz) * mat3(im); vFlow = im[2].z < 0. ? 1.7 : 0.; }' : ''}`);
    if (lit && car) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color, 1.);\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb *= mix(vec3(1.), instanceColor.rgb, vmat.z);\n#endif');
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${car ? CLOUD : ''}\nvarying vec3 vWPos; ${lit ? 'varying vec4 vMat; varying vec4 vLampI; varying vec3 vObj;' : ''} ${car ? 'varying vec4 vArch, vCab; varying vec3 vEyeO; varying float vFlow;' : ''}\n${lit ? RELIEF : ''}\n${SKY}\n${LAMPS}\n${car ? INSIDE : ''}\n${head}`).replace('#include <fog_fragment>', after + FOG + `gl_FragColor.a = ${flow};`);
    if (lit) f = f
      .replace('#include <roughnessmap_fragment>', (car ? 'if (vArch.z > 0. && abs(vObj.x) > vArch.w - .335) { vec2 aw = vec2(vArch.z + .02, 0.); float da = min(distance(vObj.yz, aw + vec2(0., vArch.x)), distance(vObj.yz, aw + vec2(0., vArch.y))); if (da < vArch.z * 1.14) discard; }\n' : '') + 'float roughnessFactor = vMat.x; roughnessFactor = mix(roughnessFactor, roughnessFactor * .55, uWet * step(vWPos.y, 30.));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', `
        int code = int(vMat.w + .5); vec3 tint = diffuseColor.rgb; float on = 0.;
        if (code == 1) on = vLampI.x * 5.; else if (code == 2) on = vLampI.x * .9 + vLampI.y * 5.5;
        else if (code == 3) on = step(vLampI.z, -.5) * 5. + step(1.5, vLampI.z) * 5.; else if (code == 4) on = step(.5, vLampI.z) * 5.;
        else if (code == 5) on = step(.5, vLampI.w) * step(vLampI.w, 1.5) * 13.; else if (code == 6) on = step(1.5, vLampI.w) * 13.;
        else if (code == 7) on = .25 + 2.4 * uLamp; else if (code == 8) on = uNeon * 4.2; else if (code == 9) on = 3.; else if (code == 10) on = uLamp * 7.;
        else if (code == 11) { // windows of the far city: some lit, some not
          vec3 q = floor(vObj * vec3(.08, .13, .08)); vec2 e = abs(fract(vObj.y * .13) - .5) * vec2(2.); float r = hash1(q.xy + q.z * 7.13); on = 0.; vec3 w = mix(vec3(1., .62, .28), vec3(.6, .82, 1.), step(.8, fract(r * 17.3)));
          float lit = step(.52, r) * step(e.x, .72); totalEmissiveRadiance += w * lit * uLamp * uLamp * .75; diffuseColor.rgb *= 1. - .28 * step(e.x, .7); }
        totalEmissiveRadiance += tint * on;
        if (code >= 1 && code <= 10) diffuseColor.rgb *= .75;
        ${car ? BODY : ''} ${body}
        totalEmissiveRadiance += diffuseColor.rgb * (vec3(1., .66, .34) * lampAt(vWPos) * uLamp * (.55 + .45 * step(vWPos.y, 6.)) + poolAt(vWPos) * ${car ? '.3' : '.8'});`);
    if (lit) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + bumps).replace('#include <lights_fragment_end>', THROUGH);
    for (const [a, b] of Object.entries(chunks)) f = f.replace(`#include <${a}>`, b);
    if (m.isMeshPhysicalMaterial) f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= vMat.z;');
    s.fragmentShader = f; m.userData.shader = s;
  };
  m.customProgramCacheKey = () => [lit, inst, car, bumps, flow, vertex, head, body, after, JSON.stringify(chunks)].join('|');
  return m;
}

const AGE = /* glsl */`
        { vec3 w = vec3(vWPos.x, vWPos.y, uS - vWPos.z); float d = distance(vWPos, cameraPosition), nr = 1. - smoothstep(25., 90., d); vec2 q = facing(w); if (code == 0) { roughnessFactor = clamp(roughnessFactor * mix(1., .55 + .9 * gSurf.b, gNear), .05, 1.); diffuseColor.rgb *= mix(1., .62 + .7 * gSurf.a, gNear); }
          if (code == 0 && nr > .01) { if (vMat.x > .9) { // concrete: stains, streaks from the top, pores, a joint every 5 m
              float a = noise1(q * vec2(.7, 2.2)) * .6 + noise1(q * 5.) * .4, st = noise1(vec2(q.x * 3.2, q.y * .35)); diffuseColor.rgb *= mix(1., (.68 + .5 * a) * (1. - .34 * smoothstep(.52, .85, st)) * (1. - .2 * step(.8, noise1(q * 34.)) * nr), nr); if (w.y > -.2 && w.y < .7) diffuseColor.rgb *= 1. - .55 * nr * (1. - smoothstep(.012, .03, abs(mod(w.z, 5.) - 2.5))); diffuseColor.rgb *= mix(.55, 1., smoothstep(-.02, .22, w.y)); }
            else if (vMat.y < .1) { // painted steel: fades, runs of rust, plates and rivets
              float a = noise1(q * vec2(1.3, .5)) * .65 + noise1(q * 7.) * .35, run = smoothstep(.6, .92, noise1(vec2(q.x * 6., q.y * .5)) * (.6 + .7 * noise1(q * .9))); diffuseColor.rgb *= mix(1., .78 + .36 * a, nr); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .055, .03), run * .55 * nr); roughnessFactor = mix(roughnessFactor, .8, run * .6 * nr); vec2 rv = fract(q / vec2(.42, .42)) - .5; diffuseColor.rgb *= 1. - .3 * nr * step(1.4, max(abs(w.x) - 16.6, 0.)) * (1. - smoothstep(.05, .08, length(rv))); } } }`;
const STEEL = /* glsl */`{ vec3 w = vec3(vWPos.xy, uS - vWPos.z); vec2 q = facing(w); bool conc = vMat.x > .9; gNear = (1. - smoothstep(18., 75., distance(vWPos, cameraPosition))) * step(vMat.w, .5); vec2 uv = q / (conc ? 2.4 : 1.7); gSurf = texture(tSurf, vec3(uv, conc ? ${LAYER.concrete}. : ${LAYER.steel}.)); normal = relief(normal, -vViewPosition, uv, (gSurf.rg - .5) * (conc ? 1.5 : 1.) * gNear); }`;
export const SKIN = dress(new THREE.MeshStandardMaterial({ vertexColors: true }), { bumps: STEEL, body: AGE });
// Land, city and boats: far away, moving on their own. Ground gets its folds from the map; code 12 is sailcloth.
export const LAND = dress(new THREE.MeshStandardMaterial({ vertexColors: true }), { head: '#define CLEAR .45\n', // the haze is thinner here, or the city would be lost in it
  bumps: `{ gNear = step(.9, vMat.x) * step(vMat.w, .5); vec2 uv = vObj.xz / 210.; gSurf = texture(tSurf, vec3(uv, ${LAYER.ground}.)); vec4 b = texture(tSurf, vec3(uv.yx * 4.3 + .3, ${LAYER.ground}.)); normal = relief(normal, -vViewPosition, uv, ((gSurf.rg - .5) * 1.5 + (b.gr - .5) * .8) * gNear); gSurf = mix(gSurf, b, .4); }`,
  body: 'diffuseColor.rgb *= mix(1., .55 + .85 * gSurf.a, gNear);' });
// The inside of the car: leather on the smooth parts, grained plastic on the dull ones. It rides along, so it never blurs.
export const CABIN = dress(new THREE.MeshStandardMaterial({ vertexColors: true }), { flow: '0.',
  bumps: `{ vec2 q = facing(vObj), uv = q / .075; gNear = step(vMat.y, .1) * step(vMat.w, .5); gSurf = texture(tSurf, vec3(uv, ${LAYER.leather}.)); normal = relief(normal, -vViewPosition, uv, (gSurf.rg - .5) * .42 * gNear); }`,
  body: 'totalEmissiveRadiance += diffuseColor.rgb * (uMid * .5 + uHor * .25) * uDay; roughnessFactor = clamp(roughnessFactor * mix(1., .6 + .75 * gSurf.b, gNear), .05, 1.); diffuseColor.rgb *= mix(1., .65 + .6 * gSurf.a, gNear);' });
// Cars: the faint ripple and metal flakes of paint, the grain of rubber and plastic.
const COAT = `{ vec2 q = facing(vObj); bool pnt = vMat.z > .5; gNear = (1. - smoothstep(5., 22., distance(vWPos, cameraPosition))) * (pnt ? 1. : step(.6, vMat.x) * step(vMat.y, .1)) * (vMat.w < .5 || vMat.w > 11.5 ? 1. : 0.); vec2 uv = q / (pnt ? .42 : vMat.w > 11.5 ? .1 : .3); gSurf = texture(tSurf, vec3(uv, pnt ? ${LAYER.paint}. : vMat.w > 11.5 ? ${LAYER.leather}. : ${LAYER.rubber}.)); vec2 g = (gSurf.rg - .5) * gNear; normal = relief(normal, -vViewPosition, uv, g * (pnt ? .07 : .55)); }`;
export const CAR = dress(new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: .06 }), { inst: true, car: true, flow: 'vFlow', bumps: COAT, body: 'roughnessFactor = clamp(roughnessFactor * mix(1., vMat.z > .5 ? .85 + .3 * gSurf.b : .6 + .8 * gSurf.b, gNear), .04, 1.);' });
// Pictures inside the car (dials, mirror) ride along too.
export const still = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a = 0.; }'); }; return m; };
