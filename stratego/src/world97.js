// The field below Stirling, September 1297: the Forth and its narrow bridge, the castle on its rock, a burning hamlet, and two armies looking at each other.
// Everything that grows or stands here is in ../../scots/land.js and engines.js, shared with the chess set.
import * as THREE from 'three';
import { Kit, rand, detail, FINISH } from './kit.js';
import { World, sky, groundAt, noise, NOISE, paintLand } from './world.js';
import { canvasTexture } from './board.js';
import { SUN, TOD, TOD_GLSL } from './light.js';
import { CLANS } from './era.js';
import { SCOT, ENG, SETT, cross as CROSS, LIONS, banner, rod, spear, arrow } from '../../scots/dress.js';
import { scotsRider, englishKnight, piper, herald, drummer } from '../../scots/men.js';
import { tiny, trebuchet, stake } from '../../scots/engines.js';
import { castle, bridge, cottage, fence, menhir, cross, cairn, pavilion, bothy, rack, beacon, cart, barrels, pine, birch, heather, thistle, cow, sheep, eagle } from '../../scots/land.js';

const UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z), FLASH = ['#fff2c0', '#ffb347', '#ff7a2a'], TURF = ['#6b5236', '#7f9a4a', '#4d3a26'], sin = Math.sin, cos = Math.cos, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, TAU = Math.PI * 2;
// The river runs behind the English; the bridge crosses it at x = BX.
const riverAt = x => -24.5 + 2.2 * sin(x * .11), BX = 4, WATER = -1.05;
export function landAt(x, z) { let y = groundAt(x, z); const d = Math.abs(z - riverAt(x)), road = 1 - smooth(Math.abs(x - BX), 1.2, 3.2); y = lerp(y, -.12, road * smooth(-z, 14, 18) * (1 - smooth(-z, 32, 38))); return lerp(-1.9, y, smooth(d, 2.0, 4.6 - road * 1.4)); }

