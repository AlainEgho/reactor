// Golden Gate Rush: puts the run, the picture, the sound and the controls together.
import * as THREE from 'three';
import { Run, STEP } from './run.js';
import { RIDES } from './kinds.js';
import { laneX } from './paths.js';
import { Rig } from './rig.js';
import { Fleet } from './fleet.js';
import { Stage } from './stage.js';
import { Mirror } from './mirror.js';
import { Sky, START } from './sky.js';
import { Weather } from './weather.js';
import { Bridge, SEA } from './bridge.js';
import { Bay } from './bay.js';
import { Neon } from './neon.js';
import { makeRoad, puddleAt } from './road.js';
import { Particles, Rain, Motes } from './particles.js';
import { Skid } from './skid.js';
import { Ground, beamPicture } from './ground.js';
import { Cockpit } from './cockpit.js';
import { sound } from './sound.js';
import { U } from './skin.js';

const $ = id => document.getElementById(id), body = document.body, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mixN = (a, b, k) => a + (b - a) * k;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('goldenrush:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('goldenrush:' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const COLOUR = { flame: '#e23a1c', sun: '#f5b400', sea: '#0d6fc9', night: '#15171c', fog: '#eef0ee', mint: '#24b58a' }, GLOW = { pink: '#ff2d8e', cyan: '#16d8ff', violet: '#8c4dff', gold: '#ff9a24', green: '#2dff8f' };
const RAIN = { off: 'Rain off', showers: 'Rain now and then', always: 'Rain all the time' };
const pick = { ride: 'sport', colour: 'flame', glow: 'pink', hour: 'golden', rain: 'showers', ...store.get('pick', {}) }; if (!RAIN[pick.rain]) pick.rain = 'showers'; if (!RIDES[pick.ride]) pick.ride = 'sport'; if (!COLOUR[pick.colour]) pick.colour = 'flame'; if (!GLOW[pick.glow]) pick.glow = 'pink'; if (START[pick.hour] === undefined) pick.hour = 'golden';

const VIEWS = ['Chase', 'Cockpit', 'Bonnet', 'High']; // C steps through them
let ground, cockpit, beams = [], eyeZ = 0, sideOf = new Map();
let motes, passed = 0, stage, sky, bridge, bay, neon, road, fleet, parts, rain, skid, mirror, head, weather = new Weather();
let high = [], low = [], run, rig, phase = 'menu', time = 0, acc = 0, slow = { t: 0, to: 1, now: 1 }, view = store.get('view2', 0) % 4 || 0, hour = 11, seed = 1, shake = 0, hurt = 0, honk = 0, flipCam = null, shot = { n: 0, t: 0 }, cam = { x: 5, y: 3, z: 8, roll: 0, fov: 62, look: 0, pull: 0, vp: 0, yaw: 0, lean: 0 }, keys = {}, finger = { steer: 0, brake: false, boost: false, beam: false, horn: false }, last = 0, spray = 0;
const paint = new THREE.Color(), glow = new THREE.Color(), RED = new THREE.Color('#ff1020'), BLUE = new THREE.Color('#1040ff'), V = new THREE.Vector3();

// ---- starting and ending ----
function begin() {
  run = new Run({ ride: pick.ride, seed: seed = store.fixed || (Math.random() * 1e9) | 0 }); rig = new Rig({ len: run.player.len, wid: run.player.wid, soft: pick.ride === 'cabrio' ? 1.7 : 1 }); hour = START[pick.hour]; weather.reset(pick.hour, pick.rain); parts.reset(0); skid.reset(0); acc = 0; slow = { t: 0, to: 1, now: 1 }; hurt = shake = 0; flipCam = null; cam.x = run.player.x; cam.fresh = true;
  setPhase('play'); $('pops').replaceChildren(); sound.wake(); sound.play('start'); sky.set(hour, 0); sky.bake(true); if (!store.get('told')) { store.set('told', true); say(touch.matches ? 'Hold a side to steer. Lights asks the car ahead to move.' : 'Arrows steer. Z flashes your high beams: some will let you by.', 'tip', 3600); }
}
function menu() { run = new Run({ ride: pick.ride, seed: 77 }); rig = new Rig(); hour = START[pick.hour]; weather.reset(pick.hour, pick.rain); parts.reset(0); skid.reset(0); shot = { n: 0, t: 0 }; slow = { t: 0, to: 1, now: 1 }; hurt = 0; sky.set(hour, 0); sky.bake(true); setPhase('menu'); $('best').textContent = best() ? `Best ${num(best())}` : ''; sound.hush(); }
function setPhase(p) { phase = p; body.dataset.phase = p; if (p === 'pause' || p === 'card') sound.hush(); finger = { steer: 0, brake: false, boost: false, beam: false, horn: false }; keys = {}; if (p === 'pause') $('go').focus(); if (p === 'card') $('again').focus(); }
const best = () => store.get('best', 0), num = n => Math.round(n).toLocaleString('en');
function card() {
  const s = run.score, pts = Math.round(s.points), was = best(), fresh = pts > was; if (fresh) store.set('best', pts); body.dataset.end = run.state;
  $('endTitle').textContent = run.state === 'busted' ? 'Busted' : 'Wrecked'; $('endLine').textContent = run.state === 'busted' ? '“Let’s get you arrested.”' : run.police.stars > 2 ? 'The police will want a word with what is left.' : 'The bridge keeps what it catches.'; $('endScore').textContent = num(pts); $('endBest').textContent = fresh ? (was ? `New record. It was ${num(was)}.` : 'Your first record.') : `Record ${num(was)}`;
  for (const [k, v] of [['far', `${(s.far / 1000).toFixed(1)} km`], ['near', s.passes], ['chain', `×${s.best}`], ['flips', s.flips]]) $('d-' + k).textContent = v; setPhase('card');
}
function pause(on = phase === 'play') { if (on && phase === 'play') setPhase('pause'); else if (!on && phase === 'pause') { setPhase('play'); last = 0; } }

// ---- words on the screen ----
function say(text, kind = '', ms = 1100) { if (kind === 'end') $('pops').replaceChildren(); const d = document.createElement('p'); d.textContent = text; d.className = kind; const box = $('pops'); box.append(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), ms); }
function slowmo(sec, to) { if (calm) return; if (slow.t > 0 && to > slow.to) return; slow.t = sec; slow.to = to; }

