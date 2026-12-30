// The armies of 1944 and their guests: who they are, what they wear, which flag they carry and what they sound like. Nothing is drawn here.
// Any two of them can meet. Side 1 always wears blue bands and side -1 red ones, so whoever fights, one look tells them apart.
import { of } from './era.js';
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB, FLAG } from './engine.js';

const who = (spy, scout, miner, sergeant, lieutenant, captain, major, colonel, general, marshal, bomb, flag) => ({ [SPY]: spy, [SCOUT]: scout, [MINER]: miner, [SERGEANT]: sergeant, [LIEUTENANT]: lieutenant, [CAPTAIN]: captain, [MAJOR]: major, [COLONEL]: colonel, [GENERAL]: general, [MARSHAL]: marshal, [BOMB]: bomb, [FLAG]: flag });

// ---------- Flags ----------
// colour(u, v): u runs from the pole (0) to the free end (1), v from bottom to top. The cloth is one and a half times as wide as it is high.
const spike = (x, y, r, t0) => { const a = ((Math.atan2(y, x) - t0) / (Math.PI * 2) * 5 % 1 + 1) % 1, k = Math.abs(a - .5) * 2; return Math.hypot(x, y) < r * (.4 + .6 * k ** 1.7); }; // inside a five-pointed star?
const stripes = (u, v) => { if (u < .4 && v > 6 / 13) { const a = u / .4 * 6 % 1 - .5, b = (v - 6 / 13) / (7 / 13) * 5 % 1 - .5; return Math.hypot(a, b) < .3 ? '#fbf8ee' : '#27418c'; } return Math.floor((1 - v) * 13) % 2 ? '#f7f2e6' : '#c8242f'; };
const colours = (u, v) => { const x = Math.abs(u - .5) * 1.4, y = Math.abs(v - .5); if ((x < .075 && y < .34) || (y < .075 && x < .34)) return '#111113'; if ((x < .13 && y < .34) || (y < .13 && x < .34)) return '#f4f1e6'; return v > .93 || v < .07 ? '#c22a2e' : '#5d6d79'; };
const FLAGS = {
  us: [stripes, 54, 39], ge: [colours, 42, 30],
  jp: [(u, v) => Math.hypot((u - .5) * 1.5, v - .5) < .3 ? '#c8202c' : '#f8f4ea', 48, 34],
  ru: [(u, v) => v > 2 / 3 ? '#f7f4ec' : v > 1 / 3 ? '#2a55b4' : '#cf2a2f', 24, 12],
  ar: [(u, v) => u * 1.5 < (.5 - Math.abs(v - .5)) * 1.15 ? '#c8242c' : v > 2 / 3 ? '#17171a' : v > 1 / 3 ? '#1f7a45' : '#f6f2e6', 48, 36], // the colours of the Arab Revolt of 1916
  tr: [(u, v) => { const x = (u - .36) * 1.5, y = v - .5; return (Math.hypot(x, y) < .27 && Math.hypot(x - .07, y) > .215) || spike(x - .31, y, .13, Math.PI) ? '#fbf7ee' : '#d21f2b'; }, 66, 44],
  am: [(u, v) => v > 2 / 3 ? '#d3222c' : v > 1 / 3 ? '#2447a8' : '#f2a233', 24, 12],
};

