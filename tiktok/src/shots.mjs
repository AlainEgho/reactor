// az 0 looks from side 1 (blue) towards side -1 (red). x -4.5..4.5 by file, z 4.5..-4.5 by row.
// Ranks: 1 spy, 2 scout, 3 engineer, 4 sergeant, 5 lieutenant, 6 captain, 7 major, 8 colonel, 9 general, 10 marshal, 11 mine, 12 flag.
// Times are seconds of film; speed says how fast the battle runs in them.
const NEAR = [35, 36, 37, 38, 39, 25, 26, 27, 28, 29, 17, 18, 19];
const D = (era, A, B, o = {}) => ({ era, hour: .05, dur: 2.8, lost: 4, clear: NEAR, speed: () => 1.7, duels: [[44, A, 54, B]], cam: t => ({ az: lerp(1.3, .98, t / 2.8), el: lerp(8, 6, t / 2.8), dist: lerp(5.8, 4.5, ease(t / 2.2)), x: -.5, y: .98, z: 0, fov: 40 }), acts: [[.1, H => H.play(44, 54)]], ...o });
export const SHOTS = {
  hook: { era: 1944, hour: .05, duels: [[44, 8, 54, 11]], clear: NEAR, dur: 5,
    cam: t => ({ az: lerp(1.42, 1.18, ease(t / 3)), el: lerp(8, 7, t / 4), dist: lerp(7.2, 5.2, ease(t / 2.6)), x: -.5, y: 1.15, z: lerp(-.05, -.12, ease(t / 2)), fov: 40 }),
    acts: [[.9, H => H.play(44, 54)]] },
  title: { era: 1944, hour: .03, dur: 6.8, from: 3.8, cam: t => ({ az: lerp(-.75, -.35, (t - 3) / 5), el: lerp(13, 9, (t - 3) / 5), dist: lerp(16, 13, (t - 3) / 5), x: 0, y: 2.8, z: 0, fov: 46 }), acts: [[.05, H => H.air.raid('bomber', false)]] },
  above: { era: 1944, hour: .2, dur: 2.6, lost: 3, cam: t => ({ az: lerp(.5, .12, ease(t / 2.4)), el: lerp(22, 44, ease(t / 2.4)), dist: lerp(11, 15.5, ease(t / 2.4)), x: 0, y: .4, z: 0, fov: 46 }), acts: [] },
  tanks: D(1944, 8, 7, { hour: .2, cam: t => ({ az: lerp(1.45, 1.12, t / 2.8), el: 7, dist: lerp(5.8, 4.8, ease(t / 2)), x: -.5, y: .95, z: 0, fov: 40 }) }),
  w1815: D(1815, 8, 6, { hour: .57 }),
  w1297: D(1297, 8, 6, { hour: .12 }),
  w30: D(30, 8, 6, { hour: .2 }),
  w2150: D(2150, 10, 8, { hour: .8, set: { time: 'night' } }),
  plant: D(2150, 7, 11, { hour: .1, dur: 3, cam: t => ({ az: lerp(1.3, 1.0, t / 3), el: 7, dist: lerp(5.4, 4.6, ease(t / 2)), x: -.5, y: 1.0, z: 0, fov: 40 }) }),
  missile: { era: 1944, hour: .24, dur: 3.2, lost: 3, clear: NEAR.concat(45, 44), known: [[-1, 54, 8, 1]], cam: t => ({ az: lerp(1.5, 1.25, t / 3), el: 8, dist: lerp(7.2, 5.8, t / 3), x: -.5, y: 1.5, z: -.5, fov: 44 }), acts: [[.1, H => H.fire('missile', 54, 54)]] },
  flag: D(1815, 6, 12, { hour: .57, speed: () => 1.5, dur: 3, lost: 6 }),
  eiffel: { era: 1815, hour: .8, set: { time: 'night' }, dur: 7.4, lost: 6, speed: t => t < 1.35 ? 2.15 : 1.15, cam: () => null, acts: [[.02, H => { H.world.birds.visible = false; H.triumph.start(1, undefined, 0); H.triumph.view(); H.stage.at = { ...H.stage.goal, az: H.stage.goal.az + .25 }; }]] },
};
