// Builds a city as plain lists of boxes and round shapes along a route. No drawing here, so the rules can test what is solid.
// A block holds: boxes and rounds (numbers for the graphics card), solids (what one can hit) and smokes (chimneys).
import { rng, hash2, clamp, mix } from './math.js';

export const ST = { plain: 0, glass: 1, grid: 2, bands: 3, brick: 4, fins: 5, metal: 6, lattice: 7, light: 8, ad: 9, frame: 10, deck: 11, hazard: 12, leaf: 13, tunnel: 14, pad: 15 };
export const SLICE = 200, CELL = 480, FRONT = 74;
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const HEX = {}; export const hex = c => HEX[c] ??= [1, 3, 5].map(i => lin(parseInt(c.slice(i, i + 2), 16) / 255));

export class Block {
  constructor(x = 0, z = 0) { this.x = x; this.z = z; this.boxes = []; this.rounds = []; this.solids = []; this.smokes = []; this.top = 0; }
  // Three columns (directions times size) and a middle. o: st style, col, seed, glow, x, shape for rounds, solid, late (a detail nobody misses far away).
  put(c, X, Y, Z, size, o) {
    const [w, h, d] = size, col = typeof o.col === 'string' ? hex(o.col) : o.col || [.5, .5, .5], j = o.tint ?? 1, list = o.shape ? this.rounds : this.boxes;
    list.push([X[0] * w, X[1] * w, X[2] * w, Y[0] * h, Y[1] * h, Y[2] * h, Z[0] * d, Z[1] * d, Z[2] * d, c[0], c[1], c[2], o.st ?? 0, o.seed ?? 0, o.glow ?? 0, o.x ?? 0, col[0] * j, col[1] * j, col[2] * j, ...(o.shape || []), o.late ? 1 : 0]);
    const reach = Math.hypot(w, h, d) / 2; this.top = Math.max(this.top, c[1] + Math.abs(Y[1]) * h / 2);
    if (o.solid !== false) this.solids.push({ c, X, Y, Z, h: [w / 2, h / 2, d / 2], r: reach, round: o.shape ? o.shape[0] : undefined, st: o.st ?? 0, kind: o.kind });
    return this;
  }
  // A box standing upright, turned by yaw. at: the middle of its foot.
  box(at, size, yaw = 0, o = {}) { const c = Math.cos(yaw), s = Math.sin(yaw); return this.put([at[0], at[1] + size[1] / 2, at[2]], [c, 0, s], [0, 1, 0], [-s, 0, c], size, o); }
  // shape: how wide the top is, 0 square to 1 round, twist, bulge.
  round(at, size, yaw = 0, o = {}) { return this.box(at, size, yaw, { shape: [1, 1, 0, 0], ...o }); }
  // A beam from a to b.
  beam(a, b, tx, tz = tx, o = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, Y = d.map(v => v / l), k = Math.hypot(Y[0], Y[2]), X = k < .02 ? [1, 0, 0] : [-Y[2] / k, 0, Y[0] / k], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
    return this.put([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], X, Y, Z, [tx, l, tz], o);
  }
}

// How far is a point from the skin of a solid? Negative: inside. Good enough outside corners.
export function gap(q, x, y, z) {
  const dx = x - q.c[0], dy = y - q.c[1], dz = z - q.c[2], a = dx * q.X[0] + dy * q.X[1] + dz * q.X[2], b = dx * q.Y[0] + dy * q.Y[1] + dz * q.Y[2], c = dx * q.Z[0] + dy * q.Z[1] + dz * q.Z[2], ey = Math.abs(b) - q.h[1];
  if (q.round !== undefined) { const k = mix(1, q.round, clamp(b / q.h[1] * .5 + .5, 0, 1)), r = (q.h[0] + q.h[2]) / 2 * k, e = Math.hypot(a, c) - r; return Math.hypot(Math.max(e, 0), Math.max(ey, 0)) + Math.min(0, Math.max(e, ey)); }
  const ex = Math.abs(a) - q.h[0], ez = Math.abs(c) - q.h[2]; return Math.hypot(Math.max(ex, 0), Math.max(ey, 0), Math.max(ez, 0)) + Math.min(0, Math.max(ex, ey, ez));
}

const GLASS = ['#6f8fa6', '#547a92', '#7d98a8', '#8a8f86', '#4d6f78', '#9aa7ad', '#5f6f8c', '#86705a'], STONE = ['#b9b0a2', '#a59a8c', '#c6bfb4', '#8e8a84', '#b2a08a', '#9fa4a6', '#cbb9a0'], BRICK = ['#7d4c3d', '#8b5b49', '#6d4a40', '#94695a', '#a78a72', '#74564b'], STEEL = ['#7d858a', '#8f8a80', '#5f6b70', '#9b6a45', '#4f6a72', '#a39a86'], DARK = ['#2b3138', '#353b42', '#23282f', '#3b3a40'];
export const NEON = ['#ff2f7d', '#21d4ff', '#ffb020', '#7a5cff', '#3dffa2', '#ff5a24'];
// What each part of town looks like. h: heights, plot: widths along the road, gap between plots, far: heights behind the first row.
const TOWN = {
  down: { h: [110, 300], plot: [34, 58], gap: [2, 9], far: [50, 250], st: [1, 1, 1, 5, 3, 2], tree: .6, ad: .34 },
  mid: { h: [55, 150], plot: [30, 52], gap: [3, 14], far: [22, 110], st: [1, 3, 2, 2, 4, 5], tree: 1, ad: .25 },
  home: { h: [20, 62], plot: [24, 44], gap: [4, 16], far: [10, 44], st: [4, 4, 2, 2, 3], tree: 1.8, ad: .08 },
  build: { h: [45, 170], plot: [32, 54], gap: [6, 20], far: [20, 120], st: [10, 2, 3, 1, 10], tree: .3, ad: .12 },
  work: { h: [14, 46], plot: [36, 70], gap: [4, 18], far: [10, 40], st: [6, 6, 6, 3], tree: 0, ad: .05 },
  future: { h: [170, 430], plot: [38, 62], gap: [4, 16], far: [90, 360], st: [5, 5, 1, 5], tree: .5, ad: .4 },
  air: { h: [12, 24], plot: [50, 80], gap: [24, 70], far: [9, 30], st: [6, 1, 3], tree: .3, ad: 0 },
  bay: null, sea: null,
};

