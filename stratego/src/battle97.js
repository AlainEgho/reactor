// 1297: spears, axes, longbows and very long swords. How everybody strikes, and what they do while they wait.
import * as THREE from 'three';
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB, FLAG } from './engine.js';
import { Kit } from './kit.js';
import { arrow } from '../../scots/dress.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI, TAU = PI * 2;
const STEEL = ['#ffffff', '#ffe9a8', '#ffc45a'], FIRE = ['#fff2c0', '#ffb347', '#ff7a2a'], CHIPS = ['#a9713f', '#6b4426', '#e0b77c'], TURF = ['#6b5236', '#7f9a4a', '#4d3a26'];
const set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); }, swing = (S, back, down) => lerp(back, down, clamp((S + .5) / 1.5, 0, 1));

// ---------- In a fight: S runs from -.5 (wound up) to 1 (hit) ----------
export function pose97(rank, l, S, side) {
  const up = max(0, -S * 2), hit = max(0, S); switch (rank) {
    case SPY: set(l.staff, swing(S, -1.1, .5), swing(S, .7, -.7)); set(l.armL, S * -.3); set(l.head, .1, S * -.2); set(l.sack, 0, S * .1); return { fwd: S * .2, yaw: S * .6, pitch: S * .1, y: up * -.03 };
    case SCOUT: set(l.staff, swing(S, -.8, 1.15), 0, swing(S, -.2, .2)); set(l.armL, .7 * hit); set(l.head, S * .12); return { fwd: S * .2, yaw: S * -.3, y: up * .09 }; // the torch in his face
    case MINER: set(l.staff, swing(S, -1.9, 1.05), 0, swing(S, .15, -.25)); set(l.armL, swing(S, -1.4, .1)); set(l.head, S * .18); return { fwd: S * .15, pitch: S * .2 - up * .08 };
    case SERGEANT: if (side > 0) { set(l.staff, swing(S, .95, 1.5), 0, .1); set(l.armL, swing(S, -.7, -1.0), .2); set(l.head, .1); return { fwd: S * .22, yaw: -.12 + S * .1, pitch: S * .1 }; } set(l.staff, swing(S, -.95, 1.25), 0, swing(S, -.15, .25)); set(l.armL, swing(S, -.9, -.3), .1); return { fwd: S * .15, yaw: S * .25, pitch: S * .1, y: up * .03 };
    case LIEUTENANT: { const pull = S < 0 ? -S * 2 : max(0, .2 - S); set(l.armL, -.75); set(l.staff, -.85, -.55 * pull, .5 * pull); set(l.head, 0, -.3 * pull); return { yaw: -.35 * pull, fwd: -.05 * pull - hit * .03, pitch: -.05 * pull }; }
    case CAPTAIN: set(l.staff, swing(S, -1.5, 1.2), 0, swing(S, .2, -.35)); set(l.armL, S * -.5, S * .3); set(l.sack, 0, 0, S * .12); return { fwd: S * .16, yaw: S * -.3, pitch: S * .08 };
    case MAJOR: set(l.staff, swing(S, -1.7, 1.25), swing(S, .3, -.3), swing(S, -.35, .4)); set(l.armL, swing(S, -.9, .2)); set(l.sack, hit * .25); set(l.head, S * .1); return { fwd: S * .17, yaw: S * .5, y: up * .06, pitch: S * .1 }; // the great axe, from behind his back
    case COLONEL: set(l.foreL, -1.1 * up); set(l.foreR, -.9 * up); if (side > 0) set(l.sabre, swing(S, -.9, 1.35), 0, swing(S, -.2, .5)); else set(l.sabre, swing(S, .5, 1.02), 0, -.06); set(l.neck, S * .2); return { fwd: S * (side > 0 ? .14 : .22), pitch: -up * .34, y: up * .07 };
    case MARSHAL: if (side > 0) { set(l.staff, swing(S, -.75, 1.5), swing(S, .2, -.2), swing(S, -.45, .5)); set(l.armL, S * -.9, 0, -.2); set(l.sack, hit * .3); return { fwd: S * .16, yaw: S * .5, y: up * .06 }; } set(l.staff, swing(S, -.8, 1.35), 0, swing(S, -.2, .35)); set(l.armL, S * -.4); set(l.sack, hit * .16); return { fwd: S * .13, yaw: S * .3 };
    default: set(l.staff, swing(S, -1.2, 1.2), swing(S, .2, -.2), swing(S, -.2, .3)); set(l.armL, S * -.4, S * .2); set(l.sack, hit * .2, 0, S * .1); return { fwd: S * .15, yaw: S * .3, pitch: S * .06 };
  }
}
const SOUND = { [SPY]: 'stab', [SCOUT]: 'fizzle', [MINER]: 'chop', [LIEUTENANT]: 'bow', [CAPTAIN]: 'blade', [MAJOR]: 'chop', [GENERAL]: 'blade', [MARSHAL]: 'clang' };
let quill; const shaft = () => { quill ||= (() => { const k = new Kit(); arrow(k, [0, 0, -.28], [0, 0, .28]); return k.build(); })(); const m = new THREE.Mesh(quill.geometry, quill.materials); m.castShadow = true; return m; };
// One blow of m on foe, landing at p.
export function spark97({ stage, world, sound }, r, m, foe, p) {
  const side = m.userData.side; sound.play(SOUND[r] || (r === SERGEANT ? side > 0 ? 'stab' : 'chop' : side > 0 ? 'chop' : 'lance'), side);
  if (r === LIEUTENANT) { const a = m.position.clone().lerp(foe.position, .3).setY(.86), b = foe.position.clone().setY(.62), q = shaft(); q.position.copy(a); q.lookAt(b); world.scene.add(q); stage.tween(.09, t => { q.position.lerpVectors(a, b, t * .82); }, t => t).then(() => { sound.play('thud'); world.burst(b, CHIPS, 12, .4, 4); return stage.wait(.16); }).then(() => world.scene.remove(q)); return; }
  if (r === SCOUT) { world.burst(p, FIRE, 26, .55, 1); world.puff(p, { size: .24, alpha: .5, rise: .7, life: 1, color: '#5b5350', wide: .08 }); return; }
  world.burst(p, r === MINER ? [...CHIPS, ...STEEL] : STEEL, r === MARSHAL || r === MAJOR ? 26 : 17, r === MARSHAL ? .7 : .5, 4);
}

