// Stirling, 1297: Wallace's Scots against King Edward's English, on the chess board. The figures themselves live in ../../scots, shared with The Hidden Hand.
import { K, Q, R, B, N, P } from './engine.js';
import { SCOT, ENG, SETT } from '../../scots/dress.js';
import { wallace, longshanks, isabella, margaret, piper, longbowman, scotsRider, englishKnight, clansman, manAtArms } from '../../scots/men.js';
import { schiltron, trebuchet } from '../../scots/engines.js';

// A round stand with a rope of gold round it, and a band in the colours of the side.
function base(k, c, r = .37) {
  k.stand(() => {
    k.turn('glaze', c.main, [[0, 0], [r, 0], [r + .012, .03], [r - .015, .075], [0, .085]], { sharp: true }); k.ring('metal', c.metal, [0, .078, 0], r - .03, .014);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; k.ball('metal', i % 2 ? c.metal : c.trim, [Math.sin(a) * (r + .006), .034, Math.cos(a) * (r + .006)], .0165, [1, .8, 1]); }
  });
}
// No two neighbours in the line are the same man.
const CLAN = [{ sett: SETT.wallace }, { sett: SETT.hunting, hair: '#4a3022', woad: 'half', hat: 'band', linen: '#cfc3a0', face: '#3f7a50' }, { sett: SETT.rose, hair: '#e3b45c', woad: 'bars', hat: 'bonnet', face: '#a8323a' }, { sett: SETT.moray, hair: '#8a3a1c', woad: 'half', hat: 'nasal', linen: '#e9ddbd' }].map(o => ({ ...o, loose: true }));
const LINE = [{}, { hat: 'nasal', shield: 'lions', hair: '#b98a4a' }, { hat: 'coif', shield: 'checky', hair: '#5b3420' }];
const MAKE = {
  [P]: [(s, n) => s ? clansman(SCOT, CLAN[n]) : manAtArms(ENG, LINE[n]), .8, .33], [N]: [s => s ? scotsRider(SCOT) : englishKnight(ENG), .9, .37], [B]: [s => s ? piper(SCOT) : longbowman(ENG), .98, .34],
  [R]: [s => s ? schiltron(SCOT) : trebuchet(ENG), .92, .4], [Q]: [s => s ? isabella(SCOT) : margaret(ENG), 1.0, .4], [K]: [s => s ? wallace(SCOT) : longshanks(ENG), 1.02, .37],
};
export const SCOTS_PIECES = {
  id: 'scots', height: { [P]: 1.25, [N]: 1.5, [B]: 1.62, [R]: 1.45, [Q]: 1.52, [K]: 1.8 },
  variant: (p, sq) => Math.abs(p) === P ? (p > 0 ? [1, 2, 3, 0, 1, 2, 0, 3] : [0, 1, 2, 0, 1, 0, 2, 1])[sq & 7] : 0,
  make(p, n = 0) { const [f, s, r] = MAKE[Math.abs(p)], k = f(p > 0, +n); k.lift(Math.abs(p) === R && p < 0 ? 1.04 : s, .085); base(k, p > 0 ? SCOT : ENG, r); return k; },
  who: {
    1: { [K]: 'William Wallace', [Q]: 'Isabella of Buchan', [R]: 'Schiltron', [B]: 'Piper', [N]: 'Hill rider', [P]: 'Clansman' },
    [-1]: { [K]: 'Edward Longshanks', [Q]: 'Margaret of France', [R]: 'Trebuchet', [B]: 'Longbowman', [N]: 'Knight', [P]: 'Man-at-arms' },
  },
};
