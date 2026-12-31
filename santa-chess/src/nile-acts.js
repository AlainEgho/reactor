// How the figures of the Nile move, throw, fight and pass the time. fight.js and rest.js call in here.
import * as THREE from 'three';
import { P, N, B, R, Q, K } from './engine.js';
import { joint } from './pieces.js';
import { lob } from './fight.js';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z), sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI;
const STEEL = ['#ffffff', '#ffe9a8', '#ffc45a'], SAND = ['#e0bd84', '#c79c5e', '#f0d49c'], FIRE = ['#fff2c0', '#ffb347', '#ff7a2a'], SUN = ['#fff6d0', '#ffd25a', '#ffab2e'], NILE = ['#5ff0e6', '#ffffff', '#ffd45a'], ROSE = ['#ff5a66', '#ffffff', '#ffd45a'], DUST = '#d8bd92';
const kindOf = m => abs(m.userData.p), sideOf = m => Math.sign(m.userData.p);
const set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); }, tool = (l, x = 0, y = 0, z = 0) => { set(l.staff, x, y, z); set(l.axe, x, y, z); };
const swing = (S, back, down) => lerp(back, down, clamp((S + .5) / 1.5, 0, 1)), ramp = (t, a, b, c, d) => clamp(min((t - a) / (b - a), (d - t) / (d - c)), 0, 1);
// The sphinx turns its head, and the light behind its eyes comes forward.
const gaze = (l, w, y = 0, x = 0) => { set(l.head, x, y); if (l.eyes) { set(l.eyes, x, y); const h = l.eyes.userData.home; l.eyes.position.set(h[0] + sin(y) * .078 * w, h[1], h[2] + cos(y) * .078 * w); } };
const crossbow = (l, w) => { set(l.bowL, 0, .75 * w); set(l.bowR, 0, -.75 * w); if (l.bolt) l.bolt.visible = w < .05; if (l.cord) l.cord.visible = w < .5; };

export const POSES = {
  [P](l, S, side) { if (side > 0) { tool(l, swing(S, .95, 1.5), 0, .1); set(l.armL, swing(S, -.7, -1.0), .2); set(l.head, .1); return { fwd: S * .2, yaw: -.12 + S * .1, pitch: S * .1 }; } tool(l, swing(S, .8, 1.5), 0, .06); set(l.armL, swing(S, -.35, -1.15), .1); return { fwd: S * .19, yaw: -.1 + S * .2, pitch: S * .07 }; },
  [B](l, S, side) { if (side > 0) { set(l.armL, swing(S, -.4, -1.5)); set(l.staff, swing(S, -.75, .9), 0, swing(S, -.1, .2)); set(l.head, -max(0, -S) * .4 + max(0, S) * .35); return { fwd: S * .13, yaw: S * .2, y: max(0, -S) * .09 }; } set(l.staff, swing(S, -.65, 1.2), 0, swing(S, -.15, .25)); set(l.armL, swing(S, -.2, -1.0), .2); set(l.sack, max(0, S) * .3); return { fwd: S * .15, yaw: S * .25, pitch: S * .08 }; },
  [N](l, S, side) { const up = max(0, -S * 2); set(l.foreL, -1.1 * up); set(l.foreR, -.9 * up); set(l.neck, S * .2); if (side > 0) { set(l.sabre, 0, -.5 * up, .3 * up); set(l.armL, -.1 * up); if (l.wheels) l.wheels.rotation.x = S * 1.6; return { fwd: S * .22, pitch: -up * .2, y: up * .05 }; } set(l.sabre, swing(S, .45, 1.0), 0, -.06); return { fwd: S * .22, pitch: -up * .34, y: up * .07 }; },
  [K](l, S, side) { set(l.staff, swing(S, -.8, 1.4), swing(S, .15, -.2), swing(S, -.4, .5)); set(l.armL, side > 0 ? S * -.6 : S * -.4); set(l.sack, max(0, S) * .25); return { fwd: S * .15, yaw: S * .45, y: max(0, -S) * .1 }; },
  [Q](l, S, side) { set(l.staff, swing(S, -.85, 1.15), swing(S, .4, -.45)); set(l.armL, side > 0 ? swing(S, .1, -1.1) : S * -.7); return { fwd: S * .12, yaw: S * .5, y: max(0, -S) * .06 }; },
  [R](l, S, side) { if (side > 0) { gaze(l, 1, 0, -max(0, -S) * .3 + max(0, S) * .25); set(l.staff, swing(S, -1.1, .12)); set(l.armL, swing(-S, -1.1, .12)); return { fwd: S * .15, pitch: -max(0, -S) * .22 + max(0, S) * .1, y: max(0, -S) * .07 }; } if (l.ram) l.ram.position.z = l.ram.userData.home[2] + S * .17; if (l.wheels) l.wheels.rotation.x = l.wheelsB.rotation.x = S * 1.2; return { fwd: S * .15, pitch: S * .04 }; },
};
export function spark({ sound, world, stage, p, type, side, own }) {
  void stage; void own; sound.play({ [P]: 'stab', [B]: side > 0 ? 'scarab' : 'chop', [N]: side > 0 ? 'bow' : 'lance', [Q]: side > 0 ? 'hiss' : 'blade', [K]: 'clang', [R]: side > 0 ? 'beam' : 'thud' }[type], side);
  world.burst(p, side > 0 ? { [B]: NILE, [R]: SUN, [Q]: NILE }[type] || STEEL : type === R ? SAND : STEEL, 16, .55, 4);
}