function events() {
  const p = run.player;
  for (const e of run.take()) switch (e.type) {
    case 'gear': sound.play('gear', e); rig.kick(0, e.up ? -.22 : .16); cam.vp += e.up ? -.9 : .5; break;
    case 'wave': say({ light: 'Open road', medium: 'Traffic picks up', heavy: 'Rush hour' }[e.wave], '', 1700); break;
    case 'honked': if (e.moved) say(e.moved === 'aside' ? 'They heard you' : 'They speed up', '', 1000); else if (e.held) say('They stay in lane', '', 1000); if (e.back) setTimeout(() => sound.play('horn', { side: e.side, big: false }), 350); break;
    case 'draft': say('Slipstream', '', 900); break;
    case 'flash': sound.play('switch'); if (e.answer === 'yes') { say('Letting you by', '', 1300); sound.play('letby'); } else if (e.answer === 'no') { say(e.kind === 'police' ? 'You flashed a cop' : ['Not moving', 'They stay put', 'No chance'][Math.random() * 3 | 0], '', 1100); if (Math.random() < .5) sound.play('horn', { side: 0 }); } break;
    case 'pass': say(`${e.sling ? 'Slingshot' : e.hair ? 'Hair’s breadth' : e.oncoming ? 'Oncoming' : 'Close'} +${num(e.got)}`, e.hair ? 'hot' : ''); sound.play('pass', e); if (e.big) sound.play('whoosh', e); if (e.hair) { shake = Math.max(shake, .25); if (Math.random() < .5) sound.play('horn', { side: e.side, away: true }); if (e.rel > 24 && clearAhead(60)) slowmo(.4, .4); } break;
    case 'drifted': if (e.got) say(`Drift +${num(e.got)}`); break;
    case 'scrape': sparks(e, 22); sound.play('scrape'); rig.kick(e.side * 1.6); shake = Math.max(shake, .3); break;
    case 'wall': sparks({ x: p.x + e.side * p.wid / 2, s: p.s + p.len * .3, side: e.side, speed: 6 }, e.hard > 4 ? 16 : 5); if (e.hard > 3) { sound.play('scrape'); shake = Math.max(shake, .3); } break;
    case 'solid': sparks(e, 60); debris(e, 26); puff(e, 7); sound.play('solid', e); rig.kick(e.end ? 0 : e.side * 3.4, e.end ? -2.6 : 0, .5); shake = Math.max(shake, .9); hurt = 1; if (e.harm < 1) slowmo(.22, .5); break;
    case 'flip': sparks(e, 90); debris(e, 44); puff(e, 9); say(`Cop flipped +${num(e.got)}`, 'big', 2000); sound.play('flip'); shake = 1; slowmo(1.5, .24); flipCam = { id: e.id, t: 1.7 }; rig.kick(e.end ? 0 : e.side * 2.5, e.end ? -1.8 : 0, .5); break;
    case 'ownGoal': say('That cop did it himself', '', 1600); burstAt(e.x, e.s, 40); sound.play('crash', { gain: .5 }); break;
    case 'crash': burstAt(e.x, e.s, 24); sound.play('crash', { gain: clamp(18 / (4 + Math.abs(e.s - p.s)), 0, .6) }); break;
    case 'ground': if (e.hard > 2.4) { const z = e.z + p.s; parts.burst('spark', Math.min(26, 4 + e.hard * 2.4 | 0), [e.x, .08, e.z + 0], [e.v[0] * .6, 1.5, e.v[2] * .75], [3, 3.5, 4], .016, .7, [1, 1, 1], 1, 0); if (Math.abs(z) < 60) sound.play('ground', { hard: e.hard * (e.me ? 1.2 : 1) }); if (e.hard > 5) parts.burst('glass', 8, [e.x, .5, e.z], [e.v[0] * .6, 2, e.v[2] * .7], [3, 3, 3], .03, 1.4, [.7, .8, .85]); } break;
    case 'star': say(e.stars === 1 ? '“Let’s get you arrested.”' : ['', '', 'Two cars after you', 'They are closing the road', 'Every unit is out', 'The whole force'][e.stars], 'cop', 2200); sound.play('star', e); break;
    case 'block': say(`Roadblock ahead. ${['Left', 'Second', 'Third', 'Right'][e.gap - 3]} lane is open`, 'cop', 2600); sound.play('radio'); break;
    case 'hands': say('Move, or they have you', 'cop', 1500); break;
    case 'lost': say('You lost them', 'big', 1600); sound.play('lost'); break;
    case 'wrecked': say('Wrecked', 'end', 2600); sound.play('wrecked'); slowmo(2.2, .26); shake = 1; break;
    case 'busted': say('Busted', 'end', 3200); sound.play('busted'); slowmo(1.4, .4); break;
  }
}
const clearAhead = m => !run.traffic.cars.some(c => { const d = c.s - run.player.s; return d > 0 && d < m && Math.abs(c.x - run.player.x) < 2.6; });

