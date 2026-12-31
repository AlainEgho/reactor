// The field below Stirling, September 1297: the Forth and its narrow bridge, the castle on its rock, and two armies looking at each other. And the carved stone table the game is played on.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, rand } from './kit.js';
import { groundAt, noise } from './world.js';
import { WarWorld } from './war-world.js';
import { canvasTexture, crumb } from './board.js';
import { way, soft, LONGWAY } from './drums.js';
import { TUNE } from '../../scots/tunes.js';
import { SCOT, ENG, SETT, cross as CROSS, LIONS, banner, rod, spear, arrow, lion } from '../../scots/dress.js';
import { scotsRider, englishKnight, piper, herald, drummer, clansman, manAtArms } from '../../scots/men.js';
import { tiny, trebuchet, stake } from '../../scots/engines.js';
import { castle, bridge, cottage, fence, menhir, cross, cairn, pavilion, bothy, rack, beacon, cart, barrels, pine, birch, heather, thistle, cow, sheep, eagle } from '../../scots/land.js';

const UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z), FLASH = ['#fff2c0', '#ffb347', '#ff7a2a'], TURF = ['#6b5236', '#7f9a4a', '#4d3a26'], sin = Math.sin, cos = Math.cos, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
// The river runs behind the English; the bridge crosses it at x = 4.
const riverAt = x => -22.5 + 2.2 * sin(x * .11), BX = 4, WATER = -1.05;
export function landAt(x, z) { let y = groundAt(x, z); const d = Math.abs(z - riverAt(x)), road = 1 - smooth(Math.abs(x - BX), 1.2, 3.2); y = lerp(y, -.12, road * smooth(-z, 12, 16) * (1 - smooth(-z, 30, 36))); return lerp(-1.9, y, smooth(d, 2.0, 4.6 - road * 1.4)); }

function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(140, 64, 40), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      varying vec3 d; uniform float t;
      float h(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.), az = atan(v.z, v.x);
        vec3 sun = normalize(vec3(-.70, .20, -.68)); float q = max(dot(v, sun), 0.), side = pow(q, 4.);
        vec3 c = mix(mix(vec3(.42,.52,.63), vec3(1.0,.66,.36), side), vec3(.16,.29,.50), smoothstep(0., .5, y));
        // torn highland clouds, gold where the sun gets through
        vec2 g = v.xz / (y + .2); float cl = fbm(g * 1.05 + vec2(t*.010, t*.003)), thick = smoothstep(.46, .78, cl), rim = smoothstep(.42,.55,cl) * (1. - smoothstep(.55,.74,cl));
        c = mix(c, mix(vec3(.40,.44,.52), vec3(.62,.50,.45), side), thick * .85 * smoothstep(.03,.18,y));
        c += rim * (side * vec3(.70,.42,.18) + vec3(.10,.11,.13)) * smoothstep(.03,.16,y);
        c += vec3(1.,.80,.5) * (smoothstep(.9982,.9990,q) * 1.5 * (1. - thick*.6) + pow(q, 200.) * .5 + pow(q, 18.) * .22);
        // three ranges of hills, each one paler than the last, snow on the furthest
        vec2 r = vec2(cos(az), sin(az));
        for (int i = 0; i < 3; i++) { float k = float(i), f = 3. + k*2.2, top = .155 - k*.043 + (fbm(r*f + k*9.) - .5) * (.17 - k*.03);
          float m = smoothstep(top + .002, top - .002, v.y); vec3 far = mix(vec3(.42,.50,.62), vec3(.20,.28,.27), k*.5); far = mix(far, vec3(.86,.60,.40), side * (.42 - k*.1));
          float lit = fbm(r*f*5. + vec2(v.y*26., k)); far *= .84 + lit*.34; if (i == 0) far = mix(far, vec3(.86,.89,.95), smoothstep(top - .045, top - .012, v.y) * smoothstep(.42,.60,lit)); far = mix(far, vec3(.55,.61,.67) + side*vec3(.22,.08,-.05), smoothstep(top, top - .15, v.y)*.75); c = mix(c, far, m); }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}
