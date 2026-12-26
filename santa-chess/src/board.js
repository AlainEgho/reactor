// The gingerbread board: biscuit slab, iced and plain squares, piped edges, candy canes, and the move markers.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, rand, FINISH } from './kit.js';

export const at = sq => new THREE.Vector3((sq & 7) - 3.5, 0, 3.5 - (sq >> 4));
export const squareAt = (x, z) => {
  const f = Math.floor(x + 4), r = Math.floor(4 - z);
  return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 16 + f;
};

export function canvasTexture(size, draw, color = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const crumb = (lo, hi, n) => (g, s) => {
  g.fillStyle = `rgb(${hi},${hi},${hi})`; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    const v = Math.floor(rand(lo, 255)), r = rand(.4, 2.6);
    g.fillStyle = `rgba(${v},${v},${v},${rand(.12, .5)})`;
    g.beginPath(); g.arc(rand(0, s), rand(0, s), r, 0, 7); g.fill();
  }
};

export function makeBoard() {
  const group = new THREE.Group();
  const grain = canvasTexture(512, crumb(120, 232, 9000)), bump = canvasTexture(512, crumb(40, 170, 7000), false);
  const biscuit = (color, rough = .86) => new THREE.MeshStandardMaterial({ color, map: grain, bumpMap: bump, bumpScale: 1.4, roughness: rough });

  const slab = new THREE.Mesh(new RoundedBoxGeometry(10.5, .72, 10.5, 5, .2), biscuit('#743f19'));
  slab.position.y = -.44; slab.castShadow = slab.receiveShadow = true; group.add(slab);

  // Icing shows through the gaps between the squares.
  const icing = new THREE.MeshStandardMaterial({ color: '#cdb48c', roughness: .85 });
  const under = new THREE.Mesh(new RoundedBoxGeometry(8.2, .08, 8.2, 3, .035), icing);
  under.position.y = -.062; under.receiveShadow = true; group.add(under);

  const tileGeo = new RoundedBoxGeometry(.955, .12, .955, 3, .045);
  const m = new THREE.Matrix4();
  for (const light of [true, false]) {
    const mesh = new THREE.InstancedMesh(tileGeo, light
      ? new THREE.MeshPhysicalMaterial({ color: '#dcb673', map: grain, roughness: .7, clearcoat: 0 })
      : biscuit('#8a4c20'), 32);
    let i = 0;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (((r + f) & 1) === (light ? 1 : 0)) {
      mesh.setMatrixAt(i, m.makeRotationY(Math.floor(rand(0, 4)) * Math.PI / 2).setPosition(f - 3.5, -.06, 3.5 - r));
      mesh.setColorAt(i++, new THREE.Color().setScalar(rand(.9, 1.06)));
    }
    mesh.receiveShadow = true; group.add(mesh);
  }

  // Piped beads, candy canes and gumdrops.
  const k = new Kit(), RIM = 4.2, OUT = 5.02;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, put = (x, z) => [Math.cos(a) * x + Math.sin(a) * z, -Math.sin(a) * x + Math.cos(a) * z];
    for (let n = 0; n < 45; n++) { const [x, z] = put(-RIM + n / 45 * RIM * 2, RIM); k.add('glaze', new THREE.IcosahedronGeometry(.088, 1), '#fff8ec', { p: [x, -.055, z], s: [1, .75, 1] }); }
    const [x1, z1] = put(-4.62, OUT), [x2, z2] = put(4.62, OUT);
    k.candy([[x1, .015, z1], [(x1 + x2) / 2, .015, (z1 + z2) / 2], [x2, .015, z2]], .115, '#fff6ea', '#cf1b26', 30, { len: 260 });
    const [gx, gz] = put(OUT, OUT);
    k.turn('glaze', ['#d3202b', '#2f9657', '#e9a52c', '#3a7bd5'][i], [[.27, -.1], [.265, .02], [.2, .2], [.1, .29], [0, .31]], { p: [gx, 0, gz] });
    for (let n = 0; n < 26; n++) { const q = rand(0, 6.28), h = rand(.02, .24), rr = .27 - h * .45; k.add('cloth', new THREE.TetrahedronGeometry(.02), '#ffffff', { p: [gx + Math.cos(q) * rr, h, gz + Math.sin(q) * rr] }); }
  }
  const trim = k.mesh(); group.add(trim);

  // File letters and rank numbers, piped on both sides so either player can read them.
  const S = 2048, U = S / 10.4;
  const labels = canvasTexture(S, g => {
    g.fillStyle = '#fff6e8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${U * .42}px "Sansita Swashed Variable", serif`;
    g.shadowColor = 'rgba(50,20,5,.7)'; g.shadowBlur = 5; g.shadowOffsetY = 3;
    for (const turn of [0, 1]) {
      g.save(); g.translate(S / 2, S / 2); g.rotate(turn * Math.PI);
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * U, n = turn ? 7 - i : i;
        g.fillText('abcdefgh'[n], x, 4.57 * U); g.fillText(String(n + 1), -4.6 * U, -x);
      }
      g.restore();
    }
  });
  const text = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4), new THREE.MeshStandardMaterial({ map: labels, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
  text.rotation.x = -Math.PI / 2; text.position.y = -.074; text.receiveShadow = true; group.add(text);
  return group;
}

// Coloured squares and target dots drawn just above the biscuit.
export class Markers {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    const tint = canvasTexture(128, (g, s) => {
      const q = g.createRadialGradient(s / 2, s / 2, s * .1, s / 2, s / 2, s * .72);
      q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,1)');
      g.fillStyle = q; g.beginPath(); g.roundRect(3, 3, s - 6, s - 6, 12); g.fill();
    });
    const plane = new THREE.PlaneGeometry(.955, .955).rotateX(-Math.PI / 2);
    const flat = (color, opacity, map) => new THREE.MeshBasicMaterial({ color, map: map || null, opacity, transparent: true, depthWrite: false });
    this.kinds = {
      last: [plane, flat('#ffcf3f', .42, tint), .004], sel: [plane, flat('#3aa0ff', .72, tint), .006],
      check: [plane, flat('#ff2a1a', .85, tint), .007], hint: [plane, flat('#a35cff', .75, tint), .008],
      hover: [new THREE.RingGeometry(.4, .46, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2).scale(1.06, 1, 1.06), flat('#ffffff', .85), .012],
      dot: [new THREE.CircleGeometry(.15, 28).rotateX(-Math.PI / 2), flat('#1766c2', .95), .014],
      halo: [new THREE.CircleGeometry(.2, 28).rotateX(-Math.PI / 2), flat('#fff9ec', .9), .011],
      take: [new THREE.RingGeometry(.385, .47, 40).rotateX(-Math.PI / 2), flat('#1766c2', .95), .014],
      takeHalo: [new THREE.RingGeometry(.36, .495, 40).rotateX(-Math.PI / 2), flat('#fff9ec', .85), .011],
    };
    this.pool = Object.fromEntries(Object.keys(this.kinds).map(k => [k, []]));
  }
  set(kind, squares) {
    const [geo, mat, y] = this.kinds[kind], pool = this.pool[kind];
    while (pool.length < squares.length) { const m = new THREE.Mesh(geo, mat); m.renderOrder = 1; pool.push(m); this.group.add(m); }
    pool.forEach((m, i) => { m.visible = i < squares.length; if (m.visible) m.position.copy(at(squares[i])).setY(y); });
  }
  targets(quiet, takes) { this.set('dot', quiet); this.set('halo', quiet); this.set('take', takes); this.set('takeHalo', takes); }
}
export { FINISH };

