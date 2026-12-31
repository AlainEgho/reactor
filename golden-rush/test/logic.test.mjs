import test from 'node:test';
import assert from 'node:assert/strict';
import { laneX, laneDir, nearLane, onPath, changeLength, dice, EDGE } from '../src/paths.js';
import { KINDS, RIDES } from '../src/kinds.js';
import { Traffic } from '../src/traffic.js';
import { newPlayer, drive, touch, judge, Score, STAGES } from '../src/rules.js';
import { Rig } from '../src/rig.js';
import { Tumble, turn } from '../src/tumble.js';
import { Run, STEP } from '../src/run.js';
import { HOLD, FAST } from '../src/police.js';

const ride = (k = 'sport') => newPlayer(k, KINDS[k], RIDES[k]);
const go = (p, sec, input, o) => { for (let t = 0; t < sec; t += STEP) drive(p, STEP, input, o); return p; };
const quiet = o => { const r = new Run(o); r.traffic.cars = []; r.traffic.fill = () => {}; r.traffic.openWay = () => {}; return r; };
const step = (r, sec, input = { steer: 0 }, each) => { const seen = []; for (let t = 0; t < sec; t += STEP) { r.step(STEP, typeof input === 'function' ? input(r) : input); seen.push(...r.take()); if (each?.(r) === false) break; } return seen; };

test('lanes: four each way, inside the barriers', () => {
  assert.deepEqual([-1, 0, 1, 2, 3, 4, 5, 6].map(laneDir), [-1, -1, -1, -1, 1, 1, 1, 1]);
  for (let i = -1; i < 7; i++) { assert.equal(nearLane(laneX(i)), i); assert.ok(Math.abs(laneX(i)) + 1.25 < EDGE); }
});
test('a lane change is a smooth curve and the car points along it', () => {
  for (const dir of [1, -1]) { const [a, b] = dir > 0 ? [3, 4] : [1, 0]; let last = onPath(a, b, 0, 50, dir);
    assert.equal(last.x, laneX(a)); assert.equal(last.yaw, 0); assert.ok(Math.abs(onPath(a, b, 1, 50, dir).x - laneX(b)) < 1e-9);
    for (let u = .01; u <= 1; u += .01) { const p = onPath(a, b, u, 50, dir); assert.ok(Math.abs(p.yaw - last.yaw) < .01, 'no jerk'); const along = (p.x - last.x) / .5, nose = Math.tan((p.yaw + last.yaw) / 2) * dir; assert.ok(Math.abs(along - nose) < .004, 'nose follows path'); last = p; } }
});

test('driving: cruises, brakes, boosts, and the barrier holds', () => {
  const p = go(ride(), 8, { steer: 0 }); assert.ok(Math.abs(p.v - 38) < 1.5, `cruise ${p.v}`);
  const b = go(ride(), 3, { steer: 0, boost: true }); assert.ok(b.v > 45 && b.boost < .1);
  assert.equal(go(ride(), 6, { steer: 0, brake: true }).v, 0);
  const w = go(ride(), 5, { steer: 1 }); assert.ok(w.x <= EDGE - w.wid / 2 + 1e-9 && w.x > 9);
});
test('steering crosses one lane in about half a second and settles straight', () => {
  const p = go(ride(), 4, { steer: 0 }), x0 = p.x; let t = 0; while (p.x > x0 - 3.4 && t < 3) { drive(p, STEP, { steer: -1 }); t += STEP; } assert.ok(t > .3 && t < .8, `${t}`);
  go(p, 1, { steer: 0 }); assert.ok(Math.abs(p.vx) < .05 && Math.abs(p.yaw) < .01);
});
test('drifting: brake and steer lets go, the nose turns in, letting go of the wheel ends it', () => {
  const p = go(ride(), 4, { steer: 0 }); p.x = -8; go(p, .5, { steer: 1, hand: true }); assert.ok(p.drifting); assert.ok(p.slip > .25, `slip ${p.slip}`);
  go(p, 1, { steer: 0 }); assert.ok(!p.drifting && Math.abs(p.slip) < .05);
  const q = go(ride(), 4, { steer: 0 }); go(q, .6, { steer: .5 }); assert.ok(!q.drifting, 'plain steering keeps its grip');
});
test('a wet road answers slower', () => { const a = go(ride(), 3, { steer: 0 }), b = go(ride(), 3, { steer: 0 }); a.x = b.x = 0; go(a, .3, { steer: 1 }); go(b, .3, { steer: 1 }, { wet: 1 }); assert.ok(b.x < a.x * .9); });

