import * as THREE from 'three';
import { Game, COUNT, complete, SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB, FLAG, file, row, name, home as homeSquares, movable, isLake, PONDS, randomPonds, KIT } from './engine.js';
import { arrange, think as consider } from './ai.js';
import { Stage, ease } from './stage.js';
import { World } from './world.js';
import { makeBoard, Markers, ContactShadows, at, squareAt } from './board.js';
import { makePiece, dress, stands, portraits, TITLE, WHO, SIDE, TEAM, VEHICLE } from './figures.js';
import { ERA, WW2, NILE, MARS, OWN, LIVE, of } from './era.js';
import { TALL97 } from './figures97.js';
import { TALL30 } from './figures30.js';
import { TALL21 } from './figures21.js';
import { ClanWorld } from './world97.js';
import { NileWorld } from './world30.js';
import { MarsWorld } from './world21.js';
import { Air97, Front97, Outposts97, Ruins97 } from './sides97.js';
import { Air30, Front30, Outposts30, Ruins30 } from './sides30.js';
import { Air21, Front21, Outposts21, Ruins21 } from './sides21.js';
import { ARMY, PAIR, pairOf, possessive } from './armies.js';
import { muster } from './muster.js';
import { Air } from './air.js';
import { Front } from './front.js';
import { groundAt } from './world.js';
import { heightAt } from './field.js';
import { march, meet, unveil, turn, facing, Idle } from './battle.js';
import { Badges, badgeURL } from './badges.js';
import { blow } from './kit.js';
import { sound } from './sound.js';
import { Weather } from './weather.js';
import { Ruins } from './ruin.js';
import { HILL, hill, meet as meetGround } from './hills.js';
import { WEAPON, ICON, weaponArt, scan, strike, screen as smokeScreen, drift } from './specials.js';
import { Outposts } from './outpost.js';
import { Triumph } from './triumph.js';

const $ = id => document.getElementById(id), body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEVEL = { easy: 'easy', medium: 'medium', hard: 'hard' }, ORDER = [MARSHAL, GENERAL, COLONEL, MAJOR, CAPTAIN, LIEUTENANT, SERGEANT, MINER, SCOUT, SPY, BOMB, FLAG];
const TALL = WW2 ? [1.0, 1.1, 1.0, 1.05, 1.05, 1.15, 1.05, 1.1, 1.15, 1.15, 1.2, .85, 1.35] : OWN ? of({ 1297: TALL97, 30: TALL30, 2150: TALL21 }) : [1.0, 1.05, 1.0, 1.0, 1.1, 1.05, 1.15, 1.1, 1.45, 1.2, 1.2, .85, 1.35];
// What things are called, war by war. heavy: whom the second weapon can hit; light: what the towers search with, by day and by night.
const TALK = WW2 ? { heavy: 'tank or jeep', heavies: 'tanks and jeeps', run: 'scout racing', runner: 'scout', radar: 'the radar', missile: 'a Tomahawk', gun: 'cannon', hitMine: n => `They bombed your ${n}cannon`, hitTheirs: n => `Your plane hit their ${n}cannon`, tower: 'outposts', light: ['laser', 'searchlight'] }
  : NILE ? { heavy: 'champion or charioteer', heavies: 'champions and charioteers', run: 'runner racing', runner: 'runner', radar: 'the falcon of Horus', missile: 'a burning bolt', gun: 'siege engine', hitMine: n => `A burning bolt smashed your ${n}siege engine`, hitTheirs: n => `Your burning bolt smashed their ${n}siege engine`, tower: 'watchtowers', light: ['lookout’s mirror', 'lookout’s fire'] }
  : MARS ? { heavy: 'breaker or rider', heavies: 'breakers and riders', run: 'scout racing', runner: 'scout', radar: 'the scan drone', missile: 'a nova shot', gun: 'gun', hitMine: n => `Their ship burned your ${n}gun`, hitTheirs: n => `Your ship burned their ${n}gun`, tower: 'watchtowers', light: ['laser', 'searchlight'] }
  : OWN ? { heavy: 'champion or horseman', heavies: 'champions and horsemen', run: 'runner racing', runner: 'runner', radar: 'the falcon', missile: 'a fire stone', gun: 'siege engine', hitMine: n => `A fire stone smashed your ${n}siege engine`, hitTheirs: n => `Your fire stone smashed their ${n}siege engine`, tower: 'watchtowers', light: ['lookout’s mirror', 'lookout’s fire'] }
  : { heavy: 'colonel or major', heavies: 'colonels and majors', run: 'skirmisher running', runner: 'scout', radar: 'the spyglass', missile: 'a rocket' };
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('hiddenhand:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('hiddenhand:' + k, JSON.stringify(v)); } catch { /* private window: play on without saving */ } },
};
let triumph, stage, world, weather, posts, table, marks, badges, shade, pics, idle;
let game = new Game(), cfg = { mode: 'ai', level: 'easy', human: 1 };
let phase = 'menu';   // menu | setup | curtain | play | over
let me = 0;           // whose eyes we see through: 1, -1, or 0 while the device changes hands
let fighters = [];   // the two in a close-up; anyone who would stand in front of them ducks out of the picture
let busy = false, turnId = 0, view = 1, sel = -1, legal = [], hover = -1, cursor = -1, hint = null, closeUps = true, faces = true, rough = true, discs = false, hills = false, raids = true, air = null, front = null, ruins = null, tall = false, tray = 0, news = '', after = null;
let looking = false, refit = false, aiming = null, smokeAt = -1; // the special weapon in hand, and whom the smoke is for while a partner is being chosen
const men = new Map(); // square -> mesh
// Which way a piece looks: at the player holding the device, or at the enemy.
const yawOf = side => faces && phase !== 'menu' ? (view > 0 ? 0 : Math.PI) : facing(side), ease1 = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// ---------- The computer player ----------
const ai = {
  jobs: new Map(), id: 0, worker: null,
  init() {
    try {
      this.worker = new Worker(URL.createObjectURL(new Blob([__WORKER__], { type: 'text/javascript' })));
      this.worker.onmessage = ({ data }) => { this.jobs.get(data.id)?.ok(data.move); this.jobs.delete(data.id); };
      this.worker.onerror = () => { this.worker = null; for (const j of this.jobs.values()) j.ok(consider(j.q.view, j.q.level)); this.jobs.clear(); };
    } catch { this.worker = null; } // where workers are not allowed, it thinks on the page instead
  },
  // It is handed only what that side could see for itself.
  ask(level) { const q = { id: ++this.id, view: game.view(game.turn), level }; return new Promise(ok => { if (this.worker) { this.jobs.set(q.id, { ok, q }); this.worker.postMessage(q); } else setTimeout(() => ok(consider(q.view, level)), 60); }); },
};

// ---------- Pieces on the field ----------
const shown = p => phase === 'menu' || phase === 'over' || p.seen || (phase !== 'curtain' && p.side === me) ? p.rank : 0;
function put(s) { const p = game.cells[s], m = makePiece(p.side, shown(p)); m.position.copy(at(s)); m.rotation.y = m.userData.yaw = yawOf(p.side); stage.scene.add(m); men.set(s, m); return m; }
function sync() { table.userData.ponds(game.ponds); idle.clear(); stage.settle(); for (const m of men.values()) stage.scene.remove(m); men.clear(); for (let s = 0; s < 100; s++) if (game.cells[s]) put(s); }
// Put cloaks on and take them off, according to who is looking.
function recloak() { idle.clear(); for (const [s, m] of men) { const r = shown(game.cells[s]); if (m.userData.shows !== r) dress(m, m.userData.side, r); } }
// Whom a tower caught is a stranger again once the enemy has had his turn: back under the cloak, with a wisp of smoke.
function vanish() { for (const [s, m] of men) { const p = game.cells[s], r = p && shown(p); if (!p || r || !m.userData.shows) continue; idle.stop(m); dress(m, p.side, 0); if (!calm) for (let i = 0; i < 5; i++) world.puff(at(s).setY(.25 + i * .14), { size: .42, alpha: .5, rise: .25, life: 1.1, color: '#e9e2d2', wide: .22 }); } }
const MINE = TITLE[BOMB].toLowerCase(), rankName = (side, r) => WHO[side][r] + (r < BOMB ? `, rank ${r}` : '');

// The map table or the bare field; pieces on coloured stands or on their own feet. Whoever is in the middle of something changes at the next chance.
let stale = false; function scenery(again) { table.userData.ground(rough); stands(discs); marks.colours(discs); badges.plain = !discs; seats(); stale ||= !!again; }
// The guns and the outposts stand beside the board, or on an upright screen behind the armies.
function seats() { if (!posts) return; tall = portrait() && phase !== 'menu'; front.seat(tall); posts.seat(!rough, tall); air.keep = [...front.guns.map(g => g.root), ...posts.towers.map(w => w.g)].map(g => g.position.clone().setY(0)); }
// A gun or the outposts have been hit.
function loss(side, n) {
  const own = cfg.mode === 'ai' ? side === cfg.human : null, S = SIDE[side]; const t = n < 3 ? own === null ? `${S} have lost a ${TALK.gun}` : TALK[own ? 'hitMine' : 'hitTheirs'](n > 1 ? 'second ' : '') : own === null ? `The ${TALK.tower} of ${S.replace('The', 'the')} are gone` : own ? `Your ${TALK.tower} are gone` : `Their ${TALK.tower} are gone: nobody watches you now`; toast(t, 3200); say(t);
}
function restand() { if (!stale || busy) return; stale = false; idle.clear(); for (const m of men.values()) dress(m, m.userData.side, m.userData.shows); }

