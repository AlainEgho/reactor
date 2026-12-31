// The asphalt. One repeating picture says where water gathers (the puddle mask); how wet it is decides how much of that fills.
import * as THREE from 'three';
import { dress } from './skin.js';
import { LANE, EDGE } from './paths.js';

export const TILE_S = 100; // the mask repeats every 100 m
const WIDE = EDGE * 2 + .2;

// Noise that joins up at both ends of the tile.
function wrapNoise(nx, ny, seed) {
  const g = new Float32Array(nx * ny); let a = seed; for (let i = 0; i < g.length; i++) { a = (a * 16807) % 2147483647; g[i] = a / 2147483647; }
  const s = t => t * t * (3 - 2 * t);
  return (u, v) => { const x = u * nx, y = v * ny, x0 = Math.floor(x), y0 = Math.floor(y), fx = s(x - x0), fy = s(y - y0), at = (i, j) => g[((j % ny + ny) % ny) * nx + (i % nx + nx) % nx]; return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy; };
}
// 0 stays dry longest, 1 fills first: broad hollows, wheel tracks, the gutter and the joints.
export function hollow(x, s, n = hollow.n ||= [wrapNoise(5, 18, 7), wrapNoise(11, 46, 91), wrapNoise(34, 150, 4711)]) {
  const u = x / WIDE + .5, v = s / TILE_S, big = n[0](u, v) * .52 + n[1](u, v) * .31 + n[2](u, v) * .17;
  const lane = ((x / LANE) % 1 + 1) % 1, off = Math.min(Math.abs(lane - .25), Math.abs(lane - .75)) * LANE, track = Math.exp(-off * off / .07) * .1, edge = Math.max(0, (Math.abs(x) - 12.6) / 1.5) * .16, j = ((s % 25) + 25) % 25, joint = Math.exp(-(Math.min(j, 25 - j) ** 2) / .5) * .1;
  return Math.max(0, Math.min(1, (big - .5) * 1.55 + .42 + track + edge + joint));
}
// How full the hollow under a point is, 0..1: the same sum the shader does, so spray flies where the puddles are.
export const puddleAt = (x, s, wet) => { const h = hollow(x, s), lo = 1.02 - wet * .62; return Math.max(0, Math.min(1, (h - lo) / .1)); };

function maskTexture() {
  const W = 256, H = 1024, d = new Uint8Array(W * H * 4), grain = wrapNoise(128, 1024, 33), patch = wrapNoise(4, 9, 5), worn = wrapNoise(60, 260, 12);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = ((i + .5) / W - .5) * WIDE, s = (j + .5) / H * TILE_S, k = (j * W + i) * 4; d[k] = hollow(x, s) * 255; d[k + 1] = grain(i / W, j / H) * 255; d[k + 2] = patch(i / W, j / H) * 255; d[k + 3] = worn(i / W, j / H) * 255; }
  const t = new THREE.DataTexture(d, W, H); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// Close up, asphalt is stones in tar: a picture of 1.7 m made once by dropping thousands of them. rg: which way the surface leans, b: colour, a: height.
function stones() {
  const N = 512, h = new Float32Array(N * N), tone = new Float32Array(N * N).fill(.36); let a = 77; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 15000; n++) { const x = r() * N, y = r() * N, R = 1.6 + r() * r() * 4.6, top = .35 + r() * .65, c = .3 + r() * .5 + (r() < .06 ? .35 : 0), e = .7 + r() * .6; for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R); i <= R; i++) { const d = (i * i * e + j * j / e) / (R * R); if (d >= 1) continue; const k = ((y + j + N) % N | 0) * N + ((x + i + N) % N | 0), v = top * Math.sqrt(1 - d * .8); if (v > h[k]) { h[k] = v; tone[k] = c; } } }
  const d = new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4, i = y * N + x; d[k] = 128 + (at(x - 1, y) - at(x + 1, y)) * 95; d[k + 1] = 128 + (at(x, y - 1) - at(x, y + 1)) * 95; d[k + 2] = Math.min(255, tone[i] * (.45 + .75 * h[i]) * 255); d[k + 3] = h[i] * 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 12; t.needsUpdate = true; return t;
}

