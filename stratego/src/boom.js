// Things that go bang: fire, smoke, earth in the air, tracers and muzzle flashes.
import * as THREE from 'three';

const FIRE = ['#fff2c0', '#ffb347', '#ff7a2a'], V = (x, y, z) => new THREE.Vector3(x, y, z);
// A ball of fire and a ring of dust that runs out over the map.
export function fireball(world, stage, p, size = 1, dust = true) {
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { u: { value: 0 } }, vertexShader: '#include <hills>\nuniform float u; varying vec3 q; varying float f, g; float w(vec3 p){ return sin(p.x * 7. + u * 5.) * sin(p.y * 8. - u * 6.) * sin(p.z * 7.5 + u * 4.); } void main(){ q = position; float k = 1. + w(position) * .26 * (.5 + u); vec4 m = viewMatrix * lift(modelMatrix * vec4(position * k, 1.)); f = abs(dot(normalize(normalMatrix * normal), normalize(-m.xyz))); g = (modelMatrix * vec4(position * k, 1.)).y; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float u; varying vec3 q; varying float f, g; float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } float n3(vec3 p){ vec3 i = floor(p), e = fract(p); e = e * e * (3. - 2. * e); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), e.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), e.x), e.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), e.x), mix(h3(i + vec3(0,1,1)), h3(i + 1.), e.x), e.y), e.z); } void main(){ vec3 v = q * 7. - vec3(0., u * 5., 0.) + 40.; float n = n3(v) * .6 + n3(v * 2.3) * .4, h = clamp(f * .75 - u * 1.3 + n * .85, 0., 1.); vec3 c = mix(vec3(.10,.05,.04), vec3(1.5,.30,.04), smoothstep(.05, .4, h)); c = mix(c, vec3(3.2,1.7,.5), smoothstep(.4, .8, h)); gl_FragColor = vec4(c, smoothstep(.05, .6, f + (n - .5) * .5) * smoothstep(1., .5, u + (1. - n) * .25) * smoothstep(.02, .35, g)); }' }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffdca0', transparent: true, depthWrite: false, opacity: dust ? .8 : 0 })); ball.position.copy(p).setY(p.y + .7 * size); ball.renderOrder = 6; ring.position.copy(p).setY(p.y + .05); ring.renderOrder = 5; world.scene.add(ball, ring);
  stage.tween(.8, t => { const k = 1 - (1 - t) ** 3; ball.scale.setScalar((.3 + k * 2.1) * size); ball.position.y = p.y + (.7 + t * .9) * size; ball.material.uniforms.u.value = t; ring.scale.setScalar((.3 + k * 3.4) * size); ring.material.opacity = dust ? .8 * (1 - t) : 0; }, t => t).then(() => { world.scene.remove(ball, ring); for (const m of [ball, ring]) { m.geometry.dispose(); m.material.dispose(); } });
}
// Heat, a flash, a fountain of earth and a column of smoke. size 1 is a bomb from an aeroplane.
export function blast({ stage, world, sound }, p, size = 1, { earth = true, quiet = false, shake = 1 } = {}) {
  const n = Math.max(.35, size); if (!quiet) sound.play('bomb', size); fireball(world, stage, p, size * .8, false); world.flash.position.copy(p).setY(p.y + 1); world.flash.intensity = 120 * size; stage.jolt = Math.max(stage.jolt, 1.7 * size * shake);
  world.burst(p.clone().setY(p.y + .3), [...FIRE, '#ffffff', '#ff5a1a'], 70 * n, 1.35 * Math.sqrt(size), 5); if (earth) world.burst(p.clone().setY(p.y + .1), ['#6b4a2a', '#3c2a1c', '#a4804f', '#54412c'], 90 * n, 1.7 * Math.sqrt(size), 7);
  for (let i = 0; i < 26 * n; i++) { const r = i / 26 / n, q = i * 2.4; world.puff(p.clone().add(V(Math.cos(q) * r * .8 * size, (.15 + (1 - r) * 1.7) * size, Math.sin(q) * r * .8 * size)), { size: (.55 + (1 - r) * .45) * size, alpha: .72, rise: .8 + (1 - r) * .9, life: i % 5 ? 1.6 + 1.6 * size : .55, color: i % 5 ? (i % 2 ? '#574d45' : '#6d6055') : '#d9843a', wide: .18 * size }); }
}
// A bomb in the pond: a white column that hangs in the air and rains down again.
export function plume({ stage, world, sound }, p) {
  sound.play('bomb', .5); sound.play('splash'); stage.jolt = Math.max(stage.jolt, 1); const W = ['#ffffff', '#d5e8f2', '#9cc3d6']; for (const [n, f, g] of [[90, 1.5, 6], [70, 2.1, 7.5], [40, .9, 6]]) world.burst(p, W, n, f, g); for (let i = 0; i < 26; i++) world.puff(p.clone().add(V(0, i * .085, 0)), { size: .5 - i * .008, alpha: .55, rise: .5 + i * .03, life: 1.5, color: '#dfeaf0', wide: .16 });
}
const line = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5), hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.6, .9), transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending });
// One glowing round from a to b.
export function tracer({ stage, world }, a, b, { speed = 13, long = .32, wide = .014 } = {}) {
  const m = new THREE.Mesh(line, hot), d = b.clone().sub(a), dist = d.length(); d.normalize(); m.position.copy(a); m.lookAt(b); m.renderOrder = 6; world.scene.add(m);
  stage.tween(Math.max(.05, (dist + long) / speed), t => { const h = t * (dist + long), s = Math.max(0, h - long), e = Math.min(dist, h); m.position.copy(a).addScaledVector(d, s); m.scale.set(wide, wide, Math.max(.01, e - s)); }, t => t).then(() => world.scene.remove(m));
}
let spike; const flare = () => spike ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); const q = g.createRadialGradient(0, 0, 0, 0, 0, 62); q.addColorStop(0, '#fff'); q.addColorStop(.3, 'rgba(255,214,120,.95)'); q.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = q; for (let i = 0; i < 7; i++) { g.rotate(.9); g.beginPath(); g.moveTo(-9, 0); g.lineTo(0, 30 + i % 3 * 16); g.lineTo(9, 0); g.fill(); } g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export function flash({ stage, world }, p, size = .3, light = 1) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: flare(), color: new THREE.Color(2.4, 2.1, 1.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, rotation: Math.random() * 6 })); m.position.copy(p); m.renderOrder = 7; world.scene.add(m); world.flash.position.copy(p); world.flash.intensity = Math.max(world.flash.intensity, 26 * size * light);
  stage.tween(.09, t => { m.scale.setScalar(size * (.7 + t * .7)); m.material.opacity = 1 - t * .7; }, t => t).then(() => { world.scene.remove(m); m.material.dispose(); });
}
