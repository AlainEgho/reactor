// 1944: engines instead of hooves, and nobody comes near enough to use a sword.
import * as THREE from 'three';
import { SPY, SCOUT, MINER, SERGEANT, LIEUTENANT, CAPTAIN, MAJOR, COLONEL, GENERAL, MARSHAL, BOMB } from './engine.js';
import { joint, unjoint, VEHICLE } from './figures.js';
import { reset } from './battle.js';
import { blast, tracer, flash } from './boom.js';

const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sin = Math.sin, V = (x, y, z) => new THREE.Vector3(x, y, z), soft = t => t * t * (3 - 2 * t), any = (a, b) => a + Math.random() * (b - a);
const DUST = '#a8957a', MUD = ['#8a6f4c', '#b39a72', '#5f4a34'], METAL = ['#ffffff', '#ffe9a8', '#ffc45a'];
const turnTo = (a, b, k) => a + (((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI) * k, yawOf = d => Math.atan2(d.x, d.z), set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); };
const roll = (l, kind, dist) => { if (kind === 'jeep') for (const w of [l.axF, l.axB]) w.rotation.x = dist / .13; if (kind === 'bike') for (const w of [l.wheelF, l.wheelB, l.wheelS]) if (w) w.rotation.x = dist / .15; };
// The turret and the gun hang on the same spot; the gun also slides back when it fires.
const aim = (l, yaw, kick = 0) => { if (!l.turret) return; const h = l.gun.userData.home; l.turret.rotation.y = l.gun.rotation.y = yaw; l.gun.position.set(h[0] - sin(yaw) * kick * .13, h[1], h[2] - Math.cos(yaw) * kick * .13); };
const behind = (m, back, y = .12) => V(-sin(m.rotation.y) * back, y, -Math.cos(m.rotation.y) * back).add(m.position);

export async function drive({ stage, world, sound, m, to, kind, sec }) {
  const a = m.position.clone().setY(0), d = to.clone().sub(a).setY(0), dist = d.length(); if (dist < .01) return; const y0 = m.rotation.y, y1 = yawOf(d), l = joint(m), swing = Math.atan2(sin(y1 - y0), Math.cos(y1 - y0)), heavy = kind === 'tank'; let puffed = 0;
  sound.play(kind); await stage.tween(sec ?? clamp((heavy ? .62 : .5) + dist * (kind === 'bike' ? .1 : .17), .6, 1.5), t => {
    const u = soft(t), go = dist * u, env = Math.min(1, t * 6, (1 - t) * 6), shake = sin(t * 90) * env; m.position.set(a.x + d.x * u, Math.abs(shake) * (heavy ? .012 : .018), a.z + d.z * u);
    m.rotation.set(clamp((.5 - t) * -.34, -.1, .13) * env * (heavy ? .55 : 1), turnTo(y0, y1, soft(Math.min(1, t * 3.2))), kind === 'bike' ? -swing * .22 * sin(Math.PI * Math.min(1, t * 3)) + shake * .012 : shake * .008); roll(l, kind, go); set(l.sack, .25 * env, sin(t * 40) * .2 * env); set(l.crew, -.1 * env); aim(l, -swing * .3 * sin(Math.PI * Math.min(1, t * 2)));
    while (puffed < go * 7) { puffed++; const p = behind(m, .34, .07).add(V(any(-.16, .16), 0, any(-.16, .16))); world.puff(p, { size: heavy ? .3 : .22, alpha: .4, rise: .3, life: 1.1, color: DUST, wide: .1 }); if (puffed % 2) world.burst(p.setY(.03), MUD, heavy ? 4 : 2, .3); if (puffed % 3 === 0) world.puff(behind(m, .42, .2), { size: .13, alpha: .45, rise: .5, life: .9, color: '#4b4744', wide: .04 }); }
  }, t => t); reset(l); unjoint(m); m.position.copy(to); m.rotation.set(0, y1, 0);
}

