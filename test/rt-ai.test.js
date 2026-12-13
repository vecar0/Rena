import test from 'node:test';
import assert from 'node:assert/strict';
import { aiMove, attacks } from '../js/rt/ai.js';
import { newGame, COUNTDOWN, END_AT } from '../js/rt/game.js';
import { connectCpu } from '../js/rt/session.js';
import { fakeTimers, flush } from './fake-timers.js';

const pc = (id, x, y) => {
  const [side, kind] = id.split('-');
  return { id, side, kind, x, y, stuck: 0, outside: false };
};
const T = COUNTDOWN; // newGame(0) 시작 시각
const mid = () => 0.5;

test('takes the king when it can', () => {
  const g = newGame(0, [pc('han-cha-0', 4, 4), pc('han-jol-0', 0, 6), pc('cho-king-0', 4, 1), pc('han-king-0', 4, 8)]);
  assert.deepEqual(aiMove(g, 'han', T, mid, 'normal'), { id: 'han-cha-0', to: { x: 4, y: 1 } });
});

test('prefers taking a chariot over a soldier', () => {
  const g = newGame(0, [pc('han-cha-0', 0, 5), pc('cho-cha-0', 0, 2), pc('cho-jol-0', 5, 5), pc('cho-king-0', 4, 1), pc('han-king-0', 4, 8)]);
  assert.deepEqual(aiMove(g, 'han', T, mid, 'normal'), { id: 'han-cha-0', to: { x: 0, y: 2 } });
});

test('returns null before the start or when nothing is ready', () => {
  const g = newGame(0);
  assert.equal(aiMove(g, 'han', T - 1, mid, 'normal'), null);
  for (const p of g.pieces) p.readyAt = T + 1000;
  assert.equal(aiMove(g, 'han', T, mid, 'normal'), null);
});

test('normal level moves a threatened chariot to a safe square', () => {
  const g = newGame(0, [pc('han-cha-0', 2, 5), pc('cho-ma-0', 1, 3), pc('cho-king-0', 4, 1), pc('han-king-0', 4, 8)]);
  const pick = aiMove(g, 'han', T, mid, 'normal');
  assert.equal(pick.id, 'han-cha-0');
  const after = { ...g, pieces: g.pieces.map((p) => (p.id === 'han-cha-0' ? { ...p, ...pick.to } : p)) };
  assert.equal(attacks(after, 'cho').has(`${pick.to.x},${pick.to.y}`), false);
});

test('a CPU vs CPU game finishes within the 3 minutes', async () => {
  const timers = fakeTimers();
  let n = 0;
  const rng = () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
  const me = connectCpu('나', { timers, rng });
  // 나도 CPU처럼 둔다
  let over = null;
  me.on('over', (r) => { over = r; });
  const loop = () => {
    if (me.state && me.state.phase !== 'over') {
      const pick = aiMove(me.state, me.mySide, timers.now(), rng, 'normal');
      if (pick) me.move(pick.id, pick.to);
      timers.setTimeout(loop, 600);
    }
  };
  me.start();
  timers.setTimeout(loop, 600);
  await flush();
  await timers.advance(COUNTDOWN + END_AT + 1000);
  assert.ok(over, 'the game ended');
  assert.ok(['king', 'time'].includes(over.reason), over.reason);
  me.close();
});
