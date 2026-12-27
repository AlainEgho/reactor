// The field of Waterloo near sunset: two armies drawn up, guns on the flanks, a farm on fire. And the general's map that the game is played on.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, rand } from './kit.js';
import { World, groundAt, noise } from './world.js';
import { canvasTexture, crumb } from './board.js';
import { Drums } from './drums.js';
import { FR, UK, rider, cannon, flag, tricolour, union } from './war-pieces.js';

const UP = new THREE.Vector3(0, 1, 0), FLASH = ['#fff2c0', '#ffb347', '#ff7a2a'];

function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      varying vec3 d; uniform float t;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 sun = normalize(vec3(-.62, .13, -.77)); float q = max(dot(v, sun), 0.), side = pow(q, 3.);
        vec3 c = mix(mix(vec3(.22,.17,.17), vec3(.86,.36,.12), side), vec3(.10,.13,.20), smoothstep(0., .34, y));
        c = mix(c, vec3(.045,.060,.115), smoothstep(.25, .9, y));
        // low storm clouds, lit from below where the sun breaks through
        vec2 g = v.xz / (y + .16); float cl = fbm(g * 1.15 + vec2(t*.012, 0.)), thick = smoothstep(.42, .74, cl), rim = smoothstep(.40,.52,cl) * (1. - smoothstep(.52,.70,cl));
        c = mix(c, vec3(.085,.085,.115) + side * vec3(.12,.05,.02), thick * .85 * smoothstep(.02,.16,y));
        c += rim * (side * vec3(.75,.34,.12) + vec3(.03,.03,.045)) * smoothstep(.02,.14,y);
        c += vec3(1.,.62,.25) * (smoothstep(.9975,.9986,q) * 1.6 * (1. - thick * .7) + pow(q, 180.) * .55 + pow(q, 14.) * .16);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}