function water() {
  const geo = new THREE.PlaneGeometry(120, 13, 60, 6).rotateX(-Math.PI / 2), a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i), WATER, a.getZ(i) * .8 + riverAt(a.getX(i)));
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w; varying float z; void main(){ w = position; vec4 q = modelViewMatrix * vec4(position,1.); z = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec3 w; varying float z; uniform float t; float h(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = w.xz * vec2(.55, 1.7); float a = n(p + vec2(t*.5, 0.)), b = n(p*2.3 - vec2(t*.35, t*.12)), g = smoothstep(.80, .93, n(p*vec2(1.4,3.) + vec2(t*.9, sin(t*.3)))*.6 + b*.5);
        vec3 c = mix(vec3(.05,.13,.17), vec3(.30,.42,.50), a*.6 + b*.35) + g * vec3(.95,.72,.45); c = mix(c, vec3(.42,.49,.56), 1. - exp(-pow(z*.0125, 2.))); gl_FragColor = vec4(c, .94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
}
// The same thing in many places, in four quarters of the field, so that the ones behind the camera cost nothing.
export const scatter = (scene, kit, all, sink = .05, turn = true, land = landAt) => {
  const { geometry, materials } = kit.build(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 4; i++) { const list = all.filter(([x, z]) => (x > 0) + (z > 0) * 2 === i); if (!list.length) continue; const mesh = new THREE.InstancedMesh(geometry, materials, list.length); list.forEach(([x, z, s = 1, ry], j) => mesh.setMatrixAt(j, m.compose(V(x, land(x, z) - sink, z), q.setFromAxisAngle(UP, ry ?? (turn ? rand(0, 6.28) : 0)), V(s, s * (ry === undefined ? rand(.88, 1.14) : 1), s)))); mesh.computeBoundingSphere(); scene.add(mesh); }
};
// A jointed figure standing in the scene.
export function figure(kit, s = 1) { const rig = kit.rig(), g = new THREE.Group(), b = new THREE.Mesh(rig.body.geometry, rig.body.materials); b.castShadow = true; g.add(b); g.userData.l = {}; for (const l of [...rig.limbs, ...(kit.pivots.tail ? [kit.part('tail')] : [])]) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); m.userData.home = l.p; m.castShadow = true; g.add(m); g.userData.l[l.tag] = m; } g.scale.setScalar(s); g.rotation.order = 'YXZ'; return g; }
export const pole = (f, w = .86, h = .56, H = 2.3, tip = '#f0b64c') => { const k = new Kit(); rod(k, 'cloth', '#5b3d26', [0, 0, 0], [0, H, 0], .024, .018, 7); k.ball('metal', tip, [0, H + .03, 0], .045); banner(k, [0, H - h / 2 - .06, 0], w, h, f, 56, 38); return k; };

// ---------- The band: every so often it marches up beside the board, plays its tune and marches off ----------
const SCOTCH = { lead: s => s > 0 ? clansman(SCOT, { arms: 'none', sett: SETT.moray, woad: '' }) : manAtArms(ENG), wind: s => s > 0 ? piper(SCOT) : herald(ENG), drum: s => drummer(s > 0 ? SCOT : ENG), flag: s => pole(s > 0 ? CROSS : LIONS, .8, .54, 1.95), tune: s => TUNE.parade(s) };
export class Band {
  constructor(world, cast = SCOTCH) { this.w = world; this.cast = cast; this.corps = {}; this.wait = 15; this.on = null; }
  troop(side) {
    if (this.corps[side]) return this.corps[side]; const g = new THREE.Group(), C = this.cast, lead = figure(C.lead(side)), wind = C.wind(side), dr = C.drum(side), f = C.flag(side).mesh(false); f.position.set(.25, .02, .16); lead.add(f); lead.userData.flag = f;
    g.userData.men = [lead, figure(wind), figure(dr), figure(wind), figure(dr), figure(wind)]; for (const m of g.userData.men) g.add(m); g.visible = false; this.w.scene.add(g); return this.corps[side] = g;
  }
  start(side, eye) { if (this.on) return; const { az, tall } = eye, x = tall ? sin(az) : -cos(az), z = tall ? cos(az) : sin(az), n = Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)]; this.on = { t: 0, side, n, d: n[0] ? [0, -side] : [side, 0], k: 0, said: 0, beat: 0, tune: this.cast.tune(side), at: 0 }; this.troop(side).visible = true; }
  update(dt, ready, eye) {
    if (!this.on) { if (ready && (this.wait -= dt) < 0) { this.wait = 42 + Math.random() * 22; this.start(Math.random() < .6 ? 1 : -1, eye()); } return; }
    const e = this.on, g = this.troop(e.side), T = e.tune.length, IN = 16, SOLO = Math.max(8, Math.round((T - 30) / 8) * 8), OUT = 18, GAP = 1.0, STRIDE = 12.92 / IN, b = (e.t += dt) / e.tune.beat, moving = b < IN || b >= IN + SOLO, march = b < IN ? b : Math.max(IN, b - SOLO), halt = soft(b - IN) * (1 - soft(b - IN - SOLO + 1)), near = Math.min(1, .3 + .7 * Math.min(b / 9, (IN + SOLO + OUT - b) / 9)), all = e.tune.notes;
    while (e.k < all.length && all[e.k].at <= b) { const q = all[e.k++]; this.w.boom?.('band', { side: e.side, n: q.n, len: q.d * e.tune.beat, v: Math.max(.05, near) }); }
    while (e.beat <= b && b < IN + SOLO + OUT) { const q = e.beat; e.beat += .5; if (q % 4 === 0) this.w.boom?.('drone', { side: e.side, root: e.tune.root, len: 4.15 * e.tune.beat, v: Math.max(.05, near) }); if (q % 1 === 0 || q % 4 === 2.5 || q % 4 === 3.5) this.w.boom?.('tabor', (q % 4 === 0 ? 1 : q % 1 ? .4 : .62) * Math.max(.05, near)); }
    if (e.said < 1 && b >= IN) { e.said = 1; this.w.order?.('present', e.side); } if (e.said < 2 && b >= IN + SOLO) { e.said = 2; this.w.order?.('march', e.side); }
    const step = sin(b * Math.PI), inA = Math.atan2(-e.n[0], -e.n[1]), alongA = Math.atan2(e.d[0], e.d[1]), turn = Math.atan2(sin(alongA - inA), cos(alongA - inA)) / (Math.PI / 2);
    g.userData.men.forEach((m, i) => {
      const s = march * STRIDE - i * GAP; m.visible = s > 0 && s < LONGWAY; if (!m.visible) return; const p = way(s), x = e.n[0] * p.n + e.d[0] * p.d, z = e.n[1] * p.n + e.d[1] * p.d;
      m.position.set(x, groundAt(x, z) - .02 + (moving ? Math.abs(step) * .035 : 0), z); m.rotation.set(0, inA + turn * p.a * (1 - halt), moving ? step * .025 : 0); m.scale.setScalar(1.12 * soft(s * 1.2) * soft((LONGWAY - s) * 1.2) || .001);
      const l = m.userData.l, w = moving ? step * .55 : 0; l.legL.rotation.x = -w; l.legR.rotation.x = w; l.head.rotation.y = moving ? 0 : sin(b * .8 + i) * .12;
      if (!i) { l.armL.rotation.x = moving ? step * .45 : 0; m.userData.flag.rotation.x = .04 + Math.abs(step) * .04; }
      else if (i % 2 === 0) { const h = b * 2 % 2; l.staff.rotation.x = -Math.max(0, sin((h + .5) * Math.PI)) * .55; l.armL.rotation.x = -Math.max(0, -sin((h + .5) * Math.PI)) * .55; }
      else if (l.bag) { l.bag.scale.setScalar(1 + sin(b * 2.4) * .08); l.staff.rotation.x = sin(b * 19) * .03; l.head.rotation.z = sin(b * 1.57) * .05; } else l.staff.rotation.x = moving ? -.1 : -.25 - Math.abs(sin(b * .8)) * .06;
    });
    if (b > IN + SOLO + OUT) { g.visible = false; this.on = null; }
  }
}

