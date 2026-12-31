// Reads an OpenStreetMap .osm.pbf file: points, lines and labels, nothing that can run. Gives back what keep(tags) wants, with coordinates.
import { inflateSync } from 'node:zlib';
class Reader {
  constructor(b, i = 0, end = b.length) { this.b = b; this.i = i; this.end = end; }
  int() { let v = 0, m = 1, c; do { if (this.i >= this.end) throw new Error('The file ends too early'); c = this.b[this.i++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; }
  zig() { const v = this.int(); return v % 2 ? -(v + 1) / 2 : v / 2; }
  // Calls f(field number, value): a number, or a reader over the bytes.
  each(f) { while (this.i < this.end) { const k = this.int(), t = k & 7, n = Math.floor(k / 8); if (t === 0) f(n, this.int()); else if (t === 2) { const l = this.int(), r = new Reader(this.b, this.i, this.i + l); if (r.end > this.end) throw new Error('A part is longer than the file'); this.i += l; f(n, r); } else if (t === 1) this.i += 8; else if (t === 5) this.i += 4; else throw new Error(`Unknown field type ${t}`); } }
  list(sign) { const o = []; while (this.i < this.end) o.push(sign ? this.zig() : this.int()); return o; }
  bytes() { return this.b.subarray(this.i, this.end); }
  text() { return Buffer.from(this.bytes()).toString('utf8'); }
}
const signed = v => v >= 2 ** 63 ? v - 2 ** 64 : v;
function* blocks(file) { for (let at = 0; at < file.length;) { const n = file.readUInt32BE(at); if (n > 65536) throw new Error('Not an .osm.pbf file'); let type = '', size = 0; new Reader(file, at + 4, at + 4 + n).each((f, v) => { if (f === 1) type = v.text(); if (f === 3) size = v; }); at += 4 + n; let data = null; new Reader(file, at, at + size).each((f, v) => { if (f === 1) data = v.bytes(); if (f === 3) data = inflateSync(v.bytes(), { maxOutputLength: 64e6 }); }); at += size; if (!data) throw new Error('Unknown compression'); yield [type, data]; } }
// Joins lines end to end into closed rings.
export function rings(lines) { const left = lines.map(l => [...l]), out = [], same = (a, b) => a === b; while (left.length) { const r = left.pop(); for (let go = true; go && !same(r[0], r[r.length - 1]);) { go = false; for (let i = 0; i < left.length; i++) { const l = left[i], e = r[r.length - 1]; if (same(l[0], e) || same(l[l.length - 1], e)) { r.push(...(same(l[0], e) ? l : l.reverse()).slice(1)); left.splice(i, 1); go = true; break; } } } if (r.length > 3 && same(r[0], r[r.length - 1])) out.push(r); } return out; }
export function read(file, keep) {
  const nodes = [], ids = [], lats = [], lons = [], ways = [], refs = new Map(), rels = []; let box = null, total = 0;
  for (const [type, data] of blocks(file)) {
    if (type === 'OSMHeader') { new Reader(data).each((f, v) => { if (f === 1) { const b = []; v.each((n, r) => { b[n] = signed(r % 2 ? -(r + 1) / 2 : r / 2) / 1e9; }); box = [b[4], b[1], b[3], b[2]]; } if (f === 4) { const need = v.text(); if (!['OsmSchema-V0.6', 'DenseNodes'].includes(need)) throw new Error(`Needs ${need}`); } }); continue; } if (type !== 'OSMData') continue;
    const S = [], groups = []; let g = 100, la = 0, lo = 0; new Reader(data).each((f, v) => { if (f === 1) v.each((_, s) => S.push(s.text())); else if (f === 2) groups.push(v); else if (f === 17) g = v; else if (f === 19) la = signed(v); else if (f === 20) lo = signed(v); });
    const tags = (k, v) => Object.fromEntries(k.map((a, i) => [S[a], S[v[i]]])), deg = (o, v) => (o + g * v) / 1e9;
    for (const q of groups) q.each((kind, r) => { const f = {}; r.each((n, v) => { if (n !== 5 && !(kind === 3 && n === 4)) f[n] = v; });
      if (kind === 2) { const I = f[1].list(true), A = f[8].list(true), O = f[9].list(true), kv = f[10] ? f[10].list() : []; let i = 0, a = 0, o = 0, p = 0; I.forEach((d, n) => { i += d; a += A[n]; o += O[n]; ids.push(i); lats.push(deg(la, a)); lons.push(deg(lo, o)); if (kv.length) { const t = {}; let any = false; while (kv[p]) { t[S[kv[p]]] = S[kv[p + 1]]; p += 2; any = true; } p++; if (any && keep(t, 'node')) nodes.push({ type: 'node', id: i, tags: t, lat: deg(la, a), lon: deg(lo, o) }); } }); }
      else if (kind === 1) throw new Error('Plain nodes are not supported');
      else if (kind === 3) { total++; let x = 0; const id = f[1], way = f[8] ? f[8].list(true).map(d => x += d) : []; refs.set(id, way); const t = f[2] ? tags(f[2].list(), f[3].list()) : {}; if (keep(t, 'way')) ways.push({ type: 'way', id, tags: t, way }); }
      else if (kind === 4) { const t = f[2] ? tags(f[2].list(), f[3].list()) : {}; if (t.type === 'multipolygon' && f[9] && keep(t, 'relation')) { let x = 0; const m = f[9].list(true).map(d => x += d), role = f[8].list(), sort = f[10].list(); rels.push({ id: f[1], tags: t, outer: m.filter((_, i) => sort[i] === 1 && S[role[i]] !== 'inner') }); } } });
  }
  const I = Float64Array.from(ids), find = id => { let a = 0, b = I.length - 1; while (a <= b) { const m = (a + b) >> 1; if (I[m] < id) a = m + 1; else if (I[m] > id) b = m - 1; else return { lat: lats[m], lon: lons[m] }; } return null; }; for (let i = 1; i < I.length; i++) if (I[i] <= I[i - 1]) throw new Error('Points are not in order');
  const out = [...nodes]; for (const w of ways) out.push({ type: 'way', id: w.id, tags: w.tags, geometry: w.way.map(find).filter(Boolean) }); for (const r of rels) rings(r.outer.map(i => refs.get(i)).filter(l => l && l.length > 1)).forEach((l, n) => out.push({ type: 'relation', id: `${r.id}.${n}`, tags: r.tags, geometry: l.map(find).filter(Boolean) }));
  return { elements: out, box, points: I.length, lines: total };
}
