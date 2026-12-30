// The songs of 1944: now and then a band on one side or the other strikes up. Everything is played here, note by note.
// All are old soldiers' tunes, long out of copyright: Yankee Doodle (1750s), Battle Hymn of the Republic (1862), Garryowen (1st Cavalry Division) and
// The Girl I Left Behind Me for the Americans; Der Hohenfriedberger (c. 1795), Die Wacht am Rhein (1854), Ich hatt' einen Kameraden (1827) and Muss i denn (1827) for the Germans.
// The guests bring Sakura Sakura, Kalinka (1860), the Volga Boatmen and Mozart's Rondo alla Turca (1783); the other tunes were written for this game in the manner of each country.
// No party songs: those are banned in Germany and Austria, and the game is for everybody.
import { ARMY } from './armies.js';
import { SONGS97, STYLE97 } from './songs97.js';
import { SONGS30, STYLE30 } from './songs30.js';
import { SONGS21, STYLE21 } from './songs21.js';
// notes: name and beats, r is a rest; pick: beats before the first full bar; chords: one for every `span` beats.
export const SONGS = [
  { army: 'us', name: 'Yankee Doodle', beat: 0.4, span: 2, pick: 0,
    notes: 'C5 .5 C5 .5 D5 .5 E5 .5 C5 .5 E5 .5 D5 .5 G4 .5 C5 .5 C5 .5 D5 .5 E5 .5 C5 1 B4 1 C5 .5 C5 .5 D5 .5 E5 .5 F5 .5 E5 .5 D5 .5 C5 .5 B4 .5 G4 .5 A4 .5 B4 .5 C5 1 C5 1 A4 .75 B4 .25 A4 .5 G4 .5 A4 .5 B4 .5 C5 1 G4 .75 A4 .25 G4 .5 F4 .5 E4 1 G4 1 A4 .75 B4 .25 A4 .5 G4 .5 A4 .5 B4 .5 C5 .5 A4 .5 G4 .5 C5 .5 B4 .5 D5 .5 C5 1 C5 1 C5 .5 C5 .5 D5 .5 E5 .5 C5 .5 E5 .5 D5 .5 G4 .5 C5 .5 C5 .5 D5 .5 E5 .5 C5 1 B4 1 C5 .5 C5 .5 D5 .5 E5 .5 F5 .5 E5 .5 D5 .5 C5 .5 B4 .5 G4 .5 A4 .5 B4 .5 C5 1 C5 1 A4 .75 B4 .25 A4 .5 G4 .5 A4 .5 B4 .5 C5 1 G4 .75 A4 .25 G4 .5 F4 .5 E4 1 G4 1 A4 .75 B4 .25 A4 .5 G4 .5 A4 .5 B4 .5 C5 .5 A4 .5 G4 .5 C5 .5 B4 .5 D5 .5 C5 1 C5 1',
    chords: 'C G C G C F G C F F C C F F G C C G C G C F G C F F C C F F G C' },
  { army: 'ge', name: 'Der Hohenfriedberger', beat: 0.5, span: 2, pick: 1,
    notes: 'E4 1 A4 1 A4 .75 A4 .25 A4 1 B4 1 C#5 .75 B4 .25 A4 .75 G#4 .25 A4 1 E4 1 F#4 1 F#4 .75 F#4 .25 F#4 .75 G#4 .25 A4 .75 F#4 .25 E4 .75 D4 .25 C#4 .75 D4 .25 E4 2 F#4 1 F#4 .75 F#4 .25 F#4 .75 G#4 .25 A4 .5 F#4 .5 E4 .5 C#4 .25 E4 .25 A4 .5 E4 .25 A4 .25 C#5 1 C#5 .5 E4 .5 D5 .5 C#5 .5 B4 .5 A4 .5 B4 .75 A4 .25 B4 .75 C#5 .25 A4 1 A4 .75 A4 .25 A4 1 r 1 E4 .75 F#4 .25 G#4 .75 A4 .25 B4 1 C#5 1 D5 .75 C#5 .25 B4 .75 A4 .25 B4 1 C#5 .5 B4 .5 A4 1.5 B4 .25 C#5 .25 D5 .5 C#5 .5 B4 .5 A4 .5 B4 1 B4 .75 B4 .25 B4 .5 E4 .25 E4 .25 E4 .5 E4 .5 A4 .75 E4 .25 A4 .3333 B4 .3333 C#5 .3333 B4 .75 E4 .25 B4 .3333 C#5 .3333 D5 .3333 D5 .5 C#5 .5 B4 .5 A4 .5 B4 1 E5 .75 D5 .25 C#5 1 D5 .75 B4 .25 C#5 .75 A4 .25 B4 .75 G#4 .25 A4 1 A4 .75 A4 .25 A4 1',
    chords: 'A A A A D D A A D D A A E E A A E E E E A D E E A E E E A E A A' },
  { army: 'us', name: 'Battle Hymn of the Republic', beat: 0.5, span: 2, pick: 0.25, sung: true,
    notes: 'F4 .25 F4 .75 F4 .25 F4 .75 D#4 .25 D4 .75 F4 .25 A#4 .75 C5 .25 D5 .75 D5 .25 D5 .75 C5 .25 A#4 1 A#4 .75 A#4 .25 G4 .75 G4 .25 G4 .75 A4 .25 A#4 .75 A#4 .25 A4 .75 G4 .25 F4 .75 G4 .25 F4 .75 D4 .25 F4 1 r .75 F4 .25 F4 .75 F4 .25 F4 .75 D#4 .25 D4 .75 F4 .25 A#4 .75 C5 .25 D5 .75 D5 .25 D5 .75 C5 .25 A#4 1 r .75 A#4 .25 C5 1 C5 1 A#4 1 A4 1 A#4 2 r 2 F4 1.5 D#4 .5 D4 .75 F4 .25 A#4 .75 C5 .25 D5 2 A#4 2 G4 1.5 A4 .5 A#4 .75 A4 .25 A#4 .75 G4 .25 F4 2 D4 2 F4 1.5 D#4 .5 D4 .75 F4 .25 A#4 .75 C5 .25 D5 2 A#4 1 A#4 1 C5 1 C5 1 A#4 1 A4 1 A#4 2 r 1',
    chords: 'A# A# A# A# D# D# A# A# A# A# A# A# Cm F A# A# A# A# A# A# D# D# A# A# A# A# A# A# Cm F A# A#' },
  { army: 'ge', name: 'Die Wacht am Rhein', beat: 0.47, span: 2, pick: 1, sung: true,
    notes: 'G3 1 C4 1.5 E4 .5 G4 1 G4 1 E4 1.5 G4 .5 C5 1 C5 1 D5 1 E5 1 F5 1 D5 1 C5 1.5 B4 .5 B4 1 G4 1 E5 1.5 E5 .5 D5 .75 D5 .25 C#5 .75 C#5 .25 D5 2 r 1 B4 1 A4 .75 A4 .25 B4 .75 C5 .25 B4 1 A4 1 G4 2 r 1 G4 1 D5 1.5 C5 .5 B4 1 B4 1 C5 1.5 G4 .5 G4 1 G4 1 F5 1.5 E5 .5 D5 1 D5 1 E5 1.5 D5 .5 C5 1 r 1 G4 2 G4 1 G#4 1 A4 1.5 B4 .5 C5 1 C5 1 C5 2 D5 2 E5 2 r 2 C5 2 C5 1 C5 1 C5 1.5 E5 .5 G5 1 F5 1 E5 2 D5 2 C5 2 r 1',
    chords: 'C C C C Dm Dm G G C A D D D D G G G G C C G G C C C C Am Am Am D E E Am Am C C C G C C' },
  { army: 'us', name: 'Garryowen', beat: 0.155, span: 3, pick: 2,
    notes: 'D5 1 C#5 1 B4 1 A4 1 G4 1 F#4 1 E4 1 D4 1 F#4 1 G4 1 F#4 1 F#4 1 D5 1 C#5 1 B4 1 A4 1 G4 1 F#4 1 E4 1 D4 1 E4 1 F#4 1 E4 1 E4 1 D5 1 C#5 1 B4 1 A4 1 G4 1 F#4 1 E4 1 D4 1 F#4 1 G4 1 F#4 1 F#4 2 G4 1 A4 1 B4 1 C#5 1 D5 1 A4 1 F#4 1 E4 1 F#4 1 E4 1 E4 1 D5 1 C#5 1 B4 1 A4 1 G4 1 F#4 1 E4 1 D4 1 F#4 1 G4 1 F#4 1 F#4 1 D5 1 C#5 1 B4 1 A4 1 G4 1 F#4 1 E4 1 D4 1 E4 1 F#4 1 E4 1 E4 1 D5 1 C#5 1 B4 1 A4 1 G4 1 F#4 1 E4 1 D4 1 F#4 1 G4 1 F#4 1 F#4 2 G4 1 A4 1 B4 1 C#5 1 D5 1 A4 1 F#4 1 E4 1 F#4 1 E4 1 E4 1 F#4 1 G4 1 A4 2 F#4 1 A4 2 F#4 1 A4 2 F#4 1 A4 1 D5 1 C#5 1 B4 2 G4 1 B4 2 G4 1 B4 2 G4 1 B4 2 C#5 1 D5 2 E5 1 F#5 2 E5 1 D5 1 C#5 1 B4 1 A4 1 F#4 1 G4 1 A4 1 B4 1 C#5 1 D5 1 A4 1 F#4 1 E4 1 F#4 1 E4 1 E4 1 F#4 1 G4 1 A4 2 F#4 1 A4 2 F#4 1 A4 2 F#4 1 A4 1 D5 1 C#5 1 B4 2 G4 1 B4 2 G4 1 B4 2 G4 1 B4 2 C#5 1 D5 2 E5 1 F#5 2 E5 1 D5 1 C#5 1 B4 1 A4 1 F#4 1 G4 1 A4 1 B4 1 C#5 1 D5 1 A4 1 F#4 1 E4 1 F#4 1 E4 1 D4 2',
    chords: 'D D D D D D A A D D D D A D A A D D D D D D A A D D D D A D A A D D D D G G G G D D G D A D A A D D D D G G G G D D G D A D A D' },
  { army: 'ge', name: 'Ich hatt’ einen Kameraden', beat: 0.6, span: 2, pick: 1, sung: true,
    notes: 'F4 .5 F4 .5 A#4 1 D5 .5 D5 .5 D5 1 C5 1 A#4 2 F4 1 A#4 .5 C5 .5 D5 1 F5 .5 F5 .5 F5 1 D#5 1 D5 2 r 1 A#4 .5 C5 .5 D5 1 D5 1 D5 1 C5 1 D5 1.5 D#5 .5 F5 1 D#5 .5 D5 .5 C5 1 C5 1 C5 1 C5 .5 A#4 .5 C5 1.5 D5 .5 D#5 1 F5 1 D5 1 D5 1 C5 1 C5 .5 D5 .5 A#4 2 C5 2 D5 1 F5 1 C5 1 C5 .5 D5 .5 A#4 2 r 1',
    chords: 'A# A# A# A# A# F A# A# A# A# A# A# F F F F A# F Gm F A# F A# A#' },
  { army: 'us', name: 'The Girl I Left Behind Me', beat: 0.235, span: 2, pick: 1, sung: true,
    notes: 'F5 .5 E5 .5 D5 1 C5 1 A4 1 G4 1 A4 1 F4 1 D4 1.5 E4 .5 F4 2 F4 .5 G4 .5 A4 .5 A#4 .5 C5 2 C5 1 F5 .5 E5 .5 D5 1 C5 1 A4 1 G4 1 A4 1 F4 1 D4 1.5 F4 .5 E4 1 G4 1 C4 1 D4 .5 E4 .5 F4 2 F4 1 F5 .5 E5 .5 D5 1 C5 1 A4 1 G4 1 A4 1 F4 1 D4 1.5 E4 .5 F4 2 F4 .5 G4 .5 A4 .5 A#4 .5 C5 2 C5 1 F5 .5 E5 .5 D5 1 C5 1 A4 1 G4 1 A4 1 F4 1 D4 1.5 F4 .5 E4 1 G4 1 C4 1 D4 .5 E4 .5 F4 2 F4 1 r .5 G4 .5 A4 1 C5 1 D5 1 E5 1 F5 1 C5 1 A4 1 F4 1 A4 1 C5 1 D5 1 E5 1 F5 2 E5 1 F5 .5 E5 .5 D5 1 C5 1 A4 1 G4 1 A4 1 F4 1 D4 1.5 F4 .5 E4 1 G4 1 C4 1 D4 .5 E4 .5 F4 2 F4 1 r .5 G4 .5 A4 1 C5 1 D5 1 E5 1 F5 1 C5 1 A4 1 F4 1 A4 1 C5 1 D5 1 E5 1 F5 2 E5 1 F5 .5 E5 .5 D5 1 C5 1 A4 1 G4 1 A4 1 F4 1 D4 1.5 F4 .5 E4 1 G4 1 C4 1 D4 .5 E4 .5 F4 2 F4 1',
    chords: 'A# F F A# F F C C A# F F A# C C F F A# F F A# F F C C A# F F A# C C F F F C F F F C F C A# F F A# C C F F F C F F F C F C A# F F A# C C F F' },
  { army: 'ge', name: 'Muss i denn', beat: 0.35, span: 2, pick: 1, sung: true,
    notes: 'G4 .5 A4 .5 B4 1 B4 .5 D5 .5 C5 1 C5 .5 E5 .5 D5 1 D5 .5 C5 .5 B4 2 D5 1 D5 .5 C5 .5 B4 1 B4 .5 D5 .5 C5 1 C5 1 A4 1 D5 1 B4 2 r 1 G4 .5 A4 .5 B4 1 B4 .5 D5 .5 C5 1 C5 .5 E5 .5 D5 1 D5 .5 C5 .5 B4 2 D5 1 D5 .5 C5 .5 B4 1 B4 .5 D5 .5 C5 1 C5 1 A4 1 D5 1 B4 2 r 1 G4 .5 B4 .5 A4 1.5 B4 .5 C5 1 A4 1 B4 1.5 C5 .5 D5 1 D5 .5 D5 .5 E5 1 E5 1 G5 1 F#5 .5 E5 .5 D5 2 r 1 G4 .5 B4 .5 D5 1 D5 .5 E5 .5 D5 1 D5 .5 G5 .5 D5 1 D5 .5 C5 .5 B4 2 D5 1 D5 .5 C5 .5 B4 1 B4 .5 D5 .5 C5 1 C5 1 A4 1 D5 1 B4 2 r 1',
    chords: 'G C G G G G D D G G G C G G G G D D G G D D G G C C G G G G G G G G D D G G' },
  // The guests. The first of each two is old and belongs to everybody; where a second one is called original, it was written for this game.
  { army: 'jp', name: 'Sakura Sakura', beat: 0.6, span: 2, pick: 0,
    notes: 'A4 1 A4 1 B4 2 A4 1 A4 1 B4 2 A4 1 B4 1 C5 1 B4 1 A4 1 B4 .5 A4 .5 F4 2 E4 1 C4 1 E4 1 F4 1 E4 1 E4 .5 C4 .5 B3 2 A4 1 B4 1 C5 1 B4 1 A4 1 B4 .5 A4 .5 F4 2 E4 1 C4 1 E4 1 F4 1 E4 1 E4 .5 C4 .5 B3 2 A4 1 A4 1 B4 2 A4 1 A4 1 B4 2 E4 1 F4 1 B4 .5 A4 .5 F4 1 E4 4',
    chords: 'Am Em Am Em Am Am Am F Am Am Am Em Am Am Am F Am Am Am Em Am Em Am Em Am Em Em Em' },
  { army: 'jp', name: 'Drums at Dawn', beat: 0.4, span: 2, pick: 0,
    notes: 'E4 1 E4 .5 F4 .5 A4 1 B4 1 C5 1 B4 .5 A4 .5 B4 2 E5 1 C5 .5 B4 .5 A4 1 F4 1 E4 3 r 1 E4 1 E4 .5 F4 .5 A4 1 B4 1 C5 .5 B4 .5 C5 .5 E5 .5 B4 2 A4 .5 B4 .5 A4 .5 F4 .5 E4 1 F4 1 E4 3 r 1 E5 1.5 C5 .5 B4 1 C5 1 B4 .5 A4 .5 F4 .5 A4 .5 B4 2 E5 1 F5 .5 E5 .5 C5 1 B4 1 A4 .5 B4 .5 A4 .5 F4 .5 E4 2',
    chords: 'Em Am Am Em Am Am Em Em Em Am Am Em Am F Em Em Am Am F Em Am Am F Em' },
  { army: 'ru', name: 'Kalinka', beat: 0.36, span: 2, pick: 0, sung: true,
    notes: 'E5 2 D5 1 B4 .5 C5 .5 D5 1 B4 .5 C5 .5 D5 1 C5 .5 B4 .5 A4 1 E5 1 A5 1 G5 .5 F5 .5 E5 1.5 C5 .5 D5 1 B4 .5 C5 .5 D5 1 C5 .5 B4 .5 A4 2 E5 2 D5 1 B4 .5 C5 .5 D5 1 B4 .5 C5 .5 D5 1 C5 .5 B4 .5 A4 1 E5 1 A5 1 G5 .5 F5 .5 E5 1.5 C5 .5 D5 1 B4 .5 C5 .5 D5 1 C5 .5 B4 .5 A4 2 E5 2 D5 1 B4 .5 C5 .5 D5 1 B4 .5 C5 .5 D5 1 C5 .5 B4 .5 A4 1 E5 1 A5 1 G5 .5 F5 .5 E5 1.5 C5 .5 D5 1 B4 .5 C5 .5 D5 1 C5 .5 B4 .5 A4 2',
    chords: 'Am E E E Am Dm Am E E Am Am E E E Am Dm Am E E Am Am E E E Am Dm Am E E Am' },
  { army: 'ru', name: 'Song of the Volga Boatmen', beat: 0.62, span: 2, pick: 0, sung: true,
    notes: 'F4 1 D4 1 G4 1 D4 1 F4 1 D4 1 G4 1 D4 1 F4 1 A4 1 G4 1 C5 1 A4 .5 G4 .5 F4 1 G4 1 D4 1 F4 1 D4 1 G4 1 D4 1 F4 1 D4 1 G4 1 D4 1 F4 1 D4 1 G4 1 D4 1 F4 1 D4 1 G4 1 D4 1 F4 1 A4 1 G4 1 C5 1 A4 .5 G4 .5 F4 1 G4 1 D4 1 F4 1 D4 1 G4 1 D4 1 F4 1 D4 1 G4 1 D4 1',
    chords: 'Dm Gm Dm Gm F C F Gm Dm Gm Dm Gm Dm Gm Dm Gm F C F Gm Dm Gm Dm Gm' },
  { army: 'ar', name: 'The Caravan', beat: 0.42, span: 2, pick: 0,
    notes: 'D4 .5 D#4 .5 F#4 .5 G4 .5 A4 1.5 G4 .5 A4 .5 A#4 .5 A4 .5 G4 .5 F#4 1 D#4 1 D4 .5 D#4 .5 F#4 .5 G4 .5 A4 1 C5 1 A#4 .5 A4 .5 G4 .5 F#4 .5 G4 2 A4 .5 A#4 .5 C5 .5 D5 .5 C5 1 A#4 1 A4 .5 A#4 .5 A4 .5 G4 .5 F#4 2 G4 .5 F#4 .5 D#4 .5 F#4 .5 D#4 1 F#4 .5 D#4 .5 D4 3 r 1 D5 1 D5 .5 C5 .5 A#4 .5 C5 .5 D5 1 C5 .5 A#4 .5 A4 .5 A#4 .5 C5 2 A#4 1 A#4 .5 A4 .5 G4 .5 A4 .5 A#4 1 A4 .5 G4 .5 F#4 .5 G4 .5 A4 2 A4 .5 A#4 .5 A4 .5 G4 .5 F#4 .5 G4 .5 A4 .5 G4 .5 F#4 .5 D#4 .5 F#4 .5 G4 .5 F#4 .5 D#4 .5 D4 1 D4 .5 D#4 .5 F#4 .5 D#4 .5 D4 1 C4 1 D4 3 r 1',
    chords: 'D D D D D D Gm Gm D Cm D D Cm Cm D D Gm Gm Cm Cm Gm Gm D D D D D D D Cm D D' },
  { army: 'ar', name: 'Dabke of the Cedars', beat: 0.31, span: 2, pick: 0,
    notes: 'G4 .5 A4 .5 A#4 1 A4 .5 G4 .5 A4 1 A#4 .5 C5 .5 D5 1 C5 .5 A#4 .5 C5 1 D5 .5 D5 .5 C5 .5 A#4 .5 A4 .5 A#4 .5 C5 1 A#4 .5 A4 .5 G4 .5 A4 .5 G4 2 G4 .5 A4 .5 A#4 1 A4 .5 G4 .5 A4 1 A#4 .5 C5 .5 D5 1 C5 .5 A#4 .5 C5 1 D5 .5 D5 .5 C5 .5 A#4 .5 A4 .5 A#4 .5 C5 1 A#4 .5 A4 .5 G4 .5 A4 .5 G4 2 D5 1 D5 .5 D#5 .5 D5 .5 C5 .5 A#4 1 C5 1 C5 .5 D5 .5 C5 .5 A#4 .5 A4 1 A#4 1 A#4 .5 C5 .5 A#4 .5 A4 .5 G4 1 A4 .5 A#4 .5 A4 .5 F#4 .5 G4 2 D5 1 D5 .5 D#5 .5 D5 .5 C5 .5 A#4 1 C5 1 C5 .5 D5 .5 C5 .5 A#4 .5 A4 1 A#4 1 A#4 .5 C5 .5 A#4 .5 A4 .5 G4 1 A4 .5 A#4 .5 A4 .5 F#4 .5 G4 2',
    chords: 'Gm Gm Gm Cm Gm F Gm Gm Gm Gm Gm Cm Gm F Gm Gm Gm Gm F F Gm Gm D Gm Gm Gm F F Gm Gm D Gm' },
  { army: 'tr', name: 'Rondo alla Turca', beat: 0.43, span: 2, pick: 1,
    notes: 'B4 .25 A4 .25 G#4 .25 A4 .25 C5 .5 r .5 D5 .25 C5 .25 B4 .25 C5 .25 E5 .5 r .5 F5 .25 E5 .25 D#5 .25 E5 .25 B5 .25 A5 .25 G#5 .25 A5 .25 B5 .25 A5 .25 G#5 .25 A5 .25 C6 1 A5 .5 C6 .5 B5 .5 A5 .5 G5 .5 A5 .5 B5 .5 A5 .5 G5 .5 A5 .5 B5 .5 A5 .5 G5 .5 F#5 .5 E5 1 B4 .25 A4 .25 G#4 .25 A4 .25 C5 .5 r .5 D5 .25 C5 .25 B4 .25 C5 .25 E5 .5 r .5 F5 .25 E5 .25 D#5 .25 E5 .25 B5 .25 A5 .25 G#5 .25 A5 .25 B5 .25 A5 .25 G#5 .25 A5 .25 C6 1 A5 .5 C6 .5 B5 .5 A5 .5 G5 .5 A5 .5 B5 .5 A5 .5 G5 .5 A5 .5 B5 .5 A5 .5 G5 .5 F#5 .5 E5 1 A5 .5 B5 .5 C#6 1 A5 .5 B5 .5 C#6 .5 B5 .5 A5 .5 G#5 .5 F#5 .5 G#5 .5 A5 .5 B5 .5 G#5 .5 E5 .5 A5 .5 B5 .5 C#6 1 A5 .5 B5 .5 C#6 .5 B5 .5 A5 .5 G#5 .5 F#5 .5 B5 .5 G#5 .5 E5 .5 A5 1 A5 .5 B5 .5 C#6 1 A5 .5 B5 .5 C#6 .5 B5 .5 A5 .5 G#5 .5 F#5 .5 G#5 .5 A5 .5 B5 .5 G#5 .5 E5 .5 A5 .5 B5 .5 C#6 1 A5 .5 B5 .5 C#6 .5 B5 .5 A5 .5 G#5 .5 F#5 .5 B5 .5 G#5 .5 E5 .5 A5 2',
    chords: 'Am Am Am Am Em Em Em Em Am Am Am Am Em Em Em E A A D E A A E A A A D E A A E A' },
  { army: 'tr', name: 'Davul and Zurna', beat: 0.47, span: 2, pick: 0,
    notes: 'A4 1 A4 1 A#4 .5 A4 .5 G4 1 A4 1 D5 1 C5 .5 A#4 .5 A4 1 G4 1 G4 1 A4 .5 G4 .5 F4 1 G4 .5 A4 .5 G4 .5 F4 .5 E4 2 F4 1 F4 .5 G4 .5 A4 1 A4 1 A#4 .5 A4 .5 G4 .5 A4 .5 F4 1 E4 1 F4 .5 G4 .5 A4 .5 G4 .5 F4 .5 E4 .5 F4 .5 E4 .5 D4 3 r 1 A4 1 A4 1 A#4 .5 A4 .5 G4 1 A4 1 D5 1 C5 .5 A#4 .5 A4 1 G4 1 G4 1 A4 .5 G4 .5 F4 1 G4 .5 A4 .5 G4 .5 F4 .5 E4 2 F4 1 F4 .5 G4 .5 A4 1 A4 1 A#4 .5 A4 .5 G4 .5 A4 .5 F4 1 E4 1 F4 .5 G4 .5 A4 .5 G4 .5 F4 .5 E4 .5 F4 .5 E4 .5 D4 3 r 1',
    chords: 'Dm Dm Dm Dm Gm Dm Gm A Dm Dm Gm A Dm A Dm Dm Dm Dm Dm Dm Gm Dm Gm A Dm Dm Gm A Dm A Dm Dm' },
  { army: 'am', name: 'Mountain Dance', beat: 0.165, span: 3, pick: 0,
    notes: 'A4 2 B4 1 C5 2 B4 1 A4 1 B4 1 C5 1 B4 1 A4 1 G#4 1 A4 2 C5 1 E5 2 D5 1 C5 1 D5 1 C5 1 B4 3 C5 2 D5 1 E5 2 F5 1 E5 1 D5 1 C5 1 D5 1 C5 1 B4 1 C5 1 B4 1 A4 1 G#4 1 A4 1 B4 1 A4 3 A4 2 r 1 A4 2 B4 1 C5 2 B4 1 A4 1 B4 1 C5 1 B4 1 A4 1 G#4 1 A4 2 C5 1 E5 2 D5 1 C5 1 D5 1 C5 1 B4 3 C5 2 D5 1 E5 2 F5 1 E5 1 D5 1 C5 1 D5 1 C5 1 B4 1 C5 1 B4 1 A4 1 G#4 1 A4 1 B4 1 A4 3 A4 2 r 1 E5 2 E5 1 F5 2 E5 1 D5 1 E5 1 D5 1 C5 3 D5 2 D5 1 E5 2 D5 1 C5 1 D5 1 C5 1 B4 3 A4 1 B4 1 C5 1 D5 2 C5 1 B4 1 C5 1 B4 1 A4 2 G#4 1 A4 1 C5 1 B4 1 A4 1 G#4 1 B4 1 A4 3 A4 2 r 1 E5 2 E5 1 F5 2 E5 1 D5 1 E5 1 D5 1 C5 3 D5 2 D5 1 E5 2 D5 1 C5 1 D5 1 C5 1 B4 3 A4 1 B4 1 C5 1 D5 2 C5 1 B4 1 C5 1 B4 1 A4 2 G#4 1 A4 1 C5 1 B4 1 A4 1 G#4 1 B4 1 A4 3 A4 2 r 1',
    chords: 'Am Am Am E Am C Am E C C Am E Am E Am Am Am Am Am E Am C Am E C C Am E Am E Am Am Am F Dm Am Dm Dm Am E Am Dm E Am Am E Am Am Am F Dm Am Dm Dm Am E Am Dm E Am Am E Am Am' },
  { army: 'am', name: 'Evening under Ararat', beat: 0.72, span: 2, pick: 0,
    notes: 'A4 2 A#4 .5 A4 .5 G4 1 A4 3 r 1 F4 1 G4 .5 A4 .5 G4 1 F4 1 E4 3 r 1 F4 1 G4 .5 A4 .5 A#4 1.5 A4 .5 G4 .5 A4 .5 G4 .5 F4 .5 E4 2 F4 .5 E4 .5 D4 1 E4 .5 F4 .5 E4 1 D4 3 r 1',
    chords: 'Dm Gm Dm Dm Dm Gm A A Dm Gm Gm A Dm A Dm Dm' },
  ...SONGS97, // Scotland, 1297
  ...SONGS30, // Egypt and Rome, 30 BC
  ...SONGS21, // Mars, 2150
];

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], midi = n => NAMES.indexOf(n.slice(0, -1)) + 12 * (+n.slice(-1) + 1), hz = m => 440 * 2 ** ((m - 69) / 12);
export const near = (m, lo) => { while (m < lo) m += 12; while (m >= lo + 12) m -= 12; return m; };

