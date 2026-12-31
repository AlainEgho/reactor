// Draws one frame of the film: the picture, the grade, the words. Everything depends on t alone.
const W = 1080, H = 1920, cv = document.getElementById('c'), g = cv.getContext('2d'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, out = k => 1 - (1 - clamp(k)) ** 3, back = k => { k = clamp(k); return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };
const CREAM = '#fff4d8', RED = '#b5202b', GOLD = '#f6c453', INK = '#140c07';
const BODONI = '"Bodoni"', CASLON = '"Caslon"';
let still = new OffscreenCanvas(W, H), sg = still.getContext('2d');
function font(size, fam = BODONI, weight = 900) { g.font = `${weight} ${size}px ${fam}`; }
function fit(text, max, size, fam, weight, ls = 0) { g.letterSpacing = ls + 'px'; font(size, fam, weight); const w = g.measureText(text).width; if (w > max) { size *= max / w; font(size, fam, weight); } return size; }
// One line of big type. t0: when it lands; t1: when it goes. plate: a slab of colour behind it.
function line(t, text, y, size, { t0 = 0, t1 = 99, fam = BODONI, weight = 900, color = CREAM, plate = null, max = 900, ls = 0, x = W / 2, pop = 1.28, still: hold = false } = {}) {
  if (t < t0 || t >= t1) return; const k = hold ? 1 : clamp((t - t0) / .2), o = clamp((t1 - t) / .1), s = lerp(pop, 1, back(k)); g.save(); size = fit(text, max, size, fam, weight, ls); const w = g.measureText(text).width - ls;
  g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(hold ? 1 : clamp(k * 3), o); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  if (plate) { const px = size * .2, h = size * 1.0; g.save(); g.transform(1, 0, -.1, 1, -size * .035, 0); g.shadowColor = 'rgba(10,5,2,.55)'; g.shadowBlur = 26; g.shadowOffsetY = 10; g.fillStyle = plate; g.fillRect(-w / 2 - px, -size * .84, (w + px * 2) * out((t - t0) / .22 + (hold ? 1 : 0)), h); g.restore(); g.fillStyle = color; g.fillText(text, -w / 2, 0); }
  else { g.lineJoin = 'round'; g.shadowColor = 'rgba(10,5,2,.85)'; g.shadowBlur = 30; g.shadowOffsetY = 8; g.strokeStyle = 'rgba(20,12,7,.92)'; g.lineWidth = Math.max(8, size * .085); g.strokeText(text, -w / 2, 0); g.shadowColor = 'transparent'; g.fillStyle = color; g.fillText(text, -w / 2, 0); }
  g.restore();
}
function shade(y0, y1, a, up) { const d = g.createLinearGradient(0, y0, 0, y1); d.addColorStop(0, `rgba(16,9,5,${up ? 0 : a})`); d.addColorStop(1, `rgba(16,9,5,${up ? a : 0})`); g.fillStyle = d; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }
const WARS = [['1944', 'NORMANDY', BODONI, 900, 0], ['1815', 'WATERLOO', BODONI, 900, 0], ['1297', 'STIRLING BRIDGE', '"Uncial"', 400, 0], ['30 BC', 'THE NILE', '"Cinzel"', 900, 0], ['2150', 'MARS', '"Chakra"', 700, 4]];
const CUTS = EDIT.map(e => e.at), HITS = [[3, 1], [19, .8], [9.82, .5], [4, .5], [24, .4]];

function draw(t, img) {
  const e = EDIT.findLast(q => t >= q.at - 1e-6), u = t - e.at; let z = 1.0, dx = 0, dy = 0;
  z += .10 * (1 - out(u / .32)) * (e.at ? 1 : 0);           // every cut lands with a push
  z += .012 * Math.exp(-((t % .5) / .5) * 5) * (t >= 4 ? 1 : 0); // and the picture breathes with the drum
  for (const [h, a] of HITS) if (t >= h && t < h + .7) { const d = Math.exp(-(t - h) * 7) * a; z += .05 * d; dx += Math.sin((t - h) * 71) * 26 * d; dy += Math.cos((t - h) * 83) * 26 * d; }
  if (e.shot === 'eiffel') z += .05 * clamp(u / 6);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'brightness(1.06) contrast(1.06) saturate(1.18)'; g.save(); g.translate(W / 2 + dx, H * .56 + dy); g.scale(Math.max(z, 1 + Math.abs(dx) / 300 + Math.abs(dy) / 500), Math.max(z, 1 + Math.abs(dx) / 300 + Math.abs(dy) / 500)); g.drawImage(img, -W / 2, -H * .56, W, H); g.restore(); g.filter = 'none';
  const v = g.createRadialGradient(W / 2, H * .54, H * .34, W / 2, H * .54, H * .68); v.addColorStop(0, 'rgba(16,9,5,0)'); v.addColorStop(1, 'rgba(16,9,5,.26)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (t < 24) shade(0, 760, .2, false);
  if (u < .09 && e.at) { g.fillStyle = `rgba(255,240,210,${.38 * (1 - u / .09)})`; g.fillRect(0, 0, W, H); }

  // ---------- The words ----------
  line(t, 'WHO’S UNDER', 400, 150, { t1: 1.75, still: true }); line(t, 'THE CLOAK?', 575, 158, { t1: 1.75, still: true, plate: RED });
  line(t, 'A MINE.', 500, 190, { t0: 2.0, t1: 2.98, plate: RED });
  line(t, 'WRONG GUESS.', 480, 150, { t0: 3.4, t1: 4 });
  if (t >= 4 && t < 6) { line(t, 'THE', 330, 92, { t0: 4.0, t1: 6, color: GOLD, ls: 26 }); line(t, 'HIDDEN', 520, 224, { t0: 4.0, t1: 6 }); line(t, 'HAND', 758, 262, { t0: 4.25, t1: 6 }); line(t, 'Two armies. Total secrecy.', 872, 58, { t0: 4.75, t1: 6, fam: CASLON, weight: 700, pop: 1.1 }); }
  line(t, 'YOU SEE YOUR ARMY.', 400, 104, { t0: 6, t1: 8 }); line(t, 'NOT THEIRS.', 560, 150, { t0: 7, t1: 8, plate: RED });
  if (t >= 8 && t < 18) {
    const i = Math.floor((t - 8) / 2), s = 8 + i * 2, [year, place, fam, weight, ls] = WARS[i];
    line(t, '5 WARS. PICK YOURS.', 268, 60, { t0: 8, t1: 18, fam: CASLON, weight: 700, color: GOLD, ls: 3, pop: 1.1 });
    for (let j = 0; j < 5; j++) { const w = 92, x = W / 2 + (j - 2) * 108 - w / 2; g.fillStyle = 'rgba(16,9,5,.6)'; g.fillRect(x - 3, 303, w + 6, 16); g.fillStyle = 'rgba(255,244,216,.35)'; g.fillRect(x, 306, w, 10); g.fillStyle = GOLD; g.fillRect(x, 306, w * clamp((t - 8 - j * 2) / 2), 10); }
    line(t, year, 530, 236, { t0: s, t1: s + 2, fam, weight, ls }); line(t, place, 660, 100, { t0: s + .12, t1: s + 2, fam, weight, plate: RED, ls, max: 820 });
  }
  line(t, 'CALL IN', 400, 130, { t0: 18, t1: 20 }); line(t, 'A TOMAHAWK.', 560, 150, { t0: 18.25, t1: 20, plate: RED });
  line(t, 'BUT WATCH OUT:', 400, 104, { t0: 20, t1: 22 }); line(t, 'TRAPS BITE.', 560, 158, { t0: 21, t1: 22, plate: RED });
  line(t, 'FIND THE FLAG.', 400, 128, { t0: 22, t1: 24 }); line(t, 'TAKE IT.', 575, 178, { t0: 23, t1: 24, plate: RED });
  if (t >= 24) {
    const k = clamp((t - 26) / .35); shade(860, 1920, .55 + .35 * k, true); if (k) { const d = g.createLinearGradient(0, 760, 0, 1060); d.addColorStop(0, 'rgba(16,9,5,0)'); d.addColorStop(1, `rgba(16,9,5,${.62 * k})`); g.fillStyle = d; g.fillRect(0, 760, W, 300); g.fillStyle = `rgba(16,9,5,${.62 * k})`; g.fillRect(0, 1060, W, H - 1060); }
    line(t, 'REWRITE', 1200, 170, { t0: 24.5, t1: 26 }); line(t, 'HISTORY.', 1385, 178, { t0: 25, t1: 26, plate: RED });
    line(t, 'THE HIDDEN HAND', 1085, 124, { t0: 26, max: 940 });
    line(t, 'Play free. No download.', 1180, 62, { t0: 26.5, fam: CASLON, weight: 700, pop: 1.1 });
    line(t, 'robomind.app', 1335, 118 * (1 + .025 * Math.sin(Math.max(0, t - 27.5) * Math.PI * 2)), { t0: 27, plate: RED, max: 860 });
    line(t, 'Which war would you pick?', 1455, 54, { t0: 28, fam: CASLON, weight: 700, color: GOLD, pop: 1.1 });
  }
}
async function frame(i, url) { const img = new Image(); img.src = url; await img.decode(); draw(i / FPS, img); const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .97)), a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let j = 0; j < a.length; j += 32768) s += String.fromCharCode.apply(null, a.subarray(j, j + 32768)); return btoa(s); }
