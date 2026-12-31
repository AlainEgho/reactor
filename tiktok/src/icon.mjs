// Takes pictures of Golden Gate Rush's own car for the icon on the home page.
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire('D:/Omtech/workspace/omtech-agent-portal/package.json')('playwright-core');
const html = readFileSync('D:/supa/golden-rush/index.html'), srv = createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(html); }).listen(0); await new Promise(r => srv.once('listening', r));
const br = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
// name, hour, camera x/y/z from the car, where it looks, field of view
const CAMS = JSON.parse(process.argv[2]);
for (const hour of [...new Set(CAMS.map(c => c[1]))]) {
  const page = await br.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1.5 }); page.on('pageerror', e => console.log('pageerror', e.message));
  await page.addInitScript(h => { localStorage.setItem('goldenrush:pick', JSON.stringify({ ride: 'sport', colour: 'flame', glow: 'pink', hour: h, rain: 'off' })); }, hour);
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.goldenRush && document.body.classList.contains('ready'), null, { timeout: 60000 });
  await page.addStyleTag({ content: '#menu,#hud,#pops,#loading{display:none!important}' });
  await page.evaluate(() => { const G = goldenRush, S = G.stage; S.locked = true; const real = S.render.bind(S); S.render = (r, o) => { const c = S.camera, v = window.CAM; if (v) { const p = G.run.player; for (const q of G.run.traffic.cars) if (Math.abs(q.s - p.s) < 16) q.s -= 60; c.position.set(p.x + v[2], v[3], v[4]); c.up.set(0, 1, 0); c.lookAt(p.x + v[5], v[6], v[7]); c.fov = v[8]; c.updateProjectionMatrix(); c.updateMatrixWorld(); } real(r, o); }; G.shot?.(1); });
  for (const c of CAMS.filter(c => c[1] === hour)) { await page.evaluate(v => { window.CAM = v; }, c); await page.waitForTimeout(1500); await page.screenshot({ path: `D:/supa/tiktok/work/icon-${c[0]}.png` }); }
  await page.close();
}
await br.close(); srv.close();