// ---------- Scenery ----------
function oak() {
  const k = new Kit(); k.cyl('cloth', '#3f2d20', [0, .55, 0], .11, .2, 1.3, { seg: 8 });
  for (const [x, y, z, r] of [[0, 1.75, 0, .78], [.55, 1.45, .2, .5], [-.5, 1.5, -.2, .55], [.1, 1.45, -.55, .48], [-.15, 1.4, .55, .46], [.2, 2.3, .1, .5]]) {
    const g = new THREE.IcosahedronGeometry(r, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const q = .86 + noise(a.getX(i) * 6 + x * 9, a.getZ(i) * 6 + a.getY(i) * 5) * .3; a.setXYZ(i, a.getX(i) * q, a.getY(i) * q, a.getZ(i) * q); }
    k.add('cloth', g, '#4b5a2c', { p: [x, y, z], paint: (X, Y, Z, c) => c.offsetHSL(noise(X * 5, Z * 5) * .04 - .02, 0, Y / r * .06) });
  }
  return k;
}
function poplar() {
  const k = new Kit(); k.cyl('cloth', '#4a3525', [0, .3, 0], .07, .12, .8, { seg: 7 });
  const g = new THREE.SphereGeometry(.5, 14, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const q = .85 + noise(a.getX(i) * 9, a.getZ(i) * 9 + a.getY(i) * 8) * .3; a.setXYZ(i, a.getX(i) * q, a.getY(i) * 4.2, a.getZ(i) * q); }
  k.add('cloth', g, '#46582f', { p: [0, 2.6, 0], paint: (X, Y, Z, c) => c.offsetHSL(0, 0, Y * .02 + noise(X * 7, Y * 3) * .05 - .03) }); return k;
}
// La Haye Sainte: whitewashed walls, red tiles, a big gate, and part of the roof gone.
function farm() {
  const k = new Kit(), wall = '#d9cfbb', tile = '#9a4a33', dark = '#1a1412';
  const house = (x, z, w, d, h, ry, burnt) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (a, y, b) => [x + a * c + b * s, y, z - a * s + b * c], r = [0, ry, 0];
    k.box('cloth', wall, at(0, h / 2, 0), [w, h, d], .03, { r }); k.box('cloth', '#8d8372', at(0, .15, 0), [w + .08, .3, d + .08], .02, { r });
    const g = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, d * .52]].map(q => new THREE.Vector2(...q))), end = new THREE.ExtrudeGeometry(g, { depth: .08, bevelEnabled: false });
    for (const q of [-w / 2, w / 2 - .08]) k.add('cloth', end, wall, { p: at(q, h, 0), r: [0, ry + Math.PI / 2, 0] });
    const slope = Math.hypot(d / 2, d * .52) + .22, tilt = Math.atan2(d * .52, d / 2), rows = 7, cols = Math.round(w * 1.6);
    for (const f of [-1, 1]) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      if (burnt && f > 0 && Math.hypot(j / cols - .62, (i - 3.5) / 9) < .2 + rand(-.03, .04)) continue;
      const u = (i + .5) / rows * slope, a = (j + .5) / cols * (w + .3) - (w + .3) / 2;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(f * tilt, 0, 0))), e = new THREE.Euler().setFromQuaternion(q);
      k.add('cloth', new THREE.BoxGeometry((w + .3) / cols * .97, .07, slope / rows * 1.12), ['#9a4a33', '#8a3f2b', '#a9563c', '#7c3a29'][Math.floor(rand(0, 4))], { p: at(a, h + d * .52 + .06 - Math.sin(tilt) * u, f * Math.cos(tilt) * u), r: [e.x, e.y, e.z] });
    }
    if (burnt) { k.box('cloth', dark, at(0, h + .1, 0), [w * .9, .2, d * .7], .02, { r }); for (let i = 0; i < 4; i++) k.box('cloth', '#241812', at(w * (.02 + i * .07), h + d * .28, d * .22), [.09, .1, slope * .9], .01, { r: [0, ry, 0] }); k.box('glow', '#ff7a24', at(w * .12, h + .24, d * .18), [w * .24, .08, d * .3], .03, { r, g: .7 }); }
    for (let i = 0; i < Math.round(w / 1.5); i++) { const a = -w / 2 + .8 + i * 1.5; k.box('cloth', '#3d4c3a', at(a, h * .55, d / 2 + .02), [.62, .74, .06], .01, { r }); k.box('glaze', dark, at(a, h * .55, d / 2 + .05), [.42, .58, .04], .01, { r }); }
  };
  house(0, 0, 6.2, 2.8, 2.1, 0, true); house(5.1, 2.7, 6.0, 2.6, 1.9, Math.PI / 2); house(-3.2, 3.4, 3.2, 2.2, 1.6, Math.PI / 2);
  // yard wall and gate
  for (const [x, w] of [[-1.2, 2.6], [3.2, 2.2]]) { k.box('cloth', wall, [x, .8, 6.1], [w, 1.6, .3], .02); k.box('cloth', tile, [x, 1.64, 6.1], [w + .1, .12, .5], .02); }
  k.box('cloth', wall, [1.1, 1.3, 6.1], [2.1, 2.6, .4], .03); k.box('cloth', tile, [1.1, 2.66, 6.1], [2.4, .16, .7], .02); k.box('cloth', '#4c3524', [1.1, .95, 6.32], [1.4, 1.9, .08], .02);
  k.box('cloth', '#a9917a', [-1.7, 3.95, -.3], [.6, 1.5, .6], .03);
  for (let i = 0; i < 26; i++) k.lumps('cloth', i % 3 ? '#a79c88' : '#8a4532', [[rand(-2, 4), .06, rand(1.7, 3.4), rand(.07, .2), [1.2, .7, 1]]]);
  return k;
}
function tent(c) {
  const k = new Kit(), a = '#e4dcc6', b = c.fr ? '#4a6fb8' : '#b8514c';
  const cone = new THREE.ConeGeometry(1.1, 1.5, 16, 1, true); k.add('cloth', cone, a, { p: [0, 1.15, 0], paint: (x, y, z, col, i) => { if (Math.floor(i / 6) % 4 === 0) col.set(b); } });
  k.cyl('cloth', a, [0, .22, 0], 1.1, 1.14, .46, { seg: 16 }); k.add('cloth', new THREE.ConeGeometry(.34, 1.05, 3), '#2a2019', { p: [0, .5, 1.0], r: [-.24, 0, 0], s: [1, 1, .3] });
  k.cyl('cloth', '#5a3d27', [0, 1.98, 0], .03, .03, .3); k.add('cloth', new THREE.ConeGeometry(.1, .36, 4), b, { p: [.18, 2.05, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, .3] });
  return k;
}
// A soldier in the ranks, simple enough to draw by the hundred.
function ranker(c) {
  const k = new Kit(), box = (col, p, s) => k.add('cloth', new THREE.BoxGeometry(...s), col, { p });
  for (const s of [-1, 1]) { box(c.trim, [s * .07, .3, 0], [.11, .26, .13]); box(c.boot, [s * .07, .1, .02], [.11, .2, .17]); box(c.main, [s * .2, .6, .03], [.09, .34, .12]); }
  k.add('cloth', new THREE.CylinderGeometry(.13, .15, .42, 7), c.main, { p: [0, .62, 0] }); box(c.trim, [0, .66, .11], [.13, .26, .06]); box('#8a5a36', [0, .68, -.17], [.2, .2, .1]);
  k.add('cloth', new THREE.IcosahedronGeometry(.115, 1), c.skin, { p: [0, .95, 0] }); k.add('cloth', new THREE.CylinderGeometry(.13, .12, .22, 8), c.felt, { p: [0, 1.12, 0] }); box(c.plume, [0, 1.3, .07], [.045, .15, .045]);
  k.add('cloth', new THREE.CylinderGeometry(.016, .02, .85, 4), '#6b4a30', { p: [.21, .86, .07], r: [-.12, 0, 0] }); k.add('metal', new THREE.ConeGeometry(.016, .24, 4), '#dfe5ee', { p: [.21, 1.4, .0], r: [-.12, 0, 0] });
  return k;
}
function clutter(k) { // round the board: baskets of earth, drums, shot, a barrel
  const gabion = (x, z, h = .95) => {
    const y = groundAt(x, z); k.cyl('cloth', '#7a5a38', [x, y + h / 2, z], .42, .38, h, { seg: 18, paint: (X, Y, Z, c) => { if ((Math.floor((Y + 1) * 16) + Math.floor(Math.atan2(Z, X) * 5)) % 2) c.multiplyScalar(.62); } });
    k.ring('cloth', '#8f6c45', [x, y + h, z], .42, .045); k.lumps('cloth', '#54412c', [[x, y + h, z, .37, [1, .4, 1]]]);
  };
  const D = 8.4; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    gabion(sx * D, sz * D); gabion(sx * (D - .95), sz * (D + .2), .85); gabion(sx * (D + .15), sz * (D - .95), .88);
    const fr = sz > 0, c = fr ? FR : UK, x = sx * (D - .15), z = sz * (D - 2.1), y = groundAt(x, z);
    k.cyl('glaze', c.main, [x, y + .3, z], .27, .27, .42, { seg: 24 }); for (const h of [.1, .5]) k.cyl('cloth', c.trim, [x, y + h, z], .285, .285, .06, { seg: 24 }); k.cyl('cloth', '#efe6d0', [x, y + .53, z], .26, .26, .02, { seg: 24 });
    for (const a of [.5, -.4]) k.tube('cloth', '#8a5a36', [[x - .2, y + .565, z + a * .3], [x + .3, y + .6, z - a * .3]], .016, { sides: 5 });
    const bx = sx * (D + 1.4), bz = sz * (D - 1.4), by = groundAt(bx, bz);
    for (let i = 0; i < 10; i++) { const l = i < 6 ? 0 : i < 9 ? 1 : 2, q = [[-.2, -.13], [0, -.13], [.2, -.13], [-.1, .05], [.1, .05], [0, .22], [-.1, -.07], [.1, -.07], [0, .1], [0, 0]][i]; k.ball('glaze', '#25272e', [bx + q[0], by + .1 + l * .16, bz + q[1]], .1); }
  }
  for (const [x, z] of [[-11, 2], [11.2, -2.5]]) { const y = groundAt(x, z); k.turn('cloth', '#7a4d2c', [[0, 0], [.3, 0], [.38, .4], [.3, .8], [0, .8]], { p: [x, y, z], sharp: true, seg: 18 }); for (const h of [.14, .66]) k.ring('metal', '#6b6f78', [x, y + h, z], .345, .02); }
}
function balloon() { // the French army really did fly one
  const k = new Kit(), g = new THREE.SphereGeometry(1, 40, 24), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const y = a.getY(i), q = y < 0 ? 1 - y * y * .45 : 1; a.setXYZ(i, a.getX(i) * q, y * 1.18, a.getZ(i) * q); } g.computeVertexNormals();
  k.add('cloth', g, '#2f62cc', { paint: (x, y, z, c) => { if (Math.abs(y - .1) < .16) c.set('#f0b64c'); else if (Math.sin(Math.atan2(z, x) * 8) > .3) c.set('#e8dfc8'); } });
  for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283; k.tube('cloth', '#6b4a30', [[Math.cos(q) * .62, -.86, Math.sin(q) * .62], [Math.cos(q) * .2, -1.75, Math.sin(q) * .2]], .012, { sides: 4 }); }
  k.box('cloth', '#8a5f38', [0, -1.9, 0], [.44, .32, .44], .05); k.box('cloth', '#c3212d', [0, -1.78, 0], [.48, .07, .48], .02); return k;
}