const wall = (st, r) => st === ST.glass ? r.pick(GLASS) : st === ST.fins ? r.pick(DARK) : st === ST.brick ? r.pick(BRICK) : st === ST.metal ? r.pick(STEEL) : r.pick(STONE);
// Things on a flat roof.
function roof(B, x, y, z, w, d, yaw, r, o = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + c * a - s * b, y, z + s * a + c * b], spot = k => at(r.in(-.5, .5) * w * k, r.in(-.5, .5) * d * k); if (w < 9 || d < 9) return;
  B.box(at(r.in(-.12, .12) * w, r.in(-.12, .12) * d), [w * r.in(.25, .5), r.in(3, 6.5), d * r.in(.25, .5)], yaw, { st: ST.metal, col: r.pick(STEEL), seed: r(), late: y < 90 });
  for (let i = r.int(1, 4); i--;) B.box(spot(.72), [r.in(2, 4.5), r.in(1.4, 3), r.in(2, 5)], yaw, { col: '#a8acac', seed: r(), solid: false, late: true });
  if (o.tank ?? r.chance(.16)) B.round(spot(.6), [5, 6.5, 5], 0, { col: '#7a5a40', seed: r(), late: true });
  if (o.pad ?? (y > 100 && w > 24 && d > 24 && r.chance(.22))) B.round(at(0, 0).map((v, i) => i === 1 ? y + 6.4 : v), [Math.min(w, d) * .62, .8, Math.min(w, d) * .62], yaw, { st: ST.pad, col: '#3c4247', seed: r() });
  else if (y > 70 && r.chance(.55)) { const h = r.in(12, 34), p = spot(.3); B.box(p, [.7, h, .7], yaw, { st: ST.plain, col: '#9aa0a3', seed: r() }); B.box([p[0], y + h, p[2]], [1.3, 1.3, 1.3], yaw, { st: ST.light, col: '#ff2418', glow: 9, x: 1, seed: r(), solid: false }); }
}
// One building. w along the road, d away from it.
function tower(B, x, z, w, d, h, yaw, r, T, o = {}) {
  const st = o.st ?? r.pick(T.st), col = wall(st, r), tint = r.in(.8, 1.15), seed = r(), look = { st, col, tint, seed, x: r() }, c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, y = 0) => [x + c * a - s * b, y, z + s * a + c * b], neon = T === TOWN.future ? r.pick(NEON) : null, q = r();
  if (neon) look.glow = 1 + NEON.indexOf(neon);
  if (st === ST.metal) { B.box(at(0, 0), [w, h, d], yaw, look); if (r.chance(.5)) for (let i = 0; i < 3; i++) B.round(at((i - 1) * w * .28, 0, h), [3, r.in(4, 9), 3], 0, { col: '#8b8f90', seed: r(), late: true }); else roof(B, x, h, z, w, d, yaw, r, { tank: r.chance(.3) }); return h; }
  if (st === ST.frame) { B.box(at(0, 0), [w, h, d], yaw, look); B.box(at(w * .5 + 2, d * .2), [3, h + 6, 3], yaw, { st: ST.lattice, col: '#d98c1f', seed: r() }); return h; }
  if (h < 45 || q < .24) { B.box(at(0, 0), [w, h, d], yaw, look); roof(B, x, h, z, w, d, yaw, r); return h; }
  if (q < .5) { // steps back as it rises
    const n = r.int(2, 4); let y = 0, a = w, b = d; for (let i = 0; i < n; i++) { const t = i === n - 1 ? h - y : h * r.in(.28, .5) * (1 - i * .2); B.box(at(0, 0, y), [a, t, b], yaw, look); y += t; if (i < n - 1) { a *= r.in(.68, .88); b *= r.in(.68, .88); } if (y >= h) break; } roof(B, x, y, z, a, b, yaw, r); return y; }
  if (q < .66) { // a tower on a base
    const p = r.in(14, 26); B.box(at(0, 0), [w, p, d], yaw, { ...look, st: ST.bands, col: r.pick(STONE) }); const a = w * r.in(.6, .8), b = d * r.in(.6, .8); B.box(at(0, 0, p), [a, h - p, b], yaw, look); roof(B, x, h, z, a, b, yaw, r); return h; }
  if (q < .78) { const e = Math.min(w, d); B.round(at(0, 0), [e, h, e], yaw, { ...look, st: st === ST.brick ? ST.bands : st, shape: [r.chance(.5) ? 1 : r.in(.6, .9), 1, 0, 0] }); B.round(at(0, 0, h), [e * .5, 5, e * .5], 0, { st: ST.metal, col: '#6c7478', seed: r() }); return h; }
  if (q < .9) { const t = r.chance(.5), e = Math.min(w, d); B.round(at(0, 0), [t ? e : w, h, t ? e : d], yaw, { ...look, st: st === ST.brick ? ST.grid : st, shape: [r.in(.45, .8), 0, t ? r.in(.5, 1.5) * (r.chance(.5) ? 1 : -1) : 0, 0] }); const m = r.in(18, 50); B.box(at(0, 0, h), [1.4, m, 1.4], yaw, { col: '#aeb4b6' }); B.box(at(0, 0, h + m), [1.6, 1.6, 1.6], yaw, { st: ST.light, col: '#ff2418', glow: 9, x: 1, seed: r(), solid: false }); return h + m; }
  const a = w * .4; for (const k of [-1, 1]) { B.box(at(k * w * .3, 0), [a, h * (k > 0 ? 1 : .88), d * .8], yaw, look); roof(B, ...[at(k * w * .3, 0)].map(p => [p[0], h * (k > 0 ? 1 : .88), p[2]])[0], a, d * .8, yaw, r, { pad: false }); } B.box(at(0, 0, h * .55), [w * .3, 9, d * .3], yaw, { ...look, st: ST.glass }); return h;
}
const tree = (B, x, z, r, k = 1) => { const h = r.in(6, 12) * k, w = h * r.in(.6, .85); B.box([x, 0, z], [.5, h * .5, .5], 0, { col: '#4a3828', solid: false, late: true }); B.round([x, h * .28, z], [w, h * .8, w], r() * 6, { st: ST.leaf, col: r.pick(['#3f5e2c', '#4d6b30', '#35562f', '#5d6e33']), seed: r(), shape: [1, 1, 0, 1], solid: false, late: true }); };

