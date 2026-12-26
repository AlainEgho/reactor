// How the armies of Emberhold move, throw, fight and pass the time. fight.js and rest.js call in here.
import * as THREE from 'three';
import { P, N, B, R, Q, K } from './engine.js';
import { lob } from './fight.js';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z), sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, TAU = Math.PI * 2;
export const ARCANE = ['#ffffff', '#9fe0ff', '#4a9cff', '#8f6bff'], FEL = ['#f2ffd0', '#b6ff4a', '#5fd41c'], EMBER = ['#fff2c0', '#ffb347', '#ff6a1a'], LIGHT = ['#ffffff', '#fff0b0', '#ffc845'], STEEL = ['#ffffff', '#ffe9a8', '#ffc45a'];
const kindOf = m => abs(m.userData.p), sideOf = m => Math.sign(m.userData.p), hueOf = s => s > 0 ? ARCANE : FEL;
const set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); };
const wings = (l, open, flap = 0) => { set(l.wingL, .5 * open, open * .25, -open * .95 + flap); set(l.wingR, .5 * open, -open * .25, open * .95 - flap); };
const swing = (S, back, down) => lerp(back, down, clamp((S + .5) / 1.5, 0, 1)), ramp = (t, a, b, c, d) => clamp(min((t - a) / (b - a), (d - t) / (d - c)), 0, 1);

// ---------- In a fight: S runs from -.5 (wound up) to 1 (hit) ----------
export const POSES = {
  [P](l, S, side) { set(l.staff, swing(S, -1.15, 1.25), 0, swing(S, -.25, .4)); set(l.armL, side > 0 ? swing(S, -.9, -.2) : swing(S, .5, -.9), swing(S, .1, -.3)); set(l.head, S * .16); return { fwd: S * .17, yaw: S * (side > 0 ? .3 : .42), pitch: S * .12, y: max(0, -S) * .1 }; },
  [B](l, S, side) { if (side > 0) { set(l.armL, -.35 - S * .1, 0, -.15); set(l.staff, swing(S, -.4, .7), 0, swing(S, .5, -.2)); set(l.head, 0, -.25); return { fwd: S * -.06, yaw: .5, pitch: -.04 }; } set(l.staff, swing(S, -2.0, 1.0)); set(l.armL, swing(S, .8, -1.6)); set(l.head, S * .25); return { fwd: S * .16, y: max(0, -S) * .3, roll: sin(S * 6) * .08 }; },
  [N](l, S, side) { const up = max(0, -S * 2); if (side > 0) { wings(l, .8, S * .6); set(l.foreL, -1.3 * up - max(0, S) * .7); set(l.foreR, -1.0 * up - max(0, S) * .5); set(l.neck, S * .35); set(l.jaw, up * .5 + .15); return { fwd: S * .16, pitch: -up * .45, y: up * .16 + .05 }; } set(l.neck, S < 0 ? -S * 1.1 : -S * .65, 0, S * .2); set(l.foreL, S < 0 ? S * .8 : -S * .4); set(l.foreR, S * .4); set(l.hindL, S * .4); set(l.hindR, S * .3); return { fwd: S * .3, pitch: S < 0 ? .1 * up : -S * .08 }; },
  [K](l, S, side) { set(l.staff, swing(S, side > 0 ? -.95 : -1.2, side > 0 ? 1.35 : 1.45), 0, swing(S, -.35, .55)); set(l.armL, side > 0 ? S * -.5 : swing(S, -1.4, .3)); set(l.sack, max(0, S) * .2); set(l.head, S * .12); return { fwd: S * .17, yaw: S * .38, y: side < 0 ? max(0, -S) * .16 : 0 }; },
  [Q](l, S, side) { set(l.staff, swing(S, -.7, .7), swing(S, .4, -.4)); set(l.armL, swing(S, -1.4, -.3), 0, -.2); set(l.sack, max(0, S) * .16); set(l.head, -S * .1); return { fwd: S * .08, yaw: S * (side > 0 ? .35 : .5), y: .07 + max(0, -S) * .1 }; },
  [R](l, S, side) { if (side > 0) set(l.barrel, 0, S * 5, 0); else set(l.barrel, swing(S, -.5, 1.1)); return { fwd: S * .06, pitch: -S * .1, roll: S * .05 }; },
};
export function spark({ sound, world, stage, p, type, side, own }) {
  const magic = type === Q || type === B && side > 0; if (type === B && side < 0) { sound.play('boom', side); world.burst(p, EMBER, 30, .9, 3); world.puff(p, { size: .4, alpha: .55, rise: .8, life: 1.2, color: '#5a5058' }); stage.jolt = max(stage.jolt, .3); return; }
  sound.play(type === N ? (side > 0 ? 'claw' : 'gore') : magic ? 'magic' : type === P && !own ? 'shield' : 'clang', side); world.burst(p, magic ? hueOf(side) : type === K ? (side > 0 ? ARCANE : EMBER) : STEEL, magic || type === K ? 28 : 16, magic ? .75 : .6, magic ? 2.2 : 4);
}

