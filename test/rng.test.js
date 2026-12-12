import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../js/rules/rng.js';

test('same seed gives same sequence, different seed differs', () => {
  const a = makeRng('abc'), b = makeRng('abc'), c = makeRng('abd');
  const sa = [a(), a(), a()], sb = [b(), b(), b()], sc = [c(), c(), c()];
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  for (const v of sa) assert.ok(v >= 0 && v < 1);
});