// ---------- Shooting ----------
const ARMS = { [SPY]: 'pistol', [SCOUT]: 'gun', [MINER]: 'grenade', [SERGEANT]: 'mg', [LIEUTENANT]: 'pistol', [CAPTAIN]: 'gun', [MAJOR]: 'pistol', [COLONEL]: 'cannon', [GENERAL]: 'shell', [MARSHAL]: 'shell' };
const ROUNDS = { pistol: 1, gun: 4, mg: 7, cannon: 1, grenade: 1, shell: 1 };
const muzzle = m => { m.updateMatrixWorld(); return V(...m.userData.whole.marks.muzzle).applyMatrix4(m.matrixWorld); };
// One round, burst of steel or grenade from m towards foe. hit() runs when it arrives.
function shoot(c, m, foe, kind, hit) {
  const { stage, world, sound } = c, away = foe.position.clone().sub(m.position).setY(0).normalize(), hard = !!VEHICLE[foe.userData.shows], mark = foe.position.clone().add(V(any(-.1, .1), any(.35, .72), any(-.1, .1))).addScaledVector(away, -.2);
  if (kind === 'grenade' || kind === 'shell') { // thrown by hand, or called down from the guns behind the hill
    const from = kind === 'grenade' ? muzzle(m) : foe.position.clone().addScaledVector(away, -3.4).setY(6.5), to = foe.position.clone().addScaledVector(away, -.16).add(V(any(-.16, .16), .06, any(-.16, .16))), b = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshStandardMaterial({ color: '#2f3326', roughness: .6 })); if (kind === 'shell') b.scale.set(1, 1, 2.6); world.scene.add(b); sound.play(kind === 'shell' ? 'incoming' : 'toss');
    stage.tween(kind === 'shell' ? .24 : .3, t => { b.position.lerpVectors(from, to, t); if (kind === 'grenade') { b.position.y += sin(Math.PI * t) * .55; b.rotation.x = t * 14; } else b.lookAt(to); }, t => t).then(() => { world.scene.remove(b); b.geometry.dispose(); b.material.dispose(); blast(c, to, .36); hit(1); }); return;
  }
  const p = muzzle(m); sound.play(kind === 'cannon' ? 'cannon' : kind === 'mg' || kind === 'gun' ? 'round' : 'shot'); flash(c, p, kind === 'cannon' ? 1.1 : kind === 'pistol' ? .34 : .28); tracer(c, p, mark, kind === 'cannon' ? { speed: 9, long: .5, wide: .05 } : {});
  const n = kind === 'cannon' ? 12 : 1; for (let i = 0; i < n; i++) world.puff(p.clone().addScaledVector(away, i * .05), { size: kind === 'cannon' ? .26 + i * .012 : .1, alpha: .5, rise: .45, life: kind === 'cannon' ? 1.6 : .8, color: '#bdb4a8', wide: kind === 'cannon' ? .1 : .03 }); if (kind === 'cannon') stage.jolt = Math.max(stage.jolt, .9);
  stage.wait(p.distanceTo(mark) / 13).then(() => { if (kind === 'cannon') { blast(c, mark.clone().setY(.25), .42, { quiet: true }); hit(1); return; } world.burst(mark, hard ? METAL : ['#c8b48a', '#8a6f4c', '#ffe9a8'], hard ? 9 : 5, hard ? .5 : .32, 4); if (hard && Math.random() < .6) sound.play('ping'); hit(kind === 'pistol' ? .7 : .32); });
}
const hold2 = new Set([SERGEANT, CAPTAIN, MINER]); // both hands on the weapon
function stance(rank, l, on, kick, hurt) {
  const kind = VEHICLE[rank]; if (kind === 'tank') { aim(l, 0, kick); return { pitch: -kick * .07 + hurt * .05, fwd: -kick * .05 }; }
  if (kind === 'jeep') { set(l.crew, -kick * .12 + hurt * .1, 0, hurt * .12); return { pitch: -kick * .02, y: hurt * .02 }; }
  if (kind === 'bike') { set(l.head, .1 * on, 0, 0); set(l.sack, .1, sin(performance.now() * .02) * .15); return { pitch: -kick * .04, roll: hurt * .06 }; }
  const lift = ARMS[rank] === 'shell' ? on * -.55 + kick * 1.35 : ARMS[rank] === 'grenade' ? 0 : -kick * .13 - on * .04; set(l.legL, -.3 * on); set(l.legR, .34 * on); set(l.staff, lift); set(l.armL, ARMS[rank] === 'grenade' ? -kick * 2.3 : hold2.has(rank) ? lift : -.15 * on); set(l.head, .06 * on - hurt * .25, 0, hurt * .15); return { pitch: .1 * on - kick * .05 - hurt * .2, roll: hurt * .1, fwd: -kick * .03 - hurt * .05, y: -.012 * on };
}
export async function shootout(c) {
  const { stage, a, d, A, D, dir, result } = c, la = joint(a), ld = joint(d), pa = a.position.clone(), pd = d.position.clone(), back = dir.clone().negate(), ya = yawOf(dir), yd = yawOf(back), me = { m: a, foe: d, r: A, kick: 0, hurt: 0 }, him = { m: d, foe: a, r: D, kick: 0, hurt: 0 }, plan = [];
  // They take turns, faster and faster; whoever is going to win has the last word.
  for (const [t, who] of [[.08, me], [.27, him], [.45, me], [.6, him], [.78, result >= 0 ? me : him], ...(result ? [] : [[.8, him]])]) { const k = ARMS[who.r]; for (let i = 0; i < ROUNDS[k]; i++) plan.push([t + i * .022, who, k]); } plan.sort((x, y) => x[0] - y[0]); let last = 0;
  await stage.tween(2.1, t => {
    const dt = (t - last) * 2.1; last = t; while (plan.length && t >= plan[0][0]) { const [, w, k] = plan.shift(), o = w === me ? him : me; w.kick = 1; shoot(c, w.m, w.foe, k, q => { o.hurt = Math.max(o.hurt, q); }); }
    const on = soft(Math.min(1, t * 9, (1 - t) * 12)); for (const [w, l, p, dr, yaw] of [[me, la, pa, dir, ya], [him, ld, pd, back, yd]]) { w.kick *= Math.exp(-dt * 11); w.hurt *= Math.exp(-dt * 6); const q = stance(w.r, l, on, w.kick, w.hurt); w.m.position.copy(p).addScaledVector(dr, q.fwd || 0); w.m.position.y = q.y || 0; w.m.rotation.set(q.pitch || 0, yaw, q.roll || 0); }
  }, t => t); for (const [m, l, p, y] of [[a, la, pa, ya], [d, ld, pd, yd]]) { reset(l); m.position.copy(p); m.rotation.set(0, y, 0); }
}