// The players. Each takes the audio context, where to play, a pitch, a time, a length and a volume.
function env(ac, to, t, len, vol, rise, hold = .75) { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.setValueAtTime(vol * .85, t + Math.max(rise, len * hold)); g.gain.linearRampToValueAtTime(0, t + len + .06); g.connect(to); return g; }
function osc(ac, to, type, f, t, len) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t); o.stop(t + len + .08); return o; }
function horn(ac, to, m, t, len, vol, bright = 5) { const f = hz(m), g = env(ac, to, t, len, vol, .025), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = .8; l.frequency.setValueAtTime(f * 1.5, t); l.frequency.linearRampToValueAtTime(f * bright, t + .05); l.frequency.linearRampToValueAtTime(f * bright * .6, t + len); l.connect(g); osc(ac, l, 'sawtooth', f * .998, t, len); osc(ac, l, 'sawtooth', f * 1.002, t, len); }
function fife(ac, to, m, t, len, vol) { const f = hz(m), g = env(ac, to, t, len, vol, .03, .85), o = osc(ac, g, 'triangle', f, t, len); if (len > .3) { const v = ac.createOscillator(), d = ac.createGain(); v.frequency.value = 5.5; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * .008, t + .3); v.connect(d); d.connect(o.frequency); v.start(t); v.stop(t + len + .08); } }
function bell(ac, to, m, t, vol) { for (const [k, a, s] of [[1, 1, .9], [2.76, .3, .3], [5.4, .12, .12]]) { const g = ac.createGain(); g.gain.setValueAtTime(vol * a, t); g.gain.exponentialRampToValueAtTime(.0002, t + s); g.connect(to); osc(ac, g, 'sine', hz(m) * k, t, s); } }
function tuba(ac, to, m, t, len, vol) { const g = env(ac, to, t, len, vol, .02, .5), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = hz(m) * 4; l.connect(g); osc(ac, l, 'sawtooth', hz(m), t, len); }
// Men singing "oh": a few voices, not quite together, through the shape of an open mouth.
function choir(ac, to, m, t, len, vol) { const g = env(ac, to, t, len, vol, .07, .8); for (const [f, q, a] of [[480, 4, 1], [860, 6, .55], [2500, 8, .12]]) { const b = ac.createBiquadFilter(), v = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.value = a; b.connect(v); v.connect(g); for (const k of f === 480 ? [.994, 1, 1.007] : [1]) osc(ac, b, 'sawtooth', hz(m) * k, t, len); } }

