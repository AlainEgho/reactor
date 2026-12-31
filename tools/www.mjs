// Gathers what the apps ship into www/ (Capacitor's webDir): welcome (index.html), the game
// (play.html), the classic level data the game fetches next to it, and the two 3D games, each one
// offline page in its own folder. Nothing else in the repo
// (levels/, tools/, tests/) is needed at run time.
// Capacitor always opens index.html, so the welcome is the start screen and Play opens play.html.
// The app copy of the game gets data-app on <html>, which makes it show the on-screen keys
// on every device, mouse or trackpad or not.
// Also copies the PWA shell (manifest, Iso icons, service worker) for mobile Add to Home Screen
// when the same files are hosted on the web.
// Run before every cap sync: node tools/www.mjs (npm run sync does both).
import { mkdirSync, rmSync, copyFileSync, cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'www');

for (const f of ['index.html', 'play.html', 'gamedata.txt', 'privacy.html', 'manifest.webmanifest', 'sw.js']) {
  if (!existsSync(join(ROOT, f))) throw new Error(`missing ${f}`);
}
if (!existsSync(join(ROOT, 'icons'))) throw new Error('missing icons/');

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

// The visitor counter is for the website only: privacy.html promises the apps don't carry it.
const appPage = (name) => {
  const page = readFileSync(join(ROOT, name), 'utf8').replace(/<!-- Cloudflare Web Analytics -->[\s\S]*?<!-- End Cloudflare Web Analytics -->\s*/, '');
  if (/cloudflareinsights/.test(page)) throw new Error(`${name} still has the web analytics tag`);
  return page;
};
writeFileSync(join(OUT, 'index.html'), appPage('index.html'));
copyFileSync(join(ROOT, 'gamedata.txt'), join(OUT, 'gamedata.txt'));
copyFileSync(join(ROOT, 'privacy.html'), join(OUT, 'privacy.html'));
copyFileSync(join(ROOT, 'manifest.webmanifest'), join(OUT, 'manifest.webmanifest'));
copyFileSync(join(ROOT, 'sw.js'), join(OUT, 'sw.js'));
cpSync(join(ROOT, 'icons'), join(OUT, 'icons'), { recursive: true });

const game = appPage('play.html');
// Back, Exit and silence in the background, for all three games.
const shell = `<script>\n${readFileSync(join(ROOT, 'tools', 'app-shell.js'), 'utf8')}</script>\n`;
const withShell = (page, name) => {
  const out = page.replace(/<meta charset=[^>]*>\s*/i, (m) => m + shell); // after the charset, which has to stand at the very top
  if (out === page) throw new Error(`${name} has no charset line`);
  return out;
};
const stamped = game.replace(/<html(?=[\s>])/, '<html data-app data-robomind');
if (stamped === game) throw new Error('play.html has no <html> tag to mark as the app');
writeFileSync(join(OUT, 'play.html'), withShell(stamped, 'play.html'));

for (const g of ['santa-chess', 'stratego']) {
  mkdirSync(join(OUT, g));
  writeFileSync(join(OUT, g, 'index.html'), withShell(appPage(join(g, 'index.html')), g));
  copyFileSync(join(ROOT, g, 'THIRD-PARTY-LICENSES.txt'), join(OUT, g, 'THIRD-PARTY-LICENSES.txt'));
}

console.log('www/: index.html (welcome), play.html (game, data-app), santa-chess/, stratego/, gamedata.txt, privacy.html, PWA icons/manifest/sw');
