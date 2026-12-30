// Mars, 2150: who stands where in the two armies of The Hidden Hand. The figures themselves are in ../../robots, shared with the chess set.
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB, FLAG } from './engine.js';
import { base, steps } from './figures.js';
import { ROB, ALI, finer } from '../../robots/dress.js';
import { iso, trooper, prime, nova, lancer } from '../../robots/bots.js';
import { grunt, overlord, hiveQueen, rider } from '../../robots/aliens.js';
import { breaker, drillbot, agent, brute, skitter, shifter, trap, standard, stranger } from '../../robots/ranks.js';

export const TEAM21 = { 1: { ...ROB, base: '#1668cc' }, [-1]: { ...ALI, base: '#b81f8e', metal: '#a6ff3d' } };
const pick = (a, b) => c => c.rob ? a(c) : b(c), R = .36;
// How each is made, how big, the width of the stand, and how many gold steps are under it.
const CAST = {
  0: [stranger, 1, .37], [SPY]: [pick(agent, shifter), .97, R], [SCOUT]: [pick(c => iso(c), skitter), .98, .35], [MINER]: [pick(drillbot, c => grunt(c, { head: 'brain', arms: 'claws', skin: '#4fc0b0', dark: '#1f6f78' })), .97, R],
  [SERGEANT]: [pick(c => trooper(c, { head: 'dome', arms: 'blaster' }), c => grunt(c, { head: 'gray', arms: 'ray' })), .96, R], [LIEUTENANT]: [pick(c => trooper(c, { head: 'visor', arms: 'rifle' }), c => grunt(c, { head: 'stalks', arms: 'staff', skin: '#ff9a4a', dark: '#c0562a' })), .96, R], [CAPTAIN]: [pick(c => trooper(c, { head: 'crest', arms: 'beam', shield: true }), c => grunt(c, { head: 'fin', arms: 'blades', skin: '#5fb8ff', dark: '#2a5fb0' })), .97, R],
  [MAJOR]: [pick(breaker, brute), .98, .37], [COLONEL]: [pick(c => lancer(c), rider), 1, .4], [GENERAL]: [pick(nova, hiveQueen), .97, .37, 1], [MARSHAL]: [pick(prime, overlord), .96, .38, 2], [BOMB]: [trap, .9, .385], [FLAG]: [standard, .9, .385],
};
export const MAKE21 = Object.fromEntries(Object.entries(CAST).map(([r, [f, s, w, n]]) => [r, c => { const was = finer(.26), k = f(c); finer(was); k.lift(s, .085); n ? steps(k, c, w + .02, n) : base(k, c, w); return k; }]));
export const SIZE21 = { 0: .8, [SPY]: .84, [SCOUT]: .88, [MINER]: .84, [SERGEANT]: .84, [LIEUTENANT]: .84, [CAPTAIN]: .85, [MAJOR]: .84, [COLONEL]: .82, [GENERAL]: .86, [MARSHAL]: .88, [BOMB]: .92, [FLAG]: .74 };
export const TITLE21 = ['Unknown', 'Spy', 'Scout', 'Digger', 'Gunner', 'Marksman', 'Captain', 'Breaker', 'Rider', 'General', 'Marshal', 'Trap', 'Standard'];
export const TALL21 = [1.0, 1.1, 1.1, 1.1, 1.15, 1.2, 1.25, 1.3, 1.4, 1.4, 1.5, .75, 1.4]; // where the number floats
