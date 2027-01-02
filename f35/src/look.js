// One light for everything: the numbers the whole picture shares, the colour of the sky, haze, explosions that light what is near, and soft shadows.
// The sky and the shadows come from Golden Gate Rush (skin.js).
import * as THREE from 'three';
const C = () => new THREE.Color(0, 0, 0), V = (...a) => new THREE.Vector3(...a);
export const BLASTS = 6;
export const U = {
  uSun: { value: V(-.4, .2, -.9) }, uMoon: { value: V(-.4, .4, -.8) }, uZen: { value: C() }, uMid: { value: C() }, uHor: { value: C() }, uAway: { value: C() }, uGlow: { value: C() }, uSunC: { value: C() },
  uNight: { value: 0 }, uNeon: { value: 0 }, uLamp: { value: 0 }, uTime: { value: 0 }, uFog: { value: .0002 }, uWet: { value: 0 }, uRain: { value: 0 }, uDay: { value: 1 }, uCover: { value: 0 }, tSkyA: { value: null }, tSkyB: { value: null }, uSkyMix: { value: 0 },
  uSmog: { value: C() }, uBolt: { value: C() }, uBoltD: { value: V(0, .3, -1) }, // the glow of fires under the smoke; lightning and where it strikes
  uBlast: { value: Array.from({ length: BLASTS }, () => new THREE.Vector4(0, 0, 0, 0)) }, uBlastC: { value: Array.from({ length: BLASTS }, C) },
};
export const SKY = /* glsl */`
uniform vec3 uSunC, uSun, uMoon, uZen, uMid, uHor, uAway, uGlow, uSmog, uBolt, uBoltD; uniform float uNight, uNeon, uLamp, uTime, uFog, uWet, uRain, uDay, uCover;
vec3 skyBase(vec3 d) {
  float h = max(d.y, 0.), t = dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5;
  vec3 c = mix(mix(uAway, uHor, t * t), uMid, smoothstep(0., .24, h)); c = mix(c, uZen, smoothstep(.12, .75, h));
  float g = max(dot(d, normalize(uSun)), 0.); return c + uGlow * (pow(g, 5.) * .16 + pow(g, 48.) * .42);
}
vec3 haze(vec3 d) { vec3 e = normalize(vec3(d.x, max(d.y, 0.) * .5 + .012, d.z)); return skyBase(e) + uSmog * (1. - smoothstep(0., .42, e.y)) + uBolt * .3; }
float hash1(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash1(i), hash1(i + vec2(1, 0)), f.x), mix(hash1(i + vec2(0, 1)), hash1(i + 1.), f.x), f.y); }
`;
export const CLOUD = /* glsl */`uniform sampler2D tSkyA, tSkyB; uniform float uSkyMix; vec4 clouds(vec3 d) { if (d.y <= 0.) return vec4(0.); vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853, sqrt(d.y)); vec4 a = textureLod(tSkyA, uv, 0.); if (uSkyMix > 0.) a = mix(a, textureLod(tSkyB, uv, 0.), uSkyMix); a.rgb *= .8; return a; }`;
export const BLAST = /* glsl */`uniform vec4 uBlast[${BLASTS}]; uniform vec3 uBlastC[${BLASTS}];
vec3 blastAt(vec3 w, vec3 n) { vec3 c = vec3(0.); for (int i = 0; i < ${BLASTS}; i++) { if (uBlast[i].w <= 0.) continue; vec3 v = uBlast[i].xyz - w; float q = dot(v, v), r = uBlast[i].w; c += uBlastC[i] * (.35 + .65 * max(dot(n, v) * inversesqrt(q + 1e-3), 0.)) / (1. + q / (r * r) * 3.); } return c; }`;
export const FOG = /* glsl */`{ vec3 ray = vWPos - cameraPosition; float d = length(ray), low = exp(-max(vWPos.y, 0.) * .006); float f = 1. - exp(-pow(d * uFog * (.75 + .5 * low), 1.35)); gl_FragColor.rgb = mix(gl_FragColor.rgb, haze(ray / d), f); }`;

// Soft shadows that behave like real ones: sharp where a thing touches the ground, wider the further the shadow has to fall. First find what stands in the way, then blur by its distance.
const SOFT = /* glsl */`float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
  vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, sum = 0., n = 0.; vec2 px = 1. / shadowMapSize;
  for (int i = 0; i < 5; i++) { float t = float(i) * 2.399963 + a, r = sqrt((float(i) + .5) / 5.) * 9.; float z = textureLod(shadowMap, c.xy + vec2(cos(t), sin(t)) * r * px, 0.).r; if (z < c.z - r * .00006) { sum += z; n++; } }
  if (n < .5) return 1.; float wide = clamp((c.z - sum / n) * 2400. * .06, .9, 12.), s = 0.;
  for (int i = 0; i < 8; i++) { float t = float(i) * 2.399963 + a, r = sqrt((float(i) + .5) / 8.) * wide; s += step(c.z - r * .00006, textureLod(shadowMap, c.xy + vec2(cos(t), sin(t)) * r * px, 0.).r); }
  vec2 e = smoothstep(vec2(.5), vec2(.42), abs(c.xy - .5)); return mix(1., mix(1., s / 8., e.x * e.y), shadowIntensity);
}`;
{ const k = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[k], i = c.lastIndexOf('float getShadow( sampler2D shadowMap'), j = c.indexOf('#endif', c.indexOf('return mix( 1.0, shadow, shadowIntensity );', i)); if (i > 0 && j > i) THREE.ShaderChunk[k] = c.slice(0, i) + SOFT + '\n' + c.slice(j); else console.warn('soft shadows not in place'); }

// Prepares a lit material: world position, haze, explosions. vs, fs: code of its own; flow: what the motion blur reads (0: rides with us).
export function dress(m, { head = '', vhead = '', vs = '', after = '', flow = '1.', chunks = {}, begin = '', uniforms = {}, vchunks = {} } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\n${vhead}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + begin).replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n#endif\n vWPos = (modelMatrix * wq).xyz; }\n${vs}`); for (const [a, b] of Object.entries(vchunks)) s.vertexShader = s.vertexShader.replace(`#include <${a}>`, b);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\n${SKY}\n${CLOUD}\n${BLAST}\n${head}`).replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * blastAt(vWPos, inverseTransformDirection(normal, viewMatrix));\n#include <opaque_fragment>`).replace('#include <fog_fragment>', after + FOG + (flow === null ? '' : `gl_FragColor.a = ${flow};`));
    for (const [a, b] of Object.entries(chunks)) f = f.replace(`#include <${a}>`, b); s.fragmentShader = f; m.userData.shader = s;
  };
  m.customProgramCacheKey = () => [head, vhead, vs, after, flow, begin, JSON.stringify(chunks), JSON.stringify(vchunks)].join('|'); return m;
}
