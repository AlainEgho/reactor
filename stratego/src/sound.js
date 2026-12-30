// All sound is made in the browser, so there is nothing to download. The tunes are traditional and out of copyright.
import { WW2, LIVE, of } from './era.js';
import { clans } from './sound97.js';
import { nile } from './sound30.js';
import { mars } from './sound21.js';
import { Songs, SONGS, score } from './songs.js';
import { ARMY } from './armies.js';
let ac, out, musicOut, timer = 0;
const boot = () => {
  if (ac) return ac.state === 'suspended' ? ac.resume() : 0;
  try { speechSynthesis.getVoices(); } catch { /* no voices here */ } // the first call only makes the browser fetch its list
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
const splash = (t, vol = .4) => { noiseHit(t, .45, vol, 'bandpass', 900, 2600, .6, out, .02); for (let i = 0; i < 5; i++) drop(t + .1 + i * .06, 700 + i * 90, 1100 + i * 80, .06, vol * .12); };
const quack = (t, vol = .16) => { for (let i = 0; i < 2; i++) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), u = t + i * .2; o.type = 'sawtooth'; o.frequency.setValueAtTime(330, u); o.frequency.exponentialRampToValueAtTime(210, u + .13); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 3; g.gain.setValueAtTime(0, u); g.gain.linearRampToValueAtTime(vol, u + .02); g.gain.exponentialRampToValueAtTime(.001, u + .15); o.connect(f); f.connect(g); g.connect(out); o.start(u); o.stop(u + .17); } };
const PLAY = {
  pick: t => { tap(t, .22); tap(t + .07, .16); }, move: t => { tap(t, .3); hiss(t, .09, 500, .3); }, step: t => { hiss(t, .07, 420 + Math.random() * 200, .32); drop(t, 120, 60, .07, .2); }, no: t => tap(t, .3), swap: t => { tap(t, .24); tap(t + .1, .3); }, shuffle: t => { for (let i = 0; i < 9; i++) tap(t + i * .05, .12 + Math.random() * .1); hiss(t, .4, 700, .2); },
  gallop: t => { for (let i = 0; i < 2; i++) for (const d of [0, .075, .15]) hoof(t + i * .3 + d, .22 + d); }, whinny: t => whinny(t, .3), run: t => { for (let i = 0; i < 6; i++) hiss(t + i * .09, .05, 500 + i % 2 * 150, .25); },
  cloak: t => { noiseHit(t, .42, .5, 'bandpass', 380, 2100, .8, out, .1); noiseHit(t + .3, .16, .3, 'bandpass', 1600, 700, 1, out, .01); brass('G3', t + .05, .5, .09); brass('C4', t + .05, .5, .08); },
  shot: t => musket(t, .5), far: t => cannonShot(t, .15, true), volley: t => { for (let i = 0; i < 7; i++) musket(t + Math.random() * .3, .08); }, blade: t => clash(t, .1 + Math.random() * .04), stab: t => { clash(t, .06); drop(t, 150, 60, .12, .35); }, slap: t => { noiseHit(t, .07, .6, 'bandpass', 1500, 700, .7); drop(t, 240, 110, .06, .25); }, chop: t => { noiseHit(t, .05, .5, 'bandpass', 1900, 700); drop(t, 210, 80, .12, .55); },
  fuse: t => { for (let i = 0; i < 16; i++) noiseHit(t + i * .045 + Math.random() * .02, .05, .14, 'highpass', 5200, 3600); }, boom: t => { cannonShot(t, 1.1); noiseHit(t + .05, 2.3, .8, 'lowpass', 500, 45); for (let i = 0; i < 12; i++) noiseHit(t + .35 + i * .08 + Math.random() * .05, .06, .14, 'bandpass', 1700, 500); }, fizzle: t => { noiseHit(t, .5, .3, 'highpass', 5200, 2000); drop(t + .2, 300, 90, .2, .3); },
  fall: t => { drop(t, 130, 45, .22, .55); noiseHit(t, .16, .4, 'lowpass', 900, 200); noiseHit(t + .12, .1, .16, 'bandpass', 2400, 1200); }, cheer: t => cheer(t, .24), salute: t => { for (const [n, d, l] of [['G4', 0, .1], ['C5', .12, .35]]) brass(n, t + d, l, .12); }, roll: t => roll(t, .5, .13), splash: t => splash(t), quack: t => quack(t),
  begin: t => { roll(t, .5, .16); for (const [n, d, l] of [['C5', .55, .12], ['C5', .72, .1], ['C5', .84, .1], ['E5', .96, .3], ['C5', 1.28, .12], ['E5', 1.42, .12], ['G5', 1.56, .6]]) brass(n, t + d, l, .15); cheer(t + 1.3, .2); }, sad: t => { for (const [n, d] of [['E4', 0], ['D4', .22], ['C4', .44]]) brass(n, t + d, d > .4 ? .5 : .2, .09); },
  win: (t, side) => { cannonShot(t, .7); march(side < 0 ? 'king' : 'marseillaise', t + .5, side < 0 ? 14 : 17, .8); cheer(t + .9, .28); }, lose: t => { for (let i = 0; i < 4; i++) { roll(t + i * .7, .16, .1); drop(t + i * .7 + .2, 90, 45, .5, .5); } ['G4', 'F4', 'D#4', 'C4'].forEach((n, i) => brass(n, t + i * .7, .6, .1)); },
};
// ---------- 1944: engines, automatic fire and what falls out of the sky ----------
function motor(t, len, f0, f1, vol, { beat = 0, cut = 700 } = {}) {
  const l = ac.createBiquadFilter(), g = ac.createGain(); l.type = 'lowpass'; l.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .18); g.gain.setValueAtTime(vol, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); l.connect(g); g.connect(out);
  for (const [k, type] of [[1, 'sawtooth'], [.503, 'square']]) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * k, t); o.frequency.linearRampToValueAtTime(f1 * k, t + len * .55); o.frequency.linearRampToValueAtTime(f0 * k * 1.1, t + len); o.connect(l); o.start(t); o.stop(t + len + .02); }
  if (beat) for (let u = 0; u < len * .85; u += beat) noiseHit(t + u, .05, vol * .8, 'bandpass', 900, 500, 1.4);
}
const crack = (t, vol = .5) => { noiseHit(t, .03, vol * .8, 'highpass', 4200, 2600); noiseHit(t, .17, vol, 'bandpass', 1900, 320, .6); drop(t, 210, 65, .09, .5 * vol); };
const whistle = (t, len, f0, f1, vol) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); };
// A formation: many engines that are never quite in step.
function drone(t, len, vol) { const l = ac.createBiquadFilter(), g = ac.createGain(); l.type = 'lowpass'; l.frequency.setValueAtTime(180, t); l.frequency.linearRampToValueAtTime(620, t + len * .5); l.frequency.linearRampToValueAtTime(160, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * .48); g.gain.linearRampToValueAtTime(0, t + len); l.connect(g); g.connect(out); for (const f of [77, 79.3, 81, 116, 118.5, 156]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.05, t); o.frequency.linearRampToValueAtTime(f * .93, t + len); const v = ac.createGain(); v.gain.value = .3; o.connect(v); v.connect(l); o.start(t); o.stop(t + len); } }
function siren(t, len, vol) { const l = ac.createBiquadFilter(), g = ac.createGain(); l.type = 'bandpass'; l.Q.value = .8; l.frequency.setValueAtTime(700, t); l.frequency.linearRampToValueAtTime(1500, t + len * .75); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len); l.connect(g); g.connect(out); for (const k of [1, 1.012]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260 * k, t); o.frequency.linearRampToValueAtTime(720 * k, t + len * .72); o.frequency.linearRampToValueAtTime(380 * k, t + len); o.connect(l); o.start(t); o.stop(t + len); } }
const TUNES44 = {
  yankee: { beat: .4, notes: 'C5 .5 C5 .5 D5 .5 E5 .5 C5 .5 E5 .5 D5 .5 G4 .5 C5 .5 C5 .5 D5 .5 E5 .5 C5 1 B4 1 C5 .5 C5 .5 D5 .5 E5 .5 F5 .5 E5 .5 D5 .5 C5 .5 B4 .5 G4 .5 A4 .5 B4 .5 C5 1 C5 1 A4 .75 B4 .25 A4 .5 G4 .5 A4 .5 B4 .5 C5 1 G4 .75 A4 .25 G4 .5 F4 .5 E4 1 G4 1 A4 .75 B4 .25 A4 .5 G4 .5 A4 .5 B4 .5 C5 .5 A4 .5 G4 .5 C5 .5 B4 .5 D5 .5 C5 1 C5 1' },
  joy: { beat: .42, notes: 'E5 1 E5 1 F5 1 G5 1 G5 1 F5 1 E5 1 D5 1 C5 1 C5 1 D5 1 E5 1 E5 1.5 D5 .5 D5 2 E5 1 E5 1 F5 1 G5 1 G5 1 F5 1 E5 1 D5 1 C5 1 C5 1 D5 1 E5 1 D5 1.5 C5 .5 C5 2' },
};
if (WW2) {
  Object.assign(MARCHES, TUNES44); // for the end of a game; what is played in between is in songs.js
  Object.assign(PLAY, {
    tank: t => { motor(t, 1.3, 46, 74, .5, { beat: .075, cut: 420 }); }, jeep: t => motor(t, 1.05, 80, 168, .24), bike: t => { motor(t, 1.1, 92, 236, .26, { cut: 1300 }); for (let u = 0; u < .8; u += .045) noiseHit(t + u, .03, .12, 'bandpass', 500, 260); }, gallop: t => motor(t, .55, 48, 70, .4, { beat: .08, cut: 420 }),
    shot: t => crack(t, .5), round: t => crack(t, .3), pop: t => crack(t, .07), ping: t => { for (const f of [1900, 2830]) tone(f * (1 + Math.random() * .3), t, .22, .05); }, cannon: t => cannonShot(t, .8), toss: t => noiseHit(t, .2, .12, 'bandpass', 500, 1500, 1, out, .05), incoming: t => whistle(t, .26, 2100, 700, .13), beep: (t, n) => tone(780 + n * 30, t, .07, .11, 'square'), click: t => { tap(t, .3); noiseHit(t + .05, .03, .3, 'highpass', 4000, 3000); }, fuse: t => { for (let i = 0; i < 9; i++) tone(1250, t + i * .08 - i * i * .002, .04, .1, 'square'); },
    far: t => cannonShot(t, .13, true), volley: t => { for (let b = 0; b < 3; b++) for (let i = 0; i < 6; i++) crack(t + b * .42 + Math.random() * .05 + i * .06, .05); }, flak: t => { noiseHit(t, .3, .1, 'lowpass', 700, 120); drop(t, 120, 50, .14, .12); }, drone: (t, len) => drone(t, len, .42), siren: (t, len) => siren(t, len, .3), whistle: (t, len) => whistle(t, len, 1750, 520, .1), bomb: (t, size) => { cannonShot(t, .4 + .45 * size); noiseHit(t + .04, 1 + size, .5 * size, 'lowpass', 460, 45); for (let i = 0; i < 7 * size; i++) noiseHit(t + .3 + i * .08 + Math.random() * .05, .05, .09, 'bandpass', 1500, 500); },
    howitzer: t => { cannonShot(t, .5); noiseHit(t + .03, .9, .28, 'lowpass', 520, 60); }, atgun: t => { crack(t, .3); cannonShot(t, .32); }, shell: (t, len) => whistle(t, len, 1150, 420, .05), burst: (t, size) => { cannonShot(t, .16 + .3 * size); noiseHit(t + .04, 1, .28 * size, 'lowpass', 460, 45); }, ram: t => { tap(t, .16); for (const f of [620, 1480]) tone(f, t + .06, .14, .05); }, brass: t => { for (const [d, f] of [[0, 2350], [.13, 2720], [.21, 2480]]) tone(f, t + d, .2, .03); }, chute: t => { noiseHit(t, .16, .2, 'bandpass', 500, 1500, .8, out, .03); noiseHit(t + .15, .3, .08, 'bandpass', 900, 500); }, land: t => { drop(t, 120, 50, .12, .25); noiseHit(t, .1, .15, 'lowpass', 800, 200); },
    begin: t => { for (const [n, d, l] of [['G4', 0, .14], ['G4', .19, .14], ['G4', .38, .14], ['D#4', .57, .8]]) { brass(n, t + d, l, .15); brass(n.replace('4', '3'), t + d, l, .12); drop(t + d, 90, 50, .16, .4); } cheer(t + 1.1, .2); }, // three short and one long: V for victory
    win: (t, side) => { cannonShot(t, .6); march(side < 0 ? 'joy' : 'yankee', t + .5, side < 0 ? 15 : 28, .8); cheer(t + .9, .28); },
  });
}
// The hand-cranked siren of an outpost: twice up, and slowly down.
PLAY.alarm = t => { const l = ac.createBiquadFilter(), g = ac.createGain(), T = 4.4; l.type = 'lowpass'; l.frequency.value = 1700; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.15, t + .5); g.gain.setValueAtTime(.15, t + 2.9); g.gain.linearRampToValueAtTime(0, t + T); l.connect(g); g.connect(out); for (const [k, type] of [[1, 'sawtooth'], [1.006, 'square'], [1.5, 'triangle']]) { const o = ac.createOscillator(), v = ac.createGain(); v.gain.value = type === 'square' ? .3 : .5; o.type = type; o.frequency.setValueAtTime(190 * k, t); for (const [d, f] of [[.9, 610], [1.7, 430], [2.5, 610], [T, 170]]) o.frequency.linearRampToValueAtTime(f * k, t + d); o.connect(v); v.connect(l); o.start(t); o.stop(t + T + .05); } };
// The alarm, twice, by a voice the device has itself and in the language of whoever stands on the tower; without one, two short shouts.
function cry(side) {
  try { const all = speechSynthesis.getVoices().filter(v => v.localService), a = ARMY[LIVE ? side : 1], own = all.find(v => v.lang.replace('_', '-').startsWith(a.lang)), v = own || all.find(v => v.lang.startsWith('en')) || all.find(v => v.lang.startsWith('de')); if (v) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(own ? a.cry : 'Alarm! Alarm!'); u.voice = v; u.lang = v.lang; u.rate = 1.15; u.pitch = 1.15; u.volume = 1; speechSynthesis.speak(u); return 'voice'; } } catch { /* no voices here */ }
  for (const d of [.05, .62]) for (const [at, len, f0, f1, A, B] of [[0, .16, 190, 215, 760, 1200], [.17, .34, 260, 200, 700, 1050]]) { const t = ac.currentTime + d + at, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .03); g.gain.setValueAtTime(.45, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); g.connect(out); for (const [F, q, a] of [[A, 5, 1], [B, 7, .7], [2500, 9, .2]]) { const b = ac.createBiquadFilter(), v = ac.createGain(), o = ac.createOscillator(); b.type = 'bandpass'; b.frequency.value = F; b.Q.value = q; v.gain.value = a; o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + len); o.connect(b); b.connect(v); v.connect(g); o.start(t); o.stop(t + len); } }
  return 'shout';
}
// The special weapons: pings going out and one coming back, a motor that comes nearer, a long hiss.
Object.assign(PLAY, {
  radar: t => { if (!WW2) { for (const d of [0, .11, .22]) { tap(t + d, .3); tone(1800 + d * 900, t + d, .09, .05); } return; } for (const [d, f, v] of [[0, 1180, .16], [.55, 1180, .13], [1.1, 1180, .1], [1.28, 1570, .16]]) { tone(f, t + d, .5, v); tone(f * 2.01, t + d, .22, v * .25); } noiseHit(t, 1.9, .05, 'bandpass', 500, 1500, 3, out, .5); },
  missile: t => { noiseHit(t, 1.75, .55, 'bandpass', 260, 1500, .7, out, 1.3); noiseHit(t, 1.7, .4, 'lowpass', 160, 420, .7, out, 1.2); if (!WW2) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(430, t + 1.6); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + 1.4); g.gain.linearRampToValueAtTime(0, t + 1.68); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.7); },
  smoke: t => { drop(t, 190, 70, .16, .35); noiseHit(t + .05, 1.9, .3, 'bandpass', 3800, 1500, .5, out, .12); noiseHit(t + .1, 1.6, .2, 'lowpass', 700, 250, .7, out, .3); },
  drift: t => noiseHit(t, .9, .1, 'bandpass', 500, 900, .8, out, .4),
});
PLAY.thunder = t => { const far = .5 + Math.random() * .5; if (far > .8) noiseHit(t, .12, .3, 'highpass', 1500, 500); for (let i = 0; i < 4; i++) noiseHit(t + i * (.25 + Math.random() * .3), 1.6 - i * .2, .5 * far * (1 - i * .17), 'lowpass', 260 - i * 30, 45, .7, out, .06); drop(t, 62, 26, 1.8, .5 * far); };
// The end of a battle: something very large comes up out of the ground, and rockets go up over it.
Object.assign(PLAY, {
  rise: t => { noiseHit(t, 3, .5, 'lowpass', 90, 260, .8, out, 2.2); drop(t, 34, 58, 3, .35); for (let i = 0; i < 14; i++) noiseHit(t + .2 + i * .18 + Math.random() * .1, .14, .1, 'lowpass', 700, 160); },
  stand: t => { cannonShot(t, .55); for (const [f, d] of [[523.25, 0], [659.25, .07], [783.99, .14], [1046.5, .21]]) tone(f, t + .05 + d, 1.3, .05, 'triangle'); },
  rocket: (t, len) => { whistle(t, len, 520, 1500 + Math.random() * 500, .022); noiseHit(t, len, .05, 'bandpass', 900, 2600, .8, out, len * .3); },
  star: (t, size) => { const far = .5 + Math.random() * .3; drop(t, 105, 34, .7, .5 * size * far); noiseHit(t, .06, .22 * far, 'highpass', 1600, 700); noiseHit(t + .01, 1.1, .3 * size * far, 'lowpass', 620, 70); },
  glitter: t => { for (let i = 0; i < 20; i++) noiseHit(t + Math.random() * .8, .025, .02 + Math.random() * .05, 'highpass', 5200, 3200); },
});
let shower = null; const DRUMS = { snare, bass: (t, vol, to) => { drop(t, 92, 46, .24, vol, to); noiseHit(t, .05, vol * .25, 'lowpass', 500, 120, .7, to); } }, songs = LIVE ? new Songs(DRUMS) : null;
// The first bars of a guest's own tune, for the start and the end of a battle.
function strain(key, t, from, sec, vol = 2.1) { const song = SONGS.find(s => s.army === key), to = ac.createGain(), q = score(song, ac, to, DRUMS); to.gain.setValueAtTime(vol * .32, t); to.gain.setValueAtTime(vol * .32, t + sec - .5); to.gain.linearRampToValueAtTime(0, t + sec + .4); to.connect(out); for (const [at, f] of q.list) if (at >= from && at < from + sec) f(t + at - from); setTimeout(() => to.disconnect(), (sec + 2) * 1000); return to; }
if (WW2) {
  const begin = PLAY.begin, plain = side => ['us', 'ge'].includes(ARMY[side].key);
  PLAY.begin = (t, side) => { if (plain(side)) return begin(t, side); strain(ARMY[side].key, t, 0, 3.4); cheer(t + 1.4, .2); };
  PLAY.win = (t, side) => { if (!plain(side)) { cannonShot(t, .6); strain(ARMY[side].key, t + .5, 0, 9); cheer(t + .9, .28); return; } cannonShot(t, .6); march(ARMY[side].key === 'ge' ? 'joy' : 'yankee', t + .5, ARMY[side].key === 'ge' ? 15 : 28, .8); cheer(t + .9, .28); };
}
const other = of({ 1297: clans, 30: nile, 2150: mars }); if (other) Object.assign(PLAY, other({ get ac() { return ac; }, get out() { return out; }, tone, hiss, noiseHit, drop, hoof, clash, brass, whinny, cheer, hz, strain }));
export const sound = {
  on: true, music: false, songs, wake() { try { boot(); } catch { /* no audio on this device */ } if (songs && ac && this.music && !songs.on) songs.start(ac, musicOut); },
  play(kind, side = 1) { if (songs && (kind === 'win' || kind === 'lose' || kind === 'sad')) songs.hush(); if (this.on && ac) PLAY[kind]?.(ac.currentTime + .01, side); },
  // Whoever is chosen in the start menu plays a few bars; the next one takes over from him.
  preview(key) { if (this.tune) { const { to } = this.tune; to.gain.cancelScheduledValues(ac.currentTime); to.gain.setTargetAtTime(0, ac.currentTime, .06); setTimeout(() => to.disconnect(), 500); this.tune = null; } if (!key || !this.on || !ac) return; songs?.hush(); this.tune = { to: strain(key, ac.currentTime + .08, 0, 5.2) }; },
  alarm(side) { if (this.on && ac) return cry(side); },
  rain(k) { // one long loop of noise: the hiss of the drops and the patter on the ground
    if (!this.on) k = 0; if (!ac || (!shower && !k)) return; if (!shower) { const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .004 ? 1 : .32); const s = ac.createBufferSource(), hi = ac.createBiquadFilter(), lo = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = b; s.loop = true; hi.type = 'highpass'; hi.frequency.value = 700; lo.type = 'lowpass'; lo.frequency.value = 5200; v.gain.value = 0; s.connect(hi); hi.connect(lo); lo.connect(v); v.connect(out); s.start(); shower = { v, k: 0 }; }
    if (Math.abs(shower.k - k) > .01 || (!k && shower.k)) { shower.k = k; shower.v.gain.setTargetAtTime(k * .16, ac.currentTime, .3); }
  },
  setMusic(on, wait) {
    if (songs) { this.music = on; if (!on) songs.stop(); else if (ac) songs.start(ac, musicOut, wait); return; }
    this.music = on; clearTimeout(timer); if (!on || !ac) return;
    const run = i => {
      if (!this.music) return;
      const all = Object.values(MARCHES), { beat, notes } = all[i % all.length]; let u = ac.currentTime + .1; const list = parse(notes), start = u; let k = 0;
      // Scheduled a little at a time, so switching it off is immediate.
      const step = () => {
        if (!this.music) return;
        if (document.hidden) { u = Math.max(u, ac.currentTime + .1); timer = setTimeout(step, 400); return; }
        while (k < list.length && u < ac.currentTime + .35) { const [n, d] = list[k++]; brass(n, u, d * beat * .9, .13, musicOut); if (d >= 1) snare(u, .16, musicOut); if (d >= 2) roll(u + beat, beat * .9, .1, musicOut); u += d * beat; }
        timer = setTimeout(k < list.length ? step : () => run(i + 1), k < list.length ? 120 : 2200);
      };
      step();
    };
    run(0);
  },
};