// ---------- The armies ----------
// us: cut like the Americans (canvas leggings, windscreen, no sidecar) or like the Germans (high boots, sidecar). hat, mark, gun, tank, car: see figures44.js.
// style: which band plays, see songs.js. cry: the alarm in their own language, and how it is written on the screen.
export const ARMIES = {
  us: { name: 'The Allies', adj: 'American', lang: 'en-US', cry: 'Alarm! Alarm!', say: 'Alarm! Alarm!', plane: ['bomber', 'dakota'],
    who: who('Agent of the Resistance', 'Despatch rider', 'Combat engineer', 'Machine gunner', 'Platoon leader', 'Captain of paratroops', 'Major in a jeep', 'Colonel in a Sherman', 'Patton', 'Montgomery', 'Buried mines', 'The Stars and Stripes'),
    team: { main: '#ecd9a4', deep: '#6b5a34', trim: '#fff3d2', metal: '#e0b657', skin: '#ffd2b4', hair: '#7a4b28', cloak: '#c9b27a', boot: '#8a5430', felt: '#93a34c', leg: '#e2cd98', tank: '#a9b862', tank2: '#78863f', us: true } },
  ge: { name: 'The Germans', adj: 'German', lang: 'de', cry: 'Alarm! Alarm!', say: 'Alarm! Alarm!', plane: ['stuka', 'tante'],
    who: who('The man in black', 'Motorcycle and sidecar', 'Pioneer', 'Machine gunner', 'Platoon leader', 'Captain of paratroops', 'Major in a field car', 'Colonel in a Tiger', 'General of armour', 'Rommel', 'Teller mines', 'The army’s colours'),
    team: { main: '#8b9ca9', deep: '#333b43', trim: '#2b2726', metal: '#cfd5de', skin: '#ffd9bf', hair: '#c79a55', cloak: '#627281', boot: '#28231f', felt: '#4d5a65', leg: '#6f7e8a', tank: '#7d8c98', tank2: '#56636e', us: false } },
  jp: { name: 'The Japanese', adj: 'Japanese', lang: 'ja', cry: '敵襲！ 敵襲！', say: 'Tekishū! Tekishū!', plane: ['val', 'li'], paint: ['#5f7350', '#c3c8b8'],
    who: who('The shadow of Iga', 'Motorcycle and sidecar', 'Pioneer', 'Machine gunner', 'Lieutenant with a katana', 'Captain of paratroops', 'Major in a field car', 'Colonel in a Chi-Ha', 'General of infantry', 'Yamamoto', 'Buried mines', 'The Rising Sun'),
    team: { main: '#c9a24a', deep: '#5e4620', trim: '#7a4c26', metal: '#e7bf55', skin: '#fbd6b2', hair: '#1f1a1a', cloak: '#a98a45', boot: '#5b3520', felt: '#a07c34', leg: '#b8923f', tank: '#b79a55', tank2: '#6f6a3a', camo: ['#7d7a3c', '#8a5a34'], us: false, hat: 'pot', mark: 'sun', gun: 'thompson', tankKind: 'chiha', car: 'field', spy: 'ninja' } },
  ru: { name: 'The Russians', adj: 'Russian', lang: 'ru', cry: 'Тревога! Тревога!', say: 'Trevoga! Trevoga!', plane: ['hawk', 'li'], paint: ['#66794f', '#a8c4d6'],
    who: who('Agent Katya', 'Motorcycle and sidecar', 'Sapper', 'Machine gunner', 'Platoon leader', 'Captain of scouts', 'Major in a field car', 'Colonel in a T-34', 'Rokossovsky', 'Zhukov', 'Buried mines', 'The white, blue and red'),
    team: { main: '#a08467', deep: '#4b392b', trim: '#5d3d26', metal: '#e0b657', skin: '#ffd6be', hair: '#b98a52', cloak: '#8b7158', boot: '#2a211d', felt: '#d8d2c8', leg: '#7a6a52', tank: '#74844e', tank2: '#4e5b36', us: false, hat: 'ushanka', mark: 'redstar', gun: 'thompson', tankKind: 't34', car: 'jeep', spy: 'woman' } },
  ar: { name: 'The Arabs', adj: 'Arab', lang: 'ar', cry: 'إنذار! إنذار!', say: 'Inzar! Inzar!', plane: ['hawk', 'li'], paint: ['#c79c62', '#a9c3cc'],
    who: who('The merchant who sees all', 'Rider of the dunes', 'Desert engineer', 'Machine gunner', 'Platoon leader', 'Captain of the desert guard', 'Major in a gun truck', 'Colonel in a desert tank', 'General of the desert army', 'The Falcon of the Desert', 'Buried mines', 'The flag of the Revolt'),
    team: { main: '#dba868', deep: '#6d4522', trim: '#6d4326', metal: '#e8bd4c', skin: '#d9a272', hair: '#231a16', cloak: '#b98a50', boot: '#8b5a34', felt: '#faf5ea', leg: '#cfa066', tank: '#d2a566', tank2: '#93683a', camo: ['#a8743c', '#e6c98f'], us: true, stache: true, hat: 'keffiyeh', mark: 'round', rings: ['#17171a', '#f6f2e6', '#1f7a45', '#c8242c'], gun: 'ak', tankKind: 'dome', car: 'truck', spy: 'robe' } },
  tr: { name: 'The Turks', adj: 'Turkish', lang: 'tr', cry: 'Alarm! Alarm!', say: 'Alarm! Alarm!', plane: ['hawk', 'li'], paint: ['#8b9a86', '#c2cbd0'],
    who: who('The agent from Ankara', 'Despatch rider', 'Combat engineer', 'Machine gunner', 'Platoon leader', 'Captain of commandos', 'Major in a jeep', 'Colonel in a battle tank', 'General of the army', 'The field marshal', 'Buried mines', 'The Crescent and Star'),
    team: { main: '#9fb58a', deep: '#3f5238', trim: '#3a3a2c', metal: '#e7c25c', skin: '#f3c49c', hair: '#2b1e18', cloak: '#7f9670', boot: '#2f2a24', felt: '#6f8a5f', leg: '#8ea57a', tank: '#93a67d', tank2: '#566a4a', camo: ['#5f7a4e', '#b39a6a'], us: true, stache: true, hat: 'pot', mark: 'crescent', gun: 'mp40', tankKind: 'wedge', car: 'jeep', spy: 'man' } },
  am: { name: 'The Armenians', adj: 'Armenian', lang: 'hy', cry: 'Տագնապ! Տագնապ!', say: 'Tagnap! Tagnap!', plane: ['hawk', 'li'], paint: ['#7a5a56', '#bcc3cc'],
    who: who('The courier from Yerevan', 'Mountain rider', 'Combat engineer', 'Machine gunner', 'Platoon leader', 'Captain of the mountain guard', 'Major in a jeep', 'Colonel in David of Sasun', 'General of the highlands', 'Baghramyan', 'Buried mines', 'The red, blue and apricot'),
    team: { main: '#94605a', deep: '#3d2422', trim: '#2e211d', metal: '#f0b54a', skin: '#efc09a', hair: '#1f1614', cloak: '#6e4440', boot: '#2a1f1b', felt: '#3a302e', leg: '#6b4a48', tank: '#8d7468', tank2: '#57433c', us: true, stache: true, hat: 'papakha', mark: 'round', rings: ['#d3222c', '#2447a8', '#f2a233'], gun: 'thompson', tankKind: 't34', car: 'jeep', spy: 'woman' } },
};
for (const [k, a] of Object.entries(ARMIES)) { a.key = k; a.flag = FLAGS[k]; }
export const KEYS = Object.keys(ARMIES);

