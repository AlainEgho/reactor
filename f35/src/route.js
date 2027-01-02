// The way through a city: a winding line on the ground. s is the distance flown along it, lat the distance to its right.
// Heading 0 looks along -z and grows to the right. The line never turns back on itself, so a place has one nearest point.
import { clamp } from './math.js';
export const DS = 4;
const RAD = Math.PI / 180;

export class Route {
  // segs: { len, turn (degrees), w (half width kept free), road, water (half widths on the ground), ceil (how high one may fly), d (district) }
  constructor(segs, { before = 900, after = 3200 } = {}) {
    let at = 0; this.segs = segs.map(g => { const o = { road: 30, water: 0, ceil: 165, turn: 0, ...g, s0: at }; at += g.len; o.s1 = at; return o; });
    this.len = at; this.before = before; const n = this.n = Math.ceil((before + at + after) / DS) + 2;
    for (const k of ['X', 'Z', 'H', 'W', 'R', 'Q', 'C']) this[k] = new Float64Array(n);
    let h = 0, x = 0, z = before;
    for (let i = 0; i < n; i++) {
      const s = i * DS - before, g = this.seg(s), u = (s - g.s0) / g.len, k = u > 0 && u < 1 ? g.turn * RAD / g.len * (1 - Math.cos(u * Math.PI * 2)) : 0;
      this.X[i] = x; this.Z[i] = z; this.H[i] = h; this.W[i] = g.w; this.R[i] = g.road; this.Q[i] = g.water; this.C[i] = g.ceil;
      const m = h + k * DS / 2; x += Math.sin(m) * DS; z -= Math.cos(m) * DS; h += k * DS;
    }
    for (const k of ['W', 'R', 'Q', 'C']) this[k] = blur(this[k], k === 'C' ? 34 : 20);
  }
  seg(s) { for (const g of this.segs) if (s < g.s1) return g; return this.segs[this.segs.length - 1]; }
  get(a, s) { const f = clamp((s + this.before) / DS, 0, this.n - 1.001), i = f | 0, t = f - i; return a[i] + (a[i + 1] - a[i]) * t; }
  head(s) { return this.get(this.H, s); } width(s) { return this.get(this.W, s); } roof(s) { return this.get(this.C, s); }
  // The point at s, lat to the right.
  at(s, lat = 0) { const h = this.head(s); return { x: this.get(this.X, s) + Math.cos(h) * lat, z: this.get(this.Z, s) + Math.sin(h) * lat, h }; }
  // Where on the line is this place? hint: where it was a moment ago.
  near(x, z, hint) { let s = hint; for (let i = 0; i < 6; i++) { const h = this.head(s), d = (x - this.get(this.X, s)) * Math.sin(h) - (z - this.get(this.Z, s)) * Math.cos(h); s += clamp(d, -80, 80); if (Math.abs(d) < .01) break; } const h = this.head(s); return { s, lat: (x - this.get(this.X, s)) * Math.cos(h) + (z - this.get(this.Z, s)) * Math.sin(h) }; }
  // The same without a hint; far from the line only the distance is right.
  find(x, z) { let b = 1e18, k = 0; for (let i = 0; i < this.n; i += 12) { const d = (this.X[i] - x) ** 2 + (this.Z[i] - z) ** 2; if (d < b) { b = d; k = i; } } const s = k * DS - this.before, d = Math.sqrt(b); if (d > 420) return { s, lat: d }; return this.near(x, z, s); }
}
function blur(a, r) { const n = a.length, out = new Float64Array(n); let sum = 0; for (let i = -r; i <= r; i++) sum += a[clamp(i, 0, n - 1)]; for (let i = 0; i < n; i++) { out[i] = sum / (2 * r + 1); sum += a[clamp(i + r + 1, 0, n - 1)] - a[clamp(i - r, 0, n - 1)]; } return out; }
