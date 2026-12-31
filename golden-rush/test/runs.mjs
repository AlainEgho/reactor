// Whole runs by the test driver; runs-a and runs-b share the work so they go side by side.
import { Run, STEP } from '../src/run.js';
import { pilot } from './pilot.mjs';
export const drive = (seed, { limit = 200, far = 0, bold } = {}) => { const r = new Run({ seed, far }); let t = 0, bad = false; const seen = {}; while (r.state === 'play' && t < limit) { r.step(STEP, pilot(r, { bold })); for (const e of r.take()) seen[e.type] = (seen[e.type] || 0) + 1; t += STEP; bad ||= !Number.isFinite(r.player.x + r.player.s + r.player.v); } return { t, bad, seen, state: r.state, far: r.score.far, points: r.score.points, best: r.score.best }; };
