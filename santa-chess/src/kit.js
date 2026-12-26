// Builds one mesh out of many small painted shapes: colours live in the vertices, finishes in a few shared materials.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// How dark every painted object is: 1 is the plain paint, lower is darker.
const DEPTH = new THREE.Color().setScalar(.62);
export const FINISH = {
  cloth: new THREE.MeshStandardMaterial({ vertexColors: true, color: DEPTH, roughness: .82 }),
  glaze: new THREE.MeshPhysicalMaterial({ vertexColors: true, color: DEPTH, roughness: .42, clearcoat: .55, clearcoatRoughness: .4 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .95 }),
  // Two sets of fairy-light bulbs that take turns; twinkle() below drives them.
  bulbA: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.8, 1.8, 1.8) }),
  bulbB: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.8, 1.8, 1.8) }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(3, 3, 3) }),
  // Flags ripple on the graphics card: still at the pole (x = 0), looser towards the free end.
  flag: new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color().setScalar(.8), roughness: .85, side: THREE.DoubleSide }),
};
const wind = { value: 0 };
FINISH.flag.onBeforeCompile = s => {
  s.uniforms.wind = wind; s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float loose = abs(position.x); transformed.z += sin(loose * 13. - wind * 5. + position.y * 3.) * loose * .16; transformed.y -= loose * loose * .12;`);
};
export function blow(t) { wind.value = t; }
const ORDER = Object.keys(FINISH);
export function twinkle(t) { const w = .5 + .5 * Math.sin(t * 3.2); FINISH.bulbA.color.setScalar(.45 + 2.9 * w ** 1.5); FINISH.bulbB.color.setScalar(.45 + 2.9 * (1 - w) ** 1.5); }

let seed = 1225;
export const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

const M = new THREE.Matrix4(), E = new THREE.Euler(), QT = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();

export class Kit {
  constructor() { this.parts = Object.fromEntries(ORDER.map(k => [k, []])); this.pivots = {}; this.tag = ''; this.coarse = 0; } // lumps smaller than coarse get fewer facets

  // Shapes added after limb('x', pivot) belong to a part that can swing on its own. limb() goes back to the body.
  limb(tag = '', pivot) { this.tag = tag; if (pivot) this.pivots[tag] = pivot; return this; }

  // o: p position, r rotation, s scale (number or [x,y,z]), g glow strength, paint(x,y,z,color) for per-vertex colour.
  add(finish, geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, g = 1, paint } = {}) {
    geo = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    geo.morphAttributes = {};
    const n = geo.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color(color), pos = geo.attributes.position;
    for (let i = 0; i < n; i++) {
      if (paint) { c.set(color); paint(pos.getX(i), pos.getY(i), pos.getZ(i), c, i); }
      col[i * 3] = c.r * g; col[i * 3 + 1] = c.g * g; col[i * 3 + 2] = c.b * g;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    S.set(...(Array.isArray(s) ? s : [s, s, s]));
    geo.applyMatrix4(M.compose(V.set(...p), QT.setFromEuler(E.set(...r)), S));
    // Baked light: tops catch a little, undersides fall off, so shapes stay readable in soft light.
    if (finish !== 'glow' && !finish.startsWith('bulb')) {
      const nn = geo.attributes.normal, pp = geo.attributes.position;
      for (let i = 0; i < n; i++) { const f = .86 + .2 * nn.getY(i) + .1 * Math.min(1, Math.max(0, pp.getY(i))); for (let j = 0; j < 3; j++) col[i * 3 + j] = Math.min(1, col[i * 3 + j] * f + .035 * Math.max(0, nn.getY(i))); }
    }
    geo.tag = this.tag; geo.disc = !!this.disc; this.parts[finish].push(geo);
    return this;
  }

  // Small balls need fewer facets to look round.
  ball(f, color, p, rad, s = 1, o = {}) { const n = rad < .03 ? 9 : rad < .065 ? 13 : 20; return this.add(f, new THREE.SphereGeometry(rad, n, Math.round(n * .7)), color, { p, s, ...o }); }
  box(f, color, p, [w, h, d], rad = .02, o = {}) { return this.add(f, new RoundedBoxGeometry(w, h, d, 2, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)), color, { p, ...o }); }
  cyl(f, color, p, r1, r2, h, o = {}) { return this.add(f, new THREE.CylinderGeometry(r1, r2, h, o.seg || 20), color, { p, ...o }); }
  ring(f, color, p, R, r, o = {}) { return this.add(f, new THREE.TorusGeometry(R, r, 10, o.seg || 32, o.arc || Math.PI * 2), color, { p, r: [Math.PI / 2, 0, 0], ...o }); }
  turn(f, color, pts, o = {}) {
    const curve = new THREE.SplineCurve(pts.map(q => new THREE.Vector2(...q)));
    return this.add(f, new THREE.LatheGeometry(o.sharp ? pts.map(q => new THREE.Vector2(...q)) : curve.getPoints(pts.length * 5), o.seg || 36), color, o);
  }
  tube(f, color, pts, rad, o = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)));
    const seg = o.len || pts.length * 6, sides = o.sides || 8;
    const geo = new THREE.TubeGeometry(curve, seg, rad, sides);
    if (o.taper !== undefined) {
      const a = geo.attributes.position;
      for (let i = 0; i <= seg; i++) {
        const c = curve.getPointAt(i / seg), k = 1 + (o.taper - 1) * i / seg;
        for (let j = 0; j <= sides; j++) {
          const n = i * (sides + 1) + j;
          a.setXYZ(n, c.x + (a.getX(n) - c.x) * k, c.y + (a.getY(n) - c.y) * k, c.z + (a.getZ(n) - c.z) * k);
        }
      }
      geo.computeVertexNormals();
    }
    return this.add(f, geo, color, o);
  }
  // Candy stripe: a tube whose colour spirals along its length.
  candy(pts, rad, a, b, turns, o = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)));
    const seg = o.len || 90, sides = 16, geo = new THREE.TubeGeometry(curve, seg, rad, sides);
    const uv = geo.attributes.uv.clone(), idx = geo.index, cb = new THREE.Color(b);
    const U = new Float32Array(idx.count);
    // One colour per face, so the stripe edge stays crisp.
    for (let i = 0; i < idx.count; i += 3) {
      let u = 0, v = 0, vs = [];
      for (let j = 0; j < 3; j++) { u += uv.getX(idx.getX(i + j)) / 3; vs.push(uv.getY(idx.getX(i + j))); }
      v = (vs[0] + vs[1] + vs[2]) / 3;
      const w = ((u * turns + v) % 1 + 1) % 1; U[i] = U[i + 1] = U[i + 2] = w;
    }
    return this.add('glaze', geo, a, { ...o, paint: (x, y, z, c, i) => { if (U[i] < .5) c.copy(cb); } });
  }
  // Fur or snow: a ring of soft lumps.
  fluff(color, y, R, size, n, { p = [0, 0, 0], sz = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, q = size * rand(.88, 1.12);
      this.add('cloth', new THREE.IcosahedronGeometry(q, q < this.coarse ? 1 : 2), color, { p: [p[0] + Math.cos(a) * R, y + p[1] + rand(-.1, .1) * size, p[2] + Math.sin(a) * R * sz] });
    }
    return this;
  }
  lumps(f, color, list) { for (const [x, y, z, r, s] of list) this.add(f, new THREE.IcosahedronGeometry(r, r < this.coarse ? 1 : 2), color, { p: [x, y, z], s: s || 1 }); return this; }

  // only: a limb name for just that part, '' for the body without its limbs, nothing for the whole figure.
  build(only, without) {
    const geos = [], mats = [];
    for (const k of ORDER) { const list = only === undefined ? this.parts[k].filter(g => !without || g.tag !== without) : this.parts[k].filter(g => g.tag === only); if (list.length) { geos.push(mergeGeometries(list)); mats.push(FINISH[k]); } }
    const geometry = mergeGeometries(geos, true);
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    return { geometry, materials: mats };
  }
  // The same figure in pieces, used only while it moves.
  part(tag) { const p = this.pivots[tag], part = this.build(tag); part.geometry.translate(-p[0], -p[1], -p[2]); return { tag, p, ...part }; }
  // The tail is left out: it is always a part of its own, because it never stops moving.
  rig() {
    return { body: this.build(''), limbs: Object.keys(this.pivots).filter(t => t !== 'tail').map(t => this.part(t)) };
  }
  // The round base is marked as it is made, so it can be left off; the figure then stands on the board itself.
  stand(draw) { this.disc = true; draw(); this.disc = false; }
  withoutBase(h) { for (const k of ORDER) this.parts[k] = this.parts[k].filter(g => !g.disc); return this.lift(1, -h); }
  // Resize everything made so far and stand it on height y.
  lift(s, y = 0) {
    for (const list of Object.values(this.parts)) for (const g of list) g.scale(s, s, s).translate(0, y, 0);
    for (const t of Object.keys(this.pivots)) { const [a, b, c] = this.pivots[t]; this.pivots[t] = [a * s, b * s + y, c * s]; }
    return this;
  }
  mesh(shadow = true) {
    const { geometry, materials } = this.build(), m = new THREE.Mesh(geometry, materials);
    m.castShadow = m.receiveShadow = shadow;
    return m;
  }
}
