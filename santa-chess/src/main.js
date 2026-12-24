import * as THREE from 'three';
import { Game, Search, choose, from, to, promo, flag, captured, isEp, isCastle, name, square, P, N, B, R, Q, K } from './engine.js';
import { Stage, ease } from './stage.js';
import { World, GROUND } from './world.js';
import { makeBoard, Markers, SnowCover, ContactShadows, Trail, at, squareAt } from './board.js';
import { walk, walkTime } from './walk.js';
import { twinkle } from './kit.js';
import { makePiece, warmUp, portraits, HEIGHT, WHO, CHESS } from './pieces.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEAM = { 1: 'Santa', [-1]: 'The Grinch' };
const LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' };
const SNOW = ['#ffffff', '#dcebff', '#ffffff'], PARTY = ['#ffd45a', '#ff4a3d', '#3ddc84', '#6fb8ff', '#ffffff'];
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('sleighmate:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('sleighmate:' + k, JSON.stringify(v)); } catch { /* private window: play on without saving */ } },
};

const SIZE = 1.1, PILE = .76, TRACK = { 1: '#d2322c', [-1]: '#5f9a1c' };
let stage, world, marks, pics, cover, shade, trail;
let game = new Game(), cfg = { mode: 'ai', level: 'easy', human: 1 };
let phase = 'menu';            // menu | play | over
let busy = false, turnId = 0, view = 1, sel = -1, legal = [], hover = -1, cursor = -1, hint = null, over = null;
const men = new Map();         // square -> mesh
const pile = [];               // captured meshes, in order

// ---------- The computer player ----------
const ai = {
  jobs: new Map(), id: 0, worker: null,
  init() {
    try {
      this.worker = new Worker(URL.createObjectURL(new Blob([__WORKER__], { type: 'text/javascript' })));
      this.worker.onmessage = ({ data }) => { this.jobs.get(data.id)?.ok(data.move); this.jobs.delete(data.id); };
      this.worker.onerror = () => { this.worker = null; for (const j of this.jobs.values()) j.ok(this.local(j.q)); this.jobs.clear(); };
    } catch { this.worker = null; }
  },
  // Where workers are not allowed, think on the page instead.
  local(q) { this.search ||= new Search(); const g = new Game(q.moves); return q.hint ? this.search.best(g, { ms: 600 }).move : choose(this.search, g, q.level); },
  ask(q) {
    q = { ...q, moves: [...game.moves], id: ++this.id };
    return new Promise(ok => { if (this.worker) { this.jobs.set(q.id, { ok, q }); this.worker.postMessage(q); } else setTimeout(() => ok(this.local(q)), 60); });
  },
};

