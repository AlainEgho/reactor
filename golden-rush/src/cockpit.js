// The view from the driver's seat: dashboard, a wheel that turns with hands on it, live dials and a mirror that shows what is behind.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { CABIN, U, still } from './skin.js';

const DARK = '#26282d', SOFT = '#33363c', SEW = '#7a1712';
function dash(o) {
  const k = new Kit(), w = o.w, y = o.y, z = o.z;
  k.loft('dull', SOFT, [[z - .62, y - .3, y - .02, w * .94], [z - .3, y - .34, y + .035, w * .98], [z - .08, y - .34, y + .03, w], [z, y - .3, y - .02, w]], { sq: 5, sides: 24, smooth: true });
  k.loft('dull', DARK, [[z - .34, y - .02, y + .1, .2], [z - .16, y - .02, y + .145, .235], [z + .02, y - .02, y + .152, .24]], { sq: 3.2, sides: 24, smooth: true, p: [o.x, 0, 0] }); // the hood over the dials
  k.rod('satin', SEW, [-w * .96, y + .004, z - .004], [w * .96, y + .004, z - .004], .003).box('metal', '#8d9297', [0, y - .12, z + .004], [w * 1.7, .012, .012], .004);
  k.box('dull', DARK, [.02, y - .2, z + .02], [.3, .3, .1], .03).box('stone', '#050607', [.02, y - .13, z + .075], [.25, .15, .01], .006); for (const x of [-w * .82, -.2, .25, w * .82]) k.cyl('dull', '#08090a', [x, y - .07, z + .012], .045, .045, .02, { r: [Math.PI / 2, 0, 0], seg: 18 }).cyl('metal', '#6f757a', [x, y - .07, z + .02], .012, .012, .02, { r: [Math.PI / 2, 0, 0], seg: 10 });
  k.box('dull', DARK, [.02, y - .42, z + .55], [.26, .26, 1.1], .04).cyl('metal', '#a9aeb2', [.02, y - .24, z + .42], .012, .014, .14, { seg: 10 }).ball('dull', '#0a0b0c', [.02, y - .15, z + .42], .03);
  k.both(s => { k.rod('dull', DARK, [s * w * .97, y - .02, z - .52], [s * w * .8, o.roof - .02, o.top], .032, { square: true, deep: .045 }).loft('dull', SOFT, [[z - .1, y - .5, y - .03, .035], [z + 1.6, y - .5, y - .03, .035]], { sq: 5, sides: 16, p: [s * w * 1.0, 0, 0] }); });
  if (o.roofed) k.box('dull', DARK, [0, o.roof + .02, o.top + .4], [w * 1.62, .03, .82], .01).box('dull', DARK, [0, o.roof - .01, o.top + .01], [w * 1.6, .03, .05], .012);
  k.rod('dull', DARK, [.0, o.roof - .02, o.top + .02], [0, o.my, o.mz - .02], .008).box('dull', '#0b0c0e', [0, o.my, o.mz - .012], [.29, .078, .02], .009);
  return k.geometry();
}
function wheel() {
  const k = new Kit(), R = .175; k.add('dull', new THREE.TorusGeometry(R, .0165, 12, 44), '#0e0f11'); k.add('satin', new THREE.TorusGeometry(R, .0172, 12, 5, .16), SEW, { r: [0, 0, Math.PI / 2 - .08] });
  k.ball('dull', DARK, [0, 0, -.012], .056, [1, 1, .45]).cyl('metal', '#9aa0a5', [0, 0, .014], .02, .02, .008, { r: [Math.PI / 2, 0, 0], seg: 18 }); for (const a of [Math.PI, 0, -Math.PI / 2]) k.box('metal', '#33373b', [Math.cos(a) * R * .56, Math.sin(a) * R * .56, -.008], [R * .74, .026, .009], .004, { r: [0, 0, a] });
  k.both(s => { // gloves and sleeves
    const a = s > 0 ? .16 : Math.PI - .16, x = Math.cos(a) * R, y = Math.sin(a) * R; k.ball('dull', '#1b1d21', [x, y, .008], .037, [.85, 1.25, .9]); for (let i = 0; i < 4; i++) k.ball('dull', '#24272c', [x - s * .012, y + .032 - i * .021, .032], .0125, [1.9, .85, 1]); k.ball('dull', '#24272c', [x - s * .024, y + .036, .012], .012, [1.9, .8, 1]).box('satin', SEW, [x + s * .004, y, .042], [.03, .012, .004], .002);
    k.tube('dull', '#22262d', [[x + s * .012, y - .03, .02], [x + s * .045, y - .14, .15], [x + s * .06, y - .27, .36]], .034, { sides: 10, len: 12 });
  }); return k.geometry();
}
const SHAPE = { sport: { x: -.36, y: .79, z: -.42, w: .82, roof: 1.27, top: -.3, my: 1.165, mz: -.3, eye: [-.36, 1.02, .34], roofed: true }, cabrio: { x: -.37, y: .93, z: -.42, w: .84, roof: 1.44, top: -.55, my: 1.34, mz: -.5, eye: [-.37, 1.31, .36], roofed: false } };

