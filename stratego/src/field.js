// The field itself, without the table: a low rise of mud and trampled grass that runs out into the land around it.
// The squares are only scratched into the ground.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { canvasTexture, towns, craters } from './board.js';
import { WW2, CLANS, NILE, MARS, OWN, of } from './era.js';
import * as SCO from './scotland.js';
import * as EGY from './egypt.js';
import * as MAR from './mars.js';
import { litter97 } from './litter97.js';
import { litter30 } from './litter30.js';
import { litter21 } from './litter21.js';
import { litter44 } from './world44.js';
import { noise, groundAt, landColour } from './world.js';
import { contours, POOLS } from './hills.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import * as EUR from './europe.js';
const { trace } = EUR, { LAND, LAKES, RIVERS, RANGES } = of({ 1297: SCO, 30: EGY, 2150: MAR }) || EUR;

const SPAN = 10.24, TAU = Math.PI * 2, smooth = THREE.MathUtils.smoothstep;
const PIT = [[-3.1, -.75, .42], [3.55, .7, .36], [.25, .3, .5], [-4.35, 1.05, .3], [4.5, -2.1, .3], [-1.45, 3.1, .3], [1.6, -3.4, .34], [-3.6, -3.7, .28], [3.2, 4.1, .3]];

// Two pictures drawn in step: the colour of the ground, and its height for the light to catch.
function earth() {
  const S = innerWidth * devicePixelRatio < 1100 ? 1536 : 2560, H = S / 2, U = S / SPAN, hgt = document.createElement('canvas'); hgt.width = hgt.height = H; const h = hgt.getContext('2d'); h.scale(.5, .5); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  const X = v => (v + SPAN / 2) * U, tone = (v, a) => `rgba(${v},${v},${v},${a})`;
  const map = canvasTexture(S, g => {
    const both = f => { f(g, false); f(h, true); }; g.lineCap = h.lineCap = g.lineJoin = h.lineJoin = 'round';
    // broad patches first: churned mud, dry clay, and what is left of the grass
    const n = 320, low = document.createElement('canvas'), mask = document.createElement('canvas'); low.width = low.height = mask.width = mask.height = n; const lx = low.getContext('2d'), mx = mask.getContext('2d'), a = lx.createImageData(n, n), b = mx.createImageData(n, n), P = (WW2 ? ['#5d4531', '#73573b', '#5f5434', '#3a2b1f'] : CLANS ? ['#6f6040', '#94875a', '#667a38', '#42382a'] : NILE ? ['#b98f58', '#d8b57c', '#8f9a4e', '#7a5a38'] : MARS ? ['#a85a3c', '#cf8558', '#7d4450', '#5e2c22'] : ['#7d6243', '#a08357', '#747a3c', '#4b3b29']).map(c => { const q = new THREE.Color(c).convertLinearToSRGB(); return [q.r * 255, q.g * 255, q.b * 255]; });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + .5) / n * SPAN - SPAN / 2, z = (j + .5) / n * SPAN - SPAN / 2, f = noise(x * 1.3 + 50, z * 1.3) * .6 + noise(x * 3.7, z * 3.7 + 20) * .4, clay = smooth(noise(x * .8 + 11, z * .8 + 3), .5, .85), green = smooth(noise(x * .62 + 31, z * .62 + 7) * .65 + noise(x * 2.4, z * 2.4) * .35, .46, .72) * (WW2 ? .3 : CLANS ? 1 : NILE ? .34 : MARS ? .5 : .85), wet = smooth(f, .55, .9) * .55, o = (j * n + i) * 4;
      for (let c = 0; c < 3; c++) { let v = P[0][c]; v += (P[1][c] - v) * clay; v += (P[2][c] - v) * green; v += (P[3][c] - v) * wet; a.data[o + c] = v; } a.data[o + 3] = 255;
      const e = SPAN / 2 - Math.max(Math.abs(x), Math.abs(z)); b.data[o + 3] = 255 * smooth(e + (noise(x * 2.2 + 5, z * 2.2) - .5) * .34, .06, .42);
    }
    lx.putImageData(a, 0, 0); mx.putImageData(b, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(low, 0, 0, S, S);
    for (let i = 0; i < 5200; i++) { const x = rand(0, S), y = rand(0, S), r = rand(.008, .07) * U, up = rand() < .5, w = rand(0, 3); both((c, bump) => { c.fillStyle = bump ? tone(up ? 190 : 60, .3) : up ? 'rgba(196,164,112,.17)' : 'rgba(36,24,14,.2)'; c.beginPath(); c.ellipse(x, y, r, r * rand(.5, .8), w, 0, 7); c.fill(); }); }
    // Europe, in shades of the earth itself: damp slate for the sea, dry clay for the land, and the coast as a low step that catches the light
    { const sea = document.createElement('canvas'); sea.width = sea.height = H; const s = sea.getContext('2d'); s.scale(.5, .5); s.lineJoin = 'round'; s.fillStyle = 'rgb(26,44,58)'; s.fillRect(0, 0, S, S); s.globalCompositeOperation = 'destination-out'; trace(s, LAND, X); s.fill(); s.globalCompositeOperation = 'source-over'; trace(s, LAKES, X); s.fill();
      g.save(); trace(g, LAND, X); g.clip(); g.fillStyle = 'rgba(206,172,112,.07)'; g.fillRect(0, 0, S, S); for (const [w, a] of [[.5, .035], [.26, .05], [.1, .10]]) { g.strokeStyle = `rgba(250,216,150,${a})`; g.lineWidth = w * U; trace(g, LAND, X); g.stroke(); }
      // the mountains: little peaks, one flank in the light
      for (const r of RANGES) for (let i = 0; i < r.length - 1; i++) { const [a, b] = [r[i], r[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .085); for (let k = 0; k < n; k++) { const x = X(a[0] + (b[0] - a[0]) * k / n + rand(-.07, .07)), y = X(a[1] + (b[1] - a[1]) * k / n + rand(-.06, .06)), q = rand(.05, .1) * U; for (const [e, style, v] of [[-1, 'rgba(24,15,9,.42)', 60], [1, 'rgba(232,200,146,.34)', 225]]) for (const [c, col] of [[g, style], [h, tone(v, .6)]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + e * q * .95, y + q * .65); c.lineTo(x + e * q * .1, y + q * .4); c.closePath(); c.fill(); } } } g.restore();
      g.globalAlpha = .56; g.drawImage(sea, 0, 0, S, S); g.globalAlpha = 1; g.save(); g.beginPath(); g.rect(0, 0, S, S); for (const r of LAND) { r.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), X(z))); g.closePath(); } g.clip('evenodd'); for (const [w, a] of [[.42, .06], [.26, .08], [.1, .12]]) { g.strokeStyle = `rgba(132,170,186,${a})`; g.lineWidth = w * U; trace(g, LAND, X); g.stroke(); } g.restore();
      g.strokeStyle = 'rgba(40,62,76,.55)'; g.lineWidth = .028 * U; trace(g, RIVERS, X, false); g.stroke(); g.strokeStyle = 'rgba(18,12,8,.62)'; g.lineWidth = .026 * U; trace(g, [...LAND, ...LAKES], X); g.stroke();
      h.fillStyle = tone(176, .8); trace(h, LAND, X); h.fill(); h.strokeStyle = tone(96, .5); h.lineWidth = .03 * U; trace(h, RIVERS, X, false); h.stroke(); if (MARS) { craters(g, X, U, 'rgba(40,14,10,', 'rgba(255,196,150,'); craters(h, X, U, 'rgba(30,30,30,', 'rgba(235,235,235,'); } if (OWN) towns(g, X, U, 'rgba(24,14,8,', true); }
    // the guns were dragged through here: pairs of ruts
    for (const pts of [[[-5.3, -2.7], [-1.5, -1.9], [.2, .1], [.6, 5.3]], [[5.3, -3.4], [3.2, -.9], [.1, .4], [-5.3, 2.6]], [[4.0, -5.3], [4.3, -1], [3.9, 2], [5.3, 4.4]]]) for (const off of [-.17, .17]) {
      const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), line = Array.from({ length: 90 }, (_, i) => { const p = c.getPoint(i / 89), t = c.getTangent(i / 89); return [X(p.x - t.z * off + (noise(i * .4, off * 9) - .5) * .03), X(p.z + t.x * off)]; });
      const draw = (q, w, style, dx = 0) => { q.strokeStyle = style; q.lineWidth = w * U; q.beginPath(); line.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x + dx, y + dx)); q.stroke(); };
      draw(g, .1, 'rgba(168,136,90,.22)', U * .02); draw(g, .065, 'rgba(38,25,15,.42)'); draw(g, .03, 'rgba(24,15,9,.3)'); draw(h, .11, tone(205, .5)); draw(h, .06, tone(20, .75));
    }
    // boots and hooves
    for (let i = 0; i < 46; i++) { let x = rand(-5, 5), z = rand(-5, 5), w = rand(0, TAU); const hoof = i % 3 === 0; for (let k = 0; k < 9; k++) { w += rand(-.16, .16); x += Math.sin(w) * .2; z -= Math.cos(w) * .2; const s = k % 2 ? 1 : -1, px = X(x + Math.cos(w) * .055 * s), py = X(z + Math.sin(w) * .055 * s); both((c, bump) => { c.save(); c.translate(px, py); c.rotate(w); c.fillStyle = c.strokeStyle = bump ? tone(25, .6) : 'rgba(34,22,13,.32)'; if (hoof) { c.lineWidth = .02 * U; c.beginPath(); c.arc(0, 0, .036 * U, 2.6, 6.8); c.stroke(); } else { c.beginPath(); c.ellipse(0, -.03 * U, .026 * U, .042 * U, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, .042 * U, .021 * U, .02 * U, 0, 0, 7); c.fill(); } c.restore(); }); } }
    // where the shells came down: a dark bowl, a bright lip on the sunny side, earth thrown out all round
    for (const [x, z, r] of OWN ? [] : PIT) {
      const cx = X(x), cy = X(z), R = r * U; for (let i = 0; i < 70; i++) { const w = rand(0, TAU), d = R * rand(.8, 1.9), q = rand(.01, .045) * U; both((c, bump) => { c.fillStyle = bump ? tone(215, .5) : i % 3 ? 'rgba(48,33,20,.4)' : 'rgba(170,138,92,.35)'; c.beginPath(); c.ellipse(cx + Math.cos(w) * d, cy + Math.sin(w) * d, q * 1.5, q * .7, w, 0, 7); c.fill(); }); }
      const q = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.25); q.addColorStop(0, 'rgba(24,16,11,.68)'); q.addColorStop(.45, 'rgba(34,23,15,.55)'); q.addColorStop(.68, 'rgba(62,44,28,.3)'); q.addColorStop(.8, 'rgba(176,144,98,.34)'); q.addColorStop(1, 'rgba(120,94,62,0)'); g.fillStyle = q; g.fillRect(cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6);
      const p = h.createRadialGradient(cx, cy, 0, cx, cy, R * 1.25); p.addColorStop(0, tone(0, .95)); p.addColorStop(.5, tone(30, .8)); p.addColorStop(.76, tone(240, .8)); p.addColorStop(1, tone(128, 0)); h.fillStyle = p; h.fillRect(cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6);
    }
    // blades of grass and broken straw, thicker where it is green
    for (let i = 0; i < 15000; i++) { const x = rand(-5.1, 5.1), z = rand(-5.1, 5.1), green = noise(x * .62 + 31, z * .62 + 7) * .65 + noise(x * 2.4, z * 2.4) * .35; if (WW2 || MARS ? i % 9 : NILE ? green < .52 && i % 14 : green < (CLANS ? .3 : .4) && i % 6) continue; const w = rand(0, TAU), l = rand(.03, .11) * U, px = X(x), py = X(z), lift = rand(); g.strokeStyle = WW2 || MARS ? `rgba(${lift < .5 ? '30,20,12' : '150,122,80'},${.18 + lift * .16})` : green < .4 ? `rgba(206,176,112,${.2 + lift * .3})` : lift < .35 ? 'rgba(44,52,20,.45)' : lift < .75 ? 'rgba(124,136,62,.5)' : 'rgba(178,172,92,.42)'; g.lineWidth = rand(.006, .013) * U; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(w) * l * .5, py + Math.sin(w) * l * .3, px + Math.cos(w) * l, py + Math.sin(w) * l); g.stroke(); if (i % 3 === 0) { h.strokeStyle = tone(lift < .4 ? 70 : 200, .5); h.lineWidth = .014 * U; h.beginPath(); h.moveTo(px, py); h.lineTo(px + Math.cos(w) * l, py + Math.sin(w) * l); h.stroke(); } }
    // the squares: one thin scratch with a crumb of light along it, just enough to count by
    for (let i = 0; i <= 10; i++) for (const up of [0, 1]) { const line = (c, d, w, style) => { c.strokeStyle = style; c.lineWidth = w * U; c.beginPath(); for (let k = 0; k <= 100; k++) { const v = k / 10 - 5, q = i - 5 + (noise(v * 1.6 + i * 7, up * 30 + i) - .5) * .035 + d, x = X(up ? q : v), y = X(up ? v : q); c[k ? 'lineTo' : 'moveTo'](x, y); } c.stroke(); }; line(g, .017, .016, 'rgba(236,206,150,.15)'); line(g, 0, .02, 'rgba(22,13,7,.34)'); line(h, 0, .03, tone(60, .4)); }
    g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0, S, S); g.globalCompositeOperation = 'source-over';
  });
  const bump = new THREE.CanvasTexture(hgt); bump.anisotropy = 4; return { map, bump };
}

