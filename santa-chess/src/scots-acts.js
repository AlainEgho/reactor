// How the figures of Stirling move, throw, fight and pass the time. fight.js and rest.js call in here.
import * as THREE from 'three';
import { P, N, B, R, Q, K } from './engine.js';
import { joint } from './pieces.js';
import { lob } from './fight.js';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z), sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI;
export const STEEL = ['#ffffff', '#ffe9a8', '#ffc45a'], TURF = ['#6b5236', '#7f9a4a', '#4d3a26'], FIRE = ['#fff2c0', '#ffb347', '#ff7a2a'], BLUE = ['#ffffff', '#5b8fe8', '#ffe07a'], ROSE = ['#ff5a66', '#ffffff', '#ffd45a'], AIR = '#cfd8e6';
const kindOf = m => abs(m.userData.p), sideOf = m => Math.sign(m.userData.p);
const set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); }, tool = (l, x = 0, y = 0, z = 0) => { set(l.staff, x, y, z); set(l.axe, x, y, z); };
const swing = (S, back, down) => lerp(back, down, clamp((S + .5) / 1.5, 0, 1)), ramp = (t, a, b, c, d) => clamp(min((t - a) / (b - a), (d - t) / (d - c)), 0, 1);
const SMOKE = { size: .14, alpha: .55, rise: .3, life: .9, color: '#6d625c' };

// ---------- In a fight: S runs from -.5 (wound up) to 1 (hit) ----------
export const POSES = {
  // the spear is levelled and driven home; the bill comes down like an axe
  [P](l, S, side) { if (side > 0) { tool(l, swing(S, .95, 1.5), 0, .1); set(l.armL, swing(S, -.7, -1.0), .2); set(l.head, .1); return { fwd: S * .2, yaw: -.12 + S * .1, pitch: S * .1 }; } set(l.staff, swing(S, -.95, 1.25), 0, swing(S, -.15, .25)); set(l.armL, swing(S, -.9, -.3), .1); return { fwd: S * .15, yaw: S * .25, pitch: S * .1, y: max(0, -S) * .06 }; },
  [B](l, S, side) { if (side > 0) { const puffed = max(0, -S); if (l.bag) l.bag.scale.setScalar(1 + puffed * .3 - max(0, S) * .16); set(l.head, -puffed * .5 + max(0, S) * .3); return { fwd: S * .12, pitch: -puffed * .3 + max(0, S) * .2, squash: -puffed * .8 + max(0, S) * .6 }; } const pull = S < 0 ? -S * 2 : max(0, .2 - S); set(l.armL, -.75); set(l.staff, -.85, -.55 * pull, .5 * pull); set(l.head, 0, -.3 * pull); return { yaw: -.35 * pull, fwd: -.04 * pull, pitch: -.05 * pull }; },
  [N](l, S, side) { const up = max(0, -S * 2); set(l.foreL, -1.1 * up); set(l.foreR, -.9 * up); if (side > 0) set(l.sabre, swing(S, -.9, 1.35), 0, swing(S, -.2, .5)); else set(l.sabre, swing(S, .5, 1.02), 0, -.06); set(l.neck, S * .2); return { fwd: S * (side > 0 ? .14 : .22), pitch: -up * .34, y: up * .07 }; },
  [K](l, S, side) { if (side > 0) { set(l.staff, swing(S, -.75, 1.5), swing(S, .2, -.2), swing(S, -.45, .5)); set(l.armL, S * -.9, 0, -.2); set(l.sack, max(0, S) * .3); return { fwd: S * .16, yaw: S * .5, y: max(0, -S) * .12 }; } set(l.staff, swing(S, -.8, 1.35), 0, swing(S, -.2, .35)); set(l.armL, S * -.4); set(l.sack, max(0, S) * .16); return { fwd: S * .13, yaw: S * .3 }; },
  [Q](l, S, side) { if (side > 0) { set(l.staff, swing(S, -.8, 1.25), swing(S, .4, -.5)); set(l.armL, S < 0 ? 0 : -S * .9); return { fwd: S * .12, yaw: S * .55 }; } set(l.staff, swing(S, -.9, 1.0), swing(S, .5, -.5)); set(l.armL, S * -.5); return { fwd: S * .11, yaw: S * .6, y: max(0, -S) * .05 }; },
  [R](l, S, side) { if (side > 0) { if (l.pikes) { l.pikes.scale.set(1 + S * .22, 1 - S * .2, 1 + S * .22); l.pikes.rotation.y = S * .3; } if (l.men) l.men.position.y = l.men.userData.home[1] + max(0, S) * .06; return { fwd: S * .1, squash: S * .4 }; } set(l.arm, 1.0 * max(0, S)); return { fwd: -max(0, S) * .06, pitch: S * .06 }; },
};
export function spark({ sound, world, stage, p, type, side, own }) {
  void stage; void own; sound.play({ [P]: side > 0 ? 'stab' : 'chop', [B]: side > 0 ? 'blast' : 'bow', [N]: side > 0 ? 'chop' : 'lance', [Q]: 'blade', [K]: 'clang', [R]: side > 0 ? 'stab' : 'thud' }[type], side);
  if (type === B && side > 0) { for (let i = 0; i < 5; i++) world.puff(p.clone(), { size: .22, alpha: .5, rise: .4, life: .7, color: AIR, wide: .2 }); world.burst(p, BLUE, 12, .5, 2); } else world.burst(p, type === R ? TURF : STEEL, 16, .55, 4);
}

