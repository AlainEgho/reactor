// Everything around the board: snow, forest, cabin, lights, sky and the sleigh.
import * as THREE from 'three';
import { Kit, rand } from './kit.js';
import { knight, RED } from './pieces.js';
import { Village, KEEP } from './village.js';

export const GROUND = -.62;
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
export function groundAt(x, z) {
  const r = Math.hypot(x, z), k = THREE.MathUtils.smoothstep(r, 8, 26);
  return GROUND + (noise(x * .13, z * .13) * 3.2 + noise(x * .4 + 9, z * .4) * .7 - .5) * k + (noise(x * 1.1, z * 1.1) - .5) * .1;
}

function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      varying vec3 d; uniform float t;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 c = mix(vec3(.30,.17,.33), vec3(.055,.075,.22), smoothstep(0., .30, y));
        c = mix(c, vec3(.010,.016,.065), smoothstep(.25, .95, y));
        float az = atan(v.z, v.x);
        // aurora: two slow curtains
        for (int i = 0; i < 2; i++) {
          float k = float(i), w = n(vec2(az*2.2 + k*7., t*.05 + k)) * .16 + sin(az*3. + t*.06 + k*2.) * .04;
          float base = .24 + k*.13 + w, dy = y - base;
          float ray = .45 + .55*n(vec2(az*34. + k*50., t*.35));
          float band = smoothstep(-.015, .02, dy) * exp(-max(dy,0.)*9.) * ray * smoothstep(.15,.6, n(vec2(az*1.4 - t*.02, k*5.)));
          c += band * mix(vec3(.10,.85,.55), vec3(.50,.25,.95), clamp(dy*5. + k*.35, 0., 1.)) * .62;
        }
        vec2 g = vec2(az*70., asin(v.y)*70.); vec2 id = floor(g); float s = h(id);
        vec2 o = fract(g) - .5 - (vec2(h(id+3.), h(id+9.)) - .5) * .6;
        c += step(.93, s) * smoothstep(.11, .0, length(o)) * (.6 + .4*sin(t*2. + s*400.)) * smoothstep(.08,.3,y) * vec3(.9,.95,1.);
        vec3 m = normalize(vec3(-.52, .36, -.78)); float q = dot(v, m);
        c += vec3(1.,.93,.78) * (smoothstep(.99795, .9982, q) * (1.25 - .35*n(v.xy*46.)) + pow(max(q,0.), 260.)*.30 + pow(max(q,0.), 26.)*.10);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}

function treeKit(snowy) {
  const k = new Kit();
  k.cyl('cloth', '#4a2f1f', [0, .3, 0], .14, .2, .8);
  for (let i = 0; i < 5; i++) {
    const r = 1.32 - i * .24, y = .95 + i * .62, geo = new THREE.ConeGeometry(r, 1.15, 14, 3), a = geo.attributes.position;
    for (let j = 0; j < a.count; j++) { const x = a.getX(j), z = a.getZ(j), q = Math.atan2(z, x), e = Math.hypot(x, z) / r; a.setY(j, a.getY(j) - e * e * .16 * (1 + Math.cos(q * 7 + i))); }
    geo.computeVertexNormals();
    const snow = new THREE.Color('#eef4ff');
    k.add('cloth', geo, '#1d5a40', { p: [0, y, 0], r: [0, i, 0], paint: (x, yy, z, c) => c.lerp(snow, THREE.MathUtils.clamp((yy + .35) * snowy + (noise(x * 4 + i, z * 4) - .5) * .5, 0, .96)) });
  }
  return k;
}

