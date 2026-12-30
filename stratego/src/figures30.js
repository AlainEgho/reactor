// The Nile, 30 BC: who stands where in the two armies of The Hidden Hand. The figures themselves are in ../../egypt, shared with the chess set.
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB, FLAG } from './engine.js';
import { base, steps } from './figures.js';
import { EGY, ROM, finer } from '../../egypt/dress.js';
import { pharaoh, cleopatra, caesar, chariot, eques, spearman, legionary } from '../../egypt/men.js';
import { charmer, senator, runner, mason, sapper, nubian, auxiliary, medjay, centurion, crocodile, gladiator, agrippa, trap, standard, stranger } from '../../egypt/ranks.js';

export const TEAM30 = { 1: { ...EGY, base: '#1f56c8' }, [-1]: { ...ROM, base: '#cf2a2c' } };
const pick = (a, b) => c => c.egy ? a(c) : b(c), R = .36;
// How each is made, how big, the width of the stand, and how many gold steps are under it.
const CAST = {
  0: [stranger, 1, .37], [SPY]: [pick(charmer, senator), .97, R], [SCOUT]: [runner, .92, .34], [MINER]: [pick(mason, sapper), .97, R], [SERGEANT]: [pick(c => spearman(c, { head: 'nemes' }), c => legionary(c, { crest: 'knob' })), .96, R], [LIEUTENANT]: [pick(nubian, auxiliary), .96, R], [CAPTAIN]: [pick(medjay, centurion), .98, R],
  [MAJOR]: [pick(crocodile, gladiator), 1, R], [COLONEL]: [pick(chariot, eques), 1, .4], [GENERAL]: [pick(pharaoh, agrippa), .98, .37, 1], [MARSHAL]: [pick(cleopatra, caesar), 1, .38, 2], [BOMB]: [trap, .86, .385], [FLAG]: [standard, .9, .385],
};
export const MAKE30 = Object.fromEntries(Object.entries(CAST).map(([r, [f, s, w, n]]) => [r, c => { const was = finer(.26), k = f(c); finer(was); k.lift(s, .085); n ? steps(k, c, w + .02, n) : base(k, c, w); return k; }]));
export const SIZE30 = { 0: .8, [SPY]: .82, [SCOUT]: .82, [MINER]: .84, [SERGEANT]: .84, [LIEUTENANT]: .84, [CAPTAIN]: .85, [MAJOR]: .85, [COLONEL]: .84, [GENERAL]: .88, [MARSHAL]: .92, [BOMB]: .9, [FLAG]: .74 };
export const TITLE30 = ['Unknown', 'Spy', 'Runner', 'Miner', 'Spearman', 'Archer', 'Captain', 'Champion', 'Horseman', 'General', 'Marshal', 'Trap', 'Standard'];
export const TALL30 = [1.0, 1.1, 1.05, 1.05, 1.15, 1.15, 1.25, 1.25, 1.3, 1.35, 1.4, .85, 1.4]; // where the number floats