test('touch: side, nose, miss, and a turned car', () => {
  const box = (x, s, yaw = 0) => ({ x, s, len: 4.6, wid: 1.9, yaw });
  assert.equal(touch(box(0, 0), box(3.4, 0)), null); assert.equal(touch(box(0, 0), box(0, 4.7)), null);
  const side = touch(box(0, 0), box(1.8, .5)); assert.ok(side.x < -.99 && Math.abs(side.deep - .1) < 1e-6);
  const nose = touch(box(0, 0), box(.2, 4.5)); assert.ok(nose.s < -.99 && Math.abs(nose.deep - .1) < 1e-6);
  assert.ok(touch(box(0, 0), box(2.6, 0, Math.PI / 2)), 'a car across the road is wider'); assert.equal(touch(box(0, 0), box(3.3, 0, Math.PI / 2)), null);
  for (const [k, K] of Object.entries(KINDS)) { const me = { ...box(0, 0) }; assert.ok(touch(me, { x: 0, s: (K.len + 4.6) / 2 - .05, len: K.len, wid: K.wid }), k); assert.equal(touch(me, { x: 0, s: (K.len + 4.6) / 2 + .05, len: K.len, wid: K.wid }), null, k); assert.equal(touch(me, { x: (K.wid + 1.9) / 2 + .02, s: 0, len: K.len, wid: K.wid }), null, k); }
});
test('damage has three levels', () => {
  assert.equal(judge(3, false, false).level, 'scrape'); assert.equal(judge(18, true, false).level, 'solid'); assert.equal(judge(60, true, true).level, 'wreck');
  assert.ok(judge(3, false, false).harm < .05); assert.ok(judge(30, true, false).harm > judge(12, true, false).harm); assert.ok(judge(20, true, false, RIDES.cabrio.tough).harm < judge(20, true, false, RIDES.bike.tough).harm);
});
test('score: passes build the multiplier to 8, oncoming doubles, time and hits end it', () => {
  const s = new Score(), a = s.pass(.9, false); assert.equal(a.got, STAGES.passPoints); assert.equal(s.mult, 2); assert.equal(s.pass(.3, true).got, STAGES.hairPoints * 4);
  for (let i = 0; i < 12; i++) s.pass(.8, false); assert.equal(s.mult, STAGES.top); s.step(STAGES.chain + .1, 0, false); assert.equal(s.mult, 1);
  s.pass(.8); s.lose(); assert.equal(s.mult, 1); const p = s.points; s.step(.1, 10, true); assert.equal(s.points - p, 20);
});

