// Rubber left on the road: a ring of thin dark quads that stay where they were laid.
import * as THREE from 'three';
const N = 2000;
export class Skid {
  constructor() { const g = this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 12); this.al = new Float32Array(N * 4); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aA', new THREE.BufferAttribute(this.al, 1).setUsage(THREE.DynamicDrawUsage)); const ix = []; for (let i = 0; i < N; i++) { const a = i * 4; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); this.n = 0; this.last = {}; this.s0 = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute float aA; varying float vA; void main() { vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(.006, .006, .008, vA); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; }
  reset(s) { this.s0 = s; this.al.fill(0); this.last = {}; this.geo.attributes.aA.needsUpdate = true; }
  lift(wheel) { delete this.last[wheel]; }
  // wheel: a name; x, s: where it touches; a: how dark.
  lay(wheel, x, s, a, w = .11) {
    const p = this.last[wheel]; if (p && Math.hypot(s - p.s, x - p.x) < .35) return; this.last[wheel] = { x, s, a }; if (!p || Math.abs(s - p.s) > 6) return;
    const i = this.n; this.n = (i + 1) % N; const y = .016, z0 = -(p.s - this.s0), z1 = -(s - this.s0); this.pos.set([p.x - w, y, z0, p.x + w, y, z0, x - w, y, z1, x + w, y, z1], i * 12); this.al.set([p.a, p.a, a, a], i * 4); this.geo.attributes.position.needsUpdate = this.geo.attributes.aA.needsUpdate = true;
  }
  move(here) { this.mesh.position.z = here - this.s0; }
}
