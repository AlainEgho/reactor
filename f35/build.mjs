// Bundles src/ into one self-contained index.html: no network, opens with a double-click.  Usage: npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const app = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'none', logLevel: 'warning', loader: { '.jpg': 'dataurl' } })).outputFiles[0].text;
const face = (weight, style) => `@font-face{font-family:"Chakra Petch";font-weight:${weight};font-style:${style};font-display:block;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/chakra-petch/files/chakra-petch-latin-${weight}-${style}.woff2`).toString('base64')}) format("woff2")}`;
const css = [face(500, 'normal'), face(700, 'normal'), face(700, 'italic'), readFileSync('src/style.css', 'utf8')].join('\n');
const html = readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => '/* Includes three.js (MIT, three.js authors) and the Chakra Petch font (OFL 1.1). */\n' + app.replace(/<\/script/gi, '<\\/script'));
writeFileSync('index.html', html);
console.log(`index.html  ${(html.length / 1024).toFixed(0)} KB`);
