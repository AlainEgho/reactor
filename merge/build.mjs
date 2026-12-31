// Bundles src/ into one self-contained index.html: no network, opens with a double-click.  Usage: npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const opt = { bundle: true, minify: true, write: false, target: 'es2022', legalComments: 'none', logLevel: 'warning', format: 'iife', alias: { kit: './src/kit.js' }, nodePaths: ['node_modules'] }; // ../scots, ../egypt and ../robots are shared with the other games
const app = (await build({ ...opt, entryPoints: ['src/main.js'] })).outputFiles[0].text;
const face = (family, weight, file) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${readFileSync('node_modules/' + file).toString('base64')}) format("woff2")}`;
const css = [
  face('Bagel Fat One', 400, '@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2'),
  face('Gabarito Variable', '400 900', '@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2'),
  readFileSync('src/style.css', 'utf8'),
].join('\n');
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => '/* Includes three.js (MIT, three.js authors) and the Bagel Fat One and Gabarito fonts (OFL 1.1). */\n' + app.replace(/<\/script/gi, '<\\/script'));
writeFileSync('index.html', html);
console.log(`index.html  ${(html.length / 1024).toFixed(0)} KB`);
