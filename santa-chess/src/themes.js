// Five games in one: everything that differs between Christmas, Waterloo, Ragnarok, Emberhold and Stirling, in one place. Side 1 moves first, side -1 second.
import { K, Q, R, B, N, P } from './engine.js';
import { XMAS_PIECES } from './pieces.js';
import { WAR_PIECES } from './war-pieces.js';
import { World } from './world.js';
import { WarWorld, makeMapBoard } from './war-world.js';
import { makeBoard } from './board.js';
import { NORSE_PIECES } from './norse-pieces.js';
import { NorseWorld, makeRuneBoard, EmberCover } from './norse-world.js';
import { ORC_PIECES } from './orcs-pieces.js';
import { RealmWorld, makeRealmBoard, SpellCover } from './orcs-world.js';
import { SCOTS_PIECES } from './scots-pieces.js';
import { ScotsWorld, makeStoneBoard } from './scots-world.js';

const xmas = {
  id: 'xmas', pieces: XMAS_PIECES, World, board: makeBoard, cover: {}, guns: false,
  title: 'Sleighmate', lead: 'Santa against the Grinch, on a gingerbread board.', page: 'Sleighmate', loading: 'Setting up the board…', win: 'Sleighmate!',
  team: { 1: 'Santa', [-1]: 'The Grinch' }, pick: { 1: 'Santa, first move', [-1]: 'The Grinch' }, track: { 1: '#d2322c', [-1]: '#5f9a1c' },
  dust: ['#ffffff', '#dcebff', '#ffffff'], party: ['#ffd45a', '#ff4a3d', '#3ddc84', '#6fb8ff', '#ffffff'],
  promo: 'What’s in the present?', opens: w => `The present opens into ${w}`, fifty: 'Fifty moves each without a capture or a present moving.', pawn: 'Opens on the far side.',
  smoke: { 1: '#c9c6d6', [-1]: '#8fb45c' }, chimneys: true, gait: {},
  cry: { 1: { text: 'Ho ho ho ho!', sound: 'hoho', for: 1.7 } }, gallop: { 1: 'deer', [-1]: 'bark' }, touch: { 1: 'snort', [-1]: 'woof' },
  // Reindeer flick their tails in bursts, Max wags without a break, and both go faster when picked up.
  tail(tail, T, o, on, side) { const deer = side > 0, beat = on ? 1 : deer ? .25 + .75 * Math.max(0, Math.sin(T * 1.5 + o)) ** 2 : .8; tail.rotation.set(-.12 + Math.sin(T * 2.3 + o) * .12 * beat, 0, Math.sin(T * (on ? 19 : deer ? 13 : 10) + o) * (deer ? .55 : .5) * beat); },
};

const EARTH = ['#6b5236', '#8a6f4c', '#4d3a26'];
const war = {
  id: 'war', pieces: WAR_PIECES, World: WarWorld, board: makeMapBoard, cover: { mud: true }, guns: true,
  title: 'Waterloo', lead: 'Napoleon against Wellington, on the general’s own map.', page: 'Waterloo', loading: 'Marching to Waterloo…', win: 'Checkmate!',
  team: { 1: 'Napoleon', [-1]: 'Wellington' }, pick: { 1: 'Napoleon, first move', [-1]: 'Wellington' }, track: { 1: '#2f62cc', [-1]: '#cf2a2c' },
  dust: EARTH, party: ['#2f62cc', '#f6f1e4', '#d8232f', '#f0b64c'],
  promo: 'Promoted on the field', opens: w => `A soldier is promoted to ${w}`, fifty: 'Fifty moves each without a capture or a foot soldier moving.', pawn: 'Promoted on the far side.',
  smoke: { 1: '#a59d94', [-1]: '#a59d94' }, chimneys: false, gait: { [P]: 'march', [B]: 'march', [R]: 'roll' }, stepSound: { [R]: 'roll' },
  cry: { 1: { text: 'Vive l’Empereur !', sound: 'empereur', for: 1.9 }, [-1]: { text: 'Up, Guards!', sound: 'guards', for: 1.9 } }, gallop: { 1: 'whinny', [-1]: 'whinny' }, touch: { 1: 'nicker', [-1]: 'nicker' },
  tail(tail, T, o, on, side, type) { if (type === B) tail.rotation.set(0, Math.sin(T * 1.1 + o) * .16 + (on ? Math.sin(T * 6) * .3 : 0), 0); else { const b = .3 + .7 * Math.max(0, Math.sin(T * .9 + o)) ** 2; tail.rotation.set(Math.sin(T * 1.7 + o) * .08, 0, Math.sin(T * (on ? 9 : 5) + o) * .42 * b); } },

};

