// The parts box. Every vehicle on the bridge is bashed together from these. The nose points to -z, the road is y = 0.
import { BoxGeometry, CylinderGeometry, CircleGeometry } from 'three';
import { KINDS } from './kinds.js';
import { surface } from './kit.js';
export const DARK = '#15171a', TRIM = '#22262a', GLASS = '#10161c', RED = '#d3121f', AMBER = '#ff8a12', LIGHT = '#fff1d6', CHROME = '#dfe3e6', W = '#ffffff';

// Lower body. nose/tail: heights of the bonnet and boot; cowl: where the windscreen starts. All measures in metres.
// Flanks swell over the wheels and draw in between them, so the light runs along the car.
export const swell = (k, flank = .024, out = .02) => (z, u) => { const [a, b, r] = k.axles || [-9, 9, .3], q = Math.exp(-(((z - a) / (r * 1.35)) ** 4)) + Math.exp(-(((z - b) / (r * 1.35)) ** 4)); return 1 + out * q * (u < .75 ? 1 : 0) - flank * (1 - q) * Math.exp(-(((u + .12) / .34) ** 2)); };
export function shape(k, cuts, o = {}, color = W, fin = 'paint') { const q = { smooth: true, form: swell(k), sides: 40, ...o }; k.loft(fin, color, cuts, q); k.skin = surface(cuts, q); k.ends = [cuts[0][0], cuts.at(-1)[0]]; return k; }
// Gaps between panels. doors: places along the car; hood and boot: [far edge, near edge].
export function panels(k, { doors = [], low = -.1, high = .118, hood, boot, flap } = {}) {
  const f = k.skin, line = (a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]), m = p => p.map(([z, q]) => [z, .5 - q]);
  for (const side of [p => p, m]) { for (const z of doors) k.seam(f, side(line([z, low], [z, high], 10))); if (doors.length > 1) k.seam(f, side(line([doors[0], low], [doors.at(-1), low], 18)));
    for (const lid of [hood, boot]) if (lid) k.seam(f, side(line([lid[0], .158], [lid[1], .15], 16))); }
  for (const lid of [hood, boot]) if (lid) k.seam(f, line([lid[0], .158], [lid[0], .342], 16)); if (flap) k.seam(f, Array.from({ length: 17 }, (_, i) => [flap + Math.cos(i / 8 * Math.PI) * .085, .06 + Math.sin(i / 8 * Math.PI) * .035])); return k;
}
// A real opening for each wheel: the shader cuts the hole, this is the dark hollow behind it and the lip around it.
export function wells(k, wheels, hw, r0, lip = 'paint') {
  for (const [x, z] of wheels) { const s = Math.sign(x), R = r0 * 1.14 + .004, y = r0 + .02, c = new CylinderGeometry(R, R, .33, 26, 1, true).toNonIndexed(), p = c.attributes.position, n = c.attributes.normal;
    for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, ...a); const b = [n.getX(i), n.getY(i), n.getZ(i)]; n.setXYZ(i, n.getX(i + 1), n.getY(i + 1), n.getZ(i + 1)); n.setXYZ(i + 1, ...b); } for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    k.add('stone', c, '#0a0b0c', { p: [s * (hw - .185), y, z], r: [0, 0, Math.PI / 2] }).add('stone', new CircleGeometry(R, 26), '#060708', { p: [s * (hw - .345), y, z], r: [0, s * Math.PI / 2, 0] });
    if (k.skin) { const path = []; for (let i = 0; i <= 26; i++) { const a = -.22 + (Math.PI + .44) * i / 26, zz = z + Math.cos(a) * (R + .012), yy = y + Math.sin(a) * (R + .012); let lo = -.12, hi = .24; for (let j = 0; j < 16; j++) { const m = (lo + hi) / 2; k.skin(zz, m)[1] < yy ? lo = m : hi = m; } path.push([zz, s > 0 ? lo : .5 - lo]); } k.seam(k.skin, path, lip === 'dull' ? { w: .075, lift: .012, color: '#17191b' } : { w: .03, lift: .006, color: '#e8e8e8', fin: 'paint' }); }
  } return k;
}
export function hull(k, { L, w, floor = .2, nose = .7, bonnet = .86, waist = .96, boot = .92, tail = .82, cowl = -.25 * L / 2, deck = .62 * L / 2, sq = 5.5, color = W, fin = 'paint' }) {
  const h = L / 2; return shape(k, [[-h, floor + .16, nose - .1, w * .84], [-h + .05, floor + .08, nose - .02, w * .92], [-h + .2, floor + .02, nose + .02, w * .98], [-h * .62, floor, bonnet - .03, w], [cowl, floor, bonnet + .05, w], [cowl + .25, floor, waist, w], [deck, floor, waist, w], [h - .22, floor + .03, boot, w * .985], [h - .05, floor + .1, tail, w * .93], [h, floor + .2, tail - .12, w * .85]], { top: .955, sq }, color, fin);
}
// Glass house with a painted roof and pillars. z0..z3: windscreen foot, roof front, roof back, rear window foot.
export function cabin(k, { w, y0 = .9, y1 = 1.44, z0, z1, z2, z3, tuck = .8, color = W, roof = true, mid = [.5], thick = .035, seats }) {
  k.cab = seats || [z1 + (z2 - z1) * .4 + .12, Math.min(z2 + .16, z3 - .3), y0, y1];
  k.loft('glass', GLASS, [[z0, y0 - .1, y0 + .02, w * .93], [z0 + (z1 - z0) * .5, y0 - .1, y0 + (y1 - y0) * .55, w * .93, 1 - (1 - tuck) * .6], [z1, y0 - .1, y1 - .05, w * .93, tuck], [(z1 + z2) / 2, y0 - .1, y1 - .01, w * .93, tuck], [z2, y0 - .1, y1 - .05, w * .93, tuck], [z3 - (z3 - z2) * .45, y0 - .1, y0 + (y1 - y0) * .55, w * .93, 1 - (1 - tuck) * .6], [z3, y0 - .1, y0 + .02, w * .93]], { sq: 7, sides: 28 });
  if (!roof) return k;
  const t = w * .93 * tuck; k.loft('paint', color, [[z1 - .04, y1 - .07, y1 - .035, t * .93], [z1 + .12, y1 - .07, y1 + .005, t * .99], [(z1 + z2) / 2, y1 - .07, y1 + .03, t], [z2 - .12, y1 - .07, y1 + .005, t * .99], [z2 + .04, y1 - .07, y1 - .035, t * .93]], { sq: 4.5 });
  k.both(s => {
    const a = w * .945, b = t * 1.0; k.rod('paint', color, [s * a, y0 - .02, z0 + .06], [s * b, y1 - .05, z1 + .02], thick, { square: true, deep: thick }); k.rod('paint', color, [s * a, y0 - .02, z3 - .08], [s * b, y1 - .05, z2 - .04], thick * 1.5, { square: true, deep: thick });
    for (const m of mid) { const z = z1 + (z2 - z1) * m; k.rod('dull', DARK, [s * a, y0 - .02, z], [s * b, y1 - .06, z], thick * .95, { square: true, deep: thick }); }
  }); return k;
}
export const arches = (k, wheels, w, R) => { for (const [x, z, r = R] of wheels) k.cyl('dull', '#08090a', [Math.sign(x) * (w - .104), r + .02, z], r * 1.17, r * 1.17, .24, { r: [0, 0, Math.PI / 2], seg: 24 }); return k; };
// Lights: heads, tails, signals. style: how wide and tall each lamp is.
export function lights(k, { L, w, hy = .64, ty = .74, hw = .34, hh = .13, tw = .3, th = .14, inset = .06, bar = false, front = -L / 2, back = L / 2 }) {
  const tall = th > tw * 1.2; k.both(s => {
    const hx = s * (w * .86 - hw / 2), tx = s * (w * .86 - tw / 2);
    k.box('satin', '#0c0e11', [hx, hy, front + inset], [hw, hh, .12], .035).box('head', LIGHT, [hx, hy + hh * .3, front + inset - .05], [hw * .86, hh * .16, .04], .008); for (const e of [-1, 1]) k.cyl('chrome', CHROME, [hx + e * hw * .22, hy - hh * .1, front + inset - .055], hh * .36, hh * .36, .02, { r: [Math.PI / 2, 0, 0], seg: 14 }).cyl('head', LIGHT, [hx + e * hw * .22, hy - hh * .1, front + inset - .064], hh * .27, hh * .27, .02, { r: [Math.PI / 2, 0, 0], seg: 14 });
    k.box(s > 0 ? 'right' : 'left', AMBER, [s * (w * .9), hy, front + inset + .09], [.09, hh * .7, .14], .03);
    k.box('satin', '#4a070c', [tx, ty, back - inset], [tw, th, .1], .03).box(s > 0 ? 'right' : 'left', AMBER, [s * (w * .9), ty, back - inset - .06], [.09, th * .7, .14], .03);
    if (tall) for (const e of [-1, 0, 1]) k.box('tail', RED, [tx, ty + e * th * .29, back - inset + .045], [tw * .74, th * .2, .025], .01); else for (const e of [-1, 1]) k.box('tail', RED, [tx, ty + e * th * .24, back - inset + .045], [tw * .86, th * .26, .025], .01);
    if (tw > .2 && th > .1) k.box('satin', '#e9e9ea', [tx - s * tw * .3, ty, back - inset + .05], [tw * .16, th * .2, .02], .005);
  });
  if (bar) k.box('tail', RED, [0, ty, back - .015], [w * 1.2, .035, .05], .01); return k;
}
// Letters of three by five, cut from bars: number plates that can be read when you are close enough to read them.
const FONT = { A: '757 55', B: '656 56', C: '744 47', D: '655 56', E: '746 47', G: '745 57', F: '746 44', Q: '755 71', V: '555 52', W: '557 75', Z: '712 47', H: '557 55', J: '111 57', K: '556 55', L: '444 47', M: '577 55', N: '655 55', O: '755 57', P: '757 44', R: '756 55', S: '747 17', T: '722 22', U: '555 57', X: '552 55', Y: '552 22', 0: '755 57', 1: '262 27', 2: '717 47', 3: '717 17', 4: '557 11', 5: '747 17', 6: '747 57', 7: '711 11', 8: '757 57', 9: '757 17' };
export function plate(k, text, y, z, { back = true, color = '#f1eee2', ink = '#1b3557' } = {}) {
  const s = back ? 1 : -1, W0 = .36; k.box('satin', '#101214', [0, y, z], [W0 + .03, .185, .02], .008).box('satin', color, [0, y, z + s * .008], [W0, .155, .02], .006); const n = text.length, step = .3 / n, px = step / 4.2, py = .105 / 5;
  [...text].forEach((c, i) => { const rows = (FONT[c] || '').replace(' ', ''); [...rows].forEach((d, j) => { let run = 0; for (let b = 0; b < 4; b++) { if (b < 3 && +d & (4 >> b)) run++; else if (run) { const x = -.15 + i * step + (b - run / 2) * px + px * .6; k.add('satin', new BoxGeometry(run * px, py, .004), ink, { p: [s * x, y + .042 - j * py - .006, z + s * .019] }); run = 0; } } }); }); return k;
}
export const fin = (k, y, z, color = W) => k.loft('paint', color, [[z - .1, y - .01, y + .01, .02], [z + .04, y - .01, y + .07, .025], [z + .1, y - .01, y + .075, .02]], { sq: 3, sides: 12 });
export const wipers = (k, w, y, z, tilt) => k.both(s => k.rod('dull', '#0a0b0c', [s * w * .1, y, z], [s * w * .1 + .55 * w, y + .05, z + .06], .009, { sides: 4 }));
export function face(k, { L, w, y = .47, h = .2, gw = .62, color = DARK, chrome = false, front = -L / 2, back = L / 2, low = .34, text = '7GGB' + Math.round(L * 100) }) {
  k.box('dull', color, [0, y, front + .015], [w * 2 * gw, h, .08], .03); if (chrome) for (let i = 0; i < 3; i++) k.box('chrome', CHROME, [0, y - h * .3 + i * h * .3, front - .022], [w * 2 * gw * .94, .018, .02], .006);
  k.box('dull', DARK, [0, low - .06, front + .05], [w * 1.5, .1, .12], .03).box('dull', DARK, [0, low - .04, back - .05], [w * 1.55, .14, .12], .03);
  plate(k, text, low + .14, back + .006); for (let i = 0; i < 4; i++) k.box('satin', '#07080a', [0, y - h * .36 + i * h * .24, front - .026], [w * 2 * gw * .9, h * .1, .012], 0); return k;
}
export const mirrors = (k, w, y, z, color = W) => k.both(s => k.box('paint', color, [s * (w + .1), y, z], [.18, .12, .1], .04).box('dull', DARK, [s * (w + .01), y - .04, z], [.1, .04, .05], .01));
export const sills = (k, w, z0, z1, y = .24) => k.both(s => k.box('dull', TRIM, [s * (w - .02), y, (z0 + z1) / 2], [.07, .1, z1 - z0], .02));
export const handles = (k, w, y, zs, fin = 'dull', color = TRIM) => k.both(s => zs.forEach(z => k.box(fin, color, [s * (w + .005), y, z], [.03, .035, .16], .01).box('dull', '#0b0c0d', [s * w * .992, y - .22, z - .52], [.012, .5, .012], 0)));
export const exhaust = (k, x, z, y = .27) => k.cyl('metal', '#9ba0a4', [x, y, z], .045, .045, .14, { r: [Math.PI / 2, 0, 0], seg: 10 });

