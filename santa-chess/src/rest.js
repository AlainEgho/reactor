// What pieces do while they wait: now and then one of them has a little moment of its own.
import * as THREE from 'three';
import { P, N, B, R, Q, K } from './engine.js';
import { joint, unjoint } from './pieces.js';
import { RESTS } from './norse-acts.js';
import { ORC_RESTS } from './orcs-acts.js';
import { SCOT_RESTS } from './scots-acts.js';
import { NILE_RESTS } from './nile-acts.js';
import { MARS_RESTS } from './mars-acts.js';

const sin = Math.sin, abs = Math.abs, max = Math.max, min = Math.min, hump = (t, a, b) => t <= a || t >= b ? 0 : sin((t - a) / (b - a) * Math.PI);
const hold = (t, a, b, k = .12) => max(0, min(1, (t - a) / k, (b - t) / k)), soft = x => x * x * (3 - 2 * x);
const set = (l, x = 0, y = 0, z = 0) => { if (l) l.rotation.set(x, y, z); };
const scan = t => sin(t * Math.PI * 2) * .75; // look one way, then the other
// Musket across the chest and up again.
const present = (l, w) => { if (!l.gun) return; const h = l.gun.userData.home; l.gun.rotation.set(.12 * w, 0, .08 * w); l.gun.position.set(h[0] - .12 * w, h[1] + .07 * w, h[2] + .07 * w); set(l.staff, -.55 * w, 0, -.35 * w); set(l.armL, -1.0 * w, 0, .75 * w); };