export class Cockpit {
  constructor() {
    this.group = new THREE.Group(); this.group.visible = false; this.parts = {}; for (const k in SHAPE) { const m = this.parts[k] = new THREE.Mesh(dash(SHAPE[k]), CABIN); m.frustumCulled = false; this.group.add(m); }
    this.wheel = new THREE.Mesh(wheel(), CABIN); this.wheel.frustumCulled = false; this.wheel.rotation.order = 'XYZ'; this.group.add(this.wheel);
    const c = this.canvas = document.createElement('canvas'); c.width = 512; c.height = 256; this.g = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.face = new THREE.Mesh(new THREE.PlaneGeometry(.33, .165), still(new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: true }))); this.group.add(this.face);
    this.rt = new THREE.WebGLRenderTarget(512, 128, { type: THREE.HalfFloatType }); this.eye = new THREE.PerspectiveCamera(17, 3.7, .3, 900); const mg = new THREE.PlaneGeometry(.268, .062); for (let i = 0, u = mg.attributes.uv; i < u.count; i++) u.setX(i, 1 - u.getX(i)); this.mirror = new THREE.Mesh(mg, still(new THREE.MeshBasicMaterial({ map: this.rt.texture, color: '#ffffff', fog: false }))); this.group.add(this.mirror); this.n = 0; this.t = 1;
  }
  place(p, x, z, yaw, rig) {
    const o = this.o = SHAPE[p.kind] || SHAPE.sport; for (const k in this.parts) this.parts[k].visible = SHAPE[k] === o; const g = this.group; g.position.set(x, rig.y, z); g.rotation.set(rig.pitch, -yaw, -rig.roll, 'YXZ'); this.wheel.position.set(o.x, o.y - .035, o.z + .235); this.wheel.rotation.set(-.32, 0, -p.steer * 1.75 + p.slip * 2.2); this.face.position.set(o.x, o.y + .058, o.z + .04); this.face.rotation.x = -.2; this.mirror.position.set(0, o.my, o.mz); this.mirror.rotation.set(0, 0, 0); g.updateMatrixWorld(); return o;
  }
  dials(p, dt) {
    if ((this.t += dt) < .04) return; this.t = 0; const g = this.g, T = Math.PI * 2; g.fillStyle = '#050608'; g.fillRect(0, 0, 512, 256); const dial = (x, r, v, n, red, label) => {
      const a0 = Math.PI * .78, a1 = Math.PI * 2.22; g.lineWidth = 3; g.strokeStyle = '#3a3f46'; g.beginPath(); g.arc(x, 132, r, a0, a1); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 20px "Barlow Condensed"'; for (let i = 0; i <= n; i++) { const q = i / n, a = a0 + (a1 - a0) * q, c = Math.cos(a), s = Math.sin(a); g.strokeStyle = g.fillStyle = q >= red ? '#ff3b2a' : '#e9e6da'; g.beginPath(); g.moveTo(x + c * r, 132 + s * r); g.lineTo(x + c * (r - 12), 132 + s * (r - 12)); g.stroke(); g.fillText(label(i), x + c * (r - 26), 132 + s * (r - 26)); }
      const a = a0 + (a1 - a0) * Math.max(0, Math.min(1, v)); g.strokeStyle = '#ff5a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 132); g.lineTo(x + Math.cos(a) * (r - 14), 132 + Math.sin(a) * (r - 14)); g.stroke(); g.fillStyle = '#15171b'; g.beginPath(); g.arc(x, 132, 15, 0, T); g.fill(); };
    dial(128, 112, p.rpm * .9, 9, .83, i => i); dial(392, 104, p.v * 3.6 / 320, 8, 2, i => i * 40); g.fillStyle = '#ffd9a0'; g.font = 'italic 800 74px "Barlow Condensed"'; g.fillText(p.gear, 256, 120); g.font = '600 26px "Barlow Condensed"'; g.fillStyle = '#e9e6da'; g.fillText(Math.round(p.v * 3.6), 392, 196); g.fillText('x1000', 128, 196); if (p.beam) { g.fillStyle = '#3c8dff'; g.fillText('HIGH', 256, 186); } if (p.boosting) { g.fillStyle = '#ff7a2a'; g.fillText('BOOST', 256, 214); } this.tex.needsUpdate = true; this.face.material.color.setScalar(.45 + .5 * U.uLamp.value);
  }
  // The mirror: a small second picture, looking back from the top of the windscreen. hide: what it can do without.
  look(renderer, scene, p, x, z, yaw, hide) {
    if (this.n++ % 2) return; const e = this.eye, d = p.len / 2 + .1; e.position.set(x - Math.sin(yaw) * d, 1.5, z + Math.cos(yaw) * d); e.up.set(0, 1, 0); e.lookAt(x - Math.sin(yaw) * (d + 20), .75, z + Math.cos(yaw) * (d + 20)); e.updateMatrixWorld(); const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); const on = this.group.visible, sh = renderer.shadowMap.autoUpdate; this.group.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, e); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = sh; this.group.visible = on; hide.forEach((o, i) => { o.visible = was[i]; });
  }
}