test('traffic: nobody drives through anybody, in a long run at every density', () => {
  for (const level of [0, .5, 1]) {
    const T = new Traffic({ rand: dice(40 + level * 10), level }); T.fill(0, 30, { first: true }); let s0 = 0, worst = 0, moves = 0; const before = new Map();
    for (let i = 0; i < 120 * 90; i++) {
      T.step(STEP, null); s0 += 20 * STEP; if (i % 30 === 0) T.fill(s0, 20);
      if (i % 12) continue;
      for (const c of T.cars) { if (c.to !== c.lane && !before.get(c.id)) { moves++; assert.equal(c.signal, Math.sign(c.to - c.lane) * c.dir, 'signals first'); } before.set(c.id, c.to !== c.lane); }
      for (let a = 0; a < T.cars.length; a++) for (let b = a + 1; b < T.cars.length; b++) { const A = T.cars[a], B = T.cars[b], ds = (A.len + B.len) / 2 - Math.abs(A.s - B.s), dx = (A.wid + B.wid) / 2 - Math.abs(A.x - B.x); if (ds > 0 && dx > 0) worst = Math.max(worst, Math.min(ds, dx)); }
    }
    assert.ok(worst < .35, `level ${level}: overlap ${worst.toFixed(2)} m`); assert.ok(moves > 15, `level ${level}: only ${moves} lane changes`);
  }
});
test('traffic: taxis change lanes most, lorries hardly ever', () => {
  const T = new Traffic({ rand: dice(9), level: .4 }), n = { taxi: 0, saloon: 0, lorry: 0 }, met = { taxi: new Set(), saloon: new Set(), lorry: new Set() }, was = new Map(); T.fill(0, 30, { first: true }); let s0 = 0;
  for (let i = 0; i < 120 * 240; i++) { T.step(STEP, null); s0 += 26 * STEP; if (i % 30 === 0) T.fill(s0, 26); for (const c of T.cars) if (n[c.kind] !== undefined) { met[c.kind].add(c.id); const on = c.to !== c.lane; if (on && !was.get(c.id)) n[c.kind]++; was.set(c.id, on); } }
  const rate = k => n[k] / met[k].size; assert.ok(rate('taxi') > 2 * rate('saloon'), `${rate('taxi')} ${rate('saloon')}`); assert.ok(rate('lorry') < rate('saloon'));
});
test('there is always a way through on our side: a closed row ahead opens again', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const r = new Run({ seed, far: seed * 4000 }); r.contacts = r.hurt = () => {}; r.police.step = () => {}; let shut = 0, longest = 0, sum = 0; const sec = 60;
    // The player waits behind a closed row at the speed of the traffic, as anyone would.
    step(r, sec, { steer: 0 }, () => { r.player.x = 40; if (r.traffic.blocked(r.player.s, 1.9, 36)) { shut += STEP; sum += STEP; r.player.v = Math.min(r.player.v, 18); } else shut = 0; longest = Math.max(longest, shut); });
    if (process.env.SHOW) console.log(seed, longest.toFixed(1), (sum / sec).toFixed(2)); assert.ok(longest < 6, `seed ${seed}: shut for ${longest.toFixed(1)} s`); assert.ok(sum / sec < .3, `seed ${seed}: shut ${(sum / sec * 100).toFixed(0)} % of the time`);
  }
});

test('a close pass scores and fills the boost; a wide one does not', () => {
  for (const [x, want] of [[5.1 - 2.6, 1], [5.1 - 3.9, 0]]) { const r = quiet(); r.player.v = 38; r.player.boost = 0; r.player.x = x; const c = r.traffic.add('saloon', 4, 60, 18); c.want = 18; const seen = step(r, 5); assert.equal(seen.filter(e => e.type === 'pass').length, want, `x ${x}`); if (want) assert.ok(r.player.boost > .1); }
});
test('hits: a lane-mate rammed from behind hurts, head-on ends the run', () => {
  const r = quiet(), c = r.traffic.add('van', 4, 40, 12); c.want = 12; const seen = step(r, 4); assert.ok(seen.some(e => e.type === 'solid')); assert.ok(r.player.hp < .9 && r.player.hp > 0); assert.equal(r.state, 'play');
  const h = quiet(); h.player.x = laneX(2); h.traffic.add('saloon', 2, 120, 20); const end = step(h, 5); assert.equal(h.state, 'wrecked'); assert.ok(end.some(e => e.type === 'wrecked')); assert.ok(h.player.tumble);
});
test('hit a cop car and it flips, scores, and comes to rest on the road', () => {
  const r = quiet(); r.police.send = () => {}; const c = r.traffic.add('police', 4, 45, 14); c.want = 14; const seen = step(r, 14); assert.ok(seen.some(e => e.type === 'flip')); assert.ok(r.score.flips === 1 && r.police.heat > 0 || r.police.clear > 0);
  assert.ok(c.tumble.turned > 2.5, `rolled ${c.tumble.turned}`); assert.ok(c.tumble.asleep); assert.ok(Math.abs(c.x) <= EDGE && c.tumble.p[1] > .4 && c.tumble.p[1] < 1.3, `y ${c.tumble.p[1]}`); assert.equal(r.state, 'play');
});
test('tumble: every kind settles, nothing sinks or flies off', () => {
  for (const [k, K] of Object.entries(KINDS)) for (const n of [1, 2, 3]) { const r = dice(n * 7), b = new Tumble({ ...K, x: 0, s: 0 }, { v: [r.in(-6, 6), r.in(2, 6), -r.in(5, 45)], w: [r.in(-3, 3), r.in(-3, 3), r.in(-9, 9)] }); let t = 0, top = 0; while (!b.asleep && t < 15) { b.step(STEP); t += STEP; top = Math.max(top, b.p[1]); }
    assert.ok(b.asleep && t < 13.9, `${k} still moving after ${t}`); assert.ok(top < 9, `${k} flew to ${top}`); let low = 1; for (let i = 0; i < 8; i++) low = Math.min(low, b.p[1] + turn(b.q, [i & 1 ? b.half[0] : -b.half[0], i & 2 ? b.half[1] : -b.half[1], i & 4 ? b.half[2] : -b.half[2]])[1]); assert.ok(Math.abs(low) < .12, `${k} rests ${low}`); }
});