// ---------- The outposts ----------
// Where the light of one side can look for the other: every man, but rather one with room to move. Who he is plays no part.
function huntable(side) { const l = []; for (let s = 0; s < 100; s++) { const p = game.cells[s]; if (!p || p.side === side) continue; const v = at(s), free = [s - 10, s + 10, file(s) ? s - 1 : -1, file(s) < 9 ? s + 1 : -1].some(q => q >= 0 && q < 100 && !isLake(q, game.ponds) && game.cells[q]?.side !== p.side); l.push([v.x, v.z, free ? 5 : 1]); } return l.length ? l : [[(Math.random() - .5) * 8, -side * (1.5 + Math.random() * 3), 1]]; }
let crier = null; function alarm(tower, side) { const el = $('alarm'); el.dataset.side = side; el.textContent = LIVE ? ARMY[side].say : 'Alarm! Alarm!'; el.classList.add('on'); crier = { tower, end: performance.now() + 3400 }; sound.alarm(side); front?.salute(side); }
function callOut(near) { const el = $('alarm'); if (performance.now() > crier.end || phase === 'menu') { el.classList.remove('on'); crier = null; return; } el.classList.toggle('far', near); const v = crier.tower.g.position.clone(); v.y += 1.95 + hill(v.x, v.z); v.project(stage.camera); const tag = $('tagTop').getBoundingClientRect(), up = portrait(), w = el.offsetWidth / 2 + 8, x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; el.style.transform = `translate(${Math.min(innerWidth - w, Math.max(up ? w : tag.right + w, x))}px,${Math.min(innerHeight - 160, Math.max(el.offsetHeight + 8 + (up ? tag.bottom : 0), y))}px) translate(-50%,-100%)`; }

// ---------- A turn ----------
const mine = () => !busy && (phase === 'setup' || (phase === 'play' && game.winner === null && game.turn === me));
const save = () => store.set('game', { game: game.save(), cfg, ...(WW2 && { armies: PAIR }), phase: phase === 'setup' ? 'setup' : 'play', me });

async function play(from, to) {
  if (busy || phase !== 'play') return; const id = ++turnId, gone = () => id !== turnId; busy = true; clearSel(); hint = null; hover = -1;
  const a = men.get(from), d = men.get(to), p = game.cells[from], foe = game.cells[to], ra = shown(p), rd = foe && shown(foe), caught = posts?.spot(p.side, at(from), at(to), a), e = game.play(from, to, { lit: !!(caught && game.kit) }), unseen = e.veiled && p.side !== me; save(); for (const m of [a, d]) if (m) { idle.stop(m); m.userData.duck = 1; m.visible = true; m.scale.setScalar(1); } men.delete(from); paint(); hud();
  const kit = { stage, world, sound: { play: (...x) => { if (!gone()) sound.play(...x); } } }, goal = at(to), dir = goal.clone().sub(at(from)).normalize();
  if (!foe) {
    men.set(to, a); if (unseen) { const S = [at(from), goal]; while (S.length < 6) { const s = Math.floor(Math.random() * 100); if (!isLake(s, game.ponds)) S.push(at(s)); } a.visible = false; a.position.copy(goal); await drift(kit, S); a.visible = true; } else await march({ ...kit, m: a, to: goal, rank: ra }); if (gone()) return; if (!ra && p.seen) await unveil({ ...kit, m: a, side: p.side, rank: p.rank }); if (gone()) return;
    if (Math.abs(Math.sin((a.rotation.y - yawOf(p.side)) / 2)) > .03) turn(stage, a, yawOf(p.side)); if (!unseen) kit.sound.play('move'); news = e.lit ? `The ${TALK.light[posts.laser > .5 ? 0 : 1]} caught ${an(TITLE[p.rank].toLowerCase())} of ${SIDE[p.side].replace('The', 'the')} at ${name(to)}.` : e.veiled ? `${SIDE[p.side]} moved somebody in the ${MIST.toLowerCase()}.` : p.seen && !ra ? `${SIDE[p.side]} sent a ${TALK.run} to ${name(to)}.` : `${SIDE[p.side]} moved from ${name(from)} to ${name(to)}.`; say(news); if (e.lit) toast(p.side === me && cfg.mode === 'ai' ? `They see your ${TITLE[p.rank].toLowerCase()} for one turn` : `Caught in the light: ${an(TITLE[p.rank].toLowerCase())}`, 2600);
  } else {
    const near = closeUps && !calm; if (!near) stage.rush = 1.5; if (near) body.classList.add('near'); fighters = near ? [a, d] : []; await march({ ...kit, m: a, to: goal.clone().addScaledVector(dir, WW2 ? -1 : OWN ? -.86 : -.76), rank: ra }); if (gone()) return;
    await meet({ ...kit, a, d, A: p.rank, D: foe.rank, result: e.result, veiled: { a: !ra, d: !rd }, near, on: w => { if (gone()) return; if (w === 'known') versus(e, p.side); if (w === 'result') verdict(e, p.side); } }); if (gone()) return;
    if (e.result <= 0) stage.scene.remove(a); if (e.result >= 0) stage.scene.remove(d); if (e.result >= 0) men.delete(to); if (e.result > 0) men.set(to, a);
    if (game.winner === null) endClose(); if (front && e.result) front.salute(e.result > 0 ? p.side : -p.side); if (e.result > 0) { await march({ ...kit, m: a, to: goal, rank: p.rank, sec: .4 }); if (gone()) return; turn(stage, a, yawOf(p.side)); }
    news = tell(e, p.side); say(news);
  }
  if (!gone()) after1(id, foe ? .5 : .35);
}
// What follows every turn, whether somebody moved or a weapon was used.
async function after1(id, pause) {
  stage.rush = 1; busy = false; if (game.winner === null) vanish(); skyNow(); paint(); hud(); if (game.winner !== null) return finish();
  if (cfg.mode === 'two') { await stage.wait(pause); if (id === turnId) curtain(game.turn, () => { show('play'); startTurn(); }); } else { if (pause > 1) await stage.wait(1.2); if (id === turnId) computer(); }
}
const an = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;

// ---------- The special weapons ----------
const spots = () => !aiming ? [] : smokeAt >= 0 ? [smokeAt, ...game.partners(smokeAt)] : game.targets(aiming), WEAPONS = kind => ({ radar: TALK.radar, missile: TALK.missile, smoke: 'smoke' })[kind];
function arm(kind) { // press once to aim, again to put it away
  if (!mine() || phase !== 'play' || !game.kit?.[game.turn][kind]) return; sound.wake(); const again = aiming === kind; clearSel(); hint = null; $('board').focus({ preventScroll: true }); if (again) { sound.play('swap'); paint(); hud(); return; }
  if (!game.targets(kind).length) { sound.play('no'); toast({ radar: 'Nobody is left to look at', missile: `No ${TALK.heavy} of theirs is known yet`, smoke: 'They don’t know any of your men yet' }[kind], 2600); paint(); hud(); return; }
  aiming = kind; sound.play('pick'); say(aimText()); paint(); hud();
}
const aimText = () => ({ radar: 'Tap a hidden enemy to see who it is', missile: OWN ? `Tap a known ${TALK.heavy} to hit him` : `Tap a known ${TALK.heavy} to destroy it`, smoke: smokeAt < 0 ? 'Tap the man to hide again' : 'Tap a neighbour to swap places, or him again to stay' })[aiming];
function aimAt(s) {
  if (!spots().includes(s)) { sound.play('no'); clearSel(); paint(); hud(); return; }
  if (aiming === 'smoke' && smokeAt < 0 && game.partners(s).length) { smokeAt = s; sound.play('pick'); say(aimText()); paint(); hud(); return; } fire(aiming, smokeAt < 0 ? s : smokeAt, s);
}
async function fire(kind, s, to = s) {
  if (busy || phase !== 'play') return; const id = ++turnId, gone = () => id !== turnId; busy = true; clearSel(); hint = null; hover = -1; const p = game.cells[s], m = men.get(s), side = game.turn, knew = shown(p), near = [s, ...(kind === 'smoke' ? game.partners(s) : [])], e = game.use(kind, s, to); save();
  for (const q of near) { const x = men.get(q); idle.stop(x); x.userData.duck = 1; x.visible = true; x.scale.setScalar(1); } paint(); hud(); const kit = { stage, world, sound: { play: (...x) => { if (!gone()) sound.play(...x); } } }, S = SIDE[side]; if (side !== me) toast(`${S} use ${WEAPONS(kind)}`, 2400);
  if (kind === 'radar') { await scan(kit, at(s), side); if (gone()) return; const w = p.seen && TITLE[p.rank].toLowerCase(); if (w && !knew) await unveil({ ...kit, m, side: p.side, rank: p.rank }); if (gone()) return; news = w ? `${S} found out ${an(w)} at ${name(s)}.` : `${S} looked at ${name(s)}: it does not move, so it is a ${MINE} or the flag.`; toast(p.side === me ? (w ? `They know your ${w} now` : `They know your ${p.rank === FLAG ? 'flag' : MINE} doesn’t move`) : w ? `It is ${an(w)}` : `It doesn’t move: a ${MINE} or the flag`, 3200); }
  if (kind === 'missile') { await strike(kit, m, side, VEHICLE[p.rank]); if (gone()) return; stage.scene.remove(m); men.delete(s); if (front) front.salute(side); news = `${S} destroyed ${an(TITLE[p.rank].toLowerCase())} at ${name(s)} with ${WEAPONS(kind)}.`; toast(`${TITLE[p.rank]} destroyed`, 2400); }
  if (kind === 'smoke') { await smokeScreen(kit, near.map(at), () => { if (gone()) return; for (const q of near) { stage.scene.remove(men.get(q)); men.delete(q); put(q); } }); if (gone()) return; news = `${S} hid somebody in the smoke.`; if (side === me) toast('Hidden again', 1800); }
  say(news); after1(id, 1.1);
}
// The weather counts in this game: mist hides who moves, and after rain the ground is mud. It is fixed when a turn begins.
function skyNow() {
  if (!game.kit || phase !== 'play') return; const on = weather.on.weather, was = game.sky, mist = on && weather.now.mist > (was.mist ? .5 : .65), mud = on && weather.wet > (was.mud ? .4 : .55); if (mist === was.mist && mud === was.mud) return; game.sky = { mud, mist }; if (mist && !was.mist) toast(MIST + ': nobody sees who moves', 3000); else if (mud && !was.mud) toast(MUDTEXT(), 3000);
}
const MIST = NILE || MARS ? 'Dust' : 'Mist', MUD = MARS ? 'Slime' : 'Mud', MUDTEXT = () => `${MUD}: ${TALK.heavies} rest every other turn`;
function tell(e, side) {
  const A = TITLE[e.rank].toLowerCase(), D = TITLE[e.foe].toLowerCase(), S = SIDE[side];
  if (e.foe === FLAG) return `${S} took the flag!`; if (e.foe === BOMB) return e.result > 0 ? `${S} cleared a ${MINE} at ${name(e.to)}.` : `${S} lost a ${A} to a ${MINE} at ${name(e.to)}.`;
  return e.result > 0 ? `${possessive(S)} ${A} beat ${an(D)} at ${name(e.to)}.` : e.result < 0 ? `${S} attacked with ${an(A)} and lost to ${an(D)} at ${name(e.to)}.` : `Both sides lost ${an(A)} at ${name(e.to)}.`;
}
function endClose() { fighters = []; body.classList.remove('near'); $('versus').classList.remove('on'); stage.rush = 1; home(); }
function versus(e, side) { // the French always stand on the left
  const box = $('versus'), R = { [side]: e.rank, [-side]: e.foe }; for (const [i, s] of [[0, 1], [1, -1]]) { const f = box.querySelectorAll('figure')[i], r = R[s]; f.className = ''; f.querySelector('.pic').src = pics[s * 20 + r]; f.querySelector('.rk').src = badgeURL(s, r); f.querySelector('b').textContent = TITLE[r]; f.querySelector('span').textContent = WHO[s][r]; } $('verdict').textContent = 'against'; box.classList.add('on');
}
function verdict(e, side) { const f = $('versus').querySelectorAll('figure'), i = side > 0 ? 0 : 1; if (e.result <= 0) f[i].className = 'lost'; if (e.result >= 0) f[1 - i].className = 'lost'; $('verdict').textContent = e.foe === FLAG ? 'captured' : e.foe === BOMB ? (e.result > 0 ? 'cleared' : NILE && side < 0 ? 'bitten' : MARS ? side > 0 ? 'swallowed' : 'fried' : OWN ? 'burnt' : 'blown up') : e.result ? 'beaten' : 'both fall'; }

