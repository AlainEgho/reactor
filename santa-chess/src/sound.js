// All sound is synthesised, so there is nothing to download. The tunes are traditional and out of copyright.
let ac, out, musicOut, timer = 0;
const boot = () => {
  if (ac) return ac.state === 'suspended' ? ac.resume() : 0;
  ac = new AudioContext(); out = ac.createGain(); out.gain.value = .5;
  const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
  musicOut = ac.createGain(); musicOut.gain.value = .32; musicOut.connect(out);
};
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => 440 * 2 ** ((NOTE[n[0]] + (n.includes('#') ? 1 : 0) + 12 * (+n.slice(-1) + 1) - 69) / 12);

function tone(f, t, len, vol, type = 'sine', dest = out) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + .02); return o;
}
function hiss(t, len, freq, vol, q = 1) {
  const n = Math.ceil(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(out); s.start(t);
}
const jingle = (t, vol = .035) => { for (const f of [4210, 5130, 6370, 7450]) tone(f * (1 + Math.random() * .012), t, .16, vol); hiss(t, .06, 8000, vol * 2); };
const bell = (n, t, vol = .16, dest = out, len = 1.3) => { const f = hz(n); tone(f, t, len, vol, 'sine', dest); tone(f * 2.76, t, len * .45, vol * .28, 'sine', dest); tone(f * 5.4, t, len * .2, vol * .12, 'sine', dest); };

// "Ho ho ho ho": a breath of air, then a deep voice shaped by the resonances of an open "oh".
export function hoho(ctx, dest, t, vol = 1) {
  const beats = [[0, 128], [.27, 118], [.54, 110], [.83, 98]];
  beats.forEach(([at, pitch], i) => {
    const s = t + at, len = i === 3 ? .42 : .2, end = s + .045 + len, body = ctx.createGain();
    body.gain.setValueAtTime(0, s + .03); body.gain.linearRampToValueAtTime(vol, s + .075); body.gain.setValueAtTime(vol, s + .045 + len * .45); body.gain.exponentialRampToValueAtTime(.001, end); body.connect(dest);
    // Two voices a hair apart sound like one big chest.
    const voices = [1, 1.008].map(d => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch * d * 1.12, s); o.frequency.exponentialRampToValueAtTime(pitch * d * .86, end); return o; });
    for (const [f0, f1, q, g] of [[520, 400, 7, 1], [880, 740, 9, .6], [2450, 2350, 12, .1], [150, 130, 1.5, .5]]) {
      const f = ctx.createBiquadFilter(), v = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, s); f.frequency.linearRampToValueAtTime(f1, end); v.gain.value = g;
      for (const o of voices) o.connect(f); f.connect(v); v.connect(body);
    }
    for (const o of voices) { o.start(s + .02); o.stop(end + .02); }
    const n = Math.ceil(ctx.sampleRate * .1), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let j = 0; j < n; j++) d[j] = (Math.random() * 2 - 1) * Math.sin(Math.PI * j / n);
    const air = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); air.buffer = b; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .8; g.gain.value = vol * .3; air.connect(f); f.connect(g); g.connect(dest); air.start(s);
  });
}

// One short animal call: a buzzing throat, a mouth shape (its resonances) and some breath.
function call(ctx, dest, t, { len, pitch, mouth, vol, breath, air = 1200, growl = 0 }) {
  const body = ctx.createGain(), end = t + len; body.gain.setValueAtTime(0, t); body.gain.linearRampToValueAtTime(vol, t + Math.min(.02, len * .15)); body.gain.setValueAtTime(vol, t + len * .4); body.gain.exponentialRampToValueAtTime(.001, end); body.connect(dest);
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch[0], t); o.frequency.linearRampToValueAtTime(pitch[1], t + len * .3); o.frequency.exponentialRampToValueAtTime(pitch[2], end);
  if (growl) { const w = ctx.createOscillator(), g = ctx.createGain(); w.frequency.value = growl; g.gain.value = pitch[1] * .22; w.connect(g); g.connect(o.frequency); w.start(t); w.stop(end); }
  const n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain(); s.buffer = b; sf.type = 'bandpass'; sf.frequency.value = air; sf.Q.value = .8; sg.gain.value = breath; s.connect(sf); sf.connect(sg); sg.connect(body); s.start(t);
  for (const [hz, q, g] of mouth) { const f = ctx.createBiquadFilter(), v = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; v.gain.value = g; o.connect(f); f.connect(v); v.connect(body); }
  o.start(t); o.stop(end);
}
const WOOF = { len: .17, pitch: [210, 430, 150], mouth: [[620, 3, 1.3], [1150, 4, .9], [2500, 5, .35]], breath: .5, air: 1500 };
const GRUNT = { len: .24, pitch: [120, 96, 74], mouth: [[340, 4, 1.4], [820, 6, .7], [1900, 8, .18]], breath: .35, air: 700, growl: 27 };
export const animal = {
  bark: (c, d, t) => { call(c, d, t, { ...WOOF, vol: .8 }); call(c, d, t + .25, { ...WOOF, vol: .95, pitch: [230, 470, 160] }); },
  woof: (c, d, t) => call(c, d, t, { ...WOOF, vol: .45, len: .13 }),
  deer: (c, d, t) => { call(c, d, t, { ...GRUNT, vol: .9 }); call(c, d, t + .3, { ...GRUNT, vol: .8, len: .2 }); call(c, d, t + .54, { ...GRUNT, vol: .9, len: .36, pitch: [112, 104, 66] }); },
  snort: (c, d, t) => call(c, d, t, { ...GRUNT, vol: .5, len: .2, breath: 1.4, air: 1700 }),
};