// A machine that is hit does not fall over: it goes up.
export async function wreck({ stage, world, sound, m, away, kind }) {
  const c = { stage, world, sound }, p = m.position.clone(), yaw = m.rotation.y, l = joint(m), side = V(away.z, 0, -away.x), bits = kind === 'tank' ? [l.turret, l.gun] : kind === 'jeep' ? [l.axF, l.axB, l.crew] : [l.wheelF, l.wheelB, l.head]; blast(c, p.clone().setY(.1), kind === 'tank' ? .85 : .62); let next = 0;
  await stage.tween(.95, t => {
    bits.forEach((b, i) => { if (!b) return; const h = b.userData.home, q = kind === 'tank' ? 0 : i, w = q * 2.1 + .5; b.position.set(h[0] + Math.cos(w) * t * (kind === 'tank' ? .35 : .9), h[1] + sin(Math.PI * Math.min(1, t * 1.15)) * (kind === 'tank' ? 1.25 : .8 + q * .15), h[2] + sin(w) * t * (kind === 'tank' ? .35 : .9)); b.rotation.set(t * (5 + q), t * 4, t * 3); });
    const k = clamp((t - .62) / .38, 0, 1); m.position.copy(p).addScaledVector(away, .2 * soft(Math.min(1, t * 3))); m.position.y = sin(Math.PI * Math.min(1, t * 3)) * .14 - k * .25; m.rotation.set(-.1 * Math.min(1, t * 4), yaw + t * .25, (kind === 'bike' ? 1.2 : .16) * soft(Math.min(1, t * 2.4))); m.scale.setScalar(1 - k * .8);
    if (t > next) { next += .06; world.puff(m.position.clone().addScaledVector(side, any(-.2, .2)).setY(.35), { size: .42, alpha: .7, rise: 1, life: 2, color: '#3a3431', wide: .16 }); world.burst(m.position.clone().setY(.3), ['#ffb347', '#ff7a2a'], 3, .5, 1.5); }
  }, t => t); reset(l); unjoint(m); m.visible = false; m.scale.setScalar(1); m.rotation.set(0, yaw, 0);
}
export async function bow({ stage, m, kind, sec = .7 }) { // a wheelie, a wave, or the gun held high
  const l = joint(m); await stage.tween(sec, t => { const w = sin(Math.PI * t); if (kind === 'bike') { m.rotation.x = -.55 * w; m.position.y = .2 * w; l.wheelF.rotation.x = t * 20; } else if (kind === 'jeep') { m.position.y = Math.abs(sin(t * TAU)) * .07; set(l.crew, 0, sin(t * TAU) * .5); } else { aim(l, sin(t * TAU) * .5); m.rotation.x = -.06 * w; } }, t => t); reset(l); unjoint(m); m.position.y = 0; m.rotation.x = 0;
}
export async function clearMine({ stage, world, sound, a, d, dir, on }) {
  const l = joint(a), pa = a.position.clone(), ya = a.rotation.y, p = d.position.clone(); let n = 0; await stage.tween(1.25, t => { const w = sin(t * TAU * 1.75) * (1 - t * .7); set(l.staff, .04, w * .5); set(l.armL, .04, w * .4); set(l.head, .22, w * .3); a.rotation.set(.1 * soft(t), ya + w * .12, 0); a.position.copy(pa).addScaledVector(dir, .1 * soft(t)); if (t > n * n * .012 + n * .055) { n++; sound.play('beep', n); } }, t => t);
  sound.play('click'); await stage.tween(.4, t => { const w = sin(Math.PI * t); set(l.armL, .7 * w); a.rotation.x = .1 + .35 * w; a.position.y = -.05 * w; world.burst(p.clone().setY(.3), ['#c9f7c0', '#ffffff'], 1, .3, 2); }, t => t); on?.('result'); sound.play('fizzle');
  world.burst(p.clone().setY(.1), MUD, 26, .6); for (let i = 0; i < 8; i++) world.puff(p.clone().setY(.2), { size: .26, alpha: .6, rise: .7, life: 1.3, color: '#e6dfd0', wide: .16 }); await stage.tween(.5, t => { d.position.y = soft(t) * .5; d.rotation.set(0, t * 3, 0); d.scale.setScalar(1 - soft(t) * .95); a.rotation.x = .1 * (1 - t); }, t => t); d.visible = false; d.scale.setScalar(1); d.position.copy(p); d.rotation.set(0, 0, 0); reset(l); a.position.copy(pa); a.rotation.set(0, ya, 0);
}