async function computer() {
  if (phase !== 'play' || game.winner !== null || cfg.mode !== 'ai' || game.turn === cfg.human) return; const id = turnId; hud();
  const [m] = await Promise.all([ai.ask(cfg.level), stage.wait(.45)]); if (id === turnId && phase === 'play' && m && !(m.use ? game.targets(m.use).includes(m.at) : game.movesFrom(m.from).includes(m.to))) return computer(); // the ground changed while it was thinking
  if (id === turnId && phase === 'play' && m) m.use ? fire(m.use, m.at, m.to) : play(m.from, m.to);
}
async function askHint() {
  if (!mine() || phase !== 'play') return; const id = turnId; $('hint').disabled = true; $('status').textContent = 'Asking the staff officers…'; const m = await ai.ask('hard'); $('hint').disabled = false; if (id !== turnId || !mine() || !m) return;
  clearSel(); if (m.use) { hint = m.to === undefined || m.to === m.at ? [m.at] : [m.at, m.to]; paint(); hud(); toast(`Try ${WEAPONS(m.use)} here`, 3200); say(`Hint: use ${WEAPONS(m.use)} at ${name(m.at)}`); return; }
  hint = [m.from, m.to]; paint(); hud(); toast(`Try the ${TITLE[game.cells[m.from].rank].toLowerCase()}`, 3200); say(`Hint: ${name(m.from)} to ${name(m.to)}`);
}
// A bomb came down close by: everybody near it jumps.
function startle(p, size) { if (phase !== 'play' || busy) return; for (const m of men.values()) { const d = m.position.distanceTo(p); if (d < 6 && !idle.on.has(m) && !(m.userData.hop?.y > 0)) m.userData.hop = { y: .001, v: (1 - d / 6) * 2.3 * size, d: d * .03 }; } }
function hop(dt) { for (const m of men.values()) { const h = m.userData.hop; if (!h) continue; if ((h.d -= dt) > 0) continue; h.y += h.v * dt; h.v -= 11 * dt; if (h.y <= 0 || busy || idle.on.has(m) || m === men.get(sel)) { if (!busy || !m.userData.limbs) m.position.y = 0; m.userData.hop = null; } else m.position.y = h.y; } }
function finish() {
  const w = game.winner, id = turnId, you = cfg.mode === 'ai' && w === cfg.human; phase = 'over'; looking = false; store.set('game', null); clearSel(); recloak(); paint(); hud(); show('over'); body.classList.add('near'); if (!closeUps || calm) endClose();
  sound.play(cfg.mode === 'ai' && w && !you ? 'lose' : w ? 'win' : 'sad', w); stage.wait(.9).then(() => { if (id !== turnId) return; fighters = []; body.classList.remove('near'); $('versus').classList.remove('on'); stage.rush = 1; if (w) { triumph.start(w, undefined, view > 0 ? 0 : Math.PI); triumph.view(); banner(w); } else stage.cinema(undefined, { dist: 18, el: 17, y: .9 }); });
  if (w) { let n = 0; for (const [s, m] of men) if (game.cells[s].side === w && movable(game.cells[s].rank) && !calm) { const d = 1 + (n++ % 9) * .09; stage.wait(d).then(async () => { for (let i = 0; i < 16 && id === turnId; i++) await stage.tween(.45, t => { m.position.y = Math.sin(Math.PI * t) * .32; }, t => t); m.position.y = 0; }); } for (let i = 0; i < 9; i++) stage.wait(1.1 + i * .4).then(() => id === turnId && world.burst(new THREE.Vector3((i % 3 - 1) * 3.6, 2 + i % 2, (i % 4 - 1.5) * 2.4), w > 0 ? ['#4f86ff', '#ffffff', '#ff4a55'] : ['#ff4a40', '#ffffff', '#ffd45a'], 80, 1.7, 3)); world.parade(true, w); }
  const turns = Math.ceil(game.log.length / 2), count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, left = s => game.cells.filter(p => p?.side === s).length;
  $('overTitle').textContent = !w ? 'Neither side breaks' : cfg.mode === 'ai' ? (you ? 'The field is yours' : 'Your flag is lost') : `${SIDE[w]} win`; if (w && game.reason === 'stuck' && !you && cfg.mode === 'ai') $('overTitle').textContent = 'Your army is spent';
  $('overText').textContent = (game.reason === 'flag' ? `${SIDE[w]} took the flag in ${count(turns, 'turn')}, with ${count(left(w), 'piece')} still standing.` : game.reason === 'stuck' && w ? `${SIDE[-w]} have nobody left who can move, after ${count(turns, 'turn')}.` : game.reason === 'stuck' ? 'Nobody on either side can move.' : 'Three hundred turns went by without a fight, so the armies march home.') + (cfg.mode === 'ai' && w ? ` ${you ? 'You beat the computer on' : 'The computer was playing on'} ${LEVEL[cfg.level]}.` : '');
  $('overPic').src = pics['face' + (w || 1)]; say($('overTitle').textContent + '. ' + $('overText').textContent);
  // The show runs for a while before the card with the result comes; a tap or a key brings it at once.
  let open = false; const card = () => { if (open || id !== turnId || phase !== 'over') return; open = true; off(); body.classList.remove('gala'); $('triumph').hidden = true; if (triumph.on) { triumph.calmDown(); triumph.view(true); } $('over').hidden = false; $('again').focus({ preventScroll: true }); };
  const from = performance.now() + 1500, skip = e => { if (id !== turnId) return off(); if (performance.now() < from || (e.type === 'keydown' && !['Enter', ' ', 'Escape'].includes(e.key))) return; e.preventDefault(); card(); }, off = () => { for (const k of ['pointerup', 'keydown']) removeEventListener(k, skip, true); };
  if (w) { body.classList.add('gala'); for (const k of ['pointerup', 'keydown']) addEventListener(k, skip, true); } stage.wait(!w ? 1.2 : cfg.mode === 'ai' && !you ? 9 : 12.5).then(card);
}
// "Victory of Ararat", letter by letter, over a ribbon in the colours of the country.
function banner(w) {
  const el = $('triumph'), { name, cols } = triumph.land; el.querySelector('.who').textContent = `${SIDE[w]} win`; let n = 0; el.querySelector('.what').replaceChildren(...`Victory of ${name}`.split(' ').flatMap((word, i) => { const s = document.createElement('span'); s.append(...[...word].map(c => { const b = document.createElement('b'); b.textContent = c; b.style.animationDelay = 1.1 + n++ * .045 + 's'; return b; })); return i ? [' ', s] : [s]; }));
  el.querySelector('i').style.background = `linear-gradient(90deg,${cols.map((c, i) => `${c} ${i * 100 / 3}% ${(i + 1) * 100 / 3}%`).join(',')})`; el.hidden = false;
}
function curtainDown() { triumph.clear(); body.classList.remove('gala'); $('triumph').hidden = true; } // the show is over: back to the hour it was