// ---- sparks, smoke, spray. World places are handed over as [x, y, z] with z = -s ----
const at = (x, y, s) => [x, y, -s];
function sparks(e, n) { const p = run.player; parts.burst('spark', n, at(e.x, .45, e.s), [-(e.side || 0) * 3, 2, -p.v * .72], [4, 4.5, 6], .017, .75, [1, 1, 1], 1, p.v * -1); }
function burstAt(x, s, n) { parts.burst('spark', n, at(x, .5, s), [0, 2, -14], [5, 5, 8], .017, .8); parts.burst('glass', n / 2 | 0, at(x, .8, s), [0, 2.5, -12], [4, 3, 5], .035, 1.5, [.7, .8, .85]); parts.burst('smoke', 6, at(x, .6, s), [0, 1, -9], [1.5, 1, 2], .6, 1.8, [.5, .5, .52], .45); }
function debris(e, n) { const v = run.player.v; parts.burst('glass', n, at(e.x, .85, e.s), [-(e.side || 0) * 2, 3, -v * .7], [3.5, 3.5, 5], .034, 1.7, [.75, .85, .9]); parts.burst('glass', n / 3 | 0, at(e.x, .6, e.s), [0, 3, -v * .6], [4, 3, 5], .06, 1.9, [.1, .1, .11]); }
function puff(e, n) { parts.burst('smoke', n, at(e.x, .5, e.s), [0, 1.2, -run.player.v * .8], [2, 1, 3], .4, 1.1, [.62, .62, .64], .28); }

function trail(dt) {
  const p = run.player, busy = stage.level < 2 ? 1 : .5, wet = weather.wet, back = -p.len * .32, yaw = p.yaw + p.slip, cs = Math.cos(yaw), sn = Math.sin(yaw), on = p.tumble === undefined, bike = p.kind === 'bike';
  spray += dt * 60; const n = Math.floor(spray); spray -= n; if (!n) return; const wheel = (l, f) => [p.x + l * cs + f * sn, p.s + f * cs - l * sn];
  // Rubber on the road and smoke, by how hard each tyre slides. Rain leaves no marks.
  const rub = on ? p.scrub * (1 - clamp(wet * 1.8, 0, 1)) : 0;
  for (const f of [back, p.len * .3]) for (const l of bike ? [0] : [-.8, .8]) { const id = (f > 0 ? 'f' : 'b') + l; if (rub < .1 || (f > 0 && !p.braking)) { skid.lift(id); continue; } const [x, s] = wheel(l, f); skid.lay(id, x, s, Math.min(.85, .15 + .8 * rub), .125);
    if (p.drifting ? f < 0 : rub > .4 && Math.random() < rub * .55) parts.burst('smoke', p.drifting ? busy * n : 1, at(x, .15, s), [p.vx * .25, .5, -p.v * .3], [.8, .7, 1], p.drifting ? .42 : .3, p.drifting ? 1.25 : .9, [.95, .93, .9], p.drifting ? .42 : .26); }
  if (wet > .12) { // tyres throw up what the puddle mask says is there
    const throwUp = (x, s, v, wide) => { const pud = puddleAt(x, s, wet), q = v / 40 * (.25 * wet + pud); if (Math.random() < q * busy) parts.burst('spray', 1 + (pud > .6 ? 2 : 0), at(x, .12, s), [(Math.random() - .5) * 2, .9 + pud * 1.6, -v * .62], [1.2 + pud * 1.6, 1.3, 2], .13 + .12 * pud + wide, .5, [1, 1, 1], .1 + .15 * pud); };
    if (on && p.v > 8) for (const l of bike ? [0] : [-.8, .8]) throwUp(...wheel(l, back - .3), p.v, 0); if (Math.random() < .9) for (const c of run.traffic.cars) if (!c.tumble && c.v > 8 && c.s - p.s > -12 && c.s - p.s < 70 && Math.random() < .5) for (const l of [-c.wid * .42, c.wid * .42]) throwUp(c.x + l, c.s - c.len * .45 * c.dir, c.v * c.dir, c.mass > 5 ? .14 : 0);
  }
  if (p.boosting && on) for (const l of bike ? [.16] : p.kind === 'sport' ? [-.22, .22] : [.55]) { const [x, s] = wheel(l, -p.len / 2 - .05); parts.burst('flame', 2, at(x, p.kind === 'bike' ? .56 : .3, s), [p.vx, .1, -p.v + 5], [.3, .2, 2], .13, .12, Math.random() < .5 ? [.35, .6, 1] : [1, .55, .2], .9); }
  const ill = 1 - p.hp; if (ill > .5 && Math.random() < (ill - .4) * 1.4) { const [x, s] = p.tumble ? [p.x, p.s] : wheel(0, p.len * .34); parts.one('smoke', at(x, p.tumble ? p.tumble.p[1] + .4 : .9, s), [(Math.random() - .5) * 1.2, 1.6, -p.v * .72], .3 + ill * .25, 1.5, ill > .75 ? [.12, .12, .13] : [.6, .6, .62], .5 * ill); }
  if (ill > .8 && on && Math.random() < .25) { const [x, s] = wheel(0, p.len * .34); parts.one('flame', at(x, .85, s), [0, 1.5, -p.v * .9], .3, .3, [1, .45, .1], .8); }
  for (const c of [...run.traffic.cars, p]) if (c.tumble && !c.tumble.asleep && Math.abs(c.s - p.s) < 90) { const b = c.tumble; if (b.sliding && Math.random() < .8) parts.burst('spark', 3, at(c.x + (Math.random() - .5) * c.wid, .06, c.s + (Math.random() - .5) * c.len), [b.v[0] * .7, 1, b.v[2] * .7], [1.5, 2, 2.5], .015, .6); if (Math.random() < .22) parts.burst('smoke', 1, at(c.x, .5, c.s), [b.v[0] * .4, 1, b.v[2] * .4], [1, .6, 1], .55, 1.7, [.3, .3, .32], .4); }
}