test('suspension: leans out of the turn, dives, squats, and settles', () => {
  const run = (side, along, sec = 1) => { const r = new Rig(); for (let t = 0; t < sec; t += STEP) r.step(STEP, side, along, 0, 5); return r; };
  assert.ok(run(12, 0).roll < -.02, 'turning right leans left'); assert.ok(run(-12, 0).roll > .02); assert.ok(run(0, -14).pitch < -.01, 'nose dives'); assert.ok(run(0, 14).pitch > .01, 'nose lifts');
  const r = run(20, -15); for (let t = 0; t < 3; t += STEP) r.step(STEP, 0, 0, 0, 5); assert.ok(Math.abs(r.roll) < .01 && Math.abs(r.pitch) < .01 && Math.abs(r.y) < .02);
  const drive2 = new Rig(); let peak = 0; for (let t = 0; t < 10; t += STEP) { drive2.step(STEP, 0, 0, 5, t * 38); peak = Math.max(peak, Math.abs(drive2.y)); } assert.ok(peak > .002 && peak < .06, `bumps ${peak}`);
});

test('police: racing past a patrol car brings a star and a chase; rolling past does not', () => {
  const a = quiet(), c = a.traffic.add('police', 5, 60, 18); a.player.x = laneX(3); c.want = 18; step(a, 6); assert.ok(a.police.stars >= 1); assert.ok(c.cop.chase);
  const b = quiet(), d = b.traffic.add('police', 5, 40, 18); b.player.x = laneX(3); d.want = 18; b.player.v = 30; step(b, 6, q => ({ steer: 0, brake: q.player.v > FAST - 4 })); assert.equal(b.police.stars, 0); assert.ok(d.s < b.player.s);
});
test('police: the arrest needs the full hold, and moving off breaks it', () => {
  const r = quiet(); r.police.add(2, 'test'); r.player.v = 0; const c = r.traffic.add('police', 4, -7, 0); r.police.chase(c); r.police.send = () => {}; let t = 0; step(r, 1.5, { steer: 0, brake: true }); assert.equal(r.state, 'play'); assert.ok(r.police.arrest > .3 && r.police.arrest < .8, `${r.police.arrest}`);
  while (r.state === 'play' && t < 5) { r.step(STEP, { steer: 0, brake: true }); t += STEP; } assert.equal(r.state, 'busted'); assert.ok(t > HOLD - 1.8 && t < HOLD);
  const q = quiet(); q.police.add(1, 'test'); q.police.arrest = .6; q.player.v = 30; step(q, 2); assert.equal(q.police.arrest, 0);
});
test('police: get away and the stars go out', () => { const r = quiet(); r.police.add(2, 'test'); r.police.send = () => {}; const seen = step(r, 16); assert.equal(r.police.stars, 0); assert.ok(seen.some(e => e.type === 'lost')); });
test('police: a rolling block leaves one lane open', () => {
  for (const seed of [1, 2, 3, 4]) { const r = new Run({ seed }); r.police.rollBlock(); const s = r.player.s + 330, here = r.traffic.cars.filter(c => c.dir > 0 && Math.abs(c.s - s) < 20); assert.equal(here.length, 3); assert.equal(new Set(here.map(c => c.lane)).size, 3); }
});

