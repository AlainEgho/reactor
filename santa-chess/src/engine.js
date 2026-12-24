// Chess rules and search. No dependencies and no DOM, so it runs in the page, in a worker and in Node.
//
// Board: 0x88, square = rank * 16 + file, rank 0 is rank 1. Pieces 1..6 = P N B R Q K, negative for Black.
// Move:  from | to << 7 | promotion << 14 | flag << 17 | captured type << 20.

export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const F_DOUBLE = 1, F_EP = 2, F_CK = 3, F_CQ = 4;

export const from = m => m & 127;
export const to = m => (m >> 7) & 127;
export const promo = m => (m >> 14) & 7;
export const flag = m => (m >> 17) & 7;
export const captured = m => (m >> 20) & 7;
export const isEp = m => flag(m) === F_EP;
export const isCastle = m => flag(m) >= F_CK;
export const name = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
export const square = n => (n.charCodeAt(1) - 49) * 16 + n.charCodeAt(0) - 97;
const mk = (f, t, p, fl, c) => f | t << 7 | p << 14 | fl << 17 | c << 20;

const KNIGHT = [33, 31, 18, 14, -33, -31, -18, -14];
const DIAG = [17, 15, -17, -15], ORTH = [16, -16, 1, -1], ALL = [...DIAG, ...ORTH];

// Which castling rights survive a move that touches this square.
const RIGHTS = new Uint8Array(128).fill(15);
RIGHTS[0] = 13; RIGHTS[7] = 14; RIGHTS[4] = 12; RIGHTS[0x70] = 7; RIGHTS[0x77] = 11; RIGHTS[0x74] = 3;

// ---------- Evaluation tables (rank 8 first, seen from White) ----------
const VALUE = [0, 100, 320, 330, 500, 900, 0];
const PST = [null,
  [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5,
   0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
   -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
   -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
   -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
   -5,0,5,5,5,5,0,-5, -10,0,5,5,5,5,0,-10, -10,0,0,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
   -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
];
const PAWN_EG = [0,0,0,0,0,0,0,0, 90,90,90,90,90,90,90,90, 50,50,50,50,50,50,50,50, 28,28,28,28,28,28,28,28,
  12,12,12,12,12,12,12,12, 4,4,4,4,4,4,4,4, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0];
const KING_EG = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30,
  -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50];
const PHASE = [0, 0, 1, 1, 2, 4, 0];

// MG/EG[piece + 6][square], already signed so that positive is good for White.
const MG = [], EG = [];
for (let pc = -6; pc <= 6; pc++) {
  const mg = new Int16Array(128), eg = new Int16Array(128), t = Math.abs(pc);
  if (t) for (let s = 0; s < 128; s++) if (!(s & 0x88)) {
    const r = s >> 4, i = (pc > 0 ? 7 - r : r) * 8 + (s & 7), sg = Math.sign(pc);
    mg[s] = sg * (VALUE[t] + PST[t][i]);
    eg[s] = sg * (VALUE[t] + (t === P ? PAWN_EG[i] : t === K ? KING_EG[i] : PST[t][i]));
  }
  MG.push(mg); EG.push(eg);
}

// ---------- Zobrist keys: two 32-bit halves ----------
let seed = 0x9e3779b9;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const table = n => Int32Array.from({ length: n }, rnd);
const ZL = table(13 * 128), ZH = table(13 * 128), CL = table(16), CH = table(16), EL = table(128), EH = table(128);
const SL = rnd(), SH = rnd();

export class Position {
  constructor(fen = START) { this.load(fen); }

