// Engines and horns, worked out as sound waves before they are played. Pure sums: no browser needed, so they can be tested and measured.
//
// An engine is not one sound played faster and slower: the pipes stay the same length whatever the revs, so the bangs come faster but the ring of the
// exhaust stays put. So each engine is worked out at ten different revs, foot down and foot off, and the game blends the two nearest.
const TAU = Math.PI * 2;
export const seeded = (s = 1) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// uneven: how loud the second pipe is beside the first (the growl). order: which pipe each bang goes to, in firing order. head, tail: metres of pipe for each side. rasp: rings of the metal [Hz, dB, sharpness].
export const MOTORS = {
  // A straight six. Cylinders 1-3 and 4-6 breathe into separate pipes, taking turns: that gives the hollow, tearing note above 5000.
  sport: { revs: [900, 8300], order: [0, 1, 0, 1, 0, 1], shift: [0, 0, 0, 0, 0, 0], head: [.34, .365], tail: [1.5, 1.58], drive: 2.2, uneven: .68, soft: [2200, 7500], rasp: [[105, 2, .9], [420, 3, .6], [1050, 3, 1.1], [2300, 6, 1.3], [3500, 4, 1.6]], breath: [430, .5], hiss: .5 },
  // A lazy V8: the two sides do not take turns evenly, and that is the burble.
  cabrio: { revs: [600, 6000], order: [0, 1, 1, 0, 1, 0, 0, 1], shift: [0, .012, -.01, .008, 0, -.012, .01, 0], head: [.7, .82], tail: [2.5, 2.8], drive: 1.6, soft: [900, 2700], rasp: [[92, 5, 1.2], [260, 3, 1.4], [720, 3, 1.6]], breath: [240, .3], hiss: .25 },
  // A motorbike's four, spinning to 13000 through one short pipe.
  bike: { revs: [1300, 13500], order: [0, 0, 0, 0], shift: [0, 0, 0, 0], head: [.36, .36], tail: [.85, .85], drive: 2.4, soft: [1900, 7000], rasp: [[420, 4, 1.2], [1500, 5, 1.8], [3900, 4, 2.4]], breath: [620, .5], hiss: .45 },
};
export const BANDS = 10, bandRpm = (M, i) => M.revs[0] * (M.revs[1] / M.revs[0]) ** (i / (BANDS - 1));

