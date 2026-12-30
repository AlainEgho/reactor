// How pieces move, and what happens when two of them meet: cloaks off, blades out, and only one walks away.
import * as THREE from 'three';
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, COLONEL, MARSHAL, BOMB, FLAG } from './engine.js';
import { dress, joint, unjoint, model, VEHICLE } from './figures.js';
import { WW2, OWN, NILE, MARS, of } from './era.js';
import { bitten, scared } from './asps30.js';
import { pose97, spark97, ACTS97 } from './battle97.js';
import { pose30, spark30, ACTS30 } from './battle30.js';
import { pose21, spark21, ACTS21 } from './battle21.js';
import { swallowed, pruned, discharge } from './plant21.js';
import { fireball } from './boom.js';
import { drive, shootout, wreck, bow, clearMine, ACTS44 } from './battle44.js';

const HAND = of({ 1297: { pose: pose97, spark: spark97, acts: ACTS97 }, 30: { pose: pose30, spark: spark30, acts: ACTS30 }, 2150: { pose: pose21, spark: spark21, acts: ACTS21 } }); // how they fight where nobody has powder
const TOP = WW2 ? .36 : OWN ? .8 : .82, TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sin = Math.sin, V = (x, y, z) => new THREE.Vector3(x, y, z), soft = t => t * t * (3 - 2 * t);
const FIRE = ['#fff2c0', '#ffb347', '#ff7a2a'], SMOKE = '#c9c0b5', STEEL = ['#ffffff', '#ffe9a8', '#ffc45a'], MUD = MARS ? ['#d9895a', '#b4532f', '#f0b080'] : ['#8a6f4c', '#b39a72', '#5f4a34'], EARTH = MARS ? '#d08a60' : '#a8957a';
const turnTo = (a, b, k) => a + (((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI) * k, yawOf = d => Math.atan2(d.x, d.z), set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); };
export const facing = side => side > 0 ? Math.PI : 0;
export const reset = l => { for (const m of Object.values(l)) { m.rotation.set(0, 0, 0); m.position.set(...m.userData.home); } };

// March, ride, run or glide in a straight line.
export async function march({ stage, world, sound, m, to, rank, sec }) {
  if (rank && VEHICLE[rank] && !stage.calm) return drive({ stage, world, sound, m, to, kind: VEHICLE[rank], sec });
  const a = m.position.clone().setY(0), d = to.clone().sub(a), dist = d.length(); if (dist < .01) return; const dir = d.clone().normalize(), y0 = m.rotation.y, y1 = yawOf(dir), l = rank && rank <= 10 && !stage.calm ? joint(m) : null, horse = !WW2 && rank === COLONEL, run = dist > 1.5, steps = Math.max(1, Math.round(dist * (horse ? 1 : run ? 1.6 : 2))); let done = 0;
  if (horse) sound.play('gallop'); else if (run) sound.play('run');
  await stage.tween(sec ?? clamp(.36 + dist * (run ? .11 : .2), .45, 1.35), t => {
    const u = soft(t), ph = u * steps, up = Math.abs(sin(Math.PI * ph)), env = Math.min(1, t * 7, (1 - t) * 7), w = sin(ph * Math.PI) * env; let y = up * (horse ? .22 : run ? .1 : .05), pitch = (run ? .2 : .06) * env, roll = w * .05;
    if (!rank) { y = up * .06; roll = w * .07; pitch = .1 * env; }
    if (l) { if (horse) { pitch = -Math.cos(ph * Math.PI) * .16 * env; const g = sin(ph * TAU); set(l.foreL, -.5 * env + g * .7 * env); set(l.foreR, -.35 * env + g * .6 * env); set(l.hindL, .35 * env - g * .7 * env); set(l.hindR, .2 * env - g * .6 * env); set(l.tail, -.6 * env, 0, w * .3); set(l.sabre, -.3 * env); set(l.neck, .15 * w); if (l.wheels) l.wheels.rotation.x = ph * 3.1; } else { if (!(MARS && rank === MINER && m.userData.side > 0)) { set(l.legL, w * (run ? 1.15 : .8)); set(l.legR, -w * (run ? 1.15 : .8)); } /* the drill robot has tracks */ set(l.armL, rank === SCOUT || WW2 ? -w * .12 : -w * .6); set(l.staff, rank === SCOUT ? 0 : w * .12); set(l.sack, .12 * env + up * .16); } }
    m.position.set(a.x + d.x * u, y, a.z + d.z * u); m.rotation.set(pitch, t < .5 ? turnTo(y0, y1, Math.min(1, t * 6)) : y1, roll);
    while (done < Math.floor(ph + .001)) { done++; if (!horse && !run) sound.play('step'); world.burst(m.position.clone().setY(.03), MUD, run || horse ? 8 : 4, .3); if (run || horse) world.puff(m.position.clone().setY(.08), { size: .2, alpha: .35, rise: .3, life: 1, color: EARTH, wide: .1 }); }
  }, t => t);
  if (l) { reset(l); unjoint(m); } m.position.copy(to); m.rotation.set(0, y1, 0);
}
export async function turn(stage, m, yaw, sec = .22) { const y = m.rotation.y; await stage.tween(sec, t => { m.rotation.set(0, turnTo(y, yaw, t), 0); }); m.rotation.set(0, yaw, 0); }

