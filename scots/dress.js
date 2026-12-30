// Scotland, 1297: cloth, mail, heraldry and weapons, shared by the chess set and The Hidden Hand. 'kit' is the modelling kit of whichever game is being built.
// Everything is drawn from the history of the First War of Scottish Independence; nobody here is modelled on an actor or a film.
import * as THREE from 'three';
import { rand } from 'kit';

export const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z);
let fine = 1; export const finer = v => { const was = fine; fine = v; return was; }; const cut = (n, least = 4) => max(least, Math.round(n * fine));

export const SCOT = {
  main: '#2b62c4', deep: '#142a5c', trim: '#f3ead2', metal: '#d3a653', skin: '#ffcfae', hair: '#b5521f', facing: '#2f74ea', cloak: '#35603f', leather: '#7a4a28', linen: '#e2bb62', wool: '#4f7a4c',
  boot: '#5a3822', horse: '#a9834f', horse2: '#7d5d37', mane: '#e6d3a4', scot: true,
};
export const ENG = {
  main: '#cb2430', deep: '#5e0e16', trim: '#f6f0e2', metal: '#efb93f', skin: '#ffd8bd', hair: '#8c5c33', facing: '#e0343a', cloak: '#8f1a26', leather: '#5e3823', linen: '#ece4d2', wool: '#8a3038',
  boot: '#33241d', horse: '#4a3730', horse2: '#33251f', mane: '#1d1512', scot: false,
};
export const WOOD = '#8a5b34', ASH = '#b98d56', OAK = '#6a4527', STEEL = '#b9c1cc', IRON = '#7b828c', GOLD = '#f2bd45', HIDE = '#8f6338', FUR = '#b9a68a', BONE = '#efe6cf';

// ---------- Surfaces ----------
// A cloth of nu by nv little squares; at(u, v) says where each corner goes. u runs to the right and v up as you look at it from outside.
export function sheet(nu, nv, at) { const g = new THREE.PlaneGeometry(1, 1, cut(nu), cut(nv, 2)), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(uv.getX(i), uv.getY(i))); g.computeVertexNormals(); return g; }
// Every little square gets one colour, so that checks and arms have clean edges. colour(i, j, u, v)
export function weave(k, finish, g, colour, o = {}) {
  const { widthSegments: nu, heightSegments: nv } = g.parameters, q = g.toNonIndexed(), uv = q.attributes.uv, tint = []; for (let i = 0; i < uv.count; i += 6) { let u = 0, v = 0; for (let j = 0; j < 6; j++) { u += uv.getX(i + j) / 6; v += uv.getY(i + j) / 6; } tint.push(colour(Math.floor(u * nu), Math.floor(v * nv), u, v)); }
  k.add(finish, q, '#fff', { ...o, paint: (x, y, z, c, i) => { const t = tint[Math.floor(i / 6)]; if (t.isColor) c.copy(t); else c.set(t); } });
}
// One colour for every triangle of any shape: colour(x, y, z) at its middle.
export function facets(k, finish, geo, colour, o = {}) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, tint = []; for (let i = 0; i < p.count; i += 3) tint.push(colour((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3)); k.add(finish, g, '#fff', { ...o, paint: (x, y, z, c, i) => c.set(tint[Math.floor(i / 3)]) }); }
// Tartan: the same row of coloured threads one way and the other, and where they cross both show.
const mixed = {}; const blend = (a, b, t) => mixed[a + b + t] ||= new THREE.Color(a).lerp(new THREE.Color(b), t);
export const tartan = threads => (i, j) => { const a = threads[i % threads.length], b = threads[j % threads.length]; return blend(a, b, (i + j) % 2 ? .38 : .62); };
const B = '#3a74d6', D = '#1c3a7a', G = '#3f8a56', Y = '#ffdc5e', W = '#f4f6fa', R = '#d6433a', O = '#d99a4a', K = '#2c3a34', H = '#8d6a45';
export const SETT = { wallace: tartan([B, B, D, D, G, Y, G, D]), moray: tartan([B, D, B, W, B, D]), hunting: tartan([G, G, K, B, B, W, B, K]), heather: tartan([D, B, D, G, G, O]), brown: tartan([H, H, G, B, G]), rose: tartan([B, B, R, D, G, D, R]) };
export const checky = (a, b, nu, nv) => (i, j, u, v) => (Math.floor(u * nu) + Math.floor(v * nv)) % 2 ? a : b;
// Mail: rings that catch the light in turn.
const rings = (i, j) => (i + j) % 2 ? '#c9cfd7' : '#8f97a2';
export function mail(k, nu, nv, at, o) { weave(k, 'metal', sheet(nu, nv, at), rings, o); }

