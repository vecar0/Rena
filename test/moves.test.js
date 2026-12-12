import test from 'node:test';
import assert from 'node:assert/strict';
import { initialPieces, inPalace } from '../js/rules/board.js';
import { legalMoves } from '../js/rules/moves.js';
import { mk, has, sq } from './helpers.js';

const id = (s, side, kind, n = 0) => `${side}-${kind}-${n}`;

test('initial setup has 16 pieces per side at spec squares', () => {
  const ps = initialPieces();
  assert.equal(ps.filter((p) => p.side === 'han').length, 16);
  assert.equal(ps.filter((p) => p.side === 'cho').length, 16);
  const at = (side, kind, x, y) => ps.some((p) => p.side === side && p.kind === kind && p.x === x && p.y === y);
  assert.ok(at('han', 'king', 4, 8));
  assert.ok(at('cho', 'king', 4, 1));
  assert.ok(at('cho', 'po', 1, 2) && at('cho', 'po', 7, 2));
  assert.ok(at('han', 'po', 1, 7));
  for (const x of [0, 2, 4, 6, 8]) assert.ok(at('han', 'jol', x, 6) && at('cho', 'jol', x, 3));
  for (const [x, kind] of [[0, 'cha'], [1, 'ma'], [2, 'sang'], [3, 'sa'], [5, 'sa'], [6, 'sang'], [7, 'ma'], [8, 'cha']]) {
    assert.ok(at('han', kind, x, 9), `han ${kind} ${x}`);
    assert.ok(at('cho', kind, x, 0), `cho ${kind} ${x}`);
  }
  assert.ok(new Set(ps.map((p) => p.id)).size === 32);
});

test('cha slides until blocked and can capture enemy', () => {
  const s = mk([['han', 'cha', 0, 5], ['han', 'jol', 0, 7], ['cho', 'jol', 4, 5]]);
  const m = legalMoves(s, 'han-cha-0');
  assert.ok(has(m, 0, 0) && has(m, 0, 6));
  assert.ok(!has(m, 0, 7), 'own piece excluded');
  assert.ok(has(m, 4, 5), 'enemy included');
  assert.ok(!has(m, 5, 5), 'stops at enemy');
});

test('cha moves diagonally inside palace', () => {
  const s = mk([['han', 'cha', 3, 7]]);
  const m = legalMoves(s, 'han-cha-0');
  assert.ok(has(m, 4, 8) && has(m, 5, 9));
  const s2 = mk([['han', 'cha', 4, 7]]);
  assert.ok(!has(legalMoves(s2, 'han-cha-0'), 3, 8), 'no diagonal from edge midpoint');
});

test('po needs exactly one screen and cannot jump or capture po', () => {
  const s = mk([['han', 'po', 0, 9], ['han', 'jol', 0, 6], ['cho', 'jol', 0, 3]]);
  const m = legalMoves(s, 'han-po-0');
  assert.deepEqual(sq(m), sq([{ x: 0, y: 5 }, { x: 0, y: 4 }, { x: 0, y: 3 }]));
  const s2 = mk([['han', 'po', 0, 9], ['han', 'po', 0, 6]]);
  assert.equal(legalMoves(s2, 'han-po-0').filter((p) => p.x === 0).length, 0, 'cannot use po as screen');
  const s3 = mk([['han', 'po', 0, 9], ['han', 'jol', 0, 6], ['cho', 'po', 0, 3]]);
  assert.ok(!has(legalMoves(s3, 'han-po-0'), 0, 3), 'cannot capture po');
});

test('ma blocked by leg (myeok)', () => {
  const free = legalMoves(mk([['han', 'ma', 4, 4]]), 'han-ma-0');
  assert.equal(free.length, 8);
  const m = legalMoves(mk([['han', 'ma', 4, 4], ['cho', 'jol', 4, 5]]), 'han-ma-0');
  assert.ok(!has(m, 3, 6) && !has(m, 5, 6));
  assert.equal(m.length, 6);
});

test('sang blocked on either path square', () => {
  assert.equal(legalMoves(mk([['han', 'sang', 4, 4]]), 'han-sang-0').length, 8);
  const a = legalMoves(mk([['han', 'sang', 4, 4], ['cho', 'jol', 4, 5]]), 'han-sang-0');
  assert.ok(!has(a, 2, 7) && !has(a, 6, 7));
  const b = legalMoves(mk([['han', 'sang', 4, 4], ['cho', 'jol', 5, 6]]), 'han-sang-0');
  assert.ok(!has(b, 6, 7) && has(b, 2, 7));
});

test('sa and king stay in palace along lines', () => {
  const k = legalMoves(mk([['han', 'king', 4, 8]]), 'han-king-0');
  assert.equal(k.length, 8);
  const sa = legalMoves(mk([['han', 'sa', 3, 7]]), 'han-sa-0');
  assert.deepEqual(sq(sa), sq([{ x: 4, y: 7 }, { x: 3, y: 8 }, { x: 4, y: 8 }]));
  const mid = legalMoves(mk([['han', 'sa', 4, 7]]), 'han-sa-0');
  assert.ok(!has(mid, 3, 8) && !has(mid, 5, 8) && !has(mid, 4, 6));
  assert.ok(inPalace('cho', 3, 0) && !inPalace('cho', 3, 3) && inPalace('han', 5, 9));
});

test('jol moves forward or sideways, never back; diagonal-forward in enemy palace', () => {
  const h = legalMoves(mk([['han', 'jol', 4, 5]]), 'han-jol-0');
  assert.deepEqual(sq(h), sq([{ x: 4, y: 4 }, { x: 3, y: 5 }, { x: 5, y: 5 }]));
  const c = legalMoves(mk([['cho', 'jol', 4, 4]]), 'cho-jol-0');
  assert.ok(has(c, 4, 5) && !has(c, 4, 3));
  const p = legalMoves(mk([['han', 'jol', 3, 2]]), 'han-jol-0');
  assert.ok(has(p, 4, 1), 'diagonal forward along palace line');
});

test('rock blocks entry and sliding but serves as po screen', () => {
  const terrain = [{ x: 0, y: 4, type: 'rock' }];
  const c = legalMoves(mk([['han', 'cha', 0, 7]], { terrain }), 'han-cha-0');
  assert.ok(has(c, 0, 5) && !has(c, 0, 4) && !has(c, 0, 3));
  const p = legalMoves(mk([['han', 'po', 0, 7]], { terrain }), 'han-po-0');
  assert.ok(has(p, 0, 3) && !has(p, 0, 4));
});

test('swamp-stuck piece has no legal moves', () => {
  const s = mk([['han', 'cha', 0, 5]]);
  s.pieces[0].stuck = 1;
  assert.deepEqual(legalMoves(s, 'han-cha-0'), []);
});
