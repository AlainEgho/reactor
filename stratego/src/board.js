// The general's table: a campaign map in a mahogany frame, with two real ponds let into it.
import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, rand } from './kit.js';
import { noise } from './world.js';
import { POOLS } from './hills.js';
import { makeField } from './field.js';
import { SUN, TOD, TOD_GLSL } from './light.js';
import * as EUR from './europe.js';
const { trace } = EUR, MAP = of({ 1297: SCO, 30: EGY, 2150: MAR }), { LAND, LAKES, RIVERS, RANGES } = MAP || EUR;
import { file, row } from './engine.js';
import { WW2, NILE, MARS, of } from './era.js';
import * as SCO from './scotland.js';
import * as EGY from './egypt.js';
import * as MAR from './mars.js';
import { console21, pond21, bank21 } from './table21.js';

export const at = s => new THREE.Vector3(file(s) - 4.5, 0, 4.5 - row(s));
export const squareAt = (x, z) => { const f = Math.floor(x + 5), r = Math.floor(5 - z); return f >= 0 && f < 10 && r >= 0 && r < 10 ? r * 10 + f : -1; };
export function canvasTexture(size, draw, color = true) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const TAU = Math.PI * 2;
// The ponds on this map: where the middle is, how much longer than a round one, and a number that gives each its own outline. Two that touch become one long lake.
const shapes = ([a, b]) => b - a === 2 ? [{ x: a - 3, more: 1, o: 1 + a }] : [{ x: a - 4, more: 0, o: 1 + (a - 2) * .7 }, { x: b - 4, more: 0, o: 5.3 + (b - 6) * .7 }];
// From the round pond to this one: the far side at a distance r in direction a, pulled apart in the middle if it is a long one.
const spot = (p, a, r) => { const x = Math.cos(a) * r; return [p.x + x + p.more * THREE.MathUtils.clamp(x / .62, -1, 1), Math.sin(a) * r]; };
// How far the water reaches in direction a; the pond stays inside its two by two squares.
const shore = (a, o, more = 0) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return .86 / Math.pow(c ** 5 + s ** 5, 1 / 5) * (.86 + noise(Math.cos(a) * 1.7 + o * 9, Math.sin(a) * 1.7 + o) * .2) * (1 - more * .13 * s ** 14); };
const edge = a => 1.0 / Math.pow(Math.abs(Math.cos(a)) ** 14 + Math.abs(Math.sin(a)) ** 14, 1 / 14);

// The towns of the older wars, each a little walled town with its name; the ones that matter most stand out.
export function towns(g, Y, U, ink, soil) {
  g.save(); g.textAlign = 'left'; g.textBaseline = 'middle'; for (const [name, x, z, big, way] of MAP.TOWNS) {
    const px = Y(x), py = Y(z), s = U * (big ? .13 : .085); if (MARS) { base(g, px, py, s, U, name, big, way, ink, soil); continue; } g.fillStyle = g.strokeStyle = big && !soil ? 'rgba(150,26,30,.9)' : ink + (soil ? '.6)' : '.85)'); g.lineWidth = U * .012; g.beginPath(); for (const [a, b, w, h] of [[-1, -.2, .5, 1], [-.5, .1, 1, .7], [.5, -.2, .5, 1], [-.25, -.7, .5, .9]]) g.rect(px + a * s, py + b * s, w * s, h * s); g.fill(); g.beginPath(); g.moveTo(px, py - s * .7); g.lineTo(px, py - s * 1.5); g.stroke(); g.beginPath(); g.moveTo(px, py - s * 1.5); g.lineTo(px + s * .7, py - s * 1.25); g.lineTo(px, py - s); g.fill();
    g.font = `${U * (big ? .23 : .15)}px ${NILE ? '"Cinzel"' : '"Uncial Antiqua"'}, serif`; const side = way || (x > 1.9 ? 1 : big ? -1 : 1); g.textAlign = side > 0 ? 'left' : 'right'; g.fillText(name, px + side * s * 1.4, py + s * .3);
  } g.restore();
}
// On Mars: a dome, its mast, and the name in small capitals.
function base(g, x, y, s, U, name, big, way, ink, soil) { const c = big && !soil ? 'rgba(20,70,86,.95)' : ink + (soil ? '.6)' : '.9)'); g.strokeStyle = g.fillStyle = c; g.lineWidth = U * .014; g.beginPath(); g.arc(x, y, s, Math.PI, TAU); g.closePath(); g.fill(); g.fillRect(x - s * 1.3, y, s * 2.6, s * .28); g.beginPath(); g.moveTo(x, y - s); g.lineTo(x, y - s * 1.7); g.stroke(); g.beginPath(); g.arc(x, y - s * 1.8, s * .2, 0, TAU); g.fill(); g.font = `${big ? 700 : 500} ${U * (big ? .2 : .135)}px "Chakra Petch", sans-serif`; g.textAlign = way > 0 ? 'left' : 'right'; g.fillText(name.toUpperCase(), x + way * s * 1.7, y - s * .1); }
// How the sheet is coloured. Mars is a survey map: rust and ochre, the sea as it may have been, and every crater measured.
const INK = MARS ? { paper: '#c9815a', spot: ['122,46,28', '246,190,140'], sea: 'rgba(38,66,84,.62)', land: '#cf8659', swell: '30,58,78', river: 'rgba(34,74,92,.72)', ink: 'rgba(52,20,14,', dark: 'rgba(66,22,18,.50)', light: 'rgba(255,220,184,.17)', mine: ['rgba(40,130,220,.15)', 'rgba(160,40,170,.14)'], front: ['rgba(20,110,190,.9)', 'rgba(150,20,140,.85)'] }
  : { paper: '#d6c090', spot: ['110,76,34', '238,222,180'], sea: 'rgba(70,104,118,.40)', land: '#dcc694', swell: '40,70,84', river: 'rgba(52,86,102,.62)', ink: 'rgba(58,36,18,', dark: 'rgba(74,44,20,.56)', light: 'rgba(242,226,184,.20)', mine: ['rgba(40,82,180,.13)', 'rgba(176,36,40,.13)'], front: ['rgba(36,74,164,.8)', 'rgba(160,30,36,.8)'] };
