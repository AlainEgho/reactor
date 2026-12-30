import test from 'node:test'; import assert from 'node:assert/strict';
import { ARMIES, KEYS, pairOf, possessive, dressed, PAIR } from '../src/armies.js'; import { SONGS, score } from '../src/songs.js';

test('seven armies, each with everything the game asks of one', () => {
  assert.equal(KEYS.length, 7); for (const k of KEYS) { const a = ARMIES[k]; assert.match(a.name, /^The /); for (const f of ['adj', 'lang', 'cry', 'say']) assert.ok(a[f], k + f); for (let r = 1; r <= 12; r++) assert.ok(a.who[r], k + r); assert.equal(a.plane.length, 2); for (let i = 0; i < 40; i++) assert.match(a.flag[0]((i % 8 + .5) / 8, (Math.floor(i / 8) + .5) / 5), /^#[0-9a-f]{6}$/); assert.ok(dressed(k, 1).facing !== dressed(k, -1).facing); }
});
test('only two different armies can meet; anything else is the Allies against the Germans', () => { assert.deepEqual(PAIR, ['us', 'ge']); assert.deepEqual(pairOf(['jp', 'ar']), ['jp', 'ar']); for (const bad of [null, 'jp', ['jp'], ['jp', 'jp'], ['jp', 'xx'], ['constructor', 'jp'], {}]) assert.deepEqual(pairOf(bad), ['us', 'ge']); });
test('whose captain it is, in good English', () => { assert.equal(possessive('The Allies'), 'The Allies’'); assert.equal(possessive('The Japanese'), 'The Japanese'); assert.equal(possessive('The Turks'), 'The Turks’'); });
test('every army has two songs or more, and tune and chords are equally long', () => {
  for (const k of [...KEYS, 'sc', 'en', 'eg', 'rm', 'bo', 'al']) assert.ok(SONGS.filter(s => s.army === k).length >= 2, k);
  for (const s of SONGS) { const n = s.notes.split(' '); assert.equal(n.length % 2, 0, s.name); let u = 0; for (let i = 0; i < n.length; i += 2) { assert.match(n[i], /^(r|[A-G]#?[2-6])$/, s.name); assert.ok(+n[i + 1] > 0, s.name); u += +n[i + 1]; } const c = s.chords.split(' ').length * s.span + s.pick; assert.ok(Math.abs(u - c) < s.span + .01, `${s.name}: ${u} beats, chords for ${c}`); if (!['us', 'ge'].includes(s.army)) assert.equal(u, c, s.name); }
});
test('every song can be turned into a score', () => { for (const s of SONGS) { const q = score(s, {}, {}, {}); assert.ok(q.sec > 14 && q.sec < 60, `${s.name} ${q.sec}`); assert.ok(q.list.every(([t, f], i) => t >= 0 && typeof f === 'function' && (!i || t >= q.list[i - 1][0])), s.name); } });
