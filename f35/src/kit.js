// Builds one mesh out of many small shapes. Every corner carries its colour and four numbers: roughness, metal, paint, lamp.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const FIN = {
  paint: [.36, .18, 1, 0], dull: [.82, 0, 0, 0], satin: [.45, 0, 0, 0], glass: [.05, .35, 0, 0], chrome: [.16, 1, 0, 0], metal: [.42, .8, 0, 0], stone: [.95, 0, 0, 0],
  head: [.2, 0, 0, 1], tail: [.25, 0, 0, 2], left: [.25, 0, 0, 3], right: [.25, 0, 0, 4], red: [.2, 0, 0, 5], blue: [.2, 0, 0, 6], sign: [.4, 0, 0, 7], neon: [.4, 0, 0, 8], glow: [.4, 0, 0, 9], lamp: [.4, 0, 0, 10], tower: [.35, .1, 0, 11], cloth: [.8, 0, 0, 12], flesh: [.5, 0, 0, 13],
};
const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();

// Far away things are cut from fewer facets: see fine().
let fineness = 1; export const fine = v => { fineness = v; };
const cut = n => fineness === 1 ? n : Math.max(6, Math.round(n * fineness / 2) * 2);

// Round a section: q 0 is the right flank, .25 the top, .5 the left flank, .75 the floor. Points are spread evenly, so flanks can be shaped too.
function around(q, sq) { q = ((q % 1) + 1) % 1; const a = q * 4, n = Math.floor(a), t = a - n, d = 2 ** (-1 / sq); let x, u; if (t < .5) { u = t * 2 * d; x = (1 - u ** sq) ** (1 / sq); } else { x = (1 - t) * 2 * d; u = (1 - x ** sq) ** (1 / sq); } return n === 0 ? [x, u] : n === 1 ? [-u, x] : n === 2 ? [-x, -u] : [u, -x]; }
// A smooth line through numbers that never overshoots them.
function curve(xs, ys) {
  const n = xs.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return x => { let i = 0; while (i < n - 2 && x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = Math.max(0, Math.min(1, (x - xs[i]) / h)), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
// The skin of a shaped body as a function: where is the point at z, q of the way round?
export function surface(cuts, { top = 1, sq = 5, smooth = false, form } = {}) {
  const xs = cuts.map(c => c[0]), line = i => { const ys = cuts.map(c => c[i] ?? top); if (smooth) return curve(xs, ys); return z => { let j = 0; while (j < xs.length - 2 && z > xs[j + 1]) j++; const t = Math.max(0, Math.min(1, (z - xs[j]) / (xs[j + 1] - xs[j]))); return ys[j] + (ys[j + 1] - ys[j]) * t; }; }, lo = line(1), hi = line(2), wide = line(3), tuck = line(4);
  return (z, q) => { const [x, u] = around(q, sq), y0 = lo(z), h = (hi(z) - y0) / 2, k = 1 + (tuck(z) - 1) * (u + 1) / 2; return [x * wide(z) * k * (form ? form(z, u) : 1), y0 + h + u * h, z]; };
}

export class Kit {
  constructor() { this.parts = []; }
  // o: p position, r rotation, s scale, paint(x, y, z, colour) for colour that changes over the shape.
  add(fin, geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, paint, flat } = {}) {
    geo = geo.index ? geo.toNonIndexed() : geo.clone(); if (flat) geo.computeVertexNormals();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k); geo.morphAttributes = {};
    geo.applyMatrix4(M.compose(V.set(...p), Q.setFromEuler(E.set(...r)), S.set(...(Array.isArray(s) ? s : [s, s, s]))));
    const n = geo.attributes.position.count, col = new Float32Array(n * 3), mat = new Float32Array(n * 4), c = new THREE.Color(color), a = geo.attributes, f = FIN[fin];
    for (let i = 0; i < n; i++) {
      if (paint) { c.set(color); paint(a.position.getX(i), a.position.getY(i), a.position.getZ(i), c); }
      const k = f[3] ? 1 : .9 + .1 * a.normal.getY(i); col.set([c.r * k, c.g * k, c.b * k], i * 3); mat.set(f, i * 4); // undersides a little darker
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('vmat', new THREE.BufferAttribute(mat, 4));
    this.parts.push(geo); return this;
  }
  box(f, color, p, [w, h, d], rad = .02, o = {}) { return this.add(f, rad && fineness === 1 ? new RoundedBoxGeometry(w, h, d, o.seg || 1, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), color, { p, ...o }); }
  cyl(f, color, p, r1, r2, h, o = {}) { return this.add(f, new THREE.CylinderGeometry(r1, r2, h, cut(o.seg || 16), 1, !!o.open), color, { p, ...o }); }
  ball(f, color, p, r, s = 1, o = {}) { return this.add(f, new THREE.SphereGeometry(r, cut(o.seg || 14), Math.round(cut(o.seg || 14) * .7)), color, { p, s, ...o }); }
  tube(f, color, pts, rad, o = {}) { return this.add(f, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), false, 'catmullrom', o.tight ?? .5), o.len || pts.length * 5, rad, o.sides || 6), color, o); }
  rod(f, color, a, b, rad, o = {}) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = o.square ? new THREE.BoxGeometry(rad * 2, l, (o.deep || rad) * 2) : new THREE.CylinderGeometry(rad, rad, l, o.sides || 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.add(f, g, color, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] }); }
  // A shaped body: cuts along z, each [z, bottom, top, half width]. top: how much narrower the upper half is. sq: 2 is round, 8 nearly square. smooth: the cuts are joined by curves.
  loft(f, color, cuts, { top = 1, sq = 5, sides = 28, caps = true, smooth = false, form, ...o } = {}) {
    sides = Math.max(8, Math.round(cut(sides) / 8) * 8); const at = surface(cuts, { top, sq, smooth, form }), zs = [], pos = [], idx = [];
    cuts.forEach((c, i) => { zs.push(c[0]); const d = i < cuts.length - 1 ? cuts[i + 1][0] - c[0] : 0, n = smooth && fineness === 1 ? Math.min(5, Math.ceil(d / .13)) : 1; for (let j = 1; j < n; j++) zs.push(c[0] + d * j / n); });
    const n = zs.length; for (const z of zs) for (let i = 0; i < sides; i++) pos.push(...at(z, i / sides));
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < sides; i++) { const a = j * sides + i, b = j * sides + (i + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.add(f, g, color, o);
    if (caps) for (const [j, k] of [[0, 1], [n - 1, -1]]) {
      const cp = [], ci = [], c = cuts[j ? cuts.length - 1 : 0]; cp.push(0, (c[1] + c[2]) / 2, c[0]); for (let i = 0; i < sides; i++) cp.push(pos[(j * sides + i) * 3], pos[(j * sides + i) * 3 + 1], pos[(j * sides + i) * 3 + 2]);
      for (let i = 0; i < sides; i++) { const a = 1 + i, b = 1 + (i + 1) % sides; k > 0 ? ci.push(0, b, a) : ci.push(0, a, b); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); q.setIndex(ci); q.computeVertexNormals(); this.add(f, q, color, o);
    }
    return this;
  }
  // A ribbon that lies on a shaped body: door gaps, bonnet edges, arch lips, stripes. at: the body's surface(); path: places [z, q] on it.
  seam(at, path, { w = .013, lift = .0025, color = '#050607', fin = 'dull' } = {}) {
    if (fineness !== 1 || path.length < 2) return this; const pos = [], nor = [], P = path.map(([z, q]) => new THREE.Vector3(...at(z, q))), row = path.map(([z, q], i) => {
      const n = new THREE.Vector3(...at(z, q + .004)).sub(new THREE.Vector3(...at(z, q - .004))).cross(new THREE.Vector3(...at(z + .01, q)).sub(new THREE.Vector3(...at(z - .01, q)))).normalize(), mid = new THREE.Vector3(...at(z, q + .5)); if (n.dot(new THREE.Vector3().subVectors(P[i], mid)) < 0) n.negate();
      const t = new THREE.Vector3().subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(), b = new THREE.Vector3().crossVectors(n, t).multiplyScalar(w / 2), p = P[i].clone().addScaledVector(n, lift); return [p.clone().sub(b), p.clone().add(b), n]; });
    for (let i = 0; i < row.length - 1; i++) { const [a, b, n] = row[i], [c, d, m] = row[i + 1]; for (const [v, k] of [[a, n], [c, m], [b, n], [b, n], [c, m], [d, m]]) { pos.push(v.x, v.y, v.z); nor.push(k.x, k.y, k.z); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return this.add(fin, g, color);
  }
  // Take over what another kit made, moved and turned: this is how parts are bashed together.
  graft(k, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) { M.compose(V.set(...p), Q.setFromEuler(E.set(...r)), S.set(...(Array.isArray(s) ? s : [s, s, s]))); for (const g of k.parts) { g.applyMatrix4(M); this.parts.push(g); } return this; }
  both(fn) { fn(1); fn(-1); return this; }
  // arch: front axle, rear axle, wheel radius, half width: the shader cuts the wheel openings. cab: front seat, back seat, sill and roof heights, for what is seen through the glass.
  geometry() {
    for (const g of this.parts) for (const [name, v] of [['arch', this.arch], ['cab', this.cab]]) if (this.car) { const n = g.attributes.position.count, a = new Float32Array(n * 4); if (v) for (let i = 0; i < n; i++) a.set(v, i * 4); g.setAttribute(name, new THREE.BufferAttribute(a, 4)); }
    const g = mergeGeometries(this.parts); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
}