// The cloak flies off and there he stands.
export async function unveil({ stage, world, sound, m, side, rank }) {
  const q = model(side, 0), c = new THREE.Mesh(q.geometry, q.materials), p = m.position.clone(), yaw = m.rotation.y, s0 = 1; dress(m, side, rank); if (stage.calm) return; sound.play('cloak'); world.scene.add(c); const tint = side > 0 ? ['#3a66d8', '#1c3677', '#f0b64c'] : ['#cf2a2c', '#70161a', '#dfe3ea'];
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; world.puff(p.clone().add(V(Math.cos(a) * .3, .1, sin(a) * .3)), { size: .26, alpha: .5, rise: .35, life: 1, color: '#cfc3b4', wide: .05 }); } world.burst(p.clone().setY(.6), tint, 34, .75, 3);
  await stage.tween(.5, t => { const k = 1 - soft(t); c.position.copy(p).add(V(sin(yaw) * -t * .35, t * 1.5, Math.cos(yaw) * -t * .35)); c.rotation.set(-t * .7, yaw + t * 7, t * .5); c.scale.set(s0 * (.35 + k * .65 + sin(t * Math.PI) * .5), s0 * k, s0 * (.35 + k * .65 + sin(t * Math.PI) * .5)); const g = Math.min(1, t * 2.4); m.scale.set(s0 * (.6 + .4 * g + sin(g * Math.PI) * .1), s0 * (.4 + .6 * g + sin(g * Math.PI) * .16), s0 * (.6 + .4 * g + sin(g * Math.PI) * .1)); }, t => t);
  world.scene.remove(c); m.scale.setScalar(s0);
}

