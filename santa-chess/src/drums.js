// Every so often a drum major and five drummer boys march up beside the board, play, and march off again.
import * as THREE from 'three';
import { drummer, FR, UK } from './war-pieces.js';
import { groundAt } from './world.js';

const BEAT = .48, MEN = 6, GAP = .95, IN = 16, SOLO = 12, OUT = 18, CLEAR = 7.4, FAR = 14, WING = 4.8, R = 2, STRIDE = 12.92 / IN;
// Four strokes to a beat; the figure is how hard the stick comes down.
const CADENCE = '9...' + '9.6.' + '9.66' + '9.9.', SHOW = '1122' + '2334' + '4556' + '6789' + '9.66' + '9.66' + '9.6.' + '9999' + '9...' + '9.9.' + '9...' + '....';
const SCORE = CADENCE.repeat(IN / 4) + SHOW + CADENCE.repeat(4) + '9.......', HITS = [[], []], STROKES = [];
[...SCORE].forEach((c, i) => { if (c !== '.') { const h = STROKES.length % 2; STROKES.push({ at: i / 4, v: +c / 9, down: i % 4 === 0 && c === '9' }); HITS[h].push(i / 4); } });

const L1 = FAR - CLEAR - R, ARC = Math.PI * R / 2, MID = 2 * (WING - R), LONG = 2 * L1 + 2 * ARC + MID;
// The way they take, seen from the side they come up on: straight in, along the board, and out again. n: outwards, d: along.
export function way(s) {
  if (s < L1) return { n: FAR - s, d: -WING, a: 0 };
  if ((s -= L1) < ARC) { const q = s / R; return { n: CLEAR + R - Math.sin(q) * R, d: -WING + R - Math.cos(q) * R, a: q }; }
  if ((s -= ARC) < MID) return { n: CLEAR, d: -WING + R + s, a: Math.PI / 2 };
  if ((s -= MID) < ARC) { const q = s / R; return { n: CLEAR + R - Math.cos(q) * R, d: WING - R + Math.sin(q) * R, a: Math.PI / 2 + q }; }
  return { n: CLEAR + R + s - ARC, d: WING, a: Math.PI };
}
export const LONGWAY = LONG, soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

export class Drums {
  constructor(scene) { this.scene = scene; this.corps = {}; this.wait = 16; this.on = null; }
  troop(side) {
    if (this.corps[side]) return this.corps[side];
    const c = side > 0 ? FR : UK, g = new THREE.Group(), kinds = [true, false].map(lead => { const k = drummer(c, lead); return k.rig(); }); g.visible = false;
    g.userData.men = Array.from({ length: MEN }, (_, i) => {
      const { body, limbs } = kinds[i ? 1 : 0], m = new THREE.Mesh(body.geometry, body.materials); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; m.userData.limbs = {};
      for (const l of limbs) { const x = new THREE.Mesh(l.geometry, l.materials); x.position.set(...l.p); x.castShadow = true; m.add(x); m.userData.limbs[l.tag] = x; }
      g.add(m); return m;
    });
    this.scene.add(g); return this.corps[side] = g;
  }
  // eye: where the player looks from, so the drummers come up on a side that is on the screen.
  start(side, eye) {
    if (this.on) return; const { az, tall } = eye, x = tall ? Math.sin(az) : -Math.cos(az), z = tall ? Math.cos(az) : Math.sin(az), n = Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)];
    this.on = { t: 0, side, n, d: n[0] ? [0, -side] : [side, 0], next: 0, said: 0 }; this.troop(side).visible = true;
  }
  update(dt, ready, eye, hit, order) {
    if (!this.on) { if (ready && (this.wait -= dt) < 0) { this.wait = 38 + Math.random() * 20; this.start(Math.random() < .5 ? 1 : -1, eye()); } return; }
    const e = this.on, g = this.troop(e.side), b = (e.t += dt) / BEAT, moving = b < IN || b >= IN + SOLO, march = b < IN ? b : Math.max(IN, b - SOLO), halt = soft(b - IN) * (1 - soft(b - IN - SOLO + 1));
    const near = Math.min(1, .35 + .65 * Math.min(b / 9, (IN + SOLO + OUT - b) / 9));
    while (e.next < STROKES.length && STROKES[e.next].at <= b) { const s = STROKES[e.next++]; hit(s.v * near, s.down); }
    // The rank on the board presents arms for the solo, then keeps time as the drummers leave.
    if (e.said < 1 && b >= IN) { e.said = 1; order('present', e.side); } if (e.said < 2 && b >= IN + SOLO) { e.said = 2; order('march', e.side); }
    const k = 1 - Math.exp(-dt * 30), step = Math.sin(b * Math.PI);
    g.userData.men.forEach((m, i) => {
      const s = march * STRIDE - i * GAP; m.visible = s > 0 && s < LONG; if (!m.visible) return;
      const p = way(s), x = e.n[0] * p.n + e.d[0] * p.d, z = e.n[1] * p.n + e.d[1] * p.d, inA = Math.atan2(-e.n[0], -e.n[1]), alongA = Math.atan2(e.d[0], e.d[1]), turn = Math.atan2(Math.sin(alongA - inA), Math.cos(alongA - inA)) / (Math.PI / 2);
      m.position.set(x, groundAt(x, z) - .02 + (moving ? Math.abs(step) * .035 : 0), z); m.rotation.set(0, inA + turn * p.a * (1 - halt), moving ? step * .025 : 0); m.scale.setScalar(1.08 * soft(s * 1.2) * soft((LONG - s) * 1.2) || .001);
      const l = m.userData.limbs, go = (q, v) => { q.rotation.x += (v - q.rotation.x) * k; }, stride = moving ? step * .55 : 0; go(l.legL, -stride); go(l.legR, stride);
      l.head.rotation.y = moving ? 0 : Math.sin(b * .8 + i) * .12;
      if (!i) { // the mace goes up and down upright in his hand, in time, and stays high for the last strokes
        go(l.staff, moving ? -.15 - Math.max(0, Math.cos(b * Math.PI)) * .75 : b > IN + 7 ? -1.9 : -.75 - Math.max(0, Math.cos(b * Math.PI)) * .5); go(l.armL, moving ? step * .5 : 0);
        const q = l.staff.rotation.x, dy = -.215, dz = .2; l.mace.position.set(.24, .775 + dy * Math.cos(q) - dz * Math.sin(q), dy * Math.sin(q) + dz * Math.cos(q)); l.mace.rotation.x = -.06; return;
      }
      // Each stick is up just before its stroke and down on the drum exactly on it.
      ['armL', 'armR'].forEach((a, h) => { const H = HITS[h], j = H.findIndex(q => q >= b), next = j < 0 ? b + 9 : H[j], last = j < 0 ? H[H.length - 1] : j ? H[j - 1] : b - 9; l[a].rotation.x = -Math.min(1, (next - b) * 3.4, .18 + (b - last) * 2.2 * (next - b < 1.5 ? 1 : 0), (b - last) * 3.4) * .62; });
    });
    if (b > IN + SOLO + OUT) { g.visible = false; this.on = null; }
  }
}
