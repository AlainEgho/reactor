// The board as real terrain: hills, slopes and a pass between the ponds. Only for the eye; the rules know nothing of it.
// Everything is lifted in the graphics card, at the very last step, so pieces, marks, shadows, smoke and light all follow the ground without knowing about it.
// For pointing and for the camera the same heights are worked out here.
import * as THREE from 'three';

const UP = [[-3.3, -3.0, 1.75, 1.9], [3.4, 2.9, 1.6, 1.9], [4.0, -3.2, .95, 1.5], [-4.0, 3.0, .85, 1.5], [0, 0, .5, 1.1]]; // x, z, height, width
export const POOLS = { value: new THREE.Vector2(-2, 2) }; // the middle of each pond; the ground is level round them
const f = n => n.toFixed(3), smooth = THREE.MathUtils.smoothstep;
export const HILL = { value: 0 }; // 0 flat, 1 all the way up
export const hill = (x, z) => { if (!HILL.value) return 0; let h = 0; for (const [a, b, u, w] of UP) h += u * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (w * w)); const d = Math.hypot(Math.max(Math.min(Math.abs(x - POOLS.value.x), Math.abs(x - POOLS.value.y)) - 1.12, 0), Math.max(Math.abs(z) - 1.12, 0)); return HILL.value * h * smooth(d, 0, .95) * (1 - smooth(Math.hypot(x, z), 8.5, 12.5)); };
// Where a line of sight meets the ground.
export function meet(ray, out) { let a = null; for (let t = 0; t < 90; t += .12) { const x = ray.origin.x + ray.direction.x * t, y = ray.origin.y + ray.direction.y * t, z = ray.origin.z + ray.direction.z * t; if (y <= hill(x, z)) { let lo = a ?? 0, hi = t; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2, p = ray.at(m, out); if (p.y <= hill(p.x, p.z)) hi = m; else lo = m; } return ray.at(hi, out); } a = t; } return null; }

const C = THREE.ShaderChunk; C.hills = `
uniform float hillK; uniform vec2 pools;
float hill(vec2 p){ float h = 0.; ${UP.map(([a, b, u, w]) => `h += ${f(u)} * exp(-dot(p - vec2(${f(a)}, ${f(b)}), p - vec2(${f(a)}, ${f(b)})) / ${f(w * w)});`).join(' ')} float d = length(max(vec2(min(abs(p.x - pools.x), abs(p.x - pools.y)), abs(p.y)) - 1.12, 0.)); return h * smoothstep(0., .95, d) * (1. - smoothstep(8.5, 12.5, length(p))); }
vec4 lift(vec4 w){ if (hillK > 0.) w.y += hillK * hill(w.xz) * (1. - smoothstep(3., 7., w.y)); return w; }
// A man keeps fairly upright on a slope; the ground and all that lies flat on it follow it exactly.
vec2 foot(vec2 p, vec2 o){
#if defined(DRAPE) || defined(USE_INSTANCING)
  return p;
#else
  return dot(o, o) > .0001 ? mix(p, o, .65) : p;
#endif
}`;
const patch = (chunk, a, b) => { if (!C[chunk].includes(a)) throw Error('three.js changed: ' + chunk); C[chunk] = C[chunk].replace(a, b); };
C.common += '\n#include <hills>\n';
patch('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', `if (hillK > 0.) { vec4 hw = modelMatrix * mvPosition; hw.y += hillK * hill(foot(hw.xz, modelMatrix[3].xz)) * (1. - smoothstep(3., 7., hw.y)); mvPosition = viewMatrix * hw; } else mvPosition = modelViewMatrix * mvPosition;`);
patch('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition; if (hillK > 0.) worldPosition.y += hillK * hill(foot(worldPosition.xz, modelMatrix[3].xz)) * (1. - smoothstep(3., 7., worldPosition.y));');
patch('defaultnormal_vertex', 'transformedNormal = normalMatrix * transformedNormal;', `transformedNormal = normalMatrix * transformedNormal;
if (hillK > 0.) { vec4 hp = vec4(position, 1.);
#ifdef USE_INSTANCING
  hp = instanceMatrix * hp;
#endif
  vec2 q = foot((modelMatrix * hp).xz, modelMatrix[3].xz); float h0 = hill(q); vec2 g = hillK * vec2(hill(q + vec2(.05, 0.)) - h0, hill(q + vec2(0., .05)) - h0) / .05;
#if !defined(DRAPE) && !defined(USE_INSTANCING)
  if (dot(modelMatrix[3].xz, modelMatrix[3].xz) > .0001) g *= .35;
#endif
  vec3 wn = normalize((vec4(transformedNormal, 0.) * viewMatrix).xyz); wn.xz -= g * wn.y; transformedNormal = (viewMatrix * vec4(wn, 0.)).xyz; }`);
const sprite = THREE.ShaderLib.sprite; if (!sprite.vertexShader.includes('modelViewMatrix[ 3 ]')) throw Error('three.js changed: sprite'); sprite.vertexShader = sprite.vertexShader.replace('vec4 mvPosition = modelViewMatrix[ 3 ];', 'vec4 mvPosition = viewMatrix * lift(modelMatrix[ 3 ]);');
THREE.Material.prototype.onBeforeCompile = function (s) { s.uniforms.hillK = HILL; s.uniforms.pools = POOLS; };
// Height lines and lighter tops, for the ground.
export function contours(m) {
  m.onBeforeCompile = s => { s.uniforms.hillK = HILL; s.uniforms.pools = POOLS; s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vHill, vFar;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvec2 vAt = (modelMatrix * vec4(position, 1.)).xz; vFar = length(vAt); vHill = hillK > 0. ? hillK * hill(vAt) : 0.;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vHill, vFar;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
      if (hillK > 0.) { float e = vHill / .22, w = fwidth(e), l = 1. - smoothstep(w * .8, w * 2., abs(fract(e + .5) - .5)), u = clamp(vHill / 1.7, 0., 1.); vec3 tone = mix(vec3(.60, .66, .52), vec3(1.75, 1.55, 1.22), smoothstep(0., 1., u)); diffuseColor.rgb *= mix(vec3(1.), tone, hillK * .9 * smoothstep(9.5, 6.5, vFar)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .018, .01), l * .62 * smoothstep(.06, .14, vHill) * smoothstep(.6, .3, w)); }`); };
  m.customProgramCacheKey = () => 'contours'; return m;
}
