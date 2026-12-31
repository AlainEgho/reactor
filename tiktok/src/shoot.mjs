// Films the real game frame by frame on a clock of its own, so every frame is sharp whatever the machine can do.
// Usage: node shoot.mjs <shot> [--every N]   (N>1: only stills, to look at)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { SHOTS } from './shots.mjs';
const require = createRequire('D:/Omtech/workspace/omtech-agent-portal/package.json');
const { chromium } = require('playwright-core');
const FPS = 60, W = 1080, H = 1920, WORK = 'D:/supa/tiktok/work';
const args = process.argv.slice(2), every = args.includes('--every') ? +args[args.indexOf('--every') + 1] : 1;
const names = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--every');
const html = readFileSync('D:/supa/stratego/index.html');
const srv = createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(html); }).listen(0); await new Promise(r => srv.once('listening', r));
const url = `http://127.0.0.1:${srv.address().port}/`;

function shim(b) {
  const mem = {}, put = (k, v) => { mem['hiddenhand:' + k] = JSON.stringify(v); };
  for (const [k, v] of Object.entries({ era: b.era || 1944, armies: b.armies || ['us', 'ge'], near: true, faces: false, sound: true, songs: false, music: false, 'live-weather': false, time: 'live', ...b.set })) put(k, v);
  Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } });
  let s = b.seed || 7; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), F = window.FILM = { held: false, game: 0, out: 0, ask: null, log: [], raf: new Map(), n: 1e9, timers: [] };
  performance.now = () => F.held ? F.game : real();
  window.requestAnimationFrame = f => { if (!F.held) return raf(t => { if (F.held) F.raf.set(++F.n, f); else f(t); }); F.raf.set(++F.n, f); return F.n; };
  window.cancelAnimationFrame = i => { F.raf.delete(i); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!F.held) return st(f, ms, ...a); F.timers.push([F.game + ms, () => f(...a)]); return ++F.n; };
  F.breathe = () => new Promise(r => st(r, 0));
  F.hold = () => { F.game = real(); F.held = true; };
  F.step = async ms => { F.game += ms; const due = F.timers.filter(t => t[0] <= F.game); F.timers = F.timers.filter(t => t[0] > F.game); for (const t of due) t[1](); const l = [...F.raf.values()]; F.raf.clear(); for (const f of l) f(F.game); };
  // All sound is written to a file instead of the loudspeaker, on the clock of the film.
  const Off = window.OfflineAudioContext; window.AudioContext = function () { const c = new Off(2, 48000 * 40, 48000); Object.defineProperty(c, 'currentTime', { get: () => F.out }); Object.defineProperty(c, 'state', { get: () => 'running' }); c.resume = c.suspend = c.close = async () => {}; F.ac = c; return c; };
  try { Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], speak() {}, cancel() {} } }); } catch {}
  window.Worker = class { postMessage(q) { F.ask = m => { F.ask = null; this.onmessage({ data: { id: q.id, move: m } }); }; } terminate() {} };
}

// In the page: puts the armies in the middle of a battle.
function prepare(b) {
  const H = window.hiddenHand, F = window.FILM; const BOMB = 11, FLAG = 12, MARSHAL = 10;
  const G = H.game.constructor.load(H.game.save()); G.arm(); G.turn = b.turn || 1; const c = G.cells, lake = s => [4, 5].includes(Math.floor(s / 10)) && [2, 3, 6, 7].includes(s % 10), all = side => c.map((p, s) => p?.side === side ? s : -1).filter(s => s >= 0), fixed = new Set();
  const seat = (side, s, rank) => { const from = all(side).find(q => c[q].rank === rank && !fixed.has(q)); if (from === undefined) throw Error('nobody of rank ' + rank); if (from !== s) { const was = c[s]; c[s] = c[from]; c[from] = was?.side === side ? was : null; } c[s].moved = rank < BOMB; fixed.add(s); };
  for (const [a, A, d, D] of b.duels || []) { if (A) seat(1, a, A); if (D) seat(-1, d, D); }
  for (const [side, s, r, seen] of b.known || []) { seat(side, s, r); c[s].seen = !!seen; }
  for (const side of [1, -1]) {
    const front = all(side).filter(s => !fixed.has(s) && ![FLAG, BOMB, MARSHAL].includes(c[s].rank)).sort((x, y) => (y - x) * side);
    for (let i = 0, k = 0; k < (b.lost || 0) && i < front.length; i += 2, k++) { G.lost[side].push(c[front[i]].rank); c[front[i]] = null; }
    if (b.lost) for (const s of front) { const to = s + 10 * side; if (c[s] && c[s].rank < BOMB && !c[to] && to > 9 && to < 90 && !lake(to) && ![4, 5].includes(Math.floor(to / 10)) && Math.random() < .5) { c[to] = c[s]; c[s] = null; c[to].moved = true; } }
  }
  for (const q of b.clear || []) c[q] = null;
  if (b.reveal) for (const s of all(-1)) if (!fixed.has(s) && c[s].rank < BOMB && Math.random() < b.reveal) c[s].seen = true;
  H.begin({ mode: 'ai', level: 'easy', human: 1, kit: true, map: 'usual' }, { game: G.save(), phase: 'play', me: 1 });
  H.weather.hour = b.hour ?? .05; H.weather.left = 900; if (H.air) { H.air.wait = 999; H.front.wait = 999; }
  if (b.after) for (const s of b.hide || []) H.men.get(s).visible = false;
}