const norse = {
  id: 'norse', pieces: NORSE_PIECES, World: NorseWorld, board: makeRuneBoard, makeCover: root => new EmberCover(root), guns: true,
  cine: { dist: 13, el: 4.5, y: 3.1 },
  title: 'Ragnarök', lead: 'Odin and his Vikings against Loki and the dead, on the last night of the world.', page: 'Ragnarök', loading: 'Rowing to the end of the world…', win: 'Checkmate!',
  team: { 1: 'Odin', [-1]: 'Loki' }, pick: { 1: 'Odin, first move', [-1]: 'Loki' }, track: { 1: '#e8641c', [-1]: '#12b896' },
  dust: ['#dfeaf5', '#9fb3c8', '#6f8093'], party: ['#ffd45a', '#ff7a2a', '#fff6d8', '#46ffd0'],
  promo: 'The gods choose a champion', opens: w => `The gods raise ${w}`, fifty: 'Fifty moves each without a capture or a pawn moving.', pawn: 'Raised by the gods on the far side.',
  smoke: { 1: '#8b837c', [-1]: '#3f9a8c' }, chimneys: false, gait: { [P]: 'march', [B]: 'fly', [R]: 'sail' }, stepSound: { [R]: 'roll', [B]: { 1: 'wings', [-1]: 'float' } },
  cry: { 1: { text: 'To Valhalla!', sound: 'valhalla', for: 1.9 }, [-1]: { text: 'Let it all burn!', sound: 'loki', for: 1.9 } }, gallop: { 1: 'whinny', [-1]: 'howl' }, touch: { 1: 'nicker', [-1]: 'growl' },
  // A raven on Odin's shoulder, a snake on Loki's, a cat at Freyja's feet, and the tails of the two beasts.
  tail(tail, T, o, on, side, type) {
    if (type === K) { const q = Math.sin(T * .9 + o) + Math.sin(T * 2.3) * .4; if (side > 0) tail.rotation.set(Math.max(0, Math.sin(T * 1.7)) ** 6 * .35, Math.max(-.6, Math.min(.6, q * .9)), on ? Math.sin(T * 16) * .12 : 0); else tail.rotation.set(Math.sin(T * 1.6) * .16, Math.sin(T * 1.1 + 1) * .32, Math.sin(T * 1.3) * .14); }
    else if (type === Q) tail.rotation.set(0, Math.sin(T * 1.4 + o) * .5, Math.sin(T * 2.1) * .12);
    else { const b = .3 + .7 * Math.max(0, Math.sin(T * .9 + o)) ** 2; tail.rotation.set(Math.sin(T * 1.7 + o) * .1, side < 0 ? Math.sin(T * (on ? 9 : 2.2) + o) * .3 : 0, side > 0 ? Math.sin(T * (on ? 9 : 5) + o) * .42 * b : 0); }
  },
};

