// Springs under the player's car. The body sits on four wheels, each with its own spring and damper; turning, braking and bumps push it about.
const WHEELS = [[-1, 1], [1, 1], [-1, -1], [1, -1]]; // left/right, front/back

// Expansion joints every 25 m, and the grain of the road between them.
export const bump = (x, s) => { const j = ((s % 25) + 25) % 25, d = Math.min(j, 25 - j); return (d < .6 ? .1 * (1 - d / .6) : 0) + .004 * Math.sin(s * 1.7 + x * 2.1) + .003 * Math.sin(s * .61 - x * 3.3); };

export class Rig {
  constructor({ len = 4.4, wid = 1.9, soft = 1 } = {}) {
    this.a = wid * .42; this.b = len * .31; this.k = 74 / soft; this.c = 9.4 / Math.sqrt(soft); this.soft = soft; // for one tonne on four wheels
    this.y = 0; this.vy = 0; this.roll = 0; this.vr = 0; this.pitch = 0; this.vp = 0; this.wheel = [0, 0, 0, 0];
  }
  // side: sideways acceleration (right is +), along: forward acceleration, both m/s².
  step(dt, side, along, x, s) {
    let fy = 0, mr = 0, mp = 0;
    WHEELS.forEach(([l, f], i) => {
      const road = bump(x + l * this.a, s + f * this.b); this.wheel[i] = road;
      // roll > 0 leans to the right (right side down), pitch > 0 lifts the nose.
      const h = this.y - l * this.a * this.roll + f * this.b * this.pitch, v = this.vy - l * this.a * this.vr + f * this.b * this.vp;
      const F = this.k * (road - h) - this.c * v; fy += F; mr -= F * l * this.a; mp += F * f * this.b;
    });
    side = Math.max(-26, Math.min(26, side)); along = Math.max(-20, Math.min(20, along));
    // The body leans out of the turn, squats on power and dives on the brakes.
    const ir = this.a * this.a * 1.1, ip = this.b * this.b * 1.1;
    this.vy += fy * dt; this.vr += (mr - side * 1.1) / ir * dt; this.vp += (mp + along * .62) / ip * dt;
    this.y += this.vy * dt; this.roll += this.vr * dt; this.pitch += this.vp * dt;
    const m = .2; if (Math.abs(this.roll) > m) { this.roll = Math.sign(this.roll) * m; this.vr *= .3; } if (Math.abs(this.pitch) > .11) { this.pitch = Math.sign(this.pitch) * .11; this.vp *= .3; } this.y = Math.max(-.12, Math.min(.16, this.y));
  }
  kick(roll = 0, pitch = 0, up = 0) { this.vr += roll; this.vp += pitch; this.vy += up; }
}