  load(fen) {
    const [rows, side, rights, ep, half, full] = fen.trim().split(/\s+/);
    this.b = new Int8Array(128); this.king = [0, 0];
    this.mg = this.eg = this.phase = 0; this.lo = this.hi = 0;
    rows.split('/').forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (ch >= '1' && ch <= '8') { f += +ch; continue; }
        const t = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1;
        this._put((7 - i) * 16 + f++, ch < 'a' ? t : -t);
      }
    });
    this.side = side === 'b' ? -1 : 1;
    this.castle = [...'KQkq'].reduce((a, c, i) => a | ((rights || '').includes(c) ? 1 << i : 0), 0);
    this.ep = !ep || ep === '-' ? -1 : square(ep);
    this.half = +half || 0; this.full = +full || 1;
    this.lo ^= CL[this.castle] ^ (this.side < 0 ? SL : 0) ^ (this.ep >= 0 ? EL[this.ep] : 0);
    this.hi ^= CH[this.castle] ^ (this.side < 0 ? SH : 0) ^ (this.ep >= 0 ? EH[this.ep] : 0);
    this.stack = [];
  }

  fen() {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let gap = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.b[r * 16 + f];
        if (!p) { gap++; continue; }
        if (gap) { out += gap; gap = 0; }
        const c = 'pnbrqk'[Math.abs(p) - 1];
        out += p > 0 ? c.toUpperCase() : c;
      }
      if (gap) out += gap;
      if (r) out += '/';
    }
    const rights = [...'KQkq'].filter((_, i) => this.castle & 1 << i).join('') || '-';
    return `${out} ${this.side > 0 ? 'w' : 'b'} ${rights} ${this.ep < 0 ? '-' : name(this.ep)} ${this.half} ${this.full}`;
  }

  _put(s, p) {
    this.b[s] = p; const i = p + 6;
    this.mg += MG[i][s]; this.eg += EG[i][s]; this.phase += PHASE[p < 0 ? -p : p];
    this.lo ^= ZL[i * 128 + s]; this.hi ^= ZH[i * 128 + s];
    if (p === K) this.king[0] = s; else if (p === -K) this.king[1] = s;
  }
  _rem(s) {
    const p = this.b[s], i = p + 6; this.b[s] = 0;
    this.mg -= MG[i][s]; this.eg -= EG[i][s]; this.phase -= PHASE[p < 0 ? -p : p];
    this.lo ^= ZL[i * 128 + s]; this.hi ^= ZH[i * 128 + s];
  }

  attacked(s, by) {
    const b = this.b;
    let t = s - 16 * by - 1; if (!(t & 0x88) && b[t] === by * P) return true;
    t = s - 16 * by + 1; if (!(t & 0x88) && b[t] === by * P) return true;
    for (let i = 0; i < 8; i++) {
      t = s + KNIGHT[i]; if (!(t & 0x88) && b[t] === by * N) return true;
      const d = ALL[i], slider = i < 4 ? B : R;
      t = s + d; if (!(t & 0x88) && b[t] === by * K) return true;
      while (!(t & 0x88)) {
        const p = b[t] * by;
        if (p) { if (p === slider || p === Q) return true; break; }
        t += d;
      }
    }
    return false;
  }
  inCheck() { return this.attacked(this.king[this.side > 0 ? 0 : 1], -this.side); }

  // Pseudo-legal moves; make() rejects the ones that leave the king attacked.
  gen(capsOnly = false) {
    const { b, side } = this, out = [];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s] * side;
      if (p <= 0) continue;
      if (p === P) {
        const f = 16 * side, last = side > 0 ? 7 : 0, home = side > 0 ? 1 : 6;
        for (const d of [f - 1, f + 1]) {
          const t = s + d; if (t & 0x88) continue;
          const c = b[t] * side;
          if (c < 0) {
            if (t >> 4 === last) for (let q = Q; q >= N; q--) out.push(mk(s, t, q, 0, -c));
            else out.push(mk(s, t, 0, 0, -c));
          } else if (t === this.ep) out.push(mk(s, t, 0, F_EP, P));
        }
        const t = s + f;
        if (!b[t]) {
          if (t >> 4 === last) { for (let q = Q; q >= (capsOnly ? Q : N); q--) out.push(mk(s, t, q, 0, 0)); }
          else if (!capsOnly) {
            out.push(mk(s, t, 0, 0, 0));
            if (s >> 4 === home && !b[t + f]) out.push(mk(s, t + f, 0, F_DOUBLE, 0));
          }
        }
        continue;
      }
      const slide = p === B || p === R || p === Q;
      for (const d of p === N ? KNIGHT : p === B ? DIAG : p === R ? ORTH : ALL) {
        for (let t = s + d; !(t & 0x88); t += d) {
          const c = b[t] * side;
          if (c > 0) break;
          if (c < 0) { out.push(mk(s, t, 0, 0, -c)); break; }
          if (!capsOnly) out.push(mk(s, t, 0, 0, 0));
          if (!slide) break;
        }
      }
      if (p === K && !capsOnly) {
        const shift = side > 0 ? 0 : 2, foe = -side;
        if (this.castle & 1 << shift && !b[s + 1] && !b[s + 2] && !this.attacked(s, foe) && !this.attacked(s + 1, foe)) out.push(mk(s, s + 2, 0, F_CK, 0));
        if (this.castle & 2 << shift && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.attacked(s, foe) && !this.attacked(s - 1, foe)) out.push(mk(s, s - 2, 0, F_CQ, 0));
      }
    }
    return out;
  }

  // Plays the move. Returns false, with nothing changed, if it leaves the mover's king in check.
  make(m) {
    const f = from(m), t = to(m), fl = flag(m), side = this.side, p = this.b[f];
    const capSq = fl === F_EP ? t - 16 * side : t, cap = this.b[capSq];
    this.stack.push(m, p, cap, this.castle, this.ep, this.half, this.lo, this.hi);
    if (cap) this._rem(capSq);
    this._rem(f);
    this._put(t, promo(m) ? promo(m) * side : p);
    if (fl === F_CK) { this._rem(t + 1); this._put(t - 1, R * side); }
    else if (fl === F_CQ) { this._rem(t - 2); this._put(t + 1, R * side); }
    this.lo ^= CL[this.castle]; this.hi ^= CH[this.castle];
    this.castle &= RIGHTS[f] & RIGHTS[t];
    this.lo ^= CL[this.castle] ^ SL; this.hi ^= CH[this.castle] ^ SH;
    if (this.ep >= 0) { this.lo ^= EL[this.ep]; this.hi ^= EH[this.ep]; }
    this.ep = -1;
    if (fl === F_DOUBLE) {
      // Only a real en passant chance counts, so repetition is judged correctly.
      const l = t - 1, r = t + 1;
      if ((!(l & 0x88) && this.b[l] === -side * P) || (!(r & 0x88) && this.b[r] === -side * P)) {
        this.ep = t - 16 * side; this.lo ^= EL[this.ep]; this.hi ^= EH[this.ep];
      }
    }
    this.half = cap || p === side * P ? 0 : this.half + 1;
    if (side < 0) this.full++;
    this.side = -side;
    if (this.attacked(this.king[side > 0 ? 0 : 1], -side)) { this.unmake(); return false; }
    return true;
  }

  unmake() {
    const st = this.stack;
    const hi = st.pop(), lo = st.pop(), half = st.pop(), ep = st.pop(), castle = st.pop(), cap = st.pop(), p = st.pop(), m = st.pop();
    const f = from(m), t = to(m), fl = flag(m), side = -this.side;
    this.side = side; if (side < 0) this.full--;
    if (fl === F_CK) { this._rem(t - 1); this._put(t + 1, R * side); }
    else if (fl === F_CQ) { this._rem(t + 1); this._put(t - 2, R * side); }
    this._rem(t); this._put(f, p);
    if (cap) this._put(fl === F_EP ? t - 16 * side : t, cap);
    this.castle = castle; this.ep = ep; this.half = half; this.lo = lo; this.hi = hi;
  }

  // A pass, used by the search.
  makeNull() {
    this.stack.push(this.ep, this.lo, this.hi);
    if (this.ep >= 0) { this.lo ^= EL[this.ep]; this.hi ^= EH[this.ep]; }
    this.ep = -1; this.lo ^= SL; this.hi ^= SH; this.side = -this.side;
  }
  unmakeNull() { const s = this.stack; this.hi = s.pop(); this.lo = s.pop(); this.ep = s.pop(); this.side = -this.side; }

  legal() { return this.gen().filter(m => this.make(m) && (this.unmake(), true)); }
  key() { return this.lo + ':' + this.hi; }

  // Standard algebraic notation for a legal move in this position.
  san(m) {
    const f = from(m), t = to(m), p = Math.abs(this.b[f]);
    let s;
    if (flag(m) === F_CK) s = 'O-O';
    else if (flag(m) === F_CQ) s = 'O-O-O';
    else if (p === P) s = (captured(m) ? 'abcdefgh'[f & 7] + 'x' : '') + name(t) + (promo(m) ? '=' + ' NBRQ'[promo(m) - 1] : '');
    else {
      const twins = this.legal().filter(x => to(x) === t && from(x) !== f && Math.abs(this.b[from(x)]) === p).map(from);
      let dis = '';
      if (twins.length) {
        if (!twins.some(x => (x & 7) === (f & 7))) dis = 'abcdefgh'[f & 7];
        else if (!twins.some(x => x >> 4 === f >> 4)) dis = String((f >> 4) + 1);
        else dis = name(f);
      }
      s = '  NBRQK'[p] + dis + (captured(m) ? 'x' : '') + name(t);
    }
    this.make(m);
    if (this.inCheck()) s += this.legal().length ? '+' : '#';
    this.unmake();
    return s;
  }

  // Neither side can possibly give mate: bare kings, one minor piece, or bishops all on one colour.
  deadDrawn() {
    let knights = 0, light = 0, dark = 0;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) continue;
      const p = Math.abs(this.b[s]);
      if (p === P || p === R || p === Q) return false;
      if (p === N) knights++;
      if (p === B) ((s >> 4) + (s & 7)) & 1 ? light++ : dark++;
    }
    return knights ? knights === 1 && !light && !dark : !light || !dark;
  }
}