// ---------- Before the battle ----------
const placed = r => game.cells.reduce((n, p) => n + (p?.side === me && p.rank === r), 0), left = r => COUNT[r] - placed(r), full = () => ORDER.every(r => !left(r)), zone = s => s >= 0 && (me > 0 ? s < 40 : s > 59);
function choose(r) { if (!mine() || phase !== 'setup') return; if (sel >= 0) { takeBack(sel); return; } tray = tray === r || !left(r) ? 0 : r; sound.play('pick'); paint(); hud(); }
function drop(s, r, wait = 0) { // one piece comes down onto its square
  game.cells[s] = { id: 0, side: me, rank: r, moved: false, seen: false }; const m = put(s); if (calm) return; m.position.y = 2.2 + wait * 3; m.visible = wait === 0; stage.wait(wait).then(() => { if (men.get(s) !== m) return; m.visible = true; return stage.tween(.34, t => { if (men.get(s) === m && sel !== s) m.position.y = 2.2 * (1 - t); }, ease.bounce); }).then(() => { if (men.get(s) === m && phase === 'setup') { world.burst(at(s).setY(.04), ['#b39a72', '#8a6f4c'], 5, .3); } });
}
function place(s) { if (!tray || !zone(s) || game.cells[s]) return false; const r = tray; drop(s, r); sound.play('swap'); say(`${TITLE[r]} placed at ${name(s)}, ${left(r)} left`); if (!left(r)) tray = ORDER.find(q => left(q)) || 0; save(); paint(); hud(); return true; }
function lift(s) { const m = men.get(s); if (m) { idle.stop(m); stage.scene.remove(m); } men.delete(s); game.cells[s] = null; }
function takeBack(s) { const r = game.cells[s].rank; sel = -1; legal = []; lift(s); tray = r; sound.play('pick'); say(`${TITLE[r]} taken off the field`); save(); paint(); hud(); }
function clearArmy() { if (!mine() || phase !== 'setup') return; clearSel(); for (const s of homeSquares(me)) if (game.cells[s]) lift(s); tray = 0; sound.play('shuffle'); save(); paint(); hud(); }
// Puts everyone who is still missing on the empty squares, the way a sensible army that looks most like yours would stand.
function fill(want) {
  const S = homeSquares(me), have = S.map(s => game.cells[s]?.rank); if (!want) { let best = -1; for (let i = 0; i < 250; i++) { const a = arrange(Math.random, game.ponds), n = a.filter((r, j) => r === have[j]).length; if (n > best) { best = n; want = a; } } }
  const open = S.map((s, i) => [s, want[i]]).filter(([s]) => !game.cells[s]); let n = 0; const rest = []; for (const [s, r] of open) if (left(r)) drop(s, r, n++ * .018); else rest.push(s); for (const s of rest) drop(s, ORDER.find(r => left(r)), n++ * .018); tray = 0; sound.play('shuffle'); save(); paint(); hud();
}
function trayRows() {
  if (!$('trayRows').children.length || $('trayRows').dataset.side !== String(me)) { $('trayRows').dataset.side = me; $('trayRows').innerHTML = ORDER.map(r => `<button type="button" data-rank="${r}"><img class="pic" src="${pics[me * 20 + r]}" alt="" draggable="false"><img class="rk" src="${badgeURL(me, r)}" alt=""><i></i><span>${TITLE[r].replace('Powder mine', 'Mine')}</span></button>`).join(''); }
  for (const b of $('trayRows').children) { const r = +b.dataset.rank, n = left(r); b.querySelector('i').textContent = n || ''; b.disabled = !n && sel < 0; b.setAttribute('aria-pressed', tray === r); b.setAttribute('aria-label', `${TITLE[r]}, ${n} left to place`); }
}
function setup(side) { me = view = side; tray = 0; show('setup'); recloak(); home(); paint(); hud(); }
async function swap(a, b) {
  if (!game.cells[b]) { const m = men.get(a), id = turnId; busy = true; clearSel(); idle.stop(m); game.cells[b] = game.cells[a]; game.cells[a] = null; men.delete(a); men.set(b, m); paint(); sound.play('swap'); const p = m.position.clone(), q = at(b); await stage.tween(.3, t => { m.position.lerpVectors(p, q, t); m.position.y = Math.sin(Math.PI * t) * .45 + p.y * (1 - t); }); if (id !== turnId) return; busy = false; save(); paint(); hud(); return; }
  const A = men.get(a), B = men.get(b), c = game.cells, id = turnId; busy = true; clearSel(); [c[a], c[b]] = [c[b], c[a]]; men.set(a, B); men.set(b, A); idle.stop(A); idle.stop(B); paint(); sound.play('swap'); hud();
  const pa = A.position.clone(), pb = B.position.clone(), qa = at(b), qb = at(a); await stage.tween(.38, t => { A.position.lerpVectors(pa, qa, t); A.position.y = Math.sin(Math.PI * t) * .55 + pa.y * (1 - t); B.position.lerpVectors(pb, qb, t); B.position.y = Math.sin(Math.PI * t) * .3; }); if (id !== turnId) return; busy = false; save(); paint(); hud();
}
async function shuffle() {
  if (!mine() || phase !== 'setup') return; if (!full()) { clearSel(); fill(); return; } const id = turnId; busy = true; clearSel(); sound.play('shuffle'); const S = homeSquares(me), want = arrange(Math.random, game.ponds), old = S.map(s => [men.get(s), game.cells[s]]), by = {}; for (const o of old) (by[o[1].rank] ||= []).push(o); idle.clear();
  const go = S.map((s, i) => { const [m, p] = by[want[i]].pop(); game.cells[s] = p; men.set(s, m); return [m, m.position.clone(), at(s), Math.random() * .3]; }); paint(); await stage.tween(.75, t => { for (const [m, a, b, d] of go) { const u = THREE.MathUtils.smoothstep(t, d, d + .7); m.position.lerpVectors(a, b, u); m.position.y = Math.sin(Math.PI * u) * (.3 + d); } }, t => t); if (id !== turnId) return; busy = false; save(); paint(); hud();
}
function ready() {
  if (!mine() || phase !== 'setup' || !full()) return; sound.wake(); clearSel(); tray = 0; stage.settle(); const army = game.ranks(me); store.set('army', army); game.place(me, army);
  if (cfg.mode === 'two') { if (me > 0) curtain(-1, () => setup(-1), true); else curtain(1, () => { show('play'); opening(); startTurn(); }, 2); return; } show('play'); opening(); skyNow(); save(); recloak(); home(); paint(); hud(); computer();
}
function opening() { news = ''; if (air) { air.wait = 7 + Math.random() * 4; front.wait = 3.5; } sound.play('begin', cfg.mode === 'two' ? 1 : cfg.human); toast('To battle!', 1700); if (!calm) world.parade(true, 1); }
function startTurn() { me = view = game.turn; skyNow(); recloak(); home(); paint(); hud(); save(); }
// While the device changes hands, everybody is under a cloak.
function curtain(side, next, stageOf) {
  me = 0; view = side; show('curtain'); after = next; clearSel(); recloak(); paint(); home(); const S = SIDE[side]; $('curPic').src = pics['face' + side]; $('curT').textContent = `Pass to ${S.replace('The', 'the')}`; $('curP').textContent = stageOf === true ? 'Your army is hidden. Now the other side sets out theirs.' : stageOf === 2 ? `Both armies are in place. ${SIDE[1]} move first.` : unnamed(news); $('lift').textContent = `I command ${SIDE[side].replace('The', 'the')}`; $('curtain').hidden = false; $('lift').focus({ preventScroll: true });
}

