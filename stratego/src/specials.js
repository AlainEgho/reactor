// The three special weapons as you see them: the sweep of the radar, the missile and the smoke. What they do is in engine.js.
// At Waterloo they are a spyglass and one of Congreve's rockets, which the British really fired there.
import * as THREE from 'three';
import { WW2 } from './era.js';
import { blast } from './boom.js';
import { wreck } from './battle44.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const WEAPON = WW2 ? { radar: 'Radar', missile: 'Tomahawk', smoke: 'Smoke' } : { radar: 'Spyglass', missile: 'Rocket', smoke: 'Smoke' };
export const ICON = {
  radar: WW2 ? '<path d="M12 12 18.4 5.6M12 3a9 9 0 1 0 9 9M12 7.5a4.5 4.5 0 1 0 4.5 4.5"/><circle cx="12" cy="12" r="1"/>' : '<path d="m3.5 15.5 3 4 5-3.4-3.2-4.3zM8.3 11.8l3.2 4.3 5-3.5-2.8-3.7zM13.7 8.9l2.8 3.7 4.2-3-2.2-3z"/>',
  missile: WW2 ? '<path d="M20.5 3.5c-3.5 0-6 1.2-8 3.2L6 13.2l4.8 4.8 6.5-6.5c2-2 3.2-4.5 3.2-8zM8.5 10.7 4.5 11l-1.5 3 3 -.8M13.3 15.5 13 19.5l-3 1.5.8-3M6.5 17.5l-2.5 2.5"/>' : '<path d="M20.5 3.5c-3 0-4.7.8-6 2.1l-3 3 3.9 3.9 3-3c1.3-1.3 2.1-3 2.1-6zM13.4 10.6 3.5 20.5M7.5 12.5l-2.5.5M11.5 16.5l-.5 2.5"/>',
  smoke: '<path d="M7 18.5a4 4 0 0 1-.6-7.950A5.5 5.5 0 0 1 17 9.3a4.6 4.6 0 0 1 .5 9.2zM8.5 15c1.5-1.3 3-1.3 4 0s2.3 1.2 3.5 0"/>',
  mud: '<path d="M7 4.5c-1.5 2.3-2.2 3.5-2.2 4.6a2.2 2.2 0 0 0 4.4 0c0-1.1-.7-2.3-2.2-4.6zM16 3.5c-1.7 2.6-2.5 4-2.5 5.2a2.5 2.5 0 0 0 5 0c0-1.2-.8-2.6-2.5-5.2zM3 16c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
  mist: '<path d="M4 7h11M18 7h2M3 11h4M10 11h11M5 15h13M4 19h3M10 19h9"/>',
};

