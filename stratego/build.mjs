// Bundles src/ into one self-contained index.html: no network, opens with a double-click.  Usage: npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const opt = { bundle: true, minify: true, write: false, target: 'es2022', legalComments: 'none', logLevel: 'warning' };
const js = async (entry, define) => (await build({ ...opt, entryPoints: [entry], format: 'iife', define })).outputFiles[0].text;
const worker = await js('src/ai-worker.js');
const app = await js('src/main.js', { __WORKER__: JSON.stringify(worker) });

const face = (family, weight, file) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${readFileSync('node_modules/' + file).toString('base64')}) format("woff2")}`;
const css = [
  face('Bodoni Moda Variable', '400 900', '@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-wght-normal.woff2'),
  face('Libre Caslon Text', 400, '@fontsource/libre-caslon-text/files/libre-caslon-text-latin-400-normal.woff2'),
  face('Libre Caslon Text', 700, '@fontsource/libre-caslon-text/files/libre-caslon-text-latin-700-normal.woff2'),
  readFileSync('src/style.css', 'utf8'),
].join('\n');

const html = readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => '/* Includes three.js (MIT, three.js authors) and the Bodoni Moda and Libre Caslon Text fonts (OFL 1.1). */\n' + app.replace(/<\/script/gi, '<\\/script'));
writeFileSync('index.html', html);
console.log(`index.html  ${(html.length / 1024).toFixed(0)} KB`);
