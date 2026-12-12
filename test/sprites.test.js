import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL, BOARD_W, BOARD_H, HANJA, toPixel } from '../js/view/sprites.js';

test('board geometry', () => {
  assert.equal(CELL, 16);
  assert.equal(BOARD_W, 160);
  assert.equal(BOARD_H, 176);
});

test('toPixel maps intersections and flips for cho', () => {
  assert.deepEqual(toPixel(0, 0, false), { px: 16, py: 16 });
  assert.deepEqual(toPixel(8, 9, false), { px: 144, py: 160 });
  assert.deepEqual(toPixel(0, 0, true), { px: 144, py: 160 });
  assert.deepEqual(toPixel(4, 1, true), { px: 80, py: 144 });
});

test('every hanja glyph is a 10x10 bitmap', () => {
  const keys = ['cha','po','ma','sang','sa','jol_han','jol_cho','king_han','king_cho'];
  assert.deepEqual(Object.keys(HANJA).sort(), keys.sort());
  for (const k of keys) {
    assert.equal(HANJA[k].length, 10, k);
    for (const row of HANJA[k]) assert.match(row, /^[#.]{10}$/, k);
  }
});
