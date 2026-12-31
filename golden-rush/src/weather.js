// The player chooses: 'off', 'showers' or 'always'. Showers come over about once a minute. Rain fills the road quickly; it dries slowly.
export class Weather {
  constructor() { this.reset(); }
  // hour: 'golden', 'sunset' or 'night'. At night the road starts wet, for the neon.
  reset(hour = 'golden', mode = 'showers') { this.mode = mode; const all = mode === 'always'; this.wet = mode === 'off' ? 0 : all ? .9 : hour === 'night' ? .82 : 0; this.rain = all ? 1 : 0; this.on = all; this.wait = hour === 'night' ? 30 : hour === 'sunset' ? 14 : 30; this.dark = hour === 'night'; }
  // Changed during a run: it clears up quickly, or comes on within seconds.
  choose(mode) { this.mode = mode; if (mode === 'showers') this.wait = this.on ? 18 : 6; }
  step(dt, sun) {
    if (this.mode !== 'showers') this.on = this.mode === 'always'; else {
    if ((this.wait -= dt) <= 0) { this.on = !this.on; this.wait = this.on ? 20 + Math.random() * 8 : 42 + Math.random() * 14; }
    if (!this.dark && sun < -2.5) { this.dark = true; this.on = true; this.wait = 22; } // one always arrives with the night
    }
    this.rain += ((this.on ? 1 : 0) - this.rain) * Math.min(1, dt * .45); if (this.rain < .004) this.rain = 0;
    this.wet = Math.max(0, Math.min(1, this.wet + (this.rain > .25 ? this.rain * .11 : this.mode === 'off' ? -.1 : -.0145) * dt));
  }
}
