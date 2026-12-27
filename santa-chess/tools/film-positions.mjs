// Looks for games in which three good captures follow one another in the middle of the board, for the film. Usage: node tools/film-positions.mjs world seed
import { Game, from, to, captured, promo, isEp, P, N, B, R, Q, K, name } from '../src/engine.js';
// who strikes whom: side 1, side -1, side 1
export const SPEC = { xmas: [[K, [N, B, Q]], [N, [B, R, Q]], [N, [Q, R, B, N]]], war: [[R, [N, B, Q]], [K, [R, B, N]], [N, [Q, R, B]]], scots: [[K, [N, B, R]], [N, [B, R, Q]], [Q, [N, R, B]]], norse: [[R, [B, N, Q]], [Q, [R, N, B]], [K, [N, B, R, Q]]], orcs: [[N, [B, R, Q]], [K, [N, B, R]], [R, [Q, N, B]]] };
const [, , world, seed = '1'] = process.argv; let s = +seed * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const mid = q => (q & 7) >= 1 && (q & 7) <= 6 && (q >> 4) >= 2 && (q >> 4) <= 5, far = m => Math.max(Math.abs((from(m) & 7) - (to(m) & 7)), Math.abs((from(m) >> 4) - (to(m) >> 4)));
const at = q => [(q & 7) - 3.5, 3.5 - (q >> 4)];
const fits = (g, i) => g.pos.legal().filter(m => captured(m) && !promo(m) && !isEp(m) && mid(to(m)) && far(m) <= 3 && Math.abs(g.pos.b[from(m)]) === SPEC[world][i][0] && SPEC[world][i][1].includes(captured(m)));
let best = null; const end = Date.now() + 38000; let n = 0;
while (Date.now() < end) {
  n++; const g = new Game(); for (let ply = 0; ply < 64; ply++) {
    const L = g.pos.legal(); if (!L.length) break;
    if (ply >= 18 && g.pos.side > 0) for (const a of fits(g, 0)) { g.play(a); for (const b of fits(g, 1)) { g.play(b); for (const c of fits(g, 2)) { g.play(c); const count = g.pos.b.filter(p => p).length, spread = new Set([to(a), to(b), to(c)]).size; const score = spread * 3 - Math.abs(count - 17) * .5 - (g.result() ? 9 : 0) - g.sans.slice(-3).filter(x => /[+#]/.test(x)).length * .5; if (!best || score > best.score) best = { score, count, moves: [...g.moves], sans: g.sans.slice(-3) }; g.undo(); } g.undo(); } g.undo(); }
    // officers come out, captures are left alone for a while, and a king may take a walk
    const W = L.map(m => { const t = Math.abs(g.pos.b[from(m)]); return (captured(m) ? (ply > 10 ? 1.4 : .3) : 1) * (t === P ? .9 : t === K ? (ply > 8 ? 2 : .5) : 1.6) * (mid(to(m)) ? 2 : 1); }); let r = rnd() * W.reduce((x, y) => x + y, 0), k = 0; while ((r -= W[k]) > 0 && k < L.length - 1) k++; g.play(L[k]); if (g.result()) break;
  }
}
console.log(JSON.stringify({ world, n, ...best }));
