// Joins the five films of film.mjs with an end card into one minute.  Usage: node tools/film-cut.mjs folder out.mp4
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core');
const [, , dir, out] = process.argv, W = ['xmas', 'war', 'scots', 'norse', 'orcs'], LEN = { xmas: 13, war: 11.4, scots: 11.4, norse: 11.4, orcs: 11.4 }, X = .5, END = 3.9;
const run = a => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...a], { stdio: 'inherit' }); if (r.status) process.exit(1); };
// the best moment of each king: second, how far across the picture he stands, where the cut-out begins, how much larger
const KING = { xmas: [7.9, .35, .03, 1.55], war: [8.3, .42, .08, 1.55], scots: [4.4, .455, .158, 1.62], norse: [10.9, .435, .06, 1.5], orcs: [8.2, .44, .06, 1.5] };
for (const w of W) run(['-ss', String(KING[w][0]), '-i', `${dir}/${w}.mp4`, '-frames:v', '1', '-q:v', '2', `${dir}/${w}-end.jpg`]);
// ---- the end card: five slanted windows, one for each battle, and where to play ----
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const css = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/@font-face\{[^}]*Sansita[^}]*\}/g).join('\n'), pic = w => `data:image/jpeg;base64,${readFileSync(`${dir}/${w}-end.jpg`).toString('base64')}`;
await p.setContent(`<style>${css}*{margin:0;box-sizing:border-box}body{width:1920px;height:1080px;overflow:hidden;background:#120b10;font-family:"Sansita Swashed Variable","Sansita",serif;color:#fff6e2;text-align:center}
.w{position:absolute;top:0;height:1080px;width:520px;clip-path:polygon(120px 0,100% 0,400px 100%,0 100%);background-repeat:no-repeat}.v{position:absolute;inset:0;background:linear-gradient(#120b1000 25%,#120b10d9 62%,#120b10f2)}
h1{position:absolute;left:0;right:0;top:640px;font-size:138px;line-height:1;font-weight:800;text-shadow:0 6px 0 #8c1f27,0 12px 50px #000}p{position:absolute;left:0;right:0;top:812px;font:400 50px "Sansita";color:#ffe3a0}b{position:absolute;left:0;right:0;top:890px;font:700 66px "Sansita"}</style>
${W.map((w, i) => `<div class="w" style="left:${-120 + i * 408}px;background-size:${1920 * KING[w][3]}px auto;background-position:${260 - KING[w][1] * 1920 * KING[w][3]}px ${-KING[w][2] * 1080 * KING[w][3]}px;background-image:url(${pic(w)})"></div>`).join('')}<div class="v"></div><h1>Choose your battle</h1><p>Play it free in your browser</p><b>robomind.app/santa-chess</b>`);
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/end.png` }); await b.close(); if (process.argv[4] === 'card') process.exit();
// ---- picture: every battle melts into the next ----
const films = W.flatMap(w => ['-i', `${dir}/${w}.mp4`]); let f = '', last = '[0:v]', t = 0;
W.forEach((w, i) => { t += LEN[w] - X; f += `${last}[${i + 1}:v]xfade=transition=${['smoothleft', 'smoothright', 'smoothleft', 'smoothright', 'fade'][i]}:duration=${X}:offset=${t.toFixed(3)}[v${i}];`; last = `[v${i}]`; });
f = `[5:v]zoompan=z='1+on*0.00018':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${END * 60}:s=1920x1080:fps=60,format=yuv420p,settb=1/60[e];[0:v]settb=1/60[a0];[1:v]settb=1/60[a1];[2:v]settb=1/60[a2];[3:v]settb=1/60[a3];[4:v]settb=1/60[a4];` + f.replace(/\[(\d):v\]/g, (_, n) => n === '5' ? '[e]' : `[a${n}]`);
// ---- sound: the same joints, evened out ----
const S = W.map((w, i) => ['-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', `${dir}/${w}.f32`]).flat(); const total = W.reduce((a, w) => a + LEN[w], 0) + END - X * 5;
f += W.map((w, i) => `[${i + 6}:a]loudnorm=I=-17:TP=-2:LRA=9,aresample=48000[s${i}];`).join(''); let s = '[s0]'; for (let i = 1; i < 5; i++) { f += `${s}[s${i}]acrossfade=d=${X}:c1=tri:c2=tri[c${i}];`; s = `[c${i}]`; }
f += `${s}atrim=0:${total},afade=t=in:d=0.3,afade=t=out:st=${total - 1.6}:d=1.6,alimiter=limit=.93[a];${last}fade=t=in:d=0.35,fade=t=out:st=${total - .5}:d=0.5[v]`;
run([...films, '-loop', '1', '-framerate', '60', '-t', '1', '-i', `${dir}/end.png`, ...S, '-filter_complex', f, '-map', '[v]', '-map', '[a]', '-t', String(total), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '16M', '-bufsize', '32M', '-pix_fmt', 'yuv420p', '-r', '60', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out]);
console.log(out, total.toFixed(1), 's', (statSync(out).size / 1e6).toFixed(1), 'MB');
