// What the hour and the weather do to everything that paints its own light: the sky, the ponds, the puddles, the mist and the smoke.
// With all of these at nought the picture is the sunrise the game was drawn for.
import * as THREE from 'three';
export const SUNRISE = new THREE.Vector3(-.60, .15, -.785).normalize(), SUN = SUNRISE.clone(), MOON = new THREE.Vector3(.42, .5, -.76).normalize();
export const TOD = { day: { value: 0 }, night: { value: 0 }, dusk: { value: 0 }, over: { value: 0 }, bolt: { value: 0 }, rain: { value: 0 }, haze: { value: 0 }, moon: { value: MOON } };
export const TOD_GLSL = `uniform float day, night, dusk, over, bolt, rain, haze;
  vec3 tod(vec3 c){ float g = dot(c, vec3(.3,.59,.11)); c = mix(c, g * vec3(1.12,1.28,1.42), day * .8); c = mix(c, c * vec3(1.05,.80,.92), dusk); g = dot(c, vec3(.3,.59,.11)); c = mix(c, g * vec3(.92,1.,1.08) * .82, over * .7 * (1. - night)); c = mix(c, g * vec3(.20,.29,.50), night); return c + bolt * vec3(.16,.19,.26); }`;
