// Tunes for 1297. "Scotland the Brave" and the old rowing air of the Skye Boat Song are traditional and long out of copyright; the rest was written for these games.
export const parse = s => { const a = s.trim().split(/\s+/), r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], +a[i + 1]]); return r; };
export const PIPES = {
  brave: { beat: .43, notes: 'C4 2 C4 .75 D4 .25 E4 .75 C4 .25 E4 .75 G4 .25 C5 2 C5 .75 B4 .25 C5 .75 G4 .25 E4 .75 C4 .25 F4 2 A4 .75 F4 .25 E4 2 G4 .75 E4 .25 D4 1 G4 1 G4 .75 A4 .25 G4 .75 F4 .25 C4 2 C4 .75 D4 .25 E4 .75 C4 .25 E4 .75 G4 .25 C5 2 C5 .75 B4 .25 C5 .75 G4 .25 E4 .75 C4 .25 F4 2 A4 .75 F4 .25 E4 .75 G4 .25 E4 .75 C4 .25 D4 1 C4 .75 D4 .25 C4 2' },
  skye: { beat: .4, notes: 'G4 1.5 A4 .5 G4 1 C5 2 C5 1 D5 1.5 E5 .5 D5 1 G5 3 E5 1.5 D5 .5 E5 1 A4 2 A4 1 G4 3 G4 3 G4 1.5 A4 .5 G4 1 C5 2 C5 1 D5 1.5 E5 .5 D5 1 G5 3 E5 1.5 D5 .5 E5 1 A4 2 A4 1 G4 3 G4 3 E5 1.5 C5 .5 E5 1 E5 3 D5 1.5 A4 .5 D5 1 D5 3 C5 1.5 A4 .5 C5 1 C5 3 A4 3 G4 3' },
  gathering: { beat: .36, root: 'A', notes: 'A4 1 A4 .75 B4 .25 A4 1 E4 1 A4 .75 B4 .25 C#5 .75 D5 .25 E5 2 F#5 .75 E5 .25 D5 .75 B4 .25 E5 .75 D5 .25 C#5 .75 A4 .25 B4 1 G4 .75 A4 .25 B4 2 A4 1 A4 .75 B4 .25 A4 1 E4 1 A4 .75 B4 .25 C#5 .75 D5 .25 E5 2 F#5 .75 E5 .25 D5 .75 B4 .25 C#5 .75 A4 .25 G4 .75 B4 .25 A4 2 A4 2' },
};
export const COURT = {
  procession: { beat: .42, root: 'D', notes: 'D4 1.5 E4 .5 F4 1 G4 1 A4 2 F4 1 D4 1 C5 1.5 A#4 .5 A4 1 G4 1 A4 4 D5 1.5 C5 .5 A4 1 C5 1 G4 2 A4 1 F4 1 E4 1.5 F4 .5 G4 1 E4 1 D4 4' },
  meadow: { beat: .27, root: 'F', notes: 'F4 2 A4 1 C5 2 A4 1 A#4 2 G4 1 A4 3 F4 2 G4 1 A4 1 G4 1 F4 1 G4 2 E4 1 C4 3 F4 2 A4 1 C5 2 D5 1 C5 2 A#4 1 A4 3 G4 1 A4 1 A#4 1 A4 2 G4 1 F4 3 F4 3' },
};
export const list = t => { let at = 0; const notes = parse(t.notes).map(([n, d]) => { const o = { n, d, at }; at += d; return o; }); return { beat: t.beat, root: t.root || 'C', notes, length: at }; };
export const TUNE = {
  pipes: PIPES, court: COURT, parse,
  parade(side) { const a = Object.values(side > 0 ? PIPES : COURT).filter(t => t !== PIPES.skye && t !== COURT.meadow), t = list(a[Math.floor(Math.random() * a.length)]); const again = t.notes.map(o => ({ ...o, at: o.at + t.length })), notes = [...t.notes, ...again]; if (t.length < 24) { const more = notes.map(o => ({ ...o, at: o.at + t.length * 2 })); notes.push(...more); } const length = notes[notes.length - 1].at + 2; return { beat: t.beat, root: t.root, notes, length }; },
};