// ---------- Heraldry ----------
const seg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
export const LION = [[-.35, .06, .48, .02, .15], [-.4, .1, -.36, .1, .2], [.5, 0, .52, 0, .19], [-.62, .3, -.62, .3, .17], [-.5, .2, -.44, .26, .2], [-.8, .22, -.74, .22, .08], [-.68, .46, -.66, .42, .05], [-.42, 0, -.72, -.1, .06], [-.72, -.1, -.9, .02, .055], [-.28, -.05, -.32, -.48, .065], [-.44, -.5, -.32, -.5, .055], [.4, -.1, .34, -.48, .07], [.22, -.5, .34, -.5, .055], [.58, -.1, .72, -.28, .075], [.72, -.28, .64, -.5, .055], [.54, -.51, .64, -.51, .05], [.64, .08, .9, .2, .042], [.9, .2, .84, .46, .042], [.84, .46, .62, .44, .042], [.56, .46, .6, .44, .08]];
// A lion walking towards the pole, in a box from -1 to 1 across and -.6 to .6 up.
export const lion = (x, y) => LION.some(([a, b, c, d, r]) => seg(x, y, a, b, c, d) < r);
export const saltire = (u, v, ratio = 1.5) => { const x = (u * 2 - 1) * ratio, y = v * 2 - 1, n = Math.hypot(1, ratio); return min(Math.abs(x - y * ratio), Math.abs(x + y * ratio)) / n < .17 ? '#fbfaf4' : '#2a63bf'; };
export const BLUE = '#2a63bf'; export const cross = () => BLUE; cross.cross = true; // a flag whose white cross is laid on cleanly
export const george = (u, v, ratio = 1.5) => Math.abs((u - .5) * ratio) < .11 || Math.abs(v - .5) < .11 ? '#d3202c' : '#fbf8ee';
export const lions = (u, v, ratio = 1.5) => { const n = Math.floor(v * 3), y = ((v * 3) % 1 - .5) * 1.5, x = (u - .5) * 3 * ratio * 1.5 * (ratio > 1 ? .62 : .9); return lion(x, y) && n < 3 ? '#ffd04f' : '#c91f2c'; };
export const rampant = (u, v, ratio = 1.5) => { const e = min(u * ratio, (1 - u) * ratio, v, 1 - v); if (e > .06 && e < .085 || e > .11 && e < .135) return '#d3202c'; const x = (u - .5) * ratio * 2.3, y = (v - .5) * 2.3; return lion(x * .5 - y * .866, x * .866 + y * .5) ? '#d3202c' : '#ffd04f'; };
const star = (x, y, r) => { const a = ((Math.atan2(x, y) / TAU * 5 % 1) + 1) % 1, q = Math.abs(a - .5) * 2; return Math.hypot(x, y) < r * (.42 + .58 * q ** 1.6); };
export const stars = (u, v) => star((u - .27) * 1.1, v - .72, .19) || star((u - .73) * 1.1, v - .72, .19) || star((u - .5) * 1.1, v - .34, .19) ? '#fbfaf4' : '#2a63bf';
export const GEORGE = () => '#fbf8ee'; GEORGE.george = true; // white, with the red cross laid on (for shields)
export const LIONS = () => '#c91f2c'; LIONS.lions = true; // the king's banner, its three lions cut clean and laid on
// A lion cut from gold leaf, flat on a flag; made of small pieces so that it waves with the cloth.
function leaf(k, x, y, z, w, s, f) {
  const pos = []; for (const [ax, ay, bx, by, r] of LION) { const L = Math.hypot(bx - ax, by - ay), dx = L ? (bx - ax) / L : 1, dy = L ? (by - ay) / L : 0, T = []; for (let i = 0; i <= 4; i++) T.push(-r * cos(i / 4 * PI / 2)); const n = Math.ceil(L / .14); for (let i = 1; i < n; i++) T.push(L * i / n); for (let i = 0; i <= 4; i++) T.push(L + r * sin(i / 4 * PI / 2));
    const at = (t, q) => { const e = t < 0 ? t : t > L ? t - L : 0, h = Math.sqrt(max(0, r * r - e * e)) * q; return [x + (ax + dx * t - dy * h) * s * 1.1, y + (ay + dy * t + dx * h) * s, z + f * .009]; }; for (let i = 1; i < T.length; i++) { const A = at(T[i - 1], -1), B = at(T[i], -1), C = at(T[i], 1), D = at(T[i - 1], 1); pos.push(...(f > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]).flat()); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add('flag', g, '#ffd04f'); void w;
}
export function banner(k, [x, y, z], w, h, colour, nx = 36, ny = 24) {
  const geo = new THREE.PlaneGeometry(Math.abs(w), h, cut(nx, 10), cut(ny, 8)).toNonIndexed(), a = geo.attributes.position, tint = [];
  for (let i = 0; i < a.count; i += 6) { let cx = 0, cy = 0; for (let j = 0; j < 6; j++) { cx += a.getX(i + j) / 6; cy += a.getY(i + j) / 6; } tint.push(colour(Math.abs(cx + w / 2) / Math.abs(w), cy / h + .5, Math.abs(w) / h)); }
  k.add('flag', geo, '#fff', { p: [x + w / 2, y, z], paint: (X, Y, Z, c, i) => c.set(tint[Math.floor(i / 6)]) });
  if (colour.lions) for (const f of [-1, 1]) for (const i of [-1, 0, 1]) leaf(k, x + w / 2, y + i * h * .31, z, w, min(h * .27, Math.abs(w) * .4), f);
  if (colour === saltire || colour.cross) for (const f of [-1, 1]) for (const up of [1, -1]) { // the white cross again, cut clean along its edges
    const n = cut(nx, 10), W = Math.abs(w), pos = [], q = .17 * Math.hypot(1, h / W) * 1.0, Y = t => up > 0 ? t : 1 - t, pt = (t, v) => [t * w, (clamp(v, 0, 1) - .5) * h, f * .009]; for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, A = pt(t, Y(t) - q), B = pt(u, Y(u) - q), c = pt(u, Y(u) + q), D = pt(t, Y(t) + q); pos.push(...(f > 0 === w > 0 ? [A, B, c, A, c, D] : [A, c, B, A, D, c]).flat()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add('flag', g, '#fbfaf4', { p: [x, y, z] });
  }
}

// ---------- Between two points ----------
const Q = new THREE.Quaternion(), E = new THREE.Euler(), M4 = new THREE.Matrix4();
export const aim = (a, b, side) => { const A = V(...a), d = V(...b).sub(A), h = d.length(); d.normalize(); if (side) { const x = V(...side).addScaledVector(d, -V(...side).dot(d)).normalize(), z = x.clone().cross(d); M4.makeBasis(x, d, z); Q.setFromRotationMatrix(M4); } else Q.setFromUnitVectors(V(0, 1, 0), d); E.setFromQuaternion(Q); return { p: A.addScaledVector(d, h / 2).toArray(), r: [E.x, E.y, E.z], h, d }; };
export function rod(k, f, col, a, b, r1, r2 = r1, seg = 8, g = 1) { const o = aim(a, b); k.cyl(f, col, o.p, r2, r1, o.h, { r: o.r, seg, g }); }
// A flat blade from a to b, wide across `side`, thick in the middle and sharp at both edges.
export function blade(k, a, b, w, th, side, col = STEEL, tip = 0) { const o = aim(a, b, side); k.add('metal', new THREE.CylinderGeometry(tip * w, w, o.h, 4), col, { p: o.p, r: o.r, s: [1, 1, th] }); }
export const mid = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

// ---------- Weapons ----------
// A sword held at `a`, pointing along d. two: the great sword of the Highlands, with its sloping cross and four-ringed ends.
export function sword(k, a, d, { len = .62, w = .034, side = [1, 0, 0], two = false, gold = GOLD, grip = '#4a2a18' } = {}) {
  const n = V(...d).normalize(), at = t => [a[0] + n.x * t, a[1] + n.y * t, a[2] + n.z * t], s = V(...side).addScaledVector(n, -V(...side).dot(n)).normalize(), g = two ? .17 : .1, off = (t, u) => at(t).map((x, i) => x + [s.x, s.y, s.z][i] * u), top = .07;
  blade(k, at(top), at(top + len * .84), w, .24, side, STEEL, .72); blade(k, at(top + len * .84), at(top + len), w * .72, .24, side, STEEL, 0); rod(k, 'metal', '#8f98a4', at(top), at(top + len * .6), w * .26, w * .14, 5);
  rod(k, 'cloth', grip, at(two ? -.15 : -.07), at(top - .01), .02, .018, 8); for (let i = 0; i < (two ? 5 : 3); i++) { const o = aim(at(-.1 + i * .035), at(-.09 + i * .035)); k.cyl('metal', '#b08a4a', o.p, .0215, .0215, .006, { r: o.r, seg: 8 }); }
  k.ball('metal', two ? '#c4cad4' : gold, at(two ? -.175 : -.09), two ? .034 : .03, [1, .9, .8]);
  for (const q of [-1, 1]) { rod(k, 'metal', two ? '#aab2bd' : gold, at(top), off(top + (two ? .055 : 0), q * g), .018, .013, 7); const e = off(top + (two ? .06 : 0), q * (g + .012)); if (two) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.ball('metal', '#c4cad4', e.map((v, i) => v + [s.x, s.y, s.z][i] * x * .017 + [n.x, n.y, n.z][i] * y * .017), .012); else k.ball('metal', gold, e, .017); }
}
export function spear(k, a, b, { r = .015, head = .2, w = .034, col = ASH, tuft } = {}) { const t = 1 - head / V(...a).distanceTo(V(...b)), n = mid(a, b, t); rod(k, 'cloth', col, a, n, r * 1.1, r, 8); rod(k, 'metal', IRON, mid(a, b, t - .06), n, r * 1.35, r * 1.2, 8); blade(k, n, mid(n, b, .32), w * .45, .3, [1, 0, 0], STEEL, 2.2); blade(k, mid(n, b, .32), b, w, .3, [1, 0, 0], STEEL, 0); if (tuft) for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, m = mid(a, b, t - .05); k.tube('cloth', tuft, [m, [m[0] + cos(q) * .03, m[1] - .04, m[2] + sin(q) * .03], [m[0] + cos(q) * .025, m[1] - .12, m[2] + sin(q) * .025]], .009, { taper: .4, sides: 4 }); } }
// Axe heads, cut from a plate: bearded, crescent (the long axe of the isles) or a bill with a hook.
const PLATE = { beard: [[-.03, .05], [.07, .05], [.2, .11], [.235, .02], [.225, -.13], [.16, -.2], [.1, -.07], [.05, -.045], [-.03, -.05]], crescent: [[-.03, .06], [.06, .06], [.14, .24], [.215, .13], [.24, 0], [.215, -.14], [.13, -.27], [.06, -.06], [-.03, -.06]], bill: [[-.03, -.12], [.03, -.12], [.07, .02], [.16, .06], [.2, .16], [.12, .13], [.07, .17], [.05, .4], [.0, .24], [-.04, .16], [-.15, .13], [-.04, .06]] };
export function axe(k, a, b, kind = 'beard', { s = 1, turn = 0, r = .018, at = .9, col = WOOD } = {}) {
  rod(k, 'glaze', col, a, b, r * 1.15, r, 8); const o = aim(a, b), m = mid(a, b, at), g = new THREE.ExtrudeGeometry(new THREE.Shape(PLATE[kind].map(q => new THREE.Vector2(...q))), { depth: .014, bevelSize: .01, bevelThickness: .009, bevelSegments: 1 }).translate(0, 0, -.007).rotateY(turn), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), o.d); E.setFromQuaternion(q); k.add('metal', g, STEEL, { p: m, r: [E.x, E.y, E.z], s }); for (const t of [at - .07, at + .06]) { const p = mid(a, b, min(1, t)); k.cyl('metal', IRON, p, r * 1.5, r * 1.5, .03, { r: [E.x, E.y, E.z], seg: 8 }); }
}
// A longbow standing in the plane of x and y, belly to `s`; drawn: how far the string is pulled.
export function bow(k, [x, y, z], h, s = 1, { drawn = 0, col = '#a8733a', dir = [0, 0, 1] } = {}) {
  const d = V(...dir).normalize(), P = (t, q) => [x + d.x * q, y + t * h, z + d.z * q], bend = .17 * h + drawn * .2, pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8 - .5; return P(t * (1 - drawn * .08), s * bend * (1 - (t * 2) ** 2) - s * (Math.abs(t) > .44 ? .012 : 0)); }); k.tube('glaze', col, pts.slice(0, 5).reverse(), .019, { taper: .5, sides: 7, len: 12 }); k.tube('glaze', col, pts.slice(4), .019, { taper: .5, sides: 7, len: 12 });
  k.tube('cloth', '#5a2f1c', [P(-.05, s * bend * .99), P(.05, s * bend * .99)], .024, { sides: 7, len: 3 }); for (const q of [-1, 1]) { const e = pts[q < 0 ? 0 : 8]; k.ball('cloth', BONE, e, .015); rod(k, 'cloth', '#efe9da', e, P(0, -s * drawn), .0045, .0045, 4); }
}
export function arrow(k, a, b, { fletch = '#f2ead6', fire = false } = {}) { rod(k, 'cloth', '#c9a066', a, b, .008, .008, 5); blade(k, mid(a, b, .93), mid(a, b, 1.06), .018, .3, [1, 0, 0], '#8b929c'); const o = aim(a, b); for (let i = 0; i < 3; i++) { const q = i / 3 * TAU, g = new THREE.BoxGeometry(.034, o.h * .16, .004).translate(.02, -o.h * .42, 0).rotateY(q); k.add('cloth', g, i ? fletch : '#d8433a', { p: o.p, r: o.r }); } if (fire) k.ball('glow', '#ff9a2e', mid(a, b, .9), .036, 1, { g: .9 }); }
export function quiver(k, a, b, { col = HIDE, n = 7, fletch = '#f2ead6' } = {}) { rod(k, 'cloth', col, a, b, .045, .055, 12); const o = aim(a, b); for (const t of [.12, .9]) { const p = mid(a, b, t); k.cyl('cloth', '#4a2c19', p, .058, .055, .02, { r: o.r, seg: 12 }); } for (let i = 0; i < n; i++) { const q = i * 2.4, r = .034 * Math.sqrt(i / n), e = [b[0] + cos(q) * r, b[1], b[2] + sin(q) * r], t = [e[0] + o.d.x * .1, e[1] + o.d.y * .1, e[2] + o.d.z * .1]; rod(k, 'cloth', '#c9a066', e, t, .006, .006, 4); for (let j = 0; j < 2; j++) k.box('cloth', i % 3 ? fletch : '#d8433a', mid(e, t, .75), [.03, .055, .004], .001, { r: [o.r[0], j * 1.57, o.r[2]] }); } }