// A position plus its history: what the page plays on.
export class Game {
  constructor(moves = [], start = START) {
    this.start = start; this.pos = new Position(start); this.moves = []; this.sans = []; this.keys = [this.pos.key()];
    for (const m of moves) if (!this.play(m)) throw new Error('illegal move in saved game');
  }
  play(m) {
    if (!this.pos.legal().includes(m)) return false;
    this.sans.push(this.pos.san(m)); this.pos.make(m); this.moves.push(m); this.keys.push(this.pos.key());
    return true;
  }
  undo() {
    if (!this.moves.length) return 0;
    this.pos.unmake(); this.keys.pop(); this.sans.pop();
    return this.moves.pop();
  }
  // null while play goes on, otherwise { winner: 1 | -1 | 0, reason }.
  result() {
    const { pos, keys } = this;
    if (!pos.legal().length) return pos.inCheck() ? { winner: -pos.side, reason: 'checkmate' } : { winner: 0, reason: 'stalemate' };
    if (pos.deadDrawn()) return { winner: 0, reason: 'material' };
    if (pos.half >= 100) return { winner: 0, reason: 'fifty' };
    const now = keys[keys.length - 1];
    if (keys.filter(k => k === now).length >= 3) return { winner: 0, reason: 'repetition' };
    return null;
  }
}

