import test from 'node:test';
import assert from 'node:assert/strict';
import { drive } from './runs.mjs';
test('whole runs: a careful driver lasts a while', () => { const all = [1, 2, 3].map(s => drive(s)); console.log('   ' + all.map(r => `${Math.round(r.far)} m ${r.state}`).join(', ')); assert.ok(all.every(r => !r.bad)); assert.ok([...all].sort((a, b) => a.far - b.far)[1].far > 900); });