// ---- driving ----
function input() {
  const k = keys, pad = navigator.getGamepads?.()[0], ax = pad ? (Math.abs(pad.axes[0]) > .14 ? pad.axes[0] : 0) : 0, b = i => pad?.buttons[i]?.pressed;
  const steer = clamp((k.right ? 1 : 0) - (k.left ? 1 : 0) + finger.steer + ax, -1, 1); return { steer, brake: !!(k.down || finger.brake || b(6) || b(2)), boost: !!(k.boost || k.up || finger.boost || b(7) || b(0)), beam: !!(k.beam || finger.beam || b(3)), horn: !!(k.horn || finger.horn || b(10)), hand: !!(k.hand || b(1)) };
}
function tick(dt) { // one frame of game time, cut into fixed steps
  acc = Math.min(acc + dt, .12); const p = run.player;
  while (acc >= STEP) {
    acc -= STEP;
    if (phase === 'menu') demo(STEP); else { const vx = p.vx, v = p.v; run.wet = weather.wet; run.step(STEP, window.goldenRush?.driver?.(run) || input()); if (!p.tumble) rig.step(STEP, (p.vx - vx) / STEP * .55 + p.slip * p.v * .85, (p.v - v) / STEP, p.x, p.s); }
  }
  if (phase !== 'menu') events();
}
function demo(dt) { // the menu's picture: your car in the evening traffic
  const p = run.player, T = run.traffic, l = T.leader(4, p.s, 1, null); p.px = p.x; p.ps = p.s; p.pyaw = 0; p.x = laneX(4); p.vx = p.slip = p.yaw = 0; const v = l ? Math.min(20, Math.max(0, (l.gap - p.len / 2 - 9) * .8 + l.v)) : 20; p.v += clamp(v - p.v, -6 * dt, 3 * dt); p.s += p.v * dt; T.step(dt, p); rig.step(dt, 0, 0, p.x, p.s); if ((run.fillT -= dt) <= 0) { run.fillT = .25; T.fill(p.s, p.v); }
}

