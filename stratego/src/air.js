// Every so often the war comes over: bombers in formation, or dive bombers one after another. It looks dangerous, but no piece is ever hurt.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { TEAM } from './figures.js';
import { star, cross, mark } from './figures44.js';
import { ARMY } from './armies.js';
import { blast, fireball, flash, plume, tracer } from './boom.js';
import { Drop } from './drop.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), any = (a, b) => a + Math.random() * (b - a), PI = Math.PI, clamp = THREE.MathUtils.clamp;

// ---------- Aeroplanes: nose to +z ----------
// One panel of a wing from the inner edge to the outer one, each given as [x, front z, back z, y].
function panel(k, col, s, a, b, th = .05, f = 'glaze') {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([[a[0], a[1]], [b[0], b[1]], [b[0], b[2]], [a[0], a[2]]].map(([x, z]) => new THREE.Vector2(s * x, z))), { depth: th, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }).rotateX(PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + th / 2 + a[3] + (b[3] - a[3]) * (Math.abs(p.getX(i)) - a[0]) / (b[0] - a[0])); g.computeVertexNormals(); k.add(f, g, col);
}
const body = (k, pts, top, belly) => k.turn('glaze', top, pts, { r: [PI / 2, 0, 0], seg: 26, paint: (x, y, z, c) => { if (z > .055) c.set(belly); } });
function bomber() { // four engines, white stars, and the black and white stripes every Allied aeroplane wore over Normandy
  const k = new Kit(), top = '#7f8850', belly = '#aeb6ba', wing = [[.05, .42, -.18, 0], [1.75, .2, -.08, .13]], at = x => { const t = (x - .05) / 1.7; return [.42 - .22 * t, -.18 + .1 * t, .13 * t]; };
  body(k, [[0, -1.32], [.05, -1.3], [.12, -.8], [.17, -.2], [.18, .5], [.17, .85], [.12, 1.02], [0, 1.08]], top, belly); k.ball('metal', '#b9d3e0', [0, -.01, 1.0], .115, [1, 1, .9]); k.ball('metal', '#9fc0d0', [0, .15, .62], .1, [.85, .7, 1.7]); k.ball('metal', '#9fc0d0', [0, .17, .2], .075); k.ball('metal', '#6f8a98', [0, -.17, -.12], .08); k.ball('metal', '#9fc0d0', [0, .02, -1.3], .055);
  for (const s of [-1, 1]) {
    panel(k, top, s, ...wing, .06); panel(k, top, s, [.04, -.98, -1.24, .02], [.62, -1.06, -1.22, .03], .03);
    for (const x of [.55, 1.02]) { const [f, , y] = at(x); k.cyl('glaze', top, [s * x, y - .01, f + .02], .085, .065, .36, { r: [PI / 2, 0, 0], seg: 16 }); k.cyl('cloth', '#26241f', [s * x, y - .01, f + .204], .07, .07, .01, { r: [PI / 2, 0, 0] }); k.ball('metal', '#dfe5ee', [s * x, y - .01, f + .22], .025); }
    for (let i = 0; i < 5; i++) { const x = .69 + i * .05, [f, b, y] = at(x); k.box('cloth', i % 2 ? '#1b1b1d' : '#f4f1e6', [s * x, y - .003, (f + b) / 2], [.05, .092, f - b + .035], .004); }
    { const x = 1.35, [f, b, y] = at(x); for (const u of [1, -1]) { k.cyl('cloth', '#27418c', [s * x, y + u * .046, (f + b) / 2], .115, .115, .008, { seg: 22 }); star(k, '#fbf8ee', [s * x, y + u * .049, (f + b) / 2], .108, { r: [u * -PI / 2, 0, 0] }); } }
    k.cyl('cloth', '#27418c', [s * .148, .02, -.62], .085, .085, .012, { r: [0, 0, PI / 2], seg: 20 }); star(k, '#fbf8ee', [s * .156, .02, -.62], .08, { r: [0, s * PI / 2, 0] });
  }
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-1.27, .02], [-1.3, .5], [-1.12, .52], [-.98, .34], [-.55, .12]].map(q => new THREE.Vector2(...q))), { depth: .03, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }); k.add('glaze', fin, top, { p: [.015, 0, 0], r: [0, -PI / 2, 0] }); for (let i = 0; i < 5; i++) k.ring('cloth', i % 2 ? '#1b1b1d' : '#f4f1e6', [0, 0, -.42 + i * .045], .148 + i * .003, .022, { r: [0, 0, 0] });
  return { k, props: [-1.02, -.55, .55, 1.02].map(x => { const [f, , y] = at(Math.abs(x)); return [x, y - .01, f + .24, .2]; }), span: 1.75 };
}
// c: whose it is. Without one it is the German original, with crosses.
function stuka(c, [top, belly] = ['#6f7d86', '#a9b8c2']) { // cranked wings and trousers on the wheels: nobody mistakes it for anything else
  const k = new Kit(), val = !!c, sign = (p, r, o) => val ? mark(k, c, p, r * 1.15, o) : cross(k, p, r, o), Y = val ? .05 : -.17; body(k, [[0, -1.0], [.04, -.98], [.085, -.5], [.13, .0], [.135, .4], [.125, .62], [.07, .68], [0, .69]], top, belly); k.ball('metal', '#a8c8d8', [0, .13, .08], .1, [.8, .85, 3]); for (let i = 0; i < 5; i++) k.ring('glaze', '#4c5862', [0, .12, -.14 + i * .1], .084, .008, { r: [0, 0, 0] }); k.box('glaze', '#4c5862', [0, -.115, .52], [.12, .11, .22], .04); k.cyl('glaze', '#e0343a', [0, 0, .66], .055, .1, .08, { r: [PI / 2, 0, 0] });
  for (const s of [-1, 1]) {
    panel(k, top, s, [.06, .34, -.14, -.05], [.46, .32, -.14, val ? -.01 : Y], .05); panel(k, top, s, [.46, .32, -.14, val ? -.01 : Y], [1.32, .14, -.1, .08], .045); panel(k, top, s, [.03, -.74, -.98, .06], [.48, -.78, -.96, .06], .028); k.ball('cloth', belly, [s * .46, -.3, .16], .075, [.75, 1.5, 1.5]); k.ring('cloth', '#26241f', [s * .46, -.39, .17], .05, .022, { r: [0, PI / 2, 0] });
    for (const u of [1, -1]) sign([s * .92, (val ? .04 : -.036) + u * .035, .06], .095, { r: [u * -PI / 2, 0, 0] }); sign([s * .098, .01, -.42], .06, { r: [0, s * PI / 2, 0] });
  }
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-1.02, .0], [-1.04, .36], [-.84, .37], [-.66, .07]].map(q => new THREE.Vector2(...q))), { depth: .026, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }); k.add('glaze', fin, top, { p: [.013, 0, 0], r: [0, -PI / 2, 0] }); return { k, props: [[0, 0, .72, .3]], span: 1.32 };
}
// A fighter with bombs under it: straight wings, a long nose, the wheels put away. The guests all fly this one, in their own paint.
function hawk(c, [top, belly]) {
  const k = new Kit(); body(k, [[0, -1.02], [.035, -1.0], [.09, -.5], [.135, -.02], [.14, .38], [.12, .66], [.06, .76], [0, .78]], top, belly); k.ball('metal', '#a8c8d8', [0, .135, .02], .095, [.8, .85, 2.3]); for (let i = 0; i < 3; i++) k.ring('glaze', '#3c4446', [0, .125, -.12 + i * .13], .082, .008, { r: [0, 0, 0] }); k.box('glaze', belly, [0, -.13, .12], [.13, .08, .34], .035); k.cyl('glaze', c.facing, [0, 0, .75], .035, .085, .1, { r: [PI / 2, 0, 0] }); k.ring('cloth', c.facing, [0, 0, -.62], .082, .016, { r: [0, 0, 0] });
  for (const s of [-1, 1]) {
    panel(k, top, s, [.06, .34, -.16, -.06], [1.3, .16, -.1, .1], .05); panel(k, top, s, [.03, -.74, -.98, .03], [.46, -.8, -.96, .04], .028); for (const x of [.4, .52]) k.cyl('metal', '#2b2d32', [s * x, -.01, .36], .012, .012, .16, { r: [PI / 2, 0, 0], seg: 6 }); k.ball('glaze', '#4d5338', [s * .3, -.1, .08], .045, [1, 1, 2.4]);
    for (const u of [1, -1]) mark(k, c, [s * .92, .052 + u * .036, .05], .115, { r: [u * -PI / 2, 0, 0] }); mark(k, c, [s * .108, .01, -.4], .068, { r: [0, s * PI / 2, 0] });
  }
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-1.02, .0], [-1.06, .3], [-.94, .36], [-.8, .26], [-.62, .06]].map(q => new THREE.Vector2(...q))), { depth: .026, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }); k.add('glaze', fin, top, { p: [.013, 0, 0], r: [0, -PI / 2, 0] }); return { k, props: [[0, 0, .8, .29]], span: 1.3 };
}
function dakota(c, [top, belly] = ['#87905a', '#b3babc']) { // the Allied transport: round nose, two engines, stripes. Half the world flew it, so the guests do too, without the stripes.
  const k = new Kit(), at = x => { const t = (x - .1) / 1.6; return [.36 - .16 * t, -.2 + .14 * t, -.06 + .16 * t]; }; body(k, [[0, -1.24], [.05, -1.2], [.13, -.75], [.2, -.2], [.21, .5], [.18, .84], [.1, 1.0], [0, 1.04]], top, belly); k.ball('metal', '#9fc0d0', [0, .1, .82], .13, [1, .62, .9]); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.ball('metal', '#4d6a7a', [s * .196, .05, .45 - i * .16], .026, [.4, 1, 1]); k.box('cloth', '#20231c', [-.19, .0, -.42], [.03, .2, .15], .01);
  for (const s of [-1, 1]) {
    panel(k, top, s, [.1, .36, -.2, -.06], [1.7, .2, -.06, .1], .055); panel(k, top, s, [.04, -.9, -1.16, .06], [.6, -.98, -1.14, .07], .03); { const x = .52, [f, , y] = at(x); k.cyl('glaze', top, [s * x, y, f + .04], .11, .08, .42, { r: [PI / 2, 0, 0], seg: 18 }); k.cyl('cloth', '#26241f', [s * x, y, f + .254], .092, .092, .01, { r: [PI / 2, 0, 0] }); k.ball('metal', '#dfe5ee', [s * x, y, f + .27], .03); }
    if (!c) for (let i = 0; i < 5; i++) { const x = .76 + i * .055, [f, b, y] = at(x); k.box('cloth', i % 2 ? '#1b1b1d' : '#f4f1e6', [s * x, y, (f + b) / 2], [.055, .088, f - b + .035], .004); k.ring('cloth', i % 2 ? '#1b1b1d' : '#f4f1e6', [0, 0, -.52 + i * .05], .168 + i * .003, .024, { r: [0, 0, 0] }); }
    if (c) { const x = 1.3, [f, b, y] = at(x); for (const u of [1, -1]) mark(k, c, [s * x, y + u * .042, (f + b) / 2], .115, { r: [u * -PI / 2, 0, 0] }); mark(k, c, [s * .17, .02, -.68], .078, { r: [0, s * PI / 2, 0] }); } else { const x = 1.3, [f, b, y] = at(x); for (const u of [1, -1]) { k.cyl('cloth', '#27418c', [s * x, y + u * .044, (f + b) / 2], .11, .11, .008, { seg: 22 }); star(k, '#fbf8ee', [s * x, y + u * .047, (f + b) / 2], .103, { r: [u * -PI / 2, 0, 0] }); } k.cyl('cloth', '#27418c', [s * .172, .02, -.7 + .02], .075, .075, .012, { r: [0, 0, PI / 2], seg: 20 }); star(k, '#fbf8ee', [s * .181, .02, -.68], .07, { r: [0, s * PI / 2, 0] }); }
  }
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-1.2, .02], [-1.24, .5], [-1.04, .52], [-.86, .3], [-.5, .14]].map(q => new THREE.Vector2(...q))), { depth: .03, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }); k.add('glaze', fin, top, { p: [.015, 0, 0], r: [0, -PI / 2, 0] }); return { k, props: [-.52, .52].map(x => { const [f, , y] = at(.52); return [x, y, f + .3, .25]; }), span: 1.7 };
}
function tante() { // the German one: corrugated iron, a square body and a third engine in the nose
  const k = new Kit(), top = '#7b8891', belly = '#b3c0c9', at = x => { const t = (x - .1) / 1.6; return [.34 - .14 * t, -.24 + .16 * t, -.12 + .2 * t]; }; k.box('glaze', top, [0, 0, -.05], [.36, .4, 1.5], .07); k.box('glaze', belly, [0, -.14, -.05], [.365, .14, 1.45], .05); k.turn('glaze', top, [[0, -1.3], [.06, -1.26], [.2, -.78]], { r: [PI / 2, 0, 0], seg: 20, sharp: true }); for (let i = 0; i < 11; i++) k.box('glaze', '#66727b', [0, 0, -.7 + i * .125], [.372, .412, .018], .008); k.ball('metal', '#9fc0d0', [0, .17, .52], .13, [1.05, .75, 1]);
  k.cyl('glaze', top, [0, -.02, .8], .13, .17, .3, { r: [PI / 2, 0, 0], seg: 20 }); k.cyl('glaze', '#e8c03a', [0, -.02, .93], .134, .136, .04, { r: [PI / 2, 0, 0], seg: 20 }); k.ball('metal', '#dfe5ee', [0, -.02, .97], .035); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box('metal', '#4d6a7a', [s * .182, .06, .34 - i * .24], [.01, .09, .1], .003); k.box('cloth', '#1c2024', [-.184, -.02, -.6], [.01, .22, .14], .003);
  for (const s of [-1, 1]) {
    panel(k, top, s, [.1, .34, -.24, -.12], [1.7, .2, -.08, .08], .055); for (let i = 0; i < 8; i++) { const x = .3 + i * .18, [f, b, y] = at(x); k.box('glaze', '#66727b', [s * x, y + .036, (f + b) / 2], [.016, .012, f - b - .03], .003); } panel(k, top, s, [.04, -1.0, -1.24, .08], [.58, -1.04, -1.22, .09], .03); { const x = .72, [f, , y] = at(x); k.cyl('glaze', top, [s * x, y - .02, f + .05], .1, .08, .36, { r: [PI / 2, 0, s * .06], seg: 18 }); k.cyl('glaze', '#e8c03a', [s * x, y - .02, f + .22], .103, .103, .035, { r: [PI / 2, 0, 0], seg: 18 }); k.ball('metal', '#dfe5ee', [s * x, y - .02, f + .25], .03); }
    { const x = 1.22, [f, b, y] = at(x); for (const u of [1, -1]) cross(k, [s * x, y + u * .045, (f + b) / 2], .105, { r: [u * -PI / 2, 0, 0] }); } cross(k, [s * .19, .02, -.42], .08, { r: [0, s * PI / 2, 0] }); k.tube('metal', '#4c5862', [[s * .16, -.15, .3], [s * .36, -.32, .3]], .016, { sides: 5 }); k.ring('cloth', '#26241f', [s * .37, -.36, .3], .06, .026, { r: [0, PI / 2, 0] });
  }
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-1.24, .04], [-1.28, .46], [-1.0, .47], [-.82, .16]].map(q => new THREE.Vector2(...q))), { depth: .03, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }); k.add('glaze', fin, top, { p: [.015, 0, 0], r: [0, -PI / 2, 0] }); const [f, , y] = at(.72); return { k, props: [[0, -.02, 1.0, .27], [-.72, y - .02, f + .28, .22], [.72, y - .02, f + .28, .22]], span: 1.7 };
}
// Who flies what: the first bombs, the second drops parachutes. For a guest the name ends in his side, because the paint differs.
const MODEL = { bomber, stuka, dakota, tante, val: stuka, hawk, li: dakota }, PLANE = {}, FLEET = {};
for (const s of [1, -1]) { const a = ARMY[s], own = !a.paint; FLEET[s] = a.plane.map(m => own ? m : `${m}${s}`); a.plane.forEach((m, i) => { PLANE[FLEET[s][i]] = () => own ? MODEL[m]() : MODEL[m](TEAM[s], a.paint); }); }
export const lifter = side => FLEET[side][1];
function bombShape() { const k = new Kit(); k.turn('glaze', '#4d5338', [[0, -.2], [.03, -.19], [.075, -.06], [.08, .06], [.05, .16], [0, .2]], { r: [PI / 2, 0, 0], seg: 14 }); k.ring('cloth', '#e8c03a', [0, 0, .09], .075, .008, { r: [0, 0, 0] }); for (let i = 0; i < 2; i++) k.box('glaze', '#3c412c', [0, 0, -.2], [i ? .16 : .012, i ? .012 : .16, .1], .004); return k; }

