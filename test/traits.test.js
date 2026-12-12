import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTurn } from '../js/rules/resolve.js';
import { legalMoves } from '../js/rules/moves.js';
import { traitCost } from '../js/rules/traits.js';
import { mk, has } from './helpers.js';

const NONE = { move: null, atk: 0, def: null, read: null };
const mv = (pieceId, x, y, atk = 0, trait = false, extra = {}) => ({ ...NONE, move: { pieceId, to: { x, y }, trait }, atk, ...extra });
const kings = [['han', 'king', 4, 8], ['cho', 'king', 4, 1]];
const at = (s, id) => s.pieces.find((p) => p.id === id);
const T = (han = [], cho = []) => ({ traits: { han, cho } });

test('gwantong lets cha pass one piece', () => {
  const s = mk([...kings, ['han', 'cha', 0, 9], ['han', 'jol', 0, 6], ['cho', 'jol', 0, 3]], T(['gwantong']));
  assert.ok(!has(legalMoves(s, 'han-cha-0'), 0, 5));
  const m = legalMoves(s, 'han-cha-0', { trait: 'gwantong' });
  assert.ok(has(m, 0, 5) && has(m, 0, 3) && !has(m, 0, 2));
  assert.ok(!has(legalMoves(mk(s.pieces.map((p) => [p.side, p.kind, p.x, p.y])), 'han-cha-0', { trait: 'gwantong' }), 0, 5), 'needs the trait');
});

test('jilju adds +1 atk in cha clash', () => {
  const s = mk([...kings, ['han', 'cha', 0, 5], ['cho', 'cha', 2, 4]], T(['jilju']));
  const { state } = resolveTurn(s, { han: mv('han-cha-0', 0, 4, 1), cho: mv('cho-cha-0', 0, 4, 2) });
  // 1+1 vs 2: tie on atk, tie on score -> both removed
  assert.ok(!at(state, 'han-cha-0') && !at(state, 'cho-cha-0'));
});

test('pogyeok removes target without moving, respects def', () => {
  const s = mk([...kings, ['han', 'po', 0, 9], ['han', 'jol', 0, 6], ['cho', 'cha', 0, 3]], T(['pogyeok']));
  const r = resolveTurn(s, { han: mv('han-po-0', 0, 3, 0, 'pogyeok'), cho: NONE });
  assert.ok(!at(r.state, 'cho-cha-0'));
  assert.deepEqual([at(r.state, 'han-po-0').x, at(r.state, 'han-po-0').y], [0, 9]);
  assert.equal(r.events.filter((e) => e.type === 'bombard').length, 1);
  assert.equal(r.state.players.han.gi, 3 - 3 + 2 + 1);
  const d = resolveTurn(s, { han: mv('han-po-0', 0, 3, 0, 'pogyeok'), cho: { ...NONE, def: { pieceId: 'cho-cha-0', gi: 1 } } });
  assert.ok(at(d.state, 'cho-cha-0'));
});

test('yeonhwan lets po jump and capture po', () => {
  const s = mk([...kings, ['han', 'po', 0, 9], ['han', 'po', 0, 6], ['cho', 'po', 0, 3]], T(['yeonhwan']));
  const m = legalMoves(s, 'han-po-0');
  assert.ok(has(m, 0, 5) && has(m, 0, 3));
});

test('doyak ignores myeok', () => {
  const s = mk([['han', 'ma', 4, 4], ['cho', 'jol', 4, 5]], T(['doyak']));
  assert.ok(!has(legalMoves(s, 'han-ma-0'), 3, 6));
  assert.ok(has(legalMoves(s, 'han-ma-0', { trait: 'doyak' }), 3, 6));
});

test('idan moves ma twice, final square only', () => {
  const s = mk([['han', 'ma', 4, 4]], T(['idan']));
  const m = legalMoves(s, 'han-ma-0', { trait: 'idan' });
  assert.ok(has(m, 4, 8) && has(m, 6, 4), 'two hops');
  assert.ok(!has(m, 5, 6), 'single hop is not an idan move');
  assert.ok(!has(m, 4, 4), 'not back to origin');
});