// ---- the picture ----
function camera(dt, k) {
  const c = stage.camera, p = run.player, x = p.px + (p.x - p.px) * k, tall = innerWidth < innerHeight, s = p.ps + (p.s - p.ps) * k, off = s - p.s; stage.glass = weather.wet > .03 ? 0 : null; bay.glass = false; mirror.hide = low; road.userData.uniforms.uShine.value = 1; let fov = 60, roll = 0;
  if (phase === 'menu') {
    shot.t += dt; const close = shot.n % 2 === 1; if (shot.t > (close ? 9 : 13)) { shot.n++; shot.t = 0; }
    if (shot.n % 2 === 1) { const a = 2.55 + shot.t * .05 + (calm ? 0 : 0), d = tall ? 11.5 : 7.2; c.position.set(x + Math.sin(a) * d, 1.25 + shot.t * .04, -off + Math.cos(a) * d); c.up.set(0, 1, 0); V.set(x + (tall ? 0 : -Math.cos(a) * 1.45), tall ? -2.1 : .75, -off + (tall ? 0 : Math.sin(a) * 1.45)); c.lookAt(V); fov = tall ? 52 : 38; }
    else { stage.glass = SEA; bay.glass = true; mirror.hide = high; road.userData.uniforms.uShine.value = 0; const t = calm ? 6 : shot.t; c.position.set(118 - t * 1.2, -27 + t * .9, 60 - t * 2); c.up.set(0, 1, 0); c.lookAt(tall ? -20 : -58, tall ? -46 : 6 + t * .4, -190); fov = tall ? 74 : 56; }
    cam.fresh = true;
  } else if (run.state !== 'play') { // the end: a slow turn around the car
    const t = run.over, y = p.tumble ? p.tumble.p[1] : .7, a = .5 + t * .32, d = (run.state === 'busted' ? 10.5 : 9.5) * (tall ? 1.35 : 1), tx = clamp(p.x + Math.sin(a) * d, -13, 13); const e = 1 - Math.exp(-dt * 3.4); cam.x = mixN(cam.x, tx, e); cam.y = mixN(cam.y, run.state === 'busted' ? 4.2 : 2.3, e); cam.z = mixN(cam.z, Math.cos(a) * d, e); c.position.set(cam.x, cam.y, cam.z); c.up.set(0, 1, 0); c.lookAt(p.x, y * .6 + .3, 0); fov = 54;
  } else if (view === 1 && p.kind !== 'bike') { // from the driver's seat: the head sways a little behind the car
    const yaw = p.pyaw + (p.yaw + p.slip - p.pyaw) * k, o = cockpit.place(p, x, -off, yaw, rig), e = 1 - Math.exp(-dt * 9), G = calm ? 0 : 1; cam.lean = mixN(cam.lean, clamp(-p.ax * .0022, -.045, .045) * G, e); cam.pull = mixN(cam.pull, clamp(-p.av * .0028, -.03, .05) * G, e); V.set(o.eye[0] + cam.lean, o.eye[1], o.eye[2] - cam.pull); cockpit.group.localToWorld(V); c.position.copy(V); const r = -rig.roll * .55 + cam.lean * .4; c.up.set(Math.sin(r + 0), Math.cos(r), 0); const look = yaw * .7 + p.steer * .05; c.lookAt(V.x + Math.sin(look) * 20, V.y - 1.35 + rig.pitch * 9, V.z - Math.cos(look) * 20); fov = (tall ? 78 : 62) + (p.boosting ? 6 : 0) + p.v * .1; cam.fresh = true;
  } else if (view === 2 || view === 1) { // from the bonnet
    const yaw = p.pyaw + (p.yaw + p.slip - p.pyaw) * k, h = p.kind === 'bike' ? 1.5 : 1.0, f = p.kind === 'bike' ? -.1 : 1.45; c.position.set(x + Math.sin(yaw) * f, h + rig.y, -off - Math.cos(yaw) * f); const r = p.kind === 'bike' ? p.vx * .03 : -rig.roll * .7; c.up.set(Math.sin(r), Math.cos(r), 0); c.lookAt(x + Math.sin(yaw * .8) * 20, h - .55 + rig.pitch * 6, -off - Math.cos(yaw) * 20); fov = 68 + (p.boosting ? 9 : 0) + p.v * .1; cam.fresh = true;
  } else { // behind
    // Low and close, on a spring: it falls back when you pull away, runs up when you brake, and swings after the tail.
    const sp = p.v / 40, wide = view === 3, F = cam.fresh; if (F) { cam.pull = cam.vp = 0; cam.yaw = 0; } const h = Math.min(dt, .033); cam.vp += ((clamp(p.av * .05, -.7, .75) - cam.pull) * 38 - cam.vp * 8.5) * h; cam.pull += cam.vp * h;
    const d = (wide ? 7.1 : p.kind === 'bike' ? 4.3 : 5.15) + sp * .3 + cam.pull + (tall ? 2.1 : 0), e = F ? 1 : 1 - Math.exp(-dt * 9.5); cam.yaw = mixN(cam.yaw, p.yaw * .75 + p.slip * .42, F ? 1 : 1 - Math.exp(-dt * 5.5)); cam.x = mixN(cam.x, x - Math.sin(cam.yaw) * d * .8, e); cam.y = mixN(F ? 9 : cam.y, (wide ? 2.6 : p.kind === 'bike' ? 1.75 : 1.62) + (tall ? .6 : 0) + (calm ? 0 : rig.y * .35), F ? 1 : 1 - Math.exp(-dt * 14)); cam.z = d; cam.look = mixN(cam.look, p.vx * .2 + p.slip * 1.7, F ? 1 : 1 - Math.exp(-dt * 6)); cam.fresh = false; let lx = x * .86 + cam.x * .14 + cam.look; const f = flipCam && run.traffic.cars.find(q => q.id === flipCam.id); if (f && flipCam.t > 0) lx = mixN(lx, f.x, .35 * Math.min(1, flipCam.t));
    c.position.set(cam.x, cam.y, cam.z - off); roll = clamp(-p.vx * .004 - p.slip * .06, -.07, .07); c.up.set(Math.sin(roll), Math.cos(roll), 0); c.lookAt(lx, wide ? 1.15 : .98, -11 - off); fov = (wide ? 58 : 53) + sp * 9 + (p.boosting ? 13 : 0) + (tall ? 12 : 0);
  }
  if (flipCam && (flipCam.t -= dt) <= 0) flipCam = null; shake *= Math.exp(-dt * 5.5); if (!calm && shake > .01 && phase !== 'menu') { const q = shake * .11; c.position.x += Math.sin(time * 61) * q; c.position.y += Math.cos(time * 73) * q; }
  if (!calm && phase === 'play' && run.state === 'play') { const q = clamp((p.v - 24) / 34, 0, 1) ** 2 * (view === 1 ? .0035 : .011) * (p.boosting ? 1.7 : 1); c.position.y += (Math.sin(time * 47) + .6 * Math.sin(time * 71 + 1)) * q; c.position.x += Math.sin(time * 39 + 2) * q * .7; }
  cockpit.group.visible = phase === 'play' && run.state === 'play' && view === 1 && p.kind !== 'bike'; cam.fov = cam.fresh ? fov : mixN(cam.fov, fov, 1 - Math.exp(-dt * 5)); if (Math.abs(c.fov - cam.fov) > .01) { c.fov = cam.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
}

function lights(k, p, s) {
  const spot = U.uSpot.value, col = U.uSpotC.value; for (const q of spot) q.w = 0; const z = q => -(q.ps + (q.s - q.ps) * k - s), dark = U.uLamp.value; let n = 0; const add = (x, zz, r, w, c) => { if (n < spot.length) { spot[n].set(x, zz, r, w); col[n++].copy(c); } };
  if (!p.tumble) add(p.x, z(p), p.kind === 'bike' ? 1.1 : 1.75, .05 + 1.7 * dark, glow); if (p.boosting) add(p.x, z(p) + p.len / 2 + .8, 1.1, 1.2, new THREE.Color('#ff8a3a'));
  const cops = run.traffic.cars.filter(c => c.siren).sort((a, b) => Math.abs(a.s - p.s) - Math.abs(b.s - p.s)); for (const c of cops.slice(0, 5)) add(c.x, z(c), 4.6, .5 + 1.2 * dark, c.siren === 1 ? RED : BLUE);
  const yaw = p.yaw + p.slip, hx = p.x + Math.sin(yaw) * p.len * .48, hz = z(p) - Math.cos(yaw) * p.len * .48; high_ += ((p.beam ? 1 : 0) - high_) * .5; head.position.set(hx, .72 + rig.y, hz); head.target.position.set(hx + Math.sin(yaw) * 24, .72 + rig.pitch * 16, hz - Math.cos(yaw) * 24); head.map = beams[p.beam ? 1 : 0]; head.angle = p.beam ? .46 : .54; head.distance = p.beam ? 210 : 105; head.intensity = p.tumble ? 0 : (p.beam ? 330 : 300) * Math.max(dark, p.beam ? .3 : 0);
}
let lateHud = 0, high_ = 0, rest = 0;
function frame(now) {
  // Paused, on the score card or behind another window: a still picture needs no 60 frames a second.
  if ((phase === 'pause' || phase === 'card' || (phase === 'menu' && !document.hasFocus())) && ++rest % (phase === 'menu' ? 3 : 8)) return;
  const real = last ? clamp((now - last) / 1000, 0, .25) : .016; /* the first frames can come with an earlier time */ last = now; const live = phase === 'play' || phase === 'menu'; let dt = live ? Math.min(real, .05) : 0;
  if (slow.t > 0) slow.t -= Math.min(real, .05); const want = slow.t > 0 ? slow.to : 1; slow.now += (want - slow.now) * (1 - Math.exp(-Math.min(real, .05) * (want < slow.now ? 16 : 5))); dt *= slow.now; time += dt;
  if (live) {
    if (phase === 'play' && run.state === 'play') hour = Math.max(-14, hour - dt * .11); weather.step(phase === 'menu' ? 0 : dt, hour); tick(dt);
  }
  const p = run.player, k = clamp(acc / STEP, 0, 1), s = p.ps + (p.s - p.ps) * k; U.uTime.value = time % 3600; U.uS.value = p.s % 800; U.uWet.value = weather.wet; U.uRain.value = weather.rain; sky.set(hour, weather.rain); sky.bake(false);
  bridge.move(p.s); neon.move(p.s); bay.move(p.s, time); skid.move(p.s); paint.set(COLOUR[pick.colour]); glow.set(GLOW[pick.glow]);
  // Vehicles.
  fleet.begin(dt, time, p.s); const dark = U.uLamp.value, lampOn = Math.max(dark, weather.rain > .3 ? .8 : 0), rate = calm ? .8 : 5;
  for (const c of run.traffic.cars) { c.siren = c.kind === 'police' && !(c.tumble?.asleep) && (c.cop?.chase || c.cop?.block || c.tumble) ? 1 + (Math.floor(time * rate + c.id * .37) & 1) : 0; const d = c.s - p.s; if (d < -45 || d > 640) continue; const early = (c.id * .618) % 1 < .45 ? .55 : 0, lamp = c.tumble ? 0 : Math.max(lampOn, early) * (c.blink > .3 || (c.blink > 0 && c.blink < .17 && c.dir < 0) ? 2 : 1), brake = Math.max(c.brake || 0, 0); fleet.put(c, k, { night: lamp, siren: c.siren, hazard: c.tumble || c.hold }); ground.car(c, k, p.s, { lamp, brake, signal: c.hold ? 2 : c.signal || 0, blink: (time * 1.5) % 1 < .5, siren: c.siren });
    const side = Math.sign(d); if (dt && sideOf.get(c.id) === 1 && side < 0 && phase === 'play' && Math.abs(c.x - p.x) < 6) { const rel = p.v - c.v * c.dir; if (rel > 7) sound.play('by', { side: Math.sign(c.x - p.x), rel, big: c.mass > 5, gap: Math.abs(c.x - p.x) }); } sideOf.set(c.id, side); } if (sideOf.size > 400) sideOf.clear();
  const meLamp = p.beam ? 2 : Math.max(.5, lampOn); ground.car(Object.assign(p, { id: 'me' }), k, p.s, { lamp: p.beam ? .5 : lampOn * .5, brake: p.braking || run.state === 'busted' ? 1 : 0, slip: p.slip }); ground.done();
  p.id = 'me'; const inside = view === 1 && phase === 'play' && run.state === 'play'; if (!((inside || view === 2) && phase === 'play' && run.state === 'play' && p.kind === 'bike') && !(inside && p.kind !== 'bike')) fleet.put(p, k, { night: view === 2 && phase === 'play' && run.state === 'play' ? 0 : meLamp, colour: paint, rig: p.tumble ? null : rig, steer: clamp(p.steer * .42 - p.slip * .9, -.6, .6), hazard: run.state === 'busted' }); fleet.end();
  if (dt) trail(dt); parts.update(dt, p.s); camera(Math.min(real, .05) * (live ? 1 : 0), k); lights(k, p, p.s); rain.update(stage.camera.position, p.v, p.s); motes.update(stage.camera.position, p.s);
  hurt = Math.max(0, hurt - real * 1.6); const R = stage.rush.uniforms; R.uRush.value += ((calm || phase !== 'play' || run.state !== 'play' ? 0 : p.boosting ? (view === 1 ? .15 : 1) : clamp((p.v - 20) / 42, 0, .5) * (view === 1 ? 0 : 1)) - R.uRush.value) * .12; R.uSlow.value = 1 - slow.now; R.uHurt.value = Math.max(hurt * .8, phase === 'play' && run.state === 'play' ? Math.max(0, .3 - p.hp) : 0); const A = stage.air, moon = hour < -4; A.grade(hour, weather.rain); A.air.uniforms.uMist.value = (moon ? .0075 : hour < 14 ? .0046 : .0026) + .006 * weather.rain + .002 * weather.wet;
  if (cockpit.group.visible) { cockpit.dials(p, real); if (stage.level < 3) { const g = stage.glass; road.userData.uniforms.uShine.value = 0; cockpit.look(stage.renderer, stage.scene, p, p.px + (p.x - p.px) * k, 0, p.yaw + p.slip, [parts.mesh, rain.mesh, motes.mesh, bay.far, bay.fleet, ground.glare.mesh]); road.userData.uniforms.uShine.value = 1; stage.glass = g; } }
  stage.render(real, { moved: p.s - passed, sun: sky.sun, head, still: calm || !dt }); passed = p.s; if (phase === 'play') { noises(slow.now); if ((lateHud += real) > .05) { lateHud = 0; hud(); } if (run.state !== 'play' && run.over > (run.state === 'busted' ? 1.9 : 1.55) && slow.t <= 0) card(); }
}
function noises(speed) {
  const p = run.player, near = run.traffic.cars.filter(c => c.siren && !c.tumble).sort((a, b) => Math.abs(a.s - p.s) - Math.abs(b.s - p.s))[0], d = near ? Math.hypot(near.s - p.s, near.x - p.x) : 999; sound.drive({ v: p.v, rpm: p.rpm, gear: p.gear, shifting: p.shift > 0, draft: p.draft, inside: view === 1, horn: p.horn && run.state === 'play', boost: p.boosting, braking: p.braking, drift: p.drifting ? 1 : 0, scrub: run.state === 'play' ? p.scrub : 0, slip: Math.abs(p.slip), wet: weather.wet, rain: weather.rain, siren: near ? 26 / (18 + d) : 0, pan: near ? (near.x - p.x) / 8 : 0, stars: run.police.stars, speed, kind: p.kind, alive: run.state === 'play' });
  if ((honk -= .016 * speed) < 0) { honk = .5; if (p.x < -.9) { const c = run.traffic.cars.find(q => q.dir < 0 && !q.tumble && q.s - p.s > 10 && q.s - p.s < 90 && Math.abs(q.x - p.x) < 2.4); if (c) { sound.play('horn', { side: 0, big: c.mass > 5 }); honk = 1.3; } } }
}
let shown = {};
const put = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
function hud() {
  const p = run.player, s = run.score; put('score', Math.round(s.points), v => { $('score').textContent = num(v); }); put('mult', s.mult, v => { $('mult').textContent = `×${v}`; $('mult').classList.toggle('on', v > 1); }); $('chain').style.transform = `scaleX(${s.mult > 1 ? clamp(s.chain / 4.5, 0, 1) : 0})`;
  put('speed', Math.round(p.v * 3.6), v => { $('speed').textContent = v; }); $('rev').style.transform = `scaleX(${clamp(p.rpm, 0, 1).toFixed(3)})`; put('red', p.rpm > .88, v => $('rev').parentElement.classList.toggle('hot', v)); put('gear', p.gear, v => { $('gear').textContent = v; }); put('beam', p.beam, v => $('beam').classList.toggle('on', v)); $('boost').style.transform = `scaleX(${p.boost.toFixed(3)})`; $('hp').style.transform = `scaleX(${p.hp.toFixed(3)})`; put('weak', p.hp < .35, v => $('hpRow').classList.toggle('low', v)); put('far', (s.far / 1000).toFixed(1), v => { $('far').textContent = `${v} km`; });
  put('stars', run.police.stars, v => { $('stars').dataset.n = v; $('stars').setAttribute('aria-label', v ? `Wanted, ${v} of 5` : ''); }); put('cool', run.police.clear > 1 && run.police.stars > 0, v => $('stars').classList.toggle('cool', v)); const a = run.police.arrest; put('held', a > .01 && run.state === 'play', v => $('arrest').classList.toggle('on', v)); $('arrestBar').style.transform = `scaleX(${a.toFixed(3)})`; put('wrong', p.x < -.9 && run.state === 'play', v => $('wrong').classList.toggle('on', v));
}

// ---- controls ----
const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ArrowUp: 'up', KeyW: 'up', Space: 'boost', KeyZ: 'beam', KeyH: 'horn', ShiftLeft: 'hand', ShiftRight: 'hand' };
function controls() {
  addEventListener('keydown', e => {
    const k = KEY[e.code], field = e.target.closest?.('input,button'); if ((phase === 'card' || phase === 'pause') && e.repeat) { e.preventDefault(); return; } /* a key still held from driving presses nothing */
    if (phase === 'play') { if (k) { keys[k] = true; e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyC') lookFrom(); if (e.code === 'KeyP' || e.code === 'Escape') pause(true); if (run.state !== 'play' && run.over > .8 && (e.code === 'Enter' || e.code === 'Space')) card(); }
    else if (phase === 'pause' && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) pause(false); else if (phase === 'card' && !e.repeat && e.code === 'Escape') menu(); else if (phase === 'menu' && e.code === 'Enter' && !(field?.matches('button'))) { e.preventDefault(); begin(); }
    if (!e.repeat && e.code === 'KeyR' && !e.ctrlKey && !e.metaKey && (phase === 'play' || phase === 'pause')) rainNext();
    if (!e.repeat && e.code === 'KeyM') { sound.on = !sound.on; marks(); } if (!e.repeat && e.code === 'KeyN') { sound.music = !sound.music; marks(); }
  });
  addEventListener('keyup', e => { const k = KEY[e.code]; if (k) keys[k] = false; }); addEventListener('blur', () => { keys = {}; pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); sound.sleep(document.hidden); last = 0; });
  // Touch: either half of the screen steers; the buttons do the rest.
  const held = new Map(), sum = () => { let s = 0; for (const v of held.values()) s += v; finger.steer = clamp(s, -1, 1); }; const pad = $('board'); pad.addEventListener('pointerdown', e => { if (phase !== 'play' || (e.pointerType === 'mouse' && !touch.matches)) return; pad.setPointerCapture?.(e.pointerId); held.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1); sum(); });
  pad.addEventListener('pointermove', e => { if (held.has(e.pointerId)) { held.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1); sum(); } }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, e => { held.delete(e.pointerId); sum(); });
  for (const [id, k] of [['tBrake', 'brake'], ['tBoost', 'boost'], ['tBeam', 'beam'], ['tHorn', 'horn']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); finger[k] = true; b.classList.add('on'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { finger[k] = false; b.classList.remove('on'); }); } addEventListener('contextmenu', e => { if (phase === 'play') e.preventDefault(); });
  $('form').addEventListener('submit', e => { e.preventDefault(); begin(); }); $('form').addEventListener('change', e => { const n = e.target.name; if (!(n in pick)) return; pick[n] = e.target.value; store.set('pick', pick); sound.wake(); sound.play('click'); if (n === 'hour' || n === 'rain') { hour = START[pick.hour]; weather.reset(pick.hour, pick.rain); marks(); shot = { n: 0, t: 0 }; } else { if (n === 'ride') { sound.ride(pick.ride); const o = run.player, r = new Run({ ride: pick.ride }).player; Object.assign(o, { kind: r.kind, len: r.len, wid: r.wid, hgt: r.hgt, ride: r.ride }); } shot = { n: 1, t: 0 }; } about(); });
  $('again').onclick = begin; $('toMenu').onclick = $('quit').onclick = menu; $('go').onclick = () => pause(false); $('pauseB').onclick = () => pause(true); $('viewB').onclick = lookFrom; $('rainB').onclick = rainNext; for (const b of document.querySelectorAll('[data-toggle]')) b.onclick = () => { sound.wake(); const k = b.dataset.toggle; sound[k] = !sound[k]; marks(); };
}
function lookFrom() { view = (view + 1) % 4; if (view === 1 && run.player.kind === 'bike') view = 2; store.set('view2', view); cam.fresh = true; if (phase === 'play') say(VIEWS[view], 'tip', 800); }
// R, or the button on the pause screen: off, now and then, all the time.
function rainNext() { const all = Object.keys(RAIN); pick.rain = all[(all.indexOf(pick.rain) + 1) % 3]; store.set('pick', pick); weather.choose(pick.rain); document.querySelector(`[name=rain][value=${pick.rain}]`).checked = true; marks(); if (phase === 'play') say(RAIN[pick.rain], 'tip', 1100); }
function marks() { $('rainB').textContent = RAIN[pick.rain]; for (const b of document.querySelectorAll('[data-toggle]')) b.setAttribute('aria-pressed', sound[b.dataset.toggle]); store.set('sound', { on: sound.on, music: sound.music }); }
const about = () => { $('about').textContent = RIDES[pick.ride].about; };
function form() { for (const n of ['ride', 'colour', 'glow', 'hour', 'rain']) { const r = document.querySelector(`[name=${n}][value=${pick[n]}]`); if (r) r.checked = true; } for (const [n, set] of [['colour', COLOUR], ['glow', GLOW]]) for (const r of document.querySelectorAll(`[name=${n}]`)) r.nextElementSibling.style.setProperty('--c', set[r.value]); about(); const s = store.get('sound', { on: true, music: true }); sound.on = s.on; sound.music = s.music; marks(); }

