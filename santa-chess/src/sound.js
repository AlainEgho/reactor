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

export const sound = {
  on: true, music: false,
  wake() { try { boot(); } catch { /* no audio on this device */ } },
  play(kind) {
    if (!this.on || !ac) return;
    const t = ac.currentTime + .01;
    if (kind === 'pick') { tone(620, t, .06, .07, 'triangle'); jingle(t, .012); }
    if (kind === 'move') { tone(170, t, .12, .3, 'triangle'); hiss(t, .07, 900, .35); jingle(t + .02, .02); }
    if (kind === 'step') { hiss(t, .06, 1100 + Math.random() * 500, .22); tone(130, t, .06, .1, 'triangle'); }
    if (animal[kind]) animal[kind](ac, out, t);
    if (kind === 'hoho') hoho(ac, out, t, .85);
    if (kind === 'gallop') { for (let i = 0; i < 4; i++) jingle(t + i * .1, .03); }
    if (kind === 'take') { hiss(t, .22, 1500, .7, .6); tone(120, t, .2, .4, 'triangle'); bell('G5', t + .05, .09); bell('C6', t + .13, .08); }
    if (kind === 'check') { bell('A5', t, .16); bell('A5', t + .2, .16); }
    if (kind === 'gift') ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => bell(n, t + i * .07, .11));
    if (kind === 'no') tone(150, t, .14, .16, 'triangle');
    if (kind === 'win') { let u = t; for (const [n, d] of parse(TUNES[0].notes).slice(0, 11)) { bell(n, u, .17); jingle(u, .03); u += d * .19; } }
    if (kind === 'lose') ['E5', 'D5', 'C5', 'G4'].forEach((n, i) => bell(n, t + i * .3, .13));
  },
  setMusic(on) {
    this.music = on; clearTimeout(timer); if (!on || !ac) return;
    const run = i => {
      if (!this.music) return;
      const { beat, notes } = TUNES[i % TUNES.length]; let u = ac.currentTime + .1; const list = parse(notes), start = u; let k = 0;
      // Scheduled a little at a time, so switching it off is immediate.
      const step = () => {
        if (!this.music) return;
        if (document.hidden) { u = Math.max(u, ac.currentTime + .1); timer = setTimeout(step, 400); return; }
        while (k < list.length && u < ac.currentTime + .35) { const [n, d] = list[k++]; bell(n, u, .2, musicOut, 1.6); if (d >= 1) bell(n.slice(0, -1) + (+n.slice(-1) - 1), u, .07, musicOut, 1.4); u += d * beat; }
        timer = setTimeout(k < list.length ? step : () => run(i + 1), k < list.length ? 120 : 2200);
      };
      step();
    };
    run(0);
  },
};
