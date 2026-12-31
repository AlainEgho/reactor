// Builds showcase.html: the game playing itself for three minutes, to be filmed with a screen recorder.
// Six battles of thirty seconds, all loaded before it starts. It carries the finished index.html inside and changes nothing in it;
// each battle gets a memory of its own instead of the browser's, so saved games and settings stay as they are.  Usage: node tools/showcase.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('..', import.meta.url), game = readFileSync(new URL('index.html', here)).toString('base64');
const fonts = readFileSync(new URL('index.html', here), 'utf8').match(/@font-face\{[^}]*\}/g).join('\n');
const page = readFileSync(new URL('tools/showcase.src.html', here), 'utf8').replace('/*FONTS*/', () => fonts).replace('/*GAME*/', () => game);
writeFileSync(new URL('showcase.html', here), page);
console.log(`showcase.html  ${(page.length / 1024).toFixed(0)} KB`);
