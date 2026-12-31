// All sound is made in the browser: engine, wind, tyres, rain, sirens, horns, crashes and an original tune. No files.
import { MOTORS, BANDS, bandRpm, engineBand, crackle, hornLoop } from './motor.js';
let ac, out, fx, tune, loops, on = true, music = true, timer = 0, beat = 0, next = 0, calm = false, load0 = .5;
const hz = m => 440 * 2 ** ((m - 69) / 12);

// Tyres screech because the rubber sticks and lets go hundreds of times a second: two harsh notes that never hold still, with noise on top.
function squealer() { const q = loops.squeal = { g: ac.createGain(), f: ac.createBiquadFilter(), o: [] }, w = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain(); w.buffer = loops.n; w.loop = true; w.playbackRate.value = .5; wf.type = 'lowpass'; wf.frequency.value = 42; wg.gain.value = 900; w.connect(wf); wf.connect(wg); w.start(); q.f.type = 'bandpass'; q.f.frequency.value = 1500; q.f.Q.value = .8; q.g.gain.value = 0; for (const [k, a] of [[1, .6], [1.083, .5], [2.31, .22]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 700 * k; g.gain.value = a; wg.connect(o.frequency); o.connect(g); g.connect(q.f); o.start(); q.o.push([o, k]); } q.f.connect(q.g); q.g.connect(fx); }
function noise(len = 2, fade = 0) { const n = Math.ceil(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (fade ? (1 - i / n) ** fade : 1); return b; }
function loop(freq, q, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = loops.n; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(fx); s.start(0, Math.random()); return { f, g }; }
// Engines and horns come from motor.js as finished waves; here they are blended and played.
const made = {}, wave = d => { const b = ac.createBuffer(1, d.length, ac.sampleRate); b.getChannelData(0).set(d); return b; };
const parts = kind => made[kind] ??= { bands: Array.from({ length: BANDS }, (_, i) => [0, 1].map(load => { const { data, rpm } = engineBand(kind, bandRpm(MOTORS[kind], i), load, ac.sampleRate); return { buffer: wave(data), rpm }; })), pops: [1, 3, 5, 7].map(n => wave(crackle(kind, ac.sampleRate, n, n + 2))), horn: wave(hornLoop(kind, ac.sampleRate)) };
const RED = { sport: 8000, cabrio: 5600, bike: 13000 };
function horn(on, kind) {
  const h = loops.horn, t = ac.currentTime; if (on && !h) { const g = ac.createGain(), s = ac.createBufferSource(); s.buffer = parts(kind).horn; s.loop = true; s.playbackRate.setValueAtTime(.965, t); s.playbackRate.setTargetAtTime(1, t, .018); g.gain.value = 0; s.connect(g); g.connect(loops.near); s.start(); to(g.gain, kind === 'bike' ? .55 : .85, .011); loops.horn = { g, s }; }
  else if (!on && h) { to(h.g.gain, 0, .022); h.s.stop(t + .25); loops.horn = null; }
}
// Every stretch runs all the time, started together and always at the same revs, so the bangs of two neighbours fall on the same moment and the blend is seamless.
function mount(kind) {
  const e = loops.engine; if (e.kind === kind) return; e.kind = kind; for (const b of e.set) for (const v of b.on) { v.s.stop(); v.g.disconnect(); }
  const t = ac.currentTime + .03, rpm = e.rpm = RED[kind] * .2; e.set = parts(kind).bands.map(pair => ({ rpm: pair[1].rpm, on: pair.map(({ buffer, rpm: own }) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rpm / own; g.gain.value = 0; s.connect(g); g.connect(e.f); s.start(t); return { s, g, own }; }) }));
}
function rev(kind, share, load) {
  const e = loops.engine, rpm = Math.max(MOTORS[kind].revs[0] * .8, share * RED[kind]) * (1 + .003 * Math.sin(ac.currentTime * 23) + .002 * Math.sin(ac.currentTime * 61)), n = e.set.length; let i = 0; while (i < n - 2 && rpm > e.set[i + 1].rpm) i++; const k = Math.max(0, Math.min(1, Math.log(rpm / e.set[i].rpm) / Math.log(e.set[i + 1].rpm / e.set[i].rpm)));
  e.set.forEach((b, j) => { const w = j === i ? 1 - k : j === i + 1 ? k : 0; b.on.forEach((v, foot) => { to(v.s.playbackRate, rpm / v.own, .03); to(v.g.gain, w * (foot ? load : 1 - load), .03); }); });
}
function bang(n, vol) { const e = loops.engine; if (!e.kind) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = parts(e.kind).pops[n]; s.playbackRate.value = .92 + Math.random() * .16; g.gain.value = vol; s.connect(g); g.connect(loops.near); s.start(); }
// The bridge answers: a short echo off the steel and the road.
function echo() { const n = ac.sampleRate * .8 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate; low += ((Math.random() * 2 - 1) - low) * .35; d[i] = t < .012 ? 0 : low * Math.exp(-t * 7.5); } for (const [t, a] of [[.019 + c * .004, .8], [.037 - c * .006, .55], [.071 + c * .009, .4]]) d[t * ac.sampleRate | 0] += a; } const v = ac.createConvolver(); v.buffer = b; return v; }
function boot() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); out = ac.createGain(); out.gain.value = on ? .6 : 0; const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; out.connect(c); c.connect(ac.destination); fx = ac.createGain(); fx.connect(out); tune = ac.createGain(); tune.gain.value = music ? .3 : 0; tune.connect(out);
  loops = { n: noise(3) }; loops.wind = loop(500, .5); loops.tyre = loop(1750, 2.2); squealer(); loops.rain = loop(3800, .4); loops.wet = loop(5200, .7, 'highpass'); loops.traffic = loop(180, .6);
  const near = loops.near = ac.createGain(), room = loops.room = ac.createGain(), v = echo(); room.gain.value = .16; near.connect(fx); near.connect(room); room.connect(v); v.connect(fx);
  const e = loops.engine = { f: ac.createBiquadFilter(), g: ac.createGain(), set: [] }; e.f.type = 'lowpass'; e.f.Q.value = .5; e.f.frequency.value = 16000; e.g.gain.value = 0; e.f.connect(e.g); e.g.connect(near); mount('sport');
  const s = loops.siren = { o: ac.createOscillator(), l: ac.createOscillator(), lg: ac.createGain(), g: ac.createGain(), f: ac.createBiquadFilter(), p: ac.createStereoPanner() }; s.o.type = 'sawtooth'; s.o.frequency.value = 880; s.l.type = 'triangle'; s.l.frequency.value = .32; s.lg.gain.value = 330; s.f.type = 'bandpass'; s.f.frequency.value = 1100; s.f.Q.value = 1.2; s.g.gain.value = 0; s.l.connect(s.lg); s.lg.connect(s.o.frequency); s.o.connect(s.f); s.f.connect(s.g); s.g.connect(s.p); s.p.connect(fx); s.o.start(); s.l.start();
}
const to = (p, v, t = .08) => p.setTargetAtTime(v, ac.currentTime, t);
function tone(f, t, len, vol, type = 'sine', dest = fx, slide) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + .03); return g; }
function hiss(t, len, freq, vol, q = 1, type = 'bandpass', dest = fx, slide, pan) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = loops.n; f.type = type; f.frequency.setValueAtTime(freq, t); if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + len); f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); if (pan !== undefined) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(dest); } else g.connect(dest); s.start(t, Math.random() * 2); s.stop(t + len + .02); }