export function policeBar(k, y, z) { k.box('dull', DARK, [0, y, z], [1.2, .05, .3], .02); k.box('red', '#ff1420', [-.36, y + .075, z], [.46, .11, .26], .04).box('blue', '#1746ff', [.36, y + .075, z], [.46, .11, .26], .04).box('satin', '#dfe6ee', [0, y + .07, z], [.22, .09, .24], .03); return k; }
export function taxiSign(k, y, z) { k.box('dull', DARK, [0, y, z], [.7, .04, .24], .015).box('sign', '#ffc83a', [0, y + .11, z], [.62, .18, .17], .05); for (const x of [-.18, -.06, .06, .18]) k.box('dull', DARK, [x, y + .11, z + .088], [.06, .09, .006], 0); return k; }
export const rails = (k, w, y, z0, z1) => k.both(s => k.rod('metal', '#aab0b4', [s * w, y, z0], [s * w, y, z1], .022).rod('metal', '#aab0b4', [s * w, y - .05, z0 + .1], [s * w, y, z0 + .1], .02).rod('metal', '#aab0b4', [s * w, y - .05, z1 - .1], [s * w, y, z1 - .1], .02));
export function luggage(k, y, z) { k.box('satin', '#7a4a2a', [-.28, y + .12, z], [.5, .24, .7], .05).box('satin', '#355a63', [.3, y + .16, z - .1], [.46, .32, .56], .06).box('dull', '#b04a35', [.05, y + .11, z + .52], [.8, .2, .3], .08); return k; }
export function board(k, y, z) { return k.loft('satin', '#f4ead2', [[-1.15, 0, .03, .05], [-.8, 0, .06, .19], [.1, 0, .07, .26], [.9, 0, .06, .2], [1.1, 0, .04, .1]], { sq: 2.4, sides: 14, p: [.12, y + .03, z] }).box('satin', '#e2542f', [.12, y + .105, z], [.06, .01, 1.9], 0); }
export function person(k, { p, shirt = '#c9502e', hair = '#2b1a12', helmet, lean = 0 }) {
  const [x, y, z] = p; k.loft('cloth', shirt, [[-.13, 0, .5, .17], [0, -.02, .54, .23], [.13, 0, .5, .17]], { sq: 3, sides: 12, p, r: [lean, 0, 0] });
  const hy = y + .68, hz = z - Math.sin(-lean) * .55; if (helmet) k.ball('satin', helmet, [x, hy, hz], .165, [1, 1.04, 1.12]).box('glass', GLASS, [x, hy + .01, hz - .12], [.24, .1, .12], .05); else k.ball('flesh', '#c98f6b', [x, hy, hz], .115, [1, 1.15, 1]).ball('dull', hair, [x, hy + .04, hz + .02], .125, [1.02, .98, 1]); return k;
}
// A tall slab-sided body: vans, buses and lorry boxes. win: [from, to, bottom, top] along each side.
export function slab(k, { z0, z1, w, y0, y1, color = W, fin = 'paint', sq = 9, round = .12, top = .97 }) { return k.loft(fin, color, [[z0, y0 + round, y1 - round * 1.6, w * .93], [z0 + round * .5, y0 + round * .4, y1 - round * .5, w * .985], [z0 + round * 1.5, y0, y1, w], [z1 - round * 1.2, y0, y1, w], [z1 - round * .3, y0 + round * .3, y1 - round * .4, w * .985], [z1, y0 + round, y1 - round, w * .94]], { sq, top }); }
export function windows(k, w, z0, z1, y0, y1, n, lit = false) {
  k.both(s => { k.box('glass', GLASS, [s * (w * .985), (y0 + y1) / 2, (z0 + z1) / 2], [.05, y1 - y0, z1 - z0], .02); if (lit) k.box('sign', '#c89a5c', [s * (w * .985 + .004), y1 - .12, (z0 + z1) / 2], [.05, .1, z1 - z0 - .1], .01); for (let i = 1; i < n; i++) k.box('dull', DARK, [s * (w * .985 + .01), (y0 + y1) / 2, z0 + (z1 - z0) * i / n], [.05, y1 - y0, .07], 0); }); return k;
}
export function tractor(k, { z0 = -7.9, color = W } = {}) {
  slab(k, { z0, z1: z0 + 2.2, w: 1.2, y0: .75, y1: 3.15, color, round: .22, top: .94 }); k.box('glass', GLASS, [0, 2.2, z0 + .03], [2.05, .85, .1], .05); windows(k, 1.2, z0 + .45, z0 + 1.35, 1.75, 2.6, 1);
  k.loft('paint', color, [[z0 + .5, 3, 3.1, .9], [z0 + 1.1, 3, 3.5, 1], [z0 + 2.15, 3, 3.8, 1.05]], { sq: 5 }); k.box('dull', DARK, [0, 1.1, z0 - .01], [1.7, .6, .1], .04); for (let i = 0; i < 4; i++) k.box('chrome', CHROME, [0, .92 + i * .13, z0 - .06], [1.6, .03, .03], .01);
  k.box('chrome', CHROME, [0, .58, z0 + .05], [2.4, .26, .22], .06); k.both(s => { k.box('head', LIGHT, [s * .92, 1.02, z0 - .02], [.32, .2, .1], .04).box(s > 0 ? 'right' : 'left', AMBER, [s * 1.14, 1.02, z0 + .04], [.12, .2, .12], .03); k.cyl('chrome', CHROME, [s * 1.08, 2.4, z0 + 2.36], .085, .085, 2.9, { seg: 10 }); k.box('dull', DARK, [s * 1.4, 2.2, z0 + .42], [.2, .6, .1], .04); k.cyl('metal', '#c8ccd0', [s * .95, .72, z0 + 2.9], .3, .3, 1.1, { r: [Math.PI / 2, 0, 0], seg: 14 }); });
  for (const x of [-.7, -.35, 0, .35, .7]) k.box('head', '#ffb347', [x, 3.12, z0 + .42], [.12, .06, .08], .02); k.box('dull', DARK, [0, .85, z0 + 3], [.9, .25, 3.4], .03); return k;
}
export const rearDoor = (k, w, y0, y1, z) => { k.box('metal', '#b9bdc0', [0, (y0 + y1) / 2, z], [.05, y1 - y0 - .1, .04], 0); k.both(s => { k.rod('metal', '#9da2a6', [s * w * .45, y0 + .08, z + .03], [s * w * .45, y1 - .08, z + .03], .02); k.box('tail', RED, [s * (w - .16), y0 - .1, z], [.24, .12, .07], .02).box(s > 0 ? 'right' : 'left', AMBER, [s * (w - .4), y0 - .1, z], [.18, .12, .07], .02); }); for (const x of [-.4, 0, .4]) k.box('tail', RED, [x, y1 - .06, z], [.14, .05, .05], .01); return k; };
export const underrun = (k, w, z0, z1) => k.both(s => k.box('metal', '#8f959a', [s * (w - .06), .62, (z0 + z1) / 2], [.04, .1, z1 - z0], 0).box('metal', '#8f959a', [s * (w - .06), .85, (z0 + z1) / 2], [.04, .1, z1 - z0], 0));
export const size = k => KINDS[k];