// ---------- On the move ----------
export function flourish({ stage, world, sound, mesh, dir }) {
  const type = kindOf(mesh), side = sideOf(mesh), once = {}, at = (name, when, t, fn) => { if (t >= when && !once[name]) { once[name] = true; fn(); } }, here = (y, f = 0, a = 0) => mesh.position.clone().add(V(dir.x * f + dir.z * a, y, dir.z * f - dir.x * a));
  const ahead = (d, a = 0) => { const p = here(0, d, a).setY(.05); p.x = clamp(p.x, -4.6, 4.6); p.z = clamp(p.z, -4.6, 4.6); return p; }, shoot = (n, from, d, o = {}) => lob(world, stage, n, from, ahead(d, o.a || 0), { sec: .34, arc: .5, land: p => { sound.play('thud', side); world.burst(p, SAND, 10, .45); }, ...o });
  return (u, t, l) => {
    if (!l || !mesh.userData.limbs) return;
    if (type === P) { // each throws his spear, and has another in his hand when he gets there
      tool(l, t < .4 ? 1.0 * ramp(t, .04, .22, .3, .4) : .9 * ramp(t, .4, .46, .55, .8)); if (l.staff && t < .42) l.staff.rotation.x = -1.5 * ramp(t, .04, .24, .34, .42); set(l.armL, (side > 0 ? -.45 : -.7) * ramp(t, .05, .2, .75, .95)); if (side < 0) at('beat', .1, t, () => sound.play('shield', side)); else at('cry', .12, t, () => sound.play('hai', side));
      at('throw', .38, t, () => { sound.play('throw', side); if (l.axe) l.axe.visible = false; shoot(side > 0 ? 'nilespear' : 'pilum', here(1.0, .25, .15), 1.6, { sec: .26, arc: .3 }); }); at('back', .84, t, () => { if (l.axe) l.axe.visible = true; if (side < 0) sound.play('shield', side); });
    }
    if (type === B) {
      const w = ramp(t, .05, .22, .7, .95); if (side > 0) { set(l.armL, -1.25 * w, .15 * w); set(l.staff, -.4 * w); set(l.head, -.18 * w); if (Math.random() < .35) world.burst(here(1.0, .3, -.25), NILE, 1, .3, 1.5); at('chant', .06, t, () => sound.play('spell', side)); at('go', .4, t, () => { sound.play('scarab', side); for (let i = 0; i < 6; i++) stage.wait(i * .04).then(() => shoot('scarab', here(1.0, .3, -.25), 1.3 + (i % 3) * .5, { a: (i - 2.5) * .26, arc: .55 + (i % 2) * .3, sec: .4 + i * .03, land: p => world.burst(p, NILE, 12, .5, 3) })); }); }
      else { set(l.staff, -.3 * w); if (l.staff) l.staff.position.y = l.staff.userData.home[1] + .12 * w; set(l.armL, -.6 * w); at('horn', .08, t, () => sound.play('trumpet', side)); at('eagle', .34, t, () => { sound.play('falcon', side); const a = here(1.7, .1, .25), top = here(2.6, 1.6, 0); lob(world, stage, 'goldeagle', a, top, { sec: .6, arc: -.7 }).then(() => { world.burst(top, SUN, 26, .8, 2); }); }); at('w', .5, t, () => world.burst(here(1.5), SUN, 18, .7, 3)); }
    }
    if (type === N) {
      if (side > 0) { if (l.wheels) l.wheels.rotation.x = t * 17; const pull = ramp(t, .1, .32, .4, .43); set(l.sabre, 0, -.55 * pull, .35 * pull); set(l.head, 0, -.15 * pull); at('bow', .42, t, () => { sound.play('bow', side); for (let i = 0; i < 3; i++) stage.wait(i * .06).then(() => shoot('goldarrow', here(1.0, .35), 1.6 + i * .45, { arc: .5, sec: .34, a: (i - 1) * .24 })); }); }
      else set(l.sabre, .92 * ramp(t, .1, .35, .8, .98));
      at('leap', .15, t, () => { sound.play('hoofs', side); world.burst(here(.05), SAND, 28, .8, 5); }); if (t > .18 && t < .86 && Math.random() < .6) world.burst(here(.08, -.4), SAND, 2, .3, 4); at('land', .86, t, () => { stage.jolt = max(stage.jolt, .35); sound.play('stomp', side); world.burst(here(.05), SAND, 36, .9, 5); });
    }
    if (type === R) {
      if (side > 0) { const w = ramp(t, .03, .16, .84, 1); gaze(l, w, 0, -.14 * w); set(l.staff, -max(0, sin(t * 19)) * .5 * w); set(l.armL, -max(0, -sin(t * 19)) * .5 * w); set(l.tail, 0, sin(t * 14) * .5 * w); if (Math.random() < .6) world.puff(here(.12, -.35, (Math.random() - .5) * .6), { size: .22, alpha: .42, rise: .3, life: 1, color: DUST, wide: .2 }); at('grind', .02, t, () => sound.play('grind', side)); at('beam', .36, t, () => { sound.play('beam', side); for (let i = 0; i < 4; i++) shoot('sunbolt', here(1.15, .3, (i % 2 - .5) * .1), 1.7 + (i >> 1) * .55, { a: (i % 2 - .5) * .3, arc: .1, sec: .2 + i * .03, land: p => { world.burst(p, SUN, 20, .7, 3); } }); }); }
      else { const k = t < .32 ? 0 : t < .37 ? (t - .32) * 20 : max(0, 1 - (t - .6) / .3); crossbow(l, min(1, k)); if (l.crank) l.crank.rotation.x = -t * 11; if (l.ram) l.ram.position.z = l.ram.userData.home[2] + sin(t * 20) * .05; at('creak', .02, t, () => sound.play('creak', side)); at('loose', .33, t, () => { sound.play('fling', side); shoot('ballbolt', here(1.3, .3), 3, { arc: .5, sec: .34, land: p => { sound.play('thud', side); world.burst(p, SAND, 34, .85, 4); stage.jolt = max(stage.jolt, .3); } }); }); }
    }
    if (type === Q) {
      const w = ramp(t, .05, .24, .6, .9); set(l.armL, (side > 0 ? -.9 : -1.1) * w, .1 * w); set(l.staff, -.5 * w); set(l.sack, .08 * w + sin(t * 12) * .05 * w);
      if (side > 0) { at('h', .05, t, () => sound.play('harp', side)); if (t > .15 && t < .85) for (let i = 0; i < 2; i++) { const a = t * 18 + i * PI; if (Math.random() < .7) world.burst(here(.3 + t * 1.1, cos(a) * .5, sin(a) * .5), NILE, 1, .2, 1); } at('petals', .34, t, () => { for (let i = 0; i < 5; i++) shoot('lotus', here(1.2, .2), .9 + i * .36, { a: (i - 2) * .32, arc: .9, sec: .48 + i * .05, land: p => world.burst(p, NILE, 14, .55, 2.5) }); }); at('snake', .4, t, () => sound.play('hiss', side)); }
      else { at('h', .05, t, () => sound.play('lyre', side)); at('rose', .32, t, () => { for (let i = 0; i < 5; i++) shoot(i % 2 ? 'rose' : 'wreath', here(1.1, .2), .9 + i * .36, { a: (i - 2) * .32, arc: .9, sec: .48 + i * .05, land: p => world.burst(p, i % 2 ? ROSE : SUN, 12, .5, 3) }); }); }
    }
    if (type === K) { set(l.staff, -.55 * ramp(t, .05, .28, .7, .95)); set(l.armL, -.6 * ramp(t, .1, .3, .7, .95)); at('order', .34, t, () => world.command?.(side)); }
  };
}
export function ready(mesh, l, t) {
  const type = kindOf(mesh), side = sideOf(mesh), w = min(1, t * 5);
  if (type === P) { if (side > 0) tool(l, -.5 * w + sin(t * 10) * .12 * w); else { tool(l, .35 * w + sin(t * 9) * .08 * w); } set(l.armL, (side > 0 ? -.5 : -.7) * w, sin(t * 10) * .1); }
  else if (type === B) { if (side > 0) { set(l.armL, -.9 * w + sin(t * 4) * .08); set(l.head, -.1 * w, sin(t * 2) * .2); } else { if (l.staff) l.staff.position.y = l.staff.userData.home[1] + (.06 + sin(t * 6) * .04) * w; set(l.armL, -.4 * w); } }
  else if (type === N) { set(l.foreR, max(0, sin(t * 9)) * -.5); if (side > 0) set(l.sabre, 0, (-.35 - sin(t * 4) * .1) * w, .25 * w); else set(l.sabre, .5 * w + sin(t * 5) * .06); }
  else if (type === R) { if (side > 0) { gaze(l, w, sin(t * 1.6) * .3, -.1 * w); set(l.tail, 0, sin(t * 6) * .5 * w); } else { if (l.crank) l.crank.rotation.x = -t * 4; if (l.ram) l.ram.position.z = l.ram.userData.home[2] + sin(t * 7) * .05; } }
  else if (type === Q) { set(l.armL, -.4 * w + sin(t * 6) * .08); set(l.staff, -.3 * w); } else { set(l.staff, -.35 * w + sin(t * 5) * .06); set(l.armL, -.3 * w); }
}

