// The renderer, and picture quality: chosen by the player, or stepped down by itself on a slow machine. From Golden Gate Rush.
import * as THREE from 'three';
import { Air } from './air.js';
// sharp: points per pixel (a little more on a fine screen); shadow: size of the shadow picture; steps: of the sun shafts; range: how far the city is built; rich: particles and details.
export const QUALITY = { high: { sharp: 1.5, shadow: 4096, steps: 12, range: 4200, rich: 1, air: true, glow: true }, medium: { sharp: .84, shadow: 2048, steps: 8, range: 3200, rich: .7, air: true, glow: true }, low: { sharp: .7, samples: 2, shadow: 2048, steps: 6, range: 2300, rich: .45, air: false, glow: true }, least: { sharp: .56, samples: 0, shadow: 0, steps: 0, range: 1700, rich: .3, air: false, glow: false } };
const LADDER = ['high', 'medium', 'low', 'least'];

export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; /* plain depths: look.js softens them */ r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(64, 1, .6, 24000); this.air = new Air(r); this.last = this.air.last.uniforms; this.pace = .016; this.slow = 0; this.auto = true; this.name = 'high'; this.q = QUALITY.high; addEventListener('resize', () => this.resize());
  }
  // name: auto, high, medium, low
  choose(name, coarse) { this.auto = name === 'auto'; this.use(name === 'auto' ? (coarse ? 'medium' : 'high') : name); }
  use(name) { const was = this.q; this.name = name; const q = this.q = QUALITY[name]; this.air.on = q.air; this.air.glow = q.glow; this.air.steps = q.steps; const m = this.air.main, n = q.samples ?? 4; if (m.samples !== n) { m.samples = n; m.dispose(); } const on = q.shadow > 0; if (this.renderer.shadowMap.enabled !== on) { this.renderer.shadowMap.enabled = on; this.scene.traverse(o => { for (const m of [o.material ?? []].flat()) m.needsUpdate = true; }); } this.slow = 0; this.pace = .016; this.onQuality?.(q, was); this.resize(); }
  resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const ratio = Math.min((devicePixelRatio || 1) > 1 ? this.q.sharp * 1.25 : this.q.sharp, devicePixelRatio || 1, Math.sqrt(3.2e6 / (w * h))); this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); this.air.resize(Math.floor(w * ratio), Math.floor(h * ratio)); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.onResize?.(w, h); }
  render(real, o) {
    const r = this.renderer; r.info.reset(); this.air.render(this.scene, this.camera, { ...o, real });
    this.pace += (Math.min(real, .1) - this.pace) * .05; this.slow = this.auto && !o.still && this.pace > .0205 && document.visibilityState === 'visible' ? this.slow + 1 : 0; if (this.slow > 90) { const i = LADDER.indexOf(this.name); if (i < LADDER.length - 1) this.use(LADDER[i + 1]); else this.slow = -1e9; }
  }
}
