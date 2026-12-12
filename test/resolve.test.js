import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTurn } from '../js/rules/resolve.js';
import { mk } from './helpers.js';

const NONE = { move: null, atk: 0, def: null, read: null };
const mv = (pieceId, x, y, atk = 0, extra = {}) => ({ ...NONE, move: { pieceId, to: { x, y }, trait: false }, atk, ...extra });
const kings = [['han', 'king', 4, 8], ['cho', 'king', 4, 1]];
const at = (s, id) => s.pieces.find((p) => p.id === id);
const gone = (s, id) => !at(s, id);
const ev = (events, type) => events.filter((e) => e.type === type);

test('bets are spent even without contact', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9], ['han', 'jol', 8, 6]]);
  const { state } = resolveTurn(s, { han: mv('han-cha-0', 0, 8, 2, { def: { pieceId: 'han-jol-0', gi: 1 } }), cho: NONE });
  assert.equal(state.players.han.gi, 3 - 3 + 1);
  assert.equal(state.players.cho.gi, 4);
});

test('same-square clash: higher atk wins, winner +2 gi', () => {
  const s = mk([...kings, ['han', 'jol', 4, 5], ['cho', 'cha', 0, 4]]);
  const { state, events } = resolveTurn(s, { han: mv('han-jol-0', 4, 4, 2), cho: mv('cho-cha-0', 4, 4, 1) });
  assert.deepEqual([at(state, 'han-jol-0').x, at(state, 'han-jol-0').y], [4, 4]);
  assert.ok(gone(state, 'cho-cha-0'));
  assert.equal(state.players.han.gi, 3 - 2 + 2 + 1);
  assert.equal(ev(events, 'clash')[0].winner, 'han-jol-0');
});

test('clash tie on atk falls to score', () => {
  const s = mk([...kings, ['han', 'jol', 4, 5], ['cho', 'cha', 0, 4]]);
  const { state } = resolveTurn(s, { han: mv('han-jol-0', 4, 4, 1), cho: mv('cho-cha-0', 4, 4, 1) });
  assert.ok(gone(state, 'han-jol-0'));
  assert.deepEqual([at(state, 'cho-cha-0').x, at(state, 'cho-cha-0').y], [4, 4]);
});

test('clash with equal atk and score removes both', () => {
  const s = mk([...kings, ['han', 'jol', 4, 5], ['cho', 'jol', 3, 4]]);
  const { state, events } = resolveTurn(s, { han: mv('han-jol-0', 4, 4), cho: mv('cho-jol-0', 4, 4) });
  assert.ok(gone(state, 'han-jol-0') && gone(state, 'cho-jol-0'));
  assert.equal(ev(events, 'clash')[0].winner, null);
  assert.equal(state.players.han.gi, 4);
});

test('swap clash is detected', () => {
  const s = mk([...kings, ['han', 'cha', 0, 5], ['cho', 'cha', 0, 4]]);
  const { state, events } = resolveTurn(s, { han: mv('han-cha-0', 0, 4, 1), cho: mv('cho-cha-0', 0, 5) });
  assert.equal(ev(events, 'clash').length, 1);
  assert.ok(gone(state, 'cho-cha-0'));
  assert.deepEqual([at(state, 'han-cha-0').x, at(state, 'han-cha-0').y], [0, 4]);
});

test('capture stationary piece when atk >= def', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9], ['cho', 'jol', 0, 3]]);
  const { state, events } = resolveTurn(s, { han: mv('han-cha-0', 0, 3), cho: NONE });
  assert.ok(gone(state, 'cho-jol-0'));
  assert.equal(ev(events, 'capture')[0].by, 'han-cha-0');
  assert.equal(state.players.han.gi, 3 + 2 + 1);
});

test('blocked when def > atk and attacker returns to origin', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9], ['cho', 'jol', 0, 3]]);
  const { state, events } = resolveTurn(s, {
    han: mv('han-cha-0', 0, 3, 1),
    cho: { ...NONE, def: { pieceId: 'cho-jol-0', gi: 2 } },
  });
  assert.ok(at(state, 'cho-jol-0'));
  assert.deepEqual([at(state, 'han-cha-0').x, at(state, 'han-cha-0').y], [0, 9]);
  assert.equal(ev(events, 'blocked').length, 1);
});

test('moving into a vacated square is a whiff, no capture', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9], ['cho', 'jol', 0, 3]]);
  const { state, events } = resolveTurn(s, { han: mv('han-cha-0', 0, 3), cho: mv('cho-jol-0', 1, 3) });
  assert.ok(at(state, 'cho-jol-0'));
  assert.equal(ev(events, 'whiff').length, 1);
  assert.equal(ev(events, 'capture').length, 0);
});

test('read hit cancels opponent move and refunds', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9], ['cho', 'jol', 0, 3]], { gi: { han: 5, cho: 3 } });
  const { state, events } = resolveTurn(s, {
    han: { ...NONE, read: { pieceId: 'cho-jol-0', to: { x: 1, y: 3 } } },
    cho: mv('cho-jol-0', 1, 3, 1),
  });
  assert.deepEqual([at(state, 'cho-jol-0').x, at(state, 'cho-jol-0').y], [0, 3]);
  assert.equal(state.players.han.gi, 5 - 4 + 4 + 1);
  assert.equal(state.players.cho.gi, 3 - 1 + 1);
  assert.equal(ev(events, 'read')[0].hit, true);
});