export class WarWorld extends World {
  flakes(v) { this.embers.material.uniforms.px.value = v; }

  build(scene) {
    this.fog = new THREE.FogExp2('#3a3132', .0165);
    this.sky = sky(); scene.add(this.sky);
    scene.add(new THREE.HemisphereLight('#c6cfe2', '#6e5335', .55));
    const key = this.key = new THREE.SpotLight('#ffdba6', 4.2, 0, .43, .75, 0);
    key.position.set(13, 13.5, 3.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.camera.near = 8; key.shadow.camera.far = 36;
    const low = new THREE.DirectionalLight('#ff9a55', .95); low.position.set(-10, 5, -12.5); scene.add(key, low);

    // Trampled rye, mud and grass.
    const geo = new THREE.PlaneGeometry(130, 130, 200, 200).rotateX(-Math.PI / 2), a = geo.attributes.position, col = new Float32Array(a.count * 3), c = new THREE.Color(), mud = new THREE.Color('#6b543a'), grass = new THREE.Color('#6f7440'), rye = new THREE.Color('#9a7c3c'), dark = new THREE.Color('#33291d');
    for (let i = 0; i < a.count; i++) {
      const x0 = a.getX(i), z0 = a.getZ(i), k = .35 + .65 * Math.max(Math.abs(x0), Math.abs(z0)) / 65, x = x0 * k, z = z0 * k, r = Math.hypot(x, z);
      a.setXYZ(i, x, groundAt(x, z), z);
      const field = noise(x * .11 + 40, z * .11), n = noise(x * .9, z * .9);
      c.copy(grass).lerp(rye, THREE.MathUtils.smoothstep(field, .45, .6) * THREE.MathUtils.smoothstep(r, 13, 20)).lerp(mud, THREE.MathUtils.clamp(1.25 - r / 15 + (n - .5) * .9, 0, 1)).lerp(dark, noise(x * 2.3, z * 2.3) * .38);
      // the Brussels road, straight through the middle of the field
      const road = Math.abs(x + 12.5 + Math.sin(z * .08) * 1.5); if (road < 1.7) c.lerp(new THREE.Color('#8a7350'), (1 - road / 1.7) * .85);
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    // Trodden earth close up: clods, straw and puddled ruts, repeated across the field.
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a.getX(i) / 9, a.getZ(i) / 9);
    const soil = canvasTexture(1024, (g, s) => {
      g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, s, s); const round = (x, y, f) => { for (const u of [-s, 0, s]) for (const v of [-s, 0, s]) f(x + u, y + v); };
      for (let i = 0; i < 1500; i++) { const x = rand(0, s), y = rand(0, s), r = rand(3, 22), v = rand() < .55 ? 60 : 250, q = rand(.1, .38); round(x, y, (X, Y) => { g.fillStyle = `rgba(${v},${v},${v},${q})`; g.beginPath(); g.ellipse(X, Y, r, r * .6, i, 0, 7); g.fill(); }); }
      for (let i = 0; i < 2600; i++) { const x = rand(0, s), y = rand(0, s), w = rand(0, 6.28), l = rand(8, 30), v = rand() < .4 ? 255 : 80; round(x, y, (X, Y) => { g.strokeStyle = `rgba(${v},${v},${v},.42)`; g.lineWidth = 2; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(w) * l, Y + Math.sin(w) * l); g.stroke(); }); }
    }); soil.wrapS = soil.wrapT = THREE.RepeatWrapping;
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: soil, roughness: .97 })); land.receiveShadow = true; scene.add(land);

    this.trees(); this.armies(); this.fires = [];
    const still = (kit, x, z, s = 1, ry = 0, sink = .05) => { const m = kit.mesh(); m.castShadow = false; m.position.set(x, groundAt(x, z) - sink, z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); return m; };
    still(farm(), 14, -16, 1.12, -.5, .15); this.roof = new THREE.Vector3(14.6, groundAt(14, -16) + 3.4, -15.2); this.roofPuff = 0;
    const glow = new THREE.PointLight('#ff8a3a', 24, 15, 1.8); glow.position.set(13.5, 3.2, -12); scene.add(glow); this.glow = glow;
    for (const [x, z, ry] of [[-6.5, 20, 2.6], [-2.6, 21.6, 3.0], [1.6, 21, 3.3], [5.4, 20.2, 3.6]]) still(tent(FR), x, z, 1.25, ry);
    for (const [x, z, ry] of [[-7.5, -20.5, .5], [-3.6, -22, .2], [.5, -21.4, -.1], [4.4, -21.5, -.3]]) still(tent(UK), x, z, 1.25, ry);
    const k = new Kit(); clutter(k); const m = k.mesh(); m.castShadow = false; scene.add(m);
    this.colours(); this.guns(); this.camp(-3.5, 12.4); this.camp(3.8, -12.6);
    const b = this.balloon = balloon().mesh(false); b.scale.setScalar(2.4); scene.add(b);
    this.troops = {}; this.makeEmbers(); this.drums = new Drums(scene);
  }

  trees() {
    const spots = []; for (let i = 0; i < 700 && spots.length < 92; i++) {
      const a = rand(0, 6.283), r = 24 + rand() ** .7 * 24, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x - 15, z + 15) < 10 || Math.abs(x + 12.5) < 3 || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 2.6)) continue; spots.push([x, z]);
    }
    const line = []; for (let i = 0; i < 16; i++) { const z = -44 + i * 5.6; if (Math.abs(z) > 9) line.push([-14.9 - Math.sin(z * .08) * 1.5, z]); }
    for (const [kit, list, lo, hi] of [[oak(), spots, 1.3, 2.3], [poplar(), line, 1.15, 1.6]]) {
      const { geometry, materials } = kit.build(), mesh = new THREE.InstancedMesh(geometry, materials, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      list.forEach(([x, z], i) => { const s = rand(lo, hi); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, groundAt(x, z) - .15, z), q.setFromAxisAngle(UP, rand(0, 6)), new THREE.Vector3(s, s * rand(.9, 1.15), s))); });
      mesh.frustumCulled = false; this.scene.add(mesh);
    }
  }
  // The French behind the first player, the British behind the second, three ranks deep.
  armies() {
    for (const [c, dir] of [[FR, 1], [UK, -1]]) {
      const { geometry, materials } = ranker(c).build(), list = [];
      for (const cx of [-5.4, 5.4]) for (let rank = 0; rank < 3; rank++) for (let i = 0; i < 15; i++) list.push([cx + (i - 7) * .56 + rand(-.03, .03), dir * (15.2 + rank * .72 + rand(-.04, .04))]);
      const mesh = new THREE.InstancedMesh(geometry, materials, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      list.forEach(([x, z], i) => { const s = rand(1.18, 1.3); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, groundAt(x, z) - .03, z), q.setFromAxisAngle(UP, (dir > 0 ? Math.PI : 0) + rand(-.08, .08)), new THREE.Vector3(s, s, s))); });
      mesh.frustumCulled = false; this.scene.add(mesh);
    }
  }
  colours() {
    for (const [x, z, f, n] of [[0, 14.9, tricolour, [24, 10]], [0, -14.9, union, [56, 36]], [9.6, 9.8, tricolour, [24, 10]], [-9.6, -9.8, union, [56, 36]]]) {
      const k = new Kit(); k.cyl('cloth', '#5b3d26', [0, 1.15, 0], .018, .024, 2.3); k.ball('metal', '#f0b64c', [0, 2.33, 0], .045); flag(k, [0, 1.98, 0], .86, .56, f, ...n);
      const m = k.mesh(); m.castShadow = false; m.position.set(x, groundAt(x, z) - .05, z); m.scale.setScalar(2); m.rotation.y = z > 0 ? -.35 : .3; this.scene.add(m);
    }
  }
  guns() {
    this.battery = []; for (const [c, dir] of [[FR, 1], [UK, -1]]) {
      const { geometry, materials } = cannon(c, true).build();
      for (const x of [-15.5, 11.4, 14.2, 17]) { const m = new THREE.Mesh(geometry, materials), z = dir * (10.6 + (Math.abs(x) - 14) * .3); m.position.set(x, groundAt(x, z), z); m.scale.setScalar(2.1); m.rotation.y = (dir > 0 ? Math.PI : 0) + dir * x * .02; m.userData.home = z; this.scene.add(m); this.battery.push({ m, dir, back: 0 }); }
    }
    this.nextShot = 3; this.nextVolley = 6; this.flash = new THREE.PointLight('#ffb45a', 0, 16, 1.7); this.scene.add(this.flash);
  }
  camp(x, z) {
    const k = new Kit(), y = groundAt(x, z); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.cyl('cloth', '#2b1c13', [x + Math.cos(a) * .16, y + .16, z + Math.sin(a) * .16], .05, .06, .62, { r: [Math.sin(a) * -.95, 0, Math.cos(a) * .95], seg: 7 }); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.lumps('cloth', '#5f5a55', [[x + Math.cos(a) * .52, y + .05, z + Math.sin(a) * .52, .13, [1, .8, 1]]]); }
    k.ball('glow', '#ff7a1c', [x, y + .12, z], .2, [1, .5, 1], { g: .8 }); const m = k.mesh(); m.castShadow = false; this.scene.add(m);
    this.fires.push({ p: new THREE.Vector3(x, y + .25, z), next: 0 });
  }

  mount(side) { return rider(side > 0 ? FR : UK, true); }
  // A squadron at the gallop; whose side it rides for depends on who is winning.
  squadron(side) {
    if (this.troops[side]) return this.troops[side];
    const kit = this.mount(side), body = kit.build(''), limbs = [...kit.rig().limbs, kit.part('tail')], g = new THREE.Group(); g.visible = false;
    g.userData.men = Array.from({ length: 7 }, (_, i) => {
      const h = new THREE.Group(), b = new THREE.Mesh(body.geometry, body.materials); h.add(b); h.userData.limbs = {}; h.userData.o = i * 1.3; h.userData.lag = i * .02 + (i % 2) * .008; h.userData.off = [(0), 1.5, -1.5, .4, 1.9, -1.1, .6][i];
      for (const l of limbs) { const m = new THREE.Mesh(l.geometry, l.materials); m.position.set(...l.p); h.add(m); h.userData.limbs[l.tag] = m; } h.scale.setScalar(1.45); g.add(h); return h;
    });
    this.scene.add(g); return this.troops[side] = g;
  }
  parade(low = false, side = rand() < .5 ? 1 : -1) { if (!this.fly) { this.fly = { t: 0, low, a: rand(0, 6.28), side }; this.squadron(side); } }
  fire(gun = this.battery[Math.floor(rand(0, this.battery.length))]) {
    const m = gun.m, tip = new THREE.Vector3(0, .53, .52).multiplyScalar(2.1).applyAxisAngle(UP, m.rotation.y).add(m.position), dir = new THREE.Vector3(0, .1, 1).applyAxisAngle(UP, m.rotation.y);
    gun.back = 1; this.burst(tip, FLASH, 22, .8, 3); this.flash.position.copy(tip); this.flash.intensity = 60;
    for (let i = 0; i < 9; i++) this.puff(tip.clone().addScaledVector(dir, i * .3), { size: .75 + i * .09, alpha: .62, rise: .55, life: 4.5, color: '#9d948c', wide: .2 });
    this.boom?.('far');
  }
  // A whole battalion lets go along its front rank.
  volley(dir = rand() < .5 ? 1 : -1, cx = rand() < .5 ? -5.4 : 5.4) {
    for (let i = 0; i < 15; i++) { const x = cx + (i - 7) * .56, z = dir * 14.4, p = new THREE.Vector3(x, groundAt(x, z) + 1.12, z); if (i % 2) this.burst(p, FLASH, 3, .4, 3); this.puff(p, { size: .62, alpha: .55, rise: .45, life: 3.6, color: '#a39b92', wide: .2 }); }
    this.boom?.('volley');
  }

  makeEmbers() {
    const n = 260, pos = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { pos.set([rand(-20, 20), rand(0, 12), rand(-20, 20)], i * 3); r[i] = rand(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('r', new THREE.BufferAttribute(r, 1));
    this.embers = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 1 } },
      vertexShader: `attribute float r; uniform float t, px; varying float a; varying float w;
        void main(){ vec3 p = position; p.y = mod(p.y + t*(.18 + r*.35), 12.) - .5; p.x += sin(t*.4 + r*40.)*.9 + t*.0; p.z += cos(t*.33 + r*70.)*.9; w = step(.62, r);
          vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp((.022 + r*.03) * px / -q.z, 1., 7.); a = (.25 + .5*abs(sin(t*2. + r*90.))) * smoothstep(2., 6., -q.z) * smoothstep(11.5, 7., p.y); }`,
      fragmentShader: `varying float a; varying float w; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(.42,.38,.35), vec3(1.6,.62,.18), w), a * mix(.55, 1., w) * smoothstep(.5, .1, d));
        #include <colorspace_fragment>
      }` }));
    this.embers.frustumCulled = false; this.scene.add(this.embers);
  }

  live(dt, t) {
    const b = this.balloon; b.position.set(-17 + Math.sin(t * .05) * 2, 11.5 + Math.sin(t * .4) * .35, -21); b.rotation.y = t * .04;
    this.flash.intensity *= Math.exp(-dt * 9);
    for (const g of this.battery) if (g.back > .001) { g.back *= Math.exp(-dt * 2.2); g.m.position.z = g.m.userData.home + g.dir * g.back * .7; }
    if (this.calm) return;
    this.sky.material.uniforms.t.value = this.embers.material.uniforms.t.value = t;
    if ((this.roofPuff -= dt) < 0) { this.roofPuff = .14; this.puff(this.roof, { size: 1.35, alpha: .6, rise: 1.5, life: 6.5, color: '#5b5350', wide: .5 }); if (rand() < .35) this.burst(this.roof, FLASH, 2, .7, .8); }
    this.glow.intensity = 21 + Math.sin(t * 11) * 3 + Math.sin(t * 23) * 3;
    for (const f of this.fires) { if ((f.next -= dt) < 0) { f.next = .1; this.burst(f.p, FLASH, 1, .33, -.6); if (rand() < .3) this.puff(f.p, { size: .4, alpha: .3, rise: .9, life: 3, color: '#8b837c' }); } }
    if ((this.nextVolley -= dt) < 0) { this.nextVolley = rand(7, 13); this.volley(); }
    if ((this.nextShot -= dt) < 0) { this.nextShot = rand(5, 10); this.fire(); }
    this.drums.update(dt, !this.fly, () => this.eye?.() || { az: 0 }, (v, down) => this.boom?.(down ? 'drum' : 'stick', v), (what, side) => this.order?.(what, side));
    this.gallop(dt, t);
  }
  gallop(dt, t) {
    if (!this.fly) return;
    const f = this.fly, R = f.low ? 9.2 : 21.5, g = this.squadron(f.side); f.t += dt / (f.low ? 10 : 15); if (f.t >= 1) { this.fly = null; g.visible = false; return; }
    g.visible = true;
    for (const h of g.userData.men) {
      const u = f.t * 1.16 - h.userData.lag * (f.low ? 1.6 : .8), at = v => { const q = f.a + v * 6.283, r = R + h.userData.off * .7 + (f.low ? 0 : Math.sin(q * 3) * .6); return new THREE.Vector3(Math.cos(q) * r, 0, Math.sin(q) * r); }, p = at(u), q = t * 13 + h.userData.o, up = Math.abs(Math.sin(q / 2));
      p.y = groundAt(p.x, p.z) + up * .3 - (u < .04 || u > 1 ? 3 : 0); h.visible = u > .02 && u < 1; h.position.copy(p); h.lookAt(at(u + .01).setY(p.y)); h.rotateX(-Math.cos(q / 2) * Math.sign(Math.sin(q / 2)) * .14);
      const l = h.userData.limbs, s = Math.sin(q); l.foreL.rotation.x = -.5 + s * .8; l.foreR.rotation.x = -.35 + Math.sin(q + .7) * .8; l.hindL.rotation.x = .35 - s * .8; l.hindR.rotation.x = .2 - Math.sin(q + .7) * .8; l.tail.rotation.set(-.7, 0, Math.sin(t * 8 + h.userData.o) * .3);
      if (h.visible && rand() < .35) this.puff(p.clone().setY(groundAt(p.x, p.z) + .1), { size: .4, alpha: .4, rise: .25, life: 1.6, color: '#7c6a52', wide: .2 });
    }
  }
}