// ---------- On the move ----------
export function flourish({ stage, world, sound, mesh, dir }) {
  const type = kindOf(mesh), side = sideOf(mesh), once = {}, at = (name, when, t, fn) => { if (t >= when && !once[name]) { once[name] = true; fn(); } }, here = (y, f = 0, a = 0) => mesh.position.clone().add(V(dir.x * f + dir.z * a, y, dir.z * f - dir.x * a));
  const ahead = (d, a = 0) => { const p = here(0, d, a).setY(.05); p.x = clamp(p.x, -4.6, 4.6); p.z = clamp(p.z, -4.6, 4.6); return p; }, shoot = (n, from, d, o = {}) => lob(world, stage, n, from, ahead(d, o.a || 0), { sec: .34, arc: .5, land: p => { sound.play('thud', side); world.burst(p, TURF, 10, .45); }, ...o });
  return (u, t, l) => {
    if (!l || !mesh.userData.limbs) return;
    if (type === P) {
      if (side > 0) { // he throws his spear and has another in his hand when he gets there
        tool(l, t < .4 ? 1.0 * ramp(t, .04, .22, .3, .4) : .9 * ramp(t, .4, .46, .55, .8)); if (l.staff && t < .42) l.staff.rotation.x = -1.5 * ramp(t, .04, .24, .34, .42); set(l.armL, -.45 * ramp(t, .05, .2, .75, .95));
        at('cry', .12, t, () => sound.play('hai', side)); at('throw', .38, t, () => { sound.play('throw', side); if (l.axe) l.axe.visible = false; shoot('spear', here(1.0, .25, .15), 1.5, { sec: .26, arc: .3 }); }); at('back', .84, t, () => { if (l.axe) l.axe.visible = true; });
      } else { set(l.staff, .95 * ramp(t, .06, .3, .68, .92), 0, .08); set(l.armL, -.55 * ramp(t, .06, .3, .7, .95)); at('beat', .3, t, () => sound.play('shield', side)); at('beat2', .55, t, () => { sound.play('shield', side); world.burst(here(.6, .3), STEEL, 8, .4, 4); }); }
    }
    if (type === B) {
      if (side > 0) { const w = ramp(t, .05, .2, .8, .98); if (l.bag) l.bag.scale.setScalar(1 + sin(t * 22) * .1 * w); set(l.staff, sin(t * 30) * .06 * w); set(l.head, -.08 * w, 0, sin(t * 11) * .08 * w); at('play', .08, t, () => sound.play('pipes', side)); if (Math.random() < .12) world.puff(here(1.55, -.2), { size: .12, alpha: .5, rise: .9, life: .8, color: '#8fb4ff', wide: .16 }); }
      else { const pull = ramp(t, .08, .32, .4, .43); set(l.armL, -.75 * ramp(t, .04, .2, .7, .92)); set(l.staff, -.85 * ramp(t, .04, .2, .6, .9), -.5 * pull, .4 * pull); set(l.head, 0, -.25 * pull); at('bow', .43, t, () => { sound.play('bow', side); for (let i = 0; i < 3; i++) stage.wait(i * .07).then(() => shoot('arrow', here(.95, .3), 1.7 + i * .45, { arc: .75, sec: .38, a: (i - 1) * .22 })); }); }
    }
    if (type === N) {
      if (side > 0) set(l.sabre, -.6 * ramp(t, .05, .25, .5, .6) + 1.2 * ramp(t, .55, .68, .78, .95)); else set(l.sabre, .92 * ramp(t, .1, .35, .8, .98)); at('leap', .15, t, () => { sound.play('hoofs', side); world.burst(here(.05), TURF, 26, .8, 5); }); if (t > .2 && t < .84 && Math.random() < .5) world.burst(here(.1), TURF, 1, .25, 5); at('land', .86, t, () => { stage.jolt = max(stage.jolt, .35); sound.play('stomp', side); world.burst(here(.05), TURF, 36, .9, 5); });
    }
    if (type === R) {
      if (side > 0) { const w = ramp(t, .05, .2, .85, 1); if (l.pikes) { l.pikes.rotation.y = sin(t * 9) * .25 * w; l.pikes.position.y = l.pikes.userData.home[1] + sin(t * 26) * .025 * w; } if (l.men) { l.men.position.y = l.men.userData.home[1] + abs(sin(t * 18)) * .06 * w; } at('shout', .1, t, () => sound.play('hai', side)); at('throw', .4, t, () => { sound.play('throw', side); for (let i = 0; i < 3; i++) shoot('spear', here(.85, .25, (i - 1) * .16), 1.6 + (i % 2) * .4, { a: (i - 1) * .34, arc: .45, sec: .36 + i * .03 }); }); }
      else { const k = t < .3 ? 0 : t < .4 ? (t - .3) * 10 : max(0, 1 - (t - .55) / .4); set(l.arm, min(1, k) * 2.35); if (l.stone) l.stone.visible = t < .38 || t > .92; at('creak', .02, t, () => sound.play('creak', side)); at('loose', .38, t, () => { sound.play('fling', side); shoot('firestone', here(1.55, .1), 3, { arc: 1.4, sec: .62, trail: SMOKE, land: p => { sound.play('blaze', side); world.burst(p, FIRE, 40, .95, 3); stage.jolt = max(stage.jolt, .35); } }); }); }
    }
    if (type === Q) {
      if (side > 0) { set(l.armL, -1.0 * ramp(t, .05, .24, .4, .6)); at('falcon', .26, t, () => { sound.play('falcon', side); const a = here(1.05, .3, -.3), top = a.clone().add(V(dir.x * 1.5, 2.2, dir.z * 1.5)); lob(world, stage, 'falcon', a, top, { sec: .7, arc: .2 }).then(() => lob(world, stage, 'falcon', top, here(1.1, .1, -.3), { sec: .6, arc: .3 })); }); at('w', .7, t, () => world.burst(here(1.1), BLUE, 24, .8, 3)); }
      else { set(l.armL, -1.3 * ramp(t, .1, .3, .5, .75), .2); set(l.staff, -.5 * ramp(t, .05, .3, .7, .95)); at('rose', .32, t, () => { sound.play('harp', side); for (let i = 0; i < 4; i++) shoot('rose', here(1.1, .2), 1 + i * .4, { a: (i - 1.5) * .35, arc: .9, sec: .5 + i * .05, land: p => world.burst(p, ROSE, 12, .5, 3) }); }); }
    }
    if (type === K) { set(l.staff, -.55 * ramp(t, .05, .28, .7, .95)); if (side > 0) set(l.armL, -.9 * ramp(t, .1, .3, .7, .95)); else set(l.armL, -.5 * ramp(t, .1, .3, .7, .95)); at('order', .34, t, () => world.command?.(side)); }
  };
}
export function ready(mesh, l, t) {
  const type = kindOf(mesh), side = sideOf(mesh), w = min(1, t * 5);
  if (type === P) { if (side > 0) tool(l, -.5 * w + sin(t * 10) * .12 * w); else set(l.staff, .5 * w + sin(t * 9) * .1 * w); set(l.armL, -.5 * w, sin(t * 10) * .1); }
  else if (type === B) { if (side > 0) { if (l.bag) l.bag.scale.setScalar(1 + sin(t * 7) * .1 * w); set(l.head, 0, 0, sin(t * 5) * .1 * w); } else { set(l.armL, -.75 * w); set(l.staff, -.85 * w, -.45 * w, .4 * w); set(l.head, 0, -.25 * w); } }
  else if (type === N) { set(l.foreR, max(0, sin(t * 9)) * -.5); set(l.sabre, side > 0 ? sin(t * 6) * .3 : .5 * w + sin(t * 5) * .06); }
  else if (type === R) { if (side > 0) { if (l.pikes) l.pikes.rotation.y = sin(t * 5) * .18; if (l.men) l.men.position.y = l.men.userData.home[1] + abs(sin(t * 7)) * .05; } else set(l.arm, .12 * w + sin(t * 8) * .05); }
  else if (type === Q) { set(l.armL, side > 0 ? -.5 * w + sin(t * 7) * .08 : -.3 * w); set(l.staff, -.3 * w); } else { set(l.staff, -.35 * w + sin(t * 5) * .06); set(l.armL, -.4 * w); }
}

