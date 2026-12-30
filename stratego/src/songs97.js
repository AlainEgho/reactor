// What is played at Stirling: the pipes for the Scots, shawms and a harp for the English. The tunes are in ../../scots/tunes.js; two of the pipers' are traditional
// (Scotland the Brave, and the rowing air of the Skye Boat Song), the others were written for these games.
import { PIPES, COURT, parse } from '../../scots/tunes.js';
const TONES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], step = n => TONES.indexOf(n.replace(/\d/, ''));
// Finds a chord for every `span` beats: the one of `choice` that shares most with the tune.
function harmony(notes, span, choice) {
  const total = notes.reduce((a, n) => a + n[1], 0), out = [], notesOf = c => { const r = TONES.indexOf(c.replace('m', '')); return [r, (r + (c.endsWith('m') ? 3 : 4)) % 12, (r + 7) % 12]; };
  for (let at = 0; at < total - .01; at += span) { const share = c => { let u = 0, s = c === choice[0] ? .1 : 0; for (const [n, d] of notes) { const o = Math.min(u + d, at + span) - Math.max(u, at); if (o > 0) s += o * [1.2, .8, 1][notesOf(c).indexOf(step(n))] || 0; u += d; } return s; }; out.push([...choice].sort((a, b) => share(b) - share(a))[0]); }
  out[out.length - 1] = choice[0]; return out.join(' ');
}
export const make = (army, name, tune, span, choice, times = 1) => { const once = tune.notes.trim(), notes = Array(times).fill(once).join(' '); return { army, name, beat: tune.beat, span, pick: 0, notes, chords: harmony(parse(notes), span, choice) }; };
export const SONGS97 = [
  make('sc', 'Scotland the Brave', { ...PIPES.brave, notes: PIPES.brave.notes + ' r 1' }, 2, ['C', 'F', 'G'], 2), make('sc', 'The Gathering of the Glens', PIPES.gathering, 2, ['A', 'G'], 2), make('sc', 'Over the Sea to Skye', PIPES.skye, 3, ['C', 'F', 'G', 'Am']),
  make('en', 'The King’s Procession', COURT.procession, 2, ['Dm', 'C', 'A#', 'F', 'Gm'], 2), make('en', 'May Meadow', COURT.meadow, 3, ['F', 'C', 'A#', 'Dm'], 2),
];
const hz = m => 440 * 2 ** ((m - 69) / 12);
function env(ac, to, t, len, vol, rise = .012) { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.setValueAtTime(vol, t + Math.max(rise * 1.5, len - rise)); g.gain.linearRampToValueAtTime(0, t + len + rise); g.connect(to); return g; }
function osc(ac, to, type, f, t, len) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t); o.stop(t + len + .05); return o; }
// The chanter: a bright double reed that never stops for breath, with a quick grace note before each new one.
function chanter(ac, to, m, t, len, vol) {
  const f = hz(m), g = env(ac, to, t, len, vol), h = ac.createBiquadFilter(), b = ac.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 420; b.type = 'peaking'; b.frequency.value = 1250; b.gain.value = 11; b.Q.value = .9; b.connect(h); h.connect(g);
  for (const [k, w, y] of [[1, .55, 'sawtooth'], [1.003, .4, 'square'], [2.001, .16, 'sawtooth']]) { const v = ac.createGain(); v.gain.value = w; v.connect(b); const o = osc(ac, v, y, f * k, t, len); if (len > .12) { o.frequency.setValueAtTime(f * k * 1.5, t); o.frequency.setValueAtTime(f * k, t + .028); } }
}
function drone(ac, to, root, t, len, vol) { for (const [oct, w] of [[36, 1], [48, .6], [48, .5]]) { const f = hz(oct + root) * (1 + Math.random() * .002), g = env(ac, to, t, len, vol * w, .06), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f * 7; l.connect(g); osc(ac, l, 'sawtooth', f, t, len); } }
function string(ac, to, m, t, vol) { for (const [k, w, s] of [[1, 1, 1], [2, .4, .5], [3, .2, .2]]) { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * w, t + .004); g.gain.exponentialRampToValueAtTime(.0003, t + s); g.connect(to); osc(ac, g, 'triangle', hz(m) * k, t, s); } }
function shawm(ac, to, m, t, len, vol) { const f = hz(m), g = env(ac, to, t, len, vol, .025), l = ac.createBiquadFilter(), v = ac.createGain(); l.type = 'lowpass'; l.Q.value = 1.4; l.frequency.value = f * 4.5; l.connect(g); osc(ac, l, 'sawtooth', f, t, len); v.gain.value = .3; v.connect(l); osc(ac, v, 'square', f * 2, t, len); }
export const STYLE97 = { // as in songs.js: lead plays the tune, back everything under it
  sc: { lead: (ac, to, m, t, L) => chanter(ac, to, m, t, L * 1.1, .042), back: ({ ac, to, drums, list, at, beat, span, i, last, home }) => { const len = beat * span; if (i % 2 === 0) list.push([at, t => drone(ac, to, home, t, len * (last ? 1 : 2) + .05, .032)]); list.push([at, t => { drums.bass(t, i % 2 ? .28 : .42, to); drums.snare(t, .07, to); }]); if (!last) for (const [d, v] of span === 3 ? [[1, .05], [2, .07]] : [[.75, .05], [1, .11], [1.5, .05], [1.75, .06]]) list.push([at + d * beat, t => drums.snare(t, v, to)]); } },
  en: { lead: (ac, to, m, t, L, half) => { string(ac, to, m + 12, t, half ? .1 : .16); shawm(ac, to, m, t, L, half ? .055 : .03); }, back: ({ ac, to, drums, list, at, beat, span, root, tri, i, last }) => { list.push([at, t => { string(ac, to, root + 36, t, .2); string(ac, to, root + 43, t + .03, .1); drums.bass(t, .2, to); }]); if (last) return; for (let k = 1; k < span * (span === 3 ? 1 : 2); k++) list.push([at + k * beat / (span === 3 ? 1 : 2), t => string(ac, to, tri[(k + i) % 3] + 12, t, .06)]); list.push([at + beat * (span === 3 ? 2 : 1), t => drums.snare(t, .045, to)]); } },
};
