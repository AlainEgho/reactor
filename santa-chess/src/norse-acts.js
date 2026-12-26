// How the figures of Ragnarok move, throw, fight and pass the time. fight.js and rest.js call in here.
import * as THREE from 'three';
import { P, N, B, R, Q, K } from './engine.js';
import { lob } from './fight.js';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z), sin = Math.sin, abs = Math.abs, max = Math.max, min = Math.min;
export const GOLD = ['#fff6d8', '#ffd45a', '#ff9a2e'], GHOST = ['#eafff8', '#7dffe0', '#22c9a6'], SPRAY = ['#ffffff', '#cfeaf5', '#8cc4d8'], STEEL = ['#ffffff', '#ffe9a8', '#ffc45a'];
const kindOf = m => abs(m.userData.p), sideOf = m => Math.sign(m.userData.p);
const set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); }, tool = (l, x = 0, y = 0, z = 0) => { set(l.staff, x, y, z); set(l.axe, x, y, z); };
const wings = (l, open, flap = 0) => { set(l.wingL, 0, open * .45, -open * 1.05 + flap); set(l.wingR, 0, -open * .45, open * 1.05 - flap); };
const swing = (S, back, down) => lerp(back, down, clamp((S + .5) / 1.5, 0, 1));
const ramp = (t, a, b, c, d) => clamp(min((t - a) / (b - a), (d - t) / (d - c)), 0, 1);

// ---------- In a fight: S runs from -.5 (wound up) to 1 (hit) ----------
export const POSES = {
  [P](l, S, side) { tool(l, swing(S, -1.05, 1.3), 0, swing(S, -.15, .3)); set(l.armL, swing(S, -.75, -.2), swing(S, .1, -.35)); set(l.head, S * .15); set(l.sack, max(0, S) * .3); return { fwd: S * .16, yaw: S * .3, pitch: S * .1, y: max(0, -S) * (side > 0 ? .12 : .06) }; },
  [B](l, S, side) { if (side > 0) { wings(l, .75, sin(S * 5) * .35); set(l.staff, swing(S, .55, 1.45)); set(l.armL, -.4); return { fwd: S * .2, y: .14 + max(0, -S) * .2, pitch: S * .16 }; } set(l.staff, swing(S, -.7, .95)); set(l.armL, swing(S, -2.4, -1.1), 0, -.2); set(l.sack, -.25 * S); return { fwd: S * .1, y: .1, roll: sin(S * 3) * .06 }; },
  [N](l, S, side) { const up = max(0, -S * 2); if (side > 0) { set(l.foreL, -1.2 * up + max(0, S) * -.5); set(l.foreR, -.95 * up + max(0, S) * -.3); return { fwd: S * .14, pitch: -up * .42, y: up * .09 }; } set(l.jaw, S < 0 ? .75 : .6 - S * .65); set(l.neck, S < 0 ? S * .5 : S * .35, 0, S * .25); set(l.foreL, -.6 * up); set(l.foreR, -.6 * up); set(l.earL, -.7); set(l.earR, -.7); return { fwd: S * .27, pitch: S * .2, y: max(0, 1 - abs(S - .4) * 1.6) * .16 }; },
  [K](l, S, side) { if (side > 0) { set(l.staff, swing(S, .35, 1.42)); set(l.armL, S * -.5); } else { set(l.staff, swing(S, -.85, 1.5), 0, swing(S, -.3, .5)); set(l.armL, -1.2 + S * .3); } set(l.sack, max(0, S) * .16, 0, S * .06); return { fwd: S * .15, yaw: S * (side > 0 ? -.2 : .35) }; },
  [Q](l, S, side) { if (side > 0) { set(l.staff, swing(S, -.9, .45), swing(S, .5, -.7)); set(l.armL, S * -.9); return { fwd: S * .1, yaw: S * .7, y: max(0, -S) * .1 }; } set(l.staff, swing(S, -.75, 1.3), swing(S, .5, -.5)); set(l.armL, -.9 + S * .3); set(l.sack, max(0, S) * .14); return { fwd: S * .13, yaw: S * .5, y: .04 }; },
  [R](l, S) { set(l.oarL, 0, S * .5, S * .2); set(l.oarR, 0, -S * .5, S * -.2); return { fwd: S * .1, pitch: -S * .14, roll: S * .08 }; },
};
export function spark({ sound, world, stage, p, type, side, own }) {
  void stage; const magic = type === B || type === Q, kind = type === N ? (side > 0 ? 'kick' : 'bite') : magic ? 'magic' : type === P && !own ? 'shield' : 'clang'; sound.play(kind, side);
  world.burst(p, magic || type === N ? (side > 0 ? GOLD : GHOST) : STEEL, magic ? 24 : 16, magic ? .7 : .55, magic ? 2.5 : 4);
}