// ---------- The two castles fight from where they stand ----------
export function broadside({ mesh, stage, world, sound, side, tip, aim, last, across, land }) {
  if (side > 0) { sound.play('throw', side); const l = joint(mesh); if (l.pikes) stage.tween(.2, t => { const k = sin(t * PI); l.pikes.scale.set(1 + k * .25, 1 - k * .2, 1 + k * .25); }, t => t); let end; for (let i = 0; i < 4; i++) { const off = (i - 1.5) * .16; end = stage.wait(i * .03).then(() => lob(world, stage, 'spear', tip.clone().addScaledVector(across, off), aim.clone().addScaledVector(across, off * (last ? .9 : 1.9)), { sec: .2 + tip.distanceTo(aim) * .022, arc: .6, land: p => { world.burst(p.clone().setY(.1), last ? STEEL : TURF, last ? 14 : 8, last ? .8 : .5, 4); if (i === 1) { sound.play(last ? 'stab' : 'thud', side); land(p); } } })); } return end; }
  const l = joint(mesh), from = mesh.position.clone().setY(1.7); sound.play('fling', side); stage.tween(.26, t => { set(l.arm, (t < .35 ? t / .35 : 1 - (t - .35) / .65) * 2.35); if (l.stone) l.stone.visible = t > .9; }, t => t);
  return stage.wait(.05).then(() => lob(world, stage, 'firestone', from, aim, { sec: .17 + from.distanceTo(aim) * .025, arc: 1.0, size: 1.15, trail: SMOKE, land: p => { world.burst(p.clone().setY(.1), [...FIRE, ...TURF], last ? 60 : 26, last ? 1.2 : .7, 4); sound.play(last ? 'blaze' : 'thud', side); land(p); } }));
}