// The usual second-order filters, run over a wave that repeats for ever: twice round, and the second round is what is kept.
function bell(rate, f, db, q) { const A = 10 ** (db / 40), w = TAU * Math.min(f, rate * .45) / rate, a = Math.sin(w) / 2 / q, c = Math.cos(w), n = 1 + a / A; return [(1 + a * A) / n, -2 * c / n, (1 - a * A) / n, -2 * c / n, (1 - a / A) / n]; }
function lowpass(rate, f, q = .707) { const w = TAU * Math.min(f, rate * .45) / rate, a = Math.sin(w) / 2 / q, c = Math.cos(w), n = 1 + a; return [(1 - c) / 2 / n, (1 - c) / n, (1 - c) / 2 / n, -2 * c / n, (1 - a) / n]; }
function highpass(rate, f, q = .707) { const w = TAU * f / rate, a = Math.sin(w) / 2 / q, c = Math.cos(w), n = 1 + a; return [(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, -2 * c / n, (1 - a) / n]; }
function band(rate, f, q) { const w = TAU * f / rate, a = Math.sin(w) / 2 / q, c = Math.cos(w), n = 1 + a; return [a / n, 0, -a / n, -2 * c / n, (1 - a) / n]; }
function through(d, [b0, b1, b2, a1, a2], loop = true) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const n = d.length, o = new Float32Array(n); for (let k = loop ? 0 : 1; k < 2; k++) for (let i = 0; i < n; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o; }
// A pipe: the wave runs to the open end, turns over, and comes back duller and weaker.
function pipe(d, rate, metres, keep, dull, loop = true) { const n = d.length, back = 2 * metres / 520 * rate, a = Math.floor(back), f = back - a, line = new Float32Array(a + 2), o = new Float32Array(n); let p = 0, low = 0; const L = line.length; for (let k = loop ? 0 : 1; k < 2; k++) for (let i = 0; i < n; i++) { const u = line[(p - a + L) % L], w = line[(p - a - 1 + 2 * L) % L]; low += (u + (w - u) * f - low) * dull; const y = d[i] - keep * low; line[p] = y; p = (p + 1) % L; o[i] = y; } return o; }

function exhaust(M, sides, rate, load, high, loop) {
  const out = new Float32Array(sides[0].length);
  sides.forEach((x, b) => {
    let y = pipe(x, rate, M.head[b], .36, .7, loop); y = through(y, highpass(rate, 34), loop); let top = 1e-6; for (const v of y) top = Math.max(top, Math.abs(v)); const push = (M.drive * (.35 + .65 * load)) / top; for (let i = 0; i < y.length; i++) { const v = y[i] * push; y[i] = Math.tanh(v + .22 * v * v); } // strong waves steepen on their way: that is the tearing edge
    y = pipe(y, rate, M.tail[b], .26, .45, loop); const loud = b ? M.uneven || .85 : 1; for (let i = 0; i < y.length; i++) out[i] += y[i] * loud;
  });
  let y = through(out, lowpass(rate, M.soft[0] + (M.soft[1] - M.soft[0]) * (.18 + .82 * load) * (.3 + .7 * high), .8), loop); for (const [f, db, q] of M.rasp) y = through(y, bell(rate, f, f > 900 ? db * (.25 + .75 * load) * (.35 + .65 * high) : db, q), loop); return through(y, highpass(rate, 42), loop);
}
function level(d, want) { let e = 0, m = 0; for (const v of d) e += v; m = e / d.length; e = 0; for (const v of d) e += (v - m) ** 2; const k = want / Math.sqrt(e / d.length || 1); for (let i = 0; i < d.length; i++) { const v = (d[i] - m) * k; d[i] = Math.abs(v) < .7 ? v : Math.sign(v) * (.7 + .3 * Math.tanh((Math.abs(v) - .7) / .3)); } return d; }

// One stretch of engine at steady revs that repeats without a seam. load 1: foot down, 0: foot off. Returns { data, rpm }.
export function engineBand(kind, want, load, rate = 48000, seconds = 1.1) {
  const M = MOTORS[kind], turns = Math.max(4, Math.round(seconds * want / 120)), n = Math.round(turns * 120 / want * rate), rpm = turns * 120 * rate / n, cyl = M.order.length, rnd = seeded(cyl * 7 + (load ? 1 : 2)), high = Math.min(1, want / M.revs[1]), cycle = n / turns;
  const each = M.order.map(() => .8 + rnd() * .4), rough = load ? .05 : .2, sides = [new Float32Array(n), new Float32Array(n)], breath = new Float32Array(n), flow = new Float32Array(n);
  const sharp = rate * (load ? .0001 : .0003), blow = cycle * .02 + rate * .00022, push = cycle * .22, len = Math.ceil(push * 1.15), hiss = M.hiss * (load ? .1 : .16);
  for (let c = 0; c < turns; c++) for (let k = 0; k < cyl; k++) {
    const t0 = (c + k / cyl + M.shift[k] + (rnd() - .5) * (load ? .0012 : .004)) * cycle, a = each[k] * (1 - rough / 2 + rough * rnd()), s = sides[M.order[k]], i0 = Math.ceil(t0);
    for (let j = 0; j < len; j++) { const t = i0 + j - t0, at = ((i0 + j) % n + n) % n, p = a * ((1 - Math.exp(-t / sharp)) * Math.exp(-t / blow) + (t < push ? .16 * Math.sin(Math.PI * t / push) ** 2 : 0)); s[at] += p * (1 + hiss * 4 * (rnd() - .5)); flow[at] += p; }
  }
  const y = exhaust(M, sides, rate, load, high, true);
  if (load) { let m = 0; for (const v of flow) m += v; m /= n; for (let i = 0; i < n; i++) breath[i] = -(flow[i] - m); const [f, much] = M.breath, a = through(breath, band(rate, f, 1.6)), b = through(breath, band(rate, f * 2.15, 2.4)); let e = 0, g = 0; for (let i = 0; i < n; i++) { e += y[i] ** 2; g += (a[i] + .6 * b[i]) ** 2; } const k = much * (.35 + .65 * high) * Math.sqrt(e / (g || 1)); for (let i = 0; i < n; i++) y[i] += k * (a[i] + .6 * b[i]); } // the intake's own howl
  return { data: level(y, .2), rpm };
}
// Unburnt fuel going off in the hot pipe when the foot lifts: a handful of ragged bangs through the same exhaust.
export function crackle(kind, rate = 48000, bangs = 5, seed = 3) {
  const M = MOTORS[kind], rnd = seeded(seed), n = Math.round(rate * .75), sides = [new Float32Array(n), new Float32Array(n)]; let t = .004;
  for (let b = 0; b < bangs; b++) { const i0 = Math.round(t * rate), a = (.5 + .5 * rnd()) * (1 - b / bangs * .5), s = sides[b % 2], fall = rate * (.0011 + rnd() * .0012); for (let j = 0; j < fall * 7 && i0 + j < n; j++) s[i0 + j] += a * (1 - Math.exp(-j / 9)) * Math.exp(-j / fall) * (.75 + .5 * rnd()); t += .028 + rnd() * .075; }
  const y = exhaust(M, sides, rate, .8, .6, false); let top = 0; for (const v of y) top = Math.max(top, Math.abs(v)); for (let i = 0; i < n; i++) y[i] *= .85 / top * Math.min(1, (n - i) / (rate * .06)); return y;
}

// A car horn is a steel plate hammering on its magnet, blown through a small trumpet: full from the lowest note up, with a hard bright band around 2-3 kHz.
export const HORNS = {
  sport: { notes: [[405, 1], [508, .92]], bite: 15, rings: [[1150, 3, 1.2], [2250, 8, 1.7], [3150, 6, 2.2]], dark: 6200 }, // the low and high horn of a German saloon
  cabrio: { notes: [[277, 1], [349, .9], [415, .75]], bite: 9, rings: [[620, 4, 1.2], [1350, 5, 1.6]], dark: 3600 }, // an old American chord
  bike: { notes: [[436, 1]], bite: 17, rings: [[2600, 9, 1.8], [3700, 6, 2.4]], dark: 6500 },
};
export function hornLoop(kind, rate = 48000) { // one second, which every whole note fits
  const H = HORNS[kind] || HORNS.sport, n = Math.round(rate), d = new Float32Array(n), rnd = seeded(5);
  H.notes.forEach(([f, a], h) => { const p0 = rnd(), wob = 5 + h * 2; for (let i = 0; i < n; i++) { const t = i / n, ph = TAU * (f * t + p0), am = 1 + .025 * Math.sin(TAU * wob * t + h); d[i] += a * am * (Math.exp(H.bite * (Math.cos(ph) - 1)) * 2.1 + .42 * Math.sin(ph) + .16 * Math.sin(2 * ph + .7)); } });
  let y = through(d, highpass(n, 180)); for (const [f, db, q] of H.rings) y = through(y, bell(rate, f, db, q)); y = through(y, lowpass(rate, H.dark, .7)); let top = 0; for (const v of y) top = Math.max(top, Math.abs(v)); for (let i = 0; i < n; i++) y[i] = Math.tanh(y[i] / top * 1.7); return level(y, .24);
}