const ONE = {
  pass({ mult = 1, hair, side = 0 }) { const t = ac.currentTime; hiss(t, .34, 1500, .5, .9, 'bandpass', fx, 260, side * .8); const n = 69 + [0, 3, 5, 7, 10, 12, 15, 17, 19][Math.min(8, mult)]; tone(hz(n), t, .3, .14, 'triangle'); tone(hz(n + 12), t + .05, .34, .08, 'sine'); if (hair) tone(hz(n + 19), t + .1, .5, .09, 'sine'); },
  whoosh({ side = 0, big }) { hiss(ac.currentTime, big ? .7 : .4, big ? 700 : 1100, big ? .5 : .28, .8, 'bandpass', fx, 160, side * .9); },
  scrape() { const t = ac.currentTime; hiss(t, .3, 3200, .45, 3, 'bandpass', fx, 1900); hiss(t, .12, 400, .5, 1); },
  solid({ harm = .3 }) { const t = ac.currentTime, v = Math.min(1, .45 + harm); hiss(t, .5, 900, v, .5, 'lowpass', fx, 120); tone(95, t, .4, v * .8, 'sine', fx, 34); hiss(t + .02, .5, 4600, v * .4, .8, 'highpass'); for (let i = 0; i < 5; i++) tone(700 + Math.random() * 2600, t + .02 + i * .045, .16, .05, 'square'); },
  gear({ up }) { const t = ac.currentTime; hiss(t, .04, 420, .22, 1.2, 'lowpass'); if (up) bang(0, loops.engine.kind === 'cabrio' ? .3 : .6); },
  pop() { bang(1 + Math.random() * 3 | 0, .6); },
  switch() { const t = ac.currentTime; hiss(t, .018, 3600, .3, 2); hiss(t + .05, .014, 2600, .2, 2); },
  letby() { const t = ac.currentTime; tone(hz(76), t, .12, .07, 'triangle'); tone(hz(81), t + .08, .2, .07, 'triangle'); },
  by({ side = 0, rel = 20, big, gap = 2 }) { const t = ac.currentTime, v = Math.min(.5, rel / 90) * (big ? 1.4 : 1) * (1.3 - Math.min(1, gap / 7)), l = Math.max(.16, Math.min(.6, 9 / rel)); hiss(t, l, big ? 520 : 950, v, .7, 'bandpass', fx, big ? 120 : 230, side * .95); const p = ac.createStereoPanner(); p.pan.value = side * .9; p.connect(fx); tone(big ? 92 : 150, t, l * 1.3, v * .22, 'sawtooth', p, big ? 58 : 88); },
  crash({ gain = .3 }) { const t = ac.currentTime; hiss(t, .6, 700, gain, .5, 'lowpass', fx, 100); tone(80, t, .3, gain * .6, 'sine', fx, 34); },
  ground({ hard = 4 }) { const t = ac.currentTime, v = Math.min(.7, hard * .07); hiss(t, .28, 1400, v, .7, 'bandpass', fx, 300); tone(120, t, .2, v * .7, 'sine', fx, 45); },
  wrecked() { ONE.solid({ harm: 1 }); const t = ac.currentTime; hiss(t + .1, 1.9, 500, .6, .5, 'lowpass', fx, 60); tone(hz(45), t + .4, 2.4, .2, 'sawtooth', tune, hz(33)); },
  flip() { ONE.solid({ harm: .7 }); const t = ac.currentTime; [0, 4, 7, 12, 16].forEach((n, i) => tone(hz(64 + n), t + .12 + i * .06, .5, .1, 'sawtooth')); },
  star({ stars = 1 }) { const t = ac.currentTime; for (let i = 0; i < 2; i++) { tone(740, t + i * .26, .13, .12, 'square'); tone(988, t + .13 + i * .26, .13, .12, 'square'); } if (stars === 1) radio(t + .5); },
  radio() { radio(ac.currentTime); },
  lost() { const t = ac.currentTime; [12, 7, 4, 0].forEach((n, i) => tone(hz(60 + n), t + i * .1, .4, .1, 'triangle')); },
  busted() { const t = ac.currentTime; hiss(t, .06, 5000, .6, 2); hiss(t + .16, .06, 6200, .6, 2); tone(hz(50), t + .3, 1.6, .22, 'sawtooth', fx, hz(38)); tone(hz(53), t + .3, 1.6, .16, 'sawtooth', fx, hz(41)); radio(t + 1.1); },
  horn({ side = 0, big, away }) { const t = ac.currentTime, f = big ? 185 : 370 + Math.random() * 70, p = ac.createStereoPanner(); p.pan.value = side * .7; p.connect(fx); const l = big ? .9 : .24 + Math.random() * .4; for (const m of [1, 1.26]) tone(f * m, t, l, .1, 'sawtooth', p, away ? f * m * .86 : undefined); },
  thunder() { const t = ac.currentTime; hiss(t, 3.6, 160, .5, .3, 'lowpass', fx, 50); },
  click() { tone(660, ac.currentTime, .05, .08, 'triangle'); }, start() { const t = ac.currentTime; hiss(t, .8, 200, .5, .6, 'lowpass', fx, 900); [0, 7, 12].forEach((n, i) => tone(hz(57 + n), t + i * .07, .5, .1, 'sawtooth')); },
};
// A radio voice nobody can quite make out: clipped vowels through a small speaker.
function radio(t) { const p = ac.createBiquadFilter(); p.type = 'bandpass'; p.frequency.value = 1500; p.Q.value = 1.6; p.connect(fx); hiss(t, .09, 2600, .5, 1); for (let i = 0; i < 7; i++) { const f = 120 + Math.random() * 50; tone(f, t + .12 + i * .115, .1, .7, 'sawtooth', p, f * (.8 + Math.random() * .5)); } hiss(t + .98, .12, 2600, .5, 1); }