const SCAN = { transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec2 w; uniform float u, glass, side, hit; uniform vec2 goal; void main(){
    float edge = 1. - smoothstep(4.8, 5.4, max(abs(w.x), abs(w.y))), fade = smoothstep(0., .08, u) * smoothstep(1., .86, u), d = length(w - goal);
    if (glass > .5) { float R = mix(5., .82, smoothstep(0., .62, u)), rim = smoothstep(.075, .03, abs(d - R)); gl_FragColor = vec4(mix(vec3(.03,.02,.01), vec3(1.,.74,.32), rim), fade * edge * max(rim, smoothstep(R, R + .06, d) * .62)); return; }
    vec2 v = w - vec2(0., side * 5.3); float r = length(v), a = atan(v.x, -side * v.y), beam = mix(-1.5, 1.5, clamp(u / .62, 0., 1.)), back = beam - a;
    float trail = step(0., back) * exp(-back * 2.6) * step(u, .8) + smoothstep(.035, 0., abs(back) * r * .4) * .9, rings = smoothstep(.05, .015, abs(mod(r + 1., 2.) - 1.)) * .3;
    float q = max(0., u - hit) / max(.001, 1. - hit), blip = step(hit, u) * (smoothstep(.07, .02, abs(d - mix(1.7, .5, min(1., q * 2.6)))) * 1.3 + smoothstep(.55, .1, d) * .55 * (.6 + .4 * sin(q * 40.)));
    gl_FragColor = vec4(vec3(.32, 1., .48) * 1.25, fade * edge * clamp(trail * .5 + rings + blip, 0., .95)); }` };
// The beam goes once over the whole field and stays on the one it was looking for.
export async function scan({ stage, world, sound }, p, side) {
  if (stage.calm) return stage.wait(.3); sound.play('radar'); const a = Math.atan2(p.x, -side * (p.z - side * 5.3)), m = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 10.8).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...SCAN, uniforms: { u: { value: 0 }, glass: { value: WW2 ? 0 : 1 }, side: { value: side }, goal: { value: new THREE.Vector2(p.x, p.z) }, hit: { value: (a + 1.5) / 3 * .62 } } }));
  m.position.y = .035; m.renderOrder = 4; world.scene.add(m); await stage.tween(2, t => { m.material.uniforms.u.value = t; }, t => t); world.scene.remove(m); m.geometry.dispose(); m.material.dispose();
}

let made; function body() { // nose to +z
  if (made) return made.clone(); const g = new THREE.Group(), mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .25, ...o }), add = (geo, m, ...p) => { const q = new THREE.Mesh(geo, m); q.position.set(...p); q.castShadow = true; g.add(q); return q; }, tube = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 18).rotateX(Math.PI / 2);
  if (WW2) { const w = mat('#dfe3e4'), d = mat('#3d4348'); add(tube(.085, .085, .92), w, 0, 0, 0); add(new THREE.SphereGeometry(.085, 18, 12).scale(1, 1, 1.9), w, 0, 0, .46); add(tube(.088, .088, .05), mat('#b3262a'), 0, 0, .3); add(new THREE.BoxGeometry(.82, .014, .13), d, 0, 0, -.02); for (const r of [0, 1]) add(new THREE.BoxGeometry(.4, .014, .12), d, 0, 0, -.42).rotation.z = r * Math.PI / 2 + Math.PI / 4; add(tube(.06, .075, .07), mat('#15181a'), 0, 0, -.49); }
  else { const iron = mat('#4a4642', { metalness: .6 }), wood = mat('#a77a45', { metalness: 0, roughness: .9 }); add(tube(.075, .075, .46), iron, 0, 0, .3); add(new THREE.ConeGeometry(.075, .2, 18).rotateX(Math.PI / 2), iron, 0, 0, .63); add(new THREE.BoxGeometry(.028, .028, 1.5), wood, 0, -.085, -.35); }
  return (made = g).clone();
}
// It comes in low from its own side, climbs, and drops on the target. m: the piece that is hit.
export async function strike({ stage, world, sound }, m, side, kind) {
  const c = { stage, world, sound }, p = m.position.clone(); if (stage.calm) { m.visible = false; return stage.wait(.3); }
  const r = body(), a = V(p.x * .45 + (p.x > 0 ? -1.6 : 1.6), 1.3, side * 9.6), b = V(p.x * .8, WW2 ? 4.4 : 5, p.z + side * 2.6), z = p.clone().setY(.25), path = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, .5).setY(WW2 ? 2.4 : 3.4), b, z]), T = 1.65; world.scene.add(r); sound.play('missile'); let last = 0;
  await stage.tween(T, t => {
    const u = Math.min(1, t * .8 + t * t * .2); path.getPoint(u, r.position); r.lookAt(path.getPoint(Math.min(1, u + .01)).addScaledVector(path.getTangent(u), .2)); if (!WW2) r.rotateZ(t * 26);
    const tail = r.position.clone().addScaledVector(path.getTangent(u), -.62); if (t - last > .011) { last = t; world.puff(tail, { size: .2 + Math.random() * .1, alpha: .7, rise: .12, life: 1.5, color: '#dcd8d0', wide: .03 }); world.puff(tail, { size: .15, alpha: .9, rise: 0, life: .16, color: '#ffb04a', wide: .01 }); world.burst(tail, ['#fff2c0', '#ffb347', '#ff7a2a'], 2, .22, 1); }
  }, t => t);
  world.scene.remove(r); stage.jolt = Math.max(stage.jolt, 2); if (WW2) { blast(c, p, .75, { quiet: true }); await wreck({ ...c, m, away: V(0, 0, -side), kind }); } else { blast(c, p, .95); m.visible = false; await stage.wait(.8); }
  for (let i = 0; i < 14; i++) world.puff(p.clone().add(V((i % 4 - 1.5) * .14, .1 + i * .07, (i % 3 - 1) * .14)), { size: .55, alpha: .6, rise: .7, life: 3.2, color: i % 2 ? '#4b433d' : '#5e554d', wide: .1 });
}
// A thick white bank over all of these places; while nobody can see anything, change() moves people about.
export async function screen({ stage, world, sound }, places, change) {
  if (stage.calm) { change(); return stage.wait(.3); } sound.play('smoke'); const cloud = (n, life) => { for (const p of places) for (let i = 0; i < n; i++) { const q = i * 2.4 + p.x, r = .5 * Math.sqrt((i + .5) / n); world.puff(p.clone().add(V(Math.cos(q) * r, .12 + (i % 5) * .24, Math.sin(q) * r)), { size: .95, alpha: .95, rise: .1 + (i % 3) * .05, life: life + (i % 4) * .2, color: i % 3 ? '#eceae4' : '#d5d3ce', wide: .06 }); } };
  cloud(7, 1.8); await stage.wait(.28); cloud(9, 2.1); await stage.wait(.4); cloud(8, 2); change(); await stage.wait(1.25);
}
// In the mist a man goes unseen: a few wisps, one of them where he went and the others anywhere.
export async function drift({ stage, world, sound }, places) { if (stage.calm) return stage.wait(.2); sound.play('drift'); for (const p of places) for (let i = 0; i < 6; i++) world.puff(p.clone().add(V((i % 3 - 1) * .24, .15 + i * .13, (i % 2 - .5) * .4)), { size: .8, alpha: .75, rise: .12, life: 1.9, color: '#c9ced4', wide: .1 }); await stage.wait(.75); }