// ---------- Search ----------
const MATE = 30000, INF = 32000, TT_BITS = 19, TT_SIZE = 1 << TT_BITS;

const PASSED = [0, 5, 10, 20, 35, 60, 100, 0];
const wp = new Int8Array(10), bp = new Int8Array(10); // most advanced / rearmost pawn helpers, per file
function evaluate(pos) {
  const b = pos.b;
  let mg = pos.mg, eg = pos.eg, wb = 0, bb = 0;
  // wLow/bHigh: rearmost pawn of each colour on each file, which is what stops a passed pawn.
  wp.fill(9); bp.fill(-1);
  for (let r = 1; r < 7; r++) for (let f = 0; f < 8; f++) {
    const p = b[r * 16 + f];
    if (p === P) { if (wp[f + 1] === 9) wp[f + 1] = r; else { mg -= 10; eg -= 18; } }
    else if (p === -P) { if (bp[f + 1] >= 0) { mg += 10; eg += 18; } bp[f + 1] = r; }
  }
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) { s += 7; continue; }
    const p = b[s]; if (!p) continue;
    const f = (s & 7) + 1, r = s >> 4;
    if (p === P) {
      if (bp[f] <= r && bp[f - 1] <= r && bp[f + 1] <= r) { mg += PASSED[r] >> 1; eg += PASSED[r]; }
      if (wp[f - 1] === 9 && wp[f + 1] === 9) { mg -= 10; eg -= 12; }
    } else if (p === -P) {
      if (wp[f] >= r && wp[f - 1] >= r && wp[f + 1] >= r) { mg -= PASSED[7 - r] >> 1; eg -= PASSED[7 - r]; }
      if (bp[f - 1] < 0 && bp[f + 1] < 0) { mg += 10; eg += 12; }
    } else if (p === R) { if (wp[f] === 9) mg += bp[f] < 0 ? 22 : 11; }
    else if (p === -R) { if (bp[f] < 0) mg -= wp[f] === 9 ? 22 : 11; }
    else if (p === B || p === -B) {
      p > 0 ? wb++ : bb++;
      let n = 0;
      for (const d of DIAG) for (let t = s + d; !(t & 0x88); t += d) { n++; if (b[t]) break; }
      const v = (n - 6) * 4; if (p > 0) { mg += v; eg += v; } else { mg -= v; eg -= v; }
    } else if (p === K) { for (let i = 15; i <= 17; i++) if (!(s + i & 0x88) && b[s + i] === P) mg += 9; }
    else if (p === -K) { for (let i = 15; i <= 17; i++) if (!(s - i & 0x88) && b[s - i] === -P) mg -= 9; }
  }
  if (wb > 1) { mg += 25; eg += 40; }
  if (bb > 1) { mg -= 25; eg -= 40; }
  const ph = Math.min(24, pos.phase);
  return Math.round((mg * ph + eg * (24 - ph)) / 24) * pos.side + 8;
}

