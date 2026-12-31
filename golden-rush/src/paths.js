// The road in numbers, and the lines cars follow on it. x is metres to the right of the double yellow line, s is metres along the bridge.
export const LANE = 3.4, LANES = 8, EDGE = 14.1; // EDGE: inner face of the barrier
export const laneX = i => (i - 2.5) * LANE;
export const laneDir = i => i > 2 ? 1 : -1; // 3 to 6 go our way, -1 to 2 come towards us; -1 and 6, along the barriers, are nearly empty
export const FIRST = -1, LAST = 6, quiet = i => i === FIRST || i === LAST;
export const nearLane = x => Math.max(FIRST, Math.min(LAST, Math.round(x / LANE + 2.5)));
export const OURS = [3, 4, 5, 6], THEIRS = [-1, 0, 1, 2];

// From one lane to the next without a jerk: position, slope and curvature all start and end at rest.
export const swing = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (u * 6 - 15) + 10);
export const swingSlope = u => u <= 0 || u >= 1 ? 0 : 30 * u * u * (u - 1) * (u - 1);

// Metres of road a lane change takes at speed v; bold drivers need less.
export const changeLength = (v, bold = 0) => Math.max(14, v * (2.5 - 1.1 * bold));

// Where a car is on its path, and which way it points (yaw > 0 is towards +x, seen in the car's own driving direction).
export function onPath(from, to, u, length, dir) {
  const a = laneX(from), b = laneX(to);
  return { x: a + (b - a) * swing(u), yaw: Math.atan((b - a) * swingSlope(u) / length) * dir };
}

// A repeatable random source, so a run can be played again exactly.
export function dice(seed = 1) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.in = (lo, hi) => lo + (hi - lo) * r(); r.of = list => list[Math.floor(r() * list.length)];
  return r;
}
