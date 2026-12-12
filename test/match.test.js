import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../js/rules/setup.js';
import { applyDraftPick, autoDraftPick, sanitizeOrder, isEmptyOrder, playTurn, stateHash, resign } from '../js/rules/match.js';
import { makeRng } from '../js/rules/rng.js';
import { mk } from './helpers.js';

const NONE = { move: null, atk: 0, def: null, read: null };

function drafted(seed = 's') {
  let s = createMatch(seed, 'm');
  for (let i = 0; i < 4; i++) s = applyDraftPick(s, s.draft.order[i], autoDraftPick(s, makeRng('p' + i)));
  return s;
}

test('draft follows A,B,B,A and moves to play', () => {
  let s = createMatch('s', 'm');
  const [a, b] = s.draft.order;
  const picks = [...s.draft.offer];
  s = applyDraftPick(s, a, picks[0]);
  s = applyDraftPick(s, b, picks[1]);
  s = applyDraftPick(s, b, picks[2]);
  assert.equal(s.phase, 'draft');
  s = applyDraftPick(s, a, picks[3]);
  assert.equal(s.phase, 'play');
  assert.deepEqual(s.players[a].traits, [picks[0], picks[3]]);
  assert.deepEqual(s.players[b].traits, [picks[1], picks[2]]);
});

test('illegal draft pick throws', () => {
  const s = createMatch('s', 'm');
  const [a, b] = s.draft.order;
  assert.throws(() => applyDraftPick(s, b, s.draft.offer[0]), /차례/);
  assert.throws(() => applyDraftPick(s, a, 'nope'));
  const s2 = applyDraftPick(s, a, s.draft.offer[0]);
  assert.throws(() => applyDraftPick(s2, b, s.draft.offer[0]), 'already taken');
});

test('sanitizeOrder drops illegal move and clamps bets to gi', () => {
  const s = drafted();
  const bad = sanitizeOrder(s, 'han', { ...NONE, move: { pieceId: 'han-cha-0', to: { x: 5, y: 5 }, trait: false }, atk: 2 });
  assert.equal(bad.move, null);
  assert.equal(bad.atk, 0, 'no move, no attack bet');
  const enemyPiece = sanitizeOrder(s, 'han', { ...NONE, move: { pieceId: 'cho-cha-0', to: { x: 0, y: 1 }, trait: false } });
  assert.equal(enemyPiece.move, null);
  const big = sanitizeOrder(s, 'han', {
    move: { pieceId: 'han-cha-0', to: { x: 0, y: 8 }, trait: false }, atk: 9,
    def: { pieceId: 'han-king-0', gi: 3 }, read: { pieceId: 'cho-cha-0', to: { x: 0, y: 1 } },
  });
  assert.equal(big.read, null, 'read dropped first');
  assert.ok(big.atk + (big.def?.gi ?? 0) <= 3);
  assert.equal(big.atk, 3, 'atk clamped to 3 and kept last');
  assert.equal(big.def, null);
});

test('timeout with partial order submits sanitized order', () => {
  const s = drafted();
  const o = sanitizeOrder(s, 'han', { move: { pieceId: 'han-cha-0' }, atk: 2, def: { pieceId: 'han-king-0', gi: 1 }, read: null, timedOut: true });
  assert.equal(o.move, null);
  assert.equal(o.atk, 0);
  assert.deepEqual(o.def, { pieceId: 'han-king-0', gi: 1 });
  assert.equal(o.timedOut, true);
  assert.equal(isEmptyOrder(o), false);
  assert.equal(isEmptyOrder(sanitizeOrder(s, 'han', {})), true);
});

test('three idle timeouts in a row lose by idle', () => {
  let s = drafted();
  const idle = { ...NONE, timedOut: true };
  const act = { ...NONE, move: { pieceId: 'cho-jol-0', to: { x: 0, y: 4 }, trait: false } };
  for (let i = 0; i < 2; i++) s = playTurn(s, { han: idle, cho: i === 0 ? act : NONE }).state;
  assert.equal(s.players.han.idleStreak, 2);
  assert.equal(s.phase, 'play');
  const r = playTurn(s, { han: idle, cho: NONE });
  assert.deepEqual(r.state.result, { winner: 'cho', reason: 'idle' });
  assert.equal(r.events.at(-1).type, 'end');
});

test('stateHash equal for equal states, differs after a move', () => {
  const s = drafted();
  assert.equal(stateHash(s), stateHash(structuredClone(s)));
  const t = playTurn(s, { han: { ...NONE, move: { pieceId: 'han-jol-0', to: { x: 0, y: 5 }, trait: false } }, cho: NONE }).state;
  assert.notEqual(stateHash(s), stateHash(t));
});

test('resign ends the match for the other side', () => {
  const s = resign(drafted(), 'han');
  assert.deepEqual(s.result, { winner: 'cho', reason: 'resign' });
  assert.equal(s.phase, 'over');
});

test('trait that is not affordable is dropped before def', () => {
  const s = mk([['han', 'king', 4, 8], ['cho', 'king', 4, 1], ['han', 'ma', 4, 4], ['cho', 'jol', 4, 5]], { traits: { han: ['doyak'], cho: [] }, gi: { han: 1, cho: 3 } });
  const o = sanitizeOrder(s, 'han', { move: { pieceId: 'han-ma-0', to: { x: 3, y: 6 }, trait: 'doyak' }, atk: 0, def: { pieceId: 'han-king-0', gi: 1 }, read: null });
  assert.equal(o.move, null, 'move only legal with the dropped trait');
  assert.deepEqual(o.def, { pieceId: 'han-king-0', gi: 1 });
});
