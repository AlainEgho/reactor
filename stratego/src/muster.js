// Choosing who fights: seven cards with a waving flag and the commander in front of it. Tap one and his band strikes up.
import * as THREE from 'three';
import { ARMIES, KEYS, pairOf, dressed } from './armies.js';
import { MAKE44 } from './figures44.js';
import { stands, standing } from './figures.js';
import { detail } from './kit.js';
import { MARSHAL, COLONEL, SPY } from './engine.js';

const $ = id => document.getElementById(id), short = k => ARMIES[k].name.replace('The ', '');

// ---------- Flags ----------
const cloths = {};
export function cloth(key) { // the flag as a picture, painted by the same rule as the ones on the field
  return cloths[key] ||= (() => { const c = document.createElement('canvas'), w = c.width = 120, h = c.height = 80, g = c.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, e = 0, b = 0; for (const [i, j] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) { const n = parseInt(ARMIES[key].flag[0]((x + i) / w, 1 - (y + j) / h).slice(1), 16); r += n >> 16; e += n >> 8 & 255; b += n & 255; } d.data.set([r / 4, e / 4, b / 4, 255], (y * w + x) * 4); } g.putImageData(d, 0, 0); return c; })();
}
// The cloth moves more towards its free end; light and shade run through it with the folds.
function wave(canvas, key, t) {
  const c = cloth(key), g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, h = H * .8; g.clearRect(0, 0, W, H);
  for (let x = 0; x < W; x += 2) { const u = x / W, a = u * 9 - t * 4.2, y = H * .1 + Math.sin(a) * H * .075 * (u * .9 + .1), l = Math.cos(a) * .2 * (u * .8 + .2); g.drawImage(c, u * c.width, 0, 2 / W * c.width, c.height, x, y, 2.4, h); g.fillStyle = l > 0 ? `rgba(255,250,235,${l})` : `rgba(20,10,5,${-l * 1.5})`; g.fillRect(x, y, 2, h); }
}

// ---------- The commanders, drawn when somebody first wants to see them ----------
const faces = {}; let studio = null;
function painter() {
  if (studio) return studio; const canvas = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(260, 320, false); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 260 / 320, .1, 20), key = new THREE.DirectionalLight('#fff1dc', 3.2), rim = new THREE.DirectionalLight('#9fc4ff', 2); key.position.set(2, 4, 4); rim.position.set(-3, 3, -3); scene.add(key, rim, new THREE.HemisphereLight('#dfe9ff', '#6b4a3a', 1.6)); return studio = { canvas, r, scene, cam };
}
export function commander(key, side) {
  return faces[key + side] ||= (() => { const { canvas, r, scene, cam } = painter(), was = standing(); stands(false); detail(.7); const q = MAKE44[MARSHAL](dressed(key, side)).build(), m = new THREE.Mesh(q.geometry, q.materials); detail(1); stands(was); m.rotation.y = side > 0 ? .22 : -.22; scene.add(m); cam.position.set(0, 1.0, 3.9); cam.lookAt(0, .74, 0); r.render(scene, cam); scene.remove(m); q.geometry.dispose(); return canvas.toDataURL('image/webp', .92); })();
}
const rest = () => { if (!studio) return; studio.r.dispose(); studio.r.forceContextLoss(); studio = null; };