// Everything that can stand in or over the way. f: what the level asks for; P(s, lat, y): a place on the route.
const PARTS = {
  // A suspension bridge across the way: one flies under it, or over between its towers.
  hang(B, { P, yaw, W }, f) {
    const y = f.y ?? 56, t = f.h ?? 150, a = W - 14, out = W + 190, o = { st: ST.plain, col: f.col ?? '#b8452c' }; B.box(P(0, 0, y), [out * 2, 4.5, 24], yaw, { st: ST.deck, col: '#55585a', kind: 'bridge' });
    for (const k of [-1, 1]) { for (const e of [-11, 11]) { B.box(P(e, k * a, 0), [7, t, 5], yaw, o); } for (const q of [y + 26, y + 56, t - 6]) if (q < t) B.box(P(0, k * a, q), [6, 6, 22], yaw, o); B.box(P(0, k * a, t), [2, 2, 2], yaw, { st: ST.light, col: '#ff2418', glow: 9, x: 1, seed: .3, solid: false });
      for (const e of [-11, 11]) { const low = y + 13; let was = null; for (let i = 0; i <= 8; i++) { const u = i / 8, p = P(e, k * a * (1 - u), low + (t - low) * (1 - u) ** 2); if (was) B.beam(was, p, 1.1, 1.1, o); was = p; if (i && i < 8) B.beam(P(e, k * a * (1 - u), y + 4), p, .35, .35, { ...o, solid: false, late: true }); } B.beam(P(e, k * a, t), P(e, k * out, y + 4), 1.1, 1.1, o); } }
  },
  // A lattice bridge on piers.
  truss(B, { P, yaw, W }, f) {
    const y = f.y ?? 34, out = W + 60; B.box(P(0, 0, y), [out * 2, 3, 18], yaw, { st: ST.deck, col: '#55585a', kind: 'bridge' }); for (const e of [-9, 9]) B.box(P(e, 0, y + 3), [out * 2, 10, 1], yaw, { st: ST.lattice, col: f.col ?? '#3f6a66', x: 1 });
    for (const k of f.piers ?? [-.55, .55]) { B.box(P(0, k * W, 0), [6, y, 14], yaw, { col: '#8d8a82' }); }
  },
  // A glass bridge between two towers.
  sky(B, { P, yaw, W }, f) { const y = f.y ?? 90, t = f.t ?? 10; B.box(P(0, 0, y), [(W + 24) * 2, t, f.d ?? 14], yaw, { st: f.st ?? ST.glass, col: '#8fb0c0', seed: f.y * .137 % 1, glow: f.glow ?? 0, kind: 'skybridge' }); for (const e of [0, t]) B.box(P(0, 0, y + e - .5), [(W + 24) * 2, 1, (f.d ?? 14) + 1.5], yaw, { st: ST.light, col: f.neon ?? '#ffd9a0', glow: f.neon ? 3 : 1.2, x: 2, solid: false }); },
  // A crane with a load hanging over the way.
  crane(B, { P, yaw, W }, f) {
    const k = f.side ?? 1, h = f.h ?? 118, a = k * (W - 5), tip = k * (f.tip ?? -.15) * W, col = f.col ?? '#e0a021', load = f.load ?? .55, x = mix(a, tip, .8), low = h * (1 - load); B.box(P(0, a, 0), [4, h + 8, 4], yaw, { st: ST.lattice, col }); B.beam(P(0, k * (W + 34), h), P(0, tip, h), 3, 3, { st: ST.lattice, col }); B.box(P(0, k * (W + 28), h - 8), [8, 8, 5], yaw, { col: '#7c8084' }); B.box(P(3, a - k * 3, h - 4), [3, 4, 3], yaw, { st: ST.glass, col: '#8899a0' }); B.beam(P(0, a, h + 14), P(0, tip * .9, h + 1), .4, .4, { col: '#3a3f44', solid: false }); B.beam(P(0, a, h), P(0, a, h + 15), 2, 2, { st: ST.lattice, col });
    B.beam(P(0, x, low), P(0, x, h), .5, .5, { col: '#26292c' }); B.box(P(0, x, low - 7), [13, 7, 6], yaw + .3, { st: ST.hazard, col: '#d8d2c4', kind: 'load' }); B.box(P(0, tip, h + 1.5), [1.2, 1.2, 1.2], yaw, { st: ST.light, col: '#ff2418', glow: 9, x: 1, seed: .6, solid: false });
  },
  // A tower standing in the middle: pass left or right.
  island(B, { P, yaw }, f, r) { const w = f.w ?? 28, h = f.h ?? 210, p = P(0, f.lat ?? 0, 0); B.box(p, [w, h, w], yaw, { st: f.st ?? ST.fins, col: '#2b3138', seed: r(), glow: f.glow ?? 2, x: r() }); B.box(P(0, f.lat ?? 0, h), [w * .6, 14, w * .6], yaw, { st: ST.light, col: '#ffb020', glow: 1.6, x: 2 }); B.box(P(w / 2 + .6, f.lat ?? 0, 30), [5, 60, .8], yaw, { st: ST.light, col: '#ffb020', glow: 2.4, x: 2, solid: false }); },
  // Pipes across the way, held by lattice legs.
  pipes(B, { P, yaw, W }, f, r) { const y = f.y ?? 40, out = W + 22; for (let i = 0; i < (f.n ?? 3); i++) B.beam(P((i - 1) * 5.5, -out, y + (i % 2) * 3), P((i - 1) * 5.5, out, y + (i % 2) * 3), 4, 4, { st: ST.plain, col: r.pick(['#8c8f8c', '#a3532c', '#6d7f84']), shape: [1, 1, 0, 0], kind: 'pipe' }); for (const k of [-1, 1]) B.box(P(0, k * (W - 3), 0), [4, y + 6, 15], yaw, { st: ST.lattice, col: '#5c6468' }); B.box(P(8.4, 0, y - .6), [out * 2, .7, .7], yaw, { st: ST.light, col: '#ff7a24', glow: 3, x: 2, solid: false }); },
  // A chimney.
  stack(B, { P }, f, r) { const h = f.h ?? 150, w = f.w ?? 15, p = P(0, f.lat ?? 0, 0); B.round(p, [w, h, w], 0, { st: ST.hazard, col: '#b8b2a8', seed: .5, x: 1, shape: [.66, 1, 0, 0], kind: 'chimney' }); for (const y of [h * .5, h - 1]) B.round([p[0], y, p[2]], [w * .95, 1.2, w * .95], 0, { st: ST.light, col: '#ff2418', glow: 6, x: 1, seed: r(), solid: false }); B.smokes.push({ x: p[0], y: h + 2, z: p[2], r: w * .3, fire: !!f.fire }); },
  // A covered stretch, in pieces. The pieces before and after know nothing of each other.
  tube(B, { P, yaw, W }, f) {
    const h = f.h ?? 56, l = f.l; for (const k of [-1, 1]) { B.box(P(0, k * (W + 5), 0), [10, h, l + .6], yaw, { st: ST.tunnel, col: f.col ?? '#4b5258', x: k > 0 ? 1 : 0, glow: f.glow ?? 0, kind: 'tunnel' }); if (f.i % 2) { B.box(P(0, k * (W - .4), 0), [1.4, h, 2.2], yaw, { col: '#30363b', solid: false }); B.box(P(0, k * (W - 1.2), 2), [.4, h - 6, .7], yaw, { st: ST.light, col: f.neon ?? '#ffc27a', glow: 7, x: 2, solid: false }); } }
    B.box(P(0, 0, h), [(W + 10) * 2, 9, l + .6], yaw, { st: ST.tunnel, col: f.col ?? '#4b5258', x: .5, kind: 'tunnel' }); if (f.i % 2) { B.box(P(0, 0, h - 1.4), [W * 2, 1.4, 2.2], yaw, { col: '#30363b', solid: false }); B.box(P(0, 0, h - 1.9), [W * 1.9, .5, .8], yaw, { st: ST.light, col: f.neon ?? '#ffc27a', glow: 7, x: 2, solid: false }); }
    if (f.end) { B.box(P(f.end * l * .5, 0, h + 9), [(W + 34) * 2, 12, 5], yaw, { st: ST.hazard, col: '#c9c2b2', kind: 'tunnel' }); for (const k of [-1, 1]) B.box(P(f.end * l * .5, k * (W + 20), 0), [28, h + 10, 6], yaw, { st: ST.bands, col: '#8f8b84', seed: .4, kind: 'tunnel' }); B.box(P(f.end * (l * .5 + 3), 0, h + 11), [W * 1.3, 6, .6], yaw, { st: ST.light, col: f.neon ?? '#ffb020', glow: 3.4, x: 2, solid: false }); }
    else if (f.i % 3 === 1) B.box(P(0, (f.i % 2 ? 1 : -1) * W * .4, h + 9), [W * .9, 30 + (f.i * 37 % 70), l * 1.9], yaw, { st: f.i % 2 ? ST.glass : ST.bands, col: '#87929a', seed: f.i * .13 % 1, x: .4 });
  },
  // A great ring around the way.
  ring(B, { P, yaw, W }, f) { const R = f.r ?? W * .95, y = f.y ?? R * .78, n = 28, neon = f.neon ?? '#21d4ff'; let was = null, w2 = null; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, p = P(0, Math.sin(a) * R, y + Math.cos(a) * R), q = P(-4.2, Math.sin(a) * (R - 3.4), y + Math.cos(a) * (R - 3.4)); if (was && Math.max(p[1], was[1]) > 0) { B.beam(was, p, 8, 7, { st: ST.metal, col: '#39424c', kind: 'ring' }); B.beam(w2, q, .7, .7, { st: ST.light, col: neon, glow: 6, x: 2, solid: false }); } was = p; w2 = q; } },
  // A road on columns running along the way.
  via(B, { P, yaw }, f) { const y = f.y ?? 24; B.box(P(0, f.lat ?? 0, y), [20, 2.6, f.l + .5], yaw, { st: ST.deck, col: '#5a5d5f', x: 1, kind: 'road' }); for (const k of [-1, 1]) B.box(P(0, (f.lat ?? 0) + k * 9.8, y + 2.6), [.5, 1.2, f.l + .5], yaw, { col: '#a7a59e', solid: false }); if (f.i % 2 === 0) { B.box(P(0, f.lat ?? 0, 0), [5, y, 5], yaw, { col: '#8d8a82' }); B.box(P(0, f.lat ?? 0, y - 3), [17, 3, 5], yaw, { col: '#8d8a82' }); } },
  // A screen as big as a house, turned towards whoever comes.
  ad(B, { P, yaw, W }, f, r) { const k = f.side ?? 1, w = f.w ?? 34, h = f.h ?? 20, y = f.y ?? 46, p = P(0, k * (W + 1), y); B.box(p, [w, h, 1.6], yaw + k * .45, { st: ST.ad, col: r.pick(NEON), seed: f.seed ?? r(), glow: 1, kind: 'screen' }); B.box(P(3, k * (W + 7), 0), [2, y + h * .5, 2], yaw, { st: ST.lattice, col: '#4b5156' }); },
  // A mast of lattice, outside the way.
  mast(B, { P, yaw, W }, f) { const k = f.side ?? 1, h = f.h ?? 250, a = k * (W + (f.off ?? 26)); B.box(P(0, a, 0), [9, h * .5, 9], yaw, { st: ST.lattice, col: '#c8452e' }); B.box(P(0, a, h * .5), [5, h * .35, 5], yaw, { st: ST.lattice, col: '#dedad0' }); B.box(P(0, a, h * .85), [1.2, h * .15, 1.2], yaw, { col: '#c8452e' }); for (const q of [.5, .85, 1]) B.box(P(0, a, h * q), [2, 2, 2], yaw, { st: ST.light, col: '#ff2418', glow: 10, x: 1, seed: q, solid: false }); },
  // The airport: runway lights, terminal, control tower, parked airliners.
  port(B, { P, yaw, W }, f, r) {
    if (f.i === 0) { for (const k of [-1, 1]) B.box(P(0, k * 34, 0), [1.1, 1, 1.1], yaw, { st: ST.light, col: '#fff0c8', glow: 6, x: 2, solid: false }); return; }
    if (f.i === 1) { B.box(P(0, W + 40, 0), [46, 20, 300], yaw, { st: ST.glass, col: '#9fb4bd', seed: .2 }); B.box(P(0, W + 40, 20), [54, 2, 310], yaw, { col: '#e6e6e0' }); B.round(P(110, W + 26, 0), [11, 62, 11], 0, { st: ST.plain, col: '#d8d4ca', shape: [.7, 1, 0, 0] }); B.round(P(110, W + 26, 62), [20, 9, 20], 0, { st: ST.glass, col: '#5f8496', seed: .4, shape: [1.25, 1, 0, 0] }); B.round(P(110, W + 26, 71), [22, 1.4, 22], 0, { col: '#e6e6e0' }); return; }
    const a = k => W - 6 + k, h = yaw + Math.PI / 2, body = { col: '#eceae4', seed: 0 }, c = r.pick(['#1e6fb8', '#d8432a', '#168a6a', '#e0a021']); B.beam(P(20, a(0), 5), P(-14, a(0), 5), 5, 5, { ...body, shape: [1, 1, 0, 0] }); B.beam(P(-14, a(0), 5), P(-20, a(0), 4.6), 4.9, 4.9, { ...body, shape: [.3, 1, 0, 0] }); B.beam(P(20, a(0), 5), P(30, a(0), 6.4), 4.9, 4.9, { ...body, shape: [.2, 1, 0, 0] }); for (const k of [-1, 1]) { B.beam(P(-2, a(k * 2), 4), P(9, a(k * 18), 5), 6, .6, { ...body, solid: false }); B.beam(P(-4, a(k * 8), 2.6), P(1, a(k * 8), 2.6), 2.6, 2.6, { col: '#8c9296', shape: [1, 1, 0, 0], solid: false }); } B.box(P(26, a(0), 7), [.7, 8, 5], yaw, { col: c });
  },
  // Tanks, a flare stack and tangled steel beside the way.
  plant(B, { P, yaw, W }, f, r) { const k = f.side ?? 1; for (let i = 0; i < 3; i++) { const w = r.in(18, 28); B.round(P(i * 32 - 32, k * (W + 20 + r.in(0, 6)), 0), [w, r.in(14, 24), w], 0, { st: ST.metal, col: r.pick(['#a9a59a', '#8d9596', '#b5a890']), seed: r(), kind: 'tank' }); } const h = r.in(90, 140), p = P(r.in(-20, 20), k * (W + 42), 0); B.box(p, [7, h, 7], yaw, { st: ST.lattice, col: '#6a5548' }); B.smokes.push({ x: p[0], y: h + 3, z: p[2], r: 3, fire: true }); for (let i = 0; i < 5; i++) { const y = r.in(8, 40); B.beam(P(-50, k * (W + r.in(8, 34)), y), P(50, k * (W + r.in(8, 34)), y + r.in(-6, 6)), 2.2, 2.2, { col: '#7d8486', shape: [1, 1, 0, 0], late: true }); } for (let i = 0; i < 7; i++) B.box(P(r.in(-50, 50), k * (W + r.in(7, 12)), r.in(8, 60)), [1, 1, 1], yaw, { st: ST.light, col: r.pick(['#ffb24a', '#ff8a2a', '#cfe8ff']), glow: 9, x: 2, solid: false }); },
  // Cooling towers.
  cool(B, { P, W }, f) { const k = f.side ?? 1, p = P(0, k * (W + 48), 0); B.round(p, [74, 62, 74], 0, { col: '#aaa59a', seed: .3, shape: [.66, 1, 0, 0] }); B.round([p[0], 62, p[2]], [49, 34, 49], 0, { col: '#aaa59a', seed: .3, shape: [1.14, 1, 0, 0] }); B.smokes.push({ x: p[0], y: 98, z: p[2], r: 18, white: true }); },
};