export class Search {
  constructor() {
    this.lock = new Int32Array(TT_SIZE); this.move = new Int32Array(TT_SIZE);
    this.score = new Int16Array(TT_SIZE); this.info = new Uint8Array(TT_SIZE); // depth << 2 | bound
    this.hist = new Int32Array(13 * 128); this.killers = new Int32Array(256);
  }

  order(pos, moves, first, ply) {
    const { hist, killers } = this, b = pos.b;
    const sc = moves.map(m => {
      if (m === first) return 1e9;
      const c = captured(m), p = Math.abs(b[from(m)]);
      if (c || promo(m)) return 1e8 + (c * 16 - p + promo(m) * 16) * 1000;
      if (m === killers[ply * 2]) return 9e7;
      if (m === killers[ply * 2 + 1]) return 8e7;
      return hist[(b[from(m)] + 6) * 128 + to(m)];
    });
    for (let i = 1; i < moves.length; i++) {
      const m = moves[i], s = sc[i]; let j = i - 1;
      while (j >= 0 && sc[j] < s) { moves[j + 1] = moves[j]; sc[j + 1] = sc[j]; j--; }
      moves[j + 1] = m; sc[j + 1] = s;
    }
    return moves;
  }

  tick() { if ((++this.nodes & 1023) === 0 && performance.now() > this.deadline) throw this; }

  quiet(pos, a, b, ply) {
    this.tick();
    const check = ply < 60 && pos.inCheck();
    let best = -INF;
    if (!check) {
      best = evaluate(pos);
      if (best >= b || ply > 90) return best;
      if (best > a) a = best;
    }
    const stand = best; let any = false;
    for (const m of this.order(pos, pos.gen(!check), 0, ply)) {
      if (!check && !promo(m) && stand + VALUE[captured(m)] + 200 < a) continue;
      if (!pos.make(m)) continue;
      any = true;
      const s = -this.quiet(pos, -b, -a, ply + 1);
      pos.unmake();
      if (s > best) { best = s; if (s > a) { a = s; if (s >= b) break; } }
    }
    return check && !any ? ply - MATE : best;
  }

  repeated(pos) {
    const n = this.path.length;
    for (let i = n - 2; i >= 0 && i >= n - 1 - pos.half; i -= 2) if (this.path[i] === pos.lo && this.pathHi[i] === pos.hi) return true;
    return false;
  }