const TUNES = [
  { beat: .27, notes: 'E5 1 E5 1 E5 2 E5 1 E5 1 E5 2 E5 1 G5 1 C5 1.5 D5 .5 E5 4 F5 1 F5 1 F5 1.5 F5 .5 F5 1 E5 1 E5 1 E5 .5 E5 .5 E5 1 D5 1 D5 1 E5 1 D5 2 G5 2 E5 1 E5 1 E5 2 E5 1 E5 1 E5 2 E5 1 G5 1 C5 1.5 D5 .5 E5 4 F5 1 F5 1 F5 1.5 F5 .5 F5 1 E5 1 E5 1 E5 .5 E5 .5 G5 1 G5 1 F5 1 D5 1 C5 4' },
  { beat: .34, notes: 'G5 1.5 F5 .5 E5 1 D5 1 C5 1 D5 1 E5 1 C5 1 D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5 C5 1 B4 1 C5 2 G5 1.5 F5 .5 E5 1 D5 1 C5 1 D5 1 E5 1 C5 1 D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5 C5 1 B4 1 C5 2' },
  { beat: .42, notes: 'G4 1.5 A4 .5 G4 1 E4 3 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 B4 3 C5 2 C5 1 G4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 F5 1.5 D5 .5 B4 1 C5 3 E5 3 C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1 C4 3' },
];
const parse = s => { const a = s.split(' '), r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], +a[i + 1]]); return r; };