async function main() {
  await new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 150); }); // let the first picture show before the heavy work
  await Promise.all(['italic 800 100px "Barlow Condensed"', '600 20px "Barlow Condensed"', '500 20px "Barlow Condensed"'].map(f => document.fonts.load(f))).catch(() => {});
  mirror = new Mirror(.5); try { stage = new Stage($('board'), mirror); } catch { $('loading').innerHTML = '<p>This game needs WebGL, and this browser has it switched off. Turn on hardware acceleration in the browser settings, then reload.</p>'; return; }
  const S = stage.scene; sky = new Sky(stage.renderer, S); bridge = new Bridge(); bay = new Bay(mirror); neon = new Neon(); road = makeRoad(mirror); fleet = new Fleet(); parts = new Particles(); rain = new Rain(); motes = new Motes(); S.add(motes.mesh); skid = new Skid(); head = new THREE.SpotLight('#ffeed6', 0, 105, .54, .35, 1.35); beams = [beamPicture(false), beamPicture(true)]; head.map = beams[0]; head.shadow.camera.near = .5; ground = new Ground(); cockpit = new Cockpit(); S.add(ground.group, cockpit.group); S.add(bridge.group, bay.group, neon.group, road, fleet.group, parts.mesh, rain.mesh, skid.mesh, head, head.target); high = [road, motes.mesh, rain.mesh, skid.mesh, bay.water, ground.shade.mesh, ground.light.mesh, cockpit.group]; low = [...high, bay.far, bay.fleet]; /* the road never sees the shore */
  stage.onLower = () => { road.userData.uniforms.uTaps.value = 5; sky.sun.shadow.mapSize.set(1024, 1024); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; };
  form(); controls(); stage.resize(); menu(); window.goldenRush = { get run() { return run; }, stage, sky, weather, fleet, parts, sound, pick, begin, menu, pause, card, slowmo, get phase() { return phase; }, get hour() { return hour; }, set hour(v) { hour = v; }, get slow() { return slow; }, get view() { return view; }, set view(v) { view = v; cam.fresh = true; }, get rig() { return rig; }, shot: n => { shot = { n, t: 2 }; }, set seed(v) { store.fixed = v; }, driver: null };
  frame(performance.now()); body.classList.add('ready'); stage.renderer.setAnimationLoop(frame);
}
main();
