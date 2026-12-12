import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL, MARGIN, BOARD_W, BOARD_H, ICON, PIECE_SIZE, PIECE_SCALE, toPixel } from '../js/view/sprites.js';

test('board geometry', () => {
  assert.equal(CELL, 30);
  assert.equal(MARGIN, 22);
  assert.equal(BOARD_W, 284);
  assert.equal(BOARD_H, 314);
});

test('toPixel maps intersections and flips for cho', () => {
  assert.deepEqual(toPixel(0, 0, false), { px: 22, py: 22 });
  assert.deepEqual(toPixel(8, 9, false), { px: 262, py: 292 });
  assert.deepEqual(toPixel(0, 0, true), { px: 262, py: 292 });
  assert.deepEqual(toPixel(4, 1, true), { px: 142, py: 262 });
});

test('every piece kind has a 40x40 fine pixel picture (drawn at 2x) in the palette letters', () => {
  assert.equal(PIECE_SCALE, 2);
  for (const kind of ['king', 'cha', 'po', 'ma', 'sang', 'sa', 'jol']) {
    const icon = ICON[kind];
    assert.equal(icon.length, 40, kind);
    for (const row of icon) assert.match(row, /^[.#abw]{40}$/, `${kind}: ${row}`);
    assert.ok(icon.join('').replace(/\./g, '').length > 300, `${kind} is not empty`);
  }
});

test('piece sizes follow a real set: king biggest, sa and jol smallest, all fit a cell', () => {
  assert.ok(PIECE_SIZE.king > PIECE_SIZE.cha && PIECE_SIZE.cha > PIECE_SIZE.jol);
  assert.equal(PIECE_SIZE.sa, PIECE_SIZE.jol);
  for (const s of Object.values(PIECE_SIZE)) assert.ok(s <= CELL);
});