// ---------- Pieces on the board ----------
const facing = p => (p > 0 ? Math.PI : 0) + (Math.abs(p) === N ? .55 : 0);
function rudolph() { // the reindeer that starts on g1 keeps the red nose
  let s = square('g1'); for (const m of game.moves) { if (from(m) === s) s = to(m); else if (to(m) === s) return -1; } return s;
}
function pilePlace(mesh, p, n) {
  const side = p < 0 ? 1 : -1; // pieces taken by Santa lie on his right
  mesh.scale.setScalar(PILE); mesh.rotation.set(0, facing(p), 0);
  return new THREE.Vector3(side * (6.15 + Math.floor(n / 8) * .72), GROUND + .02, side * (4.0 - (n % 8) * .66));
}
function put(sq, p) {
  const m = makePiece(p, Math.abs(p) === N && sq === rudolph()); m.userData.p = p; m.position.copy(at(sq)); m.rotation.y = facing(p); m.scale.setScalar(SIZE); stage.scene.add(m); men.set(sq, m); return m;
}
function taken() { // piece codes captured so far, in order
  const g = new Game(); return game.moves.flatMap(m => { const s = g.pos.side; g.pos.make(m); return captured(m) ? [-s * captured(m)] : []; });
}
function sync() {
  stage.settle(); for (const m of [...men.values(), ...pile]) stage.scene.remove(m); men.clear(); pile.length = 0;
  for (let s = 0; s < 120; s++) if (!(s & 0x88) && game.pos.b[s]) put(s, game.pos.b[s]);
  const n = { 1: 0, [-1]: 0 };
  for (const p of taken()) { const m = makePiece(p); m.userData.p = p; m.position.copy(pilePlace(m, p, n[Math.sign(p)]++)); stage.scene.add(m); pile.push(m); }
}
function hop(mesh, target, { sec = .42, h = .5, e = ease.inOut } = {}) {
  const a = mesh.position.clone(), ry = mesh.rotation.y, dir = target.clone().sub(a).normalize();
  const ax = new THREE.Vector3(dir.z, 0, -dir.x), q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), qt = new THREE.Quaternion();
  return stage.tween(sec, t => {
    mesh.position.lerpVectors(a, target, t); mesh.position.y = THREE.MathUtils.lerp(a.y, target.y, t) + Math.sin(Math.PI * t) * h;
    mesh.quaternion.copy(qt.setFromAxisAngle(ax, Math.sin(Math.PI * t) * .2)).multiply(q0);
    if (t >= 1) mesh.rotation.set(0, ry, 0);
  }, e);
}
let jolly = null; // Santa, while he is laughing
const mouth = m => new THREE.Vector3(0, 1.05 * SIZE, 0).applyEuler(m.rotation).add(m.position);
const isKnight = m => { const d = Math.abs(from(m) - to(m)); return [14, 18, 31, 33].includes(d); };
// The last move of each side stays drawn on the board; the older one is fainter.
function trails() {
  const L = game.moves, n = L.length; if (!n) { trail.hide(0); trail.hide(1); return; }
  const m = L[n - 1]; trail.show(0, from(m), to(m), { color: TRACK[-game.pos.side], knight: isKnight(m) }); if (n > 1) oldTrail(); else trail.hide(1);
}
function oldTrail() { const m = game.moves[game.moves.length - 2]; trail.show(1, from(m), to(m), { color: TRACK[game.pos.side], opacity: .6, knight: isKnight(m) }); }
async function showMove(m, side, dropped) {
  const f = from(m), t = to(m), mesh = men.get(f), type = Math.abs(mesh.userData.p), far = at(f).distanceTo(at(t));
  men.delete(f);
  const capSq = isEp(m) ? t - 16 * side : t, victim = captured(m) ? men.get(capSq) : null; if (victim) men.delete(capSq);
  men.set(t, mesh);
  if (type === N) { sound.play('gallop'); sound.play(side > 0 ? 'deer' : 'bark'); }
  if (type === K && side > 0) { sound.play('hoho'); jolly = { mesh, left: 1.7 }; $('hoho').classList.add('on'); }
  const dist = far, sec = dropped ? .14 : stage.calm ? .16 : walkTime(type, dist), tint = TRACK[side], step = (n, p, dir, kind) => {
    cover.print(p.x, p.z, dir, kind, n); if (!stage.calm) world.burst(p.clone().setY(.03), SNOW, type === R || type === N ? 12 : 5, .32);
    if (type !== N) sound.play('step');
    if (type === R) for (let i = 0; i < 4; i++) world.puff(mouth(mesh), { size: .24, alpha: .85, rise: .8, life: 1.5, color: side > 0 ? '#c9c6d6' : '#8fb45c' });
  };
  const show = u => trail.show(0, f, t, { color: tint, frac: u, knight: type === N }); if (game.moves.length > 1) oldTrail();
  let going;
  if (dropped) { going = hop(mesh, at(t), { sec, h: .04 }).then(() => show(1)); step(1, at(t), at(t).sub(at(f)).normalize(), type === N ? 'hooves' : 'box'); }
  else going = walk(stage, mesh, type, at(t), { sec, pounce: !!victim, step, frame: show });
  if (victim) {
    await stage.wait(sec * (type === N ? .74 : .8));
    sound.play('take'); world.burst(at(capSq), SNOW, 46, 1.1);
    const p = victim.userData.p, n = pile.filter(x => Math.sign(x.userData.p) === Math.sign(p)).length; pile.push(victim);
    const a = victim.position.clone(), ry = victim.rotation.y, end = pilePlace(victim, p, n); victim.scale.setScalar(SIZE); victim.rotation.y = ry;
    stage.tween(.9, u => {
      victim.position.lerpVectors(a, end, u); victim.position.y += Math.sin(Math.PI * u) * 2.2; victim.scale.setScalar(SIZE + (PILE - SIZE) * u);
      victim.rotation.set(Math.sin(Math.PI * u) * 1.2, ry + u * Math.PI * 2, 0);
    }, ease.out);
  }
  let tower; if (isCastle(m)) { const k = flag(m) === 3, rf = k ? t + 1 : t - 2, rt = k ? t - 1 : t + 1, rm = men.get(rf); men.delete(rf); men.set(rt, rm); await stage.wait(sec * .5); tower = hop(rm, at(rt), { sec: .6, h: 1.5 }); }
  await going; await tower;
  if (!victim) sound.play('move');
  world.burst(at(t), SNOW, type === N ? 22 : 8, .45);
  if (promo(m)) {
    sound.play('gift'); world.burst(at(t), PARTY, 80, 1.5);
    await stage.tween(.2, u => mesh.scale.set(SIZE * (1 + u * .25), SIZE * (1 - u * .8), SIZE * (1 + u * .25))); stage.scene.remove(mesh);
    const nu = put(t, promo(m) * side); nu.scale.setScalar(.01); await stage.tween(.5, u => nu.scale.setScalar(Math.max(.01, u * SIZE)), ease.back);
  }
}