// ---------- The two castles fight from where they stand: sunlight from the eyes of the sphinx, bolts from the tower ----------
export function broadside({ mesh, stage, world, sound, side, tip, aim, last, across, land }) {
  const l = joint(mesh);
  if (side > 0) { sound.play('beam', side); stage.tween(.3, t => gaze(l, 1, 0, -.12 * sin(t * PI)), t => t); let end; for (let i = 0; i < 2; i++) { const from = mesh.position.clone().setY(1.12).add(aim.clone().sub(mesh.position).setY(0).normalize().multiplyScalar(.35)).addScaledVector(across, (i - .5) * .12), to = aim.clone().addScaledVector(across, (i - .5) * (last ? .1 : .3)); for (let j = 0; j < 4; j++) end = stage.wait(j * .025).then(() => lob(world, stage, 'sunbolt', from, to, { sec: .08 + from.distanceTo(to) * .018, arc: 0, size: last ? 1.3 : 1, land: p => { world.burst(p.clone().setY(.12), last ? [...SUN, ...FIRE] : SUN, last ? 16 : 8, last ? 1 : .6, 3); if (!i && j === 1) { sound.play(last ? 'blaze' : 'thud', side); land(p); } } })); } void tip; return end; }
  const from = mesh.position.clone().setY(1.45).add(aim.clone().sub(mesh.position).setY(0).normalize().multiplyScalar(.3)); sound.play('fling', side); stage.tween(.24, t => crossbow(l, t < .2 ? t * 5 : 1 - (t - .2) / .8), t => t);
  return stage.wait(.03).then(() => lob(world, stage, 'ballbolt', from, aim, { sec: .1 + from.distanceTo(aim) * .022, arc: .35, size: 1.15, land: p => { world.burst(p.clone().setY(.1), last ? [...STEEL, ...SAND] : SAND, last ? 50 : 24, last ? 1.1 : .7, 4); sound.play(last ? 'stab' : 'thud', side); land(p); } }));
}