export function makeRoad(mirror) {
  const mask = maskTexture(), m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 });
  m.userData.uniforms = { tMask: { value: mask }, tStone: { value: stones() }, tMirror: mirror.map, uMirror: mirror.matrix, uShine: { value: 1 }, uTaps: { value: 7 } };
  dress(m, {
    lit: false,
    head: /* glsl */`
      uniform sampler2D tMask, tMirror, tStone; uniform mat4 uMirror; uniform float uShine; uniform int uTaps;
      float band(float x, float at, float half_, float w) { return 1. - smoothstep(half_ - w, half_ + w, abs(x - at)); }
      vec2 rings(vec2 p, float t) { vec2 g = vec2(0.); for (int i = 0; i < 2; i++) { vec2 q = p * (i == 0 ? 2.3 : 3.7) + float(i) * 7.3, c = floor(q), f = fract(q) - .5; float r = hash1(c), a = fract(t * (.9 + r * .5) + r * 9.); vec2 o = (vec2(hash1(c + 3.1), hash1(c + 8.7)) - .5) * .5; vec2 d = f - o; float l = length(d); g += d / max(l, .01) * sin((l - a * .5) * 42.) * exp(-abs(l - a * .5) * 16.) * (1. - a); } return g; }
      float gPuddle, gDamp, gRough; vec2 gN; vec2 gLean;`,
    chunks: {
      color_fragment: /* glsl */`
        vec2 rp = vec2(vWPos.x, uS - vWPos.z); vec4 mk = texture2D(tMask, vec2(rp.x / ${WIDE.toFixed(2)} + .5, rp.y / ${TILE_S.toFixed(1)}));
        float dist = distance(vWPos, cameraPosition), near = 1. - smoothstep(20., 70., dist), close_ = 1. - smoothstep(7., 30., dist), fine = hash1(floor(rp * 42.)); float lvl = 1.02 - uWet * .62;
        gPuddle = smoothstep(lvl, lvl + .1, mk.r) * step(.02, uWet); gDamp = clamp(uWet * 1.9 - (1. - mk.r) * .75, 0., 1.);
        vec4 st = texture2D(tStone, rp / 1.7), sb = texture2D(tStone, rp.yx / 6.1 + .37); float stone = st.b * .72 + sb.b * .28;
        vec3 road = mix(vec3(.034, .035, .039), vec3(.155, .152, .147), stone * stone * 1.25); road *= .8 + .24 * mk.a + .16 * mk.g; road *= .8 + .4 * mk.b;
        // Repairs: darker squares with a tar edge; sealed cracks; oil down the middle of a lane, rubber in the wheel tracks.
        float tar = 0.; if (dist < 90.) {
        vec2 pc = vec2(floor(rp.x / 3.4), floor(rp.y / 9.)), pf = vec2(fract(rp.x / 3.4) * 3.4, fract(rp.y / 9.) * 9.); float pr = hash1(mod(pc, vec2(97., 89.)) + 3.7), pw = 1.5 + 3. * hash1(pc + 9.1); vec2 pd = abs(pf - vec2(1.7, 4.5)) - vec2(1.15, pw * .8); float patch_ = step(.86, pr) * (1. - smoothstep(0., .03, max(pd.x, pd.y))), rim = step(.86, pr) * (1. - smoothstep(.02, .06, abs(max(pd.x, pd.y)))) * near; road = mix(road, road * .62, patch_); road *= 1. - .55 * rim;
        float cr = noise1(rp * vec2(.9, .34) + 11.) + .32 * noise1(rp * vec2(3.1, 1.3)), tarry = (1. - smoothstep(.003, .011 + dist * .0005, abs(cr - .66))) * smoothstep(.55, .7, mk.b) * near; tar = tarry; road = mix(road, vec3(.014, .014, .016), tar * .85); }
        gLean = ((st.rg - .5) * 1.25 + (sb.rg - .5) * .5) * (1. - .8 * tar) * (1. - smoothstep(14., 55., dist)); gRough = mix(.88, .8, tar) - .1 * st.b;
        float lane = abs(fract(rp.x / ${LANE.toFixed(1)}) - .5) * ${LANE.toFixed(1)}; road *= 1. - .2 * exp(-pow(lane - .85, 2.) / .07) * (.6 + .6 * mk.g); road *= 1. - .3 * exp(-lane * lane / .05) * smoothstep(.35, .8, mk.a);
        float px = fwidth(rp.x) * .7 + .004, ps = fwidth(rp.y) * .7 + .01, j = abs(mod(rp.y + 12.5, 25.) - 12.5); road *= 1. - .6 * (1. - smoothstep(.05, .05 + ps, j));
        float dash = 1. - smoothstep(1.5 - ps, 1.5 + ps, abs(mod(rp.y + 6.25, 12.5) - 6.25)), worn = mix(1., smoothstep(.16, .5, mk.a + mk.g * .4), .75);
        float ax = abs(rp.x), white = max(max(band(ax, 3.4, .07, px), max(band(ax, 6.8, .07, px), band(ax, 10.2, .07, px))) * dash, band(ax, 13.68, .07, px)), yellow = band(ax, .19, .065, px);
        float chip = smoothstep(.12, .5, st.a + .35 * worn - .1); road = mix(road, vec3(.66, .66, .62) * (.75 + .3 * stone), white * worn * mix(1., chip, near)); road = mix(road, vec3(.72, .39, .035) * (.75 + .3 * stone), yellow * worn * mix(1., chip, near));
        // Cat's eyes catch the headlights.
        float eye = (max(band(ax, 3.4, .07, px), max(band(ax, 6.8, .07, px), band(ax, 10.2, .07, px))) + yellow) * (1. - smoothstep(.09, .09 + ps, abs(mod(rp.y + 12.5, 12.5) - 6.25)));
        road *= mix(1., .42, max(gDamp * .85, gPuddle)); diffuseColor.rgb = road;
        gN = vec2(0.); if (gPuddle > .01) gN = (vec2(noise1(rp * 1.7 + uTime * .35), noise1(rp * 1.7 + 40. - uTime * .3)) - .5) * .05 * gPuddle; if (uRain > .01) gN += rings(rp, uTime) * .1 * uRain * close_ * max(gPuddle, .2 * gDamp);`,
      roughnessmap_fragment: 'float roughnessFactor = mix(gRough, .34, gDamp); roughnessFactor = mix(roughnessFactor, .16, gPuddle);',
      normal_fragment_maps: 'normal = normalize(normal + (viewMatrix * vec4(gN.x + gLean.x * (1. - gPuddle), 0., gN.y - gLean.y * (1. - gPuddle), 0.)).xyz);',
      emissivemap_fragment: /* glsl */`
        totalEmissiveRadiance += diffuseColor.rgb * (vec3(1., .62, .3) * lampAt(vWPos) * uLamp * 3.2 + poolAt(vWPos) * 5.) + vec3(1., .8, .5) * eye * uLamp * .8 * (1. - smoothstep(20., 160., -vWPos.z));`,
      opaque_fragment: /* glsl */`
        if (uShine > .5 && gDamp > .01) {
          vec4 mp = uMirror * vec4(vWPos, 1.); vec2 uv = mp.xy / mp.w; vec3 eyeV = normalize(cameraPosition - vWPos); float c = clamp(eyeV.y, 0., 1.), fr = mix(.1 + .14 * uNeon, 1., pow(1. - c, 3.2 - .7 * uNeon)), far = length(cameraPosition - vWPos);
          vec3 sharp = textureLod(tMirror, clamp(uv + gN * vec2(.9, 1.6), .002, .998), .6 + 14. * uRain * length(gN)).rgb;
          // Damp asphalt smears the picture up and down into long streaks.
          vec3 soft = vec3(0.); float sum = 0., jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - .5; for (int i = 0; i < 9; i++) { if (i >= uTaps) break; float k = (float(i) + jit) / float(uTaps - 1) * 2. - 1., w = exp(-k * k * 2.2); soft += w * textureLod(tMirror, clamp(uv + vec2(gLean.x * .02, k * (.085 + .06 * uNeon)), .002, .998), 2.6 + abs(k) * 1.5).rgb; sum += w; } soft /= sum;
          outgoingLight = outgoingLight * (1. - .5 * fr * max(gPuddle, gDamp * .4)) + min(sharp, vec3(14.)) * fr * gPuddle * .92 + min(soft, vec3(9.)) * fr * gDamp * (1. - gPuddle) * (.62 + .75 * uNeon);
        }
        #include <opaque_fragment>`,
    },
  });
  const geo = new THREE.PlaneGeometry(WIDE, 2800, 1, 40); geo.rotateX(-Math.PI / 2); const mesh = new THREE.Mesh(geo, m); mesh.position.z = -900; mesh.receiveShadow = true; mesh.frustumCulled = false; m.envMapIntensity = .4; mesh.userData.uniforms = m.userData.uniforms; return mesh;
}