// ---------- On the move ----------
const AIR = { size: .12, alpha: .6, rise: .1, life: .55 };
export function flourish({ stage, world, sound, mesh, dir }) {
  const type = kindOf(mesh), side = sideOf(mesh), once = {}, at = (name, when, t, fn) => { if (t >= when && !once[name]) { once[name] = true; fn(); } }, here = (y, f = 0) => mesh.position.clone().addScaledVector(dir, f).setY(mesh.position.y + y), hue = hueOf(side), across = V(dir.z, 0, -dir.x);
  const ahead = d => { const p = here(0, d).setY(.05); p.x = clamp(p.x, -4.3, 4.3); p.z = clamp(p.z, -4.3, 4.3); return p; };
  return (u, t, l) => {
    if (!l || !mesh.userData.limbs) return;
    if (type === P) { // a cut that throws a crescent of light, or an axe that leaves the hand and comes back
      const cut = t < .42 ? -1.2 * ramp(t, .05, .24, .34, .42) : 1.1 * ramp(t, .42, .48, .56, .85); set(l.staff, cut, 0, cut * .25); set(l.armL, -.5 * ramp(t, .05, .2, .75, .95));
      at('go', .41, t, () => { sound.play('throw', side); lob(world, stage, side > 0 ? 'crescent' : 'orcaxe', here(.6, .3), ahead(1.45).setY(side > 0 ? .5 : .05), { sec: .24, arc: side > 0 ? 0 : .35, trail: side > 0 ? { ...AIR, color: '#6fb8ff' } : undefined, land: p => { sound.play('chop', side); world.burst(p, side > 0 ? ARCANE : STEEL, 20, .6); } }); });
    }
    if (type === B && side > 0) { const w = ramp(t, .05, .25, .8, .95); set(l.armL, -.55 * w, .15 * w); set(l.staff, -.75 * w, 0, sin(t * 26) * .4 * w); for (let i = 0; i < 3; i++) at('a' + i, .26 + i * .14, t, () => { sound.play('bow', side); lob(world, stage, 'starbolt', here(.95, .25).addScaledVector(across, (i - 1) * .1), ahead(1.7 + i * .4).addScaledVector(across, (i - 1) * .35), { sec: .28, arc: .3, trail: { ...AIR, color: '#6fd4ff' }, land: p => { sound.play('spark', side); world.burst(p, ARCANE, 16, .6, 2); } }); }); }
    if (type === B && side < 0) { // the rocket does the walking
      const f = ramp(t, .04, .2, .8, .94); mesh.position.y += .32 * f; mesh.rotation.x += .5 * f; set(l.legL, -.5 * f + sin(t * 40) * .3 * f); set(l.legR, -.3 * f - sin(t * 40) * .3 * f); set(l.armL, -2.4 * f, 0, sin(t * 30) * .3 * f); set(l.head, -.35 * f);
      if (f > .2) { const p = here(.2, -.32); world.burst(p, EMBER, 4, .45, 1.5); if (Math.random() < .8) world.puff(p, { size: .22, alpha: .6, rise: .3, life: 1.1, color: '#8b8390', wide: .06 }); } at('go', .06, t, () => sound.play('rocket', side)); at('bomb', .45, t, () => { sound.play('throw', side); lob(world, stage, 'bomb', here(.7), ahead(.9), { sec: .34, arc: .5, trail: { ...AIR, color: '#ffb35a' }, land: p => { sound.play('boom', side); stage.jolt = max(stage.jolt, .35); world.burst(p, EMBER, 36, .95, 3); for (let i = 0; i < 4; i++) world.puff(p, { size: .3, alpha: .55, rise: .7, life: 1.4, color: '#5a5058', wide: .15 }); } }); });
    }
    if (type === N && side > 0) { const f = ramp(t, .06, .22, .8, .97), beat = sin(t * 26) * .6 * f; wings(l, 1.05 * f, beat); set(l.neck, -.25 * f); set(l.jaw, t < .35 ? .5 * ramp(t, .08, .16, .24, .34) : 0); at('up', .16, t, () => { sound.play('flap', side); world.burst(here(.1), ['#fff3da', '#dba75a', '#ffffff'], 26, .8, 2); world.wave?.(here(.02), '#9fd4ff', 1.1); }); at('beat', .5, t, () => sound.play('flap', side)); if (t > .2 && t < .85 && Math.random() < .7) world.burst(here(.35), LIGHT, 2, .25, 1); at('land', .87, t, () => { sound.play('stomp', side); world.wave?.(here(.02), '#9fd4ff', 1.3); world.burst(here(.05), ARCANE, 26, .8, 3); }); }
    if (type === N && side < 0) { const g = sin(t * 34) * ramp(t, .1, .2, .8, .95); mesh.position.y *= .45; set(l.foreL, -.9 * g); set(l.foreR, .7 * g); set(l.hindL, .9 * g); set(l.hindR, -.7 * g); set(l.neck, .25 + g * .1); at('go', .12, t, () => { sound.play('boar', side); world.burst(here(.05), EMBER, 26, .8, 3); }); if (t > .15 && t < .9) { world.burst(here(.03, -.3), ['#8a6f4c', '#6b5236'], 2, .5, 4); if (Math.random() < .5) world.puff(here(.08, -.35), { size: .28, alpha: .4, rise: .35, life: 1.2, color: '#8b7560', wide: .1 }); } at('land', .84, t, () => { stage.jolt = max(stage.jolt, .5); sound.play('stomp', side); world.wave?.(here(.02), '#ff8a3c', 1.6); world.burst(here(.05), EMBER, 34, .9, 4); }); }
    if (type === R) { if (side > 0) { set(l.barrel, 0, t * 14, 0); if (Math.random() < .6) world.burst(here(1.25), ARCANE, 1, .3, -.4); } else set(l.barrel, t < .36 ? -.35 * ramp(t, .05, .25, .3, .36) : 1.25 * ramp(t, .36, .42, .5, .9)); at('fire', .36, t, () => shot({ stage, world, sound, side, tip: here(side > 0 ? 1.25 : 1.45), aim: ahead(1.9), big: false })); }
    if (type === Q) { const w = ramp(t, .05, .3, .7, .95); set(l.staff, -.45 * w, 0, -.15 * w); set(l.armL, -1.3 * w, 0, -.35 * w); set(l.sack, .2 * w); mesh.position.y += .16 * w; at('a', .16, t, () => { sound.play('magic', side); world.sigil?.(here(.02), side, 1.0, 1.5); }); at('b', .5, t, () => { sound.play('storm', side); for (let i = 0; i < 5; i++) stage.wait(i * .06).then(() => { const a = i / 5 * TAU, p = here(0).add(V(cos(a) * .75, 0, sin(a) * .75)).setY(.04); lob(world, stage, side > 0 ? 'shard' : 'skull', p.clone().setY(2.3), p, { sec: .22, arc: 0, trail: { ...AIR, color: side > 0 ? '#8fc8ff' : '#8dff3a' }, land: q => world.burst(q, hue, 12, .6, 3) }); }); }); if (Math.random() < .6) world.burst(here(.3), hue, 1, .4, -.6); }
    if (type === K && side > 0) { const w = ramp(t, .06, .3, .7, .95); set(l.staff, -.35 * w, 0, -.25 * w); set(l.armL, -.7 * w); at('sun', .3, t, () => { sound.play('holy', side); world.beam?.(mesh.position, side, .8); world.sigil?.(here(.02), side, .9, 1.4); world.burst(here(1.5), LIGHT, 40, 1, 1); }); }
    if (type === K && side < 0) { set(l.staff, t < .4 ? -.9 * ramp(t, .06, .28, .34, .4) : 1.15 * ramp(t, .4, .46, .58, .9)); set(l.armL, -.9 * ramp(t, .06, .28, .5, .8)); at('slam', .45, t, () => { sound.play('boom', side); stage.jolt = max(stage.jolt, .6); const p = ahead(.75); world.wave?.(p.clone().setY(.02), '#ff7a2a', 2.1); world.burst(p, EMBER, 60, 1.2, 4); for (let i = 1; i < 5; i++) stage.wait(i * .05).then(() => world.burst(ahead(.75 + i * .4), EMBER, 14, .9, 3)); }); }
  };
}
export function ready(mesh, l, t) {
  const type = kindOf(mesh), side = sideOf(mesh), w = min(1, t * 5);
  if (type === P) { set(l.staff, -.45 * w + sin(t * 9) * .18 * w); set(l.armL, -.4 * w, sin(t * 9) * .12); } else if (type === B) { if (side > 0) { set(l.armL, -.45 * w); set(l.staff, -.5 * w, 0, sin(t * 7) * .15); } else { set(l.staff, -.8 * w + sin(t * 13) * .25); set(l.armL, -1.8 * w + sin(t * 11) * .3); set(l.head, 0, sin(t * 6) * .25); } }
  else if (type === N) { if (side > 0) { wings(l, .8 * w, sin(t * 9) * .3); set(l.neck, -.15 * w); } else { set(l.neck, .25 * w + sin(t * 6) * .12); set(l.foreR, max(0, sin(t * 9)) * -.7); } } else if (type === R) { if (side > 0) set(l.barrel, 0, t * 4, 0); else set(l.barrel, -.25 * w + sin(t * 8) * .06); }
  else if (type === Q) { set(l.staff, -.25 * w + sin(t * 4) * .1); set(l.armL, -.9 * w + sin(t * 5) * .12, 0, -.2 * w); } else { set(l.staff, -.4 * w + sin(t * 4) * .08); set(l.armL, (side > 0 ? -.4 : -.9) * w); set(l.sack, sin(t * 6) * .06); }
}

