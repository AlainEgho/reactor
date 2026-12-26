// Renderer, camera rig and tweens.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DEG = Math.PI / 180;
export const ease = {
  out: t => 1 - (1 - t) ** 3, inOut: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, bounce: t => { const n = 7.5625; if (t < 1 / 2.75) return n * t * t; if (t < 2 / 2.75) return n * (t -= 1.5 / 2.75) * t + .75; if (t < 2.5 / 2.75) return n * (t -= 2.25 / 2.75) * t + .9375; return n * (t -= 2.625 / 2.75) * t + .984375; },
};

export class Stage {
  constructor(canvas, calm) {
    this.calm = calm; this.canvas = canvas; this.tweens = new Set(); this.last = 0; this.rush = 1; this.onFrame = []; this.jolt = 0; this.hand = this.touch = false; // hand: on a phone, where shaking and glare hide more than they add
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(34, 1, .3, 320);
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .2; pm.dispose();
    this.ratio = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.level = 0;
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .4, .4, 1.5); 
    // Now and then a single pixel at a sharp edge comes out thousands of times too bright; do not let it bloom into a flash.
    const hp = this.bloom.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'min( texture2D( tDiffuse, vUv ), vec4( 5. ) )');
    this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.at = { az: .6, el: 14, dist: 15, y: 1.6, x: 0, z: 0 }; this.goal = { ...this.at }; this.shift = { x: 0, y: 0 }; this.shiftGoal = { x: 0, y: 0 };
    this.drift = false; this.insets = () => ({ t: 0, r: 0, b: 0, l: 0 });
    addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = innerWidth, h = innerHeight; if (!w || !h) return;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h);
    this.camera.aspect = w / h; this.onResize?.();
  }
  place(cam, s, shift) {
    const e = s.el * DEG, c = Math.cos(e) * s.dist;
    const x = s.x || 0, z = s.z || 0; cam.position.set(x + Math.sin(s.az) * c, s.y + Math.sin(e) * s.dist, z + Math.cos(s.az) * c); if (this.lift) cam.position.y = Math.max(cam.position.y, this.lift(cam.position.x, cam.position.z) + .8); cam.lookAt(x, s.y, z);
    cam.setViewOffset(innerWidth, innerHeight, -shift.x, -shift.y, innerWidth, innerHeight); cam.updateMatrixWorld();
  }
  // Closest view from which the squares and every hat sit inside the part of the window the panels leave free.
  frame(az, el) {
    const i = this.insets(), W = innerWidth, H = innerHeight, cam = this.camera.clone(); cam.clearViewOffset();
    const fw = Math.max(120, W - i.l - i.r), fh = Math.max(120, H - i.t - i.b), v = new THREE.Vector3(), pts = [];
    const up = (x, z) => this.lift?.(x, z) || 0, near = Math.cos(az) > 0 ? 1 : -1; for (const x of [-5.3, 5.3]) pts.push([x, 0, near * 5.35], [x, 0, near * -5.3], [x * .85, (this.head || 1.25) + up(x * .85, near * -4.6), near * -4.6]);
    let lo = 6, hi = 70, box;
    for (let n = 0; n < 22; n++) {
      const d = (lo + hi) / 2; this.place(cam, { az, el, dist: d, y: 0 }, { x: 0, y: 0 });
      box = [1e9, -1e9, 1e9, -1e9];
      for (const p of pts) { v.set(...p).project(cam); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; box = [Math.min(box[0], x), Math.max(box[1], x), Math.min(box[2], y), Math.max(box[3], y)]; }
      if (box[1] - box[0] > fw || box[3] - box[2] > fh) lo = d; else hi = d;
    }
    this.fit = hi;
    return { dist: hi, shift: { x: i.l + fw / 2 - (box[0] + box[1]) / 2, y: i.t + fh / 2 - (box[2] + box[3]) / 2 } };
  }
  look(az, el, { jump = false } = {}) {
    const { dist, shift } = this.frame(az, el);
    // Turn the short way round.
    const d = ((az - this.at.az + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    this.drift = false; this.goal = { az: this.at.az + d, el, dist, y: 0, x: 0, z: 0 }; this.shiftGoal = shift; this.pace = 5;
    if (jump) { this.at = { ...this.goal }; this.shift = { ...shift }; }
  }
  cinema(az, { dist = 13, el = 12, y = 1.7 } = {}) {
    const wide = innerWidth / innerHeight; this.drift = !this.calm; this.shiftGoal = this.cinemaShift?.() || { x: 0, y: 0 };
    this.goal = { az: az ?? this.goal.az, el, dist: dist * Math.max(1, 1.12 / Math.min(wide, 1.12)), y, x: 0, z: 0 }; this.pace = 5;
  }
  // Down among the soldiers for a fight, from the side; for choice, from the one that has the sunrise behind it.
  close(p, along, { dist = 4.6, el = 15, y = .55 } = {}) {
    const near = q => ((q - this.at.az + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, sun = q => { const x = this.at.az + q - .65; return Math.abs(Math.atan2(Math.sin(x), Math.cos(x))); }, d = [1.2, -1.2, 1.94, -1.94].map(q => near(along + q)).sort((a, b) => Math.abs(a) * .55 + sun(a) - Math.abs(b) * .55 - sun(b))[0], tall = innerWidth / innerHeight;
    this.goal = { az: this.at.az + d, el, dist: dist * Math.max(1, 1.25 / Math.min(tall, 1.25)), y: y + (this.lift?.(p.x, p.z) || 0), x: p.x, z: p.z }; this.shiftGoal = { x: 0, y: 0 }; this.pace = 4.2;
  }
  tween(sec, fn, e = ease.inOut) {
    if (this.calm) sec = Math.min(sec, .16);
    return new Promise(done => { this.tweens.add({ t: 0, sec, fn, e, done }); });
  }
  wait(sec) { return this.tween(sec, () => {}); }
  settle() { for (const w of this.tweens) { w.fn(1); w.done(); } this.tweens.clear(); }

  tick(now) {
    const real = Math.min(.25, (now - this.last) / 1000 || 0), dt = Math.min(.05, real); this.last = now;
    for (const w of this.tweens) { w.t = Math.min(1, w.t + Math.min(real, .1) * this.rush / w.sec); w.fn(w.e(w.t)); if (w.t >= 1) { this.tweens.delete(w); w.done(); } }
    if (this.drift) this.goal.az += dt * .045;
    const k = this.calm ? 1 : 1 - Math.exp(-dt * (this.pace || 5));
    for (const q of ['az', 'el', 'dist', 'y', 'x', 'z']) this.at[q] += (this.goal[q] - this.at[q]) * k;
    for (const q of ['x', 'y']) this.shift[q] += (this.shiftGoal[q] - this.shift[q]) * k;
    // A thump from a gun or a hard landing shakes the view for a moment.
    this.jolt *= Math.exp(-dt * 7); const q = this.jolt > .02 && !this.calm ? this.jolt * (this.hand ? 5 : 9) : 0;
    this.place(this.camera, this.at, q ? { x: this.shift.x + Math.sin(now * .071) * q, y: this.shift.y + Math.cos(now * .093) * q } : this.shift);
    for (const f of this.onFrame) f(dt);
    if (this.level < 2) this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
    // On a slow machine: first fewer pixels, then no bloom, then no soft shadows.
    this.slow = real > .034 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 70 && this.level < 3) {
      this.level++; this.slow = 0;
      if (this.level === 1) this.ratio = Math.min(this.ratio, 1); if (this.level === 3) { this.renderer.shadowMap.autoUpdate = false; this.ratio = .75; }
      this.resize();
    }
  }
  start() { this.resize(); this.renderer.setAnimationLoop(t => this.tick(t)); }
}
