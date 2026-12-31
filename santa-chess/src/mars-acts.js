// How robots and aliens move, shoot, fight and pass the time. fight.js and rest.js call in here.
import * as THREE from 'three';
import { P, N, B, R, Q, K } from './engine.js';
import { joint } from './pieces.js';
import { lob } from './fight.js';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z), sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI;
const SPARKS = ['#ffffff', '#8fe8ff', '#35e0ff'], GOO = ['#a6ff3d', '#d6ff8a', '#ff4fd0'], SAND = ['#d9895a', '#b4532f', '#f0b080'], WARM = ['#fff6d0', '#ffd25a', '#ff8a2e'], MIND = ['#ff9be8', '#ffffff', '#8a4fd6'], DUST = '#c98058';
const kindOf = m => abs(m.userData.p), sideOf = m => Math.sign(m.userData.p), tint = side => side > 0 ? SPARKS : GOO, shot = side => side > 0 ? 'laserbolt' : 'raybolt', bang = side => side > 0 ? 'laser' : 'ray';
const set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); }, tool = (l, x = 0, y = 0, z = 0) => { set(l.staff, x, y, z); set(l.axe, x, y, z); };
const swing = (S, back, down) => lerp(back, down, clamp((S + .5) / 1.5, 0, 1)), ramp = (t, a, b, c, d) => clamp(min((t - a) / (b - a), (d - t) / (d - c)), 0, 1);
const walk = (l, w) => { set(l.legL, -w); set(l.legR, w); };

export const POSES = {
  [P](l, S, side) { if (side > 0) { tool(l, swing(S, .6, -1.5), 0, .1); set(l.armL, swing(S, -.9, .5), .2); set(l.head, S * .12, S * -.2); return { fwd: S * .2, yaw: S * .2, y: max(0, S) * .06 }; } tool(l, swing(S, -1.4, .7), swing(S, .3, -.3)); set(l.armL, swing(S, .5, -1.2), -.1); set(l.head, S * .15, 0, S * .12); set(l.tail, 0, S * .6); return { fwd: S * .2, yaw: -.1 + S * .25, pitch: S * .1 }; },
  [B](l, S, side) { set(l.staff, swing(S, -.85, .95), 0, swing(S, -.15, .25)); set(l.armL, swing(S, -.3, -1.4)); set(l.head, -max(0, -S) * .3 + max(0, S) * .25); return { fwd: S * .15, yaw: S * (side > 0 ? .5 : .2), y: max(0, -S) * .14 }; },
  [N](l, S) { const up = max(0, -S * 2); set(l.foreL, -1.1 * up); set(l.foreR, -.9 * up); set(l.neck, S * .25); set(l.sabre, swing(S, .35, 1.0), 0, -.06); set(l.tail, up * .4); return { fwd: S * .22, pitch: -up * .34, y: up * .07 }; },
  [K](l, S) { set(l.staff, swing(S, -.8, 1.4), swing(S, .15, -.2), swing(S, -.4, .5)); set(l.armL, S * -.6); set(l.sack, max(0, S) * .25); return { fwd: S * .15, yaw: S * .45, y: max(0, -S) * .1 }; },
  [Q](l, S, side) { set(l.staff, swing(S, -.9, 1.15), swing(S, .4, -.45)); set(l.armL, side > 0 ? swing(S, .1, -1.2) : S * -.8); if (side < 0) set(l.sack, 0, 0, 0); return { fwd: S * .12, yaw: S * .5, y: max(0, -S) * .16 }; },
  [R](l, S, side) { if (side > 0) { set(l.staff, swing(S, .5, -1.35)); set(l.armL, swing(-S, .5, -1.35)); set(l.head, 0, S * .35); set(l.eyes, 0, S * .35); walk(l, S * .25); return { fwd: S * .18, yaw: S * .3, pitch: S * .06 }; } set(l.legL, 0, 0, max(0, -S) * -.25); set(l.legR, 0, 0, max(0, -S) * .25); set(l.armL, swing(S, -.7, .5)); set(l.staff, swing(S, -.7, .5)); set(l.head, 0, sin(S * 5) * .4); return { fwd: S * .16, y: max(0, -S) * .16, pitch: S * .12 }; },
};
export function spark({ sound, world, stage, p, type, side, own }) {
  void stage; void own; sound.play({ [P]: side > 0 ? 'zap' : 'splat', [B]: side > 0 ? 'data' : 'mind', [N]: 'clash', [Q]: side > 0 ? 'data' : 'splat', [K]: 'clash', [R]: side > 0 ? 'clank' : 'ray' }[type], side); world.burst(p, type === B && side < 0 ? MIND : tint(side), 18, .55, 4);
}