test('read miss costs 4', () => {
  const s = mk([...kings, ['cho', 'jol', 0, 3]], { gi: { han: 5, cho: 3 } });
  const { state, events } = resolveTurn(s, {
    han: { ...NONE, read: { pieceId: 'cho-jol-0', to: { x: 0, y: 4 } } },
    cho: mv('cho-jol-0', 1, 3),
  });
  assert.equal(state.players.han.gi, 5 - 4 + 1);
  assert.equal(ev(events, 'read')[0].hit, false);
  assert.deepEqual([at(state, 'cho-jol-0').x, at(state, 'cho-jol-0').y], [1, 3]);
});

test("no double capture when both moves target each other's origin", () => {
  // han cha attacks a stationary cho piece and is blocked; cho cha moves into the han cha's origin
  const s = mk([...kings, ['han', 'cha', 0, 9], ['cho', 'jol', 0, 3], ['cho', 'cha', 8, 9]]);
  const { state, events } = resolveTurn(s, {
    han: mv('han-cha-0', 0, 3),
    cho: mv('cho-cha-0', 0, 9, 0, { def: { pieceId: 'cho-jol-0', gi: 1 } }),
  });
  // blocked han cha stays at origin, so cho cha's move becomes a capture of it
  assert.ok(gone(state, 'han-cha-0'));
  assert.ok(at(state, 'cho-jol-0'));
  assert.equal(ev(events, 'capture').length, 1);
  assert.equal(state.pieces.filter((p) => p.x === 0 && p.y === 9).length, 1);
});

test('income +1 after resolution and cap at 10', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9], ['cho', 'jol', 0, 3]], { gi: { han: 9, cho: 10 } });
  const { state } = resolveTurn(s, { han: mv('han-cha-0', 0, 3), cho: NONE });
  assert.equal(state.players.han.gi, 10);
  assert.equal(state.players.cho.gi, 10);
});

test('entering swamp sets stuck so piece cannot move next turn', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9]], { terrain: [{ x: 0, y: 5, type: 'swamp' }] });
  const r1 = resolveTurn(s, { han: mv('han-cha-0', 0, 5), cho: NONE });
  assert.equal(at(r1.state, 'han-cha-0').stuck, 1);
  assert.equal(ev(r1.events, 'stuck').length, 1);
  const r2 = resolveTurn(r1.state, { han: NONE, cho: NONE });
  assert.equal(at(r2.state, 'han-cha-0').stuck, 0);
});

test('piece on spring at end of turn gives +1 gi to its side', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9]], { terrain: [{ x: 0, y: 5, type: 'spring' }] });
  const { state, events } = resolveTurn(s, { han: mv('han-cha-0', 0, 5), cho: NONE });
  assert.equal(state.players.han.gi, 3 + 1 + 1);
  assert.equal(ev(events, 'spring').length, 1);
});

test('king capture ends game', () => {
  const s = mk([...kings, ['han', 'cha', 4, 5]]);
  const { state, events } = resolveTurn(s, { han: mv('han-cha-0', 4, 1), cho: NONE });
  assert.equal(state.phase, 'over');
  assert.deepEqual(state.result, { winner: 'han', reason: 'king' });
  assert.equal(ev(events, 'end').length, 1);
});

test('both kings captured same turn is draw', () => {
  const s = mk([...kings, ['han', 'cha', 4, 5], ['cho', 'cha', 0, 8]]);
  s.pieces.find((p) => p.id === 'cho-cha-0').y = 8;
  const { state } = resolveTurn(s, { han: mv('han-cha-0', 4, 1), cho: mv('cho-cha-0', 4, 8) });
  assert.deepEqual(state.result, { winner: null, reason: 'draw' });
});

test('turn 80 ends by score sum, equal is draw', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9], ['cho', 'jol', 0, 3]]);
  s.turn = 80;
  assert.deepEqual(resolveTurn(s, { han: NONE, cho: NONE }).state.result, { winner: 'han', reason: 'points' });
  const t = mk([...kings, ['han', 'jol', 0, 6], ['cho', 'jol', 0, 3]]);
  t.turn = 80;
  assert.deepEqual(resolveTurn(t, { han: NONE, cho: NONE }).state.result, { winner: null, reason: 'draw' });
});

test('janggun event when a legal enemy move reaches the king after resolution', () => {
  const s = mk([...kings, ['han', 'cha', 3, 5]]);
  const { events } = resolveTurn(s, { han: mv('han-cha-0', 4, 5), cho: NONE });
  assert.deepEqual(ev(events, 'janggun'), [{ type: 'janggun', side: 'cho' }]);
});

test('turn counter advances and input state is not mutated', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9]]);
  const before = JSON.stringify(s);
  const { state } = resolveTurn(s, { han: mv('han-cha-0', 0, 8, 1), cho: NONE });
  assert.equal(state.turn, 2);
  assert.equal(JSON.stringify(s), before);
});