// ---------- The towers: three bolts from the storm crystal, or three burning boulders ----------
function shot({ stage, world, sound, side, tip, aim, big, land }) {
  sound.play(side > 0 ? 'bolt' : 'fling', side); const d = tip.distanceTo(aim);
  return lob(world, stage, side > 0 ? 'stormbolt' : 'fireball', tip, aim, { sec: (side > 0 ? .13 : .24) + d * .028, arc: side > 0 ? .12 : 1.15, size: big ? 1.35 : 1, trail: side > 0 ? { size: .17, alpha: .65, rise: .05, life: .45, color: '#5fb4ff' } : { size: .24, alpha: .7, rise: .35, life: .8, color: '#ff8a3c', wide: .05 }, land: p => { sound.play('boom', side); world.burst(p.clone().setY(.1), side > 0 ? ARCANE : EMBER, big ? 80 : 34, big ? 1.35 : .85, 3); if (side > 0) world.arc?.(p, big ? 4 : 2); world.wave?.(p.clone().setY(.02), side > 0 ? '#7fc4ff' : '#ff8a3c', big ? 1.9 : 1.1); land?.(p); } });
}
export function broadside({ stage, world, sound, side, aim, last, mesh, land }) {
  const l = mesh.userData.limbs || {}, tip = mesh.position.clone().setY(side > 0 ? 1.25 : 1.5); if (side > 0) stage.tween(.25, t => set(l.barrel, 0, t * TAU, 0)); else stage.tween(.26, t => set(l.barrel, 1.25 * sin(Math.PI * t)));
  return shot({ stage, world, sound, side, tip, aim, big: last, land });
}