// ---------- Blows ----------
const swing = (S, back, down) => lerp(back, down, clamp((S + .5) / 1.5, 0, 1)), strike = f => f < .45 ? -.5 * sin(f / .45 * Math.PI / 2) : f < .6 ? lerp(-.5, 1, (f - .45) / .15) : 1 - (f - .6) / .4;
// S runs from -.5 (wound up) to 1 (hit). Returns how the body goes with the arm.
function pose(rank, l, S, side) {
  if (HAND) return HAND.pose(rank, l, S, side);
  const up = Math.max(0, -S * 2); switch (rank) {
    case COLONEL: set(l.sabre, swing(S, -.55, 1.75), 0, swing(S, -.2, .5)); set(l.foreL, -1.1 * up); set(l.foreR, -.8 * up); set(l.neck, -.1 * up); return { fwd: S * .1, pitch: -up * .34, y: up * .07 };
    case MARSHAL: if (side > 0) set(l.armL, swing(S, -1.5, .25), swing(S, -.5, .5)); else set(l.armL, swing(S, -2.4, -.7), 0, swing(S, -.2, .4)); set(l.sack, 0, 0, S * .12); return { fwd: S * .13, yaw: S * -.25 };
    case MINER: set(l.staff, swing(S, -2.5, .35), 0, swing(S, .2, -.4)); set(l.armL, swing(S, -1.6, .1)); return { fwd: S * .12, pitch: S * .18 };
    case SERGEANT: set(l.staff, -1.25 + S * .1); set(l.armL, -.9); return { fwd: S * .2, pitch: S * .12 };
    case LIEUTENANT: set(l.staff, -.05 - Math.max(0, S) * .5); return { fwd: -Math.max(0, S) * .05, pitch: -Math.max(0, S) * .06 };
    case SCOUT: if (l.gun) set(l.gun, S * .5, S * .3); set(l.staff, S * -.5); set(l.armL, S * -.5); return { fwd: S * .18, yaw: S * -.3, pitch: S * .1 };
    case SPY: set(l.staff, swing(S, -1.3, .1), swing(S, .9, -.9)); return { fwd: S * .1, yaw: S * .75 };
    default: set(l.staff, swing(S, -1.5, .85), 0, swing(S, .3, -.35)); set(l.armL, S * -.3); set(l.sack, 0, 0, S * .14); return { fwd: S * .15, yaw: S * -.22, pitch: S * .06 };
  }
}
const smoke = (world, p, dir, n, size) => { for (let i = 0; i < n; i++) world.puff(p.clone().addScaledVector(dir, i * size * .3), { size: size * (1 + i * .1), alpha: .72, rise: .5, life: 1.5, color: SMOKE, wide: size * .2 }); };
async function duel({ stage, world, sound, a, d, A, D, dir }) {
  const la = joint(a), ld = joint(d), pa = a.position.clone(), pd = d.position.clone(), back = dir.clone().negate(), ya = yawOf(dir), yd = yawOf(back), mid = pa.clone().lerp(pd, .5).setY(.62), gun = r => r === LIEUTENANT || r === SCOUT; let hits = 0, answers = 0;
  const put = (m, p, dr, yaw, { fwd = 0, pitch = 0, roll = 0, y = 0, yaw: w = 0 }) => { m.position.copy(p).addScaledVector(dr, fwd); m.position.y = y; m.rotation.set(pitch, yaw + w, roll); };
  const spark = (r, own, first) => { const p = mid.clone().addScaledVector(dir, own ? .08 : -.08), way = own ? dir : back; stage.jolt = Math.max(stage.jolt, .25); if (HAND) { HAND.spark({ stage, world, sound }, r, own ? a : d, own ? d : a, p); return; } if (gun(r) && first) { sound.play('shot'); world.burst(p, FIRE, 22, .5, 3); smoke(world, p, way, 6, .2); return; } sound.play(r === SPY ? 'slap' : r === MINER ? 'chop' : r === SCOUT || r === SERGEANT ? 'stab' : 'blade'); world.burst(p, r === SPY ? ['#ffffff', '#f0b64c'] : STEEL, 18, .5, 4); };
  await stage.tween(1.15, t => {
    const w = t * 3, i = Math.min(2, Math.floor(w)), S = strike(Math.min(1, w - i)), v = w - .5, j = Math.floor(v), C = v > 0 && v < 2 ? strike(v - j) : 0, hd = Math.max(0, S) ** 2, ha = Math.max(0, C) ** 2, qa = pose(A, la, S, a.userData.side), qd = pose(D, ld, C * .85, d.userData.side);
    put(a, pa, dir, ya, { ...qa, fwd: (qa.fwd || 0) - ha * .06, roll: ha * .1 }); put(d, pd, back, yd, { ...qd, fwd: (qd.fwd || 0) - hd * .08, pitch: (qd.pitch || 0) - hd * .2, roll: hd * (i % 2 ? .14 : -.14) });
    while (hits < 3 && w >= hits + .57) { spark(A, true, !hits); hits++; } while (answers < 2 && v >= answers + .57) { spark(D, false, !answers); answers++; }
  }, t => t); reset(la); reset(ld); a.position.copy(pa); d.position.copy(pd); a.rotation.set(0, ya, 0); d.rotation.set(0, yd, 0);
}
// Knocked over backwards; a puff, and the square is free.
async function fall({ stage, world, sound, m, away, spin = 0 }) {
  if (VEHICLE[m.userData.shows]) return wreck({ stage, world, sound, m, away, kind: VEHICLE[m.userData.shows] });
  const p = m.position.clone(), yaw = m.rotation.y, s = 1, l = m.userData.shows <= 10 && m.userData.shows ? joint(m) : {}; let thud = false;
  await stage.tween(.62, t => { const f = Math.min(1, t * 1.5), g = f * f, k = clamp((t - .72) / .28, 0, 1); m.position.copy(p).addScaledVector(away, .32 * f); m.position.y = sin(Math.PI * f) * .16 - k * .1; m.rotation.set(-g * 1.5, yaw + spin * f, 0); set(l.armL, -2.2 * f, 0, -.4 * f); set(l.staff, -1.8 * f, 0, .5 * f); set(l.legL, -.5 * f); m.scale.setScalar(s * (1 - k * .75)); if (f >= 1 && !thud) { thud = true; sound.play('fall'); stage.jolt = Math.max(stage.jolt, .3); world.burst(m.position.clone().setY(.05), MUD, 22, .55); for (let i = 0; i < 9; i++) world.puff(m.position.clone().addScaledVector(away, i * .06).setY(.12), { size: .34, alpha: .6, rise: .4, life: 1.3, color: '#bfb3a2', wide: .2 }); } }, t => t);
  unjoint(m); m.visible = false; m.scale.setScalar(s); m.rotation.set(0, yaw, 0);
}
async function salute({ stage, m, sec = .55 }) { const r = m.userData.shows; if (!r || r > 10 || stage.calm) return; if (VEHICLE[r]) return bow({ stage, m, kind: VEHICLE[r] }); const l = joint(m); await stage.tween(sec, t => { const w = sin(Math.PI * t); if (r === COLONEL) { set(l.foreL, -1.2 * w); set(l.foreR, -.9 * w); set(l.sabre, -.4 * w); m.rotation.x = -.34 * w; m.position.y = .07 * w; } else { set(l.staff, (r === SCOUT || r === LIEUTENANT ? -.9 : -1.6) * w); set(l.armL, -.8 * w); m.position.y = Math.abs(sin(t * TAU)) * .07; } }, t => t); reset(l); unjoint(m); m.position.y = 0; m.rotation.x = 0; }

