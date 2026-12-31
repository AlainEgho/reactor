// Check, so that nobody misses it: a red square that beats like a heart under the king, brackets round it, a wall of light, and an arrow of light from everybody who attacks him.
import * as THREE from 'three';
import { at, canvasTexture } from './board.js';

const glass = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });
export class CheckSign {
  constructor(scene, calm) {
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); this.calm = calm; this.t = 0; this.key = '';
    const halo = canvasTexture(256, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, s * .16, s / 2, s / 2, s * .5); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.42, 'rgba(255,255,255,.62)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    const rise = canvasTexture(64, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.55, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    this.chevrons = canvasTexture(128, (g, s) => { g.fillStyle = 'rgba(255,255,255,.34)'; g.fillRect(s * .2, 0, s * .6, s); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(s * .5, s * .06); g.lineTo(s * .98, s * .56); g.lineTo(s * .98, s * .9); g.lineTo(s * .5, s * .42); g.lineTo(s * .02, s * .9); g.lineTo(s * .02, s * .56); g.fill(); }); this.chevrons.wrapT = THREE.RepeatWrapping;
    const flat = (w, y, m, order) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), m); q.position.y = y; q.renderOrder = order; return q; };
    const king = this.king = new THREE.Group(); this.group.add(king);
    this.glow = flat(2.5, .02, glass({ map: halo, color: '#ff2414', opacity: .8 }), 2); this.square = flat(.98, .024, glass({ color: '#ff1f12', opacity: .9 }), 3);
    // four corners of a frame, white under red so they show on every board
    const corner = (a, w) => { const s = new THREE.Shape(); s.moveTo(a, a); s.lineTo(a - .3, a); s.lineTo(a - .3, a - w); s.lineTo(a - w, a - w); s.lineTo(a - w, a - .3); s.lineTo(a, a - .3); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); };
    this.frame = new THREE.Group(); for (const [geo, color, y, o] of [[corner(.6, .14), '#fffaf0', .03, 4], [corner(.578, .096), '#e01008', .034, 5]]) for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(geo, glass({ color, opacity: 1 })); m.rotation.y = i * Math.PI / 2; m.position.y = y; m.renderOrder = o; this.frame.add(m); }
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1.5, 40, 1, true), glass({ map: rise, color: '#ff3a1c', opacity: .75, blending: THREE.AdditiveBlending })); this.wall.position.y = .77; this.wall.renderOrder = 6;
    this.rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 56).rotateX(-Math.PI / 2), glass({ color: '#ff2a16' })); m.position.y = .028; m.renderOrder = 4; king.add(m); return m; });
    king.add(this.glow, this.square, this.frame, this.wall); this.foes = [];
  }
  // One arrow lies ready for every attacker; two at once is as many as chess allows.
  foe(i) {
    if (this.foes[i]) return this.foes[i]; const g = new THREE.Group(), map = this.chevrons.clone(); map.needsUpdate = true;
    const under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glass({ color: '#fffaf0', opacity: .55 })), beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glass({ map, color: '#ff2414', opacity: 1 })), ring = new THREE.Mesh(new THREE.RingGeometry(.44, .56, 48).rotateX(-Math.PI / 2), glass({ color: '#ff5a1c', opacity: .95 }));
    under.position.y = .026; beam.position.y = .031; ring.position.y = .033; under.renderOrder = 4; beam.renderOrder = 5; ring.renderOrder = 5; const line = new THREE.Group(); line.add(under, beam); g.add(line, ring); this.group.add(g); return this.foes[i] = { g, line, under, beam, ring, map };
  }
  set(king, from) {
    const key = king < 0 ? '' : king + ':' + from.join(); if (key === this.key) return; this.key = key; this.t = 0; this.group.visible = !!key; if (!key) return; const k = at(king); this.king.position.copy(k).setY(0);
    this.foes.forEach(f => { f.g.visible = false; }); from.forEach((s, i) => { const f = this.foe(i), a = at(s).setY(0), d = k.clone().setY(0).sub(a), L = d.length(), n = d.clone().normalize(), A = a.clone().addScaledVector(n, .52), B = L - 1.06; f.g.visible = true; f.ring.position.set(a.x, .033, a.z); f.line.position.copy(A).addScaledVector(n, B / 2); f.line.rotation.y = Math.atan2(n.x, n.z) + Math.PI; f.line.visible = B > .12; f.under.scale.set(.3, 1, B); f.beam.scale.set(.32, 1, B); f.map.repeat.set(1, Math.max(1, Math.round(B / .34))); });
  }
  update(dt) {
    if (!this.group.visible) return; this.t += dt; const t = this.calm ? .25 : this.t, beat = .5 + .5 * Math.sin(t * 6.2), on = Math.min(1, this.t * 5);
    this.square.material.opacity = (.62 + .36 * beat) * on; this.glow.material.opacity = (.5 + .45 * beat) * on; this.glow.scale.setScalar(.92 + .16 * beat); this.wall.material.opacity = (.42 + .4 * beat) * on; this.wall.scale.y = .8 + .25 * beat; this.wall.position.y = .75 * this.wall.scale.y + .02; this.frame.scale.setScalar((this.calm ? 1 : 1 + .07 * beat) + (1 - on) * 1.2);
    this.rings.forEach((r, i) => { const u = this.calm ? 1 : (t * .75 + i * .5) % 1; r.visible = u < 1; r.scale.setScalar(.5 + u * 1.1); r.material.opacity = (1 - u) * .9 * on; });
    for (const f of this.foes) if (f.g.visible) { if (!this.calm) f.map.offset.y = -(t * 1.7) % 1; f.beam.material.opacity = (.75 + .25 * beat) * on; f.under.material.opacity = .5 * on; f.ring.scale.setScalar(this.calm ? 1 : 1 + .05 * beat); }
  }
}