// ---------- While they wait ----------
const hold = (t, a = .1, b = .9, k = .14) => soft(clamp(Math.min((t - a) / k, (b - t) / k), 0, 1)), scan = t => sin(t * TAU), smoky = (x, back, y) => { if (Math.random() < .3) x.world.puff(behind(x.m, back, y), { size: .11, alpha: .4, rise: .5, life: 1, color: '#5b5550', wide: .03 }); };
export const ACTS44 = {
  [COLONEL]: [(l, t) => { aim(l, scan(t) * .8 * hold(t)); return {}; }, (l, t, x) => { const w = hold(t); smoky(x, .45, .25); return { y: Math.abs(sin(t * 60)) * .008 * w, pitch: sin(t * 55) * .008 * w }; }],
  [MAJOR]: [(l, t) => { set(l.crew, 0, scan(t) * .8 * hold(t)); return {}; }, (l, t, x) => { const w = hold(t); smoky(x, .45, .15); return { y: Math.abs(sin(t * 48)) * .014 * w, roll: sin(t * 44) * .014 * w }; }],
  [SCOUT]: [(l, t, x) => { const w = hold(t); smoky(x, .42, .13); set(l.head, 0, scan(t) * .6 * w); set(l.sack, 0, sin(t * 30) * .25); return { y: Math.abs(sin(t * 70)) * .01 * w, roll: sin(t * 60) * .012 * w }; }, (l, t, x) => { const w = sin(Math.PI * clamp((t - .25) / .5, 0, 1)); if (w > 0) smoky(x, .4, .1); if (l.wheelF) l.wheelF.rotation.x = t * 16 * w; set(l.sack, .4 * w); return { pitch: -.34 * w, y: .11 * w }; }],
  [MINER]: [(l, t) => { const w = sin(t * TAU * 2) * hold(t); set(l.staff, 0, w * .45); set(l.armL, 0, w * .35); set(l.head, .2 * hold(t), w * .3); return {}; }, (l, t) => { set(l.head, 0, scan(t) * .7); return {}; }],
  [SERGEANT]: [(l, t) => { set(l.head, 0, scan(t) * .7); return { yaw: scan(t) * .2 }; }, (l, t, x) => { const w = hold(t); set(l.staff, -.6 * w); set(l.armL, -.6 * w); if (t > .4 && t < .62 && x.stage && Math.random() < .3) { const p = V(x.m.position.x + sin(x.m.rotation.y) * .45, .95, x.m.position.z + Math.cos(x.m.rotation.y) * .45); flash(x, p, .24); x.sound?.play('pop'); } return { pitch: -.05 * w }; }],
  [BOMB]: [() => ({})],
};