// The rise the board lies on. It is flat under the squares and meets the old ground a little way out.
function rise(world) {
  const N = 176, W = 17.6, geo = new THREE.PlaneGeometry(W, W, N, N).rotateX(-Math.PI / 2), a = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(a.count * 3), c = new THREE.Color();
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i), R = (Math.abs(x) ** 5 + Math.abs(z) ** 5) ** .2, k = smooth(R, 6.05, 8.5), top = Math.max(Math.abs(x), Math.abs(z)) < 4.5 ? -.16 : -.008 + (noise(x * 1.7, z * 1.7) - .5) * .12 * smooth(R, 5.95, 6.8);
    a.setY(i, top + (groundAt(x, z) - .05 - top) * k); landColour(c, x, z); col.set([c.r, c.g, c.b], i * 3); uv.setXY(i, x / 9, z / 9);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, contours(new THREE.MeshStandardMaterial({ vertexColors: true, map: world.soil, roughness: .92 }))); m.receiveShadow = true; world.soaks.push(m.material); return m;
}
export const heightAt = (x, z) => { const R = (Math.abs(x) ** 5 + Math.abs(z) ** 5) ** .2, top = -.008 + (noise(x * 1.7, z * 1.7) - .5) * .12 * smooth(R, 5.95, 6.8); return top + (groundAt(x, z) - .05 - top) * smooth(R, 6.05, 8.5); };