// The tune: sixteen bars in A minor. Bass on the off-beat, a slow lead, drums that thicken in a chase.
const ROOT = [33, 33, 29, 29, 36, 36, 31, 31, 33, 33, 29, 29, 26, 26, 28, 28], CHORD = { 33: [57, 60, 64, 67], 29: [57, 60, 65, 69], 36: [55, 60, 64, 67], 31: [55, 59, 62, 67], 26: [57, 62, 65, 69], 28: [56, 59, 64, 68] }, LEAD = [76, 0, 74, 72, 0, 69, 0, 72, 77, 0, 76, 72, 0, 0, 69, 0, 79, 0, 76, 74, 0, 72, 0, 74, 74, 0, 71, 67, 0, 0, 0, 0];
let heat = 0;
function play() {
  if (!ac || !music || !on || ac.state !== 'running') return; const step = 60 / 112 / 4; if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .22) {
    const i = beat % 16, bar = Math.floor(beat / 16) % 16, root = ROOT[bar], t = next, ch = CHORD[root];
    if (i % 4 === 0) { tone(140, t, .22, .6, 'sine', tune, 42); } if (i % 8 === 4) hiss(t, .16, 1900, .34, .7, 'bandpass', tune); if (i % 2 === 0 || heat > 1) hiss(t, .04, 8500, i % 4 === 2 ? .17 : .08, .8, 'highpass', tune);
    if (i % 4 !== 0) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420 + 260 * Math.sin(beat * .05) + heat * 160; f.connect(tune); tone(hz(root + (i % 8 === 7 ? 12 : 0)), t, step * 1.5, .5, 'sawtooth', f); }
    if (i % 2 === 0) tone(hz(ch[(beat / 2 | 0) % 4] + (bar % 4 > 1 ? 12 : 0)), t, .22, .07, 'square', tune); if (i === 0) for (const n of ch) tone(hz(n), t, step * 15, .035, 'sawtooth', tune);
    if (bar >= 8 && i % 4 === 0) { const n = LEAD[(bar - 8) * 4 + i / 4]; if (n) { tone(hz(n), t, step * 5, .13, 'triangle', tune); tone(hz(n) * 1.004, t, step * 5, .06, 'sawtooth', tune); } }
    beat++; next += step;
  }
}