export function craters(g, X, U, dark, light) { for (const [x, z, r] of MAR.CRATERS) { const a = X(x), b = X(z), R = r * U; g.lineWidth = Math.max(2, R * .16); g.fillStyle = dark + '.13)'; g.beginPath(); g.arc(a, b, R, 0, TAU); g.fill(); g.strokeStyle = dark + '.5)'; g.beginPath(); g.arc(a, b, R, Math.PI * .75, Math.PI * 1.75); g.stroke(); g.strokeStyle = light + '.5)'; g.beginPath(); g.arc(a, b, R, -Math.PI * .25, Math.PI * .75); g.stroke(); if (R > U * .1) { g.fillStyle = dark + '.4)'; g.beginPath(); g.arc(a, b, R * .13, 0, TAU); g.fill(); } } }
function mapSheet() {
  const S = 2560, U = S / 10.24, o = (S - 10 * U) / 2, X = f => o + f * U; return canvasTexture(S, g => {
    g.fillStyle = INK.paper; g.fillRect(0, 0, S, S); const ink = INK.ink; g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 320; i++) { const x = rand(0, S), y = rand(0, S), r = rand(20, 210), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${INK.spot[rand() < .5 ? 0 : 1]},.09)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // Europe (or Scotland, or the sea between Rome and Egypt), as the engravers drew it: a wash for the sea, a line for the coast with ripples running out from it, and the mountains in short strokes
    const Y = v => S / 2 + v * U; g.fillStyle = INK.sea; g.fillRect(0, 0, S, S); trace(g, LAND, Y); g.fillStyle = INK.land; g.fill(); trace(g, LAKES, Y); g.fillStyle = INK.sea; g.fill();
    g.save(); g.beginPath(); g.rect(0, 0, S, S); for (const r of LAND) { r.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](Y(x), Y(z))); g.closePath(); } g.clip('evenodd'); for (const [w, a] of [[70, .10], [46, .13], [24, .17]]) { g.strokeStyle = `rgba(${INK.swell},${a})`; g.lineWidth = w; trace(g, LAND, Y); g.stroke(); } g.restore();
    g.strokeStyle = INK.river; g.lineWidth = MARS ? 9 : 6; trace(g, RIVERS, Y, false); g.stroke(); g.strokeStyle = ink + '.8)'; g.lineWidth = 5; trace(g, [...LAND, ...LAKES], Y); g.stroke();
    for (const r of RANGES) for (let i = 0; i < r.length - 1; i++) { const [a, b] = [r[i], r[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 26); for (let k = 0; k < n; k++) { const u = k / n, x = Y(a[0] + (b[0] - a[0]) * u) + rand(-14, 14), y = Y(a[1] + (b[1] - a[1]) * u) + rand(-14, 14), l = rand(12, 30), s = k % 2 ? 1 : -1; g.strokeStyle = ink + rand(.3, .55) + ')'; g.lineWidth = rand(2, 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * l * .8, y + l); g.stroke(); } }
    if (MARS) { craters(g, Y, U, ink, 'rgba(255,214,170,'); g.strokeStyle = 'rgba(255,236,214,.16)'; g.lineWidth = 2; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(Y(i * .883), 0); g.lineTo(Y(i * .883), S); g.moveTo(0, Y(i * .883)); g.lineTo(S, Y(i * .883)); g.stroke(); } }
    if (MAP) towns(g, Y, U, ink);
    // the squares: a brown wash over every other one, and each army's ground tinted with its colour
    for (let r = 0; r < 10; r++) for (let f = 0; f < 10; f++) { const x = X(f), y = o + (9 - r) * U; g.fillStyle = (r + f) % 2 === 0 ? INK.dark : INK.light; g.fillRect(x, y, U, U); if (r < 4 || r > 5) { g.fillStyle = INK.mine[r < 4 ? 0 : 1]; g.fillRect(x, y, U, U); } }
    g.strokeStyle = ink + '.66)'; g.lineWidth = 4; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(X(i), o); g.lineTo(X(i), S - o); g.moveTo(o, X(i)); g.lineTo(S - o, X(i)); g.stroke(); }
    for (const [r, c] of [[4, INK.front[0]], [6, INK.front[1]]]) { g.strokeStyle = c; g.lineWidth = 9; g.setLineDash([40, 22]); g.beginPath(); g.moveTo(o, o + (10 - r) * U); g.lineTo(S - o, o + (10 - r) * U); g.stroke(); g.setLineDash([]); } g.strokeStyle = ink + '.8)'; g.lineWidth = 14; g.strokeRect(9, 9, S - 18, S - 18);
  });
}
function water() {
  const U = { t: { value: 0 }, sun: { value: SUN }, ...TOD, ring: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -9)) } };
  return new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec3 w; attribute float d; varying float e; void main(){ e = d; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; varying float e; uniform float t; uniform vec3 sun; uniform vec3 ring[6]; ${TOD_GLSL}
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(floor(i+.5)),h(floor(i+vec2(1.5,.5))),f.x), mix(h(floor(i+vec2(.5,1.5))),h(floor(i+1.5)),f.x), f.y); }
      float wave(vec2 p){ float v = n(p * 4. + vec2(t * .5, t * .3)) * .5 + n(p * 9. - vec2(t * .7, -t * .5)) * .28 + n(p * 19. + vec2(-t, t * .8)) * (.12 + rain * .16); for (int i = 0; i < 6; i++) { float age = t - ring[i].z; if (age > 0. && age < 3.) { float r = distance(p, ring[i].xy), k = r - age * .42; v += sin(k * 42.) * exp(-k * k * 90.) * exp(-age * 1.3) * .55; } } return v; }
      void main(){
        vec2 p = w.xz; float a = wave(p), b = wave(p + vec2(.02, 0.)), c = wave(p + vec2(0., .02)); vec3 V = normalize(cameraPosition - w); float steep = 3.2 * smoothstep(.12, .8, V.y) + .10; vec3 N = normalize(vec3((a - b) * steep, 1., (a - c) * steep)), R = reflect(-V, N); float f = .06 + .94 * pow(1. - max(dot(N, V), 0.), 4.), side = .5 + .5 * dot(normalize(R.xz + 1e-3), normalize(sun.xz));
        vec3 deep = mix(${MARS ? 'vec3(.09,.30,.02), vec3(.36,.66,.07)' : 'vec3(.045,.13,.15), vec3(.16,.24,.17)'}, smoothstep(.55, 1., e + a * .08)), sky = mix(vec3(.24,.36,.58), vec3(1.0,.64,.38), side * side * smoothstep(.95, .2, R.y)); vec3 q = mix(deep, sky, clamp(f${MARS ? ' * .7 + .03' : ' + .20'}, 0., 1.)); q += vec3(1.,.82,.5) * pow(max(dot(R, normalize(vec3(.62,.68,.2))), 0.), 220.) * 2.4 + vec3(1.,.7,.4) * pow(max(dot(R, sun), 0.), 40.) * .8;
        float foam = smoothstep(.93, 1., e + (n(p * 14. + t * .3) - .5) * .12); q = mix(q, ${MARS ? 'vec3(.86,1.,.55)' : 'vec3(.80,.78,.68)'}, foam * .55); vec3 lit = mix(tod(q), q * vec3(.80,1.05,1.30) + vec3(.03,.07,.11), day * (1. - over * .8) * (1. - night)); ${MARS ? 'lit = mix(tod(q), q, .35) + vec3(.16,.40,.02) * (.22 + .5 * night) * (.6 + .5 * a) + vec3(.5,.8,.1) * smoothstep(.62, .8, n(p * 6. + vec2(t * .12, -t * .2))) * .22;' : ''} gl_FragColor = vec4(lit, mix(.90, .6, smoothstep(.86, 1., e)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
function duck(drake) {
  const k = new Kit(), body = drake ? '#cfc6b8' : '#9a7146'; k.ball('cloth', body, [0, .05, 0], .1, [.82, .62, 1.35]); k.tube('cloth', body, [[0, .07, -.1], [0, .1, -.17]], .04, { taper: .2, sides: 6 }); for (const s of [-1, 1]) k.ball('cloth', drake ? '#8a7f74' : '#7d5733', [s * .06, .07, -.02], .07, [.5, .7, 1.3]); if (drake) { k.ball('cloth', '#5b3524', [0, .07, .09], .07, [.95, .8, .8]); k.ring('cloth', '#f3efe4', [0, .135, .1], .036, .009); }
  k.tube('cloth', drake ? '#1f6b46' : body, [[0, .09, .1], [0, .17, .11]], .036, { sides: 8 }); k.ball('glaze', drake ? '#1f6b46' : '#8a6038', [0, .2, .125], .05, [.9, .9, 1.1]); k.box('glaze', '#e0a02a', [0, .19, .19], [.04, .016, .07], .008); for (const s of [-1, 1]) k.ball('glaze', '#0f0c0a', [s * .036, .215, .15], .009); return k;
}

export function makeBoard(world) {
  const group = new THREE.Group(), desk = new THREE.Group(), grain = canvasTexture(512, (g, s) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 420; i++) { const y = rand(0, s), v = Math.floor(rand(70, 255)); g.strokeStyle = `rgba(${v},${v},${v},${rand(.08, .3)})`; g.lineWidth = rand(.5, 3); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x * .0246 + y * .05) * 5); g.stroke(); } });
  const slab = new THREE.Mesh(new RoundedBoxGeometry(12.5, .72, 12.5, 5, .1), new THREE.MeshPhysicalMaterial({ color: MARS ? '#343c46' : '#5b2c18', map: MARS ? null : grain, roughness: .45, clearcoat: .45, clearcoatRoughness: .35 })); slab.position.y = -.44; slab.castShadow = slab.receiveShadow = true; desk.add(slab); group.add(desk);
  // the map, with holes cut where the ponds are
  const plan = list => {
    const s = new THREE.Shape([[-5.12, -5.12], [5.12, -5.12], [5.12, 5.12], [-5.12, 5.12]].map(q => new THREE.Vector2(...q))); for (const q of list) s.holes.push(new THREE.Path(Array.from({ length: 60 + q.more * 40 }, (_, i, n = 60 + q.more * 40) => { const a = -i / n * TAU, [x, z] = spot(q, a, shore(a, q.o, q.more) + .04); return new THREE.Vector2(x, -z); })));
    const geo = new THREE.ShapeGeometry(s), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 10.24 + .5, p.getY(i) / 10.24 + .5); return geo;
  };
  const fibre = canvasTexture(512, (g, S) => { g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); for (let i = 0; i < 5000; i++) { const v = Math.floor(rand(60, 150)); g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rand(0, S), rand(0, S), rand(1, 4), rand(1, 4)); } }, false);
  const sheet = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: mapSheet(), color: '#d6cdbd', bumpMap: fibre, bumpScale: .7, roughness: .92 })); sheet.rotation.x = -Math.PI / 2; sheet.receiveShadow = true; desk.add(sheet);

  // ponds: mud, water, and a bank of turf with reeds, stones and lilies
  const mat = water(), silt = new THREE.MeshStandardMaterial({ color: MARS ? '#2c4a10' : '#3b3322', roughness: 1 }), sod = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }); let swim = [];
  const dig = (list, group) => {
  const k = new Kit(), turf = []; k.coarse = .1; const G = (MARS ? ['#8a4534', '#b8643f', '#c27a50', '#4f3a2c'] : ['#5f8a35', '#86a944', '#8a7a4a', '#6d5a3c']).map(c => new THREE.Color(c)), c = new THREE.Color();
  for (const P of list) {
    const { o, more } = P, px = P.x, pz = 0, far = 1 + more, n = 72 + more * 40, w = [px, -.025, pz], d = [0], ix = [], mud = [px, -.072, pz], bank = [], bc = [], bi = [], R = 9; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = shore(a, o, more) + .05, [x, z] = spot(P, a, r); for (const q of [.55, 1]) { w.push(px + (x - px) * q, -.025, z * q); d.push(q); } mud.push(x, -.072, z); if (i < n) { const b = 1 + i * 2; ix.push(0, b + 2, b, b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); wg.setAttribute('d', new THREE.Float32BufferAttribute(d, 1)); wg.setIndex(ix); const wm = new THREE.Mesh(wg, mat); wm.renderOrder = 1; group.add(wm);
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(mud, 3)); mg.setIndex(Array.from({ length: n }, (_, i) => [0, i + 2, i + 1]).flat()); mg.computeVertexNormals(); group.add(new THREE.Mesh(mg, silt));
    for (let i = 0; i <= n * 2; i++) for (let j = 0; j <= R; j++) { const a = i / n / 2 * TAU, A = shore(a, o, more), B = edge(a) * (.955 + noise(Math.cos(a) * 5 + o, Math.sin(a) * 5) * .035), u = j / R, r = A + (B - A) * u, [x, z] = spot(P, a, r), y = u === 0 ? -.07 : Math.sin(Math.PI * Math.min(1, u * 1.02)) ** .7 * (.045 + noise(x * 5, z * 5) * .06) + .003; bank.push(x, y, z); c.copy(G[0]).lerp(G[1], noise(x * 6, z * 6)).lerp(G[3], u < .22 ? 1 - u * 3 : 0).lerp(G[2], u > .86 ? .6 : 0); bc.push(c.r, c.g, c.b); if (i < n * 2 && j < R) { const q = i * (R + 1) + j; bi.push(q, q + R + 1, q + 1, q + 1, q + R + 1, q + R + 2); } }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bank, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); bg.setIndex(bi); bg.computeVertexNormals(); const bm = new THREE.Mesh(bg, sod); bm.receiveShadow = true; group.add(bm);
    const put = (a, q) => { return spot(P, a, shore(a, o, more) + q); };
    for (let i = 0; i < 95 * far; i++) { const a = rand(0, TAU), A = shore(a, o, more), B = edge(a) * .93, r = A + (B - A) * rand(.2, 1); if (B - A < .06 || MARS && i % 4) continue; turf.push(spot(P, a, r)); }
    if (MARS) { bank21(k, put, o, far, put); continue; }
    for (let j = 0; j < 4 * far; j++) { const a0 = o + j * 1.62 / far + .5; for (let i = 0; i < 9; i++) { const [x, z] = put(a0 + rand(-.24, .24), rand(-.1, .03)), hgt = rand(.24, .46), l = rand(-.07, .07); k.tube('cloth', i % 2 ? '#7f9a45' : '#5d7a34', [[x, -.06, z], [x + l * .4, hgt * .6, z], [x + l, hgt, z + l * .5]], .009, { taper: .4, sides: 4, len: 5 }); if (i % 3 === 0) k.cyl('cloth', '#5b3a20', [x + l * .85, hgt * .93, z + l * .4], .016, .016, .09, { seg: 6 }); } }
    for (let i = 0; i < 13 * far; i++) { const [x, z] = put(rand(0, TAU), rand(-.05, .05)), q = rand(.03, .075); k.lumps('cloth', i % 2 ? '#a39a8c' : '#877f74', [[x, 0, z, q, [1.2, .75, 1]]]); }
    for (let i = 0; i < 7 * far; i++) { const a = o * 2 + i * .7 / far + (i % 7 > 3 ? 2 : 0), [x, z] = put(a, -.2 - rand(0, .12)), q = rand(.055, .085); k.add('cloth', new THREE.CylinderGeometry(q, q, .008, 14, 1, false, .3, 5.6), i % 2 ? '#5f9440' : '#4b7d37', { p: [x, -.016, z], r: [0, a * 3, 0] }); if (i % 3 === 0) { for (let j = 0; j < 6; j++) k.ball('cloth', '#fbe9ee', [x + Math.cos(j * 1.05) * .022, .004, z + Math.sin(j * 1.05) * .022], .017, [1, .8, 1]); k.ball('cloth', '#f2c53d', [x, .012, z], .012); } }
  }
  const extra = k.mesh(); group.add(extra);
  { const b = new Kit(); for (let i = 0; i < 5; i++) b.add('cloth', new THREE.ConeGeometry(.011, .13, 3).translate(0, .06, 0), MARS ? i % 2 ? '#a8437a' : '#7a3f9a' : i % 2 ? '#8fb04a' : '#5f8a35', { p: [Math.cos(i * 1.26) * .025, 0, Math.sin(i * 1.26) * .025], r: [Math.sin(i * 1.26) * .4, 0, -Math.cos(i * 1.26) * .4] }); const { geometry, materials } = b.build(), m = new THREE.InstancedMesh(geometry, materials, turf.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); turf.forEach(([x, z], i) => { const q = rand(.7, 1.5); m.setMatrixAt(i, M.compose(new THREE.Vector3(x, .03, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(0, 6)), new THREE.Vector3(q, q, q))); }); m.receiveShadow = true; group.add(m); }
  swim = []; list.forEach(({ x, o, more }, i) => (more ? [0, 1, 2, 3] : [0, 1]).forEach(j => { const m = (MARS ? pond21 : duck)(!(j % 2)).mesh(); m.scale.setScalar(1.12); group.add(m); swim.push({ m, x: x + (more ? j > 1 ? 1 : -1 : 0), z: 0, o: o + j * .55, dir: (more ? j > 1 : i) ? 1 : -1, next: j }); }));
  };

  // brass: a rope moulding, studs, and campaign-chest corners
  if (MARS) desk.add(console21().mesh()); else { const b = new Kit(), brass = '#a87630'; for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, put = (x, y, z) => [Math.cos(a) * x + Math.sin(a) * z, y, -Math.sin(a) * x + Math.cos(a) * z], r = { r: [0, a, 0] };
    b.box('metal', brass, put(0, -.035, 5.17), [10.42, .09, .06], .02, r); for (let n = 0; n < 25; n++) b.ball('metal', brass, put(-5.94 + n * .495, -.07, 6.07), .036, [1, .6, 1]); for (const q of [0, 1]) b.box('glaze', '#b98a3e', q ? put(5.77, -.082, 6.0) : put(6.0, -.082, 5.77), q ? [.96, .04, .5] : [.5, .04, .96], .015, r);
    for (const s of [-1, 1]) b.box('glaze', '#b98a3e', put(s * 5.78, -.46, 6.235), [.95, .64, .04], .015, r); for (const [x, z] of [[5.5, 6.05], [6.05, 5.5], [6.05, 6.05]]) b.ball('metal', '#8a5d22', put(x, -.06, z), .035, [1, .6, 1]); b.ring('metal', brass, put(0, -.44, 6.28), .3, .035, { r: [0, a, 0], arc: Math.PI, s: [1, -1, 1] }); for (const s of [-1, 1]) b.ball('metal', brass, put(s * .3, -.44, 6.27), .07);
  } desk.add(b.mesh()); }

  let ring = 0; group.userData.ripple = (x, z, t) => mat.uniforms.ring.value[ring++ % 6].set(x, z, t);
  group.userData.live = t => { mat.uniforms.t.value = t; for (const s of swim) { const a = s.dir * (t * .13 + Math.sin(t * .21 + s.o) * .35) + s.o * 2, r = .42 + Math.sin(t * .17 + s.o * 3) * .1, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, old = s.m.position; if (old.x || old.z) { const q = Math.atan2(x - old.x, z - old.z), d = ((q - s.m.rotation.y + Math.PI) % TAU + TAU) % TAU - Math.PI; s.m.rotation.y += d * .08; } s.m.position.set(x, -.045 + Math.sin(t * 2.3 + s.o) * .006, z); s.m.rotation.x = Math.max(0, Math.sin(t * .31 + s.o * 5) - .93) * 9; if (t > s.next) { s.next = t + 1.7; group.userData.ripple(x, z, t); } } };
  // Either the general's map table, or the field itself, which is only made when somebody asks for it.
  let field = null, pools = null, geo = null, map = ''; group.userData.ground = real => { if (real && !field) group.add(field = makeField(world, geo)); if (field) field.visible = real; desk.visible = !real; };
  // Moves the ponds: new holes in the ground, and everything that grows, lies or swims in and round the water.
  group.userData.ponds = at => {
    if (map === at + '') return false; map = at + ''; const list = shapes(at); POOLS.value.set(at[0] - 4, at[1] - 4); group.userData.pools = at.map(f => f - 4); geo?.dispose(); sheet.geometry = geo = plan(list); field?.userData.lay(geo);
    if (pools) { group.remove(pools); pools.traverse(m => { m.geometry?.dispose(); if (m.isInstancedMesh) m.dispose(); }); } group.add(pools = new THREE.Group()); dig(list, pools); group.userData.live(0); return true;
  }; group.userData.ponds([2, 6]);
  return group;
}