// ---------- On the move ----------
export function flourish({ stage, world, sound, mesh, dir }) {
  const type = kindOf(mesh), side = sideOf(mesh), once = {}, at = (name, when, t, fn) => { if (t >= when && !once[name]) { once[name] = true; fn(); } }, here = (y, f = 0, a = 0) => mesh.position.clone().add(V(dir.x * f + dir.z * a, y, dir.z * f - dir.x * a));
  const ahead = (d, a = 0) => { const p = here(0, d, a).setY(.05); p.x = clamp(p.x, -4.6, 4.6); p.z = clamp(p.z, -4.6, 4.6); return p; }, shoot = (n, from, d, o = {}) => lob(world, stage, n, from, ahead(d, o.a || 0), { sec: .22, arc: .06, land: p => { sound.play('sizzle', side); world.burst(p, tint(side), 14, .5); world.puff(p, { size: .2, alpha: .4, rise: .5, life: 1, color: side > 0 ? '#b8a8a0' : '#8fb86a' }); }, ...o });
  return (u, t, l) => {
    if (!l || !mesh.userData.limbs) return;
    if (type === P) { // three quick shots on the way
      const aim = ramp(t, .06, .2, .66, .86), kick = max(0, sin((t - .3) * 28)) * (t > .28 && t < .64 ? 1 : 0); tool(l, (side > 0 ? -.55 : -.3) * aim - kick * .22, 0, 0); set(l.armL, -.6 * aim); if (side > 0) set(l.head, sin(t * 20) * .05, sin(t * 10) * .08); else set(l.tail, 0, sin(t * 16) * .5); at('v', .04, t, () => sound.play(side > 0 ? 'beep' : 'chirr', side));
      for (let i = 0; i < 3; i++) at('s' + i, .3 + i * .12, t, () => { sound.play(bang(side), side); world.burst(here(.7, .35, .16), tint(side), 4, .25, 1); shoot(shot(side), here(.72, .4, .14), 1.4 + i * .4, { a: (i - 1) * .22 }); });
    }
    if (type === B) {
      const w = ramp(t, .05, .22, .7, .95); set(l.armL, -1.1 * w, .15 * w); set(l.staff, -.4 * w); set(l.head, -.18 * w, side > 0 ? t * 6.283 * w : 0); at('c', .06, t, () => sound.play(side > 0 ? 'scan' : 'mind', side)); if (Math.random() < .5) world.burst(here(.3 + Math.random() * .9, sin(t * 20) * .4, cos(t * 20) * .4), side > 0 ? SPARKS : MIND, 1, .2, .6);
      at('go', .4, t, () => { sound.play(side > 0 ? 'data' : 'mind', side); for (let i = 0; i < 6; i++) stage.wait(i * .045).then(() => shoot(side > 0 ? 'databit' : 'mindring', here(1.1, .3), 1.2 + (i % 3) * .5, { a: (i - 2.5) * .24, arc: side > 0 ? .7 : .25, sec: .4 + i * .03, land: p => world.burst(p, side > 0 ? SPARKS : MIND, 12, .5, 3) })); });
    }
    if (type === N) {
      set(l.sabre, .92 * ramp(t, .1, .35, .8, .98)); set(l.tail, .3 * ramp(t, .1, .3, .7, .9), sin(t * 14) * .3); at('leap', .15, t, () => { sound.play(side > 0 ? 'servo' : 'snarl', side); world.burst(here(.05), SAND, 26, .8, 5); }); at('fire', .4, t, () => { for (let i = 0; i < 2; i++) stage.wait(i * .09).then(() => { sound.play(bang(side), side); shoot(side > 0 ? 'laserbolt' : 'glassbolt', here(1.1, .6, (i - .5) * .1), 2 + i * .4, { a: (i - .5) * .2 }); }); });
      if (t > .18 && t < .86 && Math.random() < .6) world.burst(here(.1, -.35), side > 0 ? SPARKS : SAND, 2, .3, 4); at('land', .86, t, () => { stage.jolt = max(stage.jolt, .35); sound.play('stomp', side); world.burst(here(.05), SAND, 34, .9, 5); });
    }
    if (type === R) {
      const w = ramp(t, .03, .14, .86, 1), s = sin(t * 19) * w; if (side > 0) { walk(l, s * .5); set(l.staff, -1.1 * ramp(t, .2, .34, .62, .8)); set(l.armL, -1.1 * ramp(t, .2, .34, .62, .8)); set(l.head, 0, s * .1); set(l.eyes, 0, s * .1); } else { set(l.legL, max(0, s) * -.35, 0, -max(0, s) * .3); set(l.legR, max(0, -s) * -.35, 0, max(0, -s) * .3); set(l.head, 0, s * .4); set(l.armL, -.3 * w); set(l.staff, -.3 * w); }
      for (let i = 0; i < 5; i++) at('w' + i, .06 + i * .17, t, () => { sound.play(side > 0 ? 'clank' : 'warble', side); stage.jolt = max(stage.jolt, .12); world.burst(here(.04, 0, (i % 2 - .5) * .5), SAND, 10, .5, 5); });
      at('beam', .4, t, () => { sound.play('heavy', side); for (let i = 0; i < 4; i++) stage.wait(i * .04).then(() => shoot(shot(side), here(side > 0 ? .85 : 1.15, .4, (i % 2 - .5) * .62), 1.8 + (i >> 1) * .6, { a: (i % 2 - .5) * .5, size: 1.4, land: p => { world.burst(p, [...tint(side), ...WARM], 22, .75, 3); } })); });
    }
    if (type === Q) {
      const w = ramp(t, .05, .24, .6, .9); set(l.armL, -.95 * w, .1 * w); set(l.staff, -.5 * w); if (side < 0) set(l.sack, 0, 0, sin(t * 60) * .035 * w); else set(l.sack, 0, 0, t * 2 * w); at('h', .05, t, () => sound.play(side > 0 ? 'chime' : 'buzz', side)); if (t > .12 && t < .88) for (let i = 0; i < 2; i++) { const a = t * 18 + i * PI; if (Math.random() < .7) world.burst(here(.3 + t * 1.1, cos(a) * .5, sin(a) * .5), side > 0 ? WARM : GOO, 1, .2, 1); }
      at('stars', .34, t, () => { for (let i = 0; i < 5; i++) shoot(side > 0 ? 'star' : 'spore', here(1.2, .2), .9 + i * .36, { a: (i - 2) * .32, arc: .9, sec: .48 + i * .05, land: p => { sound.play(side > 0 ? 'ting' : 'splat', side); world.burst(p, side > 0 ? WARM : GOO, 16, .6, 2.5); } }); });
    }
    if (type === K) { set(l.staff, -.55 * ramp(t, .05, .28, .7, .95)); set(l.armL, -.6 * ramp(t, .1, .3, .7, .95)); at('order', .34, t, () => world.command?.(side)); }
  };
}
export function ready(mesh, l, t) {
  const type = kindOf(mesh), side = sideOf(mesh), w = min(1, t * 5);
  if (type === P) { tool(l, -.45 * w + sin(t * 10) * .06 * w); set(l.armL, -.5 * w, sin(t * 10) * .1); if (side > 0) set(l.head, 0, sin(t * 4) * .12); else set(l.tail, 0, sin(t * 9) * .4); }
  else if (type === B) { set(l.armL, -.8 * w + sin(t * 4) * .08); set(l.head, -.1 * w, sin(t * 2) * .3); set(l.staff, -.2 * w); }
  else if (type === N) { set(l.foreR, max(0, sin(t * 9)) * -.5); set(l.sabre, .5 * w + sin(t * 5) * .06); set(l.neck, sin(t * 3) * .06); }
  else if (type === R) { set(l.armL, -.5 * w + sin(t * 5) * .05); set(l.staff, -.5 * w - sin(t * 5) * .05); set(l.head, 0, sin(t * 2.4) * .4 * w); set(l.eyes, 0, sin(t * 2.4) * .4 * w); }
  else if (type === Q) { set(l.armL, -.4 * w + sin(t * 6) * .08); set(l.staff, -.3 * w); if (side < 0) set(l.sack, 0, 0, sin(t * 50) * .03); } else { set(l.staff, -.35 * w + sin(t * 5) * .06); set(l.armL, -.3 * w); }
}