// ---------- Two rows of flags in the start menu; the name in front of a row opens the hall, with the commanders ----------
export function muster({ form, value, pick, calm, sound }) {
  const slot = { mine: form.elements.mine, foe: form.elements.foe }, dlg = $('hall'), cards = $('cards'); let turn = 'mine', raf = 0; [slot.mine.value, slot.foe.value] = pairOf(pick);
  const two = () => value('mode') === 'two', sideOf = w => { const first = two() || value('side') !== 'uk'; return (w === 'mine') === first ? 1 : -1; }, title = w => w === 'mine' ? two() ? 'First army' : 'Your army' : two() ? 'Second army' : 'Against';
  function labels() { for (const w of ['mine', 'foe']) { const b = $(w + 'B'), k = slot[w].value; $(w + 'L').textContent = title(w); b.querySelector('span').textContent = short(k); b.setAttribute('aria-label', `${title(w)}: ${ARMIES[k].name}. See the commanders`); for (const f of $(w + 'F').children) { const on = f.dataset.key === k; f.setAttribute('aria-pressed', on); f.dataset.side = on ? sideOf(w) : ''; } } }
  for (const w of ['mine', 'foe']) { const F = $(w + 'F'); F.innerHTML = KEYS.map(k => `<button type="button" data-key="${k}" aria-label="${ARMIES[k].name}" title="${short(k)}"><canvas width="96" height="64"></canvas></button>`).join(''); for (const f of F.children) f.firstChild.getContext('2d').drawImage(cloth(f.dataset.key), 0, 0, 96, 64); F.onclick = e => { const f = e.target.closest('button'); if (!f) return; turn = w; choose(f.dataset.key); if (!calm) f.animate([{ transform: 'scale(.88)' }, { transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 280 }); }; }
  cards.innerHTML = KEYS.map(k => `<button type="button" class="card" data-key="${k}"><canvas width="156" height="112"></canvas><img alt=""><b>${short(k)}</b><i></i></button>`).join('');
  const all = [...cards.children];
  function room() { // everything in the hall as it is now
    for (const c of all) { const k = c.dataset.key, w = k === slot.mine.value ? 'mine' : k === slot.foe.value ? 'foe' : ''; c.dataset.side = w ? sideOf(w) : ''; c.setAttribute('aria-pressed', slot[turn].value === k); c.querySelector('i').textContent = w ? title(w) : ''; }
    for (const w of ['mine', 'foe']) { const t = $(w + 'T'), k = slot[w].value, src = commander(k, sideOf(w)), img = t.querySelector('img'); t.setAttribute('aria-pressed', turn === w); t.dataset.side = sideOf(w); t.querySelector('small').textContent = title(w); t.querySelector('b').textContent = short(k); if (img.src !== src) { img.src = src; if (!calm) img.animate([{ transform: `translateX(${w === 'mine' ? -40 : 40}px) scale(.9)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1.2)' }); } }
    const a = ARMIES[slot[turn].value]; $('hallText').innerHTML = `<b>${a.who[MARSHAL]}</b>${a.who[COLONEL]} · ${a.who[SPY]}`;
  }
  function choose(k) {
    const other = turn === 'mine' ? 'foe' : 'mine'; if (slot[other].value === k) slot[other].value = slot[turn].value; slot[turn].value = k; sound.wake(); sound.preview(k); labels(); if (!dlg.open) return; room();
    const c = all.find(c => c.dataset.key === k); if (!calm) c.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 300 });
  }
  const tick = t => { if (!dlg.open) return; for (const c of all) wave(c.firstChild, c.dataset.key, calm ? 1 : t / 1000 + c.dataset.key.charCodeAt(0)); if (!calm) raf = requestAnimationFrame(tick); };
  function open(w) {
    turn = w; dlg.showModal(); room(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); let i = 0; // one commander at a time, so that the hall opens at once
    const next = () => { if (!dlg.open || i >= all.length) return; const c = all[i++], img = c.querySelector('img'); if (!img.getAttribute('src')) { img.src = commander(c.dataset.key, 1); if (!calm) img.animate([{ transform: 'translateY(30%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260 }); } setTimeout(next, 16); }; setTimeout(next, 60);
  }
  cards.onclick = e => { const c = e.target.closest('.card'); if (c) choose(c.dataset.key); };
  for (const w of ['mine', 'foe']) { $(w + 'B').onclick = () => { sound.wake(); sound.play('pick'); open(w); }; $(w + 'T').onclick = () => { turn = w; sound.play('pick'); room(); }; }
  $('swap').onclick = () => { [slot.mine.value, slot.foe.value] = [slot.foe.value, slot.mine.value]; sound.play('swap'); labels(); room(); };
  $('hallOk').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); }; dlg.onclose = () => { cancelAnimationFrame(raf); sound.preview(null); rest(); };
  labels(); return { labels };
}
