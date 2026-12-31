// The Nile, 30 BC: Cleopatra's Egypt against Caesar's Rome, on the chess board. The figures themselves live in ../../egypt, shared with The Hidden Hand.
import { K, Q, R, B, N, P } from './engine.js';
import { EGY, ROM, LAPIS, CARN, GOLD, finer } from '../../egypt/dress.js';
import { pharaoh, caesar, cleopatra, livia, anubis, aquilifer, chariot, eques, spearman, legionary } from '../../egypt/men.js';
import { sphinx, siegeTower } from '../../egypt/engines.js';

// Egypt stands on a round of lapis with lotus petals; Rome on red marble with a wreath of gold.
function base(k, c, r = .37) {
  k.stand(() => {
    k.turn('glaze', c.egy ? '#0f7f92' : c.main, [[0, 0], [r, 0], [r + .012, .03], [r - .015, .075], [0, .085]], { sharp: true }); k.ring('metal', c.metal, [0, .078, 0], r - .03, .014);
    const n = c.egy ? 24 : 30; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); if (c.egy) k.ball(i % 2 ? 'metal' : 'glaze', i % 2 ? GOLD : i % 4 ? CARN : '#fbf4e2', [x * (r + .004), .036, z * (r + .004)], .024, [.8, 1.2, .8]); else k.ball('metal', i % 3 ? GOLD : '#8fbf4a', [x * (r + .006), .034 + (i % 2) * .01, z * (r + .006)], .019, [1.2, .7, 1.2]); }
  });
}
// No two neighbours in the line are the same man.
const NILE = [{}, { skin: '#7a4a30', head: 'feather', hide: 'red', edge: CARN }, { head: 'wig', hide: 'dun', armour: 'scales', edge: LAPIS }, { head: 'croc', hide: 'croc', armour: 'croc', edge: GOLD, col: '#e6e0b8' }].map(o => ({ ...o, loose: true })), LINE = [{}, { plumes: true, hair: '#3a2a20' }, { crest: 'fore', shield: '#a3141f' }].map(o => ({ ...o, loose: true }));
const MAKE = {
  [P]: [(s, n) => s ? spearman(EGY, NILE[n]) : legionary(ROM, LINE[n]), .8, .33], [N]: [s => s ? chariot(EGY) : eques(ROM), .86, .4], [B]: [s => s ? anubis(EGY) : aquilifer(ROM), .96, .34],
  [R]: [s => s ? sphinx(EGY) : siegeTower(ROM), 1.0, .43], [Q]: [s => s ? cleopatra(EGY) : livia(ROM), .98, .4], [K]: [s => s ? pharaoh(EGY) : caesar(ROM), 1.02, .37],
};
export const NILE_PIECES = {
  id: 'nile', height: { [P]: 1.25, [N]: 1.45, [B]: 1.66, [R]: 1.5, [Q]: 1.72, [K]: 1.72 },
  variant: (p, sq) => Math.abs(p) === P ? (p > 0 ? [1, 2, 0, 3, 0, 2, 1, 0] : [0, 1, 2, 0, 1, 0, 2, 1])[sq & 7] : 0,
  make(p, n = 0) { const t = Math.abs(p), [f, s, r] = MAKE[t], was = finer(t === P || t === N ? .62 : 1), k = f(p > 0, +n); finer(was); k.lift(t === R && p < 0 ? .84 : t === R ? 1.12 : s, .085); base(k, p > 0 ? EGY : ROM, r); return k; },
  who: {
    1: { [K]: 'Pharaoh Caesarion', [Q]: 'Cleopatra', [R]: 'Sphinx', [B]: 'Priest of Anubis', [N]: 'War chariot', [P]: 'Spearman' },
    [-1]: { [K]: 'Caesar', [Q]: 'Livia', [R]: 'Siege tower', [B]: 'Eagle bearer', [N]: 'Horseman', [P]: 'Legionary' },
  },
};