const orcs = {
  id: 'orcs', pieces: ORC_PIECES, World: RealmWorld, board: makeRealmBoard, makeCover: root => new SpellCover(root), guns: true,
  cine: { dist: 13, el: 5.5, y: 3.0 },
  title: 'Emberhold', lead: 'The last kingdom against the orc warband, on a battlefield torn into the sky.', page: 'Emberhold', loading: 'Opening the Rift…', win: 'Checkmate!',
  team: { 1: 'The kingdom', [-1]: 'The warband' }, pick: { 1: 'The kingdom, first move', [-1]: 'The warband' }, track: { 1: '#3d8bff', [-1]: '#7ddc28' },
  dust: ['#8a6f4c', '#b39a72', '#5f4a34'], party: ['#ffd45a', '#4a9cff', '#fff6d8', '#a4ff3c'],
  promo: 'The war horn calls a champion', opens: w => `The horn calls up ${w}`, fifty: 'Fifty moves each without a capture or a pawn moving.', pawn: 'Becomes a champion on the far side.',
  smoke: { 1: '#8b8390', [-1]: '#5a5058' }, chimneys: false, gait: { [P]: 'march', [B]: 'march', [R]: 'roll' }, stepSound: { [R]: 'roll' },
  cry: { 1: { text: 'Hold the line!', sound: 'banner', for: 1.9 }, [-1]: { text: 'Smash them!', sound: 'warcry', for: 1.9 } }, gallop: { 1: 'screech', [-1]: 'boar' }, touch: { 1: 'chirp', [-1]: 'snort' },
  // The archmage's crystals and the witch's skulls circle all the time; the two beasts swish their tails.
  tail(tail, T, o, on, side, type) { if (type === Q) { tail.rotation.set(0, T * (on ? 3.2 : .9) * side + o, 0); return; } const b = .3 + .7 * Math.max(0, Math.sin(T * .9 + o)) ** 2; tail.rotation.set(Math.sin(T * 1.7 + o) * .12, Math.sin(T * (on ? 7 : 1.9) + o) * .4, side < 0 ? Math.sin(T * (on ? 17 : 11) + o) * .35 * b : 0); },
};
// William Wallace and the Scots against King Edward and the English, 1297. Drawn from history, not from any film.
const scots = {
  id: 'scots', pieces: SCOTS_PIECES, World: ScotsWorld, board: makeStoneBoard, cover: { mud: true }, guns: true,
  cine: { dist: 13, el: 5, y: 3.0 },
  title: 'Wallace', lead: 'The Scots of William Wallace against Edward Longshanks, at Stirling Bridge.', page: 'Wallace: Scotland 1297', loading: 'Gathering the clans…', win: 'Checkmate!',
  team: { 1: 'Scotland', [-1]: 'England' }, pick: { 1: 'Scotland, first move', [-1]: 'England' }, track: { 1: '#2f6fe0', [-1]: '#d3222f' },
  dust: ['#6b5236', '#7f9a4a', '#4d3a26'], party: ['#2f6fe0', '#ffffff', '#ffd45a', '#d3222f'],
  promo: 'Raised on the field', opens: w => `A foot soldier becomes ${w}`, fifty: 'Fifty moves each without a capture or a foot soldier moving.', pawn: 'Raised to a higher rank on the far side.',
  smoke: { 1: '#8b837c', [-1]: '#8b837c' }, chimneys: false, gait: { [P]: 'march', [B]: 'march', [R]: 'roll' }, stepSound: { [R]: 'roll' },
  cry: { 1: { text: 'Alba gu bràth!', sound: 'alba', for: 1.9 }, [-1]: { text: 'For Saint George!', sound: 'george', for: 1.9 } }, gallop: { 1: 'whinny', [-1]: 'whinny' }, touch: { 1: 'nicker', [-1]: 'nicker' },
  tail(tail, T, o, on) { const b = .3 + .7 * Math.max(0, Math.sin(T * .9 + o)) ** 2; tail.rotation.set(Math.sin(T * 1.7 + o) * .08, 0, Math.sin(T * (on ? 9 : 5) + o) * .42 * b); },
};
export const THEMES = { xmas, war, norse, orcs, scots };