// ---------- While they wait ----------
const soft = x => x * x * (3 - 2 * x), hold = (t, a = .08, b = .92, k = .14) => soft(clamp(min((t - a) / k, (b - t) / k), 0, 1)), hump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * PI), scan = t => sin(t * TAU) * .7;
const say = (x, k, v) => { if (!x.said) { x.said = true; x.sound?.play(k, v); } }, look = (l, t) => { set(l.head, 0, scan(t)); return { yaw: scan(t) * .15 }; }, scot = x => x.m.userData.side > 0;
const beside = (x, y, f, a = 0) => { const w = x.m.rotation.y; return V(x.m.position.x + sin(w) * f + cos(w) * a, y, x.m.position.z + cos(w) * f - sin(w) * a); };
const stamp = (l, t) => { const w = sin(t * PI * 6) * hold(t); set(l.legL, max(0, w) * -.9); set(l.legR, max(0, -w) * -.9); set(l.armL, w * .25); set(l.sack, .06 * hold(t)); return { y: abs(w) * .035, roll: w * .04 }; };
const raise = (l, t, x) => { const w = hold(t); if (l.staff) l.staff.position.y = l.staff.userData.home[1] + .1 * w; set(l.staff, -.3 * w, 0, sin(t * 24) * .06 * w); set(l.armL, -.7 * w); set(l.head, -.2 * w); if (t > .25 && Math.random() < .02) say(x, 'shout', .1); return { y: abs(sin(t * PI * 4)) * .05 * w }; };
export const ACTS97 = {
  [BOMB]: [(l, t, x) => { if (Math.random() < .3) x.spark(.8); if (Math.random() < .05) x.world.puff(beside(x, .85, 0), { size: .1, alpha: .35, rise: .5, life: 1, color: '#6b625c', wide: .03 }); return {}; }],
  [FLAG]: [() => ({})],
  // the harper plays a few notes; the friar reads, and looks over his book
  [SPY]: [(l, t, x) => { const w = hold(t); if (scot(x)) { set(l.staff, sin(t * 30) * .07 * w, sin(t * 19) * .14 * w); set(l.head, .14 * w, .2 * w, sin(t * 8) * .07 * w); if (t > .2) say(x, 'harp'); } else { set(l.head, .32 * w, .1 * w); set(l.staff, sin(t * 7) * .05 * w); } return { roll: sin(t * TAU) * .025 * w }; }, (l, t) => { set(l.head, 0, scan(t)); return { yaw: scan(t) * .2 }; }],
  // blowing the horn; hopping from one foot to the other; swinging the torch
  [SCOUT]: [(l, t, x) => { const w = hold(t); set(l.armL, sin(t * 40) * .02 * w); set(l.head, -.22 * w); if (t > .15) say(x, scot(x) ? 'blast' : 'trumpet'); return { pitch: -.1 * w }; }, (l, t) => { const w = sin(t * PI * 8) * hold(t); set(l.legL, max(0, w) * -.7); set(l.legR, max(0, -w) * -.7); set(l.armL, .7 * hold(t)); return { y: abs(w) * .06, roll: w * .05 }; }, (l, t, x) => { const w = hold(t), a = t * TAU * 2; set(l.staff, sin(a) * .45 * w, 0, cos(a) * .35 * w); set(l.armL, .7 * w); if (Math.random() < .2 * w) x.world.burst(beside(x, 1.0, .2, -.25), FIRE, 1, .2, 1); return {}; }],
  // he tries his tool on the ground, or wipes his brow
  [MINER]: [(l, t, x) => { const b = max(0, sin(t * PI * 6)), w = hold(t); set(l.staff, (-.5 + b * 1.1) * w); set(l.head, .25 * w); if (b > .96 && w > .9 && Math.random() < .4) x.world.burst(beside(x, .06, .4, -.15), TURF, 5, .3); return { pitch: b * .09 * w }; }, (l, t) => { const w = hold(t); set(l.armL, -2.0 * w, 0, -.45 * w); set(l.head, .1 * w, sin(t * 9) * .1 * w); return {}; }, look],
  // weapon on shield; spears up; stamping; a few steps of a fling
  [SERGEANT]: [(l, t, x) => { const e = hold(t), b = max(0, sin(t * PI * 8 - 1.2)); set(l.staff, (.12 - b * .2) * e, 0, (.3 + b * .3) * e); set(l.armL, -.3 * e, .55 * e, b * -.15 * e); if (b > .95 && Math.random() < .35) x.sound?.play('bang', .16); return {}; }, raise, stamp, (l, t, x) => { const e = hold(t); if (scot(x)) { const w = sin(t * PI * 10) * e; set(l.legL, w * .5); set(l.legR, -w * .5); set(l.armL, -2.3 * e, 0, -.3 * e); return { y: abs(w) * .1, yaw: t * TAU }; } set(l.armL, -.9 * e, .5 * e); set(l.head, .2 * e, -.4 * e); return { roll: sin(t * 7) * .02 * e }; }],
  // drawing the bow and letting it down again; testing an arrow
  [LIEUTENANT]: [(l, t) => { const w = soft(clamp(min((t - .06) / .12, (.78 - t) / .12), 0, 1)), k = soft(clamp(min((t - .2) / .2, (.64 - t) / .2), 0, 1)); set(l.armL, -.75 * w); set(l.staff, -.85 * w, -.5 * k, .4 * k); set(l.head, 0, -.25 * w); return { yaw: -.2 * k }; }, (l, t) => { const e = hold(t); set(l.staff, -.5 * e, .5 * e, sin(t * 14) * .06 * e); set(l.head, .25 * e, .25 * e); return {}; }, look],
  [CAPTAIN]: [raise, look, (l, t) => { const w = hold(t); set(l.armL, -1.4 * w, 0, -.2 * w); set(l.head, 0, .3 * w); set(l.staff, -.15 * w); return { yaw: .12 * w }; }], // over there!
  // swinging the great axe in a figure of eight, or leaning on it
  [MAJOR]: [(l, t) => { const e = hold(t), a = t * PI * 4; set(l.staff, sin(a) * .7 * e, 0, cos(a) * .45 * e); set(l.sack, .1 * e); return { yaw: sin(a) * .2 * e }; }, stamp, look],
  [COLONEL]: [(l, t) => { const s = max(0, sin(t * PI * 7)) * hold(t); set(l.foreR, -.6 * s); set(l.neck, .2 * hold(t) + s * .08); return { roll: .02 * hold(t) }; }, (l, t, x) => { set(l.neck, sin(t * PI * 6) * .2 * hold(t), sin(t * TAU) * .15); set(l.tail, 0, sin(t * 20) * .4 * hold(t)); if (t > .5 && Math.random() < .03) say(x, 'nicker'); return {}; }, (l, t, x) => { const up = hump(t, .2, .8), w = hold(t); set(l.foreL, -1.0 * up); set(l.foreR, -.8 * up); set(l.sabre, scot(x) ? -.4 * w + sin(t * 20) * .12 * w : .25 * w); set(l.head, 0, .4 * w); return { pitch: -.32 * up, y: .07 * up }; }, (l, t) => { set(l.head, 0, scan(t)); set(l.neck, 0, scan(t) * .35); return {}; }],
  [GENERAL]: [look, (l, t) => { const w = hold(t); set(l.staff, -.6 * w, 0, sin(t * 16) * .05 * w); set(l.head, -.12 * w); set(l.sack, .06 * w); return {}; }, (l, t) => { const w = hold(t); set(l.armL, -1.0 * w, .3 * w); set(l.head, .1 * w, -.3 * w); return { yaw: -.1 * w }; }],
  // rallying his men, or sword drill; the king strikes a pose and taps his foot
  [MARSHAL]: [(l, t, x) => { const w = hold(t); if (l.staff) l.staff.position.y = l.staff.userData.home[1] + .12 * w; set(l.staff, -.25 * w, 0, sin(t * 16) * .1 * w); set(l.armL, (scot(x) ? -2.1 : -.9) * w, 0, -.3 * w); set(l.head, -.2 * w, scan(t) * .3); if (t > .25) say(x, 'shout', .18); return { y: abs(sin(t * PI * 4)) * .03 * w }; }, (l, t, x) => { const e = hold(t); if (scot(x)) { const a = t * PI * 4; set(l.staff, sin(a) * .8 * e, 0, cos(a) * .5 * e); set(l.sack, .1 * e); return { yaw: sin(a) * .2 * e }; } const w = sin(t * PI * 6); set(l.sack, sin(t * 12) * .06 * e); set(l.legL, max(0, w) * -.5 * e); set(l.head, 0, .3 * e); return { pitch: .02 * e }; }, look],
};