// ---------- The two castles fight from where they stand: the guns of the titan, the rays of the saucer ----------
export function broadside({ mesh, stage, world, sound, side, tip, aim, last, across, land }) {
  const l = joint(mesh); void tip; sound.play('heavy', side); stage.tween(.3, t => { const k = sin(t * PI); set(l.armL, side > 0 ? -1.2 - k * .2 : -.5 * k); set(l.staff, side > 0 ? -1.2 - k * .2 : -.5 * k); }, t => t); let end; const col = [...tint(side), ...(last ? WARM : [])];
  for (let i = 0; i < 2; i++) { const from = mesh.position.clone().setY(side > 0 ? .95 : 1.2).add(aim.clone().sub(mesh.position).setY(0).normalize().multiplyScalar(.45)).addScaledVector(across, (i - .5) * .66), to = aim.clone().addScaledVector(across, (i - .5) * (last ? .1 : .3)); world.burst(from, tint(side), 8, .4, 1); for (let j = 0; j < 4; j++) end = stage.wait(j * .03 + i * .015).then(() => lob(world, stage, shot(side), from, to, { sec: .08 + from.distanceTo(to) * .018, arc: 0, size: last ? 1.8 : 1.4, land: p => { world.burst(p.clone().setY(.12), col, last ? 16 : 9, last ? 1 : .6, 3); if (!i && j === 1) { sound.play(last ? 'boom' : 'sizzle', side); land(p); } } })); }
  return end;
}