// ---------- The instruments of the guests ----------
let grain; // one second of noise, for everything that rattles or breathes
export function hit(ac, to, t, len, vol, type, f, q = .8) { if (!grain || grain.sampleRate !== ac.sampleRate) { grain = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = grain; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random() * .4, len + .02); }
export function skin(ac, to, t, f, len, vol) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02); }
// A plucked string: koto, balalaika or oud, bright at first and dark soon after.
export function pluck(ac, to, m, t, len, vol, bright = 6) { const f = hz(m), l = ac.createBiquadFilter(), g = ac.createGain(); l.type = 'lowpass'; l.frequency.setValueAtTime(f * bright, t); l.frequency.exponentialRampToValueAtTime(f * 1.3, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + len); l.connect(g); g.connect(to); for (const [k, type] of [[1, 'sawtooth'], [1.003, 'triangle']]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f * k; o.connect(l); o.start(t); o.stop(t + len + .02); } }
// A reed: the loud zurna or the warm duduk, sliding into the note from just below.
export function reed(ac, to, m, t, len, vol, { cut = 3, q = 1, wave = 'sawtooth', shake = .011, rate = 5.2, slide = .97 } = {}) { const f = hz(m), g = env(ac, to, t, len, vol, .035, .85), l = ac.createBiquadFilter(), v = ac.createOscillator(), d = ac.createGain(); l.type = 'lowpass'; l.Q.value = q; l.frequency.value = f * cut; l.connect(g); v.frequency.value = rate; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * shake, t + Math.min(.35, len)); v.connect(d); v.start(t); v.stop(t + len + .1); for (const k of [1, 1.004]) { const o = ac.createOscillator(); o.type = wave; o.frequency.setValueAtTime(f * k * slide, t); o.frequency.linearRampToValueAtTime(f * k, t + .05); d.connect(o.frequency); o.connect(l); o.start(t); o.stop(t + len + .1); } }
const breath = (ac, to, m, t, len, vol) => { fife(ac, to, m, t, len, vol); hit(ac, to, t, Math.min(len, .4), vol * .5, 'bandpass', hz(m) * 2, 4); }; // a bamboo flute: the note and the wind in it
export const dum = (ac, to, t, v = .5) => skin(ac, to, t, 82, .26, v),tek = (ac, to, t, v = .2) => { hit(ac, to, t, .06, v, 'bandpass', 3100, 1.4); skin(ac, to, t, 330, .05, v * .5); };
// A pattern of strokes over two bars of chords: D low, t high, - nothing, one letter for each half beat (or each beat in six-eight).
export const beatOn = ({ ac, to, list, at, beat, span, i, last }, text, low = .5, high = .2) => { if (last) { list.push([at, t => dum(ac, to, t, low)]); return; } const n = span === 3 ? 3 : 4, step = span === 3 ? beat : beat / 2, k = i * n % text.length; for (let j = 0; j < n; j++) { const c = text[k + j]; if (c === 'D') list.push([at + j * step, t => dum(ac, to, t, low)]); if (c === 't') list.push([at + j * step, t => tek(ac, to, t, high)]); } };
// lead: the tune, note by note. back: everything under it, chord by chord.
const STYLE = { ...STYLE97, ...STYLE30, ...STYLE21,
  jp: { lead: (ac, to, m, t, L, half) => { if (half) breath(ac, to, m + 12, t, L, .11); pluck(ac, to, m, t, Math.max(.7, L * 1.4), half ? .13 : .19, 7); }, // koto, bamboo flute and the big drum
    back: o => { const { ac, to, list, at, beat, root, i, last } = o; list.push([at, t => { pluck(ac, to, near(root, 40), t, 1.3, .16, 4); pluck(ac, to, near(root + 7, 47), t + .05, 1.2, .1, 4); if (i % 2 === 0 || last) { skin(ac, to, t, 58, .7, .55); hit(ac, to, t, .09, .2, 'lowpass', 500); } }]); if (i % 4 === 3 && !last) for (const [d, v] of [[1, .28], [1.5, .4]]) list.push([at + d * beat, t => skin(ac, to, t, 66, .4, v)]); if (i % 2) list.push([at + beat, t => hit(ac, to, t, .05, .12, 'bandpass', 1900, 5)]); } },
  ru: { lead: (ac, to, m, t, L, half) => { for (let u = 0, n = 0; u < Math.max(.05, L); u += .085, n++) pluck(ac, to, m, t + u, .16, n ? .13 : .22, 8); if (half) reed(ac, to, m, t, L, .045, { cut: 4, wave: 'square', shake: .003, slide: 1 }); }, // balalaikas, an accordion and a male choir
    back: o => { const { ac, to, drums, list, at, beat, root, tri, i, last } = o; list.push([at, t => { tuba(ac, to, near(root + (i % 2 ? 7 : 0), 34), t, Math.min(.36, beat * .9), .2); drums.bass(t, .4, to); }]); if (!last) list.push([at + beat, t => { for (const m of tri) { pluck(ac, to, m, t, .16, .07, 7); reed(ac, to, m, t, Math.min(.18, beat * .5), .022, { cut: 4, wave: 'square', shake: 0, slide: 1 }); } drums.snare(t, .07, to); }]); } },
  ar: { lead: (ac, to, m, t, L, half) => { pluck(ac, to, m, t, Math.max(.35, L), .19, 5); pluck(ac, to, m - 12, t + .012, Math.max(.35, L), .12, 5); if (half) breath(ac, to, m + 12, t, L, .085); }, // oud, reed flute and the hand drum
    back: o => { const { ac, to, list, at, root, i } = o; if (i % 2 === 0) list.push([at, t => { pluck(ac, to, near(root, 38), t, 1.1, .16, 3); pluck(ac, to, near(root + 7, 45), t + .02, 1, .07, 3); }]); beatOn(o, 'Dt-tD-t-', .46, .2); } },
  tr: { lead: (ac, to, m, t, L) => { reed(ac, to, m, t, L, .062, { cut: 5, q: 2 }); reed(ac, to, m - 12, t, L, .045, { cut: 5, q: 1.5 }); }, // zurna, davul and cymbals: the band of the janissaries
    back: o => { const { ac, to, drums, list, at, beat, root, i, last } = o; list.push([at, t => { skin(ac, to, t, 62, .4, .55); drums.bass(t, .3, to); reed(ac, to, near(root, 45), t, beat * 1.7, .035, { cut: 4, shake: 0, slide: 1 }); if (i % 2 === 0) hit(ac, to, t, .5, .13, 'highpass', 5200); }]); if (last) return; list.push([at + beat, t => { tek(ac, to, t, .22); drums.snare(t, .07, to); }]); list.push([at + beat * 1.5, t => tek(ac, to, t, .13)]); } },
  am: { lead: (ac, to, m, t, L, half) => { reed(ac, to, m - 12, t, L, .072, { cut: 2.2, wave: 'square', shake: .013, rate: 4.8, slide: .955 }); if (half) pluck(ac, to, m, t, Math.max(.25, L), .13, 6); }, // duduk over a second one that never moves, and the dhol
    back: o => { const { ac, to, list, at, beat, span, root, i } = o; list.push([at, t => reed(ac, to, near(root, 45), t, beat * span * .98, .026, { cut: 2, wave: 'square', shake: .004, slide: 1 })]); if (i % 2 === 0) list.push([at, t => pluck(ac, to, near(root, 38), t, .8, .1, 3)]); beatOn(o, span === 3 ? 'D-tDt-' : 'D--tD-t-', .5, .18); } },
};

