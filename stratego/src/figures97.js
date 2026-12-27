// Stirling, 1297: who stands where in the two armies of The Hidden Hand. The figures themselves are in ../../scots, shared with the chess set.
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB, FLAG } from './engine.js';
import { base, steps } from './figures.js';
import { SCOT, ENG, SETT, finer } from '../../scots/dress.js';
import { wallace, longshanks, moray, warenne, scotsRider, englishKnight, clansman, manAtArms, longbowman } from '../../scots/men.js';
import { harper, friar, runner, carpenter, digger, forester, chief, galloglass, sergeant, banneret, firetrap, standard, stranger } from '../../scots/ranks.js';

export const TEAM97 = { 1: { ...SCOT, base: '#2f62cc' }, [-1]: { ...ENG, base: '#cf2a2c' } };
const pick = (a, b) => c => c.scot ? a(c) : b(c), R = .36;
// How each is made, how big, the width of the stand, and how many gold steps are under it.
const CAST = {
  0: [stranger, 1, .37], [SPY]: [pick(harper, friar), .97, R], [SCOUT]: [runner, .92, .34], [MINER]: [pick(carpenter, digger), .97, R], [SERGEANT]: [pick(c => clansman(c, { sett: SETT.rose, hair: '#d6602a', hat: 'nasal', woad: 'bars' }), manAtArms), .96, R], [LIEUTENANT]: [pick(forester, longbowman), .96, R], [CAPTAIN]: [pick(chief, sergeant), .98, R],
  [MAJOR]: [pick(galloglass, banneret), 1, R], [COLONEL]: [pick(scotsRider, englishKnight), 1, .4], [GENERAL]: [pick(moray, warenne), .98, .37, 1], [MARSHAL]: [pick(wallace, longshanks), 1, .38, 2], [BOMB]: [firetrap, .86, .385], [FLAG]: [standard, .9, .385],
};
export const MAKE97 = Object.fromEntries(Object.entries(CAST).map(([r, [f, s, w, n]]) => [r, c => { const was = finer(.24), k = f(c); finer(was); k.lift(s, .085); n ? steps(k, c, w + .02, n) : base(k, c, w); return k; }]));
export const SIZE97 = { 0: .8, [SPY]: .82, [SCOUT]: .82, [MINER]: .84, [SERGEANT]: .84, [LIEUTENANT]: .84, [CAPTAIN]: .85, [MAJOR]: .85, [COLONEL]: .8, [GENERAL]: .9, [MARSHAL]: .93, [BOMB]: .9, [FLAG]: .74 };
export const TITLE97 = ['Unknown', 'Spy', 'Runner', 'Miner', 'Spearman', 'Archer', 'Captain', 'Champion', 'Horseman', 'Lord', 'Marshal', 'Fire trap', 'Flag'];
export const TALL97 = [1.0, 1.1, 1.05, 1.05, 1.15, 1.15, 1.25, 1.3, 1.4, 1.3, 1.4, .85, 1.4]; // where the number floats
