// A driver for the tests: looks down each lane, steers for the one with the most road, brakes when it has to.
import { laneX, OURS } from '../src/paths.js';
export function pilot(run, { bold = 1, boost = false } = {}) {
  const p = run.player; let best = -1e9, at = p.x;
  const room = x => { let far = 150; for (const c of run.traffic.cars) { const d = c.s - p.s - (c.len + p.len) / 2; if (d < -8 - c.len || Math.abs(c.x - x) > (c.wid + p.wid) / 2 + .25) continue; const shut = Math.max(.1, p.v - c.v * c.dir); far = Math.min(far, d < 0 ? -20 : d * Math.min(1.4, 18 / shut + .3)); } return far; };
  const block = x => run.traffic.cars.some(c => Math.abs(c.s - p.s) < (c.len + p.len) / 2 + 2.5 && (c.x - p.x) * (x - p.x) > 0 && Math.abs(c.x - p.x) < Math.abs(x - p.x) + 2);
  for (const l of OURS) { const x = laneX(l), v = room(x) - Math.abs(x - p.x) * 2.2 - (block(x) ? 200 : 0); if (v > best) { best = v; at = x; } }
  const here = room(p.x);
  return { steer: Math.max(-1, Math.min(1, (at - p.x) * .7 - p.vx * .12)), brake: here < 13 * bold && p.v > 12, boost: boost && here > 90 && p.boost > .3, hand: false };
}