// The sky of the other two wars, with three ranges of hills under it, each one paler than the last, and snow on the furthest.
function highlands() {
  const m = sky(), s = m.material, mark = 'gl_FragColor = vec4(c, 1.);'; if (!s.fragmentShader.includes(mark)) throw Error('the sky has changed');
  s.fragmentShader = s.fragmentShader.replace(mark, `
        { vec2 rr = normalize(v.xz + 1e-4); for (int i = 0; i < 3; i++) { float k = float(i), fq = 3. + k * 2.2, top = .155 - k * .043 + (fbm(rr * fq + k * 9.) - .5) * (.17 - k * .03), hm = smoothstep(top + .002, top - .002, v.y); if (hm <= 0.) continue;
          float lh = fbm(rr * fq * 5. + vec2(v.y * 26., k)), warm = pow(side, 2.5); vec3 far = mix(vec3(.40,.38,.50), vec3(.19,.19,.22), k * .5); far = mix(far, vec3(.80,.46,.30), warm * (.42 - k * .1)); far = mix(far, mix(vec3(.46,.57,.70), vec3(.21,.29,.26), k * .5), day); far = mix(far, far * vec3(1.05,.72,.84), dusk * .7); far *= .82 + lh * .38;
          if (i == 0) far = mix(far, mix(vec3(.80,.70,.76), vec3(.93,.95,.98), day), smoothstep(top - .045, top - .012, v.y) * smoothstep(.42, .60, lh)); far = mix(far, mix(vec3(.50,.40,.44) + warm * vec3(.25,.10,-.04), vec3(.62,.71,.79), day), smoothstep(top, top - .15, v.y) * .62);
          far = mix(far, vec3(.42,.45,.50) * (.75 + lh * .4), over * .6); far = mix(far, vec3(.030,.040,.075) * (1.25 - k * .35) + (i == 0 ? vec3(.05,.06,.09) * smoothstep(top - .045, top - .012, v.y) : vec3(0.)), night) + bolt * vec3(.10,.12,.16); c = mix(c, far, hm); } }
        ${mark}`); return m;
}
function water() { // it holds the sky, like the puddles do
  const geo = new THREE.PlaneGeometry(150, 13, 70, 6).rotateX(-Math.PI / 2), a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i), WATER, a.getZ(i) * .8 + riverAt(a.getX(i)));
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, sun: { value: SUN }, ...TOD }, vertexShader: 'varying vec3 w; varying float z; void main(){ w = position; vec4 q = modelViewMatrix * vec4(position,1.); z = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec3 w; varying float z; uniform float t; uniform vec3 sun, moon; ${TOD_GLSL} ${NOISE}
      void main(){ vec2 p = w.xz * vec2(.55, 1.7); float a = n(p + vec2(t*.5, 0.)), b = n(p*2.3 - vec2(t*.35, t*.12)), g = smoothstep(.80, .93, n(p*vec2(1.4,3.) + vec2(t*.9, sin(t*.3)))*.6 + b*.5);
        vec3 v = normalize(w - cameraPosition), f = reflect(v, normalize(vec3((a - .5) * .3, 1., (b - .5) * .3))), c = mix(vec3(.07,.12,.17), vec3(.42,.40,.46), a*.5 + b*.35) + g * vec3(.95,.66,.40) + vec3(1.2,.7,.36) * pow(max(dot(f, sun), 0.), 40.) * (1. - night); c = tod(c) + night * vec3(.8,.9,1.1) * pow(max(dot(f, moon), 0.), 60.) * .7;
        c = mix(c, tod(vec3(.52,.44,.48)), 1. - exp(-pow(z*.0125, 2.))); gl_FragColor = vec4(c, .94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
}
// The same thing in many places, in four quarters of the field, so that the ones behind the camera cost nothing.
function scatter(scene, kit, all, sink = .05) {
  const { geometry, materials } = kit.build(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 4; i++) { const list = all.filter(([x, z]) => (x > 0) + (z > 0) * 2 === i); if (!list.length) continue; const mesh = new THREE.InstancedMesh(geometry, materials, list.length); list.forEach(([x, z, s = 1, ry], j) => mesh.setMatrixAt(j, m.compose(V(x, landAt(x, z) - sink, z), q.setFromAxisAngle(UP, ry ?? rand(0, TAU)), V(s, s * (ry === undefined ? rand(.88, 1.14) : 1), s)))); mesh.computeBoundingSphere(); scene.add(mesh); }
}
// A jointed figure standing in the scene.
// keep: only these limbs move, the others are part of the body.
export function rigged(kit, keep) {
  if (keep) for (const l of Object.values(kit.parts)) for (const g of l) if (!keep.includes(g.tag)) g.tag = ''; if (keep) for (const t of Object.keys(kit.pivots)) if (!keep.includes(t)) delete kit.pivots[t];
  const rig = kit.rig(), limbs = [...rig.limbs, ...(kit.pivots.tail && !rig.limbs.some(q => q.tag === 'tail') ? [kit.part('tail')] : [])];
  return (s = 1, shadow = true) => { const g = new THREE.Group(), b = new THREE.Mesh(rig.body.geometry, rig.body.materials); b.castShadow = shadow; g.add(b); g.userData.l = {}; for (const l of limbs) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); m.userData.home = l.p; m.castShadow = shadow; g.add(m); g.userData.l[l.tag] = m; } g.scale.setScalar(s); g.rotation.order = 'YXZ'; return g; };
}
export const figure = (kit, s, shadow) => rigged(kit)(s, shadow);
const pole = (f, w = .86, h = .56, H = 2.3) => { const k = new Kit(); rod(k, 'cloth', '#5b3d26', [0, 0, 0], [0, H, 0], .024, .018, 7); k.ball('metal', '#f0b64c', [0, H + .03, 0], .045); banner(k, [0, H - h / 2 - .06, 0], w, h, f, 56, 38); return k; };
// Which way the arm of a great engine swings, k seconds after somebody pulled the pin.
export const sling = k => k < .42 ? (k / .42) ** 2 * 2.45 : 2.45 * Math.max(0, 1 - (k - .8) / 3.2) + (k < 1.5 ? sin((k - .42) * 9) * .2 * Math.max(0, 1.5 - k) : 0);