test('gears: up through all six under boost, down again on the brakes', () => {
  const p = go(ride(), 3, { steer: 0 }); p.boost = 1; let ups = 0; for (let t = 0; t < 3.4; t += STEP) { drive(p, STEP, { steer: 0, boost: true }, { top: 46 }); if (p.shifted > 0) ups++; assert.ok(p.rpm > .1 && p.rpm < 1.2, `${p.rpm}`); } assert.ok(ups >= 1 && p.gear >= 5, `gear ${p.gear}`);
  go(p, 9, { steer: 0, brake: true }); assert.equal(p.gear, 1);
});
test('the nose turns before the car moves over, and a short tap is only a nudge', () => {
  const p = go(ride(), 4, { steer: 0 }); go(p, .1, { steer: 1 }); assert.ok(p.yaw > Math.atan2(p.vx, p.v), 'nose leads'); const q = go(ride(), 4, { steer: 0 }), x = q.x; go(q, .08, { steer: -1 }); go(q, 1, { steer: 0 }); assert.ok(x - q.x > .1 && x - q.x < 1.4, `tap ${x - q.x}`);
});
test('slipstream: close behind a lorry the boost fills and the car is faster', () => {
  const r = quiet(); step(r, 3); const c = r.traffic.add('lorry', 3, r.player.s + 20, r.player.v); r.player.x = r.player.px = laneX(3); const b = r.player.boost, top = r.top; let said = false; for (let t = 0; t < 1.5; t += STEP) { c.s = r.player.s + 17; c.v = r.player.v; r.step(STEP, { steer: 0 }); said ||= r.take().some(e => e.type === 'draft'); } assert.ok(said && r.player.boost > b + .05 && r.top > top * 1.05);
});
test('high beams: a willing driver signals and moves over, an unwilling one stays, nobody moves into another car', () => {
  const at = (kind, answer, block) => { const r = quiet(); step(r, 3); const p = r.player, c = r.traffic.add(kind, 4, p.s + 45, 24); c.calm = 99; p.x = p.px = laneX(4); r.traffic.rand = Object.assign(() => answer ? 0 : .999, { in: (a, b) => (a + b) / 2 }); if (block) for (const l of [3, 5]) { const o = r.traffic.add('bus', l, c.s, 24); o.calm = 99; o.keep = c; }
    let signalled = false; const seen = []; for (let t = 0; t < 4; t += STEP) { p.v = 24; for (const o of r.traffic.cars) if (o.keep) { o.s = o.keep.s; o.v = o.keep.v; } r.step(STEP, { steer: 0, beam: t < .2 }); seen.push(...r.take()); signalled ||= c.signal !== 0; } return { c, signalled, seen }; };
  const yes = at('hatch', true); assert.equal(yes.seen.find(e => e.type === 'flash').answer, 'yes'); assert.ok(yes.signalled); assert.equal(yes.c.to, 5);
  const no = at('taxi', false); assert.equal(no.seen.find(e => e.type === 'flash').answer, 'no'); assert.equal(no.c.to, 4);
  assert.equal(at('hatch', true, true).c.to, 4, 'no room, no move');
});
test('high beams: across all drivers most of the cars move over and most taxis do not', () => {
  const share = kind => { let n = 0; for (let i = 0; i < 300; i++) { const T = new Traffic({ rand: dice(i + 1) }); T.add(kind, 4, 40, 20); if (T.flash({ x: laneX(4), s: 0, len: 4.4 }).answer === 'yes') n++; } return n / 300; }; assert.ok(share('saloon') > .55 && share('saloon') < .8); assert.ok(share('taxi') < .42); assert.equal(share('police'), 0);
});
test('drivers change their speed: some slow down, some push on, and they still keep their distance', () => {
  const T = new Traffic({ rand: dice(5) }), me = { x: 40, s: 0, v: 20, len: 4.4, wid: 1.9 }; T.fill(0, 20, { first: true }); const seen = new Map(); let hit = 0;
  for (let t = 0; t < 45; t += STEP) { me.s += 20 * STEP; T.step(STEP, me); if (Math.round(t / STEP) % 60) continue; for (const c of T.cars) { const q = seen.get(c.id) || { lo: 99, hi: 0, dabs: 0 }; q.lo = Math.min(q.lo, c.v); q.hi = Math.max(q.hi, c.v); seen.set(c.id, q); } for (let l = 0; l < 6; l++) { const row = T.cars.filter(c => c.lane === l && c.to === l).sort((a, b) => a.s - b.s); for (let i = 1; i < row.length; i++) if (row[i].s - row[i - 1].s < (row[i].len + row[i - 1].len) / 2 - .3) hit++; } }
  const swing = [...seen.values()].map(q => q.hi - q.lo); assert.ok(swing.filter(v => v > 4).length > swing.length * .4, 'most vary by more than 4 m/s'); assert.equal(hit, 0);
});
test('the horn: whoever was about to cut in stays in lane, and drivers ahead wake up', () => {
  const T = new Traffic({ rand: dice(3) }), c = T.add('hatch', 5, 15, 22); c.plan = 4; c.signal = -1; c.wait = 1; const me = { x: laneX(4), s: 0, len: 4.4 }; assert.equal(T.honk(me).held, 1); assert.equal(c.plan, 5); assert.equal(c.signal, 0);
  let faster = 0, aside = 0; for (let i = 0; i < 300; i++) { const Q = new Traffic({ rand: dice(i + 1) }); Q.add('saloon', 4, 30, 20); const m = Q.honk(me).moved; if (m === 'faster') faster++; if (m === 'aside') aside++; } assert.ok(faster > 90 && aside > 25 && faster + aside < 270, `${faster} ${aside}`);
  const far = new Traffic({ rand: dice(1) }); far.add('saloon', 4, 90, 20); assert.equal(far.honk(me).moved, null, 'too far to hear');
});
test('the lanes along the barriers have little traffic', () => {
  let edge = 0, rest = 0; for (let seed = 1; seed < 9; seed++) { const T = new Traffic({ rand: dice(seed) }); T.fill(0, 30, { first: true }); let s0 = 0; for (let i = 0; i < 120 * 30; i++) { T.step(STEP, null); s0 += 28 * STEP; if (i % 30 === 0) T.fill(s0, 28); } for (const c of T.cars) c.lane === -1 || c.lane === 6 ? edge++ : rest++; } assert.ok(edge > 8 && edge / 2 < rest / 6 * .45, `${edge / 2} a lane against ${rest / 6}`);
});
test('traffic comes in waves: light, medium and heavy all turn up, and they differ', () => {
  const T = new Traffic({ rand: dice(2) }); assert.equal(T.wave(0), 'medium'); for (let k = 0; k < 6; k++) assert.equal(new Set([1, 2, 3].map(i => T.wave((k * 3 + i) * 650 + 5))).size, 3);
  const n = { light: 0, medium: 0, heavy: 0 }, m = { ...n }; for (let seed = 1; seed < 25; seed++) { const Q = new Traffic({ rand: dice(seed) }); Q.fill(0, 30, { first: true }); for (let s = 0; s < 6500; s += 650) { Q.cars = []; Q.fill(s, 30, { first: true }); const w = Q.wave(s + 325); m[w]++; n[w] += Q.cars.filter(c => c.s > s + 120 && c.s < s + 520).length; } }
  const [l, d, h] = ['light', 'medium', 'heavy'].map(w => n[w] / m[w]); assert.ok(l * 1.3 < d && d * 1.2 < h, `${l.toFixed(1)} ${d.toFixed(1)} ${h.toFixed(1)}`);
});
test('stopping takes road: about one g once the pedal bites, and more in the wet', () => {
  const stop = wet => { const p = go(ride(), 8, { steer: 0 }), s = p.s; let t = 0; while (p.v > 0 && t < 12) { drive(p, STEP, { steer: 0, brake: true }, { wet }); t += STEP; } return p.s - s; }; const dry = stop(0), wet = stop(1); assert.ok(dry > 75 && dry < 105, `dry ${dry.toFixed(0)} m`); assert.ok(wet > dry * 1.25, `wet ${wet.toFixed(0)} m`);
});
test('the tyres slide in a drift and under the brake, stay quiet in calm driving, and slide less in the wet', () => {
  const most = (input, sec, wet = 0) => { const p = go(ride(), 4, { steer: 0 }); let m = 0; for (let t = 0; t < sec; t += STEP) { drive(p, STEP, typeof input === 'function' ? input(t) : input, { wet }); m = Math.max(m, p.scrub); } return [m, p]; };
  assert.equal(most({ steer: 0 }, 3)[0], 0); const lane = most(t => ({ steer: t < .35 ? .5 : 0 }), 2)[0]; assert.ok(lane < .3, `a calm lane change ${lane.toFixed(2)}`);
  const brake = most({ steer: 0, brake: true }, 1.5)[0], drift = most({ steer: 1, hand: true }, .9)[0], rain = most({ steer: 0, brake: true }, 1.5, 1)[0]; assert.ok(brake > .6, `brake ${brake.toFixed(2)}`); assert.ok(drift > .8, `drift ${drift.toFixed(2)}`); assert.ok(rain < brake * .5, `rain ${rain.toFixed(2)}`);
  const [, p] = most({ steer: 0, brake: true }, 9); assert.equal(p.scrub, 0, 'silent when stopped');
});
