// Tunes for the Nile. The Song of Seikilos is the oldest complete song we have (about 1900 years old), set here from its old letters; the rest was written for these games.
import { parse, list } from '../scots/tunes.js';
export const NILE = {
  barge: { beat: .46, root: 'D', notes: 'A4 1.5 A#4 .5 A4 1 G4 .5 F#4 .5 G4 1 A4 1 D4 2 F#4 .5 G4 .5 A4 1 A#4 1 C5 .5 A#4 .5 A4 1 G4 1 A4 2 D5 1.5 C5 .5 A#4 .5 A4 .5 G4 1 F#4 .5 G4 .5 A4 1 F#4 .5 D#4 .5 D4 1 D#4 .5 F#4 .5 G4 1 F#4 .5 D#4 .5 D4 1 D4 2 D4 2' },
  sistrum: { beat: .3, root: 'A', notes: 'A4 1 A4 .5 A#4 .5 C#5 1 A#4 .5 A4 .5 C#5 1 D5 .5 C#5 .5 A#4 1 A4 1 E5 1 E5 .5 F5 .5 E5 .5 D5 .5 C#5 1 D5 .5 C#5 .5 A#4 .5 C#5 .5 A4 2 E5 1 F5 .5 E5 .5 D5 1 C#5 1 D5 .5 E5 .5 C#5 .5 A#4 .5 A4 1 G4 1 A4 .5 A#4 .5 C#5 .5 D5 .5 C#5 .5 A#4 .5 A4 1 A#4 1 A4 1 A4 2' },
  caravan: { beat: .36, root: 'E', notes: 'E4 2 F4 1 G#4 1 A4 1.5 G#4 .5 F4 1 E4 1 B4 2 C5 1 B4 1 A4 1 G#4 1 A4 2 B4 1 C5 .5 B4 .5 A4 1 G#4 1 A4 .5 B4 .5 A4 .5 G#4 .5 F4 2 E4 1 F4 .5 G#4 .5 F4 .5 E4 .5 D4 1 E4 2 E4 2' },
};
export const ROME = {
  legions: { beat: .42, root: 'D', notes: 'D4 1 D4 .75 D4 .25 A4 1.5 G4 .5 A4 1 C5 1 D5 2 D5 1 C5 .75 A4 .25 C5 1 A4 1 G4 .75 A4 .25 F4 1 D4 2 D4 1 D4 .75 D4 .25 A4 1.5 G4 .5 A4 1 D5 1 E5 2 F5 1 E5 .75 D5 .25 C5 1 A4 1 C5 .75 A4 .25 G4 1 A4 2 D4 2 A4 2' },
  triumph: { beat: .36, root: 'C', notes: 'C5 .75 C5 .25 C5 1 G4 1 C5 1 E5 .75 D5 .25 C5 1 D5 2 D5 .75 D5 .25 D5 1 G4 1 D5 1 F5 .75 E5 .25 D5 1 E5 2 G5 1.5 F5 .5 E5 1 C5 1 A5 1.5 G5 .5 F5 1 D5 1 G5 .75 E5 .25 F5 .75 D5 .25 C5 1 B4 1 C5 2 C5 2' },
  seikilos: { beat: .4, root: 'A', notes: 'A4 1 E5 2 E5 3 C#5 1 D5 1 E5 1 D5 3 C#5 1 D5 1 E5 1 D5 1 C#5 1 B4 1 A4 2 B4 1 G4 3 A4 1 C#5 1 E5 1 D5 1 C#5 1 D5 1 C#5 1 A4 1 B4 1 G4 3 A4 1 C#5 1 B4 1 D5 1 E5 1 C#5 1 A4 1 A4 1 A4 1 F#4 1 E4 5' },
};
export const TUNE_NILE = { nile: NILE, rome: ROME, parse, parade(side) { const a = Object.values(side > 0 ? NILE : ROME).filter(t => t !== ROME.seikilos && t !== NILE.caravan), t = list(a[Math.floor(Math.random() * a.length)]), notes = [...t.notes, ...t.notes.map(o => ({ ...o, at: o.at + t.length }))]; return { beat: t.beat, root: t.root, notes, length: t.length * 2 + 2 }; } };