// Each act: [seconds, (limbs, t from 0 to 1, e fade in and out, x)] and returns how the whole body moves.
const look = [2.6, (l, t, e) => { set(l.head, 0, scan(t)); set(l.hat, 0, scan(t)); return { yaw: scan(t) * .16 }; }];
const ACTS = {
  war: {
    [P]: [look,
      [1.9, (l, t) => { set(l.armL, -2.55 * soft(hold(t, .05, .8)), 0, -.5 * soft(hold(t, .05, .8))); set(l.head, -.1 * hold(t, .1, .8)); }], // salute
      [2.4, (l, t) => { present(l, soft(hold(t, .05, .95, .16))); }],
      [2.88, (l, t, e) => { const w = sin(t * Math.PI * 6) * e; set(l.legL, max(0, w) * -.9); set(l.legR, max(0, -w) * -.9); set(l.armL, w * .5); return { y: abs(w) * .03, roll: w * .03 }; }], // marking time
      [2.6, (l, t, e) => { set(l.head, .32 * e + sin(t * 9) * .03, .1); return { pitch: .05 * e, squash: sin(t * Math.PI * 4) * .25 * e }; }], // nodding off, then awake
    ],
    [B]: [look, [2.2, (l, t) => { const w = soft(hold(t, .05, .85)); set(l.armL, -2.6 * w, 0, -.45 * w); set(l.head, -.08 * w); }],
      [2.8, (l, t, e) => { l.tail?.rotation.set(0, sin(t * Math.PI * 6) * .75 * e, 0); set(l.head, -.18 * e, .35 * e); return { roll: sin(t * Math.PI * 6) * .05 * e }; }]], // waving the colours
    [N]: [
      [2.4, (l, t, e, x) => { const s = max(0, sin(t * Math.PI * 7)) * e; set(l.foreL, -.75 * s); set(l.neck, .2 * e + s * .08); if (s > .9 && x.now('dust')) x.dust(.15, .3); return { roll: .02 * e }; }], // pawing the ground
      [2.2, (l, t, e, x) => { set(l.neck, sin(t * Math.PI * 6) * .24 * e, sin(t * Math.PI * 2) * .15); if (t > .5 && x.now('snort')) x.breath(.8, .6); }], // tossing its head
      [2.2, (l, t) => { const w = soft(hold(t, .05, .9)); set(l.sabre, -.25 * w, 0, sin(t * 20) * .16 * w); set(l.head, 0, .5 * w); const up = hump(t, .25, .75); set(l.foreL, -1.0 * up); set(l.foreR, -.75 * up); return { pitch: -.3 * up, y: .06 * up }; }], // rearing up
      [2.6, (l, t) => { set(l.head, 0, scan(t)); set(l.neck, 0, scan(t) * .35); }]],
    [R]: [
      [2.8, (l, t, e) => { set(l.barrel, -.2 * hump(t, 0, .5) + .13 * hump(t, .5, 1)); return { yaw: scan(t) * .28 }; }], // taking aim
      [1.8, (l, t, e, x) => { const w = sin(t * Math.PI * 4) * e; if (l.wheels) l.wheels.rotation.x = w * .3; if (x.every('smoke', .16)) x.smoke(.75, .5); return { fwd: w * .05 }; }]], // rocking on its wheels, still smoking
    [K]: [look,
      [3, (l, t, e, x) => { const w = soft(hold(t, .05, .95)); set(l.staff, (x.side > 0 ? -1.15 : -.3) * w, scan(t) * .25); set(l.head, -.05 * w, scan(t) * .6); return { yaw: scan(t) * .25 }; }], // sweeping the field with the telescope
      [2.6, (l, t, e) => { const w = sin(t * Math.PI * 6); set(l.sack, sin(t * 12) * .07 * e); set(l.head, .1 * e); return { pitch: w * .07 * e, y: max(0, w) * .035 * e }; }], // rocking on his heels
      [2, (l, t, e, x) => { const w = sin(t * Math.PI * 6) * e; if (x.side < 0) set(l.armL, -.5 * e - w * .35); else set(l.armL, w * .12); set(l.legL, max(0, w) * -.5); return { y: abs(w) * .02 }; }]], // an impatient foot
    [Q]: [look,
      [2.4, (l, t, e) => { set(l.staff, -.25 * e + sin(t * 46) * .13 * e, sin(t * 46) * .22 * e); set(l.head, .06 * e, -.3 * e); }], // fluttering her fan
      [2.2, (l, t) => { const w = hump(t, .1, .9); set(l.head, .3 * w); return { squash: .9 * w, pitch: .07 * w }; }], // a curtsy
      [2.6, (l, t, e) => ({ yaw: sin(t * Math.PI * 4) * .45 * e, roll: sin(t * Math.PI * 4) * .045 * e })]],
  },
  xmas: {
    [P]: [
      [2.4, (l, t) => { set(l.lid, -.5 * hold(t, .1, .45) - .75 * hold(t, .55, .9)); return { yaw: hold(t, .1, .45) * .35 - hold(t, .55, .9) * .35 }; }], // someone peeks out
      [1.4, (l, t, e) => { set(l.lid, -abs(sin(t * 34)) * .22 * e); return { roll: sin(t * 42) * .07 * e, y: abs(sin(t * 21)) * .04 * e }; }], // something inside wants out
      [1.5, (l, t, e, x) => { const a = hump(t, .15, .5), b = hump(t, .55, .85); set(l.lid, -.6 * a - .4 * b); if (t > .32 && x.now('pop')) x.sparkle(.7); return { y: .3 * a + .17 * b, squash: .8 * hump(t, 0, .15) + .8 * hump(t, .49, .57) }; }]],
    [B]: [look,
      [2.2, (l, t) => { const w = soft(hold(t, .05, .92)); set(l.armL, -2.7 * w, 0, -.35 * w + sin(t * 24) * .32 * w); set(l.hat, 0, 0, sin(t * 24) * .06 * w); return { roll: sin(t * 12) * .04 * w }; }], // waving
      [2.6, (l, t, e) => { set(l.staff, sin(t * Math.PI * 6) * .4 * e, 0, .12 * e); set(l.head, .12 * e, .3 * e); set(l.hat, .06 * e, .3 * e); }], // swinging the lantern
      [2, (l, t, e) => { const w = sin(t * Math.PI * 8) * e; set(l.legL, w * .6); set(l.legR, -w * .6); set(l.armL, -w * .7); set(l.hat, 0, 0, w * .16); return { y: abs(w) * .1, yaw: t * Math.PI * 2 }; }]], // a jig
    [N]: [
      [2.4, (l, t, e, x) => { const s = max(0, sin(t * Math.PI * 7)) * e; set(l.foreR, -.75 * s); set(l.head, .25 * e); if (s > .9 && x.now('dust')) x.dust(.15, .3); }],
      [2.2, (l, t, e, x) => { set(l.head, sin(t * Math.PI * 6) * .2 * e, sin(t * Math.PI * 2) * .3); set(l.earL, 0, 0, -max(0, sin(t * 30)) * .7 * e); set(l.earR, 0, 0, max(0, sin(t * 30 + 1)) * .7 * e); if (t > .45 && x.now('breath')) x.breath(1.0, .6); }],
      [1.8, (l, t, e) => { const h = abs(sin(t * Math.PI * 3)) * e; set(l.foreL, -.6 * h); set(l.foreR, -.6 * h); set(l.earL, 0, 0, -h); set(l.earR, 0, 0, h); return { y: h * .16, pitch: -.12 * h }; }], // glad hops
      [2, (l, t, e, x) => { const w = e * (x.side < 0 ? 1 : .35); set(l.hindL, (-.9 + sin(t * 44) * .35) * w); return { roll: -.14 * w, pitch: -.1 * w }; }]], // a good scratch
    [R]: [
      [1.7, (l, t, e, x) => { const a = hump(t, 0, .35), b = hump(t, .38, .75); if (t > .4 && x.now('puff')) { for (let i = 0; i < 6; i++) x.smoke(1.1, 1.1); x.sparkle(1.2); } return { squash: a * 1.3 - b * 1.1, y: b * .1 }; }], // a sooty hiccup
      [2.2, (l, t, e) => ({ roll: sin(t * Math.PI * 6) * .07 * e, yaw: sin(t * Math.PI * 3) * .14 * e })]],
    [K]: [look,
      [2.4, (l, t, e) => { const w = sin(t * 38) * e; set(l.head, -.14 * e); set(l.sack, w * .04); set(l.armL, w * .06); return { squash: w * .35, pitch: -.06 * e, y: abs(w) * .015 }; }], // a silent laugh
      [2.2, (l, t) => { const w = soft(hold(t, .05, .92)); set(l.armL, -2.5 * w, 0, -.4 * w + sin(t * 22) * .3 * w); set(l.head, 0, .25 * w); }], // a wave
      [2.4, (l, t, e) => { const h = hump(t, .2, .55) + hump(t, .6, .85) * .5; set(l.sack, .25 * h, 0, -.1 * h); set(l.staff, sin(t * Math.PI * 4) * .1 * e); return { y: h * .05, roll: -.05 * h, pitch: .08 * h }; }]], // hitching up the sack
    [Q]: [look,
      [2.6, (l, t, e) => ({ yaw: soft(t) * Math.PI * 2, y: abs(sin(t * Math.PI * 4)) * .05 * e, roll: sin(t * Math.PI * 4) * .05 * e })], // a twirl to show the lights
      [2.6, (l, t, e) => { const w = sin(t * Math.PI * 6) * e; set(l.head, 0, 0, w * .12); return { roll: w * .07, yaw: w * .2, y: abs(w) * .03 }; }]],
  },
};

