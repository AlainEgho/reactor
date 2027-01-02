// Puts the part of the city around the aircraft on the screen: new blocks are built ahead, a few per frame, and old ones are taken away behind.
import { SLICE, CELL } from './city.js';
import { materials, build, scrap } from './facade.js';

export class CityView {
  constructor(scene) { this.scene = scene; this.mats = materials(); this.on = new Map(); this.range = 3800; this.fine = 900; this.shade = 760; this.smokes = []; }
  clear() { for (const e of this.on.values()) this.drop(e); this.on.clear(); this.smokes.length = 0; }
  drop(e) { for (const m of e.meshes) { this.scene.remove(m); scrap(m); } }
  set(world) { this.clear(); this.world = world; }
  // What should be there, nearest first.
  want(x, z, s) {
    const c = this.world.city, out = [], a = Math.floor((s - 520) / SLICE), b = Math.floor((s + this.range) / SLICE); for (let i = Math.max(a, c.from); i <= Math.min(b, c.to); i++) out.push(['s' + i, Math.max(0, (i + .5) * SLICE - s) * .6, i]);
    const R = Math.ceil(this.range / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), p = this.world.route.at(s), fx = Math.sin(p.h), fz = -Math.cos(p.h); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const dx = (cx + i + .5) * CELL - x, dz = (cz + j + .5) * CELL - z, d = Math.hypot(dx, dz); if (d > this.range || dx * fx + dz * fz < -760) continue; out.push(['c' + (cx + i) + ',' + (cz + j), d, cx + i, cz + j]); } return out.sort((a, b) => a[1] - b[1]);
  }
  add(w) { const b = w[0][0] === 's' ? this.world.city.slice(w[2]) : this.world.city.cell(w[2], w[3]), e = { meshes: [], x: b?.x ?? 0, z: b?.z ?? 0, smokes: b?.smokes ?? [] }; if (b) for (const m of [build(b.boxes, false, this.mats), build(b.rounds, true, this.mats)]) if (m) { e.meshes.push(m); this.scene.add(m); } this.on.set(w[0], e); return !!b; }
  // budget: how many blocks may be built now. Returns how much of the wish is done, 0..1.
  update(x, z, s, budget = 2) {
    const list = this.want(x, z, s), keep = new Set(list.map(w => w[0])); let done = 0; for (const w of list) { if (this.on.has(w[0])) { done++; continue; } if (budget > 0) { if (this.add(w)) budget--; done++; } }
    for (const [k, e] of this.on) if (!keep.has(k)) { this.drop(e); this.on.delete(k); } this.smokes.length = 0;
    for (const e of this.on.values()) { const d = Math.hypot(e.x - x, e.z - z), near = d < this.fine, sh = d < this.shade; for (const m of e.meshes) { m.count = near ? m.userData.all : m.userData.main; m.visible = m.count > 0; m.castShadow = sh; } if (d < 2200) for (const q of e.smokes) this.smokes.push(q); } return list.length ? done / list.length : 1;
  }
}