// ---------- 1815: guns, drums, brass and horses ----------
function noiseHit(t, len, vol, type, f0, f1, q = .7, dest = out, attack = .003) {
  const n = Math.ceil(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f); f.connect(g); g.connect(dest); s.start(t);
}
function drop(t, f0, f1, len, vol, dest = out) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .6); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(dest); o.start(t); o.stop(t + len); }
const cannonShot = (t, vol = 1, far = false) => { if (!far) noiseHit(t, .09, .9 * vol, 'highpass', 1800, 700); drop(t, far ? 75 : 120, 28, far ? .9 : 1.1, .95 * vol); noiseHit(t, far ? 1.5 : 1.7, .8 * vol, 'lowpass', far ? 240 : 900, 60); };
const musket = (t, vol = .6) => { noiseHit(t, .035, .3 * vol, 'highpass', 3200, 2500); noiseHit(t + .05, .28, vol, 'bandpass', 2100, 300, .6); drop(t + .05, 190, 60, .12, .5 * vol); };
const snare = (t, vol = .2, dest = out) => { noiseHit(t, .11, vol, 'bandpass', 2600, 1700, .5, dest); drop(t, 230, 160, .08, vol * .8, dest); };
const roll = (t, len, vol = .14, dest = out) => { for (let u = 0, i = 0; u < len; u += .042, i++) snare(t + u, vol * (.4 + .6 * u / len) * (i % 2 ? .7 : 1), dest); };
const tap = (t, vol = .3) => drop(t, 260, 110, .1, vol);
const hoof = (t, vol = .28) => { drop(t, 210, 70, .07, vol); noiseHit(t, .05, vol * .8, 'bandpass', 700, 350, 1.2); };
const clash = (t, vol = .12) => { for (const f of [2140, 3170, 4480, 5930]) tone(f * (1 + Math.random() * .02), t, .5, vol * .5); noiseHit(t, .06, vol * 2.5, 'highpass', 5200, 3800); };
function brass(n, t, len, vol = .16, dest = out) {
  const f = hz(n), l = ac.createBiquadFilter(), g = ac.createGain(); l.type = 'lowpass'; l.Q.value = 1.2; l.frequency.setValueAtTime(f * 1.4, t); l.frequency.linearRampToValueAtTime(f * 5.5, t + .05); l.frequency.linearRampToValueAtTime(f * 3, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol * .85, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len + .05); l.connect(g); g.connect(dest);
  for (const k of [.997, 1.003]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * k; o.connect(l); o.start(t); o.stop(t + len + .07); }
}
function whinny(t, vol = .5) {
  const o = ac.createOscillator(), w = ac.createOscillator(), wg = ac.createGain(), g = ac.createGain(), f = ac.createBiquadFilter(), len = .95; o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(1080, t + .14); o.frequency.exponentialRampToValueAtTime(330, t + len);
  w.frequency.setValueAtTime(15, t); w.frequency.linearRampToValueAtTime(9, t + len); wg.gain.value = 95; w.connect(wg); wg.connect(o.frequency); f.type = 'bandpass'; f.frequency.setValueAtTime(1500, t); f.frequency.linearRampToValueAtTime(900, t + len); f.Q.value = 1.1;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol, t + .4); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(f); f.connect(g); g.connect(out); for (const x of [o, w]) { x.start(t); x.stop(t + len); } noiseHit(t + .1, .8, vol * .22, 'bandpass', 2400, 1100, .8, out, .1);
}
// A crowd of soldiers cheering: many rough voices sliding up together.
function cheer(t, vol = .3) {
  const f1 = ac.createBiquadFilter(), g = ac.createGain(); f1.type = 'bandpass'; f1.frequency.setValueAtTime(520, t); f1.frequency.linearRampToValueAtTime(980, t + .35); f1.Q.value = .9; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .16); g.gain.setValueAtTime(vol, t + .75); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); f1.connect(g); g.connect(out);
  for (let i = 0; i < 11; i++) { const o = ac.createOscillator(), p = 125 + Math.random() * 130, s = t + Math.random() * .1, v = ac.createGain(); v.gain.value = .22; o.type = 'sawtooth'; o.frequency.setValueAtTime(p, s); o.frequency.linearRampToValueAtTime(p * 1.4, s + .4); o.frequency.linearRampToValueAtTime(p * 1.12, s + 1.4); o.connect(v); v.connect(f1); o.start(s); o.stop(s + 1.5); }
}
// All traditional: La Marseillaise (1792), God Save the King (1744) and Malbrough, which Napoleon hummed on his way to battle.
const MARCHES = {
  marseillaise: { beat: .46, notes: 'G4 .25 G4 .5 G4 .25 C5 1 C5 1 D5 1 D5 1 G5 1.5 E5 .5 C5 .75 C5 .25 E5 .75 C5 .25 A4 1 F5 2 D5 .75 B4 .25 C5 3 C5 .75 D5 .25 E5 1 E5 1 E5 1 F5 .75 E5 .25 E5 1 D5 2 D5 .75 E5 .25 F5 1 F5 1 F5 1 G5 .75 F5 .25 E5 3 G5 .75 G5 .25 G5 1 E5 .75 C5 .25 G5 1 E5 .75 C5 .25 G4 3' },
  king: { beat: .52, notes: 'C5 1 C5 1 D5 1 B4 1.5 C5 .5 D5 1 E5 1 E5 1 F5 1 E5 1.5 D5 .5 C5 1 D5 1 C5 1 B4 1 C5 3' },
  malbrough: { beat: .25, notes: 'G4 1 E5 2 E5 1 E5 1 D5 1 E5 1 F5 3 E5 2 E5 1 D5 2 D5 1 D5 1 C5 1 D5 1 E5 3 C5 2 D5 1 E5 2 E5 1 E5 1 D5 1 E5 1 F5 3 A5 2 A5 1 G5 2 G5 1 F5 2 D5 1 C5 4' },
};
const march = (name, t, n, speed = 1, vol = .15) => { let u = t; for (const [k, d] of parse(MARCHES[name].notes).slice(0, n)) { const l = d * MARCHES[name].beat * speed; brass(k, u, l * .88, vol); if (d >= 1) snare(u, .1); u += l; } return u; };
const WAR = {
  stick: (t, v) => { const q = .12 + .36 * v; snare(t, q); if (v < .95) snare(t + .06, q * .6); }, drum: (t, v) => { snare(t, .34 * v); drop(t, 105, 58, .26, .28 * v); },
  pick: t => { tap(t, .22); tap(t + .07, .16); }, move: t => { tap(t, .3); hiss(t, .09, 500, .3); }, step: t => { hiss(t, .07, 420 + Math.random() * 200, .4); drop(t, 120, 60, .07, .22); },
  gallop: t => { for (let i = 0; i < 3; i++) for (const d of [0, .075, .15]) hoof(t + i * .3 + d, .24 + d); }, whinny: t => whinny(t, .32), nicker: t => { for (let i = 0; i < 5; i++) drop(t + i * .055, 210 - i * 12, 120, .06, .18); hiss(t, .3, 900, .2); },
  shot: t => musket(t, .42), volley: t => { for (let i = 0; i < 7; i++) musket(t + Math.random() * .3, .09); }, blank: t => cannonShot(t, .5), blade: t => clash(t, .1 + Math.random() * .04), stab: t => { clash(t, .06); drop(t, 150, 60, .12, .35); }, slap: t => { noiseHit(t, .07, .6, 'bandpass', 1500, 700, .7); drop(t, 240, 110, .06, .25); },
  rocket: t => { noiseHit(t, .6, .32, 'bandpass', 700, 3400, .9, out, .06); noiseHit(t + .62, .5, .45, 'lowpass', 1800, 200); for (let i = 0; i < 9; i++) noiseHit(t + .75 + i * .05 + Math.random() * .03, .04, .16, 'highpass', 4200, 3000); },
  cannon: t => cannonShot(t, 1), far: t => cannonShot(t, .16, true), musket: t => musket(t, .7), roll: t => { for (const d of [0, .09, .18, .3, .39, .52]) snare(t + d, .16); hiss(t, .5, 300, .25); },
  take: t => { clash(t); drop(t + .04, 130, 50, .2, .5); hiss(t + .05, .2, 700, .5); }, check: t => { for (const [n, d] of [['G4', 0], ['C5', .13], ['E5', .26], ['G5', .39]]) brass(n, t + d, d > .3 ? .5 : .12, .15); },
  gift: t => { roll(t, .45, .16); for (const [n, d] of [['C5', .5], ['E5', .64], ['G5', .78], ['C6', .92]]) brass(n, t + d, d > .9 ? .6 : .13, .14); cheer(t + .8, .2); }, no: t => tap(t, .3),
  empereur: t => { roll(t, .3, .12); cheer(t + .2, .34); }, guards: t => { for (const [n, d, l] of [['C5', 0, .1], ['C5', .14, .1], ['G5', .28, .45]]) brass(n, t + d, l, .15); cheer(t + .45, .2); },
  lose: t => { for (let i = 0; i < 4; i++) { roll(t + i * .7, .16, .1); drop(t + i * .7 + .2, 90, 45, .5, .5); } ['G4', 'F4', 'D#4', 'C4'].forEach((n, i) => brass(n, t + i * .7, .6, .1)); },
};

