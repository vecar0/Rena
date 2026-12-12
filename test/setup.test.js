import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, assignSides } from '../js/rules/setup.js';
import { TRAIT_IDS } from '../js/rules/constants.js';

test('same seed gives identical match', () => {
  assert.deepEqual(createMatch('s1', 'm'), createMatch('s1', 'm'));
  assert.notDeepEqual(createMatch('s1', 'm').terrain, createMatch('s2', 'm').terrain);
});

test('new match starts in draft with 3 gi and no traits', () => {
  const s = createMatch('s1', 'm');
  assert.equal(s.phase, 'draft');
  assert.equal(s.turn, 1);
  assert.equal(s.players.han.gi, 3);
  assert.deepEqual(s.players.cho.traits, []);
  assert.equal(s.pieces.length, 32);
});

test('terrain counts and point symmetry', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e']) {
    const { terrain } = createMatch(seed, 'm');
    const n = (t) => terrain.filter((x) => x.type === t).length;
    assert.equal(n('rock'), 4); assert.equal(n('swamp'), 2); assert.equal(n('spring'), 2);
    for (const t of terrain) {
      assert.ok(terrain.some((u) => u.x === 8 - t.x && u.y === 9 - t.y && u.type === t.type), `${seed} ${t.x},${t.y}`);
    }
    assert.equal(new Set(terrain.map((t) => `${t.x},${t.y}`)).size, 8);
  }
});

test('terrain only on empty squares in rows 3..6', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
    const s = createMatch(seed, 'm');
    for (const t of s.terrain) {
      assert.ok(t.y >= 3 && t.y <= 6);
      assert.ok(!s.pieces.some((p) => p.x === t.x && p.y === t.y));
    }
  }
});

test('draft offers 6 distinct traits with order A,B,B,A', () => {
  const s = createMatch('s1', 'm');
  assert.equal(s.draft.offer.length, 6);
  assert.equal(new Set(s.draft.offer).size, 6);
  for (const t of s.draft.offer) assert.ok(TRAIT_IDS.includes(t));
  const [a, b, c, d] = s.draft.order;
  assert.ok(a !== b && b === c && a === d);
  assert.equal(s.draft.index, 0);
});

test('assignSides gives each role a different side, deterministically', () => {
  const r = assignSides('x');
  assert.notEqual(r.host, r.guest);
  assert.deepEqual(r, assignSides('x'));
  const seen = new Set(['1', '2', '3', '4', '5', '6', '7', '8'].map((s) => assignSides(s).host));
  assert.equal(seen.size, 2);
});
