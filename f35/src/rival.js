// The rival of mission two: a character with moods, not a simulation. It stalks, overtakes, flies alongside, leads and at last stands and fights.
// It always knows a clear way: the safe line of the level. It leaves that line only where there is room.
import { clamp, ease, mix } from './math.js';
// Share of the level at which each scene begins.
export const ACTS = [[.085, 'enter'], [.11, 'chase'], [.225, 'lead'], [.365, 'beside'], [.43, 'chase'], [.52, 'stalk'], [.6, 'lead'], [.685, 'beside'], [.735, 'final']];

export class Rival {
  constructor(run) { this.run = run; this.hp = 100; this.act = 'away'; this.i = 0; this.on = false; this.t = 0; this.s = -500; this.lat = 0; this.y = 90; this.vx = this.vy = 0; this.bank = 0; this.pitch = 0; this.v = run.f.cruise; this.x = this.z = 0; this.yaw = 0; this.next = 2; this.volley = 0; this.hit = 0; this.spin = 0; this.shield = 0; this.roll = 0; this.boost = 0; }
  // Starting from a checkpoint: skip the scenes already played.
  skip(s) { const u = s / this.run.len; while (this.i < ACTS.length && ACTS[this.i][0] < u) { this.act = ACTS[this.i][1]; this.i++; } if (this.i) { this.on = true; if (this.act === 'enter') this.act = 'chase'; this.s = s - 60; this.hp = 100 - 55 * clamp(u / .735, 0, 1); } }
  go(act) { this.act = act; this.t = 0; this.next = 1.4; this.run.tell('act', { act }); if (act === 'enter') { this.on = true; this.s = this.run.s - 130; this.y = this.run.f.y + 75; this.lat = this.run.lat + 14; this.run.auto = 4.2; } if (act === 'final') { this.shield = 1; } }
  step(dt) {
    const r = this.run, u = r.s / r.len; this.t += dt; this.hit = Math.max(0, this.hit - dt * 4); this.shield = Math.max(0, this.shield - dt * .6); this.roll = Math.max(0, this.roll - dt); if (this.spin) return this.fall(dt); if (r.state === 'fly' && this.i < ACTS.length && u >= ACTS[this.i][0]) this.go(ACTS[this.i++][1]); if (!this.on) return;
    const a = this.act, k = Math.sin(this.t * 1.1), line = r.world.line; let ds = -55, dl = 0, dy = 0, hug = 0;
    if (a === 'enter') { ds = this.t < 1.8 ? mix(-130, 20, clamp((this.t - .4) / 1.3, 0, 1)) : mix(20, 110, clamp((this.t - 2.3) / 1.5, 0, 1)); dy = 60 * Math.max(0, 1 - this.t / 1.5) + 5; dl = 13 * Math.cos(this.t * 1.3); }
    if (a === 'chase') { ds = -62 + 12 * k; hug = .8; } if (a === 'stalk') { ds = -44 + 8 * k; hug = .55; }
    if (a === 'lead') { ds = 165 + 30 * Math.sin(this.t * .7); dl = 24 * Math.sin(this.t * 1.35); dy = 14 * Math.sin(this.t * .9 + 1); }
    if (a === 'beside') { ds = 16 + 14 * k; hug = .7; dl = (this.side ??= r.lat > 0 ? -1 : 1) * 31; dy = 5 * k; } else this.side = undefined;
    if (a === 'final') { ds = 135 + 40 * Math.sin(this.t * .8); dl = 25 * Math.sin(this.t * 1.6); dy = 16 * Math.sin(this.t * 1.15 + 1); }
    if (r.state !== 'fly' && r.state !== 'won') ds += 260;
    const want = r.s + ds, pull = clamp((want - this.s) * (a === 'enter' ? 3 : 1.15), -70, a === 'enter' ? 190 : 120); this.v = ease(this.v, r.v0 + pull, dt, .35); this.boost = ease(this.boost, pull > 26 ? 1 : 0, dt, .3); this.s += this.v * dt;
    const q = line.at(this.s), R = r.world.route, W = R.width(this.s) - 12; let l = mix(q.lat, r.lat, hug) + dl, y = mix(q.y, r.f.y, hug) + dy;
    // Never through the player: it passes at the side, or above where the way is narrow.
    if (Math.abs(this.s - r.s) < 46 && a !== 'enter') { const k = this.pass ??= this.lat > r.lat ? 1 : -1, e = r.lat + k * 29; if (Math.abs(e) < W) l = k > 0 ? Math.max(l, e) : Math.min(l, e); else y = r.f.y + 25; } else this.pass = undefined;
    // Is there room over there? If not, back to the line, which is clear.
    for (let n = 1; n >= 0; n -= .34) { const e = mix(q.lat, l, n), g = mix(q.y, y, n); if (n < .1 || (Math.abs(e) < W && g > 16 && g < R.roof(this.s) + 20 && line.room(this.s, e, g) > 12 && line.room(this.s + 30, e, g) > 12 && line.room(this.s + 65, e, g) > 12 && line.room(this.s + 100, e, g) > 11)) { l = e; y = g; break; } } if (a === 'enter' && this.t < 1.4) y = Math.max(y, q.y + dy);
    if (line.room(this.s + 12, this.lat, this.y) < 9 || line.room(this.s + 34, this.lat + this.vx * .2, this.y + this.vy * .2) < 8) { l = q.lat; y = q.y; } // too close to something: back to the line at once
    const ax = clamp((l - this.lat) * 9 - this.vx * 5, -150, 150), ay = clamp((y - this.y) * 9 - this.vy * 5, -150, 150); this.vx += ax * dt; this.vy += ay * dt; this.lat += this.vx * dt; this.y = Math.max(8, this.y + this.vy * dt); this.bank = ease(this.bank, clamp(ax * .011 + this.vx * .016, -1.2, 1.2), dt, .14); this.pitch = ease(this.pitch, clamp(this.vy / this.v, -.5, .5), dt, .12);
    const near = line.room(this.s + 5, this.lat, this.y); if (near < 7) { const k = Math.min(1, dt * (7 - near) * 2.2); this.lat = mix(this.lat, q.lat, k); this.y = mix(this.y, q.y, k); } if (a !== 'enter' && Math.abs(this.s - r.s) < 20) { const u = this.lat - r.lat, v = this.y - r.f.y, d = Math.hypot(u, v); if (d < 15) { const k = (15 - d) * 9 * dt, e = d > .5 ? [u / d, v / d] : [0, 1]; if (line.room(this.s, this.lat + e[0] * 5, this.y + e[1] * 5) > 4) { this.lat += e[0] * k; this.y += e[1] * k; } else this.y += k * (line.room(this.s, this.lat, this.y + 8) > 4 ? 1 : -1); } } const p = R.at(this.s, this.lat); this.x = p.x; this.z = p.z; this.yaw = p.h + Math.atan2(this.vx, this.v);
    if (r.state !== 'fly' || r.auto > 0) return; if ((this.next -= dt) < 0) this.attack(a);
  }
  // Glowing orbs in straight lines, always announced, never faster than one can dodge.
  attack(a) {
    const r = this.run; if (a === 'chase' || a === 'stalk') { if (this.volley <= 0) { this.volley = a === 'stalk' ? 3 : 4; this.aim = { lat: r.lat, y: r.f.y }; r.tell('behind', { side: Math.sign(this.lat - r.lat) || 1 }); this.next = .75; return; } this.volley--; const k = (this.volley % 2 ? 1 : -1) * (this.volley > 1 ? 11 : 0); r.shoot({ s: this.s + 8, lat: this.lat, y: this.y }, { s: this.s + 210, lat: this.aim.lat + k, y: this.aim.y }, this.v + 95, { foe: 'rival', hurt: 9 }); this.next = this.volley > 0 ? .2 : 2.6 + Math.random() * .9; if (this.volley <= 0) this.roll = .7; }
    else if (a === 'lead') { r.drop(this.s - 8, this.lat, this.y); this.next = 1.15; }
    else if (a === 'final') { this.volley = (this.volley + 1) % 6; if (this.volley < 3) { const n = 5; for (let i = 0; i < n; i++) r.shoot({ s: this.s - 8, lat: this.lat, y: this.y }, { s: this.s - 150, lat: this.lat + (i - 2) * 24, y: this.y + (this.volley - 1) * 16 }, -26, { foe: 'rival', hurt: 8 }); this.next = .85; } else if (this.volley === 3) { this.next = 1.6; this.roll = .7; } else { r.drop(this.s - 8, this.lat, this.y); this.next = .5; } }
    else this.next = 1;
  }
  // Until the last scene it always gets away.
  take(n) { if (!this.on || this.spin || this.act === 'enter') return false; const low = this.act === 'final' ? 0 : 38; if (this.hp <= low) { this.shield = 1; return 'shield'; } this.hp = Math.max(low, this.hp - n); this.hit = 1; if (this.hp <= 0) { this.spin = .001; this.run.tell('rivalDown', { x: this.x, y: this.y, z: this.z }); } return true; }
  fall(dt) { if (!this.on) return; this.spin += dt; this.v = ease(this.v, this.run.v0 * .9, dt, .6); this.s += this.v * dt; this.vy -= 20 * dt; this.y += this.vy * dt; this.bank += dt * (3 + this.spin * 4); this.pitch = ease(this.pitch, -.5, dt, .8); const q = this.run.world.line.at(this.s); this.lat = ease(this.lat, q.lat, dt, .8); const p = this.run.world.route.at(this.s, this.lat); this.x = p.x; this.z = p.z; if (this.spin > 2.3 || this.y < 4) { this.on = false; this.run.tell('rivalGone', { x: this.x, y: Math.max(4, this.y), z: this.z }); } }
}