function cabin() {
  const k = new Kit(), log = '#7a4a2b';
  for (let i = 0; i < 8; i++) {
    const y = .22 + i * .36, c = i % 2 ? log : '#8a5733';
    for (const z of [-1.9, 1.9]) k.cyl('cloth', c, [0, y, z], .2, .2, 6.4, { r: [0, 0, Math.PI / 2], seg: 10 });
    for (const x of [-2.9, 2.9]) k.cyl('cloth', c, [x, y + .1, 0], .2, .2, 4.4, { r: [Math.PI / 2, 0, 0], seg: 10 });
  }
  for (const x of [-2.9, 2.9]) for (let i = 0; i < 6; i++) k.box('cloth', i % 2 ? log : '#8a5733', [x, 3.05 + i * .3, 0], [.34, .32, 3.9 - i * .68], .08);
  for (const s of [-1, 1]) {
    k.box('cloth', '#5b3420', [0, 4.02, s * 1.32], [7.1, .16, 3.55], .04, { r: [s * .72, 0, 0] });
    k.box('cloth', '#f3f8ff', [0, 4.2, s * 1.34], [7.3, .3, 3.62], .14, { r: [s * .72, 0, 0] });
  }
  for (const x of [-1.9, 1.75]) {
    k.box('cloth', '#f6ead8', [x, 1.55, 2.12], [1.36, 1.26, .1], .03); k.box('glow', '#ffb84d', [x, 1.55, 2.17], [1.12, 1.02, .05], .01, { g: 1.5 });
    k.box('cloth', '#f6ead8', [x, 1.55, 2.21], [.07, 1.05, .04]); k.box('cloth', '#f6ead8', [x, 1.55, 2.21], [1.14, .07, .04]);
    k.box('cloth', '#f7fbff', [x, .92, 2.24], [1.5, .14, .3], .06);
  }
  k.box('cloth', '#a81a22', [-.05, 1.12, 2.14], [1.1, 2.1, .14], .05); k.ball('metal', '#ffc34d', [.33, 1.1, 2.25], .06);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; k.lumps('cloth', i % 2 ? '#1f7a45' : '#2b9658', [[-.05 + Math.cos(a) * .27, 1.55 + Math.sin(a) * .27, 2.28, .095]]); }
  k.ball('glaze', '#e8202a', [-.05, 1.3, 2.36], .09);
  k.box('cloth', '#9a3a2a', [1.9, 4.9, -.7], [.8, 2.1, .8], .04); k.box('cloth', '#f7fbff', [1.9, 6.0, -.7], [1.02, .22, 1.02], .1);
  // icicles
  for (let i = 0; i < 26; i++) k.add('glaze', new THREE.ConeGeometry(.045, rand(.15, .5), 6), '#d9efff', { p: [-3.5 + i * .28, 2.72, 2.68], r: [Math.PI, 0, 0] });
  k.lumps('cloth', '#eef4ff', [[-3.4, 0, 2.2, .7, [1.5, .6, 1]], [3.4, 0, 2.3, .8, [1.4, .6, 1]], [0, -.1, 3, .7, [1.7, .4, 1]]]);
  return k;
}