test('dolgyeok +2 extra gi on sang capture', () => {
  const s = mk([...kings, ['han', 'sang', 4, 4], ['cho', 'jol', 6, 7]], T(['dolgyeok']));
  const { state } = resolveTurn(s, { han: mv('han-sang-0', 6, 7), cho: NONE });
  assert.equal(state.players.han.gi, 3 + 2 + 2 + 1);
});

test('howi +1 def for sa adjacent to king', () => {
  const s = mk([...kings, ['han', 'cha', 3, 5], ['cho', 'sa', 3, 1]], T([], ['howi']));
  const { state } = resolveTurn(s, { han: mv('han-cha-0', 3, 1), cho: NONE });
  assert.ok(at(state, 'cho-sa-0'), 'blocked by howi');
});

test('gyeolsok +1 def with side-adjacent jol', () => {
  const s = mk([...kings, ['han', 'cha', 2, 9], ['cho', 'jol', 2, 3], ['cho', 'jol', 3, 3]], T([], ['gyeolsok']));
  assert.ok(at(resolveTurn(s, { han: mv('han-cha-0', 2, 3), cho: NONE }).state, 'cho-jol-0'));
  assert.ok(!at(resolveTurn(s, { han: mv('han-cha-0', 2, 3, 1), cho: NONE }).state, 'cho-jol-0'));
});

test('seunggeup turns jol to cha on far rank', () => {
  const s = mk([...kings, ['han', 'jol', 0, 1]], T(['seunggeup']));
  const { state, events } = resolveTurn(s, { han: mv('han-jol-0', 0, 0), cho: NONE });
  assert.equal(at(state, 'han-jol-0').kind, 'cha');
  assert.equal(events.filter((e) => e.type === 'promote').length, 1);
  const n = mk([...kings, ['han', 'jol', 0, 1]]);
  assert.equal(at(resolveTurn(n, { han: mv('han-jol-0', 0, 0), cho: NONE }).state, 'han-jol-0').kind, 'jol');
});

test('talchul lets king step 1 outside palace, then only toward palace', () => {
  const s = mk([['han', 'king', 4, 7], ['cho', 'king', 4, 1]], T(['talchul']));
  assert.ok(!has(legalMoves(s, 'han-king-0'), 4, 6));
  assert.ok(has(legalMoves(s, 'han-king-0', { trait: 'talchul' }), 4, 6));
  const { state } = resolveTurn(s, { han: mv('han-king-0', 4, 6, 0, 'talchul'), cho: NONE });
  assert.equal(at(state, 'han-king-0').outside, true);
  const back = legalMoves(state, 'han-king-0');
  assert.ok(has(back, 4, 7) && !has(back, 4, 5) && !has(back, 3, 6));
  const r2 = resolveTurn(state, { han: mv('han-king-0', 4, 7), cho: NONE });
  assert.equal(at(r2.state, 'han-king-0').outside, false);
});

test('tongchal makes read cost 3', () => {
  const s = mk([...kings, ['cho', 'jol', 0, 3]], { ...T(['tongchal']), gi: { han: 5, cho: 3 } });
  const { state } = resolveTurn(s, { han: { ...NONE, read: { pieceId: 'cho-jol-0', to: { x: 0, y: 4 } } }, cho: NONE });
  assert.equal(state.players.han.gi, 5 - 3 + 1);
});

test('trait cost is spent and counts toward gi limit', () => {
  const s = mk([...kings, ['han', 'ma', 4, 4]], T(['doyak', 'idan']));
  assert.equal(traitCost(s, 'han', mv('han-ma-0', 2, 8, 0, 'idan')), 3);
  assert.equal(traitCost(s, 'han', mv('han-ma-0', 3, 6, 0, 'doyak')), 1);
  assert.equal(traitCost(s, 'han', mv('han-ma-0', 3, 6, 0, false)), 0);
  assert.equal(traitCost(s, 'han', mv('han-ma-0', 3, 6, 0, 'gwantong')), 0, 'trait not owned or wrong kind');
  const { state } = resolveTurn(s, { han: mv('han-ma-0', 2, 8, 0, 'idan'), cho: NONE });
  assert.equal(state.players.han.gi, 3 - 3 + 1);
});