const b2 = async (page, b) => { // runs the shot
  const secs = b.dur, n = Math.round(secs * FPS);
  await page.evaluate(({ acts, cam }) => {
    const H = window.hiddenHand, F = window.FILM, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => (t = clamp(t), t * t * (3 - 2 * t)), out = t => 1 - (1 - clamp(t)) ** 3, S = H.stage;
    F.cam = new Function('t', 'H', 'clamp', 'lerp', 'ease', 'out', 'return (' + cam + ')(t)'); F.acts = acts.map(([t, f]) => [t, new Function('H', 'F', 'return (' + f + ')(H,F)')]); F.tools = [clamp, lerp, ease, out];
    const real = S.place.bind(S); S.place = (cam, s, shift) => { if (cam === S.camera && F.now) { const c = F.now; cam.fov = c.fov || 40; return real(cam, c, { x: (shift.x - S.shift.x) + (c.sx || 0), y: (shift.y - S.shift.y) + (c.sy || 0) }); } return real(cam, s, shift); };
    const p = H.sound.play; H.sound.play = (k, ...a) => { F.log.push([+F.out.toFixed(3), k]); return p.call(H.sound, k, ...a); };
    H.sound.wake(); F.hold(); S.slow = 0; S.level = 0;
    F.frame = async (i, fps, speed, want) => { F.out = i / fps; while (F.acts.length && F.acts[0][0] <= F.out) { const a = F.acts.shift(); try { a[1](H, F); } catch (e) { F.log.push([F.out, 'ERR ' + e.message]); } } F.now = F.cam(F.out, H, ...F.tools); S.level = S.slow = 0; if (H.air) { if (!F.freeAir) { H.air.wait = 999; H.front.wait = 999; } }
      await F.step(1000 / fps * speed); const c = document.getElementById('board'); let r = null; if (want) { const blob = new Promise(ok => c.toBlob(ok, 'image/jpeg', .96)); r = blob; } await F.breathe(); await F.breathe(); if (!want) return null; const buf = new Uint8Array(await (await r).arrayBuffer()); let s = ''; for (let j = 0; j < buf.length; j += 32768) s += String.fromCharCode.apply(null, buf.subarray(j, j + 32768)); return btoa(s); };
  }, { acts: (b.acts || []).map(([t, f]) => [t, f.toString()]), cam: b.cam.toString() });
  if (!await page.evaluate(async () => { for (let i = 0; i < 2000 && !window.FILM.raf.size; i++) await window.FILM.breathe(); return window.FILM.raf.size; })) throw Error('the game loop did not come back');
  let ff = null; const dir = `${WORK}/stills/${b.id}`; if (every > 1) { rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); }
  else { ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-g', '1', '-pix_fmt', 'yuv420p', `${WORK}/${b.id}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }); }
  const t0 = Date.now(), speed = b.speed || (() => 1);
  for (let i = 0; i < n; i++) { const want = i % every === 0 && i >= Math.round((b.from || 0) * FPS), r = await page.evaluate(([i, f, s, w]) => window.FILM.frame(i, f, s, w), [i, FPS, speed(i / FPS), want]); if (!want) continue; const buf = Buffer.from(r, 'base64'); if (ff) { if (!ff.stdin.write(buf)) await new Promise(ok => ff.stdin.once('drain', ok)); } else writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, buf); }
  if (ff) { ff.stdin.end(); await new Promise(ok => ff.on('close', ok)); }
  const log = await page.evaluate(() => window.FILM.log); writeFileSync(`${WORK}/${b.id}.json`, JSON.stringify(log));
  if (every === 1) { const pcm = await page.evaluate(async ([sec, from]) => { const F = window.FILM; if (!F.ac) return null; const r = await F.ac.startRendering(), n = Math.floor(48000 * sec), a = new Int16Array(n * 2), L = r.getChannelData(0), R = r.getChannelData(1), o = Math.round(48000 * from); for (let i = 0; i < n; i++) { a[2 * i] = Math.max(-1, Math.min(1, L[i + o] || 0)) * 32767; a[2 * i + 1] = Math.max(-1, Math.min(1, R[i + o] || 0)) * 32767; } const u = new Uint8Array(a.buffer); let s = ''; for (let j = 0; j < u.length; j += 32768) s += String.fromCharCode.apply(null, u.subarray(j, j + 32768)); return btoa(s); }, [secs - (b.from || 0) + 3, b.from || 0]); if (pcm) writeFileSync(`${WORK}/${b.id}.pcm`, Buffer.from(pcm, 'base64')); }
  console.log(b.id, n, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's', log.map(l => l.join(' ')).join(' | '));
};

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
for (const id of names.length ? names : Object.keys(SHOTS)) {
  const b = { id, seed: 7, from: .1, ...SHOTS[id] }; const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), page = await ctx.newPage();
  page.on('pageerror', e => console.log(id, 'pageerror', e.message)); await page.addInitScript(shim, { era: b.era, armies: b.armies, set: b.set, seed: b.seed });
  await page.goto(url); await page.waitForFunction(() => window.hiddenHand && document.body.classList.contains('ready'), null, { timeout: 120000 });
  if (!globalThis.told) { globalThis.told = 1; console.log(await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); })); }
  await page.evaluate(prepare, { ...b, acts: undefined, cam: undefined, speed: undefined }); await page.waitForTimeout(1200);
  try { await b2(page, b); } catch (e) { console.log(id, 'FAILED', e.message); } await ctx.close();
}
await browser.close(); srv.close();