// ---------- Turns ----------
const mine = () => phase === 'play' && !busy && !over && (cfg.mode === 'two' || game.pos.side === cfg.human);
const save = () => store.set('game', { moves: game.moves, cfg });

async function play(m, dropped = false) {
  if (busy) return;
  const side = game.pos.side, id = ++turnId; busy = true; clearSel(); hint = null; hover = -1;
  if (!game.play(m)) { busy = false; return; }
  save(); paint(); hud();
  await showMove(m, side, dropped);
  if (id !== turnId) return;
  busy = false; over = game.result(); paint(); hud();
  if (over) return finish();
  if (game.pos.inCheck()) { sound.play('check'); toast('Check!'); }
  say(`${TEAM[side]}: ${spoken(m, side)}${game.pos.inCheck() ? ', check' : ''}.`);
  if (cfg.mode === 'two') { await stage.wait(.45); if (id === turnId) { view = game.pos.side; home(); hud(); } } else think();
}
async function think() {
  if (over || cfg.mode !== 'ai' || game.pos.side === cfg.human || phase !== 'play') return;
  const id = turnId; hud(true);
  const [m] = await Promise.all([ai.ask({ level: cfg.level }), stage.wait(.55)]);
  if (id === turnId && phase === 'play') play(m);
}
function spoken(m, side) {
  const p = Math.abs(game.pos.b[to(m)]), w = WHO[side];
  if (isCastle(m)) return `${w[K]} castles`;
  if (promo(m)) return `The present opens into ${w[promo(m)]} on ${name(to(m))}`;
  return `${w[p]} ${captured(m) ? 'takes on' : 'to'} ${name(to(m))}`;
}
function finish() {
  const w = over.winner, id = turnId; clearSel(); phase = 'over'; store.set('game', null);
  const youWon = cfg.mode === 'two' ? w : w === cfg.human;
  if (w) {
    const king = men.get(game.pos.king[w > 0 ? 1 : 0]), ry = king.rotation.y;
    stage.wait(.35).then(() => stage.tween(1.0, t => { king.rotation.set(0, ry, t * 1.42); king.position.y = Math.sin(Math.min(1, t) * Math.PI / 2) * .33; }, ease.bounce)).then(() => world.burst(king.position, SNOW, 50, 1));
    let n = 0; for (const m of men.values()) if (Math.sign(m.userData.p) === w) { const p = m.position.clone(), d = n++ * .07; stage.wait(.9 + d).then(async () => { for (let i = 0; i < 4 && id === turnId; i++) await hop(m, p, { sec: .42, h: .55 }); }); }
    for (let i = 0; i < 6; i++) stage.wait(.8 + i * .45).then(() => id === turnId && world.burst(new THREE.Vector3((i % 3 - 1) * 3, 1.5, (i % 2 - .5) * 5), PARTY, 60, 1.7, 5));
    world.flySleigh(true);
  }
  sound.play(youWon ? 'win' : w ? 'lose' : 'check');
  const why = { stalemate: `${TEAM[game.pos.side]} has no legal move but is not in check.`, repetition: 'The same position came up three times.', fifty: 'Fifty moves each without a capture or a present moving.', material: 'Neither side has enough pieces left to win.' };
  const n = Math.ceil(game.moves.length / 2);
  $('overTitle').textContent = w ? 'Sleighmate!' : 'A draw';
  $('overText').textContent = w ? `${TEAM[w]} wins in ${n} ${n === 1 ? 'move' : 'moves'}.` + (cfg.mode === 'ai' ? (youWon ? ' You beat the computer on ' : ' The computer wins on ') + LEVEL[cfg.level] + '.' : '') : why[over.reason];
  $('overPic').src = pics[(w || 1) * K]; say($('overTitle').textContent + ' ' + $('overText').textContent);
  stage.wait(w ? 1.7 : .7).then(() => { if (id === turnId && phase === 'over') { $('over').hidden = false; $('again').focus({ preventScroll: true }); stage.cinema(undefined, { dist: 14.5, el: 24, y: .8 }); } });
}