export class City {
  constructor(route, { seed = 1, parts = [], shore = null, end = null } = {}) {
    this.route = route; this.seed = seed; this.shore = shore; this.end = end; this.cells = new Map(); this.n = Math.ceil(route.len / SLICE); this.from = -3; this.to = this.n + 12; this.slices = new Map();
    this.byS = new Map(); for (const f of parts.flatMap(p => this.spread(p))) { const i = Math.floor(f.s / SLICE); (this.byS.get(i) ?? this.byS.set(i, []).get(i)).push(f); }
  }
  // Long things become a row of pieces.
  spread(p) {
    if (p.k === 'tunnel') { const l = 16, n = Math.round((p.s1 - p.s0) / l); return Array.from({ length: n }, (_, i) => ({ ...p, k: 'tube', s: p.s0 + (i + .5) * l, l, i, end: i === 0 ? -1 : i === n - 1 ? 1 : 0 })); }
    if (p.k === 'road') { const l = 20, n = Math.round((p.s1 - p.s0) / l); return Array.from({ length: n }, (_, i) => ({ ...p, k: 'via', s: p.s0 + (i + .5) * l, l, i })); }
    if (p.k === 'airport') return [...Array.from({ length: Math.floor((p.s1 - p.s0) / 30) }, (_, i) => ({ k: 'port', i: 0, s: p.s0 + i * 30 })), { k: 'port', i: 1, s: (p.s0 + p.s1) / 2 }, ...Array.from({ length: 6 }, (_, i) => ({ k: 'port', i: 2, s: p.s0 + 120 + i * 90 }))];
    return [p];
  }
  // Is there ground here to build on?
  land(x, z) { if (this.shore !== null && z > this.shore) return false; if (this.end !== null && z < this.end) return false; return true; }
  slice(i) { if (i < this.from || i > this.to) return null; let b = this.slices.get(i); if (!b) this.slices.set(i, b = this.makeSlice(i)); return b; }
  makeSlice(i) {
    const R = this.route, r = rng(this.seed * 7919 + i * 104729), s0 = i * SLICE, mid = R.at(s0 + SLICE / 2), B = new Block(mid.x, mid.z), place = (s, lat, y = 0) => { const p = R.at(s, lat); return [p.x, y, p.z]; }, tubes = this.byS.get(i)?.filter(f => f.k === 'tube') ?? [];
    for (const k of [-1, 1]) { // the first row of houses, face to the route
      let s = s0 + hash2(i, k, this.seed) * 8; while (s < s0 + SLICE - 16) {
        const g = R.seg(s), T = TOWN[g.d]; if (!T) { s += 40; continue; } let w = Math.min(r.in(...T.plot), s0 + SLICE - s); if (w < 16) break; const m = s + w / 2, W = R.width(m), q = R.at(m), deep = r.in(34, 54), in_ = tubes.some(f => Math.abs(f.s - m) < 40), open = r.chance(T === TOWN.home ? .14 : .07) && !in_, back = (in_ ? 42 : 7) + deep / 2 + (r.chance(.25) ? r.in(2, 9) : 0), turn = Math.abs(R.head(s + w) - R.head(s)), p = place(m, k * (W + back + turn * 20));
        s += w + r.in(...T.gap); if (!this.land(p[0], p[2])) continue;
        if (open) { for (let n = 0; n < 6; n++) { const t = place(m + r.in(-.45, .45) * w, k * (W + r.in(6, deep))); tree(B, t[0], t[2], r, 1.2); } continue; }
        const near = T.h[0] + (T.h[1] - T.h[0]) * r() ** 1.5, top = tower(B, p[0], p[2], w, deep, near, q.h, r, T); if (r.chance(T.ad) && near > 40) { const h = r.in(12, 26), a = place(m, k * (W + back - deep / 2 - .9)), y = r.in(.3, .75) * near; if (r.chance(.45)) { const c = place(s - w * .9, k * (W + back - deep / 2 - 5)); B.box([c[0], Math.min(y, 110), c[2]], [9, h * 1.7, 1.4], q.h, { st: ST.ad, col: r.pick(NEON), seed: r(), glow: 1, x: 1 }); } else B.box([a[0], Math.min(y, 120), a[2]], [1, h, w * r.in(.5, .85)], q.h, { st: ST.ad, col: r.pick(NEON), seed: r(), glow: 1 }); } this.high = Math.max(this.high || 0, top);
      }
    }
    for (let s = s0 + 12.5; s < s0 + SLICE; s += 25) { const g = R.seg(s), T = TOWN[g.d], W = R.width(s), q = R.at(s), road = R.get(R.R, s), water = R.get(R.Q, s), edge = Math.max(road, water) + 4; if (!T || !this.land(q.x, q.z) || tubes.length || T === TOWN.air) continue;
      for (const k of [-1, 1]) { if (edge < W - 2) { const p = place(s, k * edge), a = place(s, k * (edge - 3.2)); if (Math.round(s / 25) % 2) { B.box(p, [.35, 10, .35], q.h, { col: '#41474b', solid: false, late: true }); B.beam([p[0], 10, p[2]], [a[0], 10.4, a[2]], .25, .25, { col: '#41474b', solid: false, late: true }); B.box([a[0], 9.9, a[2]], [1.5, .3, .6], q.h, { st: ST.light, col: '#ffc98a', glow: 9, x: 3, solid: false, late: true }); } else if (r.chance(.95 * Math.min(1, T.tree))) tree(B, p[0], p[2], r); } for (let n = 0; n < T.tree * 2.4; n++) if (r.chance(.6) && W - 4 > edge) { const p = place(s + r.in(-9, 9), k * r.in(edge, W + 3)); tree(B, p[0], p[2], r, .9); } }
      if (!water && road > 24 && T !== TOWN.work && r.chance(.8)) { const p = place(s, 0); tree(B, p[0], p[2], r, .8); } }
    for (const f of this.byS.get(i) ?? []) { const W = R.width(f.s), yaw = R.head(f.s); PARTS[f.k](B, { W, yaw, P: (ds, lat, y = 0) => { const p = R.at(f.s, lat); return [p.x - Math.sin(p.h) * -ds, y, p.z - Math.cos(p.h) * ds]; } }, f, r); }
    return B;
  }
  // The town further back: a plain grid of streets, 120 m apart.
  cell(ix, iz) {
    const key = ix + ',' + iz; if (this.cells.has(key)) return this.cells.get(key); const x0 = ix * CELL, z0 = iz * CELL, near = this.route.find(x0 + CELL / 2, z0 + CELL / 2); let B = null;
    if (Math.abs(near.lat) < 2700) { B = new Block(x0 + CELL / 2, z0 + CELL / 2); B.far = Math.abs(near.lat); const r = rng(hash2(ix, iz, this.seed) * 4e9);
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        const cx = x0 + 60 + a * 120, cz = z0 + 60 + b * 120, n = r.pick([1, 2, 2, 4, 4]), lots = n === 1 ? [[0, 0, 84, 84]] : n === 2 ? (r.chance(.5) ? [[-24, 0, 40, 88], [24, 0, 40, 88]] : [[0, -24, 88, 40], [0, 24, 88, 40]]) : [[-24, -24, 40, 40], [24, -24, 40, 40], [-24, 24, 40, 40], [24, 24, 40, 40]], core = hash2(ix * 4 + a >> 1, iz * 4 + b >> 1, 5), park = r.chance(.06);
        for (const [dx, dz, w, d] of lots) { const x = cx + dx, z = cz + dz; if (!this.land(x, z + 60) || !this.land(x, z - 60)) continue; const q = B.far > 1200 ? near : this.route.find(x, z), g = this.route.seg(clamp(q.s, 0, this.route.len)), T = TOWN[g.d] || TOWN.mid, lat = Math.abs(q.lat), W = this.route.width(q.s); if (lat < W + FRONT + Math.max(w, d) * .62) continue;
          if (park) { for (let k = 0; k < 7; k++) tree(B, x + r.in(-.5, .5) * w, z + r.in(-.5, .5) * d, r, 1.3); continue; } const fall = clamp(1.15 - lat / 2600, .25, 1), h = T.far[0] + (T.far[1] - T.far[0]) * r() ** 2.2 * (core > .6 ? 1 : .45) * fall, k = n === 1 && h > 60 ? .55 : 1; tower(B, x, z, w * k * r.in(.84, 1), d * k * r.in(.84, 1), Math.max(9, h), 0, r, T); }
      }
      if (!B.boxes.length) B = null; }
    this.cells.set(key, B); if (this.cells.size > 900) this.cells.delete(this.cells.keys().next().value); return B;
  }
  // Calls fn for every solid that could matter around a place. s: how far along the route it is.
  around(x, z, s, fn) { const i = Math.floor(s / SLICE); for (let k = i - 1; k <= i + 1; k++) { const b = this.slice(k); if (b) for (const q of b.solids) fn(q); } const cx = Math.floor((x - 60) / CELL), cz = Math.floor((z - 60) / CELL), ex = Math.floor((x + 60) / CELL), ez = Math.floor((z + 60) / CELL); for (let a = cx; a <= ex; a++) for (let b = cz; b <= ez; b++) { const c = this.cell(a, b); if (c) for (const q of c.solids) fn(q); } }
  // The distance to the nearest solid, no further than far.
  clear(x, y, z, s, far = 30) { let d = far; this.around(x, z, s, q => { const e = Math.hypot(x - q.c[0], y - q.c[1], z - q.c[2]) - q.r; if (e < d) { const g = gap(q, x, y, z); if (g < d) d = g; } }); return Math.min(d, y); }
}