async function explode({ stage, world, sound, a, d, dir, on }) {
  if (NILE && d.userData.side > 0) return bitten({ stage, world, sound, a, d, dir, on }); if (MARS && d.userData.side < 0) return swallowed({ stage, world, sound, a, d, dir, on });
  const top = d.position.clone().setY(TOP), p = d.position.clone(), l = joint(a), pa = a.position.clone(), ya = a.rotation.y; sound.play('fuse');
  await stage.tween(.75, t => { world.burst(top, FIRE, 2, .3, 2); d.scale.setScalar(1 + sin(t * 46) * .03 * t); set(l.armL, -2.5 * soft(t), 0, -.3); set(l.head, -.2 * t); a.position.copy(pa).addScaledVector(dir, -.12 * soft(t)); }, t => t); d.scale.setScalar(1);
  sound.play('boom'); stage.jolt = 2.4; on?.('result'); fireball(world, stage, p); if (MARS) discharge({ stage, world, sound }, p); d.visible = false; stage.wait(.55).then(() => { d.visible = true; }); world.flash.position.copy(p).setY(1); world.flash.intensity = 120; world.burst(p.clone().setY(.4), [...FIRE, '#ffffff', '#ff5a1a'], 190, 1.55, 5); world.burst(p.clone().setY(.2), ['#6b4a2a', '#3c2a1c', '#a4804f'], 80, 1.3, 7);
  for (let i = 0; i < 46; i++) { const r = i / 46, q = i * 2.4; world.puff(p.clone().add(V(Math.cos(q) * r * .9, .15 + (1 - r) * 1.1, sin(q) * r * .9)), { size: .5 + (1 - r) * .4, alpha: .75, rise: .9 + (1 - r), life: 2.4, color: i % 4 ? '#5a5049' : '#c97a3a', wide: .15 }); }
  const s = 1, side = V(dir.z, 0, -dir.x); await stage.tween(.85, t => { a.position.copy(pa).addScaledVector(dir, -2.4 * t).addScaledVector(side, .7 * t); a.position.y = sin(Math.PI * Math.min(1, t * .8)) * 2.3; a.rotation.set(-t * 9, ya + t * 4, 0); a.scale.setScalar(s * (1 - clamp((t - .6) / .4, 0, 1) * .85)); if (Math.random() < .5) world.puff(a.position, { size: .16, alpha: .5, rise: .1, life: .8, color: '#6a5f57' }); }, t => t);
  unjoint(a); a.visible = false; a.scale.setScalar(s);
}
async function defuse({ stage, world, sound, a, d, dir, on }) {
  if (NILE && d.userData.side > 0) return scared({ stage, world, sound, a, d, dir, on }, () => hew({ stage, world, sound, a, d, dir }, SHARD)); if (MARS && d.userData.side < 0) return pruned({ stage, world, sound, a, d, dir, on }, () => hew({ stage, world, sound, a, d, dir }, LEAF));
  await hew({ stage, world, sound, a, d, dir }); const p = d.position.clone(), top = p.clone().setY(TOP);
  sound.play('fizzle'); on?.('result'); for (let i = 0; i < 12; i++) world.puff(top, { size: .24, alpha: .7, rise: .8, life: 1.4, color: '#eee8dd', wide: .12 }); const s = 1; await stage.tween(.5, t => { d.rotation.set(t * .5 * dir.z, d.rotation.y, -t * .5 * dir.x); d.position.y = -t * .3; d.scale.setScalar(s * (1 - t * .8)); }); world.burst(p.clone().setY(.2), ['#a9713f', '#6b4426', '#6b6f78'], 40, .7); d.visible = false; d.scale.setScalar(s); d.rotation.set(0, 0, 0);
}
const SHARD = ['#1f4fb8', '#e7b64a', '#19b0ae'], LEAF = ['#ff6ac8', '#6fcf4a', '#a6ff3d'];
async function hew({ stage, world, sound, a, d, dir }, chips = ['#a9713f', '#6b4426', '#e0b77c']) { // three blows
  const l = joint(a), pa = a.position.clone(), p = d.position.clone(), top = p.clone().setY(TOP), ya = a.rotation.y; let n = 0; await stage.tween(1.0, t => { const w = t * 3, i = Math.min(2, Math.floor(w)), S = strike(Math.min(1, w - i)), q = pose(MINER, l, S, a.userData.side); a.position.copy(pa).addScaledVector(dir, q.fwd); a.rotation.set(q.pitch, ya, 0); if (t < .6 && chips !== SHARD && chips !== LEAF) world.burst(top, FIRE, 1, .3, 2); d.rotation.z = Math.max(0, S) * .08; while (n < 3 && w >= n + .57) { n++; sound.play(MARS && a.userData.side > 0 ? 'drill' : 'chop'); world.burst(p.clone().setY(.5).addScaledVector(dir, -.15), chips, 22, .6); stage.jolt = Math.max(stage.jolt, .3); } }, t => t); reset(l); a.position.copy(pa); a.rotation.set(0, ya, 0);
}
async function assassinate({ stage, world, sound, a, d, dir }) {
  const l = joint(a), ld = joint(d), mid = a.position.clone().lerp(d.position, .45).setY(.62), s = 1; let shot = false; await stage.tween(1.25, t => { const c = sin(Math.PI * clamp(t / .5, 0, 1)), g = clamp((t - .55) / .12, 0, 1); a.scale.set(s * (1 + c * .05), s * (1 - c * .13), s * (1 + c * .05)); set(l.head, c * .35); set(l.staff, -.3 * c - 1.1 * g, .5 * g); set(ld.head, .25 * c); set(ld.armL, -.4 * c); if (!shot && t > .7) { shot = true; stage.jolt = .7; if (OWN) { sound.play('stab'); world.burst(mid, STEEL, 34, .6, 4); return; } sound.play('shot'); world.burst(mid, FIRE, 30, .6, 3); smoke(world, mid, dir, 7, .22); } }, t => t); reset(l); reset(ld); a.scale.setScalar(s);
}
async function capture({ stage, world, sound, a, d, dir }) {
  const l = joint(a), p = d.position.clone(), yaw = d.rotation.y; sound.play('cheer'); await stage.tween(.7, t => { set(l.staff, -1.7 * soft(t)); set(l.armL, -2.3 * soft(t)); a.position.y = Math.abs(sin(t * TAU * 1.5)) * .1; d.rotation.set(sin(t * 20) * .05, yaw, 0); d.position.y = soft(t) * .5; }); a.position.y = 0;
  for (let i = 0; i < 4; i++) { world.burst(p.clone().add(V((i % 2 - .5) * 1.4, 1.2 + i * .35, (i > 1 ? .5 : -.5))), a.userData.side > 0 ? ['#4f86ff', '#ffffff', '#ff4a55'] : ['#ff4a40', '#ffffff', '#ffd45a'], 80, 1.2, 2.4); sound.play(OWN ? i % 2 ? 'shield' : 'salute' : 'shot', a.userData.side); await stage.wait(.2); }
  const s = 1; await stage.tween(.5, t => { d.position.y = .5 + t * .7; d.rotation.y = yaw + t * 5; d.scale.setScalar(s * (1 - t * .95)); }); d.visible = false; d.scale.setScalar(s); d.position.copy(p); reset(l); unjoint(a);
}