// ---------- On the move ----------
export function flourish({ stage, world, sound, mesh, dir }) {
  const type = kindOf(mesh), side = sideOf(mesh), once = {}, at = (name, when, t, fn) => { if (t >= when && !once[name]) { once[name] = true; fn(); } }, here = (y, f = 0) => mesh.position.clone().addScaledVector(dir, f).setY(mesh.position.y + y), hue = side > 0 ? GOLD : GHOST;
  const ahead = d => { const p = here(0, d).setY(.05); p.x = clamp(p.x, -4.3, 4.3); p.z = clamp(p.z, -4.3, 4.3); return p; };
  return (u, t, l) => {
    if (!l || !mesh.userData.limbs) return;
    if (type === P) { // the axe is thrown ahead, and is back in his hand when he gets there
      tool(l, t < .4 ? -1.25 * ramp(t, .04, .22, .3, .4) : .85 * ramp(t, .4, .46, .55, .8)); set(l.armL, -.45 * ramp(t, .05, .2, .75, .95));
      at('throw', .38, t, () => { sound.play('throw', side); if (l.axe) l.axe.visible = false; lob(world, stage, side > 0 ? 'axe' : 'ghostaxe', here(.85, .2), ahead(1.35), { sec: .24, arc: .35, land: p => { sound.play('chop', side); world.burst(p, [...STEEL, ...(side > 0 ? [] : GHOST)], 18, .55); } }); }); at('back', .84, t, () => { if (l.axe) l.axe.visible = true; });
    }
    if (type === B) { at('cast', .36, t, () => { sound.play('throw', side); lob(world, stage, side > 0 ? 'lightspear' : 'soul', here(1.15, .25), ahead(2), { sec: .36, arc: .25, size: 1, trail: { size: .13, alpha: .55, rise: .1, life: .6, color: side > 0 ? '#ffd98a' : '#2fe0b4' }, land: p => { sound.play('magic', side); world.burst(p, hue, 34, .9, 3); } }); }); if (Math.random() < .5) world.burst(here(.15), hue, 1, .2, 1); if (side < 0) { set(l.staff, .35 * sin(t * Math.PI)); set(l.armL, -1.2 * sin(t * Math.PI)); } }
    if (type === N) { at('leap', .15, t, () => { sound.play(side > 0 ? 'spark' : 'pounce', side); world.burst(here(.05), hue, 30, .8, 4); }); if (t > .2 && t < .84 && Math.random() < .8) world.burst(here(.1), hue, 2, .22, 1.5); at('land', .86, t, () => { stage.jolt = max(stage.jolt, .3); sound.play('stomp', side); world.burst(here(.05), hue, 36, .9, 4); }); if (side < 0) set(l.jaw, .7 * ramp(t, .1, .3, .7, .95)); }
    if (type === R) { if (Math.random() < .85) for (const s of [-1, 1]) world.burst(here(.08).add(V(dir.z * s * .26, 0, -dir.x * s * .26)), SPRAY, 1, .4, 6); at('fire', .3, t, () => { sound.play('bow', side); for (let i = 0; i < 3; i++) lob(world, stage, side > 0 ? 'firearrow' : 'ghostarrow', here(.7, .1).add(V((i - 1) * dir.z * .12, 0, (1 - i) * dir.x * .12)), ahead(1.6 + i * .5).add(V((i - 1) * dir.z * .3, 0, (1 - i) * dir.x * .3)), { sec: .4 + i * .05, arc: .8, trail: { size: .09, alpha: .5, rise: .2, life: .5, color: side > 0 ? '#ffb35a' : '#2fe0b4' }, land: p => { sound.play('thud', side); world.burst(p, hue, 14, .5, 2); } }); }); }
    if (type === Q) { set(l.staff, -1.1 * ramp(t, .05, .3, .6, .9)); set(l.armL, -1.0 * ramp(t, .1, .35, .6, .9)); at('a', .28, t, () => { sound.play('magic', side); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; world.burst(here(.25).add(V(Math.cos(a) * .5, 0, sin(a) * .5)), hue, 2, .5, -.6); } }); at('b', .66, t, () => world.burst(here(1.3), hue, 40, 1, 2)); }
    if (type === K) { if (side > 0) { set(l.staff, -.5 * ramp(t, .05, .3, .7, .95)); at('storm', .34, t, () => { sound.play('thunder', side); world.bolt?.(V((Math.random() < .5 ? -1 : 1) * 6.55, 1.4, 6.65)); }); } else { set(l.staff, -.7 * ramp(t, .05, .3, .7, .95)); set(l.armL, -1.5 * ramp(t, .1, .35, .65, .95)); at('fire', .3, t, () => { sound.play('magic', side); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; world.burst(here(.05).add(V(Math.cos(a) * .55, 0, sin(a) * .55)), GHOST, 3, .55, -.5); } }); } }
  };
}
export function ready(mesh, l, t) {
  const type = kindOf(mesh), side = sideOf(mesh), w = min(1, t * 5);
  if (type === P) { tool(l, -.35 * w + sin(t * 10) * .16 * w); set(l.armL, -.5 * w, sin(t * 10) * .12); } else if (type === B) { if (side > 0) wings(l, .9 * w, sin(t * 8) * .3); else { set(l.staff, sin(t * 5) * .2); set(l.armL, -1.6 * w); } }
  else if (type === N) { if (side > 0) set(l.foreR, max(0, sin(t * 9)) * -.5); else { set(l.jaw, .35 * w + sin(t * 8) * .12); set(l.earL, -.5 * w); set(l.earR, -.5 * w); } } else if (type === R) { set(l.oarL, 0, sin(t * 6) * .35, Math.cos(t * 6) * .18); set(l.oarR, 0, -sin(t * 6) * .35, -Math.cos(t * 6) * .18); }
  else if (type === Q) { set(l.staff, -.5 * w + sin(t * 5) * .15); set(l.armL, -.6 * w); } else { set(l.staff, -.3 * w); set(l.armL, (side > 0 ? -.3 : -1.1) * w + sin(t * 5) * .1); }
}

