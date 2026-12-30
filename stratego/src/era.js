// Which war is being fought: 1944, or 1815, 1297, 30 BC or 2150 if somebody chose that in the start menu or under View. The rules are the same; everything you see is not.
const ALL = [1944, 1815, 1297, 30, 2150];
let y = 1944; try { const s = JSON.parse(localStorage.getItem('hiddenhand:era')); if (ALL.includes(s)) y = s; } catch { /* no saved settings */ }
export const ERA = y, WW2 = y === 1944, CLANS = y === 1297, NILE = y === 30, MARS = y === 2150;
export const LIVE = y !== 1815; // engines, watchtowers and attacks from the air beside the board: everywhere but at Waterloo
export const OWN = CLANS || NILE || MARS; // wars with their own figures, field and sounds, and no powder: everybody fights with what he holds
export const of = o => o[y]; // the one for this war: of({ 1944: …, 1815: …, 1297: …, 30: …, 2150: … })