const spotted = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 60; i++) { const a = i * 2.4, r = i < 24 ? 14 + i % 7 * 3 : 30 + i % 11 * 2.6, x = 64 + Math.cos(a) * (i < 24 ? i * .9 : r), y = 64 + Math.sin(a) * (i < 24 ? i * .9 : r), q = g.createRadialGradient(x, y, 0, x, y, i < 24 ? 26 : 9); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); };

export class Air {
  // height(x, z): where the ground is. hit(p, size): somebody may want to jump.
  constructor({ stage, world, sound, table, height, hit }) { Object.assign(this, { c: { stage, world, sound }, stage, world, sound, table, height, hit, planes: [], bombs: [], scars: [], spare: Object.fromEntries(Object.keys(PLANE).map(k => [k, []])), keep: [], wait: 3.5, turn: 0, puff: 0, count: 0 }); this.drop = this.lift(); if (!stage.calm) this.warm(); }
  lift() { return new Drop(this); }
  // Draw one of everything out of sight at the start, so the first raid does not make the game stumble.
  warm() {
    const W = this.world.scene, m = this.bomb(), all = Object.keys(PLANE).map(k => this.make(k)), extra = this.drop.sample(), low = V(0, -30, 0); for (const g of [m, ...extra, ...all]) { g.position.copy(low); g.traverse(o => { o.frustumCulled = false; }); W.add(g); } fireball(this.world, this.stage, low, .1); flash(this.c, low, .1); tracer(this.c, low, V(0, -31, 0)); this.scar(low, .1); this.scars[0].m.frustumCulled = false; let n = 0;
    const done = () => { if (++n < 4) return; this.stage.onFrame.splice(this.stage.onFrame.indexOf(done), 1); W.remove(m, ...extra); for (const g of extra) g.traverse(o => { o.frustumCulled = true; }); for (const g of all) { W.remove(g); g.traverse(o => { o.frustumCulled = true; }); this.spare[g.userData.kind].push(g); } this.scars[0].m.frustumCulled = true; this.scars[0].t = 99; }; this.stage.onFrame.push(done);
  }
  bomb() { const m = new THREE.Mesh((this.shell ||= bombShape().build()).geometry, this.shell.materials); m.castShadow = true; m.scale.setScalar(1.35); return m; }
  get busy() { return this.planes.length > 0 || this.bombs.length > 0; }
  make(kind) {
    const old = this.spare[kind].pop(); if (old) { this.world.scene.add(old); return old; } this.kits ||= {}; const q = this.kits[kind] ||= (() => { const m = PLANE[kind](), b = m.k.build(); return { ...m, ...b }; })(), g = new THREE.Group(), m = new THREE.Mesh(q.geometry, q.materials); m.castShadow = true; g.add(m); g.userData = { kind, props: [] };
    this.blur ||= new THREE.MeshBasicMaterial({ color: '#d9dde0', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false }); this.blade ||= new THREE.MeshStandardMaterial({ color: '#22242a', roughness: .6 }); for (const [x, y, z, r] of q.props) { const p = new THREE.Group(); p.position.set(x, y, z); p.add(new THREE.Mesh(this.disc ||= new THREE.CircleGeometry(1, 24), this.blur)); p.children[0].scale.setScalar(r); const b = new THREE.Mesh(this.stick ||= new THREE.BoxGeometry(2, .11, .03), this.blade); b.scale.set(r, r * 1.6, 1); p.add(b); g.add(p); g.userData.props.push(p); }
    this.world.scene.add(g); return g;
  }
  // Spots in sight of whoever is watching, outside the squares, so nobody seems to be hit and nothing is missed.
  // inner: how near the squares, gap: how far from each other, seen: only what can be seen. The gun pits (keep) are always spared.
  spots(n, far, { inner = 6.9, gap = 1.7, clear = 1.75, seen = false, ok } = {}) {
    const cam = this.stage.camera, v = V(), out = [], back = []; for (let i = 0; i < (seen ? 1400 : 500) && out.length < n; i++) { const x = any(-far, far), z = any(-far, far), m = Math.max(Math.abs(x), Math.abs(z)); if (m < inner || Math.hypot(x, z) > far || this.keep.some(k => Math.hypot(k.x - x, k.z - z) < clear)) continue; const p = V(x, this.height(x, z), z); if ((ok && !ok(p)) || cam.position.distanceTo(p) < 8 || [...out, ...back].some(q => q.distanceTo(p) < gap)) continue; v.copy(p).setY(p.y + .4).project(cam); if (v.z < 1 && Math.abs(v.x) < .9 && v.y > -.82 && v.y < .8) out.push(p); else if (back.length < n) back.push(p); }
    return seen ? out : out.concat(back).slice(0, n);
  }
  raid(kind = ['drop', FLEET[-1][0], 'drop', FLEET[1][0]][this.turn++ % 4], menu = false) {
    if (kind === 'drop') { if (this.drop.launch(undefined, menu)) { this.count++; return; } kind = FLEET[1][0]; }
    this.count++; const az = this.stage.at.az, R = V(Math.cos(az), 0, -Math.sin(az)), F = V(-Math.sin(az), 0, -Math.cos(az)), w = any(-.5, .5), dir = R.clone().multiplyScalar(Math.cos(w)).addScaledVector(F, Math.sin(w)).multiplyScalar(Math.random() < .5 ? 1 : -1), across = V(dir.z, 0, -dir.x), far = menu ? 17 : 10.5;
    if (kind === 'bomber') {
      const H = menu ? 5.6 : 7.4, L = 104, sec = 9.4, mid = F.clone().multiplyScalar(menu ? 9.5 : .4), start = mid.clone().addScaledVector(dir, -48).setY(H), T = 1.3, lead = L / sec * T, team = [[0, 0, 0], [-3.9, -3.1, .5], [3.9, -3.1, -.4]].map(([x, z, y], i) => { const g = this.make('bomber'), o = start.clone().addScaledVector(across, x).addScaledVector(dir, z); o.y += y; const f = { g, t: 0, sec, o, dir, at: u => o.clone().addScaledVector(dir, u * L), drops: [], sway: i * 2.1 }; g.scale.setScalar(1.35); this.planes.push(f); return f; });
      const list = this.spots(8, far); if (Math.random() < .7 || list.length < 4) list.push({ pond: true, x: this.table.userData.pools[Math.random() < .5 ? 0 : 1] }); for (const q of list) { const p = q.pond ? V(q.x, 0, 0) : q, f = team.reduce((a, b) => Math.abs(p.clone().sub(a.o).dot(across)) < Math.abs(p.clone().sub(b.o).dot(across)) ? a : b); f.drops.push({ u: (p.clone().sub(f.o).dot(dir) - lead) / L, p, T, size: any(.75, 1.05), pond: !!q.pond }); }
      if (Math.random() < .4) team[1 + Math.floor(Math.random() * 2)].down = .56; this.sound.play('drone', sec);
    } else {
      const list = this.spots(3, far); list.forEach((p, i) => {
        const g = this.make(kind), s = i % 2 ? -1 : 1, P = (a, b, y) => p.clone().addScaledVector(dir, a).addScaledVector(across, b * s).setY(p.y + y), curve = new THREE.CatmullRomCurve3([P(-46, 6, 14), P(-24, 3, 13.4), P(-11.5, .8, 12.6), P(-6.6, .1, 9.6), P(-2.4, 0, 4.6), P(1.6, 0, 2.9), P(8, -.6, 4.6), P(20, -3, 9), P(50, -9, 19)], false, 'catmullrom', .5), len = curve.getLength(), N = 160; let best = 0, near = 1e9; for (let j = 0; j <= N; j++) { const q = curve.getPointAt(j / N).distanceTo(P(-2.4, 0, 4.6)); if (q < near) { near = q; best = j / N; } }
        g.scale.setScalar(1.5); this.planes.push({ g, t: -i * 1.5, sec: len / 14.5, at: u => curve.getPointAt(clamp(u, 0, 1)), drops: [{ u: best, p, T: .42, size: 1.2 }], dive: s, sway: i, cry: /^(stuka|val)/.test(kind) ? best - .24 : 9 });
      }); if (!/^(stuka|val)/.test(kind)) this.sound.play('drone', 7);
    }
  }
  // One aeroplane for one target: it comes over the enemy's lines and across the board. side: whose gun it is after.
  attack(p, side, then) {
    const kind = FLEET[-side][0], dive = kind !== 'bomber', g = this.make(kind), dir = V(any(-.22, .22), 0, side).normalize(), across = V(dir.z, 0, -dir.x), s = p.x > 0 ? 1 : -1, y = dive ? [14, 13.4, 12.6, 9.6, 4.8, 3.6, 5.2, 9, 19] : [13, 11, 9.4, 8, 6.6, 6, 6.8, 9, 16];
    const P = (a, b, h) => p.clone().addScaledVector(dir, a).addScaledVector(across, b * s).setY(p.y + h), way = [[-46, 6], [-24, 3], [-11.5, .8], [-6.6, .1], [-2.4, 0], [1.6, 0], [8, -.6], [20, -3], [50, -9]], curve = new THREE.CatmullRomCurve3(way.map(([a, b], i) => P(a, b, y[i])), false, 'catmullrom', .5), N = 160, aim = P(-2.4, 0, y[4]); let best = 0, near = 1e9; for (let j = 0; j <= N; j++) { const q = curve.getPointAt(j / N).distanceTo(aim); if (q < near) { near = q; best = j / N; } }
    g.scale.setScalar(dive ? 1.6 : 1.45); this.planes.push({ g, t: 0, sec: curve.getLength() / 14.5, at: u => curve.getPointAt(clamp(u, 0, 1)), drops: [{ u: best, p, T: dive ? .42 : .55, size: 1.1, then }], dive: 1, sway: 0, cry: /^(stuka|val)/.test(kind) ? best - .24 : 9 }); if (!/^(stuka|val)/.test(kind)) this.sound.play('drone', 7); this.wait = Math.max(this.wait, 10); this.count++;
  }
  call() { for (const d of [...this.planes.flatMap(f => f.drops), ...this.bombs.map(b => b.d)]) d.then = null; } // whoever was on his way to a target of the last game has none now
  update(dt, { go, menu }) {
    if (go && !this.busy && !this.drop.busy && (this.wait -= dt) < 0) { this.raid(undefined, menu); this.wait = menu ? any(12, 20) : any(16, 28); } this.drop.update(dt);
    for (const f of this.planes) {
      const g = f.g; f.t += dt; const u = f.t / f.sec; g.visible = u >= 0; if (u < 0) continue; const p = f.at(u), q = f.at(u + .004), old = f.at(u - .012); let bank = Math.sin(f.t * 1.1 + f.sway) * .06;
      if (f.dive) { const a = q.clone().sub(p).setY(0).normalize(), b = p.clone().sub(old).setY(0).normalize(); bank = clamp((a.x * b.z - a.z * b.x) * -14, -.9, .9); if (u > f.cry && !f.cried) { f.cried = true; this.sound.play('siren', 2.3); } } else p.y += Math.sin(f.t * .9 + f.sway) * .12;
      if (f.down && u > f.down) { const s = (u - f.down) * f.sec; p.y -= s * s * .62; q.y -= (s + .1) ** 2 * .62; bank += s * .5; p.addScaledVector(V(f.dir.z, 0, -f.dir.x), s * s * .35); q.addScaledVector(V(f.dir.z, 0, -f.dir.x), (s + .1) ** 2 * .35); this.world.puff(p, { size: .75, alpha: .75, rise: .4, life: 3, color: '#2f2a28', wide: .15 }); if (Math.random() < .6) this.world.burst(p, ['#ffb347', '#ff7a2a'], 2, .4, 1); const y = this.height(p.x, p.z); if (p.y < y + .4) { blast(this.c, p.setY(y), 1.7); f.t = f.sec; } }
      g.position.copy(p); g.lookAt(q); g.rotateZ(bank); for (const r of g.userData.props) r.rotation.z = f.t * 31 + f.sway;
      for (const d of f.drops) if (!d.done && u >= d.u) { d.done = true; const m = this.bomb(); this.world.scene.add(m); this.bombs.push({ m, a: p.clone().setY(p.y - .35), b: d.p, t: 0, T: d.T, size: d.size, pond: d.pond, d }); if (Math.random() < .6) this.sound.play('whistle', d.T); }
      if (f.t >= f.sec) f.gone = true;
    }
    for (const f of this.planes) if (f.gone) { this.world.scene.remove(f.g); this.spare[f.g.userData.kind].push(f.g); } this.planes = this.planes.filter(f => !f.gone);
    for (const b of this.bombs) { b.t += dt; const k = Math.min(1, b.t / b.T), at = t => V(b.a.x + (b.b.x - b.a.x) * t, b.a.y - (b.a.y - b.b.y) * t * t, b.a.z + (b.b.z - b.a.z) * t); b.m.position.copy(at(k)); b.m.lookAt(at(k + .02)); if (k >= 1) { b.gone = true; this.world.scene.remove(b.m); const p = b.b.clone(); if (b.pond) { plume(this.c, p); this.table.userData.ripple(p.x, p.z, this.world.t); } else { blast(this.c, p, b.size); this.scar(p, b.size); } this.hit?.(p, b.pond ? .6 : b.size); b.d.then?.(); } } this.bombs = this.bombs.filter(b => !b.gone);
    // the guns on the ground answer: tracers going up, black puffs around the aeroplanes
    if (this.planes.length && (this.puff -= dt) < 0) { this.puff = any(.1, .26); const f = this.planes[Math.floor(Math.random() * this.planes.length)], u = f.t / f.sec; if (u > .22 && u < .8) { const p = f.at(u + .02).add(V(any(-2.4, 2.4), any(.3, 1.8), any(-2.4, 2.4))), n = 3; for (let i = 0; i < n; i++) this.world.puff(p, { size: .5, alpha: .8, rise: .12, life: 2.6, color: '#2b2829', wide: .2 }); this.world.burst(p, ['#ffd27a', '#ff8a3a'], 5, .35, 1); if (Math.random() < .5) this.sound.play('flak'); const G = this.world.battery, s = G && G[Math.floor(Math.random() * G.length)]; if (s && s.m) tracer(this.c, s.m.position.clone().setY(s.m.position.y + 1.6), p, { speed: 46, long: 1.1, wide: .018 }); } }
    for (const s of this.scars) { s.t += dt; s.m.material.opacity = .62 * clamp((70 - s.t) / 20, 0, 1); }
  }
  // The burnt patch a bomb leaves behind. It fades after a while.
  soil(p, size) { this.scar(p, size, true); return this.scars.pop().m; } // one that stays
  scar(p, size, fresh) {
    let s = !fresh && this.scars.length >= 14 ? this.scars.shift() : null; if (!s) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 10, 10).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ alphaMap: this.soot ||= spotted(), color: '#17110d', roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.userData.flat = m.geometry.attributes.position.array.slice(); m.renderOrder = 1; this.world.scene.add(m); s = { m }; } s.m.material.opacity = .62;
    const a = s.m.geometry.attributes.position, o = s.m.userData.flat, w = 2.4 * size, r = any(0, 6), c = Math.cos(r), n = Math.sin(r); for (let i = 0; i < a.count; i++) { const x = p.x + (o[i * 3] * c - o[i * 3 + 2] * n) * w, z = p.z + (o[i * 3] * n + o[i * 3 + 2] * c) * w; a.setXYZ(i, x, this.height(x, z) + .03, z); } a.needsUpdate = true; s.m.geometry.computeVertexNormals(); s.m.geometry.computeBoundingSphere(); s.t = 0; this.scars.push(s);
  }
}
