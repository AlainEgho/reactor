// What an army loses beside the board. A quarter of its men gone: an enemy aeroplane bombs its first cannon. Half: the next one.
// Three quarters: artillery brings down both outposts, and the last cannon with them. What is hit stays a burning ruin for the rest of the game.
import * as THREE from 'three';
import { Kit, detail } from './kit.js';
import { blast } from './boom.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), any = (a, b) => a + Math.random() * (b - a), PI = Math.PI, TAU = PI * 2;
export const STAGES = 3, stageOf = lost => Math.min(STAGES, Math.floor(lost / 10)); // forty men in an army

const CHAR = ['#2a2420', '#38302a', '#4a3d31', '#1f1b19'], SAND = ['#8d7a56', '#6f5f45', '#57493a'];
function heap(k, n, far) { // earth, burnt sandbags and splinters, thrown about
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = far * Math.sqrt((i + .5) / n); k.add('cloth', new THREE.IcosahedronGeometry(.1 + (i * 7 % 5) * .03, 0), CHAR[i % 4], { p: [Math.cos(a) * r, .04 + .1 * (1 - r / far), Math.sin(a) * r], r: [a, i, 0], s: [1.3, .7, 1] }); }
  for (let i = 0; i < n / 2; i++) { const a = i * 1.9 + .6, r = far * (.55 + (i * 5 % 7) / 14); k.add('cloth', new THREE.SphereGeometry(.16, 8, 5), SAND[i % 3], { p: [Math.cos(a) * r, .06, Math.sin(a) * r], r: [0, a * 1.7, .2], s: [1.2, .5, .72] }); }
  for (let i = 0; i < n / 2; i++) { const a = i * 2.7 + 1, r = far * (.2 + (i * 3 % 8) / 10); k.box('cloth', i % 3 ? '#4b3726' : '#2b221b', [Math.cos(a) * r, .07 + (i % 3) * .06, Math.sin(a) * r], [.09, .035, .42 + (i % 4) * .12], .006, { r: [(i % 5 - 2) * .16, a * 2.1, (i % 3 - 1) * .3] }); }
}
function gunRuin(c) {
  const k = new Kit(), steel = '#3a3f3a'; k.coarse = .3; heap(k, 20, 1.05); const wheel = (p, r, arc) => { k.ring('cloth', '#26221f', p, .34, .045, { r, seg: 20, arc }); k.ring('cloth', '#4d3a29', p, .1, .04, { r, seg: 10 }); };
  wheel([.55, .16, .2], [PI / 2 - .35, .2, 0], TAU); wheel([-.6, .3, -.1], [.25, .7, .2], PI * 1.35);
  k.box('cloth', c.hat ? c.deep : c.us ? '#4d5534' : '#4a525a', [-.1, .3, .38], [.95, .5, .04], .01, { r: [-.95, .3, .22] }); k.box('cloth', steel, [.1, .16, -.35], [.14, .12, 1.1], .02, { r: [.12, .5, .1] }); k.box('cloth', steel, [-.2, .14, -.3], [.12, .1, .9], .02, { r: [-.05, -.45, 0] });
  k.tube('cloth', '#2c302d', [[-.15, .22, -.1], [.2, .5, .35], [.62, .56, .85], [.98, .42, 1.12]], .07, { sides: 9 }); return k.mesh();
}
function towerRuin(c) {
  const k = new Kit(); k.coarse = .3; heap(k, 24, 1.0); for (const [a, b] of [[[-.45, 0, -.4], [-.3, .62, -.25]], [[.5, 0, .42], [.62, .42, .2]], [[.4, 0, -.5], [-.35, .5, .15]], [[-.6, .05, .5], [.5, .22, .7]]]) k.tube('cloth', '#3a2c20', [a, b], .045, { sides: 6 });
  for (let i = 0; i < 6; i++) k.box('cloth', i % 2 ? '#5a432e' : '#33281f', [-.35 + i * .14, .24 + (i % 3) * .07, .1 - i * .05], [.15, .045, .95 - (i % 3) * .2], .008, { r: [.25 - i * .09, .4 + i * .23, .3 - i * .1] }); for (const s of [-1, 1]) k.tube('cloth', '#4b3726', [[.75 + s * .1, .03, -.7], [.95 + s * .1, .12, .3]], .02, { sides: 5 });
  k.cyl('cloth', '#33373c', [.55, .15, .6], .13, .15, .2, { r: [1.1, 0, .5], seg: 14 }); k.cyl('cloth', c.hat ? c.tank2 : c.us ? '#565f38' : '#515a63', [-.55, .13, .55], .04, .11, .2, { r: [0, .6, 1.3], seg: 10 }); return k.mesh();
}