// Turns a song into a list of [second, how to play it], in order.
export function score(song, ac, to, drums) {
  const { beat, span, pick } = song, us = song.army === 'us', own = STYLE[song.army], list = [], raw = song.notes.split(' '), chords = song.chords.split(' '), total = chords.length * span; let u = 0;
  for (let i = 0; i < raw.length; i += 2) {
    const len = +raw[i + 1], at = u * beat, half = u - pick >= total / 2 - .01, L = len * beat * .9; u += len; if (raw[i] === 'r') continue; const m = midi(raw[i]);
    if (own) { list.push([at, t => { own.lead(ac, to, m, t, L, half); if (song.sung && half) choir(ac, to, m - 12, t, L, .5); }]); continue; }
    list.push([at, t => { horn(ac, to, m, t, L, us ? .1 : .115, us ? 5.5 : 3.6); if (us) fife(ac, to, m + 12, t, L, half ? .075 : .05); else if (half || !song.sung) bell(ac, to, m + 12, t, .05); if (song.sung && half) choir(ac, to, m - 12, t, L, .5); }]);
  }
  chords.forEach((c, i) => {
    const minor = c.endsWith('m'), root = NAMES.indexOf(c.replace('m', '')), at = (pick + i * span) * beat, off = span === 3 ? 2 * beat : beat, tri = [0, minor ? 3 : 4, 7].map(k => near(root + k, 55)), last = i === chords.length - 1;
    if (own) { own.back({ ac, to, drums, list, at, beat, span, root, tri, i, last, home: NAMES.indexOf(chords[0].replace('m', '')) }); return; }
    list.push([at, t => { tuba(ac, to, near(root + (i % 2 && chords[i - 1] === c ? 7 : 0), 34), t, Math.min(.34, off * .9), .2); if (i % 2 === 0 || last) drums.bass(t, .5, to); if (!last) drums.snare(t, .07, to); }]);
    if (!last) list.push([at + off, t => { for (const m of tri) horn(ac, to, m, t, Math.min(.16, beat * .7), .026, 4); drums.snare(t, .13, to); if (i % 4 === 3) drums.snare(t + (span === 3 ? beat : beat * span / 2) / 2, .08, to); }]);
  });
  return { list: list.sort((a, b) => a[0] - b[0]), sec: u * beat };
}