export const sound = {
  wake() { try { boot(); if (ac && !timer) timer = setInterval(play, 60); } catch { /* no sound here */ } },
  play(name, o = {}) { if (ac && on && ac.state === 'running') ONE[name]?.(o); },
  // Called every frame while driving. gear changes are heard, not simulated.
  drive({ v = 0, rpm = .2, gear = 1, shifting, draft = 0, inside, horn: honking, boost, braking, drift = 0, scrub = drift, slip = 0, wet = 0, rain = 0, siren = 0, pan = 0, stars = 0, speed = 1, kind = 'sport', live = true, alive = true }) {
    if (!ac) return; heat = stars; const L = loops, q = live ? 1 : 0, E = L.engine; if (live) mount(kind); horn(!!(live && honking && on), kind); const load = boost ? 1 : braking || shifting ? 0 : drift ? .9 : .7, q1 = alive ? q : 0; load0 += (load - load0) * .35;
    rev(E.kind, rpm * (.55 + .45 * speed), load0); to(E.f.frequency, inside ? 2100 + 1500 * load0 : 16000, .06); to(L.room.gain, inside ? .05 : .16, .1); to(E.g.gain, q1 * (.42 + .38 * load0) * (.6 + .4 * Math.min(1, rpm)) * (inside ? 1.1 : 1), .05);
    if (live && alive && this.was > .7 && load < .2 && rpm > .6 && ac.currentTime > (this.popT || 0)) { this.popT = ac.currentTime + .7; this.play('pop'); } this.was = load;
    to(L.wind.g.gain, q * Math.min(.42, (v / 60) ** 2 * .4 * (1 - .4 * draft) * (inside ? .7 : 1))); to(L.wind.f.frequency, (350 + v * 13) * (.5 + .5 * speed)); const cry = q * Math.max(0, scrub - .12) * (1 - .75 * wet), note = (560 + v * 5.5 + (drift ? 190 + 420 * Math.min(.5, slip) : 0)) * (.55 + .45 * speed) * (kind === 'bike' ? 1.25 : 1); to(L.tyre.g.gain, q * scrub * .2); to(L.tyre.f.frequency, 1300 + v * 14); to(L.squeal.g.gain, Math.min(.42, cry * .5), cry ? .05 : .08); for (const [o, k] of L.squeal.o) to(o.frequency, note * k, .07); to(L.rain.g.gain, q * rain * .16, .4); to(L.wet.g.gain, q * wet * Math.min(.1, v * .0022), .3); to(L.traffic.g.gain, q * .1); to(L.siren.g.gain, q * Math.min(.13, siren * .13), .2); L.siren.p.pan.value = Math.max(-1, Math.min(1, pan)); L.siren.l.frequency.value = stars > 2 ? 2.6 : .34;
  },
  ride(kind) { if (ac) mount(kind); },
  hush() { if (ac) this.drive({ live: false }); },
  get on() { return on; }, set on(v) { on = v; if (ac) to(out.gain, v ? .6 : 0); }, get music() { return music; }, set music(v) { music = v; if (ac) to(tune.gain, v ? .3 : 0); },
  sleep(v) { if (ac) v ? ac.suspend() : ac.resume(); },
};