// Flames: one sheet that always faces the eye, licking upwards.
const FLAME = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, o: { value: Math.random() * 9 }, size: { value: new THREE.Vector2(.8, 1.2) } },
  vertexShader: '#include <hills>\nuniform vec2 size; varying vec2 q; void main(){ q = uv; vec4 c = viewMatrix * lift(modelMatrix * vec4(0., 0., 0., 1.)); c.xy += vec2(position.x, position.y) * size; c.z += .25; gl_Position = projectionMatrix * c; }',
  fragmentShader: `varying vec2 q; uniform float t, k, o; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
    void main(){ float y = q.y, x = (q.x - .5) * 2.; x += (n(vec2(y * 3. + o, t * 1.7 - y * 2.)) - .5) * .9 * y; float s = n(vec2(q.x * 5. + o, y * 4. - t * 3.2)) * .6 + n(vec2(q.x * 11. - o, y * 8. - t * 5.4)) * .4, w = (1. - y) * (.35 + .65 * smoothstep(0., .22, y)), a = smoothstep(0., .5, w - abs(x) * .75 + (s - .55) * .7) * smoothstep(0., .1, y) * k;
      gl_FragColor = vec4(mix(vec3(1.5, .28, .04), vec3(2.1, 1.35, .42), smoothstep(.25, .95, a * (1.15 - y))) * a, 1.); }` });
const SHEET = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);