// Decides when somebody plays. The two sides take turns, and no song comes back until the others have been heard.
export class Songs {
  constructor(drums) { this.drums = drums; this.on = false; this.now = null; this.turn = 1; this.bag = { 1: [], [-1]: [] }; this.heard = () => {}; this.gap = () => 28 + Math.random() * 27; }
  start(ac, out, wait = 12) { this.ac = ac; this.out = out; this.on = true; this.later(wait); }
  stop() { this.on = false; clearTimeout(this.timer); this.fade(); }
  hush() { if (!this.on) return; this.fade(); this.later(this.gap() + 12); } // make room for the tune at the end of a game
  later(s) { clearTimeout(this.timer); this.timer = setTimeout(() => document.hidden || this.ac.state !== 'running' ? this.later(4) : this.play(), s * 1000); }
  fade() { const n = this.now; if (!n) return; this.now = null; n.to.gain.cancelScheduledValues(this.ac.currentTime); n.to.gain.setTargetAtTime(0, this.ac.currentTime, .12); setTimeout(() => n.to.disconnect(), 900); this.heard(null); }
  pick() { const s = this.turn, b = this.bag[s]; this.turn = -s; if (!b.length) b.push(...SONGS.filter(q => q.army === ARMY[s].key).map(q => [Math.random(), q]).sort((x, y) => x[0] - y[0]).map(q => q[1])); return b.pop(); }
  play(song = this.pick()) {
    clearTimeout(this.timer); this.fade(); const { ac } = this, to = ac.createGain(); to.gain.value = 2.4; to.connect(this.out); const n = this.now = { song, to, ...score(song, ac, to, this.drums), t0: ac.currentTime + .15 }; let k = 0; this.heard({ ...song, side: song.army === ARMY[1].key ? 1 : -1 });
    const step = () => { // a little at a time, so that switching it off is immediate and a hidden tab simply waits
      if (this.now !== n) return; if (document.hidden) { n.t0 = Math.max(n.t0, ac.currentTime + .15 - (n.list[k]?.[0] ?? n.sec)); this.timer = setTimeout(step, 400); return; }
      const late = k < n.list.length ? ac.currentTime - (n.t0 + n.list[k][0]) : 0; if (late > .02) n.t0 += late + .05; // the computer was busy: carry on from here instead of rushing
      while (k < n.list.length && n.t0 + n.list[k][0] < ac.currentTime + .6) { const [at, f] = n.list[k++]; f(n.t0 + at); }
      if (k < n.list.length || ac.currentTime < n.t0 + n.sec + .4) this.timer = setTimeout(step, 150); else { this.now = null; to.disconnect(); this.heard(null); this.later(this.gap()); }
    };
    step();
  }
}