// What the last charge left lying about, all of it outside the squares.
function litter() {
  const k = new Kit(); k.coarse = .1;
  const wheel = (x, z, r, tilt, turn) => { const y = heightAt(x, z), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0))), e = new THREE.Euler().setFromQuaternion(q), at = (u, v) => { const p = new THREE.Vector3(Math.cos(u) * v, 0, Math.sin(u) * v).applyQuaternion(q); return [x + p.x, y + .07 + Math.sin(Math.abs(tilt)) * r * .7 + p.y, z + p.z]; }; k.add('cloth', new THREE.TorusGeometry(r, .045, 8, 34, 5.5).rotateX(Math.PI / 2), '#6d4a2d', { p: at(0, 0), r: [e.x, e.y, e.z] }); for (let i = 0; i < 9; i++) if (i !== 7) k.tube('cloth', '#7d5735', [at(i * .698, .05), at(i * .698, r)], .022, { sides: 5 }); k.add('cloth', new THREE.CylinderGeometry(.085, .085, .17, 12), '#4d331f', { p: at(0, 0), r: [e.x, e.y, e.z] }); };
  wheel(-7.0, 1.2, .55, .22, .5); wheel(7.05, -1.9, .5, -.3, 2);
  const musket = (x, z, t) => { const y = heightAt(x, z) + .035, c = Math.cos(t), s = Math.sin(t), at = u => [x + c * u, y, z + s * u]; k.tube('cloth', '#6b4528', [at(-.5), at(-.34), at(.2)], .028, { sides: 6, taper: .7 }); k.tube('metal', '#aab0ba', [at(-.2), at(.52)], .015, { sides: 6 }); k.tube('metal', '#dfe5ee', [at(.52), at(.78)], .012, { sides: 4, taper: .1 }); };
  musket(-6.5, -2.3, 1.1); musket(6.55, 2.7, 1.9); musket(6.9, 3.1, 2.4); musket(-6.7, 4.0, .4); musket(2.6, -6.75, .2);
  const shako = (x, z, col, plume, t) => { const y = heightAt(x, z) + .11, r = [Math.PI / 2 - .15, 0, t]; k.cyl('cloth', '#1d1c22', [x, y, z], .125, .11, .22, { r, seg: 16 }); k.ring('cloth', col, [x, y, z], .118, .014, { r: [-.15, 0, t] }); k.lumps('cloth', plume, [[x + .2, y - .06, z + .06, .045, [1.7, .8, 1]]]); };
  shako(-6.35, -.3, '#c3212d', '#d8232f', .6); shako(6.4, .5, '#f4efe2', '#f6f4ee', -.8); shako(-3.1, -6.6, '#f4efe2', '#f6f4ee', 1.4);
  { const x = 6.75, z = 5.0, y = heightAt(x, z); k.cyl('glaze', '#2f62cc', [x, y + .2, z], .23, .23, .34, { r: [1.35, 0, .5], seg: 22 }); for (const s of [-1, 1]) { const v = new THREE.Vector3(0, s * .17, 0).applyEuler(new THREE.Euler(1.35, 0, .5)); k.cyl('cloth', '#f4efe2', [x + v.x, y + .2 + v.y, z + v.z], .243, .243, .05, { r: [1.35, 0, .5], seg: 22 }); } }
  for (const [x, z] of [[-6.6, 2.9], [-6.38, 3.02], [-6.52, 3.2], [6.3, -4.1], [6.55, -4.25], [-5.9, -5.4], [4.6, -6.5]]) k.ball('glaze', '#24262d', [x, heightAt(x, z) + .07, z], .095);
  for (let i = 0; i < 90; i++) { const a = rand(0, TAU), r = rand(5.5, 8), m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), x = Math.cos(a) * r / m, z = Math.sin(a) * r / m, q = rand(.03, .1); k.lumps('cloth', ['#8f8678', '#6f675b', '#5a4733'][i % 3], [[x, heightAt(x, z) + q * .2, z, q, [1.3, .7, 1]]]); }
  return k.mesh();
}
// Is this spot in a pond, or on its bank?
const soggy = (x, z, r) => Math.abs(z) < r && Math.min(Math.abs(x - POOLS.value.x), Math.abs(x - POOLS.value.y)) < r;
function pebbles() {
  const k = new Kit(); k.coarse = .1;
  for (let i = 0; i < 70; i++) { const x = Math.round(rand(-5, 5)) + rand(-.09, .09), z = Math.round(rand(-5, 5)) + rand(-.09, .09), q = rand(.018, .042); if (soggy(x, z, 1.1)) continue; k.lumps('cloth', MARS ? i % 2 ? '#b8623c' : '#6b2f24' : i % 2 ? '#8f8678' : '#6a5a46', [[x, q * .25, z, q, [1.2, .8, 1]]]); }
  return k.mesh();
}
function tufts() { // small ones on the corners of the squares, where nobody stands; taller ones outside
  const k = new Kit(); for (let i = 0; i < 6; i++) k.add('cloth', new THREE.ConeGeometry(.013, .2, 3).translate(0, .09, 0), MARS ? i % 3 ? '#8a3f7a' : '#c9583f' : i % 3 ? '#8f9a48' : '#bda75c', { p: [Math.cos(i * 1.05) * .035, 0, Math.sin(i * 1.05) * .035], r: [Math.sin(i * 1.05) * .45, 0, -Math.cos(i * 1.05) * .45] });
  const list = []; for (let i = 0; i < (WW2 || MARS ? 40 : NILE ? 130 : 260); i++) { const x = Math.round(rand(-5, 5)) + rand(-.13, .13), z = Math.round(rand(-5, 5)) + rand(-.13, .13); if (soggy(x, z, 1.15) || noise(x * .62 + 31, z * .62 + 7) < (CLANS ? .36 : .42)) continue; list.push([x, 0, z, rand(.45, .85)]); }
  for (let i = 0; i < 1500 && list.length < (MARS ? 260 : 900); i++) { const x = rand(-8, 8), z = rand(-8, 8), m = Math.max(Math.abs(x), Math.abs(z)); if (m < 5.2 || noise(x * .8 + 20, z * .8) < .36 || (m < 5.95 && rand() < .75)) continue; list.push([x, heightAt(x, z) - .02, z, m < 5.95 ? rand(.6, .9) : rand(1.1, 2.4)]); }
  const { geometry, materials } = k.build(), m = new THREE.InstancedMesh(geometry, materials, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); list.forEach(([x, y, z, s], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, rand(0, 6)), new THREE.Vector3(s, s, s)))); m.receiveShadow = true; m.frustumCulled = false; return m;
}
function pools(world) { // rain standing in the shell holes, holding the sky
  const pos = [], uv = [], idx = []; PIT.slice(0, 5).filter(([x, z]) => !soggy(x, z, 1.05)).forEach(([x, z, r], i) => { const o = i * 4, w = r * .92, d = r * .74; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + u * w, .003, z + v * d); uv.push(u, v); } idx.push(o, o + 2, o + 1, o, o + 3, o + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, world.wet); m.renderOrder = 1; return m;
}

// sheet: the ground plan of the squares, with holes where the ponds are. It can be laid again when the ponds have moved.
export function makeField(world, sheet) {
  const g = new THREE.Group(), { map, bump } = earth(), top = new THREE.Mesh(new THREE.BufferGeometry(), contours(new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: .93, transparent: true }))); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; world.soaks.push(top.material); g.add(rise(world), top, WW2 ? litter44(heightAt) : CLANS ? litter97(heightAt) : NILE ? litter30(heightAt) : MARS ? litter21(heightAt) : litter()); let loose = [];
  g.userData.lay = geo => { top.geometry.dispose(); top.geometry = new TessellateModifier(.2, 14).modify(geo); for (const m of loose) { g.remove(m); m.traverse(q => q.geometry?.dispose()); } loose = [tufts(), ...(NILE || MARS ? [] : [pools(world)]), ...(WW2 ? [] : [pebbles()])]; g.add(...loose); };
  g.userData.lay(sheet); return g;
}