function undo() {
  if (phase !== 'play' && phase !== 'over') return;
  if (!game.moves.length) return;
  turnId++; busy = false; over = null; hint = null; phase = 'play'; $('over').hidden = true;
  game.undo(); if (cfg.mode === 'ai' && game.pos.side !== cfg.human && game.moves.length) game.undo();
  clearSel(); sync(); if (cfg.mode === 'two') view = game.pos.side; home(); save(); paint(); hud(); sound.play('pick');
  if (cfg.mode === 'ai') think();
}
async function askHint() {
  if (!mine()) return;
  const id = turnId; $('hint').disabled = true; $('status').textContent = 'Looking for a good move…';
  const m = await ai.ask({ hint: true }); $('hint').disabled = false;
  if (id !== turnId || !mine()) return;
  hint = [from(m), to(m)]; clearSel(); paint(); hud();
  toast(`Try ${WHO[game.pos.side][Math.abs(game.pos.b[from(m)])]}: ${name(from(m))} to ${name(to(m))}`, 3200);
}

// ---------- Picking and dragging ----------
function clearSel() { sel = -1; legal = []; }
function select(sq) { sel = sq; legal = game.pos.legal().filter(m => from(m) === sq); hint = null; sound.play('pick'); if (Math.abs(game.pos.b[sq]) === N) sound.play(game.pos.b[sq] > 0 ? 'snort' : 'woof'); paint(); }
async function tryMove(sq, dropped) {
  const c = legal.filter(m => to(m) === sq); if (!c.length) return false;
  let m = c[0]; if (c.length > 1) { const id = turnId, t = await askPromo(game.pos.side); if (!t || id !== turnId) { if (men.get(sel)) men.get(sel).position.copy(at(sel)); return true; } m = c.find(x => promo(x) === t); }
  play(m, dropped); return true;
}
function askPromo(side) {
  const box = $('promo'), row = $('promoRow'); row.replaceChildren();
  return new Promise(done => {
    for (const t of [Q, N, R, B]) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<img src="${pics[side * t]}" alt=""><b>${WHO[side][t]}</b><span>${CHESS[t]}</span>`; b.onclick = () => { box.onclose = null; box.close(); done(t); }; row.append(b); }
    box.onclose = () => done(0); box.showModal();
  });
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), cyl = new THREE.Mesh(new THREE.CylinderGeometry(.33, .36, 1, 10)); cyl.material.side = THREE.DoubleSide;
function aim(x, y) { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, stage.camera); }
function pick(x, y) { // a piece under the pointer wins over the square behind it
  aim(x, y); let best = -1, near = Infinity;
  // First what is really under the pointer, then a more forgiving outline for near misses.
  const seen = ray.intersectObjects([...men.values()], false)[0]; if (seen) for (const [s, m] of men) if (m === seen.object) { best = s; near = -1; }
  for (const [s, m] of men) { const h = HEIGHT[Math.abs(m.userData.p)] * .92 * SIZE; cyl.scale.set(SIZE, h, SIZE); cyl.position.copy(at(s)).setY(h / 2); cyl.updateMatrixWorld(); const r = ray.intersectObject(cyl)[0]; if (r && r.distance < near) { near = r.distance; best = s; } }
  const flat = ray.ray.intersectPlane(ground, hit) ? squareAt(hit.x, hit.z) : -1;
  if (sel >= 0) { const ok = s => s >= 0 && legal.some(m => to(m) === s); if (ok(best)) return best; if (best < 0 || best === sel) return flat; }
  return best >= 0 ? best : flat;
}
let drag = null; const touches = new Map(); let pinch = 0;
function wire(c) {
  c.addEventListener('pointerdown', e => {
    sound.wake(); touches.set(e.pointerId, e); c.setPointerCapture(e.pointerId); if (cursor >= 0) { cursor = -1; paint(); }
    if (touches.size === 2) { dropBack(); drag = null; const [a, b] = [...touches.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); return; }
    if (phase === 'menu' || touches.size > 2) return;
    const sq = mine() && e.button === 0 ? pick(e.clientX, e.clientY) : -1, own = sq >= 0 && game.pos.b[sq] * game.pos.side > 0;
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, sq, was: sel, piece: own, moved: false };
    if (own && sel !== sq) select(sq);
  });
  c.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
    if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom(pinch / d); pinch = d; return; }
    if (!drag) { if (e.pointerType === 'mouse') { const s = mine() ? pick(e.clientX, e.clientY) : -1, h = s >= 0 && (game.pos.b[s] * game.pos.side > 0 || legal.some(m => to(m) === s)) ? s : -1; if (h !== hover) { hover = h; c.style.cursor = h >= 0 ? 'pointer' : ''; paint(); } } return; }
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (e.pointerType === 'mouse' ? 5 : 10)) drag.moved = true;
    if (!drag.moved) return;
    if (drag.piece && mine() && sel === drag.sq) {
      aim(e.clientX, e.clientY); const m = men.get(sel); if (!m || !ray.ray.intersectPlane(ground, hit)) return;
      m.position.set(THREE.MathUtils.clamp(hit.x, -5, 5), .38, THREE.MathUtils.clamp(hit.z, -5, 5)); const s = squareAt(hit.x, hit.z), h = legal.some(x => to(x) === s) ? s : -1; if (h !== hover) { hover = h; paint(); }
    } else if (!drag.piece) { stage.drift = false; stage.goal.az -= (e.clientX - drag.lx) * .006; stage.goal.el = THREE.MathUtils.clamp(stage.goal.el + (e.clientY - drag.ly) * .25, 9, 84); if (calm) stage.at.az = stage.goal.az; }
    drag.lx = e.clientX; drag.ly = e.clientY;
  });
  const up = e => {
    touches.delete(e.pointerId); const d = drag; drag = null; if (!d) return;
    if (e.type === 'pointercancel') return dropBack();
    if (!mine()) return;
    if (d.piece && d.moved && sel === d.sq) { const s = squareAt(hit.x, hit.z); hover = -1; if (s !== sel && legal.some(m => to(m) === s)) { men.get(sel).position.copy(at(s)).setY(.2); tryMove(s, true); } else { if (s !== sel) sound.play('no'); dropBack(); paint(); } return; }
    if (d.moved) return;
    if (d.sq >= 0 && !d.piece && sel >= 0) { tryMove(d.sq).then(ok => { if (!ok) { clearSel(); paint(); } }); }
    else if (d.piece && d.was === d.sq) { dropBack(); clearSel(); paint(); }
    else if (d.sq < 0) { clearSel(); paint(); }
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { if (phase === 'menu') return; e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('keydown', e => {
    const step = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (step && phase === 'play') {
      e.preventDefault(); if (cursor < 0) cursor = sel >= 0 ? sel : view > 0 ? 0x14 : 0x64;
      else { const f = (cursor & 7) + step[0] * view, r = (cursor >> 4) + step[1] * view; if (f >= 0 && f < 8 && r >= 0 && r < 8) cursor = r * 16 + f; }
      const p = game.pos.b[cursor]; say(name(cursor) + (p ? ', ' + TEAM[Math.sign(p)] + "'s " + CHESS[Math.abs(p)] : ', empty') + (legal.some(m => to(m) === cursor) ? ', can move here' : '')); paint();
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0 && mine()) {
      e.preventDefault(); sound.wake(); if (sel >= 0 && legal.some(m => to(m) === cursor)) tryMove(cursor); else if (game.pos.b[cursor] * game.pos.side > 0) { sel === cursor ? clearSel() : select(cursor); paint(); }
    } else if (e.key === 'Escape') { clearSel(); cursor = -1; paint(); }
  });
}
function dropBack() { const m = sel >= 0 && men.get(sel); if (m) m.position.copy(at(sel)); hover = -1; }
function zoom(k) { stage.drift = false; stage.goal.dist = THREE.MathUtils.clamp(stage.goal.dist * k, (stage.fit || 16) * .45, (stage.fit || 16) * 1.5); }
const portrait = () => innerWidth < innerHeight * 1.05;
// The playing view: high and close, looking down the board from your own side.
function home(o) { stage.look(view > 0 ? 0 : Math.PI, 66, o); }

// ---------- What the page shows ----------
function paint() {
  const last = game.moves[game.moves.length - 1], pos = game.pos, playing = phase !== 'menu';
  marks.set('last', playing && last ? [from(last), to(last)] : []); marks.set('sel', sel >= 0 ? [sel] : []); marks.set('hint', hint || []);
  if (playing && !busy) trails();
  if (playing && sel >= 0 && hover >= 0 && hover !== sel && legal.some(m => to(m) === hover)) trail.show(2, sel, hover, { color: '#1766c2', opacity: .8, knight: Math.abs(game.pos.b[sel]) === N }); else trail.hide(2);
  marks.set('check', playing && !busy && pos.inCheck() ? [pos.king[pos.side > 0 ? 0 : 1]] : []); marks.set('hover', cursor >= 0 ? [cursor] : hover >= 0 ? [hover] : []);
  const t = [...new Set(legal.map(to))], take = t.filter(s => pos.b[s] || legal.some(m => to(m) === s && isEp(m))); marks.targets(t.filter(s => !take.includes(s)), take);
}
let toastT = 0;
function toast(s, ms = 1500) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
const say = s => { $('live').textContent = s; };

function hud(thinking = false) {
  const top = -view, got = taken(), VAL = [0, 1, 3, 3, 5, 9, 0]; let bal = 0; for (const p of got) bal -= Math.sign(p) * VAL[Math.abs(p)];
  for (const [id, side] of [['tagTop', top], ['tagBot', view]]) {
    const el = $(id), who = cfg.mode === 'two' ? '' : side === cfg.human ? 'You' : 'Computer, ' + LEVEL[cfg.level].toLowerCase();
    el.dataset.team = side > 0 ? 'red' : 'green'; el.classList.toggle('turn', !over && game.pos.side === side);
    el.querySelector('.face').src = pics[side > 0 ? 'santa' : 'grinch']; el.querySelector('.nm').textContent = TEAM[side]; el.querySelector('.who').textContent = who;
    const list = got.filter(p => Math.sign(p) === -side).sort((a, b) => Math.abs(b) - Math.abs(a)), box = el.querySelector('.got');
    const count = new Map(); for (const p of list) count.set(p, (count.get(p) || 0) + 1);
    box.replaceChildren(...[...count].map(([p, n]) => { const s = document.createElement('span'); s.innerHTML = `<img src="${pics[p]}" alt="${CHESS[Math.abs(p)]}">${n > 1 ? `<i>${n}</i>` : ''}`; return s; }));
    const lead = bal * side; if (lead > 0) { const b = document.createElement('b'); b.textContent = '+' + lead; b.title = 'Points ahead'; box.append(b); }
  }
  const side = game.pos.side;
  $('status').textContent = over ? 'Game over' : thinking || (cfg.mode === 'ai' && side !== cfg.human) ? `${TEAM[side]} is thinking…` : (cfg.mode === 'two' ? `${TEAM[side]} to move` : 'Your move') + (!busy && game.pos.inCheck() ? ', you are in check' : '');
  $('undo').disabled = !game.moves.length || (cfg.mode === 'ai' && cfg.human < 0 && game.moves.length < 2); $('hint').disabled = !mine();
  const ol = $('moves'); ol.replaceChildren();
  for (let i = 0; i < game.sans.length; i += 2) { const li = document.createElement('li'); for (const j of [i, i + 1]) { const s = document.createElement('span'); s.textContent = game.sans[j] || ''; if (j === game.sans.length - 1) s.className = 'now'; li.append(s); } ol.append(li); }
  $('noMoves').hidden = game.sans.length > 0; ol.parentElement.scrollTop = 1e6;
}

function show(p) {
  phase = p; document.body.dataset.phase = p; $('menu').hidden = p !== 'menu'; $('hud').hidden = p === 'menu'; $('over').hidden = true;
}
function toMenu() {
  turnId++; busy = false; clearSel(); hint = null; toggleList(false); show('menu');
  const s = store.get('game'); $('resume').hidden = !(s && s.moves?.length);
  marks.group.visible = trail.group.visible = false; if (over) { game = new Game(); over = null; sync(); } stage.cinema(stage.at.az, { dist: 12.4, el: 13, y: 1.5 }); paint(); $('start').focus({ preventScroll: true });
}
function begin(moves, c) {
  turnId++; busy = false; over = null; hint = null; cursor = -1; cfg = c; game = new Game(moves); clearSel(); marks.group.visible = trail.group.visible = true; if (!moves.length) cover.reset();
  view = cfg.mode === 'two' ? game.pos.side : cfg.human; show('play'); sync(); hud(); home(); paint(); save(); $('board').focus({ preventScroll: true });
  over = game.result(); if (over) return finish();
  think();
}
function toggleList(on = !document.body.classList.contains('list')) { document.body.classList.toggle('list', on); $('list').setAttribute('aria-expanded', on); if (phase === 'play') home(); }

function ui() {
  const form = $('form'), v = k => new FormData(form).get(k), last = store.get('cfg');
  if (last) for (const k of ['mode', 'level', 'side']) { const el = form.querySelector(`[name=${k}][value="${last[k]}"]`); if (el) el.checked = true; }
  const flip = () => { for (const f of form.querySelectorAll('[data-ai]')) f.hidden = v('mode') !== 'ai'; }; form.onchange = flip; flip();
  form.onsubmit = e => {
    e.preventDefault(); sound.wake(); if (musicOn) sound.setMusic(true);
    store.set('cfg', { mode: v('mode'), level: v('level'), side: v('side') });
    begin([], { mode: v('mode'), level: v('level'), human: v('side') === 'grinch' ? -1 : v('side') === 'any' ? (Math.random() < .5 ? 1 : -1) : 1 });
  };
  $('resume').onclick = () => { sound.wake(); if (musicOn) sound.setMusic(true); const s = store.get('game'); try { begin(s.moves, s.cfg); } catch { store.set('game', null); $('resume').hidden = true; } };
  let musicOn = store.get('music') === true; sound.on = store.get('sound') !== false;
  const lamps = () => { $('sound').setAttribute('aria-pressed', sound.on); $('music').setAttribute('aria-pressed', musicOn); };
  $('sound').onclick = () => { sound.wake(); sound.on = !sound.on; store.set('sound', sound.on); lamps(); sound.play('pick'); };
  $('music').onclick = () => { sound.wake(); musicOn = !musicOn; store.set('music', musicOn); sound.setMusic(musicOn); lamps(); }; lamps();
  $('undo').onclick = undo; $('hint').onclick = askHint; $('turn').onclick = () => { view = -view; home(); hud(); }; $('list').onclick = () => toggleList(); $('closeList').onclick = () => { toggleList(false); $('list').focus(); };
  $('home').onclick = toMenu; $('toMenu').onclick = toMenu; $('again').onclick = () => begin([], cfg.mode === 'ai' ? cfg : { ...cfg }); $('look').onclick = () => { $('over').hidden = true; home(); };
  $('who').onclick = $('who2').onclick = () => $('cast').showModal(); $('castClose').onclick = () => $('cast').close();
  $('cast').onclick = $('promo').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); };
  const NOTE = { [K]: 'One step any way. Lose him and the game is over.', [Q]: 'Any distance, any direction.', [R]: 'Any distance, straight.', [B]: 'Any distance, diagonally.', [N]: 'Leaps in an L, over anyone in the way.', [P]: 'One step forward, two on its first move. Takes diagonally. Opens on the far side.' };
  $('castRows').innerHTML = [K, Q, R, B, N, P].map(t => `<li><img src="${pics[t]}" alt=""><img src="${pics[-t]}" alt=""><div><b>${CHESS[t]}</b><em>${WHO[1][t] === WHO[-1][t] ? WHO[1][t] : WHO[1][t] + ' or ' + WHO[-1][t].replace(/^(The|Sooty|Sneaky|Stolen)/, w => w.toLowerCase())}</em><p>${NOTE[t]}</p></div></li>`).join('');
}

async function main() {
  await Promise.all(['700 40px "Sansita Swashed Variable"', '400 16px "Sansita"', '700 16px "Sansita"'].map(f => document.fonts.load(f))).catch(() => {});
  try { stage = new Stage($('board'), calm); } catch { $('loading').innerHTML = '<p>This game needs WebGL, and this browser has it switched off. Turn on hardware acceleration in the browser settings, then reload.</p>'; return; }
  world = new World(stage.scene, { calm }); stage.scene.add(makeBoard()); marks = new Markers(stage.scene); cover = new SnowCover(stage.scene); shade = new ContactShadows(stage.scene); trail = new Trail(stage.scene); pics = portraits(); ai.init();
  let idle = 14; stage.onFrame.push(dt => {
    world.update(dt); world.snow.material.uniforms.px.value = innerHeight * stage.ratio / (2 * Math.tan(17 * Math.PI / 180));
    world.smoke.material.uniforms.px.value = world.snow.material.uniforms.px.value; if (!calm) cover.fall(dt);
    const T = world.t, resting = phase !== 'over' && !busy && !calm;
    if (resting) for (const [s, m] of men) {
      // Everyone breathes a little; the piece you pick up dances.
      const on = s === sel && !drag?.moved, o = (s & 7) * 1.7 + (s >> 4) * .9, b = Math.sin(T * 2.1 + o) * .012;
      m.scale.set(SIZE * (1 - b * .5), SIZE * (1 + b), SIZE * (1 - b * .5));
      m.rotation.set(0, facing(m.userData.p) + (on ? Math.sin(T * 4) * .28 : Math.sin(T * .8 + o) * .045), on ? Math.sin(T * 8) * .05 : 0);
      if (on) m.position.y = .08 + Math.abs(Math.sin(T * 5)) * .13;
    }
    if (!calm) for (const m of men.values()) if (Math.abs(m.userData.p) === R && (m.userData.puff = (m.userData.puff ?? Math.random() * .8) - dt) < 0) { m.userData.puff = .3 + Math.random() * .2; world.puff(mouth(m), { size: .23, alpha: m.userData.p > 0 ? .5 : .8, rise: .55, life: 2.6, color: m.userData.p > 0 ? '#c9c6d6' : '#8fb45c' }); }
    if (jolly) {
      // The speech bubble rides along above his hat.
      if ((jolly.left -= dt) <= 0 || phase === 'menu') { jolly = null; $('hoho').classList.remove('on'); }
      else { const v = jolly.mesh.position.clone().setY(jolly.mesh.position.y + 1.95).project(stage.camera), el = $('hoho'), w = el.offsetWidth / 2 + 8; el.style.transform = `translate(${THREE.MathUtils.clamp((v.x + 1) / 2 * innerWidth, w, innerWidth - w)}px,${Math.max(el.offsetHeight + 12, (1 - v.y) / 2 * innerHeight)}px) translate(-50%,-100%)`; }
    }
    if (!calm) twinkle(T);
    if (!calm) for (const [s, m] of men) {
      const tail = m.userData.tail; if (!tail || m.userData.limbs) continue;
      // Reindeer flick theirs in bursts, Max wags without a break, and both go faster when picked up.
      const o = s * 1.3, deer = m.userData.p > 0, on = s === sel, beat = on ? 1 : deer ? .25 + .75 * Math.max(0, Math.sin(T * 1.5 + o)) ** 2 : .8;
      tail.rotation.set(-.12 + Math.sin(T * 2.3 + o) * .12 * beat, 0, Math.sin(T * (on ? 19 : deer ? 13 : 10) + o) * (deer ? .55 : .5) * beat);
    }
    shade.update([...men.values(), ...pile], GROUND);
    for (const [s, o] of men) if (s !== sel && !busy && o.position.y > 0 && o.position.y < .24 && phase === 'play') o.position.y = 0;
    if (!calm && (idle -= dt) < 0) { idle = 38; world.flySleigh(false); }
  });
  stage.insets = () => {
    const box = id => $(id).getBoundingClientRect(), bar = box('bar'), p = portrait();
    if (p) return { t: box('tagTop').bottom + 8, b: innerHeight - box('tagBot').top + 6, l: 6, r: 6 };
    const list = document.body.classList.contains('list') ? box('panel').width + 24 : 0, side = innerHeight < 520 ? 150 : Math.min(230, innerWidth * .17);
    return { t: 4, b: innerHeight - bar.top, l: side, r: Math.max(list, side * .6) };
  };
  stage.cinemaShift = () => phase === 'menu' ? (portrait() ? { x: 0, y: -innerHeight * .2 } : { x: innerWidth * .17, y: 0 }) : { x: 0, y: 0 };
  stage.onResize = () => { if (phase === 'play') home(); else stage.shiftGoal = stage.cinemaShift(); };
  sync(); ui(); wire($('board')); toMenu(); stage.shift = { ...stage.shiftGoal }; stage.at = { ...stage.goal, dist: stage.goal.dist + 5, el: 26 };
  stage.start(); document.body.classList.add('ready'); if (!calm) warmUp();
  window.sleighmate = { stage, world, get game() { return game; }, get busy() { return busy; }, get phase() { return phase; }, begin, play, screen(sq, y = 0) { const v = at(sq).setY(y).project(stage.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } };
}
main();