// ---------- The north: bowed strings, frame drums, war horns, thunder and beasts ----------
function bow(n, t, len, vol = .12, dest = out) {
  const f = hz(n), l = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); l.type = 'lowpass'; l.frequency.value = Math.min(2600, f * 5); l.Q.value = 1.6; v.frequency.value = 5.2; vg.gain.value = f * .007; v.connect(vg);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.09, len * .3)); g.gain.setValueAtTime(vol * .8, t + len * .75); g.gain.linearRampToValueAtTime(0, t + len + .08); l.connect(g); g.connect(dest);
  for (const [k, w] of [[1, .8], [1.004, .5], [.5, .35]]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f * k; q.gain.value = w; vg.connect(o.frequency); o.connect(q); q.connect(l); o.start(t); o.stop(t + len + .1); } v.start(t); v.stop(t + len + .1);
}
const skin = (t, vol = .6, dest = out) => { drop(t, 118, 46, .42, vol, dest); noiseHit(t, .07, vol * .35, 'lowpass', 900, 200, .7, dest); };
const thunder = (t, vol = 1) => { noiseHit(t, .1, .7 * vol, 'highpass', 2600, 900); noiseHit(t + .03, .5, .9 * vol, 'lowpass', 1900, 160); noiseHit(t + .16, 2.4, .85 * vol, 'lowpass', 320, 45, .7, out, .12); drop(t + .04, 74, 26, 1.5, .8 * vol); noiseHit(t + .8, 1.6, .35 * vol, 'lowpass', 220, 50, .7, out, .3); };
const horn = (t, vol = .22, low = 'D3', high = 'A3') => { brass(low, t, .5, vol); brass(high, t + .52, 1.25, vol); brass(low.slice(0, -1) + (+low.slice(-1) - 1), t + .52, 1.3, vol * .7); };
function howl(t, vol = .4) {
  for (const k of [1, 1.012]) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(250 * k, t); o.frequency.exponentialRampToValueAtTime(560 * k, t + .38); o.frequency.setValueAtTime(565 * k, t + .95); o.frequency.exponentialRampToValueAtTime(330 * k, t + 1.7); v.frequency.value = 5; vg.gain.value = 7; v.connect(vg); vg.connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 720; f.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .25); g.gain.setValueAtTime(vol * .9, t + 1.0); g.gain.exponentialRampToValueAtTime(.001, t + 1.75); o.connect(f); f.connect(g); g.connect(out); for (const x of [o, v]) { x.start(t); x.stop(t + 1.8); } }
}
const ghostly = (t, side, vol = .2) => { for (const [a, b, d] of side > 0 ? [[520, 1040, 0], [780, 1560, .05], [1040, 2080, .1]] : [[420, 180, 0], [437, 170, .04], [630, 240, .09]]) { const o = tone(a, t + d, .55, vol * .5, side > 0 ? 'sine' : 'triangle'); o.frequency.exponentialRampToValueAtTime(b, t + d + .5); } noiseHit(t, .45, vol * .8, 'bandpass', side > 0 ? 2600 : 900, side > 0 ? 5200 : 350, 1.4, out, .08); };
const cackle = (t, vol = .5) => { for (let i = 0; i < 6; i++) call(ac, out, t + i * .15, { len: .13, pitch: [250 - i * 12, 300 - i * 16, 175 - i * 8], mouth: [[760, 5, 1.2], [1250, 6, .8], [2600, 8, .3]], vol: vol * (1 - i * .09), breath: .25, air: 1600 }); };
// Written for this game, in the old Dorian mode.
const SAGAS = [
  { beat: .36, notes: 'D4 2 A4 1 A4 1 G4 1 A4 1 C5 2 B4 1 A4 1 G4 1 E4 1 F4 1 E4 1 D4 2 D4 2 A4 1 A4 1 G4 1 A4 1 D5 2 C5 1 B4 1 A4 1 G4 1 A4 4 D5 2 C5 1 A4 1 B4 2 G4 1 E4 1 F4 1 G4 1 A4 1 F4 1 E4 2 C4 2 D4 2 F4 1 E4 1 D4 1 C4 1 D4 4' },
  { beat: .29, notes: 'A4 1.5 B4 .5 C5 1 A4 1 D5 2 A4 2 G4 1.5 A4 .5 B4 1 G4 1 A4 4 A4 1.5 B4 .5 C5 1 D5 1 E5 2 D5 1 C5 1 B4 1 C5 .5 B4 .5 G4 1 B4 1 A4 4 D4 1.5 E4 .5 F4 1 D4 1 G4 2 D4 2 F4 1 E4 1 D4 1 C4 1 D4 4' },
  { beat: .52, notes: 'D4 3 F4 1 E4 2 C4 2 D4 3 A4 1 G4 4 A4 2 C5 1 B4 1 A4 2 G4 1 F4 1 E4 2 G4 2 D4 4' },
];
const saga = (i, t, n, speed, vol) => { let u = t; for (const [k, d] of parse(SAGAS[i].notes).slice(0, n)) { const l = d * SAGAS[i].beat * speed; bow(k, u, l * .95, vol); if (d >= 1) skin(u, vol * 2.6); u += l; } return u; };
const NORSE = {
  pick: t => { drop(t, 240, 130, .08, .28); tone(1900, t, .12, .03); }, move: t => { skin(t, .32); }, step: t => { drop(t, 125, 58, .09, .3); noiseHit(t, .06, .2, 'bandpass', 900 + Math.random() * 300, 400); noiseHit(t + .02, .04, .05, 'highpass', 5200, 4200); }, no: t => drop(t, 130, 70, .16, .35),
  roll: t => { noiseHit(t, .4, .34, 'bandpass', 520, 1300, .8, out, .16); drop(t, 160, 90, .09, .16); }, wings: (t, v) => { for (let i = 0; i < 3; i++) noiseHit(t + i * .2, .17, .5 * v, 'bandpass', 420, 900, .9, out, .07); }, float: t => ghostly(t, -1, .07),
  gallop: (t, side) => { if (side > 0) for (let i = 0; i < 3; i++) for (const d of [0, .04, .08, .12, .17, .21]) hoof(t + i * .28 + d, .15 + d * .7); else for (let i = 0; i < 4; i++) { drop(t + i * .16, 120, 50, .1, .3); } }, whinny: t => whinny(t, .32), howl: (t, v) => howl(t, v > 0 && v < 1 ? v : .42), nicker: t => { for (let i = 0; i < 5; i++) drop(t + i * .055, 210 - i * 12, 120, .06, .18); hiss(t, .3, 900, .2); }, growl: t => call(ac, out, t, { len: .6, pitch: [82, 95, 70], mouth: [[300, 3, 1.4], [700, 4, .8], [1800, 6, .2]], breath: .5, air: 600, growl: 31, vol: .6 }),
  throw: t => { for (let i = 0; i < 3; i++) noiseHit(t + i * .07, .09, .2, 'bandpass', 600, 1500, 1.3, out, .03); }, chop: t => { noiseHit(t, .05, .5, 'bandpass', 1900, 700); drop(t, 210, 80, .12, .5); tone(2300, t, .12, .05); }, thud: t => { drop(t, 230, 90, .09, .3); noiseHit(t, .05, .25, 'bandpass', 1500, 600); }, bow: t => { for (let i = 0; i < 4; i++) { drop(t + i * .025, 420, 170, .09, .16); noiseHit(t + i * .025 + .02, .26, .13, 'bandpass', 2600, 900, 1.2, out, .02); } }, blaze: t => { noiseHit(t, .7, .6, 'lowpass', 1600, 160, .7, out, .03); drop(t, 130, 45, .4, .6); },
  clang: t => clash(t, .11 + Math.random() * .04), shield: t => { drop(t, 250, 90, .13, .5); noiseHit(t, .06, .35, 'bandpass', 1200, 500); clash(t, .03); }, bang: (t, v) => { drop(t, 235, 95, .1, v); noiseHit(t, .04, v * .5, 'bandpass', 1300, 600); }, bite: t => { noiseHit(t, .05, .5, 'bandpass', 2800, 1200); drop(t, 170, 70, .1, .4); call(ac, out, t + .02, { len: .22, pitch: [110, 135, 85], mouth: [[380, 3, 1.3], [900, 5, .8]], breath: .5, air: 900, growl: 34, vol: .5 }); }, kick: t => { hoof(t, .7); drop(t, 160, 55, .16, .5); },
  magic: (t, side) => ghostly(t, side), spark: t => { noiseHit(t, .12, .3, 'highpass', 4800, 2600); drop(t, 160, 60, .2, .3); }, pounce: t => { noiseHit(t, .2, .3, 'bandpass', 400, 900, .9, out, .06); NORSE.growl(t); }, stomp: t => skin(t, .7), thunder: (t, v) => thunder(t, v > 0 && v < 1 ? v : .8), horn: (t, v) => horn(t, .2 * (v > 0 && v < 1 ? v : 1)), shout: (t, v) => cheer(t, v), laugh: (t, v) => cackle(t, v > 0 && v < 1 ? v : .55),
  serpent: t => { drop(t, 62, 34, 2.2, .7); call(ac, out, t, { len: 2.1, pitch: [58, 88, 44], mouth: [[260, 2.5, 1.5], [640, 4, .9], [1500, 6, .3]], breath: 1.1, air: 1900, growl: 23, vol: .8 }); noiseHit(t + .2, 1.9, .3, 'highpass', 3400, 1800, .7, out, .5); noiseHit(t, 1.2, .3, 'lowpass', 900, 200, .7, out, .3); },
  take: (t, side) => { clash(t, .08); skin(t + .04, .8); noiseHit(t + .05, .25, .4, 'lowpass', 1400, 200); void side; }, check: t => { horn(t, .2, 'D3', 'A3'); skin(t, .6); skin(t + .5, .7); },
  gift: t => { for (let i = 0; i < 6; i++) skin(t + i * .11, .25 + i * .08); for (const [n, d] of [['D4', .5], ['A4', .66], ['D5', .82]]) bow(n, t + d, .5, .16); cheer(t + .75, .22); }, valhalla: t => { skin(t, .7); horn(t + .05, .16); cheer(t + .35, .3); }, loki: t => { cackle(t + .1, .6); ghostly(t, -1, .16); },
  lose: t => { for (let i = 0; i < 4; i++) skin(t + i * .7, .6); ['A3', 'G3', 'F3', 'D3'].forEach((n, i) => bow(n, t + i * .7, .7, .16)); },
};
// ---------- Emberhold: horns and steel against drums, black powder and very large animals ----------
// A choir of open voices: a few soft reeds through the resonance of an "ah".
function choir(notes, t, len, vol = .1, dest = out) {
  const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 880; f.Q.value = .5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.25, len * .4)); g.gain.setValueAtTime(vol * .85, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len + .25); f.connect(g); g.connect(dest);
  for (const n of notes) for (const k of [.994, 1.007]) { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n) * k; v.gain.value = .5; o.connect(v); v.connect(f); o.start(t); o.stop(t + len + .3); }
}
const shimmer = (t, side = 1, vol = .1) => { (side > 0 ? ['A5', 'D6', 'F6', 'A6', 'D7'] : ['D4', 'G#4', 'D5', 'G#5']).forEach((n, i) => { const o = tone(hz(n), t + i * .045, .5, vol * (1 - i * .12), side > 0 ? 'sine' : 'triangle'); o.frequency.exponentialRampToValueAtTime(hz(n) * (side > 0 ? 1.02 : .8), t + i * .045 + .45); }); noiseHit(t, .4, vol * 1.6, 'bandpass', side > 0 ? 3200 : 800, side > 0 ? 6800 : 2400, 1.5, out, .06); };
const zap = (t, vol = .4) => { for (let i = 0; i < 7; i++) noiseHit(t + i * .032 + Math.random() * .014, .04, vol * (1 - i * .1), 'bandpass', 3800 - i * 200, 1500, 1.4); const o = tone(180, t, .28, vol * .3, 'sawtooth'); o.frequency.linearRampToValueAtTime(90, t + .28); };
const screech = (t, vol = .5) => { call(ac, out, t, { len: .5, pitch: [900, 1750, 720], mouth: [[1700, 2, 1], [3100, 3, .8], [4600, 5, .3]], breath: .5, air: 3600, growl: 46, vol }); call(ac, out, t + .32, { len: .3, pitch: [1000, 1500, 640], mouth: [[1700, 2, 1], [3100, 3, .7]], breath: .4, air: 3300, growl: 52, vol: vol * .6 }); };
const snuff = (t, vol = .5) => { for (let i = 0; i < 2; i++) call(ac, out, t + i * .2, { len: .17, pitch: [135, 118, 80], mouth: [[430, 3, 1.3], [980, 5, .7], [2100, 7, .25]], breath: 1.2, air: 1300, growl: 38, vol: vol * (1 - i * .2) }); };
const bellow = (t, len, vol) => { call(ac, out, t, { len, pitch: [92, 152, 74], mouth: [[430, 2.4, 1.5], [860, 3, 1], [2100, 5, .3]], breath: .8, air: 1300, growl: 34, vol }); call(ac, out, t + .02, { len: len * .95, pitch: [138, 214, 108], mouth: [[520, 3, 1], [1150, 4, .7]], breath: .3, air: 1600, growl: 41, vol: vol * .5 }); };
const giggle = (t, vol = .35) => { for (let i = 0; i < 7; i++) call(ac, out, t + i * .085, { len: .075, pitch: [520 + (i % 3) * 60, 690 - i * 18, 430], mouth: [[1100, 4, 1.2], [2400, 5, .8]], breath: .2, air: 2600, vol: vol * (1 - i * .07) }); };
// Written for this game.
const EPICS = [
  { beat: .34, notes: 'D4 1.5 E4 .5 F4 1 A4 1 G4 1.5 F4 .5 E4 2 D4 1.5 E4 .5 F4 1 D4 1 A4 4 D5 1.5 C5 .5 A#4 1 A4 1 G4 1 A4 1 A#4 2 A4 1.5 G4 .5 F4 1 E4 1 D4 4 F4 1.5 G4 .5 A4 1 C5 1 A#4 1.5 A4 .5 G4 2 A4 1 A#4 1 C5 1 E5 1 D5 4' },
  { beat: .27, notes: 'D4 1 D4 .5 D4 .5 F4 1 D4 1 G4 1 F4 .5 E4 .5 D4 2 D4 1 D4 .5 D4 .5 A4 1 G4 1 G#4 1 G4 .5 F4 .5 D4 2 D5 1 C5 .5 A4 .5 C5 1 A4 1 G4 1 F4 .5 G4 .5 A4 2 A4 1 G#4 .5 G4 .5 F4 1 E4 1 C4 1 E4 1 D4 2' },
  { beat: .5, notes: 'A4 2 D5 1.5 E5 .5 F5 2 E5 1 D5 1 C5 2 A4 1 C5 1 D5 4 A#4 2 D5 1 F5 1 E5 2 C5 1 A4 1 A#4 1 A4 1 G4 1 E4 1 D4 4' },
];
const epic = (i, t, n, speed, vol) => { let u = t; for (const [k, d] of parse(EPICS[i].notes).slice(0, n)) { const l = d * EPICS[i].beat * speed; brass(k, u, l * .92, vol); if (d >= 1) skin(u, vol * 2.8); u += l; } return u; };
const ORCS = {
  pick: (t, side) => { tone(1480, t, .16, .04); drop(t, 230, 130, .08, .25); }, move: t => { drop(t, 190, 70, .1, .34); noiseHit(t, .07, .3, 'bandpass', 900, 380); tone(2350, t, .14, .018); }, step: t => { drop(t, 130, 56, .09, .3); noiseHit(t + .015, .05, .09, 'bandpass', 3600, 2200, 1.4); }, no: t => drop(t, 130, 70, .16, .35), roll: t => { noiseHit(t, .4, .3, 'bandpass', 420, 900, .8, out, .14); drop(t, 150, 80, .1, .2); drop(t + .19, 170, 90, .08, .14); },
  gallop: (t, side) => { if (side > 0) for (let i = 0; i < 3; i++) noiseHit(t + i * .22, .19, .5, 'bandpass', 380, 900, .9, out, .08); else for (let i = 0; i < 4; i++) for (const d of [0, .07]) { drop(t + i * .2 + d, 118, 46, .12, .34); noiseHit(t + i * .2 + d, .05, .16, 'lowpass', 900, 260); } }, flap: (t, v) => { for (let i = 0; i < 2; i++) noiseHit(t + i * .19, .18, .5 * (v || 1), 'bandpass', 380, 950, .9, out, .07); },
  screech: (t, v) => screech(t, .34 * Math.min(1, Math.abs(v) || 1)), chirp: t => { screech(t, .16); }, boar: t => { bellow(t, .5, .5); snuff(t + .45, .5); }, snort: t => snuff(t, .5),
  throw: t => { for (let i = 0; i < 3; i++) noiseHit(t + i * .07, .09, .2, 'bandpass', 600, 1500, 1.3, out, .03); }, chop: t => { noiseHit(t, .05, .5, 'bandpass', 1900, 700); drop(t, 200, 70, .14, .55); tone(2300, t, .12, .05); }, bow: t => { drop(t, 480, 170, .1, .26); noiseHit(t + .02, .3, .2, 'bandpass', 3000, 1000, 1.2, out, .02); tone(1760, t + .02, .35, .04); },
  spark: t => { noiseHit(t, .12, .3, 'highpass', 4800, 2600); shimmer(t, 1, .03); }, rocket: t => { noiseHit(t, .7, .34, 'bandpass', 600, 3600, .9, out, .06); const o = tone(420, t, .6, .07, 'sawtooth'); o.frequency.exponentialRampToValueAtTime(1500, t + .55); }, fizz: t => { for (let i = 0; i < 12; i++) noiseHit(t + i * .035 + Math.random() * .02, .035, .13, 'highpass', 5200, 3600); }, boom: (t, v) => { cannonShot(t, .75); for (let i = 0; i < 7; i++) noiseHit(t + .2 + i * .06, .05, .1, 'bandpass', 1900, 600); },
  stomp: t => { skin(t, .75); noiseHit(t, .3, .3, 'lowpass', 500, 90); }, magic: (t, side) => shimmer(t, side, .11), storm: t => { zap(t, .4); drop(t + .02, 90, 32, .5, .4); }, bolt: t => { zap(t, .5); noiseHit(t + .02, .5, .4, 'lowpass', 1600, 120); }, holy: t => { choir(['D5', 'F#5', 'A5'], t, .7, .3); for (const [n, d] of [['D6', 0], ['A6', .08], ['D7', .16]]) bell(n, t + d, .06); }, fling: t => { noiseHit(t, .06, .4, 'bandpass', 1100, 420); drop(t, 170, 420, .16, .24); noiseHit(t + .05, .3, .16, 'bandpass', 700, 1700, 1, out, .08); },
  claw: t => { for (let i = 0; i < 3; i++) noiseHit(t + i * .035, .09, .3, 'bandpass', 3400, 1300, 1.6); drop(t + .05, 190, 80, .1, .3); }, gore: t => { drop(t, 150, 48, .22, .65); noiseHit(t, .08, .5, 'bandpass', 1100, 380); snuff(t + .06, .4); }, shield: t => { drop(t, 250, 90, .13, .5); noiseHit(t, .06, .35, 'bandpass', 1200, 500); clash(t, .04); }, clang: t => clash(t, .12 + Math.random() * .04), bang: (t, v) => { v = Math.min(1, Math.abs(v) || 1); drop(t, 235, 95, .1, .5 * v); noiseHit(t, .04, v * .3, 'bandpass', 1300, 600); },
  shout: (t, v) => cheer(t, .3 * Math.min(1, Math.abs(v) || 1)), roar: (t, v) => bellow(t, .75, .7 * Math.min(1, Math.abs(v) || 1)), laugh: t => { for (let i = 0; i < 5; i++) call(ac, out, t + i * .17, { len: .14, pitch: [128 - i * 5, 142 - i * 7, 88], mouth: [[520, 4, 1.3], [1000, 5, .8]], breath: .3, air: 1100, growl: 30, vol: .5 }); }, giggle: t => giggle(t),
  horn: (t, v) => horn(t, .18 * Math.min(1, Math.abs(v) || 1), 'D3', 'A3'), dragon: t => { drop(t, 70, 32, 2.4, .7); call(ac, out, t, { len: 2.3, pitch: [74, 132, 52], mouth: [[310, 2, 1.6], [760, 3, 1.1], [1800, 5, .4]], breath: 1.2, air: 1500, growl: 25, vol: .8 }); call(ac, out, t + .05, { len: 1.6, pitch: [240, 420, 150], mouth: [[900, 3, 1], [2300, 4, .5]], breath: .4, air: 2600, growl: 37, vol: .3 }); noiseHit(t + .35, 2.3, .55, 'lowpass', 1500, 180, .7, out, .4); },
  banner: t => { horn(t, .15, 'D4', 'A4'); choir(['D4', 'A4', 'D5'], t + .5, .9, .2); cheer(t + .6, .2); }, warcry: t => { bellow(t, .95, .65); cheer(t + .25, .26); skin(t, .7); skin(t + .28, .5); skin(t + .56, .7); },
  take: (t, side) => { clash(t, .1); skin(t + .03, .75); if (side > 0) shimmer(t + .05, 1, .06); else noiseHit(t + .04, .35, .4, 'lowpass', 1500, 150); }, check: t => { brass('D4', t, .16, .15); brass('D4', t + .19, .12, .15); brass('G#4', t + .34, .7, .16); brass('D3', t + .34, .75, .14); skin(t, .6); skin(t + .34, .8); },
  gift: t => { ['D4', 'F#4', 'A4', 'D5'].forEach((n, i) => brass(n, t + i * .11, i > 2 ? .8 : .12, .13)); choir(['D5', 'F#5', 'A5'], t + .33, 1, .3); for (const [n, d] of [['D6', .4], ['F#6', .5], ['A6', .6], ['D7', .7]]) bell(n, t + d, .07); cheer(t + .7, .18); },
  lose: t => { for (let i = 0; i < 4; i++) skin(t + i * .7, .6); ['D4', 'C4', 'A#3', 'A3'].forEach((n, i) => { brass(n, t + i * .7, .65, .1); }); choir(['D4', 'F4', 'A4'], t + 1.4, 1.5, .18); },
  win: (t, side) => { if (side > 0) { choir(['D5', 'F#5', 'A5'], t, 1, .3); epic(0, t + .6, 18, .75, .14); } else { bellow(t, 1, .6); epic(1, t + .7, 21, .85, .15); } cheer(t + .7, .26); },
};
// The band that plays in each world: its tunes, and how it plays one note.
const BANDS = {
  xmas: { tunes: () => TUNES, play: (n, u, d) => { bell(n, u, .2, musicOut, 1.6); if (d >= 1) bell(n.slice(0, -1) + (+n.slice(-1) - 1), u, .07, musicOut, 1.4); } },
  war: { tunes: () => Object.values(MARCHES), play: (n, u, d, beat) => { brass(n, u, d * beat * .9, .13, musicOut); if (d >= 1) snare(u, .16, musicOut); if (d >= 2) roll(u + beat, beat * .9, .1, musicOut); } },
  norse: { tunes: () => SAGAS, play: (n, u, d, beat, k) => { bow(n, u, d * beat * .97, .17, musicOut); if (d >= 1) skin(u, k % 4 ? .28 : .5, musicOut); if (d >= 2) { skin(u + beat, .22, musicOut); skin(u + beat * 1.5, .16, musicOut); } if (k % 6 === 0) { bow('D3', u, beat * 7, .085, musicOut); bow('A3', u, beat * 7, .05, musicOut); } } },
};