// Coloured squares and rings that show what can be done.
export class Markers {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group); const tint = canvasTexture(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, s * .1, s / 2, s / 2, s * .72); q.addColorStop(0, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.beginPath(); g.roundRect(3, 3, s - 6, s - 6, 12); g.fill(); });
    const plane = new THREE.PlaneGeometry(.955, .955).rotateX(-Math.PI / 2), flat = (color, opacity, map) => new THREE.MeshBasicMaterial({ color, map: map || null, opacity, transparent: true, depthWrite: false });
    this.kinds = { last: [plane, flat('#ffcf3f', .46, tint), .004], sel: [plane, flat('#3aa0ff', .75, tint), .006], hint: [plane, flat('#a35cff', .78, tint), .008], hover: [new THREE.RingGeometry(.4, .46, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2).scale(1.06, 1, 1.06), flat('#ffffff', .85), .012], halo: [new THREE.CircleGeometry(.2, 28).rotateX(-Math.PI / 2), flat('#fff9ec', .9), .011], dot: [new THREE.CircleGeometry(.15, 28).rotateX(-Math.PI / 2), flat('#1766c2', .95), .014], takeHalo: [new THREE.RingGeometry(.37, .5, 40).rotateX(-Math.PI / 2), flat('#fff9ec', .9), .011], take: [new THREE.RingGeometry(.395, .475, 40).rotateX(-Math.PI / 2), flat('#d3242c', 1), .014] };
    const fine = new TessellateModifier(.16, 12); for (const q of Object.values(this.kinds)) { q[0] = fine.modify(q[0]); q[1].defines = { DRAPE: 1 }; } // so that they lie on a slope
    this.pool = Object.fromEntries(Object.keys(this.kinds).map(k => [k, []]));
  }
  set(kind, squares) { const [geo, mat, y] = this.kinds[kind], pool = this.pool[kind]; while (pool.length < squares.length) { const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; pool.push(m); this.group.add(m); } pool.forEach((m, i) => { m.visible = i < squares.length; if (m.visible) m.position.copy(at(squares[i])).setY(y); }); }
  // Blue and red, or the plain colour of chalk.
  colours(on) { for (const [k, c, o] of on ? [['dot', '#1766c2', .95], ['halo', '#fff9ec', .9], ['take', '#d3242c', 1], ['takeHalo', '#fff9ec', .9]] : [['dot', '#fff1cc', .6], ['halo', '#1a120b', .26], ['take', '#fff1cc', .95], ['takeHalo', '#1a120b', .4]]) { const m = this.kinds[k][1]; m.color.set(c); m.opacity = o; } }
  targets(quiet, takes) { this.set('dot', quiet); this.set('halo', quiet); this.set('take', takes); this.set('takeHalo', takes); }
}
// Soft dark patches that tie every piece to the ground.
export class ContactShadows {
  constructor(scene, n = 90) { this.n = n; const map = canvasTexture(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, s * .12, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.55, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }); this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.02, 1.02, 6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1f0d18', map, transparent: true, opacity: .7, depthWrite: false }), n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh); this.m = new THREE.Matrix4(); }
  update(list) { let i = 0; for (const o of list) { if (i >= this.n || !o.visible) continue; const h = Math.max(0, o.position.y), k = Math.max(.2, 1 - h * .38) * o.scale.x; this.mesh.setMatrixAt(i++, this.m.makeScale(k, 1, k).setPosition(o.position.x + h * .1, .016, o.position.z)); } this.mesh.count = i; this.mesh.instanceMatrix.needsUpdate = true; }
}