// Stirling, 1297. Only these two meet there; how they look is in figures97.js.
const CLANSMEN = {
  1: { key: 'sc', name: 'The Scots', adj: 'Scottish', lang: 'en', cry: 'To arms! To arms!', say: 'To arms! To arms!', plane: ['bomber', 'dakota'],
    who: who('The wandering harper', 'Horn blower of the glens', 'The carpenter of Stirling Bridge', 'Spearman of the schiltron', 'Bowman of Ettrick Forest', 'Chief of a clan', 'Gallowglass of the isles', 'Hill rider', 'Andrew Moray', 'William Wallace', 'Pitch, straw and stakes', 'The Saltire') },
  [-1]: { key: 'en', name: 'The English', adj: 'English', lang: 'en', cry: 'To arms! To arms!', say: 'To arms! To arms!', plane: ['bomber', 'dakota'],
    who: who('The friar who is no friar', 'King’s messenger', 'Miner of the Forest of Dean', 'Man-at-arms', 'Longbowman', 'Captain of the castle guard', 'Knight on foot', 'Knight of the king', 'Earl de Warenne', 'Edward Longshanks', 'Pitch, straw and stakes', 'The three lions') },
};

// The Nile in the last years of the pharaohs: Cleopatra's Egypt against the Rome of Caesar. How they look is in figures30.js.
const NILOTS = {
  1: { key: 'eg', name: 'The Egyptians', adj: 'Egyptian', lang: 'el', cry: 'Στα όπλα! Στα όπλα!', say: 'Eis ta hopla! To arms!', plane: ['bomber', 'dakota'],
    who: who('The charmer of snakes', 'Trumpeter of the palace', 'Mason of the tombs', 'Spearman of Memphis', 'Bowman of Nubia', 'Captain of the Medjay', 'Servant of Sobek', 'War chariot', 'Young Pharaoh Caesarion', 'Cleopatra', 'A jar full of asps', 'The Eye of Horus') },
  [-1]: { key: 'rm', name: 'The Romans', adj: 'Roman', lang: 'it', cry: 'Ad arma! Ad arma!', say: 'Ad arma! To arms!', plane: ['bomber', 'dakota'],
    who: who('A senator and friend', 'Horn blower of the legion', 'Sapper of the Tenth', 'Legionary', 'Syrian archer', 'Centurion', 'Gladiator from Capua', 'Horseman in a silver mask', 'Agrippa', 'Julius Caesar', 'Stakes, iron thorns and fire', 'The eagle of the legion') },
};

