// What is remembered between visits. Anything missing, broken or out of range falls back to a fresh start, so a damaged save can never stop the game.
const KEY = 'f35:save', N = 4;
const SET = { sfx: 80, music: 60, mute: false, quality: ['auto', 'high', 'medium', 'low'], updown: ['speed', 'climb'], invert: false, mouse: true, assist: true, calm: false, autofire: false, hour: ['story', 'day', 'sunset', 'night'], stick: ['left', 'right'], view: 0 };
const first = v => Array.isArray(v) ? v[0] : v;
export const fresh = () => ({ v: 1, open: 1, best: Array(N).fill(0), medal: Array(N).fill(0), runs: [], won: {}, pick: { plane: 'vanguard', livery: 'ghost', trim: 'amber', bolt: 'lime' }, set: Object.fromEntries(Object.entries(SET).map(([k, v]) => [k, first(v)])), told: false, flights: 0 });
const int = (v, lo, hi, d) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;
export function repair(o) {
  const d = fresh(); if (!o || typeof o !== 'object') return d; d.open = int(o.open, 1, N, 1); for (const k of ['best', 'medal']) if (Array.isArray(o[k])) d[k] = d[k].map((_, i) => int(o[k][i], 0, k === 'best' ? 1e9 : 3, 0));
  if (Array.isArray(o.runs)) d.runs = o.runs.filter(r => r && Number.isFinite(r.points) && r.level >= 1 && r.level <= N).map(r => ({ points: int(r.points, 0, 1e9, 0), level: int(r.level, 1, N, 1), plane: String(r.plane || 'vanguard').slice(0, 20), at: int(r.at, 0, 1e14, 0), won: !!r.won })).sort((a, b) => b.points - a.points).slice(0, 10);
  if (o.won && typeof o.won === 'object') for (const [k, v] of Object.entries(o.won)) if (v && /^[a-z]{2,16}$/.test(k)) d.won[k] = true; if (o.pick && typeof o.pick === 'object') for (const k of Object.keys(d.pick)) if (typeof o.pick[k] === 'string' && /^[a-z]{2,16}$/.test(o.pick[k])) d.pick[k] = o.pick[k];
  if (o.set && typeof o.set === 'object') for (const [k, w] of Object.entries(SET)) { const v = o.set[k]; if (Array.isArray(w) ? w.includes(v) : typeof w === 'boolean' ? typeof v === 'boolean' : Number.isFinite(v)) d.set[k] = typeof w === 'number' ? int(v, 0, 100, w) : v; } d.told = !!o.told; d.flights = int(o.flights, 0, 1e9, 0); return d;
}
export function load(box = globalThis.localStorage) { try { return repair(JSON.parse(box.getItem(KEY))); } catch { return fresh(); } }
export function store(s, box = globalThis.localStorage) { try { box.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; /* private window or full */ } }
export const MEDAL = [[30000, 75000, 150000], [40000, 110000, 220000], [35000, 95000, 190000], [30000, 75000, 150000]], MEDALS = ['', 'Bronze', 'Silver', 'Gold'];
export const medalOf = (level, pts) => MEDAL[level - 1].filter(v => pts >= v).length;
// What one can be proud of. test: looks at a finished flight.
export const HONOURS = {
  wings: ['First wings', 'Complete City Flight', r => r.L.id === 1 && r.state === 'won'], rings: ['Needle and thread', 'Fly through every ring of a mission', r => r.state === 'won' && r.score.rings === r.gates.length], ace: ['Ace', 'Bring down 40 targets in one flight', r => r.score.kills >= 40], chain: ['Unbroken', 'Reach a ×8 chain', r => r.score.best >= 8], clean: ['Not a scratch', 'Complete a mission without damage', r => r.state === 'won' && !r.from && r.score.hurt === 0], close: ['Paint on the walls', '25 close passes in one flight', r => r.score.close >= 25], style: ['Show-off', 'Fire flares through three rings in one flight', r => r.score.style >= 3], rival: ['Two enter', 'Defeat the rival', r => r.L.id === 2 && r.rival?.hp <= 0], inferno: ['Fireproof', 'Complete Sky Inferno', r => r.L.id === 3 && r.state === 'won'], horizon: ['Final horizon', 'Complete the last mission', r => r.L.id === 4 && r.state === 'won'],
};