// ---------- While they wait ----------
const hump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * PI), hold = (t, a, b, k = .12) => max(0, min(1, (t - a) / k, (b - t) / k)), soft = x => x * x * (3 - 2 * x), scan = t => sin(t * PI * 2) * .75;
const look = [2.6, (l, t) => { set(l.head, 0, scan(t)); return { yaw: scan(t) * .16 }; }];
export const NILE_RESTS = {
  [P]: [look,
    [2.1, (l, t, e, x) => { const b = max(0, sin(t * PI * 8 - 1.2)); tool(l, (.12 - b * .2) * e, 0, (.3 + b * .3) * e); set(l.armL, -.3 * e, .55 * e, b * -.15 * e); if (b > .93 && x.every('bang', .25)) x.say('bang', .3); return { squash: b * .3 * e }; }], // weapon on shield
    [1.9, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); tool(l, -.35 * w, 0, sin(t * 26) * .1 * w); for (const q of [l.staff, l.axe]) if (q) q.position.y = q.userData.home[1] + .13 * w; set(l.head, -.22 * w); set(l.armL, -.6 * w); if (t > .2 && x.now('cry')) x.say('shout', .13); return { y: abs(sin(t * PI * 4)) * .05 * e }; }],
    [2.6, (l, t, e, x) => { if (x.side > 0) { const w = sin(t * PI * 6) * e; set(l.armL, -1.3 * e, w * .5); set(l.staff, -.3 * e, 0, w * .12); set(l.head, 0, w * .35); return { yaw: w * .25, y: abs(w) * .03 }; } const w = soft(hold(t, .08, .9)); set(l.armL, -1.5 * w); set(l.head, .15 * w); return { pitch: .06 * w, squash: .5 * w }; }], // a step from a tomb painting; or the shield over his head, as in a tortoise
    [2.88, (l, t, e) => { const w = sin(t * PI * 6) * e; set(l.legL, max(0, w) * -.9); set(l.legR, max(0, -w) * -.9); set(l.armL, w * .25); return { y: abs(w) * .035, roll: w * .04 }; }]],
  [B]: [look,
    [3.2, (l, t, e, x) => { const w = soft(hold(t, .08, .9)); if (x.side > 0) { set(l.armL, -1.35 * w, sin(t * 7) * .2 * w); set(l.head, -.25 * w); if (t > .2 && x.every('s', .3)) x.sparkle(1.25); if (t > .1 && x.now('c')) x.say('spell', .3); return { y: .04 * w }; } if (l.staff) l.staff.position.y = l.staff.userData.home[1] + (.1 + .05 * abs(sin(t * PI * 5))) * w; set(l.armL, -.5 * w); set(l.head, -.15 * w); if (t > .2 && x.now('c')) x.say('shout', .13); if (t > .4 && x.now('g')) x.sparkle(1.6); return {}; }],
    [2.4, (l, t, e, x) => { const w = sin(t * PI * 4) * e; if (x.side > 0) { set(l.head, .1 * e, w * .7, w * .2); set(l.staff, 0, 0, w * .06); return { yaw: w * .2 }; } set(l.legL, max(0, w) * -.6); set(l.legR, max(0, -w) * -.6); set(l.sack, .1 * e); return { y: abs(w) * .04 }; }]], // the jackal listens
  [N]: [
    [2.4, (l, t, e, x) => { const s = max(0, sin(t * PI * 7)) * e; set(l.foreR, -.6 * s); set(l.neck, .2 * e + s * .08); if (s > .9 && x.now('dust')) x.dust(.12, .3); return { roll: .015 * e }; }],
    [2.4, (l, t, e, x) => { set(l.neck, sin(t * PI * 6) * .2 * e, sin(t * PI * 2) * .1); if (t > .5 && x.now('snort')) x.breath(.8, .6); }],
    [2.2, (l, t, e, x) => { const up = hump(t, .2, .8), w = soft(hold(t, .05, .9)); set(l.foreL, -1.0 * up); set(l.foreR, -.8 * up); if (x.side > 0) { set(l.sabre, 0, -.4 * w, .3 * w); if (l.wheels) l.wheels.rotation.x = -up * .5; } else set(l.sabre, .25 * w); return { pitch: (x.side > 0 ? -.18 : -.32) * up, y: .06 * up }; }],
    [2.6, (l, t, e) => { set(l.head, 0, scan(t)); set(l.neck, 0, scan(t) * .25); if (l.wheels) l.wheels.rotation.x = sin(t * PI * 4) * .4 * e; return { fwd: sin(t * PI * 4) * .035 * e }; }]],
  [R]: [
    [4.2, (l, t, e, x) => { if (x.side > 0) { const w = soft(hold(t, .12, .9, .2)); gaze(l, w, scan(t) * .8 * w, -.12 * w); set(l.tail, 0, sin(t * 16) * .5 * w); if (t > .12 && x.now('g')) x.say('grind', .3); if (t > .2 && x.every('d', .3)) x.puff(.25, .02, DUST); return {}; } if (l.crank) l.crank.rotation.x = -t * 9; if (t > .1 && x.now('c')) x.say('creak', .4); return { roll: sin(t * 9) * .006 * e }; }], // it opens its eyes and looks about; or the crossbow is wound up
    [3, (l, t, e, x) => { if (x.side > 0) { const w = sin(t * PI * 4) * e; set(l.staff, max(0, w) * -.7); set(l.armL, max(0, -w) * -.7); gaze(l, 0, 0, .1 * e); return { squash: abs(w) * .15 }; } const w = sin(t * PI * 6) * e; if (l.ram) l.ram.position.z = l.ram.userData.home[2] + w * .1; if (l.wheels) l.wheels.rotation.x = l.wheelsB.rotation.x = w * .15; return {}; }]],
  [K]: [look,
    [2.8, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); if (x.side > 0) { set(l.staff, -.3 * w, 0, sin(t * 10) * .1 * w); set(l.armL, -.4 * w); set(l.head, -.15 * w, scan(t) * .3); if (t > .3 && x.now('z')) x.sparkle(1.6); return { y: .02 * w }; } if (l.staff) l.staff.position.y = l.staff.userData.home[1] + .12 * w; set(l.staff, -.25 * w, 0, sin(t * 16) * .08 * w); set(l.head, -.18 * w); if (t > .22 && x.now('c')) x.say('shout', .2); return {}; }],
    [2.4, (l, t, e, x) => { const a = t * PI * 4; set(l.staff, sin(a) * .7 * e, 0, cos(a) * .4 * e); set(l.sack, .1 * e + sin(t * 9) * .05 * e); void x; return { yaw: sin(a) * .2 * e }; }]],
  [Q]: [look,
    [2.8, (l, t, e, x) => { const w = soft(hold(t, .05, .9)); if (x.side > 0) { set(l.armL, -.55 * w, sin(t * 9) * .15 * w); set(l.head, .06 * w, -.45 * w); if (t > .3 && x.now('f')) x.say('hiss', .3); return { roll: sin(t * PI * 4) * .02 * e }; } set(l.armL, -.7 * w); set(l.head, .15 * w, -.35 * w); if (t > .5 && x.now('z')) x.sparkle(1.1); return {}; }], // she talks to her snake; or turns her laurel in the light
    [2.4, (l, t, e, x) => { const w = hump(t, .1, .9); if (x.side < 0) { set(l.head, .25 * w); return { squash: .8 * w, pitch: .06 * w }; } set(l.sack, .2 * w + sin(t * 14) * .06 * w); return { yaw: sin(t * PI * 2) * .5 }; }]],
};