// The whole meeting. veiled: which of the two still wears a cloak. result: 1 the attacker wins, -1 the defender, 0 nobody.
export async function meet({ stage, world, sound, a, d, A, D, result, veiled, near = true, on }) {
  const dir = d.position.clone().sub(a.position).setY(0).normalize(), back = dir.clone().negate(), sa = a.userData.side, sd = d.userData.side, still = D === BOMB || D === FLAG, mid = a.position.clone().lerp(d.position, .5), from = a.position.clone(), yd = d.rotation.y; if (!stage.calm && near) stage.close(mid, yawOf(dir), { dist: D === FLAG ? 5.6 : 5.0, el: 8.5, y: D === FLAG ? .95 : .74 }); on?.('meet'); sound.play('roll');
  await Promise.all([turn(stage, a, yawOf(dir), .4), still ? 0 : turn(stage, d, yawOf(back), .4), stage.wait(.5)]); const show = []; if (veiled.a) show.push(unveil({ stage, world, sound, m: a, side: sa, rank: A })); if (veiled.d) show.push(stage.wait(show.length ? .16 : 0).then(() => unveil({ stage, world, sound, m: d, side: sd, rank: D }))); on?.('known'); await Promise.all(show); await stage.wait(.42);
  const c = { stage, world, sound, a, d, A, D, dir, on, result }; if (stage.calm) { if (result <= 0) a.visible = false; if (result >= 0) d.visible = false; } else if (D === FLAG) { on?.('result'); await capture(c); } else if (D === BOMB) { await (result > 0 ? (WW2 ? clearMine(c) : defuse(c)) : explode(c)); await stage.wait(.5); } else {
    if (A === SPY && D === MARSHAL) await assassinate(c); else await (WW2 ? shootout(c) : duel(c)); on?.('result'); await Promise.all([result <= 0 && fall({ stage, world, sound, m: a, away: back }), result >= 0 && fall({ stage, world, sound, m: d, away: dir, spin: .3 })]);
    if (result) sound.play('salute', result > 0 ? sa : sd); if (result > 0) await salute({ stage, m: a }); if (result < 0) await salute({ stage, m: d });
  }
  unjoint(a); unjoint(d); a.position.y = d.position.y = 0; if (result < 0) { d.rotation.set(0, yd, 0); } if (result > 0) a.position.copy(from).setY(0); on?.('done');
}

