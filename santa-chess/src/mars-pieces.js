// Mars, 2150: the robots of the base against visitors from another star, on the chess board. The figures themselves live in ../../robots, shared with The Hidden Hand.
import { K, Q, R, B, N, P } from './engine.js';
import { ROB, ALI, CYAN, YELLOW, SLIME, PINK, DARK, finer } from '../../robots/dress.js';
import { iso, prime, nova, oracle, lancer, titan } from '../../robots/bots.js';
import { grunt, overlord, hiveQueen, seer, rider, saucer } from '../../robots/aliens.js';

// Robots stand on a plate with a hazard band and landing lights; aliens on something that is still growing.
function base(k, c, r = .37) {
  k.stand(() => {
    const n = c.rob ? 24 : 18; k.turn('glaze', c.rob ? '#2b3a52' : '#3a1470', [[0, 0], [r, 0], [r + .012, .03], [r - .015, .075], [0, .085]], { sharp: true, seg: 48, paint: c.rob ? (x, y, z, q) => { if (y > .001 && y < .05 && Math.hypot(x, z) > r - .01) q.set(Math.sin((Math.atan2(x, z) + y * 3) * 22) > 0 ? YELLOW : '#15171a'); } : undefined }); k.ring(c.rob ? 'metal' : 'glaze', c.rob ? '#dfe6ee' : '#7ccf2f', [0, .078, 0], r - .03, .014);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); if (c.rob) { if (i % 3 === 0) k.ball(i % 2 ? 'bulbA' : 'bulbB', CYAN, [x * (r - .03), .09, z * (r - .03)], .015); } else k.ball(i % 3 ? 'glaze' : 'glow', i % 3 ? (i % 2 ? '#7ccf2f' : '#8a4fd6') : PINK, [x * (r + .004), .026 + (i % 2) * .012, z * (r + .004)], .024 + (i * 7 % 3) * .006, [1.1, .9, 1.1], { g: .3 }); }
  });
}
// No two neighbours in the line are the same.
const BOTS = [{}, { col: '#f3f7fb', eye: '#35e0ff', arms: 'wrench' }, { col: '#ff7a1a', eye: '#ffe9a8', arms: 'torch' }, { col: '#2f8fea', eye: '#ffd25a' }], CREW = [{}, { head: 'stalks', skin: '#ff9a4a', dark: '#c0562a' }, { head: 'fin', skin: '#5fb8ff', dark: '#2a6fc0', arms: 'blades' }, { head: 'brain', skin: '#ffd23a', dark: '#c98a1a', arms: 'staff' }];
const MAKE = {
  [P]: [(s, n) => s ? iso(ROB, BOTS[n]) : grunt(ALI, CREW[n]), .86, .33], [N]: [s => s ? lancer(ROB) : rider(ALI), .86, .4], [B]: [s => s ? oracle(ROB) : seer(ALI), .98, .35],
  [R]: [s => s ? titan(ROB) : saucer(ALI), 1.0, .43], [Q]: [s => s ? nova(ROB) : hiveQueen(ALI), .98, .4], [K]: [s => s ? prime(ROB) : overlord(ALI), 1.02, .38],
};
export const MARS_PIECES = {
  id: 'mars', height: { [P]: 1.25, [N]: 1.5, [B]: 1.62, [R]: 1.6, [Q]: 1.66, [K]: 1.68 },
  variant: (p, sq) => Math.abs(p) === P ? (p > 0 ? [0, 1, 0, 2, 0, 3, 0, 1] : [0, 1, 2, 0, 3, 0, 1, 2])[sq & 7] : 0,
  make(p, n = 0) { const t = Math.abs(p), [f, s, r] = MAKE[t], was = finer(t === P || t === N ? .62 : 1), k = f(p > 0, +n); finer(was); k.lift(t === R && p < 0 ? 1.06 : t === P && p < 0 ? .84 : t === P ? .98 : s, .085); base(k, p > 0 ? ROB : ALI, t === R && p < 0 ? .45 : r); return k; },
  who: {
    1: { [K]: 'Prime', [Q]: 'Nova', [R]: 'Titan', [B]: 'Oracle', [N]: 'Laser lancer', [P]: 'Iso' },
    [-1]: { [K]: 'The Overlord', [Q]: 'Hive queen', [R]: 'Walking saucer', [B]: 'Seer', [N]: 'Beast rider', [P]: 'Alien trooper' },
  },
};
void SLIME; void DARK;