BANDS.orcs = { tunes: () => EPICS, play: (n, u, d, beat, k) => {
  const low = n.slice(0, -1) + (+n.slice(-1) - 1); brass(n, u, d * beat * .94, .10, musicOut); if (d >= 1) { brass(low, u, d * beat * .9, .055, musicOut); skin(u, k % 4 ? .3 : .55, musicOut); } if (d >= 2) { skin(u + beat, .2, musicOut); skin(u + beat * 1.5, .28, musicOut); snare(u + beat, .07, musicOut); }
  if (k % 7 === 0) choir(['D4', 'A4', k % 2 ? 'F4' : 'D5'], u, beat * 6, .16, musicOut); } };

export const sound = {
  on: true, music: false, id: 'xmas',
  wake() { try { boot(); } catch { /* no audio on this device */ } },
  play(kind, side = 1) {
    if (!this.on || !ac) return;
    const t = ac.currentTime + .01;
    if (this.id === 'orcs') { ORCS[kind]?.(t, side); return; }
    if (this.id === 'norse') { if (kind === 'win') { if (side > 0) thunder(t, .7); else ghostly(t, -1, .3); horn(t + .3, .2); saga(1, t + 1.4, 15, .85, .17); cheer(t + 1.2, .25); } else NORSE[kind]?.(t, side); return; }
    if (this.id === 'war') { if (kind === 'win') { cannonShot(t, .7); march(side < 0 ? 'king' : 'marseillaise', t + .5, side < 0 ? 14 : 17, .8); } else WAR[kind]?.(t, side); return; }
    if (kind === 'pick') { tone(620, t, .06, .07, 'triangle'); jingle(t, .012); }
    if (kind === 'move') { tone(170, t, .12, .3, 'triangle'); hiss(t, .07, 900, .35); jingle(t + .02, .02); }
    if (kind === 'step') { hiss(t, .06, 1100 + Math.random() * 500, .22); tone(130, t, .06, .1, 'triangle'); }
    if (animal[kind]) animal[kind](ac, out, t);
    if (kind === 'throw') noiseHit(t, .18, .2, 'bandpass', 500, 1700, 1.2, out, .05);
    if (kind === 'splat') { noiseHit(t, .13, .5, 'lowpass', 2400, 400); drop(t, 170, 80, .08, .25); }
    if (kind === 'bonk') { drop(t, 420, 170, .16, .4); tone(690, t, .07, .12, 'triangle'); }
    if (kind === 'boing') { const o = tone(170, t, .42, .22, 'triangle'); for (let i = 0; i < 9; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 210 + i * 14 : 330 - i * 12, t + .045 * (i + 1)); }
    if (kind === 'pop') { drop(t, 300, 900, .07, .3); hiss(t + .03, .12, 3200, .4); bell('E6', t + .05, .06); }
    if (kind === 'whoomp') { drop(t, 130, 50, .3, .5); noiseHit(t, .4, .35, 'lowpass', 900, 150); }
    if (kind === 'hoho') hoho(ac, out, t, .85);
    if (kind === 'gallop') { for (let i = 0; i < 4; i++) jingle(t + i * .1, .03); }
    if (kind === 'take') { hiss(t, .22, 1500, .7, .6); tone(120, t, .2, .4, 'triangle'); bell('G5', t + .05, .09); bell('C6', t + .13, .08); }
    if (kind === 'check') { bell('A5', t, .16); bell('A5', t + .2, .16); }
    if (kind === 'gift') ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => bell(n, t + i * .07, .11));
    if (kind === 'no') tone(150, t, .14, .16, 'triangle');
    if (kind === 'win') { let u = t; for (const [n, d] of parse(TUNES[0].notes).slice(0, 11)) { bell(n, u, .17); jingle(u, .03); u += d * .19; } }
    if (kind === 'lose') ['E5', 'D5', 'C5', 'G4'].forEach((n, i) => bell(n, t + i * .3, .13));
  },
  // The tune falls silent while the drummers play, so the two do not fight.
  hush(on) { if (!ac || on === this.quiet) return; this.quiet = on; musicOut.gain.setTargetAtTime(on ? 0 : .32, ac.currentTime, .25); },
  setMusic(on) {
    this.music = on; clearTimeout(timer); if (!on || !ac) return;
    const run = i => {
      if (!this.music) return;
      const band = BANDS[this.id], list0 = band.tunes(), { beat, notes } = list0[i % list0.length]; let u = ac.currentTime + .1; const list = parse(notes), start = u; let k = 0;
      // Scheduled a little at a time, so switching it off is immediate.
      const step = () => {
        if (!this.music) return;
        if (document.hidden) { u = Math.max(u, ac.currentTime + .1); timer = setTimeout(step, 400); return; }
        while (k < list.length && u < ac.currentTime + .35) { const [n, d] = list[k++]; band.play(n, u, d, beat, k - 1); u += d * beat; }
        timer = setTimeout(k < list.length ? step : () => run(i + 1), k < list.length ? 120 : 2200);
      };
      step();
    };
    run(0);
  },
};
