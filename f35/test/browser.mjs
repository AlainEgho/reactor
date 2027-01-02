// Helpers for the browser tests: a real Chrome, the built page, and a pilot that flies the safe line.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const find = () => { for (const p of ['../', 'D:/Omtech/workspace/omtech-agent-portal/']) try { return createRequire(p === '../' ? import.meta.url : p)('playwright-core'); } catch { /* next */ } throw new Error('playwright-core is not installed'); };
export async function open(o = {}) {
  const b = await find().chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: 1600, height: 900 }, ...o }), p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' || /THREE|WebGL/.test(m.text())) errors.push(m.text().slice(0, 900)); });
  await p.goto(pathToFileURL(process.cwd() + '/index.html').href + (o.hash || '')); await p.waitForFunction(() => window.f35?.state === 'menu' || !document.getElementById('fail').hidden, null, { timeout: 90000 }); return { b, c, p, errors };
}
// Lets the computer fly: along the line, shooting whatever is in front.
export const fly = (p, o = {}) => p.evaluate(o => { const g = window.f35, wrap = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; }, C = (v, a, b) => Math.max(a, Math.min(b, v)); g.input.real ||= g.input.read; g.input.read = () => { const r = g.run, f = r.f, t = r.s + f.v * .6, q = r.world.line.at(t), w = r.world.route.at(t, q.lat), dx = w.x - f.x, dz = w.z - f.z; return { turn: C(wrap(Math.atan2(dx, -dz) - f.yaw) * 2.2, -1, 1), climb: C(Math.atan2(q.y - f.y, Math.hypot(dx, dz)) * 1.25 / .6, -1, 1), power: 0, fire: true, flare: false, roll: 0, boost: false, ...o }; }; }, o);
export const hands = p => p.evaluate(() => { const g = window.f35; if (g.input.real) g.input.read = g.input.real; });