// ---------- While they wait ----------
const hump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * PI), hold = (t, a, b, k = .12) => max(0, min(1, (t - a) / k, (b - t) / k)), soft = x => x * x * (3 - 2 * x), scan = t => sin(t * PI * 2) * .75;
const look = [2.6, (l, t) => { set(l.head, 0, scan(t)); return { yaw: scan(t) * .16 }; }];
export const SCOT_RESTS = {
  [P]: [look,
    [2.1, (l, t, e, x) => { const b = max(0, sin(t * PI * 8 - 1.2)); if (x.side > 0) tool(l, (.12 - b * .2) * e, 0, (.3 + b * .3) * e); else set(l.staff, (.1 - b * .15) * e, 0, (.28 + b * .3) * e); set(l.armL, -.3 * e, .55 * e, b * -.15 * e); if (b > .93 && x.every('bang', .25)) x.say('bang', .3); return { squash: b * .3 * e }; }], // weapon on shield
    [1.9, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); if (x.side > 0) tool(l, -.35 * w, 0, sin(t * 26) * .1 * w); else set(l.staff, -.3 * w, 0, sin(t * 26) * .05 * w); if (l.staff) for (const q of [l.staff, l.axe]) if (q) q.position.y = q.userData.home[1] + .13 * w; set(l.head, -.22 * w); set(l.armL, -.6 * w); if (t > .2 && x.now('cry')) x.say('shout', .13); return { y: abs(sin(t * PI * 4)) * .05 * e }; }], // up with the spears
    [2.88, (l, t, e) => { const w = sin(t * PI * 6) * e; set(l.legL, max(0, w) * -.9); set(l.legR, max(0, -w) * -.9); set(l.armL, w * .25); set(l.sack, .06 * e); return { y: abs(w) * .035, roll: w * .04 }; }],
    [2.6, (l, t, e) => { set(l.head, .3 * e + sin(t * 9) * .03, .12); return { pitch: .05 * e, squash: sin(t * PI * 4) * .25 * e }; }],
    [2.4, (l, t, e, x) => { if (x.side > 0) { const w = sin(t * PI * 10) * e; set(l.legL, w * .5); set(l.legR, -w * .5); set(l.armL, -2.3 * e, 0, -.3 * e); return { y: abs(w) * .1, yaw: t * PI * 2 }; } set(l.armL, -.9 * e, .5 * e); set(l.head, .2 * e, -.4 * e); return { roll: sin(t * 7) * .02 * e }; }]], // a Highland fling; or a look at the edge of his shield
  [B]: [look,
    [3.2, (l, t, e, x) => { if (x.side > 0) { const w = sin(t * PI * 8); if (l.bag) l.bag.scale.setScalar(1 + w * .1 * e); set(l.staff, sin(t * 60) * .035 * e); set(l.legR, max(0, w) * -.35 * e); set(l.head, -.06 * e, 0, w * .05 * e); if (t > .08 && x.now('p')) x.say('phrase', .5); return { y: max(0, w) * .02 * e, roll: w * .02 * e }; } const w = soft(hold(t, .08, .7)), k = soft(hold(t, .2, .62, .2)); set(l.armL, -.75 * w); set(l.staff, -.85 * w, -.5 * k, .4 * k); set(l.head, 0, -.25 * w); return { yaw: -.2 * k }; }], // a phrase on the pipes; or drawing the bow and letting it down again
    [2.4, (l, t, e, x) => { const w = sin(t * PI * 8) * e; if (x.side > 0) { set(l.legL, max(0, w) * -.6); set(l.legR, max(0, -w) * -.6); set(l.sack, .1 * e); return { y: abs(w) * .05, yaw: sin(t * PI * 2) * .5 }; } set(l.staff, -.5 * e, .5 * e, sin(t * 14) * .06 * e); set(l.head, .25 * e, .25 * e); return {}; }]], // marching in his own circle; or testing an arrow
  [N]: [
    [2.4, (l, t, e, x) => { const s = max(0, sin(t * PI * 7)) * e; set(l.foreR, -.6 * s); set(l.neck, .2 * e + s * .08); if (s > .9 && x.now('dust')) x.dust(.12, .3); return { roll: .02 * e }; }],
    [2.4, (l, t, e, x) => { set(l.neck, sin(t * PI * 6) * .2 * e, sin(t * PI * 2) * .15); if (t > .5 && x.now('snort')) x.breath(.95, .6); }],
    [2.2, (l, t, e, x) => { const up = hump(t, .2, .8), w = soft(hold(t, .05, .9)); set(l.foreL, -1.0 * up); set(l.foreR, -.8 * up); set(l.sabre, x.side > 0 ? -.4 * w + sin(t * 20) * .12 * w : .25 * w); set(l.head, 0, .4 * w); return { pitch: -.32 * up, y: .07 * up }; }], // rearing up
    [2.6, (l, t) => { set(l.head, 0, scan(t)); set(l.neck, 0, scan(t) * .35); }]],
  [R]: [
    [3, (l, t, e, x) => { if (x.side > 0) { if (l.pikes) { const q = l.pikes; q.position.y = q.userData.home[1] + max(0, sin(t * PI * 8)) * .13 * e; if (sin(t * PI * 8) > .95 && x.every('b', .3)) x.say('bang', .25); } if (l.men) l.men.position.y = l.men.userData.home[1] + max(0, sin(t * PI * 8 + .5)) * .05 * e; return {}; } set(l.arm, (sin(t * 11) * .025 + .1) * e); if (t > .1 && x.now('c')) x.say('creak', .4); return { roll: sin(t * 9) * .008 * e }; }], // spears up and down together; or the beam straining at its rope
    [3, (l, t, e, x) => { if (x.side > 0) { if (l.men) l.men.rotation.y = sin(t * PI * 2) * .7 * e; if (l.pikes) l.pikes.rotation.y = -sin(t * PI * 2) * .26 * e; return {}; } const w = sin(t * PI * 4) * e; if (l.wheels) { l.wheels.rotation.x = l.wheelsB.rotation.x = w * .4; } if (x.every('s', .12)) x.puff(.42, .02, '#6d625c'); return { fwd: w * .045 }; }]],
  [K]: [look,
    [2.8, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); if (x.side > 0) { if (l.staff) l.staff.position.y = l.staff.userData.home[1] + .12 * w; set(l.staff, -.25 * w, 0, sin(t * 16) * .1 * w); set(l.armL, -2.1 * w, 0, -.35 * w); set(l.head, -.2 * w, scan(t) * .3); if (t > .22 && x.now('c')) x.say('shout', .2); return { y: abs(sin(t * PI * 4)) * .03 * e }; } set(l.armL, -.85 * w, .3 * w); set(l.head, .16 * w, -.35 * w); if (t > .4 && x.now('z')) x.sparkle(.95); return { yaw: -.08 * w }; }], // rallying his men; or weighing the world in his hand
    [2.4, (l, t, e, x) => { if (x.side > 0) { const a = t * PI * 4; set(l.staff, sin(a) * .8 * e, 0, cos(a) * .5 * e); set(l.sack, .1 * e); return { yaw: sin(a) * .2 * e }; } const w = sin(t * PI * 6); set(l.sack, sin(t * 12) * .06 * e); set(l.legL, max(0, w) * -.5 * e); set(l.head, 0, .3 * e); return { pitch: .02 * e }; }]], // sword drill; or an impatient foot
  [Q]: [look,
    [2.6, (l, t, e, x) => { if (x.side > 0) { set(l.armL, -.55 * soft(hold(t, .05, .9)) + sin(t * 40) * .05 * e); set(l.head, .06 * e, -.55 * e); if (t > .3 && x.now('f')) x.say('falcon', .3); return {}; } set(l.armL, -.6 * soft(hold(t, .05, .9))); set(l.head, .22 * e, -.2 * e); return { roll: sin(t * PI * 4) * .03 * e }; }], // her falcon spreads itself; or the scent of a rose
    [2.4, (l, t, e, x) => { const w = hump(t, .1, .9); if (x.side < 0) { set(l.head, .3 * w); return { squash: .9 * w, pitch: .07 * w }; } return { yaw: sin(t * PI * 2) * .6, roll: sin(t * PI * 4) * .035 * e }; }]],
};