// ---------- While they wait ----------
const hump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * Math.PI), hold = (t, a, b, k = .12) => max(0, min(1, (t - a) / k, (b - t) / k)), soft = x => x * x * (3 - 2 * x), scan = t => sin(t * TAU) * .75;
const look = [2.6, (l, t) => { set(l.head, 0, scan(t)); return { yaw: scan(t) * .16 }; }];
export const ORC_RESTS = {
  [P]: [look,
    [2.1, (l, t, e, x) => { const hit = max(0, sin(t * Math.PI * 8 - 1.2)); set(l.staff, .15 * e - hit * .2 * e, 0, (.3 + hit * .4) * e); set(l.armL, x.side > 0 ? -.35 * e : -1.3 * e, .5 * e, hit * -.12 * e); if (hit > .93 && x.every('bang', .25)) x.say('bang', .3); return { squash: hit * .3 * e }; }], // sword on shield, fist on chest
    [1.9, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); set(l.staff, -.5 * w, 0, sin(t * 26) * .1 * w - .3 * w); if (l.staff) l.staff.position.y = l.staff.userData.home[1] + .1 * w; set(l.head, -.25 * w); set(l.armL, -.6 * w); if (t > .2 && x.now('cry')) x.say(x.side > 0 ? 'shout' : 'roar', .2); return { y: abs(sin(t * Math.PI * 4)) * .06 * e }; }], // weapons high
    [2.88, (l, t, e) => { const w = sin(t * Math.PI * 6) * e; set(l.legL, max(0, w) * -.9); set(l.legR, max(0, -w) * -.9); set(l.armL, w * .25); return { y: abs(w) * .035, roll: w * .05 }; }],
    [2.6, (l, t, e, x) => { if (x.side > 0) { set(l.head, .34 * e + sin(t * 9) * .03, .12); return { pitch: .05 * e, squash: sin(t * Math.PI * 4) * .25 * e }; } set(l.armL, -2.2 * e, 0, .55 * e + sin(t * 34) * .12 * e); set(l.head, .1 * e, 0, .2 * e); return { roll: -.05 * e }; }]], // one dozes, the other scratches his head
  [B]: [look,
    [2.6, (l, t, e, x) => { if (x.side > 0) { const w = soft(hold(t, .06, .9, .2)); set(l.armL, -.5 * w, .1 * w); set(l.staff, -.6 * w, 0, .35 * w); set(l.head, -.05 * w, -.25 * w); if (t > .7 && x.now('s')) x.sparkle(1.2); return { yaw: scan(t) * .25 }; } const f = max(0, sin(t * Math.PI * 3)) * e; set(l.armL, -2.3 * f, 0, sin(t * 40) * .3 * f); set(l.head, -.3 * f); if (f > .1 && x.every('p', .07)) { x.puff(.12, -.28, '#8b8390'); x.sparkle(.1); } if (f > .4 && x.every('r', .7)) x.say('fizz', .3); return { y: .22 * f, roll: sin(t * 30) * .06 * f }; }], // taking aim; or the rocket lights by itself
    [2.4, (l, t, e, x) => { if (x.side > 0) { set(l.staff, -.3 * e, sin(t * 12) * .25 * e, 0); set(l.head, .2 * e, .3 * e); return; } set(l.staff, -.6 * e + sin(t * 24) * .35 * e); set(l.head, .1 * e, sin(t * 12) * .3 * e); if (t > .3 && x.now('h')) x.say('giggle', .3); return { y: abs(sin(t * Math.PI * 6)) * .06 * e }; }]], // juggling a lit bomb
  [N]: [
    [2.6, (l, t, e, x) => { if (x.side > 0) { wings(l, e, sin(t * Math.PI * 8) * .35 * e); if (t > .2 && x.now('f')) x.say('flap', .3); return { y: (.08 + sin(t * Math.PI * 8) * .03) * e }; } const s = max(0, sin(t * Math.PI * 7)) * e; set(l.foreR, -.8 * s); set(l.neck, .3 * e); if (s > .9 && x.every('d', .3)) x.dust(.1, .3); return { pitch: .04 * e }; }], // stretching wings, pawing the ground
    [2.4, (l, t, e, x) => { set(l.neck, x.side > 0 ? -.35 * e : sin(t * Math.PI * 6) * .3 * e, sin(t * TAU) * .2); set(l.jaw, x.side > 0 ? .55 * hump(t, .3, .75) : 0); if (t > .35 && x.now('c')) { x.say(x.side > 0 ? 'screech' : 'snort', .3); x.breath(.8, .65); } }],
    [2.4, (l, t, e, x) => { set(l.neck, 0, scan(t) * .55); set(l.earL, 0, 0, -max(0, sin(t * 30)) * .5 * e); set(l.earR, 0, 0, max(0, sin(t * 30 + 1)) * .5 * e); if (x.side > 0) set(l.foreL, -.5 * hump(t, .3, .8)); }]],
  [R]: [
    [2.8, (l, t, e, x) => { if (x.side > 0) { set(l.barrel, 0, soft(t) * TAU * 1.5, 0); if (l.barrel) l.barrel.position.y = l.barrel.userData.home[1] + sin(t * TAU * 2) * .04 * e; if (x.every('z', .22)) x.sparkle(1.25); return { yaw: 0 }; } set(l.barrel, sin(t * 22) * .05 * e - .2 * hump(t, .1, .9)); if (x.every('s', .15)) x.smoke(1.45, 0); return { yaw: scan(t) * .2 }; }],
    [2, (l, t, e) => { const w = sin(t * Math.PI * 4) * e; set(l.wheels, w * .5); set(l.wheelsB, w * .5); return { fwd: w * .05, pitch: w * .02 }; }]],
  [K]: [look,
    [2.8, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); if (x.side > 0) { set(l.staff, -.3 * w, 0, -.2 * w); set(l.head, -.12 * w, .25 * w); if (t > .35 && x.now('z')) x.sparkle(1.7); return; } const h = max(0, sin(t * Math.PI * 6)) * e; if (l.staff) l.staff.position.y = l.staff.userData.home[1] + h * .1; set(l.head, .12 * w); if (h < .06 && t > .2 && x.every('bang', .5)) { x.say('bang', .5); x.dust(.05, .25); } }], // the sword raised; the axe butt hammered on the ground
    [2.4, (l, t, e, x) => { if (x.side > 0) { set(l.sack, sin(t * 10) * .09 * e); set(l.armL, -.6 * e, 0, .25 * e); return { yaw: scan(t) * .15 }; } const w = sin(t * 38) * e; set(l.head, -.2 * e); set(l.armL, w * .1); if (t > .1 && x.now('ha')) x.say('laugh', .35); return { squash: w * .35, pitch: -.06 * e, y: abs(w) * .015 }; }]],
  [Q]: [look,
    [2.6, (l, t, e, x) => { set(l.staff, -.2 * e, 0, sin(t * 9) * .08 * e); set(l.armL, -.9 * e, sin(t * 7) * .3 * e, -.2 * e); set(l.sack, .1 * e); if (x.every('m', .16)) { if (x.side > 0) x.sparkle(1.3); else x.puff(1.0, .3, '#7dff2e'); } return { y: (.12 + sin(t * TAU * 2) * .03) * e }; }], // floating off the ground
    [2.8, (l, t, e) => { set(l.staff, -.3 * e); return { yaw: sin(t * TAU) * .5, roll: sin(t * TAU * 2) * .035 * e }; }]],
};