// ---------- The board: a campaign map let into a mahogany table top ----------
export function makeMapBoard() {
  const group = new THREE.Group(), grain = canvasTexture(512, (g, s) => {
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 420; i++) { const y = rand(0, s), v = Math.floor(rand(70, 255)); g.strokeStyle = `rgba(${v},${v},${v},${rand(.08, .3)})`; g.lineWidth = rand(.5, 3); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x * .0123 * 2 + y * .05) * 5); g.stroke(); }
  });
  const slab = new THREE.Mesh(new RoundedBoxGeometry(10.5, .72, 10.5, 5, .1), new THREE.MeshPhysicalMaterial({ color: '#5b2c18', map: grain, roughness: .5, clearcoat: .35, clearcoatRoughness: .45 })); slab.position.y = -.44; slab.castShadow = slab.receiveShadow = true; group.add(slab);

  const S = 2048, U = S / 8.24, map = canvasTexture(S, g => {
    g.fillStyle = '#d3bd8c'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) { const x = rand(0, S), y = rand(0, S), r = rand(20, 190), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rand() < .5 ? '110,76,34' : '236,220,178'},.09)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const ink = 'rgba(58,36,18,'; g.lineCap = g.lineJoin = 'round';
    // hills, as the engravers drew them: short strokes running downhill
    for (const [hx, hy, a, b, rot] of [[1000, 640, 860, 170, -.05], [1050, 1430, 780, 190, .06], [330, 1050, 250, 130, .5], [1700, 1010, 280, 150, -.4]]) for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 190; i++) {
      const q = i / 190 * 6.283, k = .62 + ring * .19 + noise(Math.cos(q) * 3 + hx, Math.sin(q) * 3 + ring) * .13, X = Math.cos(q) * a * k, Y = Math.sin(q) * b * k, x = hx + X * Math.cos(rot) - Y * Math.sin(rot), y = hy + X * Math.sin(rot) + Y * Math.cos(rot), l = rand(9, 26);
      g.strokeStyle = ink + rand(.16, .36) + ')'; g.lineWidth = rand(1.2, 2.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * l * .8, y + Math.sin(q) * l); g.stroke();
    }
    const path = (pts, w, style) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts[pts.length - 1]); g.stroke(); };
    path([[1500, 0], [1560, 260], [1700, 420], [1690, 640], [1840, 760], [2048, 800]], 15, 'rgba(62,96,112,.55)'); path([[0, 1690], [260, 1640], [420, 1760], [640, 1730], [760, 1880], [780, 2048]], 12, 'rgba(62,96,112,.5)');
    const road = pts => { path(pts, 17, ink + '.62)'); path(pts, 11, '#dcc797'); }; road([[1010, 0], [1020, 420], [1000, 900], [1050, 1400], [1040, 2048]]); road([[0, 560], [420, 600], [1010, 610], [1500, 560], [2048, 610]]); road([[1010, 620], [700, 900], [420, 1200], [200, 2048]]); road([[1050, 1450], [1400, 1500], [1720, 1720], [2048, 1760]]);
    for (const [wx, wy, n] of [[300, 980, 46], [1690, 330, 40], [1780, 1480, 34], [560, 1880, 30], [470, 250, 26]]) for (let i = 0; i < n; i++) { const x = wx + rand(-150, 150), y = wy + rand(-100, 100), r = rand(9, 16); g.fillStyle = 'rgba(72,82,40,.42)'; g.strokeStyle = ink + '.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
    // the two lines of battle
    const block = (x, y, c) => { g.save(); g.translate(x, y); g.rotate(rand(-.06, .06)); g.fillStyle = c; g.fillRect(-46, -13, 92, 26); g.strokeStyle = ink + '.8)'; g.lineWidth = 3; g.strokeRect(-46, -13, 92, 26); g.beginPath(); g.moveTo(-46, 13); g.lineTo(46, -13); g.stroke(); g.restore(); };
    for (let i = 0; i < 12; i++) { block(210 + i * 150, 480 + Math.sin(i) * 26, 'rgba(178,42,42,.62)'); block(210 + i * 150, 1560 + Math.cos(i) * 30, 'rgba(44,82,168,.62)'); }
    for (const [f, r] of [[3, 4], [1, 4], [7, 4], [4, 3], [2, 5], [5, 2]]) for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(140,42,30,.78)'; g.fillRect((f + .62) * U + rand(-46, 40) + 9, (7.44 - r) * U + rand(-34, 24), rand(14, 26), rand(10, 17)); }
    // now the squares: a brown wash over every other one
    const o = (S - 8 * U) / 2; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const x = o + f * U, y = o + (7 - r) * U; if ((r + f) % 2 === 0) { g.fillStyle = 'rgba(70,40,18,.70)'; g.fillRect(x, y, U, U); } else { g.fillStyle = 'rgba(240,222,178,.16)'; g.fillRect(x, y, U, U); } }
    g.strokeStyle = ink + '.7)'; g.lineWidth = 4; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(o + i * U, o); g.lineTo(o + i * U, S - o); g.moveTo(o, o + i * U); g.lineTo(S - o, o + i * U); g.stroke(); } g.lineWidth = 14; g.strokeRect(9, 9, S - 18, S - 18);
    // place names, each inside a light square where they can be read
    g.fillStyle = ink + '.92)'; g.textAlign = 'center'; for (const [t, f, r] of [['La Haye|Sainte', 3, 4], ['Hougoumont', 1, 4], ['Papelotte', 7, 4], ['La Belle|Alliance', 4, 3], ['Mont|St Jean', 2, 5], ['Plancenoit', 5, 2]]) { const w = t.split('|'); g.font = `700 ${w.length > 1 ? 40 : 36}px "Bodoni Moda Variable", serif`; w.forEach((q, i) => g.fillText(q, o + (f + .5) * U, o + (7.9 - r) * U - (w.length - 1 - i) * 40)); }
  });
  const paper = new THREE.Mesh(new RoundedBoxGeometry(8.24, .12, 8.24, 2, .02), new THREE.MeshStandardMaterial({ color: '#3a2412', roughness: .9 })); paper.position.y = -.0615; paper.receiveShadow = true; group.add(paper);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(8.24, 8.24), new THREE.MeshStandardMaterial({ map, color: '#d6cdbd', bumpMap: canvasTexture(512, crumb(60, 150, 5000), false), bumpScale: .7, roughness: .92 })); sheet.rotation.x = -Math.PI / 2; sheet.receiveShadow = true; group.add(sheet);

  // brass: a rope moulding, studs, and campaign-chest corners
  const k = new Kit(), brass = '#a87630';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, put = (x, y, z) => [Math.cos(a) * x + Math.sin(a) * z, y, -Math.sin(a) * x + Math.cos(a) * z];
    k.box('metal', brass, put(0, -.035, 4.17), [8.42, .09, .06], .02, { r: [0, a, 0] });
    for (let n = 0; n < 21; n++) k.ball('metal', brass, put(-4.95 + n * .495, -.07, 5.06), .038, [1, .6, 1]);
    for (const q of [0, 1]) k.box('glaze', '#b98a3e', q ? put(4.77, -.082, 5.0) : put(5.0, -.082, 4.77), q ? [.96, .04, .5] : [.5, .04, .96], .015, { r: [0, a, 0] });
    k.box('glaze', '#b98a3e', put(4.78, -.46, 5.235), [.95, .64, .04], .015, { r: [0, a, 0] }); k.box('glaze', '#b98a3e', put(-4.78, -.46, 5.235), [.95, .64, .04], .015, { r: [0, a, 0] });
    for (const [x, z] of [[4.5, 5.05], [5.05, 4.5], [5.05, 5.05]]) k.ball('metal', '#8a5d22', put(x, -.06, z), .035, [1, .6, 1]);
    k.ring('metal', brass, put(0, -.44, 5.28), .3, .035, { r: [0, a, 0], arc: Math.PI, s: [1, -1, 1] }); for (const s of [-1, 1]) k.ball('metal', brass, put(s * .3, -.44, 5.27), .07);
  }
  group.add(k.mesh());

  const L = 2048, V = L / 10.4, labels = canvasTexture(L, g => {
    g.fillStyle = '#f0cf8a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${V * .4}px "Bodoni Moda Variable", serif`; g.shadowColor = 'rgba(20,6,0,.8)'; g.shadowBlur = 5; g.shadowOffsetY = 2;
    for (const turn of [0, 1]) { g.save(); g.translate(L / 2, L / 2); g.rotate(turn * Math.PI); for (let i = 0; i < 8; i++) { const x = (i - 3.5) * V, n = turn ? 7 - i : i; g.fillText('abcdefgh'[n], x, 4.57 * V); g.fillText(String(n + 1), -4.6 * V, -x); } g.restore(); }
  });
  const text = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4), new THREE.MeshStandardMaterial({ map: labels, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); text.rotation.x = -Math.PI / 2; text.position.y = -.074; text.receiveShadow = true; group.add(text);
  return group;
}