// So much mail and so many helmets: beaten iron of 1297 shines less than the brass of later wars.
if (CLANS) { FINISH.metal.roughness = .4; FINISH.metal.envMapIntensity = .7; }
export class ClanWorld extends World {
  build(scene) {
    this.fog = new THREE.FogExp2('#8d7176', .0125); this.sky = highlands(); scene.add(this.sky);
    scene.add(this.hemi = new THREE.HemisphereLight('#c9d6f2', '#7a5c3c', .72)); this.soaks = []; this.beamK = this.glowK = 1; // weather.js turns these with the hour
    const key = this.key = new THREE.SpotLight('#ffe0b0', 4.4, 0, .49, .7, 0); key.position.set(13, 14.5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.camera.near = 8; key.shadow.camera.far = 38;
    const low = this.low = new THREE.DirectionalLight('#ffab62', 1.5); low.position.copy(SUN).multiplyScalar(20).setY(6); scene.add(key, low);
    paintLand((c, x, z) => this.tint(c, x, z)); this.land(scene); this.river = water(); scene.add(this.river); this.plants(); this.armies(); this.fires = [];
    const still = (kit, x, z, s = 1, ry = 0, sink = .06, y) => { const m = kit.mesh(); m.castShadow = false; m.position.set(x, (y ?? landAt(x, z)) - sink, z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); return m; };
    still(castle(), -16, -42, 1.05, .55, 1.2); still(bridge(10.4, 1.7, 2.1), BX, riverAt(BX), 1, 0, 0, .02);
    // a burning hamlet, and what its people left behind
    still(cottage({ burnt: true }), 16.5, -9.5, 1.5, -.7, .1); still(cottage({}), 20, -3.2, 1.45, -1.2, .1); still(cottage({ w: 2.8 }), -18.5, 9.5, 1.4, 1.1, .1); still(fence(9), 17.4, -5.2, 1.3, 1.2); still(fence(6), -16.6, 6.4, 1.3, -.6); still(cart(), 14.2, -5.2, 1.15, 2.2); still(barrels(), 14.8, -12.6, 1, .4);
    this.roof = V(16.9, landAt(16.5, -9.5) + 3.0, -9.2); this.roofPuff = 0; const glow = this.glow = new THREE.PointLight('#ff8a3a', 20, 14, 1.8); glow.position.set(15.2, 2.8, -7.2); scene.add(glow);
    // stones older than either king
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, x = -17.8 + sin(a) * 3.1, z = -5.5 + cos(a) * 3.1; if (i !== 4) still(menhir(1.5 + (i * 7 % 5) * .22, .55 + (i % 3) * .1), x, z, 1.25, a + .2, .15); } still(cross(), -12.4, -1.4, 1.15, 1.25); still(cairn(CROSS), 12.6, 6.2, 1.15, -.5);
    for (const [x, z, ry, a, b] of [[-9, -19.6, .4, '#f4ecd8', '#cb2430'], [-5, -20, .2, '#ffd04f', '#2f5fb4'], [10, -19, -.4, '#f4ecd8', '#cb2430']]) still(pavilion(ENG, a, b), x, z, 1.35, ry);
    for (const [x, z, ry, s] of [[-7.4, 21.4, 2.2, SETT.hunting], [-3.4, 22.6, 1.9, SETT.wallace], [1.4, 23, 1.2, SETT.brown], [5.6, 21.8, .9, SETT.rose]]) still(bothy(s), x, z, 1.35, ry);
    still(rack(SCOT), -11.6, 8.6, 1, .9); still(rack(ENG), 11.6, -8.6, 1, .9 + Math.PI); const near = new Kit(); this.clutter(near); const nm = near.mesh(); nm.castShadow = false; scene.add(nm);
    for (const [x, z] of [[-12, 12], [12.2, 12.4]]) { still(beacon(2.3), x, z, 1.1); this.fires.push({ p: V(x, landAt(x, z) + 2.85, z), next: 0, big: true }); } this.camp(-3.5, 13.6); this.camp(3.8, -13.8);
    for (const [x, z, f] of [[0, 15.6, CROSS], [0, -15.4, LIONS], [-10.9, -11.2, LIONS], [10.9, 11.2, CROSS]]) still(pole(f), x, z, 2, z > 0 ? -.35 : .3);
    this.engines(); this.beasts(); this.storms(); this.column(); this.players(); this.troops = {}; this.makeEmbers(); this.makePuddles(); this.makeMist(); this.flash = new THREE.PointLight('#ffb45a', 0, 16, 1.7); scene.add(this.flash); this.battery = []; this.nextStorm = 7; this.nextStone = 4; this.gust = 0;
  }
  land(scene) {
    const geo = new THREE.PlaneGeometry(170, 170, 230, 230).rotateX(-Math.PI / 2), a = geo.attributes.position, n = 231, col = new Float32Array(a.count * 3), run = new Float32Array(a.count), c = new THREE.Color();
    for (let i = 0; i < a.count; i++) { const x0 = a.getX(i), z0 = a.getZ(i), k = .3 + .7 * Math.max(Math.abs(x0), Math.abs(z0)) / 85, x = x0 * k, z = z0 * k, y = landAt(x, z); a.setXYZ(i, x, y, z); run[i] = i < n ? 0 : run[i - n] + Math.hypot(z - a.getZ(i - n), y - a.getY(i - n)); this.tint(c, x, z, y); col.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a.getX(i) / 7, run[i] / 7);
    const turf = this.soil = canvasTexture(1024, (g, s) => { g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, s, s); for (let i = 0; i < 9000; i++) { const x = rand(0, s), y = rand(0, s), l = rand(8, 26), v = Math.floor(rand(70, 255)), w = rand(-.6, .6); for (const u of x > s - 30 ? [0, -s] : [0]) { g.strokeStyle = `rgba(${v},${v},${v},.34)`; g.lineWidth = rand(1, 2.6); g.beginPath(); g.moveTo(x + u, y); g.quadraticCurveTo(x + u + w * l * .3, y - l * .6, x + u + w * l, y - l); g.stroke(); } } }); turf.wrapS = turf.wrapT = THREE.RepeatWrapping;
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: turf, roughness: .97 })); m.receiveShadow = true; scene.add(m); this.soaks.push(m.material);
  }
  tint(c, x, z, y = landAt(x, z)) { // grass, moss and heather; trodden earth round the board, bare rock on the slopes, mud by the water
    const T = this.T ||= Object.fromEntries(Object.entries({ grass: '#64803b', moss: '#8a9247', bell: '#8a5f86', mud: '#66563a', bog: '#3c4a2c', rock: '#7e7b74', track: '#8f7d5c', bank: '#4d4634' }).map(([k, v]) => [k, new THREE.Color(v)])), r = Math.hypot(x, z), f = noise(x * .13 + 31, z * .13), n = noise(x * .9, z * .9), slope = Math.abs(landAt(x + .5, z) - landAt(x - .5, z)) + Math.abs(landAt(x, z + .5) - landAt(x, z - .5));
    c.copy(T.grass).lerp(T.moss, smooth(noise(x * .3, z * .3 + 9), .4, .7)).lerp(T.bell, smooth(f, .54, .68) * smooth(r, 10, 16) * .8).lerp(T.mud, THREE.MathUtils.clamp(1.12 - r / 12.5 + (n - .5) * .9, 0, .9)).lerp(T.rock, smooth(slope, .55, 1.1) * .8).lerp(T.bog, noise(x * 2.3, z * 2.3) * .34); if (z < -10) c.lerp(T.track, (1 - smooth(Math.abs(x - BX - sin(z * .2) * .4), .7, 1.7)) * .85); return y < WATER + .35 ? c.lerp(T.bank, .8) : c;
  }
  plants() {
    const wet = (x, z, m = 3.6) => Math.abs(z - riverAt(x)) < m, keep = [[16.5, -9.5, 4], [20, -3.2, 3.4], [-18.5, 9.5, 3.4], [-17.8, -5.5, 4.4], [-16, -42, 13], [15, -12, 3], [BX, -24, 4], [-13, 14, 3]], ok = (x, z) => !wet(x, z) && !keep.some(([a, b, d]) => Math.hypot(x - a, z - b) < d) && !(Math.abs(x) < 13.5 && Math.abs(z) < 25), P = [], B = [];
    for (let i = 0; i < 1500 && P.length + B.length < 128; i++) { const a = rand(0, TAU), r = 18 + rand() ** .75 * 32, x = cos(a) * r, z = sin(a) * r, l = noise(x * .1 + 5, z * .1) > .5 ? P : B; if (!ok(x, z) || [...P, ...B].some(s => Math.hypot(s[0] - x, s[1] - z) < 2.1)) continue; if (l === B && B.length > 38) continue; l.push([x, z, l === P ? rand(1.2, 1.9) : rand(1.1, 1.7)]); }
    scatter(this.scene, pine(), P.filter((_, i) => i % 2), .15); scatter(this.scene, pine(1.25), P.filter((_, i) => !(i % 2)), .15); scatter(this.scene, birch(), B, .12);
    // nothing grows where the engines and the watchtowers stand
    const clear = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 9.3, near = (n, lo, hi, s, f) => { const l = []; for (let i = 0; i < n * 9 && l.length < n; i++) { const a = rand(0, TAU), r = lo + rand() ** 1.4 * (hi - lo), x = cos(a) * r, z = sin(a) * r; if (!clear(x, z) || wet(x, z, 2.8) || f && !f(x, z)) continue; l.push([x, z, rand(...s)]); } return l; };
    scatter(this.scene, heather(1), near(460, 9.4, 32, [.8, 1.9], (x, z) => noise(x * .13 + 31, z * .13) > .5 || rand() < .16), .03); scatter(this.scene, heather(0), near(620, 9.4, 28, [.7, 1.6]), .03); scatter(this.scene, thistle(), near(46, 9.4, 16, [.8, 1.3]), .03);
    const boulder = new Kit(); boulder.add('cloth', new THREE.IcosahedronGeometry(.4, 1), '#8d877e', { s: [1.2, .75, 1], paint: (x, y, z, c) => { if (y > .1 && noise(x * 9, z * 9) > .5) c.set('#8f9a5c'); } }); scatter(this.scene, boulder, near(70, 9.8, 32, [.4, 1.7]), .05);
  }
  clutter(k) { // round the board: sharpened stakes against the horse, spears and bundles of arrows stuck in the turf
    const D = 10.4; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let i = 0; i < 7; i++) { const t = i / 6 * Math.PI / 2, x = sx * (D - 1.4 + sin(t) * 1.9), z = sz * (D - 1.4 + cos(t) * 1.9); stake(k, [x, z], 1.05 + (i % 3) * .1, .07, { y: groundAt(x, z) - .1, a: Math.atan2(sx * sin(t), sz * cos(t)), lean: .5 }); }
      const x = sx * (D - 3.4), z = sz * (D + .5), y = groundAt(x, z); for (let i = 0; i < 5; i++) { const a = i * 1.26, X = x + cos(a) * .18, Z = z + sin(a) * .18; if (sz > 0) spear(k, [X, y, Z], [X + cos(a) * .12, y + 1.75, Z + sin(a) * .12], { r: .017, w: .04, tuft: i ? undefined : '#d8433a' }); else arrow(k, [X + .1, y + .55, Z], [X, y, Z + .05]); } }
    for (let i = 0; i < 30; i++) { const a = rand(0, TAU), r = rand(9.4, 14), x = cos(a) * r, z = sin(a) * r, y = groundAt(x, z), w = rand(-.25, .25); arrow(k, [x + w, y + .62, z + (z > 0 ? -.25 : .25)], [x, y - .02, z]); }
  }
  // The Scots stand in their schiltrons; the English in line behind the archers.
  armies() {
    detail(.6); const S = tiny(SCOT, { arms: 'spear' }), S2 = tiny(SCOT, { arms: 'axe', hat: 'nasal', sett: SETT.hunting }), S3 = tiny(SCOT, { arms: 'spear', hat: 'bonnet', hair: '#3a2a20', sett: SETT.rose }), E = tiny(ENG, { arms: 'spear' }), E2 = tiny(ENG, { arms: 'bow', hat: 'hood', shield: false }), E3 = tiny(ENG, { arms: 'sword', hat: 'helm' }), s = [[], [], []], e = [[], [], []]; detail(1);
    for (const cx of [-6, 6]) for (const [R, n] of [[2.9, 22], [2.2, 16], [1.4, 10]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + R; s[(i + Math.round(R)) % 3].push([cx + sin(a) * R + rand(-.05, .05), 18.6 + cos(a) * R * .86, rand(1.05, 1.16), a + rand(-.1, .1)]); }
    for (const cx of [-5.8, 5.8]) for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const x = cx + (i - 5.5) * .66 + (r % 2) * .3; if (Math.abs(x - BX) < .8 && r) continue; e[r === 0 ? 1 : r === 1 ? 0 : i % 4 ? 0 : 2].push([x + rand(-.04, .04), -15.8 - r * .78, rand(1.05, 1.16), rand(-.07, .07)]); }
    [S, S2, S3].forEach((k, i) => scatter(this.scene, k, s[i], .03)); [E, E2, E3].forEach((k, i) => scatter(this.scene, k, e[i], .03));
  }
  // The rest of Edward's army, still coming over the bridge two by two.
  column() { detail(.6); const { geometry, materials } = tiny(ENG, { arms: 'spear' }).build(); detail(1); this.men = new THREE.InstancedMesh(geometry, materials, 26); this.men.frustumCulled = false; this.scene.add(this.men); this.stepOver(0); }
  stepOver(t) { const m = this.m4 ||= new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), z0 = riverAt(BX), N = 13, L = 15; for (let i = 0; i < 26; i++) { const r = i >> 1, u = (r / N + t * .035) % 1, z = z0 - L * .56 + u * L, on = Math.abs(z - z0) < 5.2, y = on ? .06 + .16 * cos((z - z0) / 10.4 * Math.PI) : landAt(BX, z), w = t * 5.2 + r * 1.3 + i, s = Math.min(1, u * 14, (1 - u) * 14) * 1.06 || .001; this.men.setMatrixAt(i, m.compose(V(BX + (i % 2 ? .4 : -.4), y + Math.abs(sin(w)) * .05, z), q.setFromEuler(e.set(0, 0, sin(w) * .05)), V(s, s, s))); } this.men.instanceMatrix.needsUpdate = true; }
  // A piper and a drummer with the Scots, a trumpeter and a drummer with the English.
  players() { this.band = []; for (const [kit, x, z, ry] of [[piper(SCOT), -1.5, 14.7, Math.PI], [drummer(SCOT), 1.4, 14.9, Math.PI + .2], [herald(ENG), -1.6, -14.6, 0], [drummer(ENG), 1.3, -14.8, -.2]]) { const g = figure(kit, 1.2, false); g.position.set(x, landAt(x, z) - .02, z); g.rotation.y = ry; g.userData.side = Math.sign(z); this.scene.add(g); this.band.push(g); } }
  engines() {
    this.warwolves = [[-14.6, -11.6, .5], [13.4, -16.4, -.45]].map(([x, z, ry]) => { const g = figure(trebuchet(ENG), 2.5, false); g.position.set(x, landAt(x, z), z); g.rotation.y = ry; this.scene.add(g); return { g, k: 0 }; });
    this.stones = Array.from({ length: 3 }, () => { const m = fireStone(); m.visible = false; this.scene.add(m); return { m, t: -1 }; });
  }
  loose(e = this.warwolves[Math.floor(rand(0, 2))]) { if (e.k > 0) return; const s = this.stones.find(s => s.t < 0); if (!s) return; e.k = 1e-4; e.stone = s; this.boom?.('creak', .35); }
  storms() { const k = new Kit(); arrow(k, [0, 0, -.32], [0, 0, .32]); const { geometry, materials } = k.build(); this.flight = new THREE.InstancedMesh(geometry, materials, 90); this.flight.frustumCulled = false; this.flight.visible = false; this.scene.add(this.flight); this.air = null; }
  // A sky full of arrows, from one army to the other, high over the heads of the players.
  storm(dir = rand() < .65 ? -1 : 1) { if (this.air) return; this.air = { t: 0, l: Array.from({ length: 90 }, () => { const cx = rand() < .5 ? -5.8 : 5.8, a = V(cx + rand(-3.8, 3.8), 1.6, dir * 15.4), x = cx + rand(-3.6, 3.6), z = -dir * rand(12, 14.6); return { a, b: V(x, landAt(x, z) + .12, z), o: rand(0, .55), h: rand(8, 10) }; }) }; this.flight.visible = true; this.boom?.('volley', dir); }
  beasts() {
    this.cows = [[-13.6, 4.6, .9], [-15.4, 3.0, 2.4], [16.8, 8.6, -1.9]].map(([x, z, ry], i) => { const g = figure(cow(), i === 1 ? .85 : 1.12, false); g.position.set(x, landAt(x, z) - .03, z); g.rotation.y = ry; g.userData.o = i * 2.1; this.scene.add(g); return g; });
    this.flock = [[19.2, 3.6, .4], [20.6, 4.9, 2], [18.4, 5.4, 3.4], [21.4, 2.8, -1], [-20.4, 5, 1], [-21.8, 6.4, 2.6]].map(([x, z, ry], i) => { const g = figure(sheep(), .95, false); g.position.set(x, landAt(x, z) - .02, z); g.rotation.y = ry; g.userData.o = i * 1.7; this.scene.add(g); return g; });
    this.eagles = [0, 1].map(i => { const g = figure(eagle(), 1.5 - i * .3, false); g.userData.o = i * 2.7; this.scene.add(g); return g; });
  }
  squadron(side) { // Fraser's riders, or the knights of the king
    if (this.troops[side]) return this.troops[side]; detail(.35); const kit = side > 0 ? scotsRider(SCOT) : englishKnight(ENG), body = kit.build(''), rig = kit.rig(), limbs = rig.limbs.some(q => q.tag === 'tail') ? rig.limbs : [...rig.limbs, kit.part('tail')], g = new THREE.Group(); detail(1); g.visible = false;
    g.userData.men = Array.from({ length: 7 }, (_, i) => { const h = new THREE.Group(); h.add(new THREE.Mesh(body.geometry, body.materials)); h.userData.limbs = {}; h.userData.o = i * 1.3; h.userData.lag = i * .02 + (i % 2) * .008; h.userData.off = [0, 1.5, -1.5, .4, 1.9, -1.1, .6][i]; for (const l of limbs) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); h.add(m); h.userData.limbs[l.tag] = m; } h.scale.setScalar(1.3); g.add(h); return h; });
    this.scene.add(g); return this.troops[side] = g;
  }
  fire() { this.loose(); } volley(d) { this.storm(d); }
  live(dt, t) {
    this.flash.intensity *= Math.exp(-dt * 7); if (this.calm) { if (!this.once) { this.once = true; this.mistT.value = 3; } return; }
    const m = this.m4, q = new THREE.Quaternion(), X = V(1, 1, 1); this.mistT.value = this.sky.material.uniforms.t.value = this.river.material.uniforms.t.value = this.embers.material.uniforms.t.value = t;
    if ((this.roofPuff -= dt) < 0) { this.roofPuff = .15; this.puff(this.roof, { size: 1.15, alpha: .55, rise: 1.4, life: 6, color: '#6a625f', wide: .4 }); if (rand() < .4) this.burst(this.roof, FLASH, 2, .6, .8); } this.glow.intensity = (17 + sin(t * 11) * 3 + sin(t * 23) * 2) * this.glowK;
    for (const f of this.fires) if ((f.next -= dt) < 0) { f.next = f.big ? .08 : .1; this.burst(f.p, FLASH, f.big ? 2 : 1, f.big ? .42 : .33, -.8); if (rand() < .3) this.puff(f.p, { size: .4, alpha: .3, rise: .9, life: 3, color: '#8b837c' }); }
    if ((this.gust -= dt) < 0) { this.gust = rand(.6, 1.3); const x = rand(-34, 34); this.puff(V(x, WATER + .5, riverAt(x) + rand(-1.5, 1.5)), { size: 3.4, alpha: .2, rise: .12, life: 9, color: '#dfe6ee', wide: 1 }); } // mist off the water
    this.stepOver(t); for (const c of this.cows) { const o = t * .5 + c.userData.o, l = c.userData.l, down = smooth(sin(o * .7), -.1, .4); l.head.rotation.x = .75 * down + sin(t * 5) * .03 * down; l.head.rotation.y = (1 - down) * sin(o * 1.3) * .5; l.tail.rotation.set(0, 0, sin(t * 3 + c.userData.o) * .5 * Math.max(0, sin(o * 2))); } for (const s of this.flock) s.userData.l.head.rotation.x = smooth(sin(t * .45 + s.userData.o), -.2, .3);
    for (const g of this.band) { const l = g.userData.l, on = this.playing === g.userData.side ? 1 : 0, b = t * 7; if (l.bag) { l.bag.scale.setScalar(1 + sin(b * .4) * .06 * (.3 + on)); l.staff.rotation.x = sin(b * 2.7) * .03 * on; l.legR.rotation.x = Math.max(0, sin(b * .5)) * -.3 * on; } else if (l.staff && l.armL && g !== this.band[2]) { l.staff.rotation.x = -Math.max(0, sin(b)) * .6 * on; l.armL.rotation.x = -Math.max(0, -sin(b)) * .6 * on; } else l.staff.rotation.x = -.3 * on; l.head.rotation.y = sin(t * .6 + g.position.x) * .25 * (1 - on * .7); g.position.y = landAt(g.position.x, g.position.z) - .02 + Math.abs(sin(b * .5)) * .04 * on; }
    for (const b of this.eagles) { const o = b.userData.o, a = t * .16 + o, R = 12 + o * 2; b.position.set(cos(a) * R - 6, 9 + sin(t * .3 + o) * 1.2 + o, sin(a) * R * .7 - 29); b.rotation.set(0, -a, -.35); const f = Math.max(0, sin(t * .5 + o)) ** 3 * sin(t * 7) * .55 + .12; b.userData.l.wingL.rotation.z = -f; b.userData.l.wingR.rotation.z = f; }
    for (const e of this.warwolves) { const { g } = e, l = g.userData.l; if (!e.k) { l.arm.rotation.x = .03 + sin(t * 1.7 + g.position.x) * .012; continue; } e.k += dt; const k = e.k; l.arm.rotation.x = sling(k); l.stone.visible = k < .36 || k > 4.2; if (e.stone && k > .36) { const s = e.stone; e.stone = null; s.t = 0; s.a = V(0, 4.1, .4).applyAxisAngle(UP, g.rotation.y).add(g.position); const x = rand(9.8, 13.5) * Math.sign(g.position.x), z = rand(11, 14.5); s.b = V(x, landAt(x, z) + .1, z); this.boom?.('fling', .5); } if (k > 4.4) e.k = 0; }
    for (const s of this.stones) if (s.t >= 0) { s.t += dt / 2.1; s.m.visible = s.t < 1; s.m.position.lerpVectors(s.a, s.b, Math.min(1, s.t)); s.m.position.y += sin(Math.PI * Math.min(1, s.t)) * 8.5; s.m.rotation.set(t * 5, t * 3, 0); if (s.t < 1) { if (rand() < .8) this.puff(s.m.position, { size: .42, alpha: .5, rise: .2, life: 1.5, color: '#5d5550' }); } else { s.t = -1; this.burst(s.b, [...FLASH, ...TURF], 70, 1.5, 5); for (let i = 0; i < 6; i++) this.puff(s.b, { size: .9, alpha: .55, rise: .7, life: 3, color: '#7a6a58', wide: .5 }); this.flash.position.copy(s.b).setY(1.5); this.flash.intensity = 50; this.boom?.('land', .5); } }
    if (this.air) { const A = this.air; A.t += dt / 1.9; let i = 0; for (const f of A.l) { const u = Math.min(1, Math.max(0, A.t - f.o * .35)), p = V(0, 0, 0).lerpVectors(f.a, f.b, u); p.y += sin(Math.PI * u) * f.h; const d = f.b.clone().sub(f.a); d.y += Math.PI * cos(Math.PI * u) * f.h; q.setFromUnitVectors(V(0, 0, 1), d.normalize()); const s = u <= 0 ? .001 : A.t > 3.4 ? Math.max(.001, 1.5 * (4 - A.t) / .6) : 1.5; this.flight.setMatrixAt(i++, m.compose(p, q, X.setScalar(s))); } this.flight.instanceMatrix.needsUpdate = true; if (!A.hit && A.t > 1) { A.hit = true; this.boom?.('rain', .5); } if (A.t > 4) { this.air = null; this.flight.visible = false; } }
    if ((this.nextStorm -= dt) < 0) { this.nextStorm = rand(12, 21); this.storm(); } if ((this.nextStone -= dt) < 0) { this.nextStone = rand(9, 17); this.loose(); }
    if (!this.fly) return; const f = this.fly, R = f.low ? 10.9 : 14.6, g = this.squadron(f.side); f.t += dt / (f.low ? 10 : 12); if (f.t >= 1) { this.fly = null; g.visible = false; return; } g.visible = true;
    for (const h of g.userData.men) {
      const u = f.t * 1.16 - h.userData.lag * (f.low ? 1.6 : 1.2), at = v => { const a = f.a + v * TAU, r = R + h.userData.off * .7; return V(cos(a) * r, 0, sin(a) * r * (f.low ? 1 : .95)); }, p = at(u), k = t * 13 + h.userData.o, up = Math.abs(sin(k / 2)), show = smooth(u, .02, .06) * (1 - smooth(u, .95, 1)); h.visible = show > .01; h.scale.setScalar(1.3 * show || .001);
      p.y = landAt(p.x, p.z) + up * .26; h.position.copy(p); h.lookAt(at(u + .01).setY(p.y)); h.rotateX(-cos(k / 2) * Math.sign(sin(k / 2)) * .14); const l = h.userData.limbs, s = sin(k); l.foreL.rotation.x = -.5 + s * .8; l.foreR.rotation.x = -.35 + sin(k + .7) * .8; l.hindL.rotation.x = .35 - s * .8; l.hindR.rotation.x = .2 - sin(k + .7) * .8; l.tail.rotation.set(-.7, 0, sin(t * 8 + h.userData.o) * .3); if (l.sabre) l.sabre.rotation.x = f.side > 0 ? sin(t * 6 + h.userData.o) * .25 : .85;
      if (h.visible && rand() < .4) this.puff(p.clone().setY(landAt(p.x, p.z) + .1), { size: .4, alpha: .4, rise: .25, life: 1.6, color: '#7c6a52', wide: .2 });
    }
  }
}
// A lump of rock wrapped in burning tow.
export function fireStone() { // a rough boulder, cracked and glowing, with tongues of burning pitch on it
  const k = new Kit(); k.add('cloth', new THREE.IcosahedronGeometry(.17, 2), '#4a342b', { paint: (x, y, z, c) => { if (noise(x * 17 + 4, z * 17 + y * 13) > .6) c.set('#2a1b18'); } });
  for (let i = 0; i < 13; i++) { const v = 1 - (i + .5) / 6.5, q = Math.sqrt(1 - v * v), a = i * 2.4, n = [cos(a) * q, v, sin(a) * q], b = n.map(x => x * .155), e = [n[0] * .27 + sin(i * 5) * .05, n[1] * .27 + cos(i * 3) * .05, n[2] * .27 + sin(i * 7) * .05]; k.tube('glow', '#ff5a12', [b, b.map((x, l) => (x + e[l]) / 2 + sin(i + l) * .012), e], .062, { sides: 6, taper: .1, g: .85 }); if (i % 2) k.ball('glow', '#ffc04a', n.map(x => x * .165), .034, 1, { g: 1 }); }
  return k.mesh(false);
}