export class ScotsWorld extends WarWorld {
  build(scene) {
    this.fog = new THREE.FogExp2('#7f8f9f', .0125); this.sky = sky(); scene.add(this.sky);
    scene.add(new THREE.HemisphereLight('#d9e6fa', '#6f7440', .85));
    const key = this.key = new THREE.SpotLight('#ffe6bd', 4.3, 0, .43, .75, 0); key.position.set(13, 13.5, 3.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.camera.near = 8; key.shadow.camera.far = 36;
    const low = new THREE.DirectionalLight('#ffbf80', 1.0); low.position.set(-10, 6, -10); scene.add(key, low);
    this.land(scene); this.river = water(); scene.add(this.river); this.plants(); this.armies(); this.fires = []; this.live1 = [];
    const still = (kit, x, z, s = 1, ry = 0, sink = .06, y) => { const m = kit.mesh(); m.castShadow = false; m.position.set(x, (y ?? landAt(x, z)) - sink, z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); return m; };
    still(castle(), -16, -39, 1.05, .55, 1.2); still(bridge(10.4, 1.7, 2.1), BX, riverAt(BX), 1, 0, 0, .02);
    // a burning hamlet, and what its people left behind
    still(cottage({ burnt: true }), 14.5, -9.5, 1.45, -.7, .1); still(cottage({}), 18.2, -3.2, 1.4, -1.2, .1); still(cottage({ w: 2.8 }), -17.5, 9.5, 1.35, 1.1, .1); still(fence(9), 15.6, -5.2, 1.3, 1.2); still(fence(6), -15.4, 6.4, 1.3, -.6); still(cart(), 12.6, -5.4, 1.15, 2.2); still(barrels(), 13.4, -12.3, 1, .4);
    this.roof = V(14.9, landAt(14.5, -9.5) + 2.9, -9.2); this.roofPuff = 0; const glow = this.glow = new THREE.PointLight('#ff8a3a', 20, 13, 1.8); glow.position.set(13.4, 2.6, -7.2); scene.add(glow);
    // stones older than either king
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, x = -16.5 + sin(a) * 3.1, z = -5.5 + cos(a) * 3.1; if (i !== 4) still(menhir(1.5 + (i * 7 % 5) * .22, .55 + (i % 3) * .1), x, z, 1.25, a + .2, .15); } still(cross(), -11.2, -1.4, 1.15, 1.25); still(cairn(CROSS), 11.6, 6.2, 1.15, -.5);
    for (const [x, z, ry, a, b] of [[-8.5, -18.2, .4, '#f4ecd8', '#cb2430'], [-4.6, -18.6, .2, '#ffd04f', '#2f5fb4'], [9.4, -17.4, -.4, '#f4ecd8', '#cb2430']]) still(pavilion(ENG, a, b), x, z, 1.35, ry);
    for (const [x, z, ry, s] of [[-7.4, 19.4, 2.2, SETT.hunting], [-3.4, 20.6, 1.9, SETT.wallace], [1.4, 21, 1.2, SETT.brown], [5.6, 19.8, .9, SETT.rose]]) still(bothy(s), x, z, 1.35, ry);
    still(rack(SCOT), -9.6, 9.4, 1, .75); still(rack(ENG), 9.4, -9.6, 1, .75 + Math.PI); const near = new Kit(); this.clutter(near); const nm = near.mesh(); nm.castShadow = false; scene.add(nm);
    for (const [x, z] of [[-10.4, 11.4], [10.6, 12.4]]) { still(beacon(2.3), x, z, 1.1); this.fires.push({ p: V(x, landAt(x, z) + 2.85, z), next: 0, big: true }); } this.camp(-3.5, 13); this.camp(3.6, -13);
    for (const [x, z, f] of [[0, 14.9, CROSS], [0, -14.9, LIONS], [-9.6, -9.8, LIONS]]) still(pole(f), x, z, 2, z > 0 ? -.35 : .3);
    this.engines(); this.beasts(); this.storms(); this.column(); this.troops = {}; this.makeEmbers(); this.drums = new Band(this); this.flash = new THREE.PointLight('#ffb45a', 0, 16, 1.7); scene.add(this.flash); this.battery = []; this.nextStorm = 6; this.nextStone = 4; this.gust = 0;
  }
  land(scene) {
    const geo = new THREE.PlaneGeometry(130, 130, 220, 220).rotateX(-Math.PI / 2), a = geo.attributes.position, col = new Float32Array(a.count * 3), run = new Float32Array(a.count), c = new THREE.Color(), C = q => new THREE.Color(q), grass = C('#64803b'), moss = C('#8a9247'), bell = C('#8a5f86'), mud = C('#66563a'), bog = C('#3c4a2c'), rock = C('#7e7b74'), track = C('#8f7d5c');
    for (let i = 0; i < a.count; i++) {
      const x0 = a.getX(i), z0 = a.getZ(i), k = .35 + .65 * Math.max(Math.abs(x0), Math.abs(z0)) / 65, x = x0 * k, z = z0 * k, r = Math.hypot(x, z), y = landAt(x, z); a.setXYZ(i, x, y, z); run[i] = i < 221 ? 0 : run[i - 221] + Math.hypot(z - a.getZ(i - 221), y - a.getY(i - 221)); const f = noise(x * .13 + 31, z * .13), n = noise(x * .9, z * .9), slope = Math.abs(landAt(x + .5, z) - landAt(x - .5, z)) + Math.abs(landAt(x, z + .5) - landAt(x, z - .5));
      c.copy(grass).lerp(moss, smooth(noise(x * .3, z * .3 + 9), .4, .7)).lerp(bell, smooth(f, .54, .68) * smooth(r, 9, 15) * .8).lerp(mud, THREE.MathUtils.clamp(1.12 - r / 11 + (n - .5) * .9, 0, .9)).lerp(rock, smooth(slope, .55, 1.1) * .8).lerp(bog, noise(x * 2.3, z * 2.3) * .34); const road = Math.abs(x - BX - sin(z * .2) * .4); if (z < -9) c.lerp(track, (1 - smooth(road, .7, 1.7)) * .85); if (y < WATER + .35) c.lerp(C('#4d4634'), .8); col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a.getX(i) / 7, run[i] / 7);
    const turf = canvasTexture(1024, (g, s) => { g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, s, s); for (let i = 0; i < 9000; i++) { const x = rand(0, s), y = rand(0, s), l = rand(8, 26), v = Math.floor(rand(70, 255)), w = rand(-.6, .6); for (const u of x > s - 30 ? [0, -s] : [0]) { g.strokeStyle = `rgba(${v},${v},${v},.34)`; g.lineWidth = rand(1, 2.6); g.beginPath(); g.moveTo(x + u, y); g.quadraticCurveTo(x + u + w * l * .3, y - l * .6, x + u + w * l, y - l); g.stroke(); } } }); turf.wrapS = turf.wrapT = THREE.RepeatWrapping;
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: turf, roughness: .97 })); m.receiveShadow = true; scene.add(m);
  }
  plants() {
    const wet = (x, z, m = 3.6) => Math.abs(z - riverAt(x)) < m, keep = [[14.5, -9.5, 4], [18.2, -3.2, 3.4], [-17.5, 9.5, 3.4], [-16.5, -5.5, 4.4], [-16, -39, 13], [13.6, -12, 3], [BX, -22, 4], [-13, 14, 3]], ok = (x, z) => !wet(x, z) && !keep.some(([a, b, d]) => Math.hypot(x - a, z - b) < d) && !(Math.abs(x) < 13 && Math.abs(z) < 23), P = [], B = [];
    for (let i = 0; i < 1400 && P.length + B.length < 128; i++) { const a = rand(0, 6.283), r = 17 + rand() ** .75 * 30, x = cos(a) * r, z = sin(a) * r, l = noise(x * .1 + 5, z * .1) > .5 ? P : B; if (!ok(x, z) || [...P, ...B].some(s => Math.hypot(s[0] - x, s[1] - z) < 2.1)) continue; if (l === B && B.length > 38) continue; l.push([x, z, l === P ? rand(1.2, 1.9) : rand(1.1, 1.7)]); }
    scatter(this.scene, pine(), P.filter((_, i) => i % 2), .15); scatter(this.scene, pine(1.25), P.filter((_, i) => !(i % 2)), .15); scatter(this.scene, birch(), B, .12);
    const lane = (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); return m > 8.1 || m < 6.5; }; const near = (n, lo, hi, s, f) => { const l = []; for (let i = 0; i < n * 9 && l.length < n; i++) { const a = rand(0, 6.283), r = lo + rand() ** 1.4 * (hi - lo), x = cos(a) * r, z = sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 6.1 || wet(x, z, 2.8) || f && !f(x, z)) continue; l.push([x, z, rand(...s)]); } return l; };
    scatter(this.scene, heather(1), near(520, 7, 30, [.8, 1.9], (x, z) => lane(x, z) && (noise(x * .13 + 31, z * .13) > .5 || rand() < .16)), .03); scatter(this.scene, heather(0), near(760, 6.4, 26, [.7, 1.6], (x, z) => lane(x, z) || rand() < .12), .03); scatter(this.scene, thistle(), near(46, 7, 15, [.8, 1.3], lane), .03);
    const boulder = new Kit(); boulder.add('cloth', new THREE.IcosahedronGeometry(.4, 1), '#8d877e', { s: [1.2, .75, 1], paint: (x, y, z, c) => { if (y > .1 && noise(x * 9, z * 9) > .5) c.set('#8f9a5c'); } }); scatter(this.scene, boulder, near(70, 7.5, 30, [.4, 1.7]), .05);
  }
  clutter(k) { // round the board: sharpened stakes against the horse, targes and shields, bundles of arrows stuck in the turf
    const D = 8.3; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let i = 0; i < 7; i++) { const t = i / 6 * Math.PI / 2, x = sx * (D - 1.4 + sin(t) * 1.9), z = sz * (D - 1.4 + cos(t) * 1.9), y = groundAt(x, z); stake(k, [x, z], 1.05 + (i % 3) * .1, .07, { y: y - .1, a: Math.atan2(sx * sin(t), sz * cos(t)), lean: .5 }); }
      const c = sz > 0 ? SCOT : ENG, x = sx * (D - 2.3), z = sz * (D + .7), y = groundAt(x, z); for (let i = 0; i < 5; i++) { const a = i * 1.26, X = x + cos(a) * .18, Z = z + sin(a) * .18; if (sz > 0) spear(k, [X, y, Z], [X + cos(a) * .12, y + 1.75, Z + sin(a) * .12], { r: .017, w: .04, tuft: i ? undefined : '#d8433a' }); else arrow(k, [X + .1, y + .55, Z], [X, y + .0, Z + .05]); } void c; }
    for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), r = rand(7.2, 12), x = cos(a) * r, z = sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 6.6) continue; const y = groundAt(x, z), w = rand(-.25, .25); arrow(k, [x + w, y + .62, z + (z > 0 ? -.25 : .25)], [x, y - .02, z]); }
  }
  // The Scots stand in their schiltrons; the English in line behind the archers.
  armies() {
    const S = tiny(SCOT, { arms: 'spear' }), S2 = tiny(SCOT, { arms: 'axe', hat: 'nasal', sett: SETT.hunting }), S3 = tiny(SCOT, { arms: 'spear', hat: 'bonnet', hair: '#3a2a20', sett: SETT.rose }), E = tiny(ENG, { arms: 'spear' }), E2 = tiny(ENG, { arms: 'bow', hat: 'hood', shield: false }), E3 = tiny(ENG, { arms: 'sword', hat: 'helm' }), lists = [[], [], []], e = [[], [], []];
    for (const cx of [-6, 6]) for (const [R, n] of [[2.9, 22], [2.2, 16], [1.4, 10]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R; lists[(i + Math.round(R)) % 3].push([cx + sin(a) * R + rand(-.05, .05), 17.6 + cos(a) * R * .86, rand(1.0, 1.1), a + rand(-.1, .1)]); }
    for (const cx of [-5.8, 5.8]) for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const x = cx + (i - 5.5) * .66 + (r % 2) * .3; if (Math.abs(x - BX) < .8 && r) continue; e[r === 0 ? 1 : r === 1 ? 0 : i % 4 ? 0 : 2].push([x + rand(-.04, .04), -14.6 - r * .78, rand(1.0, 1.1), rand(-.07, .07)]); }
    const put = (k, l) => scatter(this.scene, k, l, .03); [S, S2, S3].forEach((k, i) => put(k, lists[i])); [E, E2, E3].forEach((k, i) => put(k, e[i]));
  }
  // The rest of Edward's army, still coming over the bridge two by two.
  column() { const { geometry, materials } = tiny(ENG, { arms: 'spear' }).build(); this.men = new THREE.InstancedMesh(geometry, materials, 26); this.men.frustumCulled = false; this.scene.add(this.men); this.stepOver(0); }
  stepOver(t) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), z0 = riverAt(BX), N = 13, L = 17; for (let i = 0; i < 26; i++) { const r = i >> 1, u = (r / N + t * .035) % 1, z = z0 - L * .5 + u * L, on = Math.abs(z - z0) < 5.2, y = on ? .06 + .16 * cos((z - z0) / 10.4 * Math.PI) : landAt(BX, z), w = t * 5.2 + r * 1.3 + i, s = Math.min(1, u * 14, (1 - u) * 14) * 1.02 || .001; this.men.setMatrixAt(i, m.compose(V(BX + (i % 2 ? .4 : -.4), y + Math.abs(sin(w)) * .05, z), q.setFromEuler(e.set(0, 0, sin(w) * .05)), V(s, s, s))); } this.men.instanceMatrix.needsUpdate = true; }
  engines() { this.warwolves = [[-13.2, -10.8, .5], [12.8, -14.6, -.45]].map(([x, z, ry]) => { const g = figure(trebuchet(ENG), 2.5); g.position.set(x, landAt(x, z), z); g.rotation.y = ry; this.scene.add(g); return { g, k: 0 }; }); this.stones = Array.from({ length: 3 }, () => { const k = new Kit(); for (let i = 0; i < 16; i++) { const v = 1 - (i + .5) / 8, q = Math.sqrt(1 - v * v); k.ball('glow', ['#ff4a10', '#ff8a24', '#e8330c', '#ffb13c'][i % 4], [cos(i * 2.4) * q * .13, v * .13, sin(i * 2.4) * q * .13], .1 + (i % 3) * .02, 1, { g: .75 }); } const m = k.mesh(false); m.visible = false; this.scene.add(m); return { m, t: -1 }; }); }
  loose(e = this.warwolves[Math.floor(rand(0, 2))]) { if (e.k > 0) return; const s = this.stones.find(s => s.t < 0); if (!s) return; e.k = 1e-4; e.stone = s; this.boom?.('far', .5); }
  storms() { const k = new Kit(); arrow(k, [0, 0, -.32], [0, 0, .32]); const { geometry, materials } = k.build(); this.flight = new THREE.InstancedMesh(geometry, materials, 90); this.flight.frustumCulled = false; this.flight.visible = false; this.scene.add(this.flight); this.air = null; }
  // A sky full of arrows, from one army to the other, over the heads of the players.
  storm(dir = rand() < .65 ? -1 : 1) { if (this.air) return; this.air = { t: 0, l: Array.from({ length: 90 }, () => { const cx = rand() < .5 ? -5.8 : 5.8, a = V(cx + rand(-3.8, 3.8), 1.6, dir * 14.4), x = cx + rand(-3.6, 3.6), z = -dir * rand(11, 13.6); return { a, b: V(x, landAt(x, z) + .12, z), o: rand(0, .55), h: rand(7.5, 9.5) }; }) }; this.flight.visible = true; this.boom?.('volley', dir); }
  command(side) { if (side > 0) { this.boom?.('roar', 1); this.storm(1); } else { this.boom?.('trumpet', -1); this.loose(this.warwolves[0].k ? this.warwolves[1] : this.warwolves[0]); } }
  beasts() {
    this.cows = [[-12.4, 4.6, .9], [-14.2, 3.0, 2.4], [15.4, 8.6, -1.9]].map(([x, z, ry], i) => { const g = figure(cow(), i === 1 ? .85 : 1.12); g.position.set(x, landAt(x, z) - .03, z); g.rotation.y = ry; g.userData.o = i * 2.1; this.scene.add(g); return g; });
    this.flock = [[17.4, 3.6, .4], [18.9, 4.9, 2], [16.8, 5.4, 3.4], [19.6, 2.8, -1], [-19.4, 5, 1], [-20.8, 6.4, 2.6]].map(([x, z, ry], i) => { const g = figure(sheep(), .95); g.position.set(x, landAt(x, z) - .02, z); g.rotation.y = ry; g.userData.o = i * 1.7; this.scene.add(g); return g; });
    this.birds = [0, 1].map(i => { const g = figure(eagle(), 1.5 - i * .3); g.userData.o = i * 2.7; this.scene.add(g); return g; });
  }
  mount(side) { return side > 0 ? scotsRider(SCOT) : englishKnight(ENG); }
  fire() { this.loose(); } volley(d) { this.storm(d); }
  live(dt, t) {
    this.flash.intensity *= Math.exp(-dt * 7); if (this.calm) return; const S = this.sky.material.uniforms.t, m = new THREE.Matrix4(), q = new THREE.Quaternion(), X = V(1, 1, 1); S.value = this.river.material.uniforms.t.value = this.embers.material.uniforms.t.value = t;
    if ((this.roofPuff -= dt) < 0) { this.roofPuff = .15; this.puff(this.roof, { size: 1.15, alpha: .55, rise: 1.4, life: 6, color: '#6a625f', wide: .4 }); if (rand() < .4) this.burst(this.roof, FLASH, 2, .6, .8); } this.glow.intensity = 17 + sin(t * 11) * 3 + sin(t * 23) * 2;
    for (const f of this.fires) if ((f.next -= dt) < 0) { f.next = f.big ? .08 : .1; this.burst(f.p, FLASH, f.big ? 2 : 1, f.big ? .42 : .33, -.8); if (rand() < .3) this.puff(f.p, { size: .4, alpha: .3, rise: .9, life: 3, color: '#8b837c' }); }
    if ((this.gust -= dt) < 0) { this.gust = rand(.6, 1.3); const x = rand(-34, 34); this.puff(V(x, WATER + .5, riverAt(x) + rand(-1.5, 1.5)), { size: 3.4, alpha: .2, rise: .12, life: 9, color: '#dfe6ee', wide: 1 }); } // mist off the water
    this.stepOver(t); for (const c of this.cows) { const o = t * .5 + c.userData.o, l = c.userData.l, down = smooth(sin(o * .7), -.1, .4); l.head.rotation.x = .75 * down + sin(t * 5) * .03 * down; l.head.rotation.y = (1 - down) * sin(o * 1.3) * .5; l.tail.rotation.set(0, 0, sin(t * 3 + c.userData.o) * .5 * Math.max(0, sin(o * 2))); } for (const s of this.flock) { const o = t * .45 + s.userData.o; s.userData.l.head.rotation.x = 1.0 * smooth(sin(o), -.2, .3); }
    for (const b of this.birds) { const o = b.userData.o, a = t * .16 + o, R = 11 + o * 2; b.position.set(cos(a) * R - 6, 8.5 + sin(t * .3 + o) * 1.2 + o, sin(a) * R * .7 - 27); b.rotation.set(0, -a, -.35); const f = Math.max(0, sin(t * .5 + o)) ** 3 * sin(t * 7) * .55 + .12; b.userData.l.wingL.rotation.z = -f; b.userData.l.wingR.rotation.z = f; }
    for (const e of this.warwolves) { const { g } = e, l = g.userData.l; if (!e.k) { l.arm.rotation.x = .03 + sin(t * 1.7 + g.position.x) * .012; continue; } e.k += dt; const k = e.k; l.arm.rotation.x = k < .42 ? (k / .42) ** 2 * 2.45 : 2.45 * Math.max(0, 1 - (k - .8) / 3.2) + (k < 1.5 ? sin((k - .42) * 9) * .2 * Math.max(0, 1.5 - k) : 0); l.stone.visible = k < .36 || k > 4.2; if (e.stone && k > .36) { const s = e.stone; e.stone = null; s.t = 0; s.a = V(0, 4.1, .4).applyAxisAngle(UP, g.rotation.y).add(g.position); const x = rand(8.6, 12.5) * Math.sign(g.position.x); s.b = V(x, 0, rand(10.5, 14)); s.b.y = landAt(s.b.x, s.b.z) + .1; this.boom?.('fling', .5); } if (k > 4.4) e.k = 0; }
    for (const s of this.stones) if (s.t >= 0) { s.t += dt / 2.1; s.m.visible = s.t < 1; s.m.position.lerpVectors(s.a, s.b, Math.min(1, s.t)); s.m.position.y += sin(Math.PI * Math.min(1, s.t)) * 8.5; s.m.rotation.set(t * 5, t * 3, 0); if (s.t < 1) { if (rand() < .8) this.puff(s.m.position, { size: .42, alpha: .5, rise: .2, life: 1.5, color: '#5d5550' }); } else { s.t = -1; this.burst(s.b, [...FLASH, ...TURF], 70, 1.5, 5); for (let i = 0; i < 6; i++) this.puff(s.b, { size: .9, alpha: .55, rise: .7, life: 3, color: '#7a6a58', wide: .5 }); this.flash.position.copy(s.b).setY(1.5); this.flash.intensity = 50; this.boom?.('land', .5); } }
    if (this.air) { const A = this.air; A.t += dt / 1.9; let i = 0; for (const f of A.l) { const u = Math.min(1, Math.max(0, A.t * 1.0 - f.o * .35)), p = V(0, 0, 0).lerpVectors(f.a, f.b, u); p.y += sin(Math.PI * u) * f.h; const d = f.b.clone().sub(f.a); d.y += Math.PI * cos(Math.PI * u) * f.h; q.setFromUnitVectors(V(0, 0, 1), d.normalize()); const s = u <= 0 ? .001 : A.t > 3.4 ? Math.max(.001, 1.5 * (4 - A.t) / .6) : 1.5; this.flight.setMatrixAt(i++, m.compose(p, q, X.setScalar(s))); } this.flight.instanceMatrix.needsUpdate = true; if (!A.hit && A.t > 1) { A.hit = true; this.boom?.('rain', .5); } if (A.t > 4) { this.air = null; this.flight.visible = false; } }
    if ((this.nextStorm -= dt) < 0) { this.nextStorm = rand(11, 19); this.storm(); } if ((this.nextStone -= dt) < 0) { this.nextStone = rand(8, 15); this.loose(); }
    this.drums.update(dt, !this.fly, () => this.eye?.() || { az: 0 }); this.gallop(dt, t);
  }
}

