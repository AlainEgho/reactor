// Surfaces close up. Each layer is one tile of procedural noise: which way the surface leans (normal map), how rough it is (roughness map)
// and how deep it lies (cavity). They sit in one texture array, so one material can wear all of them.
const mod = (a, n) => ((a % n) + n) % n, ease = t => t * t * t * (t * (t * 6 - 15) + 10), clamp = v => Math.max(0, Math.min(1, v));
export const SIZE = 256;
export const LAYER = { concrete: 0, steel: 1, leather: 2, rubber: 3, ground: 4, paint: 5 };
function table(n, seed) { let a = seed; const t = new Float32Array(n * n); for (let i = 0; i < t.length; i++) { a = (a * 16807) % 2147483647; t[i] = a / 2147483647; } return t; }
// Value noise with nx by ny cells that joins up at the edges. x, y: 0..1.
export function tiled(nx, ny, seed) { const N = Math.max(nx, ny), g = table(N, seed); return (x, y) => { const u = x * nx, v = y * ny, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j), at = (p, q) => g[mod(q, ny) * N + mod(p, nx)]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; }
// Several sizes of noise on top of each other.
export function layers(nx, ny, seed, n = 4) { const o = Array.from({ length: n }, (_, i) => tiled(nx << i, ny << i, seed + i * 101)); return (x, y) => { let s = 0, a = .5, w = 0; for (const f of o) { s += a * f(x, y); w += a; a *= .5; } return s / w; }; }
// Cells around scattered points: 0 at a point; second number: how near the border to the next cell.
export function cells(n, seed) { const px = table(n, seed), py = table(n, seed + 17); return (x, y) => { const u = x * n, v = y * n, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) { const k = mod(q, n) * n + mod(p, n), d = Math.hypot(p + px[k] - u, q + py[k] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b - a]; }; }

// height and roughness, 0..1, of every layer; lean: how strongly height tilts the light.
const MAKE = [
  () => { const a = layers(4, 4, 11, 5), pore = cells(26, 5), fine = tiled(128, 128, 9); return { lean: 5, at: (x, y) => { const n = a(x, y), p = clamp((.2 - pore(x, y)[0]) * 6) * (n > .5 ? 1 : .25); return [n * .62 + fine(x, y) * .16 + .2 - p * .45, .55 + .35 * n + .1 * p]; } }; },
  () => { const a = layers(5, 5, 23, 4), brush = tiled(6, 128, 41), rust = layers(7, 7, 71, 4); return { lean: 3.4, at: (x, y) => { const n = a(x, y), r = clamp((rust(x, y) - .6) * 7); return [.5 + n * .3 + brush(x, y) * .1 - r * (.18 + .2 * brush(y, x)), .3 + .3 * n + .4 * r]; } }; },
  () => { const c = cells(30, 3), a = layers(8, 8, 13, 3); return { lean: 5, at: (x, y) => { const [, e] = c(x, y), n = a(x, y); return [clamp(e * 2.6) * .55 + n * .25, .75 - .3 * clamp(e * 2) + .15 * n]; } }; },
  () => { const f = layers(24, 24, 7, 3), rib = x => Math.abs(((x * 16) % 1) - .5) * 2; return { lean: 3, at: (x, y) => { const n = f(x, y); return [n * .5 + .3 * clamp(rib(x) * 2.2), .7 + .3 * n]; } }; },
  () => { const a = layers(3, 3, 31, 6), b = layers(5, 5, 57, 5); return { lean: 9, at: (x, y) => { const r = 1 - Math.abs(a(x, y) * 2 - 1); return [r * r * .7 + b(x, y) * .4, .7 + .3 * b(y, x)]; } }; },
  () => { const w = layers(22, 22, 77, 2), g = table(SIZE, 5); return { lean: 1.5, at: (x, y) => { const f = g[(Math.floor(y * SIZE) * SIZE + Math.floor(x * SIZE)) % g.length]; return [w(x, y) * .8 + f * .05, .4 + .5 * f]; } }; },
];
// rg: slope, b: roughness, a: height. All layers one after another.
export function surfaces(N = SIZE) {
  const out = new Uint8Array(N * N * 4 * MAKE.length), h = new Float32Array(N * N), r = new Float32Array(N * N);
  MAKE.forEach((make, l) => {
    const { at, lean } = make(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) [h[y * N + x], r[y * N + x]] = at((x + .5) / N, (y + .5) / N);
    const H = (x, y) => h[mod(y, N) * N + mod(x, N)]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (l * N * N + y * N + x) * 4; out[k] = 255 * clamp(.5 + (H(x - 1, y) - H(x + 1, y)) * lean * .5); out[k + 1] = 255 * clamp(.5 + (H(x, y - 1) - H(x, y + 1)) * lean * .5); out[k + 2] = 255 * clamp(r[y * N + x]); out[k + 3] = 255 * clamp(h[y * N + x]); }
  });
  return { data: out, size: N, count: MAKE.length };
}
