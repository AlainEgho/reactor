// Jormungandr, the serpent that lies round the whole world: here it swims round the island and sometimes rears up to look at the game.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { canvasTexture } from './board.js';

const RINGS = 170, SIDES = 14, LEN = 44, NECK = 9.5, smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const SPRAY = ['#e9fbff', '#bfe9f2', '#8fc8d8'];

function scales() {
  return canvasTexture(512, (g, s) => {
    g.fillStyle = '#123a35'; g.fillRect(0, 0, s, s); const n = 16, u = s / n;
    // u runs round the body: the belly is in the middle, the back at the edges
    for (let row = -1; row <= n * 2; row++) for (let i = -1; i <= n; i++) {
      const x = (i + (row % 2 ? .5 : 0)) * u + u / 2, y = row * u / 2, back = Math.abs(x / s - .5) * 2, q = g.createRadialGradient(x, y - u * .1, 1, x, y, u * .62);
      const band = Math.sin(y / s * 6.283 * 2) > .35 && back > .45; q.addColorStop(0, band ? '#d9a441' : back > .3 ? '#3fae92' : '#8fd0b0'); q.addColorStop(.75, band ? '#8a5c1f' : '#1f6b5e'); q.addColorStop(1, '#0b2422'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y - u * .52); g.quadraticCurveTo(x + u * .56, y - u * .1, x, y + u * .56); g.quadraticCurveTo(x - u * .56, y - u * .1, x, y - u * .52); g.fill();
    }
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#e3d9a6' : '#cbbd84'; g.beginPath(); g.roundRect(s * .39, i * u + 2, s * .22, u - 4, 8); g.fill(); }
  });
}
function headKit() {
  const k = new Kit(), skin = '#2f8f7a', dark = '#17493f', pale = '#d9cf9b', bone = '#efe6c4', gold = '#d9a441';
  k.ball('glaze', skin, [0, .06, .1], .52, [1, .72, 1.15]); k.tube('glaze', skin, [[0, .1, .4], [0, .06, .85], [0, .0, 1.3]], .36, { taper: .62, sides: 16 }); k.ball('glaze', skin, [0, .02, 1.32], .235, [1.1, .72, .9]);
  k.tube('glaze', dark, [[0, .42, -.3], [0, .42, .3], [0, .3, .8], [0, .15, 1.35]], .1, { taper: .5, sides: 8 }); for (let i = 0; i < 6; i++) k.add('cloth', new THREE.ConeGeometry(.055, .24 - i * .02, 5), gold, { p: [0, .52 - i * .055, -.2 + i * .24], r: [-.7, 0, 0] });
  for (const s of [-1, 1]) {
    k.tube('glaze', dark, [[s * .16, .32, .78], [s * .36, .36, .5], [s * .45, .24, .2]], .085, { taper: .6, sides: 8 }); k.ball('cloth', '#0b1514', [s * .33, .2, .52], .15, [.8, .8, 1.1]); k.ball('glow', '#ffc23a', [s * .375, .21, .56], .105, [.7, .8, 1], { g: .75 }); k.ball('cloth', '#0b1514', [s * .435, .21, .585], .034, [.5, 2.2, .7]);
    k.ball('cloth', '#0b1514', [s * .12, .13, 1.48], .045); for (let i = 0; i < 7; i++) k.add('glaze', new THREE.ConeGeometry(i === 0 ? .045 : .028, i === 0 ? .34 : .17, 6), bone, { p: [s * (.15 + i * .022), -.13 - (i === 0 ? .08 : 0), 1.36 - i * .135], r: [Math.PI + .1, 0, 0] });
    // horns swept back, and fins behind the jaw
    k.tube('cloth', bone, [[s * .26, .34, .05], [s * .46, .62, -.25], [s * .5, .78, -.7], [s * .38, .98, -1.05]], .1, { taper: .15, sides: 9, len: 30 }); for (let i = 0; i < 4; i++) { const a = -.5 + i * .4; k.tube('cloth', gold, [[s * .42, -.02 + i * .05, .0], [s * (.75 + i * .02), .0 + Math.sin(a) * .42, -.32], [s * .98, Math.sin(a) * .85, -.62]], .035, { taper: .3, sides: 5 }); }
    const fin = new THREE.Shape(); [[0, -.12], [.5, -.42], [.6, -.02], [.62, .28], [.42, .5], [0, .22]].forEach(([x, y], i) => fin[i ? 'lineTo' : 'moveTo'](x, y)); k.add('glaze', new THREE.ExtrudeGeometry(fin, { depth: .02, bevelEnabled: false }), '#1f7f86', { p: [s * .42, .0, -.02], r: [0, s > 0 ? .75 : Math.PI - .75, 0] });
    k.tube('cloth', gold, [[s * .16, .02, 1.45], [s * .42, .1, 1.6], [s * .62, -.12, 1.5], [s * .8, -.05, 1.25]], .025, { taper: .2, sides: 5, len: 24 });
  }
  k.limb('jaw', [0, -.12, .2]); k.tube('glaze', pale, [[0, -.16, .15], [0, -.24, .7], [0, -.24, 1.25]], .26, { taper: .55, sides: 14, s: [1, 1, 1] }); k.tube('glaze', '#b23a55', [[0, -.02, .35], [0, -.08, .8], [0, -.1, 1.15]], .15, { taper: .5, sides: 10 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.add('glaze', new THREE.ConeGeometry(i ? .025 : .04, i ? .14 : .25, 6), bone, { p: [s * (.13 + i * .02), -.08, 1.28 - i * .14] });
  k.limb('tongue', [0, -.06, 1.0]); k.tube('glaze', '#e0405c', [[0, -.05, .9], [0, -.04, 1.3], [0, .0, 1.65]], .035, { taper: .7, sides: 6 }); for (const s of [-1, 1]) k.tube('glaze', '#e0405c', [[0, .0, 1.64], [s * .05, .03, 1.78], [s * .14, .02, 1.95]], .024, { taper: .3, sides: 5 }); k.limb();
  return k;
}

export class Serpent {
  // path(angle, out) gives the way round the island; water is the height of the sea.
  constructor(world, path, water) {
    this.world = world; this.path = path; this.water = water; this.a = 2.2; this.w = 0; this.wait = 14; this.roar = 0; this.t = 0; this.spray = 0;
    const n = (RINGS + 1) * (SIDES + 1), geo = this.geo = new THREE.BufferGeometry(), uv = new Float32Array(n * 2), idx = []; this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SIDES; j++) { uv.set([j / SIDES, i / RINGS * LEN / 2.6], (i * (SIDES + 1) + j) * 2); if (i < RINGS && j < SIDES) { const q = i * (SIDES + 1) + j; idx.push(q, q + SIDES + 1, q + 1, q + 1, q + SIDES + 1, q + SIDES + 2); } }
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const map = scales(); map.wrapS = map.wrapT = THREE.RepeatWrapping; this.body = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .5, clearcoat: .3, clearcoatRoughness: .4 })); this.body.frustumCulled = false; this.body.castShadow = true; world.scene.add(this.body);
    this.fins = new THREE.InstancedMesh(new THREE.ConeGeometry(.12, .52, 5).translate(0, .2, 0), new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: .5 }), 56); this.fins.frustumCulled = false; this.fins.castShadow = true; world.scene.add(this.fins);
    const { body, limbs } = headKit().rig(), h = this.head = new THREE.Mesh(body.geometry, body.materials); h.castShadow = true; for (const l of limbs) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); m.castShadow = true; h.add(m); this[l.tag] = m; } world.scene.add(h);
    this.C = Array.from({ length: RINGS + 1 }, () => new THREE.Vector3()); this.O = Array.from({ length: RINGS + 1 }, () => new THREE.Vector3()); this.M = new THREE.Matrix4(); this.up = 0; this.place();
  }
  // Where the middle of the body is, d units behind the head.
  at(d, out) {
    const w = this.w, u = Math.max(0, 1 - d / NECK), back = d < NECK ? d * (1 - w * .84 * Math.sqrt(u)) : d - w * 0, a = this.a - back / 10.4, lift = smooth(u * 1.15), t = this.t;
    this.path(a, 1, out); const hx = out.x, hz = out.z, len = Math.hypot(hx, hz), side = w * (Math.sin(Math.PI * 2 * Math.min(1, u * 1.05)) * 1.05 - u * u * u * 2.2), sway = w * u * Math.sin(t * .9 - u) * .55;
    out.x += hx / len * side - hz / len * sway; out.z += hz / len * side + hx / len * sway;
    const swim = -.42 + .8 * Math.sin(d * .62 - t * 1.15) * smooth(d / 4) * (1 - d / LEN * .5) + (1 - smooth(d / 3)) * .55; out.y = this.water + swim * (1 - w * lift) + w * lift * (4.9 + Math.sin(t * 1.1) * .22); return out;
  }
  place() {
    const { C, O, pos, nor } = this, T = new THREE.Vector3(), N = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= RINGS; i++) this.at(i / RINGS * LEN, C[i]);
    let fin = 0;
    for (let i = RINGS; i >= 0; i--) {
      T.subVectors(C[Math.max(0, i - 1)], C[Math.min(RINGS, i + 1)]).normalize(); N.addScaledVector(T, -N.dot(T)); if (T.y < .55) N.lerp(Y.clone().addScaledVector(T, -T.y), .2); N.normalize(); S.crossVectors(T, N); O[i].copy(N);
      const u = i / RINGS, r = .5 * Math.min(1, .72 + u * 3) * Math.pow(Math.max(0, 1 - u), .55) + .004;
      for (let j = 0; j <= SIDES; j++) { const w = j / SIDES * 6.2832, c = Math.cos(w), s = Math.sin(w), k = (i * (SIDES + 1) + j) * 3, x = N.x * c + S.x * s, y = N.y * c + S.y * s, z = N.z * c + S.z * s; pos[k] = C[i].x + x * r; pos[k + 1] = C[i].y + y * r; pos[k + 2] = C[i].z + z * r; nor[k] = x; nor[k + 1] = y; nor[k + 2] = z; }
      if (i % 3 === 1 && fin < 56) { q.setFromUnitVectors(Y, N.clone().addScaledVector(T, -.55).normalize()); this.fins.setMatrixAt(fin++, this.M.compose(C[i].clone().addScaledVector(N, r * .92), q, S.setScalar(.45 + r * 1.35))); }
    }
    this.fins.count = fin; this.fins.instanceMatrix.needsUpdate = this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
    // Head: along the water when it swims, down at the board when it rears.
    T.subVectors(C[0], C[2]).normalize(); const look = new THREE.Vector3(0, .4, 0).sub(C[0]).normalize(); T.lerp(look, smooth(this.w) * .95).normalize(); this.head.position.copy(C[0]).addScaledVector(T, .12); this.head.lookAt(this.head.position.clone().add(T));
    this.jaw.rotation.x = .1 + this.roar * .62 + this.w * .12 * (1 + Math.sin(this.t * 2)); this.tongue.rotation.set(this.roar * .3, Math.sin(this.t * 7) * .2, 0); const flick = Math.max(0, Math.sin(this.t * 1.7) - .55) * 2.2; this.tongue.scale.set(1, 1, .2 + Math.max(flick, this.roar * .8));
  }
  // Is this a good place to be seen from where the player sits? Beside the board on a wide screen, beyond it on a tall one.
  seen({ az, tall }) { const p = this.C[0], away = -(p.x * Math.sin(az) + p.z * Math.cos(az)), across = Math.abs(p.x * Math.cos(az) - p.z * Math.sin(az)); return tall ? away > 8 && across < 3 : away > .5 && away < 4.5 && across > 7.5; }
  rise(sec = 8) { if (!this.up) { this.up = sec; this.called = false; } }
  update(dt, eye, say) {
    this.t += dt; this.wait -= dt; if (!this.up) { this.a += dt * (this.wait < 0 ? .3 : .15); if (this.wait < 0 && this.seen(eye)) { this.wait = 34 + Math.random() * 16; this.rise(); } }
    if (this.up) { this.up = Math.max(0, this.up - dt); this.a += dt * .15 * Math.max(0, 1 - this.w * 2.5); }
    const goal = this.up > 1.5 ? 1 : 0; this.w += Math.max(-dt * .55, Math.min(dt * .62, goal - this.w)); const calling = this.up > 0 && this.up < 5.4 && this.up > 3.6; if (calling && !this.called) { this.called = true; say('serpent'); } this.roar += ((calling ? 1 : 0) - this.roar) * Math.min(1, dt * 7);
    this.place(); const h = this.C[0];
    if ((this.spray -= dt) < 0) { this.spray = .09; if (this.w > .02 && this.w < .98) { const p = this.at(NECK * .8, new THREE.Vector3()); p.y = this.water + .1; this.world.burst(p, SPRAY, 5, .75, 6); } else if (this.w <= .02) { const p = h.clone(); p.y = this.water + .08; this.world.burst(p, SPRAY, 2, .32, 6); } if (this.roar > .5) this.world.puff(h.clone().add(new THREE.Vector3(0, 0, 1.4).applyQuaternion(this.head.quaternion)), { size: .5, alpha: .4, rise: .3, life: 1.4, color: '#a8e0d0', wide: .2 }); }
  }
}
