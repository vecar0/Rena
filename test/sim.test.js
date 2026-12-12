import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../js/rules/setup.js';
import { applyDraftPick, sanitizeOrder, playTurn } from '../js/rules/match.js';
import { makeRng } from '../js/rules/rng.js';
import { aiDraftPick, aiOrder } from '../js/ai.js';
import { MAX_TURNS } from '../js/rules/constants.js';
import { mk } from './helpers.js';

function aiMatch(seed, onTurn = () => {}) {
  const rng = makeRng('ai:' + seed);
  let s = createMatch(seed, 'm');
  while (s.phase === 'draft') { const side = s.draft.order[s.draft.index]; s = applyDraftPick(s, side, aiDraftPick(s, side, rng)); }
  while (s.phase === 'play') {
    const orders = { han: aiOrder(s, 'han', rng), cho: aiOrder(s, 'cho', rng) };
    onTurn(s, orders);
    s = playTurn(s, orders).state;
  }
  return s;
}

test('aiOrder is always legal after sanitize', () => {
  for (let i = 0; i < 20; i++) {
    aiMatch('legal' + i, (s, orders) => {
      for (const side of ['han', 'cho']) assert.deepEqual(sanitizeOrder(s, side, orders[side]), orders[side]);
    });
  }
});

test('50 AI vs AI matches finish without throwing within MAX_TURNS', () => {
  const reasons = {};
  for (let i = 0; i < 50; i++) {
    const s = aiMatch('sim' + i);
    assert.equal(s.phase, 'over');
    assert.ok(s.turn <= MAX_TURNS + 1);
    reasons[s.result.reason] = (reasons[s.result.reason] ?? 0) + 1;
  }
  console.log('result reasons:', JSON.stringify(reasons));
});

test('ai takes a free capture when available', () => {
  const s = mk([['han', 'king', 4, 8], ['cho', 'king', 4, 1], ['han', 'cha', 0, 9], ['cho', 'cha', 0, 4]]);
  const o = aiOrder(s, 'han', makeRng('x'));
  assert.deepEqual(o.move && [o.move.pieceId, o.move.to.x, o.move.to.y], ['han-cha-0', 0, 4]);
});

test('ai draft pick comes from the offer', () => {
  const s = createMatch('d', 'm');
  assert.ok(s.draft.offer.includes(aiDraftPick(s, s.draft.order[0], makeRng('r'))));
});
