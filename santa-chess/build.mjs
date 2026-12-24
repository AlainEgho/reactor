// Bundles src/ into one self-contained index.html: no network, opens with a double-click.  Usage: npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const opt = { bundle: true, minify: true, write: false, target: 'es2022', legalComments: 'none', logLevel: 'warning' };
const js = async (entry, define) => (await build({ ...opt, entryPoints: [entry], format: 'iife', define })).outputFiles[0].text;
const worker = await js('src/ai-worker.js');
const app = await js('src/main.js', { __WORKER__: JSON.stringify(worker) });

const face = (family, weight, file) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${readFileSync('node_modules/' + file).toString('base64')}) format("woff2")}`;
const css = [
  face('Sansita Swashed Variable', '300 900', '@fontsource-variable/sansita-swashed/files/sansita-swashed-latin-wght-normal.woff2'),
  face('Sansita', 400, '@fontsource/sansita/files/sansita-latin-400-normal.woff2'),
  face('Sansita', 700, '@fontsource/sansita/files/sansita-latin-700-normal.woff2'),
  readFileSync('src/style.css', 'utf8'),
].join('\n');

const html = readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => '/* Includes three.js (MIT, three.js authors) and the Sansita fonts (OFL 1.1, Omnibus-Type). */\n' + app.replace(/<\/script/gi, '<\\/script'));
writeFileSync('index.html', html);
console.log(`index.html  ${(html.length / 1024).toFixed(0)} KB`);