// A line through the level that touches nothing, swinging from side to side. Gates, sparks, the rival and the test pilot all use it.
export function plan(city, { seed = 1, step = 20, room = 17, low = 20 } = {}) {
  const R = city.route, r = rng(seed * 31 + 7), LAT = [-.72, -.54, -.36, -.18, 0, .18, .36, .54, .72], YS = [22, 32, 42, 54, 68, 84, 100, 118, 136, 154], n = Math.ceil((R.len + 900) / step), N = LAT.length * YS.length, cost = [], from = [];
  const inWay = new Map(); const solids = i => inWay.get(i) ?? inWay.set(i, (city.slice(i)?.solids ?? []).filter(q => { const a = R.near(q.c[0], q.c[2], i * SLICE + 100); return Math.abs(a.lat) - q.r < R.width(a.s) || q.r > 60; })).get(i);
  const open = (s, lat, y) => { const p = R.at(s, lat), i = Math.floor(s / SLICE); let d = 99; for (let k = i - 1; k <= i + 1; k++) for (const q of solids(k)) { if (Math.hypot(p.x - q.c[0], y - q.c[1], p.z - q.c[2]) - q.r > room + 6) continue; d = Math.min(d, gap(q, p.x, y, p.z)); } return d; };
  let a = r.in(0, 6), b = r.in(0, 6), last = new Float64Array(N).fill(1e9); last[4 + 3 * LAT.length] = 0;
  for (let i = 0; i < n; i++) {
    const s = i * step, W = R.width(s), roof = R.roof(s) - 8, wl = Math.sin(s / 310 + a) * .5 + Math.sin(s / 173 + b) * .2, wy = mix(low, Math.min(roof, 130), .45 + .33 * Math.sin(s / 420 + b) + .15 * Math.sin(s / 211 + a)), c = new Float64Array(N), f = new Int16Array(N);
    for (let y = 0; y < YS.length; y++) for (let x = 0; x < LAT.length; x++) { const k = y * LAT.length + x; let best = 1e9, bi = -1; for (let yy = Math.max(0, y - 1); yy <= Math.min(YS.length - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(LAT.length - 1, x + 1); xx++) { const j = yy * LAT.length + xx, v = last[j] + (yy !== y ? 1.1 : 0) + (xx !== x ? .7 : 0); if (v < best) { best = v; bi = j; } }
      let own = Math.abs(LAT[x] - wl) * 1.1 + Math.abs(YS[y] - wy) * .016; if (YS[y] > roof) own += 30 + (YS[y] - roof) * 3; if (best < 1e8) { const d = Math.min(...[-40, -28, -14, 0, 14, 28].map(e => open(s + e, LAT[x] * W, YS[y]) + Math.abs(e) * .06)); if (d < room) own += (room - d) * 9 + 40; } c[k] = best + own; f[k] = bi; }
    cost.push(c); from.push(f); last = c;
  }
  let k = 0; for (let i = 0; i < N; i++) if (last[i] < last[k]) k = i; const lat = new Float64Array(n), ys = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { lat[i] = LAT[k % LAT.length] * R.width(i * step); ys[i] = YS[Math.floor(k / LAT.length)]; k = from[i][k]; }
  for (let p = 0; p < 2; p++) for (const q of [lat, ys]) { const o = q.slice(); for (let i = 1; i < n - 1; i++) q[i] = (o[i - 1] + o[i] * 2 + o[i + 1]) / 4; }
  return { step, lat, y: ys, at(s) { const f = clamp(s / step, 0, n - 1.001), i = f | 0, t = f - i; return { lat: mix(lat[i], lat[i + 1], t), y: mix(ys[i], ys[i + 1], t) }; }, room: (s, l, y) => open(s, l, y) };
}