// Mars, 2150: the robots who built the base, and those who came to look at it. How they look is in figures21.js.
const MARTIANS = {
  1: { key: 'bo', name: 'The Robots', adj: 'Robot', lang: 'en', cry: 'Alert! Alert!', say: 'Alert! Alert!', plane: ['bomber', 'dakota'],
    who: who('An agent in a raincoat', 'Iso', 'Drill robot of the deep mine', 'Trooper with a blaster', 'Trooper with a rail rifle', 'Captain with a sword of light', 'Breaker from the building site', 'Lancer on a steel horse', 'Nova', 'Prime', 'An energy mine', 'The reactor core') },
  [-1]: { key: 'al', name: 'The Aliens', adj: 'Alien', lang: 'en', cry: 'Zib zorr! Zib zorr!', say: 'Zib zorr! To the hive!', plane: ['bomber', 'dakota'],
    who: who('A visitor on holiday', 'Skitter, who is mostly legs', 'Digger with four thoughts at once', 'Grey with a ray gun', 'Watcher with a crystal staff', 'Captain with blades of bone', 'Brute with four arms', 'Rider on a beast of the dunes', 'The Hive Queen', 'The Overlord', 'A plant with an appetite', 'The crystal of their star') },
};

// Who is fighting: two different armies, the first to move first. The Allies and the Germans unless somebody chose otherwise.
export const pairOf = p => Array.isArray(p) && p.length === 2 && p[0] !== p[1] && p.every(k => Object.hasOwn(ARMIES, k)) ? [...p] : ['us', 'ge'];
let saved = null; try { saved = JSON.parse(localStorage.getItem('hiddenhand:armies')); } catch { /* no saved settings */ }
export const PAIR = pairOf(saved), ARMY = of({ 1297: CLANSMEN, 30: NILOTS, 2150: MARTIANS }) || { 1: ARMIES[PAIR[0]], [-1]: ARMIES[PAIR[1]] };
const BAND = { 1: { facing: '#2f74ea', base: '#2f62cc' }, [-1]: { facing: '#e0343a', base: '#cf2a2c' } };
export const dressed = (key, side) => ({ ...ARMIES[key].team, ...BAND[side], key });
export const TEAM44 = { 1: dressed(PAIR[0], 1), [-1]: dressed(PAIR[1], -1) };
export const WHO44 = { 1: ARMY[1].who, [-1]: ARMY[-1].who }, SIDE44 = { 1: ARMY[1].name, [-1]: ARMY[-1].name };

// "The Allies’ captain", but "The Japanese captain".
export const possessive = s => /(French|British|Japanese|English)$/.test(s) ? s : s + (s.endsWith('s') ? '’' : '’s');
