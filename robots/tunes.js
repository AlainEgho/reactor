// Tunes for Mars, all written for these games: machines count in even steps, the visitors drift.
import { parse, list } from '../scots/tunes.js';
export const BOTS = {
  assembly: { beat: .32, root: 'A', notes: 'A4 .5 A4 .5 C5 .5 A4 .5 E5 1 D5 .5 C5 .5 A4 .5 A4 .5 C5 .5 A4 .5 G4 1 A4 1 A4 .5 A4 .5 C5 .5 A4 .5 E5 1 G5 .5 E5 .5 D5 .5 C5 .5 D5 .5 B4 .5 A4 2 F4 .5 F4 .5 A4 .5 F4 .5 C5 1 B4 .5 A4 .5 G4 .5 G4 .5 B4 .5 G4 .5 D5 1 C5 .5 B4 .5 A4 .5 C5 .5 E5 .5 A5 .5 G5 .5 E5 .5 D5 .5 B4 .5 C5 .5 A4 .5 B4 .5 G4 .5 A4 2' },
  launch: { beat: .4, root: 'C', notes: 'C4 1 G4 1 C5 2 B4 .5 C5 .5 D5 1 G4 2 A4 1 C5 1 F5 2 E5 .5 D5 .5 C5 1 D5 2 C4 1 G4 1 E5 2 D5 .5 E5 .5 F5 1 A5 2 G5 1.5 F5 .5 E5 1 D5 1 C5 2 C5 2' },
  orbit: { beat: .5, root: 'D', notes: 'D5 1 A4 .5 D5 .5 F#5 1 E5 .5 D5 .5 B4 1 D5 .5 B4 .5 A4 2 G4 1 B4 .5 D5 .5 E5 1 D5 .5 B4 .5 C#5 1 E5 1 A4 2 D5 1 F#5 .5 A5 .5 G5 1 F#5 .5 E5 .5 F#5 1 D5 1 B4 2 G4 1 A4 .5 B4 .5 A4 1 C#5 1 D5 2 D5 2' },
};
export const HIVE = {
  visitors: { beat: .46, root: 'E', notes: 'E4 1.5 F4 .5 A#4 1 A4 1 E4 2 B4 1.5 A#4 .5 F4 1 E4 1 D#4 2 E4 1.5 F4 .5 B4 1 C5 1 E5 2 D#5 .5 C5 .5 B4 .5 A#4 .5 F4 1 F#4 1 E4 2 E4 2' },
  swarm: { beat: .3, root: 'F#', notes: 'F#4 .5 G4 .5 F#4 .5 C5 .5 B4 1 G4 1 F#4 .5 G4 .5 A#4 .5 C5 .5 C#5 2 C#5 .5 D5 .5 C#5 .5 A#4 .5 C5 1 G4 1 F#4 .5 A#4 .5 G4 .5 E4 .5 F#4 2 F#4 .5 G4 .5 F#4 .5 C5 .5 B4 1 D5 1 C#5 .5 E5 .5 D5 .5 A#4 .5 C5 1 B4 1 G4 .5 F#4 .5 E4 .5 G4 .5 F#4 2' },
  signal: { beat: .42, root: 'G', notes: 'G4 1 A#4 1 D5 1 C#5 1 G4 2 F#4 1 G4 1 D#5 1.5 D5 .5 A#4 1 G4 1 G#4 2 G4 2 A#4 1 C#5 1 F5 1 E5 1 A#4 2 G4 1 F#4 1 D5 1 C#5 .5 A#4 .5 G#4 1 F#4 1 G4 2 G4 2' },
};
export const TUNE_MARS = { bots: BOTS, hive: HIVE, parse, parade(side) { const a = Object.values(side > 0 ? BOTS : HIVE).filter(t => t !== BOTS.orbit), t = list(a[Math.floor(Math.random() * a.length)]), notes = [...t.notes, ...t.notes.map(o => ({ ...o, at: o.at + t.length }))]; return { beat: t.beat, root: t.root, notes, length: t.length * 2 + 2 }; } };
