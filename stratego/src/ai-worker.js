import { think } from './ai.js';
onmessage = e => { const { id, view, level } = e.data; postMessage({ id, move: think(view, level) }); };
