// What is played by the Nile: double reed pipes, harp, hand drum and sistrum for the Egyptians; horns, drums and a lyre for the Romans. The tunes are in ../../egypt/tunes.js:
// the Song of Seikilos is the oldest complete song there is, the others were written for these games.
import { NILE, ROME } from '../../egypt/tunes.js';
import { make } from './songs97.js';
import { reed, pluck, hit, skin, dum, tek, near, beatOn } from './songs.js';

export const SONGS30 = [
  make('eg', 'The Barge of Cleopatra', NILE.barge, 2, ['D', 'D#', 'Gm', 'Cm'], 2), make('eg', 'Dance of the Sistrum', NILE.sistrum, 2, ['A', 'A#', 'Dm', 'Gm'], 2), make('eg', 'The Caravan', NILE.caravan, 2, ['E', 'F', 'Am', 'Dm'], 2),
  make('rm', 'March of the Tenth Legion', ROME.legions, 2, ['Dm', 'C', 'F', 'Am', 'G'], 2), make('rm', 'The Triumph', ROME.triumph, 2, ['C', 'F', 'G', 'Dm'], 2), { ...make('rm', 'The Song of Seikilos', ROME.seikilos, 3, ['A', 'D', 'G', 'Bm']), quiet: true },
];
const shake = (ac, to, t, v) => { for (const [d, k] of [[0, 1], [.055, .5]]) hit(ac, to, t + d, .09, v * k, 'highpass', 7200); }; // a sistrum
function cornu(ac, to, m, t, len, vol) { for (const [k, w] of [[1, 1], [.5, .5]]) { const f = 440 * 2 ** ((m - 69) / 12) * k, g = ac.createGain(), l = ac.createBiquadFilter(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * w, t + .04); g.gain.setValueAtTime(vol * w * .85, t + len * .75); g.gain.linearRampToValueAtTime(0, t + len + .06); l.type = 'lowpass'; l.Q.value = 1; l.frequency.setValueAtTime(f * 1.4, t); l.frequency.linearRampToValueAtTime(f * 5.5, t + .06); l.frequency.linearRampToValueAtTime(f * 3, t + len); l.connect(g); g.connect(to); for (const q of [.997, 1.003]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * q; o.connect(l); o.start(t); o.stop(t + len + .08); } } }
export const STYLE30 = { // as in songs.js: lead plays the tune, back everything under it
  eg: { lead: (ac, to, m, t, L, half) => { reed(ac, to, m, t, L, .05, { cut: 4, wave: 'square', shake: .012, rate: 5.6, slide: .965 }); reed(ac, to, m, t + .01, L, .03, { cut: 3, q: 2, shake: .009, rate: 5.1, slide: .975 }); if (half) pluck(ac, to, m + 12, t, Math.max(.5, L), .12, 5); },
    back: o => { const { ac, to, list, at, beat, span, root, tri, i, last } = o; if (i % 2 === 0) list.push([at, t => { pluck(ac, to, near(root, 38), t, 1.3, .15, 4); reed(ac, to, near(root, 50), t, beat * span * (last ? 1 : 1.95), .012, { cut: 2.4, wave: 'square', shake: .003, slide: 1 }); }]); beatOn(o, 'D-tDD-t-', .46, .2); if (!last) for (const d of [.5, 1.5]) list.push([at + d * beat, t => { shake(ac, to, t, .12); pluck(ac, to, tri[(i + (d > 1 ? 1 : 0)) % 3] + 12, t, .5, .05, 5); }]); } },
  rm: { lead: (ac, to, m, t, L, half) => { cornu(ac, to, m, t, L, half ? .085 : .1); if (half) pluck(ac, to, m + 12, t, .5, .08, 6); },
    back: o => { const { ac, to, drums, list, at, beat, span, root, tri, i, last } = o; list.push([at, t => { skin(ac, to, t, 62, .4, .5); drums.bass(t, .25, to); cornu(ac, to, near(root, 38), t, beat * span * .7, .04); }]); if (last) return; list.push([at + beat, t => { tek(ac, to, t, .2); pluck(ac, to, tri[i % 3] + 12, t, .4, .06, 5); drums.snare(t, .06, to); }]); if (span === 2) { list.push([at + beat * .5, t => hit(ac, to, t, .05, .09, 'bandpass', 1200)]); list.push([at + beat * 1.5, t => { dum(ac, to, t, .2); hit(ac, to, t, .05, .12, 'bandpass', 1200); }]); } else list.push([at + 2 * beat, t => pluck(ac, to, tri[(i + 1) % 3] + 12, t, .4, .06, 5)]); } },
};