// ---------- While they wait ----------
const hump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * PI), hold = (t, a, b, k = .12) => max(0, min(1, (t - a) / k, (b - t) / k)), soft = x => x * x * (3 - 2 * x), scan = t => sin(t * PI * 2) * .75, jerk = x => Math.round(x * 4) / 4;
const look = [2.6, (l, t, e, x) => { const y = x.side > 0 ? lerp(scan(t), jerk(scan(t) / .75) * .75, .7) : scan(t); set(l.head, 0, y); set(l.eyes, 0, y); if (t > .3 && x.now('b')) x.say(x.side > 0 ? 'beep' : 'chirr', .25); return { yaw: y * .16 }; }];
export const MARS_RESTS = {
  [P]: [look,
    [2.9, (l, t, e, x) => { if (x.side > 0) { const w = t * PI * 8, s = sin(w) * e; set(l.armL, -1.4 * e, 0, s * .5); tool(l, -1.4 * e, 0, s * .5); set(l.head, 0, 0, s * .16); walk(l, s * .3); if (x.every('b', .24)) x.say('beep', .12); return { y: abs(s) * .08, yaw: sin(t * PI * 4) * .5 * e }; } const s = sin(t * PI * 6) * e; set(l.head, 0, 0, s * .35); set(l.armL, -1.2 * e, s * .3); set(l.tail, 0, s * .8); return { roll: s * .06, y: abs(s) * .04 }; }], // the robot dance; the wobble
    [2.4, (l, t, e, x) => { const w = soft(hold(t, .1, .9)); if (x.side > 0) { set(l.head, 0, soft(hold(t, .1, .9, .4)) * PI * 2); if (t > .2 && x.now('s')) x.say('servo', .15); return { y: .03 * w }; } tool(l, -1.1 * w); set(l.armL, -1.3 * w); set(l.head, -.3 * w); if (t > .4 && x.now('s')) { x.sparkle(1.3); x.say('ray', .12); } return { y: .05 * w }; }], // his head goes all the way round; he shoots at the moon
    [2.2, (l, t, e, x) => { const w = hump(t, .1, .9); if (x.side > 0) { set(l.head, .2 * w); return { squash: .9 * w }; } set(l.legL, max(0, sin(t * PI * 8)) * -.7 * e); set(l.legR, max(0, -sin(t * PI * 8)) * -.7 * e); return { y: abs(sin(t * PI * 8)) * .05 * e, yaw: t * PI * 2 }; }]],
  [B]: [look,
    [3.2, (l, t, e, x) => { const w = soft(hold(t, .08, .9)); set(l.armL, -1.2 * w, sin(t * 7) * .2 * w); set(l.head, -.2 * w); if (t > .2 && x.every('s', .3)) x.sparkle(1.3); if (t > .1 && x.now('c')) x.say(x.side > 0 ? 'scan' : 'mind', .25); return { y: (.12 + .03 * sin(t * 16)) * w }; }],
    [2.8, (l, t, e, x) => { const w = sin(t * PI * 4) * e; set(l.staff, w * .2, 0, w * .12); set(l.head, 0, w * .5, w * .15); void x; return { y: abs(w) * .06, yaw: sin(t * PI * 2) * .3 }; }]],
  [N]: [
    [2.4, (l, t, e, x) => { const s = max(0, sin(t * PI * 7)) * e; set(l.foreR, -.6 * s); set(l.neck, .2 * e + s * .08); if (s > .9 && x.now('dust')) x.dust(.12, .3); return { roll: .015 * e }; }],
    [2.4, (l, t, e, x) => { set(l.neck, sin(t * PI * 6) * .2 * e, sin(t * PI * 2) * .2); set(l.tail, sin(t * PI * 6) * .3 * e); if (t > .5 && x.now('snort')) x.breath(.8, .6); if (t > .3 && x.now('b')) x.say(x.side > 0 ? 'servo' : 'snarl', .2); }],
    [2.2, (l, t, e, x) => { const up = hump(t, .2, .8), w = soft(hold(t, .05, .9)); set(l.foreL, -1.0 * up); set(l.foreR, -.8 * up); set(l.sabre, .25 * w); void x; return { pitch: -.32 * up, y: .06 * up }; }]],
  [R]: [
    [3.6, (l, t, e, x) => { const y = scan(t) * 1.2; set(l.head, 0, y * e); set(l.eyes, 0, y * e); if (x.side > 0) { set(l.armL, -.9 * soft(hold(t, .2, .8))); set(l.staff, -.9 * soft(hold(t, .2, .8))); } else { set(l.armL, sin(t * 9) * .25 * e); set(l.staff, sin(t * 9 + 1) * .25 * e); } if (t > .15 && x.now('g')) x.say(x.side > 0 ? 'servo' : 'warble', .3); if (x.side > 0 && t > .5 && x.now('p')) x.puff(1.2, -.25, '#cfd6de'); return { yaw: y * .1 }; }],
    [3, (l, t, e, x) => { const w = sin(t * PI * 4) * e; if (x.side > 0) { walk(l, w * .35); return { roll: w * .04, y: abs(w) * .03 }; } set(l.legL, 0, 0, -.14 * e - w * .1); set(l.legR, 0, 0, .14 * e - w * .1); return { squash: .5 * e, y: w * .03 }; }]],
  [K]: [look,
    [2.8, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); set(l.staff, -.3 * w, 0, sin(t * 10) * .1 * w); set(l.armL, -.6 * w); set(l.head, -.15 * w, scan(t) * .3); if (t > .3 && x.now('z')) { x.sparkle(1.6); x.say(x.side > 0 ? 'zap' : 'mind', .25); } return { y: .02 * w }; }],
    [2.4, (l, t, e, x) => { const a = t * PI * 4; set(l.staff, sin(a) * .7 * e, 0, cos(a) * .4 * e); set(l.sack, .1 * e + sin(t * 9) * .05 * e); void x; return { yaw: sin(a) * .2 * e }; }]],
  [Q]: [look,
    [2.8, (l, t, e, x) => { const w = soft(hold(t, .05, .9)); set(l.armL, -.7 * w, sin(t * 9) * .12 * w); set(l.head, .12 * w, -.4 * w); if (x.side < 0) set(l.sack, 0, 0, sin(t * 70) * .03 * w); if (t > .4 && x.now('z')) { x.sparkle(1.1); x.say(x.side > 0 ? 'chime' : 'buzz', .2); } return { y: (x.side < 0 ? .16 : .05) * w }; }], // the hive queen tries her wings
    [2.4, (l, t) => { const w = hump(t, .1, .9); set(l.head, .2 * w); set(l.staff, -.2 * w); return { yaw: sin(t * PI * 2) * .5 }; }]],
};
void DUST;