export class Rest {
  constructor(o) { this.o = o; this.on = new Map(); this.wait = 1.5; this.drillIn = 14; }
  has(m) { return this.on.has(m); }
  begin(m, i, delay = 0) {
    if (this.on.has(m) || m.userData.limbs) return; const id = this.o.theme(), list = (id === 'norse' ? RESTS : id === 'orcs' ? ORC_RESTS : id === 'scots' ? SCOT_RESTS : id === 'nile' ? NILE_RESTS : id === 'mars' ? MARS_RESTS : ACTS[id])[abs(m.userData.p)]; let n = i ?? Math.floor(Math.random() * list.length); if (n === m.userData.lastAct && i === undefined) n = (n + 1) % list.length;
    m.userData.lastAct = n; const said = {}, side = Math.sign(m.userData.p), { world, S } = this.o, up = (h, f = 0) => new THREE.Vector3(0, h * S, f * S).applyAxisAngle(THREE.Object3D.DEFAULT_UP, m.rotation.y).add(m.position), snow = id === 'xmas';
    this.on.set(m, { t: -delay, len: list[n][0], fn: list[n][1], x: {
      side, now: k => said[k] ? false : said[k] = true, every: (k, s) => { const q = performance.now(); if (q - (said[k] || 0) < s * 1000) return false; said[k] = q; return true; },
      say: (k, v) => this.o.say?.(k, v), spray: h => world().burst(up(h), ['#ffffff', '#cfeaf5', '#8cc4d8'], 8, .4), puff: (h, f, color) => world().puff(up(h, f), { size: .1, alpha: .55, rise: .7, life: .9, color, wide: .05 }),
      dust: (h, f) => world().burst(up(.05, f), this.o.dust(), 7, .35), sparkle: h => world().burst(up(h), this.o.party(), 12, .55, 4),
      breath: (h, f) => { for (let i = 0; i < 4; i++) world().puff(up(h, f + i * .05), { size: .1 + i * .03, alpha: .5, rise: .18, life: 1.1, color: '#d9dbe6', wide: .02 }); },
      smoke: (h, f) => world().puff(up(h, snow ? 0 : f), { size: snow ? .3 : .11, alpha: snow ? .8 : .45, rise: .6, life: snow ? 2.2 : 1.5, color: snow ? this.o.smoke(side) : '#a59d94', wide: .04 }),
    } });
  }
  stop(m) { if (!this.on.delete(m)) return; unjoint(m); const [x, z] = this.o.home(m); m.position.set(x, 0, z); m.rotation.set(0, this.o.facing(m.userData.p), 0); m.scale.setScalar(this.o.S); }
  clear() { for (const m of [...this.on.keys()]) this.stop(m); this.wait = 1; }
  // An order to one side's front rank and flag bearers, given by the drums.
  order(what, side) {
    if (!this.go) return; const rank = (t, act, gap) => this.men.filter(m => m.userData.p === side * t && !this.on.has(m) && this.free(m)).sort((a, b) => a.position.x - b.position.x).forEach((m, i) => this.begin(m, act, i * gap));
    if (what === 'present') { rank(P, 2, .06); rank(B, 2, .1); } else rank(P, 3, 0);
  }
  // men: everyone on the board. free(m): may this one start something? go: is the board quiet enough for new ones?
  update(dt, men, free, go) {
    this.men = men; this.free = free; this.go = go;
    if (go && (this.wait -= dt) < 0) { this.wait = .35 + Math.random() * .75; const idle = men.filter(m => !this.on.has(m) && free(m)); if (this.on.size < 6 && idle.length) this.begin(idle[Math.floor(Math.random() * idle.length)]); }
    // Every so often a whole front rank does something together, one after another down the line.
    if (go && (this.drillIn -= dt) < 0) { this.drillIn = 16 + Math.random() * 14; const side = Math.random() < .5 ? 1 : -1, act = this.o.theme() !== 'xmas' ? (Math.random() < .5 ? 2 : 1) : 2; men.filter(m => m.userData.p === side * P && !this.on.has(m) && free(m)).sort((a, b) => a.position.x - b.position.x).forEach((m, i) => this.begin(m, act, i * .13)); }
    for (const [m, a] of this.on) {
      a.t += dt; if (a.t < 0) continue; const t = a.t / a.len; if (t >= 1) { this.stop(m); continue; }
      const l = joint(m), { yaw = 0, pitch = 0, roll = 0, y = 0, fwd = 0, squash = 0 } = a.fn(l, t, soft(min(1, t * 6, (1 - t) * 6)), a.x) || {}, S = this.o.S, face = this.o.facing(m.userData.p), [bx, bz] = this.o.home(m);
      m.rotation.set(pitch, face + yaw, roll); m.position.set(bx + sin(face) * fwd, y, bz + Math.cos(face) * fwd); m.scale.set(S * (1 + squash * .05), S * (1 - squash * .09), S * (1 + squash * .05));
    }
  }
}
