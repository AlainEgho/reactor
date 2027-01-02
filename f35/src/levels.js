// The four missions: the way, what stands on it, the light, the weather and what comes flying.
// sun: height in degrees at the start and at the end. az: where it stands, degrees right of the way out. fog: haze per metre.
const DOWN = { road: 25 };
export const LEVELS = [
  {
    id: 1, name: 'City Flight', story: 'Your first flight over the city. Cross the bay, thread the avenues and bring the F35 to the airport.', goal: 'Reach the airport', win: 'Welcome to the city', seed: 41, speed: 104, tune: 0,
    sun: [17, 9], az: -52, fog: .00012, mist: .00026, wet: 0, rain: 0,
    segs: [
      { len: 1000, turn: 0, w: 96, road: 0, water: 95, d: 'bay', ceil: 165 }, { len: 1100, turn: 14, w: 66, d: 'down', ...DOWN }, { len: 1300, turn: -42, w: 62, d: 'down', ...DOWN, ceil: 150 }, { len: 1700, turn: 40, w: 72, road: 0, water: 46, d: 'mid' },
      { len: 1200, turn: -30, w: 74, road: 24, d: 'home', ceil: 130 }, { len: 1300, turn: 26, w: 70, road: 26, d: 'build', ceil: 150 }, { len: 820, turn: 0, w: 48, road: 26, d: 'down', ceil: 44 }, { len: 1700, turn: -36, w: 64, d: 'down', ...DOWN }, { len: 1600, turn: 0, w: 118, road: 30, d: 'air', ceil: 170 },
    ],
    parts: [
      { k: 'hang', s: 640, y: 58 }, { k: 'ad', s: 1420, side: -1, y: 52 }, { k: 'sky', s: 1900, y: 104 }, { k: 'mast', s: 2200, side: 1 }, { k: 'sky', s: 2560, y: 62 }, { k: 'ad', s: 2900, side: 1, y: 60, w: 40, h: 24 },
      { k: 'truss', s: 3620, y: 30 }, { k: 'truss', s: 4220, y: 52, col: '#8a3f30' }, { k: 'hang', s: 4820, y: 44, h: 120, col: '#d6d2c6' }, { k: 'mast', s: 5300, side: -1, h: 190 },
      { k: 'crane', s: 6560, side: 1 }, { k: 'crane', s: 6860, side: -1, h: 104, load: .5 }, { k: 'crane', s: 7220, side: 1, h: 130, load: .7 }, { k: 'crane', s: 7460, side: -1, h: 112, tip: .1 },
      { k: 'tunnel', s0: 7800, s1: 8280, h: 56 }, { k: 'sky', s: 8760, y: 92 }, { k: 'ad', s: 8900, side: -1, y: 44, w: 44, h: 26 }, { k: 'sky', s: 9080, y: 48 }, { k: 'sky', s: 9420, y: 112 }, { k: 'sky', s: 9700, y: 70 }, { k: 'airport', s0: 10250, s1: 11500 },
    ],
    gates: [500, 1700, 3000, 4500, 5900, 7000, 8550, 9950, 11500],
    menu: { orb: 3, balloon: 4, drone: 3, convoy: 2, mine: 1, fence: .5 }, from: 1300, every: [190, 130], shots: .35,
  },
  {
    id: 2, name: 'The Rival', story: 'Someone else owns this sky. A crimson aircraft has locked onto your slipstream, and it will not let you leave.', goal: 'Outfly the rival', win: 'The sky is yours', seed: 77, speed: 114, tune: 1, rival: true,
    sun: [5.5, -5], az: 34, fog: .00015, mist: .0004, wet: .35, rain: 0,
    segs: [
      { len: 1000, turn: 0, w: 74, d: 'down', ...DOWN }, { len: 1500, turn: -42, w: 64, d: 'down', ...DOWN, ceil: 150 }, { len: 1800, turn: 52, w: 74, road: 0, water: 50, d: 'mid' }, { len: 1300, turn: -28, w: 62, d: 'future', ...DOWN }, { len: 1500, turn: -36, w: 76, road: 34, d: 'mid', ceil: 140 },
      { len: 860, turn: 0, w: 48, road: 26, d: 'down', ceil: 44 }, { len: 1700, turn: 46, w: 68, d: 'future', ...DOWN }, { len: 3000, turn: -24, w: 84, road: 0, water: 62, d: 'down' }, { len: 900, turn: 0, w: 96, road: 0, water: 80, d: 'mid' },
    ],
    parts: [
      { k: 'sky', s: 1240, y: 96 }, { k: 'ad', s: 1450, side: 1, y: 50, w: 42, h: 26 }, { k: 'sky', s: 1700, y: 54 }, { k: 'island', s: 2060, lat: -18, w: 24 }, { k: 'sky', s: 2330, y: 116 }, { k: 'truss', s: 2900, y: 34 }, { k: 'hang', s: 3480, y: 60, h: 138, col: '#3f6a66' }, { k: 'truss', s: 3960, y: 46, piers: [0] },
      { k: 'ring', s: 4700, neon: '#ff2f7d' }, { k: 'sky', s: 5050, y: 76, neon: '#21d4ff', st: 5, glow: 2 }, { k: 'sky', s: 5330, y: 40, neon: '#ff2f7d', st: 5, glow: 1 }, { k: 'road', s0: 5700, s1: 6940, lat: -6, y: 26 }, { k: 'crane', s: 6200, side: 1, h: 126, load: .4 }, { k: 'ad', s: 6500, side: -1, y: 56, w: 44, h: 28 }, { k: 'sky', s: 6760, y: 96 },
      { k: 'tunnel', s0: 7260, s1: 7780, h: 56, neon: '#ff3d6e' }, { k: 'ring', s: 8240, neon: '#21d4ff' }, { k: 'island', s: 8700, lat: 16, w: 24, glow: 1 }, { k: 'sky', s: 9080, y: 62, neon: '#ffb020', st: 5, glow: 3 }, { k: 'sky', s: 9380, y: 110, neon: '#7a5cff', st: 5, glow: 4 }, { k: 'hang', s: 10200, y: 50, h: 150 }, { k: 'truss', s: 11000, y: 40, piers: [-.55, .55] }, { k: 'hang', s: 11900, y: 66, h: 165, col: '#d6d2c6' },
    ],
    gates: [700, 2200, 3700, 5200, 6850, 8450, 9700, 11300, 12900],
    menu: { orb: 3, balloon: 2, drone: 3, mine: 2, fence: 1 }, from: 1500, every: [230, 190], shots: .5,
  },
  {
    id: 3, name: 'Sky Inferno', story: 'The furnace district never sleeps, and tonight it is out of control. Smoke, steel and pillars of fire stand between you and the clear air.', goal: 'Cross the furnace district', win: 'Out of the fire', seed: 133, speed: 124, tune: 2,
    sun: [-7, -9], az: 20, fog: .00036, mist: .0012, wet: .2, rain: .0, glow: '#ff5a1e', smog: true, gusts: 1,
    segs: [
      { len: 1000, turn: 0, w: 78, road: 24, d: 'work' }, { len: 1500, turn: 44, w: 64, road: 24, d: 'work', ceil: 140 }, { len: 1400, turn: -50, w: 62, road: 24, d: 'work', ceil: 140 }, { len: 820, turn: 0, w: 46, road: 24, d: 'work', ceil: 42 }, { len: 1700, turn: -30, w: 68, road: 0, water: 40, d: 'work' },
      { len: 1500, turn: 56, w: 60, road: 24, d: 'future', ceil: 150 }, { len: 1500, turn: -46, w: 64, road: 24, d: 'work', ceil: 140 }, { len: 2000, turn: 20, w: 80, road: 24, d: 'work' }, { len: 800, turn: 0, w: 100, road: 24, d: 'work' },
    ],
    parts: [
      { k: 'plant', s: 300, side: 1 }, { k: 'cool', s: 620, side: -1 }, { k: 'plant', s: 860, side: 1 }, { k: 'pipes', s: 1150, y: 44 }, { k: 'plant', s: 1340, side: -1 }, { k: 'stack', s: 1500, lat: -22 }, { k: 'pipes', s: 1740, y: 78 }, { k: 'stack', s: 1960, lat: 20, fire: true }, { k: 'pipes', s: 2240, y: 36, n: 4 },
      { k: 'plant', s: 2460, side: 1 }, { k: 'stack', s: 2640, lat: -30 }, { k: 'stack', s: 2800, lat: 26 }, { k: 'pipes', s: 3060, y: 92 }, { k: 'stack', s: 3260, lat: 0, h: 170, fire: true }, { k: 'plant', s: 3460, side: -1 }, { k: 'pipes', s: 3640, y: 56 }, { k: 'tunnel', s0: 4080, s1: 4560, h: 54, neon: '#ff5a24', col: '#4a403a' },
      { k: 'crane', s: 4960, side: 1, h: 112, load: .5 }, { k: 'truss', s: 5240, y: 50, col: '#7a4a2c' }, { k: 'crane', s: 5480, side: -1, h: 124, load: .62 }, { k: 'plant', s: 5700, side: 1 }, { k: 'crane', s: 5960, side: 1, h: 106, load: .4, tip: -.35 }, { k: 'truss', s: 6240, y: 30, col: '#7a4a2c', piers: [0] },
      { k: 'ring', s: 6620, neon: '#ff5a24' }, { k: 'sky', s: 6900, y: 60, neon: '#ff5a24', st: 5, glow: 6 }, { k: 'sky', s: 7120, y: 104, neon: '#ffb020', st: 5, glow: 3 }, { k: 'island', s: 7440, lat: 12, w: 24, glow: 6 }, { k: 'sky', s: 7700, y: 44, neon: '#ff5a24', st: 5, glow: 6 }, { k: 'pipes', s: 8080, y: 66 }, { k: 'stack', s: 8300, lat: 24, fire: true }, { k: 'stack', s: 8480, lat: -24, fire: true }, { k: 'cool', s: 8600, side: 1 }, { k: 'pipes', s: 8760, y: 40, n: 4 }, { k: 'stack', s: 9020, lat: 4, h: 165 }, { k: 'pipes', s: 9300, y: 98 },
      { k: 'plant', s: 9560, side: 1 }, { k: 'plant', s: 9700, side: -1 }, { k: 'stack', s: 9900, lat: -34, fire: true }, { k: 'stack', s: 10060, lat: 30, fire: true }, { k: 'pipes', s: 10300, y: 52, n: 4 }, { k: 'plant', s: 10500, side: -1 }, { k: 'cool', s: 10800, side: 1 }, { k: 'plant', s: 11000, side: -1 }, { k: 'plant', s: 11250, side: 1 },
    ],
    gates: [700, 2100, 3520, 4850, 6000, 7300, 8650, 9800, 11000, 11900],
    menu: { orb: 2.5, drone: 2, convoy: 2, mine: 3, fence: 2, vent: 4, pylon: 2 }, from: 900, every: [165, 115], shots: .8,
  },
  {
    id: 4, name: 'Final Horizon', story: 'The last storm stands over Horizon City, and its Core is waking. Fly through the heart of it and bring back the morning.', goal: 'Break the Core and reach the horizon', win: 'The horizon is yours', seed: 205, speed: 130, tune: 3, core: true,
    sun: [-5.5, -3.2], az: -12, fog: .0002, mist: .0007, wet: .85, rain: .75, storm: true, gusts: .7,
    segs: [
      { len: 1100, turn: 0, w: 86, d: 'future', ...DOWN }, { len: 1500, turn: -46, w: 64, d: 'future', ...DOWN }, { len: 1600, turn: 52, w: 66, d: 'future', ...DOWN }, { len: 960, turn: 0, w: 46, road: 26, d: 'future', ceil: 42 }, { len: 1600, turn: -54, w: 64, d: 'future', ...DOWN }, { len: 1800, turn: 44, w: 76, road: 0, water: 52, d: 'future' },
      { len: 1500, turn: -32, w: 60, d: 'future', ...DOWN, ceil: 150 }, { len: 2700, turn: 15, w: 92, road: 0, water: 60, d: 'future', ceil: 170 }, { len: 1500, turn: 0, w: 160, road: 0, water: 150, d: 'sea', ceil: 230 },
    ],
    parts: [
      { k: 'ring', s: 520, neon: '#21d4ff' }, { k: 'sky', s: 1000, y: 84, neon: '#7a5cff', st: 5, glow: 4 }, { k: 'ad', s: 1260, side: 1, y: 54, w: 48, h: 30 }, { k: 'island', s: 1480, lat: -16, w: 26, glow: 2 }, { k: 'sky', s: 1760, y: 50, neon: '#21d4ff', st: 5, glow: 2 }, { k: 'sky', s: 1980, y: 108, neon: '#ff2f7d', st: 5, glow: 1 }, { k: 'island', s: 2280, lat: 14, w: 26, glow: 1 },
      { k: 'ring', s: 2740, neon: '#7a5cff' }, { k: 'ring', s: 2940, neon: '#7a5cff' }, { k: 'ring', s: 3140, neon: '#7a5cff' }, { k: 'sky', s: 3420, y: 66, neon: '#3dffa2', st: 5, glow: 5 }, { k: 'island', s: 3700, lat: -22, w: 22, glow: 5 }, { k: 'island', s: 3880, lat: 22, w: 22, glow: 5 }, { k: 'tunnel', s0: 4400, s1: 4980, h: 54, neon: '#21d4ff', col: '#37424c' },
      { k: 'sky', s: 5360, y: 96, neon: '#ffb020', st: 5, glow: 3 }, { k: 'sky', s: 5560, y: 44, neon: '#ffb020', st: 5, glow: 3 }, { k: 'island', s: 5860, lat: 0, w: 28, glow: 3 }, { k: 'sky', s: 6180, y: 72, neon: '#ff2f7d', st: 5, glow: 1 }, { k: 'sky', s: 6480, y: 116, neon: '#21d4ff', st: 5, glow: 2 }, { k: 'hang', s: 7060, y: 52, h: 170, col: '#39424c' }, { k: 'truss', s: 7560, y: 38, col: '#39424c' }, { k: 'ring', s: 7960, neon: '#ffb020' }, { k: 'truss', s: 8280, y: 60, col: '#39424c', piers: [0] },
      { k: 'sky', s: 8720, y: 58, neon: '#7a5cff', st: 5, glow: 4 }, { k: 'island', s: 8980, lat: -14, w: 22, glow: 4 }, { k: 'sky', s: 9200, y: 102, neon: '#7a5cff', st: 5, glow: 4 }, { k: 'island', s: 9440, lat: 16, w: 22, glow: 2 }, { k: 'sky', s: 9700, y: 48, neon: '#21d4ff', st: 5, glow: 2 }, { k: 'ring', s: 10300, r: 84, y: 70, neon: '#ff2f7d' }, { k: 'ring', s: 10900, r: 84, y: 70, neon: '#ff5a24' }, { k: 'ring', s: 11500, r: 84, y: 70, neon: '#ffb020' },
    ],
    gates: [800, 2100, 3280, 4250, 5200, 6350, 7800, 9050, 10150, 11300, 13100],
    menu: { orb: 2, drone: 2, convoy: 2.5, mine: 2, fence: 2.5, pylon: 3 }, from: 950, every: [150, 105], shots: 1,
  },
];
export const shoreOf = l => l.id === 1 ? -1040 : null;