// ---------- A ship clears its decks: three flights of burning arrows, the last one on target ----------
export function broadside({ stage, world, sound, side, tip, aim, last, across, land }) {
  sound.play('bow', side); const hue = side > 0 ? GOLD : GHOST; let end; for (let i = 0; i < 4; i++) { const off = (i - 1.5) * .14; end = stage.wait(i * .025).then(() => lob(world, stage, side > 0 ? 'firearrow' : 'ghostarrow', tip.clone().addScaledVector(across, off), aim.clone().addScaledVector(across, off * (last ? 1 : 1.8)), { sec: .2 + tip.distanceTo(aim) * .025, arc: .75, trail: { size: .1, alpha: .5, rise: .2, life: .5, color: side > 0 ? '#ffb35a' : '#2fe0b4' }, land: p => { world.burst(p.clone().setY(.1), hue, last ? 22 : 9, last ? .95 : .5, 3); if (i === 1) { sound.play(last ? 'blaze' : 'thud', side); land(p); } } })); } return end;
}

// ---------- While they wait ----------
const hump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * Math.PI), hold = (t, a, b, k = .12) => max(0, min(1, (t - a) / k, (b - t) / k)), soft = x => x * x * (3 - 2 * x), scan = t => sin(t * Math.PI * 2) * .75;
const look = [2.6, (l, t) => { set(l.head, 0, scan(t)); return { yaw: scan(t) * .16 }; }];
export const RESTS = {
  [P]: [look,
    [2.1, (l, t, e, x) => { const b = sin(t * Math.PI * 8 - 1.2), hit = max(0, b); tool(l, .1 * e - hit * .25 * e, 0, (.35 + hit * .42) * e); set(l.armL, -.35 * e, .5 * e, hit * -.12 * e); if (hit > .93 && x.every('bang', .25)) { x.say('bang', .3); } return { squash: hit * .3 * e }; }], // axe on shield
    [1.9, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); tool(l, -2.5 * w, 0, sin(t * 26) * .12 * w - .2 * w); set(l.head, -.22 * w); set(l.armL, -.5 * w); if (t > .2 && x.now('cry')) x.say('shout', .16); return { y: abs(sin(t * Math.PI * 4)) * .05 * e }; }], // the axe held high
    [2.88, (l, t, e) => { const w = sin(t * Math.PI * 6) * e; set(l.legL, max(0, w) * -.9); set(l.legR, max(0, -w) * -.9); set(l.armL, w * .25); set(l.sack, .06 * e); return { y: abs(w) * .035, roll: w * .04 }; }],
    [2.8, (l, t, e, x) => { if (x.side > 0) { set(l.head, .3 * e + sin(t * 9) * .03, .12); return { pitch: .05 * e, squash: sin(t * Math.PI * 4) * .25 * e }; } if (l.head) { const w = soft(hold(t, .12, .85)); l.head.position.y = l.head.userData.home[1] + w * .16; set(l.head, 0, soft(clamp((t - .2) / .55, 0, 1)) * 6.283); } return { roll: sin(t * 20) * .02 * e }; }]], // one nods off; the other's head comes loose and goes all the way round
  [B]: [look,
    [2.6, (l, t, e, x) => { if (x.side > 0) { wings(l, e, sin(t * Math.PI * 8) * .3 * e); if (t > .3 && x.now('w')) x.say('wings', .3); return { y: (.1 + sin(t * Math.PI * 8) * .03) * e }; } set(l.armL, -2.3 * e, 0, sin(t * 9) * .3 * e); set(l.head, -.2 * e); if (x.every('g', .14)) x.puff(1.45, .1, '#2fe0b4'); return { y: .08 * e, yaw: sin(t * Math.PI * 2) * .4 }; }], // stretching her wings, or raising the dead
    [2.4, (l, t, e, x) => { set(l.staff, sin(t * Math.PI * 4) * .28 * e, sin(t * Math.PI * 4) * .3 * e); set(l.head, 0, -.35 * e); if (t > .5 && x.now('s')) x.sparkle(1.4); }]],
  [N]: [
    [2.4, (l, t, e, x) => { const s = max(0, sin(t * Math.PI * 7)) * e; set(l.foreR, -.6 * s); set(l.neck, .2 * e + s * .08); if (s > .9 && x.now('dust')) x.dust(.12, .3); return { roll: .02 * e }; }],
    [2.8, (l, t, e, x) => { if (x.side > 0) { set(l.neck, sin(t * Math.PI * 6) * .2 * e, sin(t * Math.PI * 2) * .15); if (t > .5 && x.now('snort')) x.breath(.95, .6); return; } const w = soft(hold(t, .08, .85, .16)); set(l.neck, -.72 * w); set(l.jaw, .3 * w + sin(t * 40) * .03 * w); set(l.earL, -.8 * w); set(l.earR, -.8 * w); if (t > .18 && x.now('howl')) { x.say('howl', .3); x.breath(1.1, .4); } return { pitch: -.12 * w }; }], // tossing its head, or howling at the moon
    [2.2, (l, t, e, x) => { const up = hump(t, .2, .8); set(l.foreL, -1.0 * up); set(l.foreR, -.8 * up); if (x.side < 0) { set(l.jaw, .5 * up); set(l.neck, .15 * up); return { pitch: .14 * up, fwd: -.06 * up, squash: up * .5 }; } if (t > .45 && x.now('z')) x.sparkle(.2); return { pitch: -.32 * up, y: .07 * up }; }],
    [2.4, (l, t, e, x) => { set(l.neck, 0, scan(t) * .5); set(l.earL, 0, 0, -max(0, sin(t * 30)) * .4 * e); set(l.earR, 0, 0, max(0, sin(t * 30 + 1)) * .4 * e); if (x.side < 0) set(l.jaw, .12 * e); }]],
  [R]: [
    [3.2, (l, t, e, x) => { const q = t * Math.PI * 6; set(l.oarL, 0, sin(q) * .42 * e, Math.cos(q) * .22 * e); set(l.oarR, 0, -sin(q) * .42 * e, -Math.cos(q) * .22 * e); if (sin(q) > .95 && x.every('splash', .5)) x.spray(.1); return { fwd: sin(q) * .035 * e, pitch: sin(q) * .05 * e }; }], // rowing on the spot
    [2.8, (l, t, e) => { set(l.sail, sin(t * 7) * .05 * e, sin(t * Math.PI * 2) * .4 * e); return { roll: sin(t * Math.PI * 4) * .13 * e, pitch: sin(t * Math.PI * 4 + 1) * .07 * e, y: abs(sin(t * Math.PI * 4)) * .04 * e }; }]], // riding a swell
  [K]: [look,
    [2.8, (l, t, e, x) => { const w = soft(hold(t, .05, .92)); if (x.side > 0) { set(l.staff, -.25 * w, 0, -.12 * w); if (l.staff) l.staff.position.y = l.staff.userData.home[1] + max(0, sin(t * Math.PI * 6)) * .05 * w; if (t > .35 && x.now('z')) x.sparkle(1.75); set(l.head, -.12 * w, .3 * w); return; } set(l.armL, -.9 * w + sin(t * 14) * .2 * w); set(l.head, .1 * w, -.4 * w); if (x.every('f', .1)) x.puff(.85, .25, '#2fe0b4'); return { yaw: -.1 * w }; }], // the spear strikes a spark; the trickster plays with fire
    [2.4, (l, t, e, x) => { const w = sin(t * 38) * e; if (x.side < 0) { set(l.head, -.16 * e); set(l.sack, w * .03); if (t > .1 && x.now('ha')) x.say('laugh', .3); return { squash: w * .35, pitch: -.06 * e, y: abs(w) * .015 }; } set(l.sack, sin(t * 10) * .08 * e); set(l.armL, -.6 * e, 0, .3 * e); set(l.head, .14 * e); return { pitch: .04 * e }; }]],
  [Q]: [look,
    [2.4, (l, t, e, x) => { set(l.staff, -.55 * e, 0, sin(t * 18) * .06 * e); set(l.head, -.05 * e, .5 * e); if (x.side < 0) set(l.armL, -.5 * e, sin(t * 9) * .3 * e); if (t > .4 && x.now('s')) x.sparkle(1.2); }],
    [2.8, (l, t, e, x) => ({ yaw: sin(t * Math.PI * 2) * (x.side < 0 ? 1.15 : .5), roll: sin(t * Math.PI * 4) * .035 * e })]], // Hel turns to show her living side, then her dead one
};
