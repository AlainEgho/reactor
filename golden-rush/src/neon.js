// Neon over and beside the road. The tubes are drawn once into two pictures; by day they are only pale glass.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { SKIN, U, dress } from './skin.js';
import { SPAN } from './bridge.js';
import { EDGE } from './paths.js';

const PINK = '#ff2d8e', CYAN = '#1fdcff', GOLD = '#ffa42e', GREEN = '#37ff9a', VIOLET = '#a06bff', RED = '#ff3b30', WHITE = '#ffe9d2';
const WIDE = [['OCEAN MOTEL', PINK, 'POOL  ·  COLOR TV', CYAN], ['NIGHT OWL', GOLD, 'DINER  ·  OPEN ALL NIGHT', RED], ['SLOW DOWN', RED, 'OR DON’T', WHITE], ['NOODLE HOUSE', GREEN, 'HOT  ·  LOUD  ·  LATE', PINK], ['BAY RADIO', CYAN, 'ON THE AIR', RED], ['LAST EXIT', VIOLET, 'BEFORE THE OCEAN', GOLD], ['KARAOKE', PINK, 'SING IT AGAIN', GREEN], ['LUCKY SEVEN', GOLD, 'CARDS  ·  DICE  ·  DREAMS', VIOLET]];
const TALL = [['MOTEL', CYAN, PINK], ['JAZZ', VIOLET, GOLD], ['SUSHI', RED, WHITE], ['ARCADE', GREEN, PINK]];
const FONT = '"Barlow Condensed"';

function tube(g, draw, colour, w) { g.lineJoin = g.lineCap = 'round'; for (const [blur, a, lw, c] of [[34, .55, w * 1.5, colour], [14, .9, w * 1.1, colour], [0, 1, w * .42, '#fff']]) { g.save(); g.globalAlpha = a; g.shadowColor = colour; g.shadowBlur = blur; g.strokeStyle = c; g.lineWidth = lw; if (c === '#fff') g.globalAlpha = .75; draw(g); g.restore(); } }
const text = (t, x, y, size, max) => g => { g.font = `italic 800 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(t, x, y, max); };
function atlas() {
  const W = document.createElement('canvas'), T = document.createElement('canvas'); W.width = 2048; W.height = 1024; T.width = T.height = 1024; const a = W.getContext('2d'), b = T.getContext('2d'); a.fillStyle = b.fillStyle = '#000'; a.fillRect(0, 0, 2048, 1024); b.fillRect(0, 0, 1024, 1024);
  WIDE.forEach(([t, c, u, d], i) => { a.save(); a.translate((i % 2) * 1024, Math.floor(i / 2) * 256); a.beginPath(); a.rect(4, 4, 1016, 248); a.clip(); tube(a, g => { g.beginPath(); g.roundRect(26, 22, 972, 212, 40); g.stroke(); }, d, 9); tube(a, text(t, 512, 108, 128, 860), c, 11); tube(a, text(u, 512, 196, 44, 820), d, 5); a.restore(); });
  TALL.forEach(([t, c, d], i) => { b.save(); b.translate(i * 256, 0); b.beginPath(); b.rect(3, 3, 250, 1018); b.clip(); tube(b, g => { g.beginPath(); g.roundRect(24, 24, 208, 976, 50); g.stroke(); }, d, 9); const n = t.length, h = 880 / n; [...t].forEach((q, j) => tube(b, text(q, 128, 78 + h * (j + .5), Math.min(190, h * 1.02), 170), c, 12)); b.restore(); });
  return [W, T].map(q => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
}
const signMaterial = map => new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: map } }, vertexShader: `varying vec2 vUv; varying vec3 vWPos; attribute float aId; varying float vId; void main() { vUv = uv; vId = aId; vec4 p = vec4(position, 1.);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  p = modelMatrix * p; vWPos = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`, fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vWPos; varying float vId; uniform vec3 uSun, uZen, uMid, uHor, uAway, uGlow; uniform float uNeon, uTime, uFog;
  float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
  void main() { vec3 t = texture2D(map, vUv).rgb; float buzz = step(.8, h(vId)) * step(.86, h(floor(uTime * 14.) + vId)); float on = uNeon * (1. - .75 * buzz); vec3 board = vec3(.012, .013, .02) + uMid * .03 + uAway * .02; float d = length(vWPos - cameraPosition), f = 1. - exp(-pow(d * uFog, 1.35));
    vec3 c = board + t * (.16 + on * 1.9); gl_FragColor = vec4(mix(c, uAway, f), 1.); }` });

function planes(list) { // [x, y, z, w, h, u0, v0, u1, v1, id]
  const p = [], uv = [], ix = [], id = []; list.forEach(([x, y, z, w, h, u0, v0, u1, v1, n], i) => { p.push(x - w / 2, y - h / 2, z, x + w / 2, y - h / 2, z, x + w / 2, y + h / 2, z, x - w / 2, y + h / 2, z); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); id.push(n, n, n, n); const a = i * 4; ix.push(a, a + 1, a + 2, a, a + 2, a + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(ix); return g;
}
export class Neon {
  constructor() {
    this.group = new THREE.Group(); const [w, t] = atlas(), k = new Kit(), wide = [], tall = [], b = (c, p, s) => k.box('satin', c, p, s, 0);
    // Four gantries to a span, a sign over each side of the road; tall signs on the footpath between them.
    for (let i = 0; i < 4; i++) {
      const z = -(125 + i * 200); k.both(s => b('#2b2f35', [s * (EDGE + .8), 4.6, z], [.4, 9.2, .4])); b('#2b2f35', [0, 9.1, z], [(EDGE + .8) * 2, .3, .3]); b('#2b2f35', [0, 7.9, z], [(EDGE + .8) * 2, .2, .2]); for (let j = -10; j < 10; j++) k.rod('satin', '#2b2f35', [j * (EDGE + .8) / 10, 7.9, z], [(j + 1) * (EDGE + .8) / 10, 9.1, z], .05, { sides: 4 });
      const put = (n, x, W) => { const c = n % 2, r = Math.floor(n / 2); wide.push([x, 8.5, z + .32, W, W / 4, c * .5 + .002, 1 - (r + 1) * .25 + .002, c * .5 + .498, 1 - r * .25 - .002, n + i * 8]); b('#14161a', [x, 8.5, z + .18], [W + .2, W / 4 + .2, .2]); }; put(i * 2 % 8, 7.1, 10.4); if (i % 2) put((i * 2 + 1) % 8, -7.1, 9);
    }
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = -(75 + i * 100), n = [0, 1, 2, 3, 2, 0, 3, 1][i], x = s * (EDGE + 1.6); b('#2b2f35', [x, 1.8, z], [.28, 3.6, .28]); b('#14161a', [x, 7.1, z], [2, 7.4, .4]); tall.push([x, 7.1, z + .22, 1.85, 7.2, n * .25 + .003, .003, n * .25 + .247, .997, n + i * 5]); }
    const many = (g, m) => { const q = new THREE.InstancedMesh(g, m, 3), M = new THREE.Matrix4(); for (let i = 0; i < 3; i++) q.setMatrixAt(i, M.makeTranslation(0, 0, (1 - i) * SPAN)); q.frustumCulled = false; this.group.add(q); return q; };
    const f = many(k.geometry(), SKIN); f.castShadow = f.receiveShadow = true; many(planes(wide), signMaterial(w)); many(planes(tall), signMaterial(t));
  }
  move(s) { this.group.position.z = (((s + SPAN - 260) % SPAN) + SPAN) % SPAN; }
}