// ---------- While they wait ----------
const scan = t => sin(t * TAU) * .7, hold = (t, a = .1, b = .9, k = .14) => soft(clamp(Math.min((t - a) / k, (b - t) / k), 0, 1));
const ACTS = {
  0: [(l, t) => ({ yaw: scan(t) * .5 }), (l, t) => ({ y: Math.abs(sin(t * TAU * 2)) * .03 * hold(t), roll: sin(t * TAU * 2) * .03 * hold(t) })], [BOMB]: [(l, t, x) => { if (Math.random() < .25) x.spark(.82); return {}; }], [FLAG]: [() => ({})],
  [COLONEL]: [(l, t, x) => { const s = Math.max(0, sin(t * Math.PI * 7)) * hold(t); set(l.foreL, -.75 * s); set(l.neck, .2 * hold(t)); return {}; }, (l, t) => { set(l.neck, sin(t * Math.PI * 6) * .24 * hold(t), sin(t * TAU) * .15); set(l.tail, 0, sin(t * 20) * .4 * hold(t)); return {}; }, (l, t) => { const w = sin(Math.PI * clamp((t - .2) / .6, 0, 1)); set(l.foreL, -1.0 * w); set(l.foreR, -.75 * w); set(l.sabre, -.3 * w); return { pitch: -.3 * w, y: .06 * w }; }],
  [MINER]: [(l, t) => { set(l.head, 0, scan(t)); return {}; }, (l, t) => { const w = hold(t); set(l.staff, -.5 * w + sin(t * 24) * .06 * w); set(l.head, .2 * w, .3 * w); return {}; }], [SPY]: [(l, t) => { set(l.head, 0, scan(t)); return { yaw: scan(t) * .2 }; }, (l, t) => { const w = hold(t); set(l.staff, -.25 * w + sin(t * 46) * .13 * w, sin(t * 46) * .22 * w); return {}; }],
};
if (WW2) Object.assign(ACTS, ACTS44); if (HAND) Object.assign(ACTS, HAND.acts);
const MEN = [(l, t) => { set(l.head, 0, scan(t)); return { yaw: scan(t) * .15 }; }, (l, t) => { set(l.armL, -2.5 * hold(t), 0, -.5 * hold(t)); set(l.head, -.1 * hold(t)); return {}; }, (l, t) => { const w = sin(t * Math.PI * 6) * hold(t); set(l.legL, Math.max(0, w) * -.9); set(l.legR, Math.max(0, -w) * -.9); set(l.armL, w * .4); return { y: Math.abs(w) * .03, roll: w * .03 }; }, (l, t) => { set(l.staff, -.7 * hold(t)); set(l.head, -.12 * hold(t)); return {}; }];
export class Idle {
  constructor(world, stage, sound) { this.world = world; this.stage = stage; this.sound = sound; this.on = new Map(); this.wait = 1; }
  stop(m) { const a = this.on.get(m); if (!a) return; this.on.delete(m); if (m.userData.limbs) { reset(m.userData.limbs); unjoint(m); } m.position.y = 0; m.rotation.set(0, m.userData.yaw ?? a.yaw, 0); }
  clear() { for (const m of [...this.on.keys()]) this.stop(m); this.wait = .8; }
  update(dt, men, go) {
    if (go && (this.wait -= dt) < 0) { this.wait = .25 + Math.random() * .5; const m = men[Math.floor(Math.random() * men.length)]; if (m && !this.on.has(m) && this.on.size < 8 && m.visible) { const r = m.userData.shows, list = ACTS[r] || MEN; this.on.set(m, { t: 0, r, yaw: m.rotation.y, len: 1.9 + Math.random(), fn: list[Math.floor(Math.random() * list.length)], x: { m, world: this.world, stage: this.stage, sound: this.sound, spark: h => this.world.burst(m.position.clone().setY(h), FIRE, 1, .25, 2) } }); } }
    for (const [m, a] of this.on) { a.t += dt / a.len; if (a.t >= 1 || m.userData.shows !== a.r) { this.stop(m); continue; } const q = a.fn(a.r && a.r <= 10 ? joint(m) : {}, a.t, a.x); m.position.y = q.y || 0; m.rotation.set(q.pitch || 0, (m.userData.yaw ?? a.yaw) + (q.yaw || 0) * Math.min(1, a.t * 6, (1 - a.t) * 6), q.roll || 0); }
  }
}