// ---------- The board: slabs of red and grey stone, with knotwork cut all round ----------
function weaveKnot(g, x0, x1, y, w, cells) { // a plait of three strands, over and under
  const L = (x1 - x0) / cells, S = 14, strand = (o, n) => { const P = []; for (let i = n * S; i <= (n + 1) * S; i++) { const t = i / S; P.push([x0 + t * L, y + sin((t / 1.5 + o / 3) * Math.PI * 2) * w * .32]); } return P; }, draw = (P, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); };
  g.lineCap = 'butt'; for (let n = 0; n < cells; n++) for (const o of [n % 3, (n + 1) % 3, (n + 2) % 3]) { const P = strand(o, n); draw(P, w * .30, '#241c12'); draw(P, w * .205, '#d9b45a'); draw(P, w * .07, '#fff0bd'); }
}
export function makeStoneBoard() {
  const group = new THREE.Group(), stone = canvasTexture(512, (g, s) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { const v = Math.floor(rand(60, 255)); g.fillStyle = `rgba(${v},${v},${v},${rand(.1, .4)})`; g.beginPath(); g.ellipse(rand(0, s), rand(0, s), rand(.6, 5), rand(.5, 2.4), rand(0, 3), 0, 7); g.fill(); } for (let i = 0; i < 26; i++) { let x = rand(0, s), y = rand(0, s); g.strokeStyle = `rgba(40,34,30,${rand(.12, .3)})`; g.lineWidth = rand(.6, 1.8); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) g.lineTo(x += rand(-22, 22), y += rand(-22, 22)); g.stroke(); } }), bump = canvasTexture(512, crumb(40, 170, 7000), false);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(10.5, .72, 10.5, 4, .09), new THREE.MeshStandardMaterial({ color: '#5b554d', map: stone, bumpMap: bump, bumpScale: 2, roughness: .92 })); slab.position.y = -.44; slab.castShadow = slab.receiveShadow = true; group.add(slab);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(8.2, .08, 8.2), new THREE.MeshStandardMaterial({ color: '#2b2a20', roughness: 1 })); bed.position.y = -.075; bed.receiveShadow = true; group.add(bed);
  const tile = new RoundedBoxGeometry(.972, .12, .972, 3, .03), m = new THREE.Matrix4(); for (const light of [true, false]) { const mesh = new THREE.InstancedMesh(tile, new THREE.MeshStandardMaterial({ color: light ? '#c9bda3' : '#6e4438', map: stone, bumpMap: bump, bumpScale: 1.5, roughness: .84 }), 32); let i = 0; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (((r + f) & 1) === (light ? 1 : 0)) { mesh.setMatrixAt(i, m.makeRotationY(Math.floor(rand(0, 4)) * Math.PI / 2).setPosition(f - 3.5, -.06 + rand(-.004, .001), 3.5 - r)); mesh.setColorAt(i++, new THREE.Color().setScalar(rand(.86, 1.08))); } mesh.receiveShadow = true; group.add(mesh); }
  // carvings in the dark squares: a thistle for the Scots, a lion for the English, a knot between them
  const U = 256, cut = canvasTexture(2048, g => { const ink = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; }; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (!((r + f) & 1)) { g.save(); g.translate((f + .5) * U, (7.5 - r) * U); if (r > 3) g.rotate(Math.PI); for (const [c, w, o] of [['rgba(20,8,6,.5)', 9, 2], ['rgba(232,176,120,.36)', 5, 0]]) { ink(c, w); g.save(); g.translate(0, o);
      if (r === 0 || r === 2) { g.beginPath(); g.moveTo(0, 74); g.lineTo(0, 6); g.moveTo(0, 50); g.quadraticCurveTo(-40, 44, -52, 10); g.moveTo(0, 50); g.quadraticCurveTo(40, 44, 52, 10); g.moveTo(-24, 0); g.bezierCurveTo(-30, -34, 30, -34, 24, 0); g.bezierCurveTo(16, 16, -16, 16, -24, 0); for (let i = -3; i < 4; i++) { g.moveTo(i * 6, -22); g.lineTo(i * 13, -66 + Math.abs(i) * 5); } g.stroke(); }
      else if (r === 5 || r === 7) { g.fillStyle = c; g.beginPath(); for (let y = -44; y < 44; y += 3) for (let x = -74; x < 74; x += 3) if (lion(x / 74, -y / 74)) g.rect(x, y, 3.2, 3.2); g.fill(); }
      else { for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(58, -14, 66, -70, 14, -66); g.bezierCurveTo(-24, -62, -14, -20, 0, 0); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); } g.restore(); } g.restore(); } });
  const marks = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: cut, transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1 })); marks.rotation.x = -Math.PI / 2; marks.position.y = .0012; marks.receiveShadow = true; group.add(marks);
  // bronze corners with a boss, moss creeping up the edge
  const k = new Kit(), br = '#b98a3e'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, put = (x, y, z) => [cos(a) * x + sin(a) * z, y, -sin(a) * x + cos(a) * z]; k.box('metal', br, put(0, -.045, 4.14), [8.34, .07, .06], .02, { r: [0, a, 0] }); k.cyl('metal', br, put(4.62, -.065, 4.62), .34, .37, .05, { seg: 28 }); k.ring('metal', '#e8c36a', put(4.62, -.04, 4.62), .27, .022); k.ball('glaze', i % 2 ? '#b3202c' : '#2b62c4', put(4.62, -.04, 4.62), .12, [1, .6, 1]); for (let j = 0; j < 8; j++) { const q = j / 8 * 6.283; k.ball('metal', '#e8c36a', put(4.62 + cos(q) * .2, -.04, 4.62 + sin(q) * .2), .024); } for (let j = 0; j < 22; j++) k.lumps('cloth', ['#6f8a4a', '#87984e', '#5c7540'][j % 3], [[...put(rand(-5.1, 5.1), rand(-.72, -.2), 5.25), rand(.05, .16), [1.3, .7, .5]]]); } const kn = k.mesh(); group.add(kn);
  const L = 2048, W = L / 10.4, labels = canvasTexture(L, g => { for (let i = 0; i < 4; i++) { g.save(); g.translate(L / 2, L / 2); g.rotate(i * Math.PI / 2); weaveKnot(g, -4.12 * W, 4.12 * W, 4.97 * W, .3 * W, 39); g.restore(); }
    g.fillStyle = '#f3dfa8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${W * .36}px "Uncial Antiqua", serif`; g.shadowColor = 'rgba(10,6,2,.9)'; g.shadowBlur = 5; g.shadowOffsetY = 2; for (const turn of [0, 1]) { g.save(); g.translate(L / 2, L / 2); g.rotate(turn * Math.PI); for (let i = 0; i < 8; i++) { const x = (i - 3.5) * W, n = turn ? 7 - i : i; g.fillText('abcdefgh'[n], x, 4.49 * W); g.fillText(String(n + 1), -4.5 * W, -x); } g.restore(); } });
  const text = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4), new THREE.MeshStandardMaterial({ map: labels, transparent: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2 })); text.rotation.x = -Math.PI / 2; text.position.y = -.074; text.receiveShadow = true; group.add(text);
  return group;
}