// Snow settling on the squares while you play. Pieces press tracks into it as they go.
export class SnowCover {
  constructor(scene, { mud = false } = {}) {
    this.mud = mud; const c = this.canvas = document.createElement('canvas'); c.width = c.height = this.S = 1024; this.g = c.getContext('2d');
    this.tex = new THREE.CanvasTexture(c); this.tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: mud ? '#2c1a0c' : '#e8f0ff', alphaMap: this.tex, bumpMap: mud ? null : this.tex, bumpScale: 2.5, roughness: .95, transparent: true, opacity: mud ? .6 : .42, depthWrite: false }));
    mesh.position.y = .0025; mesh.receiveShadow = true; scene.add(mesh); this.acc = 0; this.fade = 0; this.reset();
  }
  blob(x, y, r, a, v = 255) { const g = this.g, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${v},${v},${v},${a})`); q.addColorStop(.55, `rgba(${v},${v},${v},${a * .7})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  reset() {
    const { g, S } = this; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); if (this.mud) { this.tex.needsUpdate = true; return; }
    for (let i = 0; i < 13; i++) { const x = Math.random() * S, y = Math.random() * S; for (let n = 0; n < 9; n++) this.blob(x + (Math.random() - .5) * 170, y + (Math.random() - .5) * 120, 18 + Math.random() * 42, .13 + Math.random() * .2); }
    // Snow gathers along the seams.
    for (let i = 0; i < 420; i++) { const a = (Math.floor(Math.random() * 9) / 8 * 8 + .1) / 8.2 * S, b = Math.random() * S, v = Math.random() < .5; this.blob(v ? a : b, v ? b : a, 7 + Math.random() * 13, .3); }
    for (let i = 0; i < 500; i++) this.blob(Math.random() * S, Math.random() * S, 1.5 + Math.random() * 2.5, .7);
    this.tex.needsUpdate = true;
  }
  fall(dt) {
    if (this.mud) { if ((this.fade += dt) > 3) { this.fade = 0; this.g.fillStyle = 'rgba(0,0,0,.03)'; this.g.fillRect(0, 0, this.S, this.S); this.tex.needsUpdate = true; } return; }
    this.acc += dt; this.fade += dt; if (this.acc < .3) return;
    const S = this.S, n = Math.round(this.acc * 7); this.acc = 0;
    for (let i = 0; i < n; i++) this.blob(Math.random() * S, Math.random() * S, 4 + Math.random() * 19, .1 + Math.random() * .14);
    if (this.fade > 4) { this.fade = 0; this.g.fillStyle = 'rgba(0,0,0,.022)'; this.g.fillRect(0, 0, S, S); }
    this.tex.needsUpdate = true;
  }
  px(x) { return (x / 8.2 + .5) * this.S; }
  // One footfall. kind: boots | hooves | box | sweep
  print(x, z, dir, kind, n = 0) {
    const g = this.g, U = this.S / 8.2; g.save(); g.translate(this.px(x), this.px(z)); g.rotate(Math.atan2(dir.z, dir.x));
    const mark = (px, py, rx, ry, box) => {
      g.beginPath(); box ? g.roundRect((px - rx) * U, (py - ry) * U, rx * 2 * U, ry * 2 * U, 5) : g.ellipse(px * U, py * U, rx * U, ry * U, 0, 0, 7);
      if (this.mud) { g.fillStyle = 'rgba(255,255,255,.62)'; g.fill(); return; }
      g.fillStyle = 'rgba(0,0,0,.82)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke();
    };
    if (kind === 'boots') mark(0, n % 2 ? .13 : -.13, .12, .065);
    if (kind === 'hooves') for (const [a, b] of [[-.2, -.1], [-.17, .1], [.17, -.1], [.2, .1]]) mark(a, b, .06, .045);
    if (kind === 'wheels') for (const s of [-.27, .27]) mark(0, s, .5, .035, true);
    if (kind === 'box') mark(0, 0, .2, .2, true);
    if (kind === 'sweep') { for (const o of [-.24, -.12, 0, .12, .24]) { g.fillStyle = this.mud ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.5)'; g.fillRect(-.09 * U, (o - .035) * U, .18 * U, .07 * U); } }
    g.restore(); this.tex.needsUpdate = true;
  }
}