// ---------- Picking and dragging ----------
function clearSel() { if (phase !== 'setup') tray = 0; const m = sel >= 0 && men.get(sel); if (m && !busy) { m.position.copy(at(sel)); m.rotation.set(0, yawOf(m.userData.side), 0); } sel = -1; legal = []; aiming = null; smokeAt = -1; }
function select(s) {
  const p = game.cells[s]; clearSel(); hint = null; if (phase === 'setup') legal = homeSquares(me).filter(q => q !== s); else { legal = game.movesFrom(s); if (!legal.length) { sound.play('no'); toast(p.rank === BOMB ? `A ${MINE} stays where it is` : p.rank === FLAG ? 'The flag stays where it is' : game.bogged(s) ? 'Stuck in the mud: it can go next turn' : 'Nowhere to go from here'); paint(); hud(); return; } }
  sel = s; tray = 0; idle.stop(men.get(s)); sound.play(p.rank === COLONEL ? 'gallop' : VEHICLE[p.rank] || 'pick'); say(`${rankName(p.side, p.rank)}, picked up at ${name(s)}`); paint(); hud();
}
function act(to) { if (!legal.includes(to)) return false; const from = sel; if (phase === 'setup') swap(from, to); else play(from, to); return true; }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), cyl = new THREE.Mesh(new THREE.CylinderGeometry(.3, .36, 1, 10)); cyl.material.side = THREE.DoubleSide;
function aim(x, y) { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, stage.camera); }
function pick(x, y) { // a piece under the pointer wins over the square behind it
  aim(x, y); let best = -1, near = Infinity; for (const [s, m] of men) { const h = TALL[m.userData.shows] * .92; cyl.scale.set(1, h, 1); cyl.position.copy(at(s)); cyl.position.y = h / 2 + hill(cyl.position.x, cyl.position.z); cyl.updateMatrixWorld(); const r = ray.intersectObject(cyl)[0]; if (r && r.distance < near) { near = r.distance; best = s; } }
  const flat = meetGround(ray.ray, hit) ? squareAt(hit.x, hit.z) : -1; if (aiming) { const l = spots(); return l.includes(best) ? best : l.includes(flat) ? flat : best >= 0 ? best : flat; } if (phase === 'setup' && (tray || sel >= 0) && zone(flat) && !game.cells[flat]) return flat; if (sel >= 0 && phase === 'play') { if (legal.includes(best)) return best; if (legal.includes(flat) && (best < 0 || best === sel || game.cells[best].side !== me)) return flat; if (best === sel) return flat === sel || flat < 0 ? sel : best; } return best >= 0 ? best : flat;
}
let drag = null, pinch = 0; const touches = new Map(), ours = s => s >= 0 && game.cells[s]?.side === me;
function wire(c) {
  c.addEventListener('pointerdown', e => {
    sound.wake(); touches.set(e.pointerId, e); try { c.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } if (cursor >= 0) { cursor = -1; paint(); } if (body.classList.contains('near')) { stage.rush = 3.2; return; }
    if (touches.size === 2) { dropBack(); drag = null; const [a, b] = [...touches.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); return; } if (phase === 'menu' || phase === 'curtain' || touches.size > 2) return;
    const s = mine() && e.button === 0 ? pick(e.clientX, e.clientY) : -1, own = ours(s) && !aiming; drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, s, was: sel, piece: own && !(phase === 'setup' && sel >= 0 && sel !== s), moved: false }; if (drag.piece && sel !== s) select(s);
  });
  c.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, e); if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoom(pinch / d); pinch = d; return; }
    if (!drag) { if (e.pointerType === 'mouse') { const s = mine() ? pick(e.clientX, e.clientY) : -1, h = s >= 0 && (ours(s) || legal.includes(s) || game.cells[s]) ? s : -1, go = aiming ? spots().includes(h) : ours(h) || legal.includes(h); if (h !== hover) { hover = h; c.style.cursor = go ? 'pointer' : ''; paint(); hud(); } } return; }
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (e.pointerType === 'mouse' ? 5 : 10)) drag.moved = true; if (!drag.moved) return;
    if (drag.piece && mine() && sel === drag.s) { aim(e.clientX, e.clientY); const m = men.get(sel); if (!m || !meetGround(ray.ray, hit)) return; m.position.set(THREE.MathUtils.clamp(hit.x, -5.4, 5.4), .32, THREE.MathUtils.clamp(hit.z, -5.4, 5.4)); const s = squareAt(hit.x, hit.z), h = legal.includes(s) ? s : -1; if (h !== hover) { hover = h; paint(); } }
    else if (!drag.piece) { stage.drift = false; stage.goal.az -= (e.clientX - drag.lx) * .006; stage.goal.el = THREE.MathUtils.clamp(stage.goal.el + (e.clientY - drag.ly) * .25, 9, 84); if (calm) stage.at.az = stage.goal.az; } drag.lx = e.clientX; drag.ly = e.clientY;
  });
  const up = e => {
    touches.delete(e.pointerId); if (touches.size < 2) pinch = 0; const d = drag; drag = null; if (!d) return; if (e.type === 'pointercancel') return dropBack(); if (!mine()) return;
    if (d.piece && d.moved && sel === d.s) { const s = squareAt(hit.x, hit.z); hover = -1; if (legal.includes(s)) { men.get(sel).position.y = .1; act(s); } else { if (phase === 'setup' && overTray(e)) { takeBack(sel); return; } if (s !== sel) sound.play('no'); dropBack(); clearSel(); paint(); hud(); } return; }
    if (d.moved) return; if (aiming) { aimAt(d.s); return; } if (phase === 'setup' && sel < 0 && place(d.s)) return; if (d.s >= 0 && !d.piece && sel >= 0) { if (!act(d.s)) { clearSel(); paint(); hud(); } } else if (d.piece && d.was === d.s) { clearSel(); paint(); hud(); } else if (d.s < 0) { clearSel(); paint(); hud(); }
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('wheel', e => { if (phase === 'menu' || body.classList.contains('near')) return; e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
  c.addEventListener('keydown', e => {
    const step = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (body.classList.contains('near') && (e.key === 'Enter' || e.key === ' ')) { stage.rush = 3.2; e.preventDefault(); return; }
    if (step && (phase === 'play' || phase === 'setup')) {
      e.preventDefault(); if (cursor < 0) cursor = sel >= 0 ? sel : view > 0 ? 34 : 65; else { const f = file(cursor) + step[0] * view, r = row(cursor) + step[1] * view; if (f >= 0 && f < 10 && r >= 0 && r < 10) cursor = r * 10 + f; }
      const p = game.cells[cursor], k = p && shown(p); say(name(cursor) + (isLake(cursor, game.ponds) ? ', pond' : !p ? ', empty' : k ? `, ${SIDE[p.side]}: ${TITLE[k]}${k < BOMB ? ' ' + k : ''}` : `, ${SIDE[p.side]}: unknown${p.still ? ', does not move' : p.moved ? ', has moved' : ''}`) + (spots().includes(cursor) ? ', can be chosen' : '') + (legal.includes(cursor) ? phase === 'setup' ? ', can swap' : p ? ', can attack' : ', can move here' : '')); paint(); hud();
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0 && mine()) { e.preventDefault(); sound.wake(); if (aiming) { aimAt(cursor); return; } if (phase === 'setup' && place(cursor)) return; if (sel >= 0 && legal.includes(cursor)) act(cursor); else if (sel === cursor) { clearSel(); paint(); hud(); } else if (ours(cursor)) select(cursor); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && phase === 'setup' && mine() && ours(cursor)) { e.preventDefault(); clearSel(); takeBack(cursor); }
    else if (e.key === 'Escape') { tray = 0; clearSel(); cursor = -1; paint(); hud(); }
  });
}
const overTray = e => !!document.elementsFromPoint(e.clientX, e.clientY).find(x => x.id === 'tray');
function dropBack() { const m = sel >= 0 && men.get(sel); if (m) m.position.copy(at(sel)); hover = -1; }
function zoom(k) { stage.drift = false; stage.goal.dist = THREE.MathUtils.clamp(stage.goal.dist * k, (stage.fit || 20) * .35, (stage.fit || 20) * 1.4); }
const portrait = () => innerWidth < innerHeight * 1.05, HAND = matchMedia('(max-aspect-ratio:21/20) and (max-width:700px),(max-height:520px) and (min-aspect-ratio:21/20)'), TOUCH = matchMedia('(hover:none) and (pointer:coarse)'); // a phone: see the end of style.css
function home(o) { stage.look(view > 0 ? 0 : Math.PI, (portrait() ? 66 : 57) - (hills ? portrait() ? 12 : 13 : 0), o); }

// ---------- What the page shows ----------
function paint() {
  const last = game.log[game.log.length - 1]; marks.set('last', !last || phase === 'setup' || (last.veiled && last.side !== me) ? [] : last.act ? [last.at] : [last.from, last.to]); marks.set('sel', sel >= 0 ? [sel] : smokeAt >= 0 ? [smokeAt] : []); marks.set('hint', hint || []); marks.set('hover', cursor >= 0 ? [cursor] : hover >= 0 && (sel < 0 || legal.includes(hover)) ? [hover] : []);
  if (aiming) marks.targets([], spots().filter(s => s !== smokeAt)); else if (phase === 'play') marks.targets(legal.filter(s => !game.cells[s]), legal.filter(s => game.cells[s])); else marks.targets(phase === 'setup' && (tray || sel >= 0) ? homeSquares(me).filter(s => !game.cells[s]) : [], []);
}
// The squares carry no names, so what is written on the screen leaves them out; the spoken text for screen readers keeps them.
const unnamed = s => s.replace(/ (at|from|to) [a-j]\d+\b/g, '');
let toastT = 0; function toast(s, ms = 1600) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
const say = s => { $('live').textContent = s; };
const plural = (r, n) => n === 1 ? TITLE[r] : TITLE[r] === 'Spy' ? 'Spies' : TITLE[r] + 's';
function hud() {
  for (const [id, side] of [['tagTop', -view], ['tagBot', view]]) {
    const el = $(id); el.dataset.team = side > 0 ? 'one' : 'two'; el.classList.toggle('turn', phase === 'setup' ? side === me : game.winner === null && game.turn === side); el.querySelector('.face').src = pics['face' + side]; el.querySelector('.nm').textContent = SIDE[side]; el.querySelector('.who').innerHTML = cfg.mode === 'two' ? '' : side === cfg.human ? 'You' : '<i class="w">Computer, </i>' + LEVEL[cfg.level];
    el.querySelector('.left').replaceChildren(...ORDER.map(r => { const n = COUNT[r] - game.lost[side].filter(x => x === r).length, s = document.createElement('span'); s.className = n ? '' : 'out'; s.title = `${plural(r, COUNT[r])}: ${n} of ${COUNT[r]} left`; s.innerHTML = `<img src="${badgeURL(side, r)}" alt="${plural(r, COUNT[r])}">${n}`; return s; }));
  }
  const q = sel >= 0 ? sel : hover >= 0 ? hover : -1, p = q >= 0 && game.cells[q], k = p && shown(p); $('status').textContent = phase === 'over' ? 'The battle is over' : phase === 'setup' ? (sel >= 0 ? `${rankName(me, game.cells[sel].rank)}. Tap where he should stand` : tray ? `${rankName(me, tray)}: ${left(tray)} to place` : k && p.side === me ? rankName(me, k) : full() ? 'Tap two pieces to swap them' : 'Pick a piece, then tap your squares') : cfg.mode === 'ai' && game.turn !== cfg.human ? `${SIDE[game.turn]} are thinking…` : aiming ? aimText() : p && !busy ? (k ? rankName(p.side, k) : p.still ? `Doesn’t move: a ${MINE} or the flag` : p.moved ? 'Unknown, but it has moved' : 'Unknown, and it has not moved yet') : cfg.mode === 'two' ? `${SIDE[game.turn]} to move` : 'Your move';
  if (game.kit) kitHud(); $('hint').disabled = !mine(); if (phase === 'setup') { trayRows(); const all = full(), some = ORDER.some(r => placed(r)); $('ready').disabled = !mine() || !all; $('shuffle').disabled = !mine(); $('clear').disabled = !mine() || !some; $('fillName').textContent = all ? 'Shuffle' : some ? 'Fill rest' : 'Fill'; const last = store.get('army'); $('lastArmy').hidden = !(Array.isArray(last) && complete(last)); }
}
function kitHud() {
  for (const [id, side] of [['tagTop', -view], ['tagBot', view]]) { const el = $(id).querySelector('.arms'), k = KIT.map(w => game.kit[side][w]).join(''); if (el.dataset.k !== k) { el.dataset.k = k; el.innerHTML = KIT.map(w => `<svg viewBox="0 0 24 24" role="img" class="${game.kit[side][w] ? '' : 'out'}" aria-label="${WEAPON[w]}, ${game.kit[side][w] ? 'ready' : 'used'}"><title>${WEAPON[w]}, ${game.kit[side][w] ? 'ready' : 'used'}</title>${ICON[w]}</svg>`).join(''); } }
  const own = cfg.mode === 'two' ? game.turn : cfg.human; for (const b of $('kit').children) { const w = b.dataset.kit; if (!w) { b.hidden = !game.sky[b.dataset.sky]; continue; } const left = game.kit[own][w]; b.disabled = !left || !mine(); b.classList.toggle('used', !left); b.setAttribute('aria-pressed', aiming === w); b.setAttribute('aria-label', `${WEAPON[w]}, ${left ? 'one use' : 'used'}`); }
}
function show(p) { phase = p; body.dataset.phase = p; if (posts && tall !== (portrait() && p !== 'menu')) seats(); if (game.kit && (p === 'play' || p === 'curtain' || p === 'over')) body.dataset.kit = 1; else delete body.dataset.kit; $('menu').hidden = p !== 'menu'; $('hud').hidden = p === 'menu'; $('over').hidden = $('curtain').hidden = true; }
function parade(ponds = game.ponds) { game = new Game().place(1, arrange(Math.random, ponds)).place(-1, arrange(Math.random, ponds)); game.ponds = [...ponds]; } // for the start screen
function toMenu() {
  curtainDown(); ruins?.clear(); turnId++; busy = false; fighters = []; clearSel(); hint = null; hover = cursor = -1; body.classList.remove('near'); $('versus').classList.remove('on'); $('toast').classList.remove('on'); stage.rush = 1; show('menu'); me = 0; const s = store.get('game'); $('resume').hidden = !s?.game; parade(); sync(); paint(); menuView(); $('start').focus({ preventScroll: true });
}
const menuView = () => stage.cinema(stage.at.az, { dist: 12.6, el: 8, y: 2.25 });
function begin(c, saved) {
  curtainDown(); turnId++; busy = false; fighters = []; body.classList.remove('near'); $('versus').classList.remove('on'); hint = null; cursor = hover = sel = -1; legal = []; cfg = c; news = ''; stage.rush = 1; let to = 'setup'; if (saved) { game = Game.load(saved.game); to = saved.phase; } else { parade(c.map === 'random' ? randomPonds(Math.random, game.ponds) : PONDS); if (c.kit) game.arm(); for (const s of cfg.mode === 'two' ? [...homeSquares(1), ...homeSquares(-1)] : homeSquares(cfg.human)) game.cells[s] = null; }
  ruins?.clear(); if (saved) ruins?.count(game.lost, true);
  if (to === 'setup') { me = view = saved?.me || (cfg.mode === 'two' ? 1 : cfg.human); phase = 'setup'; sync(); setup(me); save(); if (!saved) toast('Place your army', 1900); }
  else if (cfg.mode === 'two') { phase = 'curtain'; me = 0; sync(); curtain(game.turn, () => { show('play'); startTurn(); }, game.log.length ? 0 : 2); } else { me = view = cfg.human; phase = 'play'; sync(); show('play'); skyNow(); home(); paint(); hud(); computer(); }
  if (phase !== 'curtain') $('board').focus({ preventScroll: true });
}
// Two other armies than the ones on the field: remember who, and come back with them. The page is quick to load, it carries everything inside.
function comeBack(pair, then) { store.set('armies', pair); for (const [k, x] of Object.entries(then)) store.set(k, x); body.classList.remove('ready'); location.reload(); }
function enlist(c) {
  if (!WW2) return begin(c); const f = $('form'), mine = f.elements.mine.value, foe = f.elements.foe.value, pair = c.mode === 'two' || c.human > 0 ? [mine, foe] : [foe, mine]; store.set('pick', [mine, foe]); if (String(pair) === String(PAIR)) begin(c); else comeBack(pair, { go: c });
}
function castRows() {
  const NOTE = OWN ? { [MARSHAL]: 'Beats everyone. Only a spy who strikes first, or a fire trap, can stop him.', [GENERAL]: 'Second only to the marshal.', [COLONEL]: 'Comes down on them like a storm.', [MAJOR]: 'The strongest man on foot.', [CAPTAIN]: 'Good for finding out who is who.', [LIEUTENANT]: 'Beats spearmen, miners and runners.', [SERGEANT]: 'Beats miners and runners.', [MINER]: 'The only one who can clear a fire trap.', [SCOUT]: 'Runs any distance in a straight line, and may attack at the end of it. Running gives him away.', [SPY]: 'Beats the marshal, but only when attacking. Loses to everyone else.', [BOMB]: 'Never moves. Burns anyone who attacks it, except a miner.', [FLAG]: 'Never moves. Lose it and you lose the game.' } : { [MARSHAL]: 'Beats everyone. Only a spy who strikes first, or a mine, can stop him.', [GENERAL]: 'Second only to the marshal.', [COLONEL]: WW2 ? 'Commands from the hatch of a tank.' : 'Heavy cavalry.', [MAJOR]: 'Beats every company officer.', [CAPTAIN]: 'Good for finding out who is who.', [LIEUTENANT]: WW2 ? 'Beats sergeants, engineers and scouts.' : 'Beats sergeants, sappers and skirmishers.', [SERGEANT]: WW2 ? 'Beats engineers and scouts.' : 'Beats sappers and skirmishers.', [MINER]: `The only one who can clear a ${MINE}.`, [SCOUT]: WW2 ? 'Drives any distance in a straight line, and may attack at the end of it. That gives him away.' : 'Runs any distance in a straight line, and may attack at the end of it. Running gives him away.', [SPY]: 'Beats the marshal, but only when attacking. Loses to everyone else.', [BOMB]: 'Never moves. Blows up anyone who attacks it, except ' + (WW2 ? 'an engineer.' : 'a sapper.'), [FLAG]: 'Never moves. Lose it and you lose the game.' };
  const heavies = TALK.heavy; $('armRows').innerHTML = [['radar', `Shows you one hidden enemy for the rest of the game. For a ${MINE} or the flag it only says that it doesn’t move, not which of the two it is.`], ['missile', `Destroys a ${heavies} anywhere on the field, if you already know who it is.`], ['smoke', 'Hides one of your men the enemy knows, marked with an eye. In the smoke he may change places with a hidden man next to him.']].map(([w, t]) => `<li><span class="arm" data-kit="${w}"><span class="art" style="background-image:url(${pics[w]})"></span></span><div><b>${WEAPON[w]}</b><p>${t}</p></div></li>`).join('');
  if (NILE) Object.assign(NOTE, { [MARSHAL]: 'Beats everyone. Only a spy who strikes first, or a trap, can stop him or her.', [COLONEL]: 'Comes at them faster than anybody can run.', [LIEUTENANT]: 'Beats spearmen, legionaries, sappers and runners.', [SERGEANT]: 'Beats sappers and runners.', [MINER]: 'The only one who can clear a trap.', [BOMB]: 'Never moves. A jar full of asps for the Romans, stakes and fire for the Egyptians. Nobody gets past it, except a mason or a sapper.', [FLAG]: 'Never moves. Lose it and you lose the game.' });
  if (MARS) Object.assign(NOTE, { [MARSHAL]: 'Beats everyone. Only a spy who strikes first, or a trap, can stop one.', [COLONEL]: 'Comes at them faster than anybody can run.', [MAJOR]: 'The strongest on foot, and the loudest.', [LIEUTENANT]: 'Beats gunners, diggers and scouts.', [SERGEANT]: 'Beats diggers and scouts.', [MINER]: 'The only one who can clear a trap.', [SCOUT]: 'Runs any distance in a straight line, and may attack at the end of it. Running gives it away.', [SPY]: 'Beats the marshal, but only when attacking. Loses to everyone else.', [BOMB]: 'Never moves. An energy mine for the robots, a very hungry plant for the aliens. Nobody gets past it, except a digger.', [FLAG]: 'Never moves. Lose it and you lose the game.' });
  $('skyText').textContent = `With live weather on, it counts in this game. In the ${MIST.toLowerCase()} nobody sees who moves: no boot is left behind, and a running ${TALK.runner} stays hidden. After ${MARS ? 'a slime shower the ground is sticky' : 'heavy rain the ground is mud'}: a ${heavies} that has just moved rests for a turn, and ${TALK.runner}s get no further than three squares.` + (WW2 ? ' And whoever moves between the two yellow laser lines of an enemy tower, or at night in the enemy’s searchlight, is recognised for one turn, and then hidden again. An army that has lost a quarter of its men sees a cannon beside the board bombed, at half the next one, and at three quarters artillery destroys its outposts: from then on they catch nobody.' : MARS ? ' And whoever moves between the two laser lines of an enemy tower, or at night in the enemy’s searchlight, is recognised for one turn, and then hidden again. An army that has lost a quarter of its fighters sees a gun beside the board burned by a ship, at half the next one, and at three quarters its watchtowers fall: from then on they catch nobody.' : OWN ? ' And whoever moves where the lookout of an enemy tower throws the sun with his mirror, or at night the light of his fire, is recognised for one turn, and then hidden again. An army that has lost a quarter of its men sees a siege engine beside the board smashed by a fire stone, at half the next one, and at three quarters its watchtowers burn: from then on they catch nobody.' : '');
  $('castRows').innerHTML = ORDER.map(r => `<li><img class="rk" src="${badgeURL(1, r)}" alt="${r < BOMB ? r : ''}"><img class="pic" src="${pics[20 + r]}" alt=""><img class="pic" src="${pics[-20 + r]}" alt=""><div><b>${TITLE[r]}</b><em>${COUNT[r]} in each army</em><p>${NOTE[r]}</p></div></li>`).join('');
}
function ui() {
  const form = $('form'), v = k => new FormData(form).get(k), last = store.get('cfg'); if (last) for (const k of ['mode', 'level', 'side', 'rules', 'map']) { const el = form.querySelector(`[name=${k}][value="${last[k]}"]`); if (el) el.checked = true; }
  const flip = () => { for (const f of form.querySelectorAll('[data-ai]')) f.hidden = v('mode') !== 'ai'; }; form.onchange = flip; flip(); sound.on = store.get('sound') !== false; let musicOn = LIVE ? store.get('songs') ?? sound.on : store.get('music') === true; closeUps = store.get('near') === true; faces = store.get('faces') !== false; rough = store.get('ground') === true; hills = rough && store.get('hills') === true; HILL.value = hills ? 1 : 0; discs = store.get('discs') === true; raids = store.get('raids') !== false; if (LIVE) sound.music = musicOn; const wake = () => { sound.wake(); if (musicOn && !LIVE) sound.setMusic(true); };
  const keep = () => store.set('cfg', { mode: v('mode'), level: v('level'), side: v('side'), rules: v('rules'), map: v('map') });
  for (const el of form.elements.war) { el.checked = +el.value === ERA; el.onchange = () => { keep(); store.set('era', +el.value); body.classList.remove('ready'); location.reload(); }; } // the other war: the same menu again, with everything else as it was
  form.onsubmit = e => { e.preventDefault(); wake(); sound.preview(null); keep(); enlist({ map: v('map'), mode: v('mode'), level: v('level'), kit: v('rules') === 'special', human: v('side') === 'uk' ? -1 : v('side') === 'any' ? (Math.random() < .5 ? 1 : -1) : 1 }); };
  if (WW2) { const hall = muster({ form, value: v, calm, sound, pick: store.get('pick') || (store.get('cfg')?.side === 'uk' ? [PAIR[1], PAIR[0]] : PAIR) }); form.onchange = () => { flip(); hall.labels(); }; }
  $('resume').onclick = () => { wake(); const s = store.get('game'); if (WW2 && String(pairOf(s?.armies)) !== String(PAIR)) return comeBack(pairOf(s?.armies), { reopen: true }); try { begin(s.cfg, s); } catch { store.set('game', null); toMenu(); } };
  const lamps = () => { $('sound').setAttribute('aria-pressed', sound.on); $('music').setAttribute('aria-pressed', musicOn); }; lamps();
  $('sound').onclick = () => { sound.wake(); sound.on = !sound.on; store.set('sound', sound.on); if (LIVE && store.get('songs') == null) { musicOn = sound.on; sound.setMusic(musicOn); } lamps(); sound.play('pick'); }; $('music').onclick = () => { sound.wake(); musicOn = !musicOn; store.set(LIVE ? 'songs' : 'music', musicOn); sound.setMusic(musicOn, .2); lamps(); };
  if (LIVE) sound.songs.heard = s => { if (world) world.playing = s ? s.side : 0; const el = $('tune'); el.classList.toggle('on', !!s); if (!s) return; el.dataset.side = s.side; el.innerHTML = `<b>${s.name}</b><span>${ARMY[s.side].adj} band</span>`; clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('on'), 6000); };
  { // how the field looks: every choice shows at once
    const V = $('view'), B = $('viewBtn'), open = on => { V.hidden = !on; B.setAttribute('aria-expanded', on); }; for (const [k, v] of Object.entries({ ground: rough, discs, faces, near: closeUps, raids, era: ERA })) V.elements[k].value = k === 'era' ? v : k === 'ground' && hills ? '2' : v ? '1' : '0'; scenery(); B.onclick = () => open(V.hidden); V.onsubmit = e => e.preventDefault();
    for (const el of document.querySelectorAll('[data-live]')) { const k = el.dataset.live, twins = document.querySelectorAll(`[data-live=${k}]`); el.checked = store.get('live-' + k) ?? !calm; weather.set(k, el.checked); el.onchange = e => { e.stopPropagation(); for (const q of twins) q.checked = el.checked; store.set('live-' + k, el.checked); weather.set(k, el.checked, true); sound.play('pick'); if (k === 'weather' && !el.checked && mine() && phase === 'play') { clearSel(); skyNow(); paint(); hud(); } }; }
    const times = [...document.querySelectorAll('[name=time]')], clock = (t, quick) => { for (const q of times) q.checked = q.value === t; weather.set('time', t, quick); }; clock(['live', 'night', 'day'].find(t => t === store.get('time')) || (calm ? 'day' : 'live')); for (const el of times) el.onchange = e => { e.stopPropagation(); store.set('time', el.value); clock(el.value, true); sound.play('pick'); };
    V.onchange = e => { const k = e.target.name, v = e.target.value === '1'; if (k === 'ground') { rough = e.target.value !== '0'; hills = e.target.value === '2'; store.set('hills', hills); store.set(k, rough); sound.play(hills ? 'drift' : 'pick'); scenery(); refit = true; return; } else if (k === 'discs') discs = v; else if (k === 'faces') faces = v; else if (k === 'raids') raids = v; else if (k === 'era') { store.set('era', +e.target.value); store.set('reopen', true); location.reload(); return; } else closeUps = v; store.set(k, v); sound.play('pick'); if (k === 'discs') scenery(true); };
    addEventListener('pointerdown', e => { if (!V.hidden && !V.contains(e.target) && !B.contains(e.target)) open(false); }, true); addEventListener('keydown', e => { if (e.key === 'Escape' && !V.hidden) { open(false); B.focus(); e.stopPropagation(); } }, true);
  }
  $('kit').innerHTML = KIT.map(w => `<button type="button" class="arm" data-kit="${w}"><span class="art" style="background-image:url(${pics[w]})">${w === 'radar' && WW2 ? '<i class="sweep"></i>' : ''}</span><i class="shine"></i><span class="nm">${WEAPON[w]}</span></button>`).join('') + ['mist', 'mud'].map(w => `<button type="button" class="sky" data-sky="${w}" style="background-image:url(${pics[w]})" hidden><span class="nm">${w === 'mud' ? MUD : MIST}</span></button>`).join('');
  $('kit').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.kit) arm(b.dataset.kit); else toast(b.dataset.sky === 'mud' ? MUDTEXT() : MIST + ': nobody sees who moves', 3400); };
  $('clear').onclick = clearArmy; $('lastArmy').onclick = () => { const a = store.get('army'); if (!mine() || !complete(a || [])) return; clearArmy(); fill(a); };
  { // pick a kind in the tray by tapping, or drag it straight onto the field
    let held = null; const T = $('trayRows'), ghost = $('ghost'), end = () => { held = null; ghost.hidden = true; if (hover >= 0) { hover = -1; paint(); } };
    T.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || b.disabled || sel >= 0 || !mine() || e.button) return; held = { r: +b.dataset.rank, x: e.clientX, y: e.clientY, out: false }; });
    addEventListener('pointermove', e => { if (!held) return; if (!held.out && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 9) { held.out = true; tray = held.r; ghost.src = pics[me * 20 + tray]; ghost.hidden = false; paint(); hud(); } if (!held.out) return; ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; aim(e.clientX, e.clientY); const s = meetGround(ray.ray, hit) ? squareAt(hit.x, hit.z) : -1, h = !overTray(e) && zone(s) && !game.cells[s] ? s : -1; if (h !== hover) { hover = h; paint(); } });
    addEventListener('pointerup', () => { if (!held) return; const s = hover, out = held.out; end(); if (out) { T.dataset.dragged = 1; setTimeout(() => delete T.dataset.dragged, 0); if (s >= 0) { sound.wake(); place(s); } } }); addEventListener('pointercancel', end);
    T.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !T.dataset.dragged) { sound.wake(); choose(+b.dataset.rank); } });
  }
  { // on a phone everything but the game itself waits behind the Settings button
    const E = $('extra'), M = $('more'), open = on => { E.classList.toggle('on', on); M.setAttribute('aria-expanded', on); }; M.onclick = () => { $('view').hidden = true; $('viewBtn').setAttribute('aria-expanded', false); open(!E.classList.contains('on')); };
    E.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.id !== 'sound' && b.id !== 'music') open(false); });
    addEventListener('pointerdown', e => { if (!E.contains(e.target) && !M.contains(e.target)) open(false); }, true); addEventListener('keydown', e => { if (e.key === 'Escape' && E.classList.contains('on')) { open(false); M.focus(); e.stopPropagation(); } }, true);
  }
  $('hint').onclick = askHint; $('turn').onclick = () => { view = -view; home(); hud(); }; $('shuffle').onclick = shuffle; $('ready').onclick = ready; $('lift').onclick = () => { sound.wake(); $('curtain').hidden = true; after?.(); $('board').focus({ preventScroll: true }); };
  $('home').onclick = $('toMenu').onclick = toMenu; $('again').onclick = () => begin(cfg); $('look').onclick = () => { $('over').hidden = true; looking = true; home(); }; $('who').onclick = $('who2').onclick = () => $('cast').showModal(); $('castClose').onclick = () => $('cast').close(); $('cast').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); };
}

