// Which war is being fought: 1944, or 1815 if somebody chose that in the start menu or under View. The rules are the same; everything you see is not.
let y = 1944; try { y = JSON.parse(localStorage.getItem('hiddenhand:era')) === 1815 ? 1815 : 1944; } catch { /* no saved settings */ }
export const WW2 = y === 1944;
