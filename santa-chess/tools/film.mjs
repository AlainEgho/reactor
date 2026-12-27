// Films the game playing itself, one battle at a time: node tools/film.mjs world out-folder [fps] [still every n seconds instead of a film]
// Time stands still between two pictures, so the film is smooth on any computer; the sounds are reckoned on the same clock and come out as a wav.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core');
const [, , world, out, fps = '60', still] = process.argv, FPS = +fps; mkdirSync(out, { recursive: true });
export const PLAN = {
  xmas: { hash: 'christmas', len: 13, fights: [4.3, 7.3, 10.2], sub: 'Santa against the Grinch', big: true, az: .75, el: 13, title: [2.55, 5.4] },
  war: { hash: 'waterloo', len: 11.4, fights: [2.8, 5.8, 8.6], sub: 'Napoleon against Wellington', az: -.7, el: 12 },
  scots: { hash: 'scotland', len: 11.4, fights: [2.8, 5.8, 8.6], sub: 'William Wallace against Edward Longshanks', az: .55, el: 11 },
  norse: { hash: 'viking', len: 11.4, fights: [2.8, 5.8, 8.6], sub: 'Odin against Loki', az: -.5, el: 7, y: 2.4 },
  orcs: { hash: 'orc', len: 11.4, tail: 3.6, fights: [2.8, 5.8, 8.6], sub: 'The last kingdom against the orcs', az: .5, el: 8, y: 2.3 },
};
const plan = { title: [.45, 3.9], y: 1.3, ...PLAN[world], moves: JSON.parse(readFileSync(new URL('film-games.json', import.meta.url)))[world] };
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }), errs = []; p.setDefaultTimeout(90000); p.on('pageerror', e => errs.push(e.stack.slice(0, 400))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.addInitScript(secs => {
  const now = performance.now.bind(performance), T = window.__T = { on: false, t: 0, base: 0, jobs: new Map(), n: 1e6 };
  performance.now = () => T.on ? T.base + T.t * 1000 : now(); const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
  window.setTimeout = (f, ms = 0, ...a) => { if (!T.on) return st(f, ms, ...a); T.jobs.set(++T.n, { at: T.t + ms / 1000, f: () => f(...a) }); return T.n; }; window.clearTimeout = id => { if (!T.jobs.delete(id)) ct(id); };
  T.start = () => { T.base = now(); T.on = true; }; T.run = () => { for (const [id, j] of [...T.jobs]) if (j.at <= T.t) { T.jobs.delete(id); j.f(); } };
  window.AudioContext = function () { const c = new OfflineAudioContext(2, Math.ceil(48000 * secs), 48000); for (const [k, v] of Object.entries({ currentTime: () => T.t, state: () => 'running' })) Object.defineProperty(c, k, { get: v }); c.resume = c.suspend = async () => {}; T.ac = c; return c; };
}, plan.len + (plan.tail || 0));
await p.goto(new URL('../index.html', import.meta.url).href + '#' + plan.hash); await p.waitForSelector('body.ready'); await p.waitForTimeout(3500); // every figure ready before the clock stops
await p.evaluate(async plan => {
  const G = sleighmate, S = G.stage, T = window.__T, r = S.renderer, $ = id => document.getElementById(id); r.setAnimationLoop(null);
  const n = plan.moves.length - 3; G.begin(plan.moves.slice(0, n), { mode: 'two', level: 'easy', human: 1 });
  const h1 = getComputedStyle(document.querySelector('#menu h1')), head = h1.fontFamily, weight = h1.fontWeight, text = getComputedStyle(document.body).fontFamily, name = document.querySelector('#menu h1').textContent.trim();
  await Promise.all([`${weight} 100px ${head}`, `400 40px ${text}`, `700 40px ${text}`].map(f => document.fonts.load(f)));
  const V = (x, y, z) => ({ x, y, z }), at = q => { const m = [...G.men.values()][0]; void m; return V((q & 7) - 3.5, 0, 3.5 - (q >> 4)); }, soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  // where the camera goes for a fight: across the two of them, from the side where the fewest others stand in the way
  const shot = m => {
    const side = G.game.pos.side; // the winner turns his face to the other army afterwards: film from there
    const f = at(m & 127), t = at((m >> 7) & 127), d = Math.hypot(t.x - f.x, t.z - f.z), w = V((t.x - f.x) / d, 0, (t.z - f.z) / d), c = V(t.x - w.x * .42, .74, t.z - w.z * .42); let best = null; const D0 = 4.3;
    const others = [...G.men.values()].filter(q => Math.hypot(q.position.x - f.x, q.position.z - f.z) > .3 && Math.hypot(q.position.x - t.x, q.position.z - t.z) > .3).map(q => [q.position.x, q.position.z, Math.abs(q.userData.p) > 4 ? .5 : .42]);
    for (const s of [-1, 1]) for (let a = -.75; a <= .76; a += .15) for (const up of [1.5, 2.1, 2.8]) { const k = Math.cos(a), q = Math.sin(a), n = V(-w.z * s * k + w.x * q, 0, w.x * s * k + w.z * q), D = D0; let bad = Math.abs(a) * .5 + (up - 1.5) * .55 + Math.max(0, n.z * side + .15) * 1.1; for (const [x, z, R] of others) { const u = ((x - c.x) * n.x + (z - c.z) * n.z), off = Math.abs((x - c.x) * n.z - (z - c.z) * n.x); if (u < .3 || u > D + .4) continue; const line = .74 + (up - .74) * u / D, top = 1.45; if (line < top + .25) bad += off < R + .35 ? 2.2 : off < R + .7 ? .5 : 0; } if (!best || bad < best.bad) best = { bad, n, up, D }; }
    // whoever still stands before the lens steps out of the picture until the next one
    for (const q of G.men.values()) { q.visible = true; const X = q.position.x - c.x, Z = q.position.z - c.z, u = X * best.n.x + Z * best.n.z, off = Math.abs(X * best.n.z - Z * best.n.x), me = Math.hypot(q.position.x - f.x, q.position.z - f.z) < .3 || Math.hypot(q.position.x - t.x, q.position.z - t.z) < .3; if (!me && u > .3 && off < .95 + .35 * (1 - u / D0) && u < D0 + 1) q.visible = false; }
    return { c, w, ...best };
  };
  let cut = null, cutAt = 0, k = 0; const place = S.place.bind(S), look = window.__look = {};
  S.place = (cam, s, shift) => {
    place(cam, s, shift); if (cam !== S.camera) return; cam.clearViewOffset(); const t = T.t, j = S.jolt > .02 ? S.jolt * .018 : 0, sx = Math.sin(t * 71) * j, sy = Math.cos(t * 93) * j;
    if (!cut) { const u = t / 5, a = plan.az + u * .42, e = (plan.el + u * 4) * Math.PI / 180, D = 14.6 - u * 3.4; cam.position.set(Math.sin(a) * Math.cos(e) * D, plan.y + Math.sin(e) * D, Math.cos(a) * Math.cos(e) * D); cam.lookAt(0, plan.y - .1, 0); }
    else { const u = Math.min(1, (t - cutAt) / 3), D = cut.D + .35 - soft(u) * .75, q = -.45 + u * .8; cam.position.set(cut.c.x + cut.n.x * D + cut.w.x * q + sx, cut.up - soft(u) * .15 + sy, cut.c.z + cut.n.z * D + cut.w.z * q); cam.lookAt(cut.c.x + sx, cut.c.y + sy, cut.c.z); }
    cam.updateMatrixWorld();
  };
  const C = document.createElement('canvas'), g = C.getContext('2d', { alpha: false }); C.width = 1920; C.height = 1080; const fade = (t, a, b) => soft((t - a) / .45) * soft((b - t) / .45);
  const write = (s, x, y, size, font, a, { align = 'left', col = '#fff6e2', w = weight } = {}) => { g.globalAlpha = a; g.font = `${w} ${size}px ${font}`; g.textAlign = align; g.shadowColor = 'rgba(8,5,3,.9)'; g.shadowBlur = size * .28; g.shadowOffsetY = size * .04; g.fillStyle = col; g.fillText(s, x, y); g.shadowBlur = size * .06; g.fillText(s, x, y); g.shadowColor = 'transparent'; g.globalAlpha = 1; };
  const paint = () => {
    const t = T.t; g.drawImage(r.domElement, 0, 0, 1920, 1080); const a = fade(t, ...plan.title);
    if (a > 0) { const q = g.createLinearGradient(0, 760, 0, 1080); q.addColorStop(0, 'rgba(10,6,4,0)'); q.addColorStop(1, `rgba(10,6,4,${.62 * a})`); g.fillStyle = q; g.fillRect(0, 760, 1920, 320); const y = (1 - soft((t - plan.title[0]) / .6)) * 26; write(name, 96, 940 + y, 118, head, a); write(plan.sub, 100, 1006 + y, 42, text, a, { w: 400, col: '#f3e2ba' }); }
    if (plan.big) { const o = fade(t, .15, 2.4); if (o > 0) { g.fillStyle = `rgba(12,8,16,${.3 * o})`; g.fillRect(0, 0, 1920, 1080); const z = 1 + t * .012; g.save(); g.translate(960, 470); g.scale(z, z); write('One chess game.', 0, 0, 150, head, o, { align: 'center' }); write('Five battles.', 0, 158, 150, head, o * soft((t - .7) / .4), { align: 'center', col: '#ffd76a' }); g.restore(); } }
    const el = $('hoho'); if (el.classList.contains('on')) { const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform); if (m) { const s = el.textContent; g.font = `700 40px ${head}`; g.textAlign = 'center'; const w = g.measureText(s).width / 2 + 28, x = Math.max(w + 20, Math.min(1900 - w, +m[1])), y = Math.max(110, +m[2] - 34); g.fillStyle = '#fbf3df'; g.beginPath(); g.roundRect(x - w, y - 34, w * 2, 66, 16); g.fill(); g.beginPath(); g.moveTo(x - 14, y + 30); g.lineTo(x + 14, y + 30); g.lineTo(x, y + 52); g.fill(); g.fillStyle = '#8c1f27'; g.fillText(s, x, y + 13); } }
  };
  T.start(); G.sound.on = true; G.sound.wake(); G.sound.setMusic(true); const base = performance.now(); S.last = base - 16;
  const real = S.composer.render.bind(S.composer), none = () => {}; let drawn = -1;
  // one step of the clock; shown = whether anybody looks
  window.__step = async (dt, shown) => {
    T.t += dt; if (k < 3 && T.t >= plan.fights[k] && !G.busy && T.t < plan.len) { const m = plan.moves[n + k]; cut = shot(m); cutAt = T.t; window.__log = [...(window.__log || []), [+T.t.toFixed(2), +cut.bad.toFixed(2), cut.up]]; k++; G.play(m); }
    T.run(); S.slow = 0; S.composer.render = shown ? real : none; S.tick(performance.now()); for (let i = 0; i < 8; i++) await null; if (shown) paint(); return shown ? C.toDataURL('image/jpeg', .95).slice(23) : 0;
  };
}, plan);
const N = Math.round(plan.len * FPS), dt = 1 / FPS, t0 = Date.now(), film = `${out}/${world}.mp4`;
const ff = still ? null : spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', fps, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', film], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let i = 1; i <= N; i++) {
  const want = !still || i % Math.round(+still * FPS) === 0, s = await p.evaluate(([d, w]) => window.__step(d, w), [dt, want]); if (!want) continue; const buf = Buffer.from(s, 'base64');
  if (still) writeFileSync(`${out}/${world}-${String(Math.round(i / Math.round(+still * FPS))).padStart(2, '0')}.jpg`, buf); else { if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (i === Math.round(FPS * (plan.big ? 2.5 : .4))) writeFileSync(`${out}/${world}-card.jpg`, buf); }
}
if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
for (let i = 0; i < (plan.tail || 0) * FPS; i++) await p.evaluate(d => window.__step(d, false), dt);
if (!still) { // the sound
  const wav = await p.evaluate(async () => { const b = await window.__T.ac.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1), o = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = L[i]; o[i * 2 + 1] = R[i]; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }); writeFileSync(`${out}/${world}.f32`, Buffer.from(wav, 'base64'));
}
console.log(world, `${((Date.now() - t0) / 1000).toFixed(0)} s, ${N} pictures`, 'shots [time, obstruction, height]', JSON.stringify(await p.evaluate(() => window.__log)), errs.slice(0, 3).join('\n') || 'no errors'); await b.close();