// The page is written for 1944; for the other wars a few words change.
function words() { body.dataset.era = ERA; if (WW2) return; document.querySelector('.armies').remove(); $('sideL').textContent = 'You command'; const L = document.querySelectorAll('[name=side] + span'); L[0].firstChild.data = `${SIDE[1]}, first`; L[1].textContent = SIDE[-1]; if (OWN) { $('raidsL').textContent = MARS ? 'Ships, lasers, alarms' : 'Arrows, engines, alarms'; for (const p of document.querySelectorAll('#cast .rules > p')) p.textContent = p.textContent.replace('a mine or the flag', NILE || MARS ? 'a trap or the standard' : 'a fire trap or the flag'); } }
words();
async function main() {
  await new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 150); }); // let the loader show before the heavy work
  await Promise.all(['700 40px "Bodoni Moda Variable"', '400 16px "Libre Caslon Text"', '700 16px "Libre Caslon Text"', ...(of({ 1297: ['400 40px "Uncial Antiqua"'], 30: ['700 40px "Cinzel"'], 2150: ['700 40px "Chakra Petch"', '500 20px "Chakra Petch"'] }) || [])].map(f => document.fonts.load(f))).catch(() => {});
  try { stage = new Stage($('board'), calm); } catch { $('loading').innerHTML = '<p>This game needs WebGL, and this browser has it switched off. Turn on hardware acceleration in the browser settings, then reload.</p>'; return; }
  pics = portraits(224); Object.assign(pics, weaponArt()); world = new (of({ 1297: ClanWorld, 30: NileWorld, 2150: MarsWorld }) || World)(calm); table = makeBoard(world); stage.scene.add(world.scene, table); stage.scene.fog = world.fog; world.boom = (k, v) => { if (phase !== 'menu') sound.play(k, v); }; weather = new Weather({ stage, world, table, sound, calm }); triumph = new Triumph({ stage, world, weather, calm, sound: { play: (k, ...a) => { if (phase !== 'menu') sound.play(k, ...a); } } }); marks = new Markers(stage.scene); shade = new ContactShadows(stage.scene); badges = new Badges(stage.scene); idle = new Idle(world, stage, sound); if (LIVE) { const c = { stage, world, sound: { play: (k, ...a) => { if (phase !== 'menu') sound.play(k, ...a); } }, table, height: (x, z) => rough ? heightAt(x, z) : Math.max(Math.abs(x), Math.abs(z)) < 6.3 ? -.08 : groundAt(x, z), hit: startle }; air = new (of({ 1297: Air97, 30: Air30, 2150: Air21 }) || Air)(c); front = new (of({ 1297: Front97, 30: Front30, 2150: Front21 }) || Front)({ ...c, air }); front.seat(); stage.head = 1.75; posts = new (of({ 1297: Outposts97, 30: Outposts30, 2150: Outposts21 }) || Outposts)({ ...c, prey: huntable, shout: alarm }); ruins = new (of({ 1297: Ruins97, 30: Ruins30, 2150: Ruins21 }) || Ruins)({ ...c, air, front, posts, teams: TEAM, tell: loss }); seats(); } ai.init(); castRows();
  const eye = new THREE.Vector3(), line = new THREE.Vector3(), off = new THREE.Vector3(); function clearView(dt) {
    if (fighters.length) { eye.copy(stage.camera.position); line.copy(fighters[0].position).lerp(fighters[1].position, .5).setY(.5); line.sub(eye); }
    for (const m of men.values()) { let want = 1; if (fighters.length && !fighters.includes(m)) { off.copy(m.position).setY(.5).sub(eye); const t = off.dot(line) / line.lengthSq(); if (t < .93 && off.addScaledVector(line, -Math.max(0, t)).length() < .55 + .55 * t) want = 0; } const k = m.userData.duck ?? 1, n = m.userData.duck = k + Math.sign(want - k) * Math.min(Math.abs(want - k), dt * 5); if (k !== n || n < 1) { m.scale.setScalar(Math.max(.001, n)); m.visible = n > .02; } }
  }
  stage.lift = hill; let wait = 16, duck = 9; stage.onFrame.push(dt => {
    stage.hand = HAND.matches; stage.touch = stage.hand || TOUCH.matches; stage.bloom.strength = stage.hand ? .2 : .4; world.update(dt); if (stage.hand) world.flash.intensity = Math.min(world.flash.intensity, 45); weather.update(dt, { quiet: phase === 'menu' }); world.px(innerHeight * stage.ratio / (2 * Math.tan(17 * Math.PI / 180))); restand(); marks.group.visible = (phase === 'play' || phase === 'curtain' || phase === 'setup') && !body.classList.contains('near'); if (HILL.value !== +hills) { HILL.value = calm ? +hills : THREE.MathUtils.clamp(HILL.value + (hills ? dt : -dt) * .9, 0, 1); if (HILL.value === +hills && refit) { refit = false; if (phase === 'menu') menuView(); else if (phase !== 'over' && !body.classList.contains('near')) home(); } } const now = world.t, resting = !busy && !calm && phase !== 'over'; if (!calm) { table.userData.live(now); blow(now); }
    if (!resting) for (const m of men.values()) { if (calm && !busy) m.rotation.y = yawOf(m.userData.side); m.userData.yaw = m.rotation.y; } else for (const [s, m] of men) { // everyone breathes a little; the piece you pick up is keen to go
      const on = s === sel && !drag?.moved, o = file(s) * 1.7 + row(s) * .9, yaw = m.userData.yaw = ease1(m.userData.yaw, yawOf(m.userData.side), 1 - Math.exp(-dt * 7)); if (on) { m.position.y = .07 + Math.abs(Math.sin(now * 5)) * .12; m.rotation.set(0, yaw + Math.sin(now * 4) * .25, Math.sin(now * 8) * .04); } else if (!idle.on.has(m) && !(s === sel)) m.rotation.set(0, yaw + Math.sin(now * .8 + o) * .04, m.userData.shows ? 0 : Math.sin(now * 1.3 + o) * .018);
    }
    if (resting && sel >= 0 && phase === 'play') for (const s of legal) { const m = men.get(s); if (m) m.rotation.z += Math.sin(now * 38 + s) * .03; }
    if (!calm && phase !== 'over') idle.update(dt, [...men].filter(([s]) => s !== sel).map(q => q[1]), !busy);
    if (air) { hop(dt); const o = { go: !calm && raids && (phase === 'menu' || phase === 'play') && !body.classList.contains('near'), menu: phase === 'menu', now }; air.update(dt, o); front.update(dt, o); const near = body.classList.contains('near'); posts.update(dt, { go: !calm && raids && phase !== 'curtain', night: weather.parts.night, day: weather.parts.day, dawn: weather.parts.dawn, now, near }); if (crier) callOut(near); if (phase === 'play' && !near && !busy && game.winner === null) ruins.count(game.lost, (calm || !raids) && 'told'); ruins.update(dt, { still: calm }); }
    const list = []; if (phase !== 'menu') for (const [s, m] of men) { const p = game.cells[s]; if (!p) continue; const r = m.userData.shows; if (r) { if (r < BOMB) list.push([m, p.side, r]); if (game.kit && phase === 'play' && p.side === me && (p.seen || p.still)) list.push([m, p.side, 'eye', 1]); } else if (p.still) list.push([m, p.side, 'still']); else if (p.moved) list.push([m, p.side, 'boot']); } triumph.update(dt); badges.update(list, stage.at.az, portrait() ? .38 : .27, !body.classList.contains('near')); clearView(dt); shade.update([...men.values()]);
    if (!calm && (wait -= dt) < 0) { wait = 34; world.parade(); } if (!calm && phase === 'play' && (duck -= dt) < 0) { duck = 22 + Math.random() * 20; sound.play('quack'); }
  });
  stage.insets = () => { const box = id => $(id).getBoundingClientRect(), bar = box('bar'), setting = phase === 'setup', tag = box(setting ? 'tray' : 'tagTop'); if (setting && portrait()) return { t: 10, b: innerHeight - tag.top + 4, l: 2, r: 2 }; if (HAND.matches && !setting && phase !== 'menu') { const k = box('kit'), side = box('more').right + 6; return portrait() ? { t: 40, b: innerHeight - bar.top + 6, l: 2, r: 2 } : { t: 26, b: 6, l: side, r: Math.max(side, k.width ? innerWidth - k.left + 6 : 0) }; } if (!tag.width) return { t: 10, b: 90, l: 10, r: 10 }; if (portrait()) return { t: tag.bottom + 6, b: innerHeight - box('tagBot').top + 4, l: 2, r: 2 }; const l = tag.right + 8, k = box('kit'); return { t: 6, b: innerHeight - bar.top - 4, l, r: Math.max(k.width ? innerWidth - k.left + 6 : 10, Math.min(l * .5, innerWidth * .08)) }; };
  stage.cinemaShift = () => phase === 'menu' ? (portrait() ? { x: 0, y: -innerHeight * .2 } : { x: innerWidth * .17, y: 0 }) : { x: 0, y: 0 }; stage.onResize = () => { if (posts && tall !== (portrait() && phase !== 'menu')) seats(); if (phase === 'over' && triumph.on) { triumph.seat(); if (!looking) triumph.view(!$('over').hidden); } if (phase === 'menu') menuView(); else if (phase !== 'over' && !body.classList.contains('near')) home(); };
  ui(); wire($('board')); toMenu(); const go = store.get('go'); if (go) { store.set('go', null); if (WW2) begin(go); } else if (store.get('reopen')) { store.set('reopen', null); const s = store.get('game'); if (s?.game) try { begin(s.cfg, s); } catch { toMenu(); } } stage.shift = { ...stage.shiftGoal }; stage.at = { ...stage.goal, dist: stage.goal.dist + 6, el: 24 }; stage.start(); requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('ready')));
  window.hiddenHand = { stage, triumph, world, sound, weather, posts, table, idle, air, front, ruins, men, begin, play, fire, arm, setup, skyNow, get aiming() { return aiming; }, spots, get game() { return game; }, set game(g) { game = g; }, get busy() { return busy; }, get phase() { return phase; }, get me() { return me; }, get cfg() { return cfg; }, get sel() { return sel; }, get legal() { return legal; }, sync, screen(s, y = 0) { const v = at(s); v.setY(y + hill(v.x, v.z)).project(stage.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } };
}
main();