  node(pos, depth, a, b, ply, canNull) {
    if (depth <= 0) return this.quiet(pos, a, b, ply);
    this.tick();
    if (ply && (pos.half >= 100 || this.repeated(pos))) return 0;
    const slot = pos.lo & TT_SIZE - 1, a0 = a;
    let first = 0;
    if (this.lock[slot] === pos.hi) {
      first = this.move[slot];
      const inf = this.info[slot];
      let s = this.score[slot];
      if (s > MATE - 200) s -= ply; else if (s < 200 - MATE) s += ply;
      if (ply && inf >> 2 >= depth) {
        const k = inf & 3;
        if (k === 1 || (k === 2 && s >= b) || (k === 3 && s <= a)) return s;
      }
    }
    const check = pos.inCheck();
    if (check && ply < 40) depth++;
    if (canNull && !check && depth >= 3 && pos.phase > 4 && b < MATE - 200) {
      pos.makeNull(); this.path.push(pos.lo); this.pathHi.push(pos.hi);
      let s;
      try { s = -this.node(pos, depth - 3, -b, 1 - b, ply + 1, false); }
      finally { this.path.pop(); this.pathHi.pop(); }
      pos.unmakeNull();
      if (s >= b) return s > MATE - 200 ? b : s;
    }
    let best = -INF, bm = 0, n = 0;
    for (const m of this.order(pos, pos.gen(), first, ply)) {
      const mover = pos.b[from(m)];
      if (!pos.make(m)) continue;
      n++;
      this.path.push(pos.lo); this.pathHi.push(pos.hi);
      let s;
      const quietMove = !captured(m) && !promo(m);
      try {
        if (n === 1) s = -this.node(pos, depth - 1, -b, -a, ply + 1, true);
        else {
          const cut = n > 4 && depth >= 3 && quietMove && !check ? (n > 14 ? 2 : 1) : 0;
          s = -this.node(pos, depth - 1 - cut, -a - 1, -a, ply + 1, true);
          if (cut && s > a) s = -this.node(pos, depth - 1, -a - 1, -a, ply + 1, true);
          if (s > a && s < b) s = -this.node(pos, depth - 1, -b, -a, ply + 1, true);
        }
      } finally { this.path.pop(); this.pathHi.pop(); }
      pos.unmake();
      if (s > best) {
        best = s; bm = m;
        if (!ply) this.rootBest = m;
        if (s > a) {
          a = s;
          if (s >= b) {
            if (quietMove && ply < 128) {
              if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
              this.hist[(mover + 6) * 128 + to(m)] += depth * depth;
            }
            break;
          }
        }
      }
    }
    if (!n) return check ? ply - MATE : 0;
    let st = best;
    if (st > MATE - 200) st += ply; else if (st < 200 - MATE) st -= ply;
    this.lock[slot] = pos.hi; this.move[slot] = bm; this.score[slot] = st;
    this.info[slot] = Math.min(63, depth) << 2 | (best >= b ? 2 : best > a0 ? 1 : 3);
    return best;
  }

  begin(game, ms) {
    // Search on a copy, so running out of time never leaves the real game mid-move.
    this.path = game.keys.map(k => +k.split(':')[0]); this.pathHi = game.keys.map(k => +k.split(':')[1]);
    this.nodes = 0; this.deadline = performance.now() + ms; this.hist.fill(0); this.killers.fill(0);
    return new Position(game.pos.fen());
  }

  // Best move by iterative deepening. Returns { move, score, depth }.
  best(game, { ms = 1000, depth = 40 } = {}) {
    const legal = game.pos.legal();
    let out = { move: legal[0] || 0, score: 0, depth: 0 };
    if (legal.length < 2) return out;
    const pathLen = game.keys.length;
    for (let d = 1; d <= depth; d++) {
      const pos = d === 1 ? this.begin(game, ms) : new Position(game.pos.fen());
      this.path.length = this.pathHi.length = pathLen; this.rootBest = 0;
      try {
        const score = this.node(pos, d, -INF, INF, 0, false);
        out = { move: this.rootBest, score, depth: d };
        if (Math.abs(score) > MATE - 200) break;
      } catch (e) {
        if (e !== this) throw e;
        if (this.rootBest && d > 1) out.move = this.rootBest;
        break;
      }
    }
    out.nodes = this.nodes;
    return out;
  }

  // Every legal move with its own score, for the levels that are meant to slip up.
  scores(game, depth) {
    const pos = this.begin(game, Infinity);
    return pos.legal().map(m => {
      pos.make(m); this.path.push(pos.lo); this.pathHi.push(pos.hi);
      const s = this.repeated(pos) ? 0 : -this.node(pos, depth - 1, -INF, INF, 1, true);
      this.path.pop(); this.pathHi.pop(); pos.unmake();
      return { move: m, score: s };
    }).sort((x, y) => y.score - x.score);
  }
}

export const LEVELS = [
  { id: 'easy', depth: 1, noise: 130, slip: 0.22 },
  { id: 'medium', depth: 3, noise: 35, slip: 0.04 },
  { id: 'hard', ms: 700, max: 6 },
  { id: 'expert', ms: 2800, max: 40 },
];

export function choose(search, game, levelId, random = Math.random) {
  const lv = LEVELS.find(l => l.id === levelId) || LEVELS[1];
  if (lv.ms) return search.best(game, { ms: lv.ms, depth: lv.max }).move;
  const list = search.scores(game, lv.depth);
  if (list[0].score > MATE - 10 && random() > lv.slip) return list[0].move;
  if (random() < lv.slip) return list[Math.floor(random() * Math.min(list.length, 8))].move;
  let pick = list[0], top = -Infinity;
  for (const e of list) { const v = e.score + (random() + random() - 1) * lv.noise; if (v > top) { top = v; pick = e; } }
  return pick.move;
}