function sleighKit() {
  const k = new Kit();
  for (const s of [-1, 1]) {
    k.tube('metal', '#ffc34d', [[s * .32, .05, -.75], [s * .32, .05, 0], [s * .32, .05, .7], [s * .32, .2, .98], [s * .32, .42, .95], [s * .32, .45, .8]], .03);
    for (const z of [-.45, .35]) k.cyl('metal', '#ffc34d', [s * .3, .16, z], .02, .02, .24);
    const side = new THREE.Shape([[-.8, .28], [.62, .28], [.86, .5], [.84, .78], [.66, .72], [.42, .56], [.05, .54], [-.3, .74], [-.62, 1.1], [-.86, 1.18]].map(q => new THREE.Vector2(...q)));
    k.add('glaze', new THREE.ExtrudeGeometry(side, { depth: .05, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), '#c4161f', { p: [s * .33 - .025, 0, 0], r: [0, -Math.PI / 2, 0], s: [1, 1, 1] });
  }
  k.box('glaze', '#a01019', [0, .32, 0], [.66, .08, 1.45], .03); k.box('glaze', '#c4161f', [0, .74, -.76], [.66, .86, .07], .03); k.box('glaze', '#c4161f', [0, .5, .72], [.66, .42, .07], .03);
  k.ball('cloth', '#8a5a33', [0, .88, -.42], .4, [.85, 1.1, .85]);
  [['#2f9657', -.16, 1.33, -.42], ['#3a7bd5', .16, 1.28, -.34], ['#ffc34d', 0, 1.36, -.55]].forEach(([c, x, y, z]) => k.box('glaze', c, [x, y, z], [.2, .2, .2], .02, { r: [.3, x * 3, .2] }));
  k.ball('cloth', '#c4161f', [0, .72, .12], .25, [1, 1.25, .9]); k.ball('cloth', '#f3b996', [0, 1.12, .15], .13);
  k.lumps('cloth', '#fffaf0', [[0, 1.0, .25, .12], [0, 1.2, .14, .11, [1.35, .45, 1.35]], [-.02, 1.5, -.06, .06]]);
  k.add('cloth', new THREE.ConeGeometry(.13, .34, 16), '#c4161f', { p: [0, 1.37, .06], r: [-.45, 0, 0] });
  return k;
}

const BULBS = ['#ff3b30', '#ffc93c', '#3ddc84', '#4aa8ff', '#ff7ad9'].map(c => new THREE.Color(c));

export class World {
  constructor(calm) {
    this.scene = new THREE.Group(); this.calm = calm; this.t = 0;
    this.makeSmoke(); this.makeSparks(); this.build(this.scene);
  }
  // Pixels per unit at one metre, for the sizes of flakes and puffs.
  px(v) { this.smoke.material.uniforms.px.value = v; this.flakes(v); }
  flakes(v) { this.snow.material.uniforms.px.value = v; }

  build(scene) {
    this.fog = new THREE.FogExp2('#1d1c3a', .0135);
    this.hutPuff = 0; this.hutTop = new THREE.Vector3(1.9, 6.15, -.7).multiplyScalar(1.15).applyAxisAngle(new THREE.Vector3(0, 1, 0), -.55).add(new THREE.Vector3(12.5, groundAt(12.5, -17) - .1, -17));
    this.sky = sky(); scene.add(this.sky);

    // Light: warm lanterns over the board, moonlight behind.
    scene.add(new THREE.HemisphereLight('#c3cffb', '#75565a', .46));
    const key = new THREE.SpotLight('#ffe0b4', 4.1, 0, .43, .75, 0);
    key.position.set(13, 13.5, 3.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3.5; key.shadow.bias = -.0004; key.shadow.normalBias = .025;
    key.shadow.camera.near = 8; key.shadow.camera.far = 36;
    const moon = new THREE.DirectionalLight('#8fa8ff', .55); moon.position.set(-9, 8, -13);
    scene.add(key, moon); this.key = key;

    const geo = new THREE.PlaneGeometry(130, 130, 200, 200).rotateX(-Math.PI / 2), a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      // Finer mesh near the board.
      const x = a.getX(i), z = a.getZ(i), r = Math.max(Math.abs(x), Math.abs(z)) / 65, k = .35 + .65 * r;
      a.setXYZ(i, x * k, groundAt(x * k, z * k), z * k);
    }
    geo.computeVertexNormals();
    const snow = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#5b6da6', roughness: .94 })); snow.receiveShadow = true; scene.add(snow);

    this.forest(); this.lamps();
    const hut = cabin().mesh(); hut.position.set(12.5, groundAt(12.5, -17) - .1, -17); hut.rotation.y = -.55; hut.scale.setScalar(1.15); hut.castShadow = false; scene.add(hut);
    const warm = new THREE.PointLight('#ff9d3c', 26, 16, 1.8); warm.position.set(10.4, 1.8, -13); scene.add(warm);
    this.village = new Village(this, groundAt);

    this.makeSleigh(); this.makeSnow();
  }

  forest() {
    const spots = [];
    for (let i = 0; i < 900 && spots.length < 150; i++) {
      const a = rand(0, 6.283), r = 15 + Math.pow(rand(), .8) * 26, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x - 11.5, z + 15.5) < 6.5 || Math.hypot(x + 9, z + 14) < 5 || KEEP.some(([a, b, d]) => Math.hypot(x - a, z - b) < d)) continue;
      if (spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 2.1)) continue;
      spots.push([x, z, rand(.9, 1.85)]);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    [.75, 1.15].forEach((snowy, v) => {
      const { geometry, materials } = treeKit(snowy).build(), mine = spots.filter((_, i) => i % 2 === v);
      const mesh = new THREE.InstancedMesh(geometry, materials, mine.length);
      mine.forEach(([x, z, s], i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, groundAt(x, z) - .15, z), q.setFromAxisAngle(up, rand(0, 6)), new THREE.Vector3(s, s * rand(.95, 1.25), s))));
      mesh.frustumCulled = false; this.scene.add(mesh);
    });

    // The big tree, dressed.
    const big = treeKit(.35), bulbs = [];
    for (let i = 0; i < 90; i++) {
      const t = i / 90, tier = Math.min(4, Math.floor(t * 5)), a = i * 2.4, r = (1.25 - tier * .24) * rand(.72, .92);
      bulbs.push([Math.cos(a) * r, .62 + tier * .62 + (1 - r / (1.32 - tier * .24)) * 1.0, Math.sin(a) * r]);
      if (i % 4 === 0) big.ball('glaze', ['#d3202b', '#ffc34d', '#eef4ff'][i / 4 % 3], [Math.cos(a + 1) * r, .5 + tier * .62, Math.sin(a + 1) * r], .085);
    }
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .13 : .32, a = i * Math.PI / 5 + Math.PI / 2; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    big.add('glow', new THREE.ExtrudeGeometry(star, { depth: .06, bevelSize: .03, bevelThickness: .04 }), '#ffd45a', { p: [0, 4.2, -.03], g: 1.7 });
    const S = 2.05, tree = big.mesh(); tree.castShadow = false; tree.scale.setScalar(S); tree.position.set(-9, groundAt(-9, -14) - .2, -14); tree.rotation.y = .45; this.scene.add(tree);
    this.bulbSpots = bulbs.map(b => new THREE.Vector3(...b).multiplyScalar(S).applyAxisAngle(up, .45).add(tree.position));
    [['#d3202b', '#ffe9c2'], ['#2a7bd6', '#ffffff'], ['#2f9657', '#ffc34d'], ['#f4e6cf', '#d3202b']].forEach(([c, r], i) => {
      const k = new Kit(), h = [.9, .65, .75, .55][i], w = [.9, 1.1, .7, .8][i];
      k.box('glaze', c, [0, h / 2, 0], [w, h, w], .04); k.box('glaze', r, [0, h / 2, 0], [.16, h + .015, w + .015], .01); k.box('glaze', r, [0, h / 2, 0], [w + .015, h + .015, .16], .01);
      for (const s of [-1, 1]) k.add('glaze', new THREE.TorusGeometry(.14, .045, 8, 18), r, { p: [s * .15, h + .1, 0], r: [0, 0, s * .5], s: [1.2, .8, 1.6] });
      const g = k.mesh(), x = -9 + [-1.6, .2, 1.9, 3.1][i], z = -14 + [2.4, 3.0, 2.3, 1.2][i]; g.castShadow = false; g.position.set(x, groundAt(x, z) - .1, z); g.rotation.y = i; this.scene.add(g);
    });
    const glow = new THREE.PointLight('#ffb25e', 14, 14, 1.8); glow.position.set(-7.6, 3, -10); this.scene.add(glow);
  }

  lamps() {
    const D = 8.6, H = 3.1, k = new Kit(), spots = [...this.bulbSpots], corners = [[-D, -D], [D, -D], [D, D], [-D, D]];
    corners.forEach(([x, z], i) => {
      const y = groundAt(x, z), s = Math.sign(x) * -1;
      k.candy([[x, y - .1, z], [x, y + 1.6, z], [x, y + H - .3, z], [x + s * .12, y + H + .1, z], [x + s * .45, y + H + .2, z], [x + s * .72, y + H - .05, z], [x + s * .74, y + H - .3, z]], .1, '#fff6ea', '#cf1b26', 13, { len: 110 });
      k.lumps('cloth', '#eef4ff', [[x, y, z, .42, [1, .55, 1]]]);
      const lx = x + s * .74, ly = y + H - .62;
      k.cyl('metal', '#ffc34d', [lx, ly + .24, z], .03, .2, .12); k.cyl('glow', '#ffb648', [lx, ly, z], .13, .11, .34, { g: 1.7 }); k.cyl('metal', '#ffc34d', [lx, ly - .2, z], .17, .13, .06);
      const [x2, z2] = corners[(i + 1) % 4], wire = [];
      for (let n = 0; n <= 24; n++) {
        const t = n / 24, p = [x + (x2 - x) * t, H - .75 - Math.sin(Math.PI * t) * 1.0, z + (z2 - z) * t]; wire.push(p);
        if (n && n < 24) spots.push(new THREE.Vector3(p[0], p[1] - .09, p[2]));
      }
      k.tube('cloth', '#1c3a2c', wire, .014, { sides: 4, len: 48 });
    });
    const mesh = k.mesh(); mesh.castShadow = false; this.scene.add(mesh);
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 10, 8).scale(1, 1.3, 1), new THREE.MeshBasicMaterial(), spots.length);
    const m = new THREE.Matrix4(); spots.forEach((p, i) => { this.bulbs.setMatrixAt(i, m.makeTranslation(p)); this.bulbs.setColorAt(i, BULBS[i % 5]); });
    this.bulbs.frustumCulled = false; this.scene.add(this.bulbs);
  }

  makeSleigh() {
    const g = this.sleigh = new THREE.Group(), s = sleighKit().mesh(false); g.add(s);
    const plain = knight(RED, false, true).build(), lead = knight(RED, true, true).build();
    this.team = [];
    for (let i = 0; i < 4; i++) for (const x of i === 3 ? [0] : [-.33, .33]) {
      const { geometry, materials } = i === 3 ? lead : plain, d = new THREE.Mesh(geometry, materials);
      d.position.set(x, 0, 1.6 + i * .95); d.userData.o = i + x; g.add(d); this.team.push(d);
    }
    const reins = new Kit(); for (const x of [-.2, .2]) reins.tube('cloth', '#5a2d18', [[x, .72, .7], [x, .66, 2.4], [x * .6, .72, 4.5]], .012, { sides: 5 });
    g.add(reins.mesh(false)); g.scale.setScalar(1.25); g.visible = false; this.scene.add(g); this.fly = null;
  }
  // One pass round the clearing. low: close by, for the end of a game.
  parade(low = false) { if (!this.fly) this.fly = { t: 0, low, a: rand(0, 6.28) }; }

  makeSnow() {
    const n = 850, pos = new Float32Array(n * 3), r = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos.set([rand(-22, 22), rand(0, 18), rand(-22, 22)], i * 3); r[i] = rand(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('r', new THREE.BufferAttribute(r, 1));
    this.snow = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 1 } },
      vertexShader: `attribute float r; uniform float t, px; varying float a;
        void main(){ vec3 p = position; p.y = mod(p.y - t*(.55 + r*.6), 18.) - .7; p.x += sin(t*.5 + r*40.)*.5; p.z += cos(t*.4 + r*70.)*.5;
          vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q;
          gl_PointSize = clamp((.045 + r*.05) * px / -q.z, 1., 14.); a = (.22 + r*.3) * smoothstep(2., 6., -q.z); }`,
      fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.93,.96,1.), a * smoothstep(.5, .12, d));
        #include <colorspace_fragment>
      }`,
    }));
    this.snow.frustumCulled = false; this.scene.add(this.snow);
  }

  // Smoke: soft puffs that swell, lean with the wind and thin out.
  makeSmoke() {
    const n = this.mn = 420, geo = new THREE.BufferGeometry(); this.mi = 0; this.mv = Array.from({ length: n }, () => ({ life: 0 }));
    this.mp = new Float32Array(n * 3).fill(-99); this.ma = new Float32Array(n * 2); this.mc = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.mp, 3)); geo.setAttribute('sa', new THREE.BufferAttribute(this.ma, 2)); geo.setAttribute('tint', new THREE.BufferAttribute(this.mc, 3));
    this.smoke = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { px: { value: 1 } },
      vertexShader: 'attribute vec2 sa; attribute vec3 tint; uniform float px; varying float a; varying vec3 c; varying float k; void main(){ vec4 q = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * q; gl_PointSize = min(sa.x * px / -q.z, 400.); a = sa.y; c = tint; k = position.x * 3. + position.z * 5.; }',
      fragmentShader: `varying float a; varying vec3 c; varying float k;
        void main(){ vec2 p = gl_PointCoord - .5; float w = atan(p.y, p.x), d = length(p) * (1. + .13*sin(w*3. + k) + .08*sin(w*5. - k*2.)); float s = smoothstep(.5, .08, d);
          gl_FragColor = vec4(c * (.82 + .3*(-p.y + .5)), a * s);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.smoke.frustumCulled = false; this.smoke.renderOrder = 5; this.scene.add(this.smoke);
  }
  puff(p, { size = .16, color = '#b9b6c8', alpha = .8, rise = .5, life = 2.2, wide = .03 } = {}) {
    const j = this.mi = (this.mi + 1) % this.mn, c = new THREE.Color(color);
    this.mp.set([p.x + rand(-wide, wide), p.y, p.z + rand(-wide, wide)], j * 3); this.mc.set([c.r, c.g, c.b], j * 3);
    this.mv[j] = { life, max: life * rand(.8, 1.2), size: size * rand(.8, 1.25), alpha, rise: rise * rand(.8, 1.2), o: rand(0, 6) }; this.mv[j].life = this.mv[j].max;
  }
  smokeStep(dt) {
    for (let j = 0; j < this.mn; j++) {
      const s = this.mv[j]; if (s.life <= 0) continue; s.life -= dt; const k = 1 - Math.max(0, s.life) / s.max;
      if (s.life <= 0) { this.mp[j * 3 + 1] = -99; this.ma[j * 2 + 1] = 0; continue; }
      this.mp[j * 3] += (.1 + .32 * k + Math.sin(this.t * 1.3 + s.o) * .12) * s.rise * dt; this.mp[j * 3 + 1] += s.rise * (1 - k * .55) * dt; this.mp[j * 3 + 2] += Math.cos(this.t + s.o) * .09 * dt;
      this.ma[j * 2] = s.size * (1 + k * 2.6); this.ma[j * 2 + 1] = s.alpha * Math.min(1, k * 7) * (1 - k) ** 1.2;
    }
    for (const q of ['position', 'sa', 'tint']) this.smoke.geometry.attributes[q].needsUpdate = true;
  }

  makeSparks() {
    const n = this.sn = 640, geo = new THREE.BufferGeometry();
    this.sp = new Float32Array(n * 3).fill(-99); this.sc = new Float32Array(n * 3); this.sv = Array.from({ length: n }, () => ({ v: new THREE.Vector3(), life: 0, max: 1, g: 6, c: new THREE.Color() })); this.si = 0;
    geo.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.sc, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    q.addColorStop(0, '#fff'); q.addColorStop(.4, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32);
    this.sparks = new THREE.Points(geo, new THREE.PointsMaterial({ size: .17, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false }));
    this.sparks.frustumCulled = false; this.scene.add(this.sparks);
  }
  burst(p, colors, n = 34, power = 1, gravity = 6) {
    for (let i = 0; i < n; i++) {
      const j = this.si = (this.si + 1) % this.sn, s = this.sv[j], a = rand(0, 6.28), u = rand(.3, 1);
      this.sp.set([p.x + rand(-.15, .15), p.y + rand(0, .3), p.z + rand(-.15, .15)], j * 3);
      s.v.set(Math.cos(a) * u * 1.7 * power, rand(1, 3.6) * power, Math.sin(a) * u * 1.7 * power); s.life = s.max = rand(.5, 1.2) * Math.sqrt(power); s.g = gravity;
      s.c.set(colors[i % colors.length]);
    }
  }

  update(dt) { this.t += dt; this.smokeStep(dt); this.sparkStep(dt); this.live(dt, this.t); }
  sparkStep(dt) {
    for (let j = 0; j < this.sn; j++) {
      const s = this.sv[j]; if (s.life <= 0) continue;
      s.life -= dt; s.v.y -= s.g * dt; const k = Math.max(0, s.life / s.max);
      if (s.life <= 0) this.sp[j * 3 + 1] = -99;
      else { this.sp[j * 3] += s.v.x * dt; this.sp[j * 3 + 1] = Math.max(-.55, this.sp[j * 3 + 1] + s.v.y * dt); this.sp[j * 3 + 2] += s.v.z * dt; }
      this.sc[j * 3] = s.c.r * k; this.sc[j * 3 + 1] = s.c.g * k; this.sc[j * 3 + 2] = s.c.b * k;
    }
    this.sparks.geometry.attributes.position.needsUpdate = this.sparks.geometry.attributes.color.needsUpdate = true;
  }

  // What keeps moving in this particular world.
  live(dt, t) {
    if (!this.calm && (this.hutPuff -= dt) < 0) { this.hutPuff = .16; this.puff(this.hutTop, { size: 1.1, alpha: .72, rise: 1.15, life: 5.5, color: '#b3aec6', wide: .15 }); }
    this.sky.material.uniforms.t.value = this.calm ? 0 : t;
    if (!this.calm) { this.snow.material.uniforms.t.value = t; this.village.live(dt, t); }
    if (!this.calm && Math.floor(t * 5) !== this.tw) {
      this.tw = Math.floor(t * 5); const c = new THREE.Color();
      for (let i = 0; i < this.bulbs.count; i++) this.bulbs.setColorAt(i, c.copy(BULBS[i % 5]).multiplyScalar(1.5 + 2.6 * (.5 + .5 * Math.sin(this.tw * .55 + i * 2.4))));
      this.bulbs.instanceColor.needsUpdate = true;
    }
    if (this.fly) {
      const f = this.fly, R = f.low ? 10 : 25, dur = f.low ? 11 : 22; f.t += dt / dur;
      if (f.t >= 1) { this.fly = null; this.sleigh.visible = false; return; }
      const pt = u => new THREE.Vector3(Math.cos(f.a + u * 6.283) * R, (f.low ? 3.4 : 8.5) + Math.sin(u * 12) * .8 + Math.pow(Math.abs(u * 2 - 1), 6) * 18, Math.sin(f.a + u * 6.283) * R);
      this.sleigh.visible = true; this.sleigh.position.copy(pt(f.t)); this.sleigh.lookAt(pt(f.t + .012));
      for (const d of this.team) { const q = t * 9 + d.userData.o * 1.7; d.position.y = Math.sin(q) * .09; d.rotation.x = Math.cos(q) * .13; }
      if (Math.random() < .7) this.burst(this.sleigh.position, ['#ffe08a', '#ffffff', '#ffb648'], 2, .5, 1.2);
    }
  }
}
