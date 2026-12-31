// Renderer, and quality that steps down on slow machines. What happens to the picture after it is drawn is in air.js.
import * as THREE from 'three';
import { Air } from './air.js';

export class Stage {
  constructor(canvas, mirror) {
    this.canvas = canvas; this.mirror = mirror; const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; /* plain depths: skin.js softens them itself, more the further a shadow falls */ r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(60, 1, .25, 20000); this.ratio = Math.min(devicePixelRatio || 1, 2); this.level = 0; this.slow = 0; this.glass = null; // glass: height of the surface to mirror, or null
    this.air = new Air(r); this.rush = this.air.last; addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const ratio = Math.min(this.ratio, Math.sqrt(2.5e6 / (w * h))); /* very sharp screens: no more than 2.5 million points */ this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); this.air.resize(Math.floor(w * ratio), Math.floor(h * ratio)); this.mirror.resize(w * ratio, h * ratio); this.camera.aspect = w / h; this.onResize?.(w / h); this.camera.updateProjectionMatrix(); }
  // o: what air.js wants to know about the frame.
  render(real, o) {
    const r = this.renderer; r.info.reset(); if (this.glass !== null) this.mirror.draw(r, this.scene, this.camera, this.glass); this.air.render(this.scene, this.camera, { ...o, real });
    // On a slow machine: fewer pixels, a smaller mirror, then coarser shadows, then no shafts and glow. The first two steps hardly show, so they come early.
    this.pace = (this.pace || .016) + (Math.min(real, .1) - (this.pace || .016)) * .06; this.slow = this.pace > (this.level < 2 ? .021 : .027) && document.visibilityState === 'visible' ? this.slow + 1 : 0; // the average: slow and quick frames can take turns
    if (this.slow > 60 && this.level < 4 && !this.locked) this.lower();
  }
  lower() {
    this.level++; this.slow = 0; this.pace = .016; const l = this.level, a = this.air; if (l === 1) { this.ratio = Math.min(this.ratio, 1.25); this.mirror.size = .4; a.steps = 7; } if (l === 2) { this.ratio = Math.min(this.ratio, 1) * .86; this.mirror.size = .33; a.steps = 6; this.onLower?.(l); } if (l === 3) { this.ratio = .72; a.on = false; }
    if (l === 4) { this.ratio = .6; a.glow = false; this.renderer.shadowMap.enabled = false; this.scene.traverse(o => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; }); } this.resize();
  }
}