// Soft dark patch under every piece, so each one sits on its square.
export class ContactShadows {
  constructor(scene, n = 40) {
    const map = canvasTexture(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, s * .12, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.55, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.24, 1.24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1f0d18', map, transparent: true, opacity: .72, depthWrite: false }), n);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh); this.m = new THREE.Matrix4();
  }
  update(list, ground) {
    let i = 0;
    for (const o of list) { const board = Math.abs(o.position.x) < 5.3, h = Math.max(0, o.position.y - (board ? 0 : ground)), k = Math.max(.25, 1 - h * .38) * o.scale.x / 1.1; if (i < 40) this.mesh.setMatrixAt(i++, this.m.makeScale(k, 1, k).setPosition(o.position.x + h * .1, (board ? .016 : ground + .03), o.position.z)); }
    this.mesh.count = i; this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// The way a piece went: a dotted trail ending in an arrow. Knights show their L.
export class Trail {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    const dot = new THREE.CircleGeometry(.078, 20).rotateX(-Math.PI / 2), rim = new THREE.CircleGeometry(.112, 20).rotateX(-Math.PI / 2);
    const tip = (k) => { const s = new THREE.Shape([[0, .2], [.16, -.06], [0, .0], [-.16, -.06]].map(q => new THREE.Vector2(q[0] * k, q[1] * k + (k - 1) * -.03))); return new THREE.ShapeGeometry(s).rotateX(Math.PI / 2); };
    const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
    this.a = flat('#fff', 1); this.b = flat('#fffaf0', .9);
    this.mk = (y) => ({ dot: new THREE.InstancedMesh(dot, this.a.clone(), 60), rim: new THREE.InstancedMesh(rim, this.b.clone(), 60), tip: new THREE.Mesh(tip(1), this.a.clone()), tipRim: new THREE.Mesh(tip(1.4), this.b.clone()), y });
    this.sets = [this.mk(.018), this.mk(.02), this.mk(.022)];
    for (const s of this.sets) for (const k of ['rim', 'dot', 'tipRim', 'tip']) { s[k].renderOrder = 3; s[k].frustumCulled = false; s[k].visible = false; this.group.add(s[k]); }
    this.m = new THREE.Matrix4();
  }
  hide(i) { for (const k of ['dot', 'rim', 'tip', 'tipRim']) this.sets[i][k].visible = false; }
  // frac shows the trail only as far as the piece has got.
  show(i, f, t, { color, opacity = 1, frac = 1, knight = false }) {
    const s = this.sets[i], a = at(f), b = at(t), pts = [a];
    if (knight) pts.push(Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? new THREE.Vector3(b.x, 0, a.z) : new THREE.Vector3(a.x, 0, b.z)); pts.push(b);
    const segs = pts.slice(1).map((p, j) => [pts[j], p, pts[j].distanceTo(p)]), L = segs.reduce((q, x) => q + x[2], 0), end = L - .47; let n = 0;
    const where = d => { for (const [p, q, l] of segs) { if (d <= l) return p.clone().lerp(q, d / l); d -= l; } return b.clone(); };
    for (let d = .4; d < Math.min(end - .16, L * frac); d += .235) { const p = where(d); this.m.makeTranslation(p.x, s.y, p.z); s.dot.setMatrixAt(n, this.m); s.rim.setMatrixAt(n++, this.m.setPosition(p.x, s.y - .001, p.z)); }
    s.dot.count = s.rim.count = n; s.dot.instanceMatrix.needsUpdate = s.rim.instanceMatrix.needsUpdate = true; s.dot.visible = s.rim.visible = n > 0;
    const [p, q] = segs[segs.length - 1], e = where(end - .08); for (const k of ['tip', 'tipRim']) { s[k].position.set(e.x, s.y + (k === 'tip' ? .001 : 0), e.z); s[k].rotation.y = Math.atan2(q.x - p.x, q.z - p.z); s[k].visible = frac >= .98; }
    for (const k of ['dot', 'tip']) { s[k].material.color.set(color); s[k].material.opacity = opacity; } for (const k of ['rim', 'tipRim']) s[k].material.opacity = opacity * .85;
  }
}
