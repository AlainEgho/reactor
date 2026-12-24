// How each piece gets from square to square.
import * as THREE from 'three';
import { P, N, B, R, Q, K } from './engine.js';
import { joint, unjoint } from './pieces.js';

const TAU = Math.PI * 2, PRINT = { [P]: 'box', [N]: 'hooves', [B]: 'boots', [R]: 'box', [Q]: 'sweep', [K]: 'boots' };
const smooth = t => t * t * (3 - 2 * t), clamp = THREE.MathUtils.clamp;
const turnTo = (a, b, k) => a + (((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI) * k;

export function walkTime(type, dist) { return type === N ? 1.05 : clamp(.42 + dist * (type === R ? .17 : .14), .55, 1.45); }

// step(n, position) runs at every footfall, frame(t) on every frame.
export function walk(stage, mesh, type, target, { sec, pounce = false, step, frame }) {
  const a = mesh.position.clone().setY(0), d = target.clone().sub(a), dist = d.length(), dir = d.clone().normalize(), yaw0 = mesh.rotation.y, yaw1 = Math.atan2(dir.x, dir.z), S = mesh.scale.x;
  const steps = type === N ? 1 : Math.max(1, Math.round(dist * ({ [P]: 1, [R]: .8, [B]: 1.6, [K]: 2, [Q]: 2.5 }[type]))), limb = stage.calm ? {} : joint(mesh); let done = 0;
  const rot = (name, x = 0, z = 0) => limb[name] && limb[name].rotation.set(x, 0, z);
  return stage.tween(sec, t => {
    const u = type === N ? smooth(clamp((t - .16) / .68, 0, 1)) : smooth(t), ph = u * steps, up = Math.abs(Math.sin(Math.PI * ph)), n = Math.floor(ph + .001), env = Math.min(1, t * 7, (1 - t) * 7);
    let y = 0, pitch = 0, roll = 0, sx = 1, sy = 1, yaw = turnTo(yaw0, yaw1, Math.min(1, t * 6, (1 - t) * 6));
    if (type === P) { y = up * .34; sy = 1 + (up - .45) * .22 * env; sx = 1 - (up - .45) * .12 * env; roll = Math.sin(ph * Math.PI) * .1; if (limb.lid) { limb.lid.rotation.x = -up * .75; limb.lid.position.y = .43 + up * .05; } }
    if (type === R) { y = up * .2; roll = Math.sin(ph * Math.PI) * .13; sy = 1 + (up - .6) * .16 * env; sx = 1 - (up - .6) * .1 * env; }
    if (type === B) { y = up * .16; pitch = .16 * env; roll = Math.sin(ph * Math.PI) * .07; const w = Math.sin(ph * Math.PI) * env; rot('legL', w * .85); rot('legR', -w * .85); rot('armL', -w * .9 - .2 * env); rot('staff', w * .45); rot('hat', -.16 * env - up * .12, w * .2); }
    if (type === Q) { y = .05 * env; yaw += smooth(t) * TAU * Math.max(1, Math.round(dist / 4)); roll = Math.sin(t * Math.PI * 3) * .07 * env; }
    if (type === K) { y = up * .075; const w = Math.sin(ph * Math.PI) * env; roll = w * .12; pitch = .07 * env; rot('legL', w * .75); rot('legR', -w * .75); rot('armL', -w * .55); rot('staff', w * .28); rot('sack', w * .14, -w * .16); }
    if (type === N) {
      const crouch = Math.sin(Math.PI * clamp(t / .18, 0, 1)), air = clamp((t - .16) / .68, 0, 1), arc = Math.sin(Math.PI * air), land = Math.sin(Math.PI * clamp((t - .84) / .16, 0, 1));
      y = arc * 1.55; pitch = -Math.cos(Math.PI * air) * .5 * (air > 0 && air < 1 ? 1 : 0) * Math.min(1, arc * 3); sy = 1 - crouch * .14 - land * .16; sx = 1 + crouch * .07 + land * .08;
      const g = Math.sin(t * 24) * arc; rot('foreL', -1.05 * arc + g * .35); rot('foreR', -.85 * arc - g * .35); rot('hindL', .95 * arc - g * .35); rot('hindR', .8 * arc + g * .35); rot('tail', -.6 * arc, Math.sin(t * 40) * .6); rot('earL', 0, -arc * 1.1); rot('earR', 0, arc * 1.1);
    }
    if (pounce && type !== N) y += Math.sin(Math.PI * clamp((t - .55) / .45, 0, 1)) * .75;
    mesh.position.set(a.x + d.x * u, y, a.z + d.z * u); mesh.rotation.set(pitch, yaw, roll); mesh.scale.set(S * sx, S * sy, S * sx);
    while (done < n) { done++; step?.(done, mesh.position, dir, PRINT[type]); }
    frame?.(u);
    if (t >= 1) { unjoint(mesh); mesh.position.copy(target); mesh.rotation.set(0, yaw0, 0); mesh.scale.setScalar(S); }
  }, t => t);
}