// ---------- Shields ----------
// A targe: hide over oak, rings of brass nails and a knotwork star round the boss. It faces +z before turning.
export function targe(k, p, r, { rot = [0, 0, 0], face = '#8a5a34', ink = '#5d3a20', spike = true } = {}) {
  const q = new THREE.Quaternion().setFromEuler(E.set(...rot)), at = (x, y, z) => V(x, y, z).applyQuaternion(q).add(V(...p)).toArray(), g = new THREE.SphereGeometry(r * 1.9, cut(40, 18), cut(12, 6), 0, TAU, 0, .555).rotateX(PI / 2).translate(0, 0, -r * 1.615);
  facets(k, 'glaze', g, (x, y) => { const d = Math.hypot(x, y) / r, a = Math.atan2(y, x); if (d > .9) return '#4a2c18'; if (Math.abs(d - .62) < .045) return '#c99546'; const w = .4 + .16 * cos(a * 6); return d < .56 && Math.abs(d - w) < .07 ? '#d8a552' : d > .66 && sin(a * 8) > .1 ? face : d > .66 ? ink : face; }, { p, r: rot }); k.add('cloth', new THREE.CylinderGeometry(r * .97, r * .97, .02, cut(28)).rotateX(PI / 2), '#6a4527', { p: at(0, 0, -.012), r: rot });
  k.add('metal', new THREE.TorusGeometry(r * .985, .012, cut(8, 4), cut(36, 14)), '#b98a45', { p, r: rot }); const n = cut(18, 9); for (let i = 0; i < n; i++) { const a = i / n * TAU; k.ball('metal', '#ffd374', at(cos(a) * r * .8, sin(a) * r * .8, .05 * r / .15 * .55 + .004), .0105); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .52; k.ball('metal', '#ffd374', at(cos(a) * r * .43, sin(a) * r * .43, r * .19), .012); }
  k.ball('metal', '#e0b25a', at(0, 0, r * .22), r * .2, [1, 1, .8]); if (spike) { const a = at(0, 0, r * .3), b = at(0, 0, r * .85); rod(k, 'metal', STEEL, a, b, .013, .001, 6); }
}
// A knight's shield, curved round the arm and painted with arms: colour(u, v).
export function heater(k, p, h, colour, { rot = [0, 0, 0], rim = GOLD } = {}) {
  const w = h * .8, wide = v => v > .52 ? 1 : Math.sqrt(max(0, 1 - ((.52 - v) / .52) ** 2.1)), at = (u, v) => { const x = (u - .5) * w * wide(v); return [x, (v - .5) * h, -(x * x) * 1.15 / w * .9 + (v - .5) * .02]; }; weave(k, 'glaze', sheet(30, 34, at), (i, j, u, v) => colour(.5 + (u - .5) * wide(v), v, .8), { p, r: rot }); weave(k, 'cloth', sheet(8, 10, (u, v) => { const q = at(1 - u, v); q[2] -= .014; return q; }), () => '#7a5533', { p, r: rot });
  if (colour.george) { const tri = [], half = v => w * wide(v) / 2, on = (x, v) => [x, (v - .5) * h, -(x * x) * 1.035 / w + (v - .5) * .02 + .004], quad = (a, b, c, d) => tri.push(...a, ...b, ...c, ...a, ...c, ...d), t = w * .1; for (let i = 0; i < 18; i++) { const v0 = i / 18, v1 = (i + 1) / 18, l = min(t, half(v0)), m = min(t, half(v1)); for (const e of [-1, 0]) quad(on(e * l, v0), on((e + 1) * l, v0), on((e + 1) * m, v1), on(e * m, v1)); } for (let i = 0; i < 16; i++) { const lo = .64 - t / h, hi = .64 + t / h, X = q => (q / 8 - 1); quad(on(X(i) * half(lo), lo), on(X(i + 1) * half(lo), lo), on(X(i + 1) * half(hi), hi), on(X(i) * half(hi), hi)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); k.add('glaze', g, '#d3202c', { p, r: rot }); }
  const edge = []; for (let i = 0; i <= 12; i++) edge.push(at(0, 1 - i / 12)); for (let i = 1; i <= 12; i++) edge.push(at(1, i / 12)); const q = new THREE.CatmullRomCurve3([...edge, ...[.75, .5, .25].map(u => at(u, 1))].map(e => V(...e)), true, 'catmullrom', .2); k.add('metal', new THREE.TubeGeometry(q, cut(70, 26), .011, cut(6, 4), true), rim, { p, r: rot });
}

// ---------- Fur, hair and feathers ----------
export function pelt(k, colour, y, R, size, n, { p = [0, 0, 0], sz = 1, drop = .06, gap = 0 } = {}) { const c = new THREE.Color(colour); n = cut(n, 8); for (let i = 0; i < n; i++) { const a = gap + (TAU - gap * 2) * (i + .5) / n, q = size * rand(.8, 1.2), h = c.clone().offsetHSL(rand(-.01, .01), 0, rand(-.08, .06)); k.tube('cloth', h, [[p[0] + sin(a) * (R - .02), y + p[1] + .02, p[2] + cos(a) * (R - .02) * sz], [p[0] + sin(a) * (R + size * .6), y + p[1], p[2] + cos(a) * (R + size * .6) * sz], [p[0] + sin(a) * (R + size * .7), y + p[1] - drop, p[2] + cos(a) * (R + size * .7) * sz]], q, { taper: .3, sides: 5, len: 4 }); } }
// Long hair: locks that leave the crown, go round the ears and fall on the shoulders.
export function locks(k, colour, y, r, { len = .24, n = 17, wave = 1, z = 0, wide = 1.1, front = 1.15 } = {}) {
  const c = new THREE.Color(colour); k.ball('cloth', colour, [0, y + r * .16, z - r * .16], r * 1.07, [1, 1, .97]); n = cut(n, 9); for (let i = 0; i < n; i++) { const t = i / (n - 1), a = front + (TAU - front * 2) * t, w = rand(-.02, .02) * wave, R = r * wide, h = c.clone().offsetHSL(rand(-.012, .012), 0, rand(-.05, .06)), L = len * rand(.85, 1.12); k.tube('cloth', h, [[sin(a) * r * .42, y + r * 1.04, z + cos(a) * r * .42 - r * .1], [sin(a) * R, y + r * .5, z + cos(a) * R - r * .06], [sin(a) * R * 1.05 + w, y - r * .4, z + cos(a) * R * 1.05], [sin(a) * R * 1.12 - w, y - r * .4 - L * .55, z + cos(a) * R * 1.18], [sin(a) * R * 1.05 + w * 1.6, y - r * .4 - L, z + cos(a) * R * 1.12]], r * .26, { taper: .42, sides: 6, len: 13 }); }
}
export function braid(k, colour, [x, y, z], len, { s = .02, tie = '#c9a35a', out = 0 } = {}) { const n = max(4, Math.round(len / (s * 1.35))); for (let i = 0; i < n; i++) { const t = i / n; k.ball('cloth', colour, [x + (i % 2 ? 1 : -1) * s * .35 + out * t, y - t * len, z + sin(t * 2) * .012], s * (1 - t * .3), [1.05, .95, .8]); } k.cyl('metal', tie, [x + out, y - len, z + .01], s * .7, s * .7, s, { seg: 7 }); k.ball('cloth', colour, [x + out, y - len - s * 1.1, z + .01], s * .62, [1, 1.7, 1]); }
export function beard(k, colour, y, r, { long = .1, z = 0, n = 9, stache = true } = {}) { const c = new THREE.Color(colour); k.ball('cloth', colour, [0, y - r * .66, z + r * .5], r * .56, [1.25, .75, .8]); n = cut(n, 6); for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, h = c.clone().offsetHSL(rand(-.01, .01), 0, rand(-.05, .06)); k.tube('cloth', h, [[t * r * .8, y - r * (.28 + .3 * (1 - t * t)), z + r * (.62 + .3 * (1 - t * t))], [t * r * .62, y - r * .85 - long * .3, z + r * (.7 + .34 * (1 - t * t))], [t * r * .3, y - r * .9 - long * (1.05 - .45 * t * t), z + r * (.68 + .3 * (1 - t * t))]], r * .2, { taper: .3, sides: 6, len: 7 }); } if (stache) for (const s of [-1, 1]) k.tube('cloth', colour, [[0, y - r * .32, z + r * 1.04], [s * r * .3, y - r * .4, z + r * .98], [s * r * .56, y - r * .68, z + r * .78]], r * .12, { taper: .35, sides: 6 }); }
export function plume(k, colour, a, b, w = .03) { const m = mid(a, b, .5); k.tube('cloth', BONE, [a, m, b], .005, { sides: 4 }); const o = aim(a, b); k.add('cloth', new THREE.SphereGeometry(w, cut(10, 6), cut(10, 6)), colour, { p: mid(a, b, .58), r: o.r, s: [1, o.h / w * .46, .16] }); k.add('cloth', new THREE.SphereGeometry(w * .8, cut(8, 6), cut(8, 6)), '#2a211c', { p: mid(a, b, .9), r: o.r, s: [1, o.h / w * .14, .2] }); }

// Put a whole kit into another one, turned, sized and moved.
export function graft(k, q, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) { const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(s, s, s)); for (const [f, list] of Object.entries(q.parts)) for (const g of list) { const c = g.clone().applyMatrix4(m); c.tag = k.tag; c.disc = !!k.disc; k.parts[f].push(c); } return k; }
