// Which war is being fought: 1944, or 1815 or 1297 if somebody chose that in the start menu or under View. The rules are the same; everything you see is not.
let y = 1944; try { const s = JSON.parse(localStorage.getItem('hiddenhand:era')); if (s === 1815 || s === 1297) y = s; } catch { /* no saved settings */ }
export const ERA = y, WW2 = y === 1944, CLANS = y === 1297;
export const LIVE = y !== 1815; // engines, watchtowers and attacks from the air beside the board: everywhere but at Waterloo