export class Ruins {
  // tell(side, stage): something has just been hit
  constructor({ stage, world, sound, air, front, posts, teams, tell }) {
    Object.assign(this, { stage, world, sound, air, front, posts, tell, list: [], done: { 1: 0, [-1]: 0 }, turn: 0, wait: 0 }); detail(.62); this.made = {}; for (const s of [1, -1]) this.made[s] = this.wrecks(teams[s]); detail(1);
    // Drawn once out of sight, so that the first hit does not make the game stumble.
    const g = new THREE.Group(), f = new THREE.Mesh(SHEET, FLAME()); g.position.y = -30; g.add(f); for (const s of [1, -1]) g.add(this.made[s].gun, this.made[s].tower); g.traverse(m => { m.frustumCulled = false; }); world.scene.add(g); let n = 0; const seen = () => { if (++n < 4) return; stage.onFrame.splice(stage.onFrame.indexOf(seen), 1); world.scene.remove(g); }; stage.onFrame.push(seen);
  }
  wrecks(c) { return { gun: gunRuin(c), tower: towerRuin(c) }; }
  guns(side) { return this.front.guns.filter(g => g.side === side); }
  // A new game, or the start screen: everything stands again.
  clear() { this.turn++; for (const r of this.list) { this.world.scene.remove(r.m, r.soot); r.soot.geometry.dispose(); } this.list = []; this.done = { 1: 0, [-1]: 0 }; this.wait = 0; this.front.repair(); this.posts.repair(); this.air.call(); }
  // How many men each side has lost. atOnce: without a show, as when a game is picked up again; 'told' still says so.
  count(lost, atOnce) {
    for (const side of [1, -1]) while (this.done[side] < stageOf(lost[side].length)) { if (!atOnce && this.wait > 0) return; const n = ++this.done[side]; if (atOnce) { this.hit(side, n); if (atOnce === 'told') this.tell(side, n); } else { this.wait = 6; this.strike(side, n); return; } }
  }
  strike(side, n) {
    const id = this.turn, on = f => () => { if (id === this.turn) f(); };
    if (n < 3) { const g = this.guns(side)[n - 1]; this.air.attack(g.root.position.clone(), side, on(() => { this.fell(side, g); this.tell(side, n); })); return; }
    // The barrage: two shells short of each target, then one right on it.
    const aims = [...this.posts.towers.filter(w => w.side === side), this.guns(side)[2]]; let left = aims.length; aims.forEach((x, i) => { const p = (x.root || x.g).position, out = Math.sign(p.x) || 1; [[1.5, 1.2], [.9, -.4], [0, 0]].forEach(([dx, dz], j) => this.front.incoming(V(p.x + out * dx, 0, p.z + side * Math.abs(dz)), side, .2 + i * .55 + j * .75, j === 2, j < 2 ? null : on(() => { this.fell(side, x); if (!--left) this.tell(side, 3); }))); }); this.front.salute(-side);
  }
  hit(side, n) { if (n < 3) this.fell(side, this.guns(side)[n - 1], true); else for (const x of [...this.posts.towers.filter(w => w.side === side), this.guns(side)[2]]) this.fell(side, x, true); }
  // A gun or a tower goes down and leaves a ruin.
  fell(side, x, quiet) {
    if (x.dead) return; const tower = !x.root, at = x.root || x.g; x.dead = true; const base = this.made[side][tower ? 'tower' : 'gun'], m = new THREE.Group(), body = new THREE.Mesh(base.geometry, base.material); body.rotation.y = any(0, TAU); body.castShadow = body.receiveShadow = true; m.add(body);
    const fires = [[0, .1, 0, 1.15, 1.7], [.5, .05, .3, .7, 1.0], [-.45, .05, -.35, .75, 1.1]].map(([a, b, c, w, h]) => { const f = new THREE.Mesh(SHEET, FLAME()); f.material.uniforms.size.value.set(w, h); f.position.set(a, b, c); f.renderOrder = 6; f.frustumCulled = false; m.add(f); return f; });
    m.position.copy(at.position); this.world.scene.add(m); this.list.push({ m, body, fires, at, t: quiet ? 60 : 0, puff: any(0, .3), soot: this.air.soil(at.position, tower ? 1.15 : 1.4) }); const p = at.position.clone();
    if (quiet) { if (tower) this.posts.fell(x); else this.front.fell(x); return; }
    blast({ stage: this.stage, world: this.world, sound: this.sound }, p, tower ? 1.05 : 1.25, { quiet: true }); this.world.burst(p.clone().setY(p.y + .6), ['#6d5136', '#3a2c20', '#8a6844'], 60, 1.5, 6);
    if (!tower) { this.front.fell(x); return; } const g = x.g, way = Math.sign(g.position.x) || 1; m.visible = false; this.stage.tween(.85, t => { g.rotation.z = -way * 1.35 * t * t; g.position.y = p.y - .3 * t; if (t > .55) m.visible = true; }, t => t).then(() => { g.rotation.z = 0; g.position.y = p.y; if (x.dead) this.posts.fell(x); m.visible = true; });
  }
  update(dt, { still }) {
    this.wait = Math.max(0, this.wait - dt); if (still) return; for (const r of this.list) {
      r.t += dt; if (r.m.position.x !== r.at.position.x || r.m.position.z !== r.at.position.z) { this.world.scene.remove(r.soot); r.soot.geometry.dispose(); r.soot = this.air.soil(r.at.position, 1.3); } r.m.position.copy(r.at.position);
      const k = .55 + .45 * Math.exp(-r.t / 25); r.fires.forEach((f, i) => { f.material.uniforms.t.value += dt; f.material.uniforms.k.value = k * (.9 + .1 * Math.sin(r.t * (7 + i * 3))); f.scale.setScalar(1); });
      if ((r.puff -= dt) < 0) { r.puff = r.t < 12 ? .1 : .24; const p = r.m.position.clone().add(V(any(-.25, .25), .7, any(-.25, .25))); this.world.puff(p, { size: .34, alpha: .5, rise: 1.0, life: 2.4, color: Math.random() < .5 ? '#2b2725' : '#3d3734', wide: .12 }); if (Math.random() < .35) this.world.burst(p.setY(p.y - .4), ['#ffb347', '#ff7a2a'], 2, .35, .6); }
    }
  }
}
