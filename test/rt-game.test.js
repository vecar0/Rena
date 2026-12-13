import test from 'node:test';
import assert from 'node:assert/strict';
import { COOLDOWN, GAP, COUNTDOWN, FRENZY_AT, END_AT, newGame, cooldownMs, checkMove, move, applyEvent, timeUp, resign, scoreOf, kingThreatened } from '../js/rt/game.js';

const T0 = 1000;
const S = T0 + COUNTDOWN; // play starts
const pc = (id, x, y) => {
  const [side, kind] = id.split('-');
  return { id, side, kind, x, y, stuck: 0, outside: false, readyAt: 0 };
};

test('constants follow the spec', () => {
  assert.deepEqual(COOLDOWN, { jol: 1500, sa: 2000, king: 2000, ma: 3000, sang: 3000, po: 3500, cha: 4000 });
  assert.equal(GAP, 400);
  assert.equal(COUNTDOWN, 3000);
  assert.equal(FRENZY_AT, 120000);
  assert.equal(END_AT, 180000);
});

test('no moves during the countdown, then a normal move works and sets a cooldown', () => {
  const g = newGame(T0);
  assert.equal(g.startAt, S);
  assert.equal(checkMove(g, 'han', 'han-jol-0', { x: 0, y: 5 }, S - 1), 'countdown');
  assert.equal(checkMove(g, 'han', 'han-jol-0', { x: 0, y: 5 }, S), null);
  const ev = move(g, 'han', 'han-jol-0', { x: 0, y: 5 }, S);
  assert.deepEqual([ev.from, ev.to, ev.cd, ev.captured, ev.over], [{ x: 0, y: 6 }, { x: 0, y: 5 }, 1500, null, false]);
  assert.equal(ev.seq, 1);
  const p = g.pieces.find((q) => q.id === 'han-jol-0');
  assert.deepEqual([p.x, p.y, p.readyAt], [0, 5, S + 1500]);
});

test('a resting piece cannot move until its cooldown ends', () => {
  const g = newGame(T0);
  move(g, 'han', 'han-jol-0', { x: 0, y: 5 }, S);
  assert.equal(checkMove(g, 'han', 'han-jol-0', { x: 0, y: 4 }, S + 1499), 'cooling');
  assert.equal(checkMove(g, 'han', 'han-jol-0', { x: 0, y: 4 }, S + 1500), null);
});

test('my moves need at least 0.4 s between them; the other side is not affected', () => {
  const g = newGame(T0);
  move(g, 'han', 'han-jol-0', { x: 0, y: 5 }, S);
  assert.equal(checkMove(g, 'han', 'han-jol-1', { x: 2, y: 5 }, S + 399), 'gap');
  assert.equal(checkMove(g, 'han', 'han-jol-1', { x: 2, y: 5 }, S + 400), null);
  assert.equal(checkMove(g, 'cho', 'cho-jol-0', { x: 0, y: 4 }, S + 1), null);
});

test('wrong side, missing piece and illegal squares are refused', () => {
  const g = newGame(T0);
  assert.equal(checkMove(g, 'han', 'cho-jol-0', { x: 0, y: 4 }, S), 'not-yours');
  assert.equal(checkMove(g, 'han', 'han-jol-9', { x: 0, y: 4 }, S), 'gone');
  assert.equal(checkMove(g, 'han', 'han-jol-0', { x: 0, y: 7 }, S), 'illegal'); // 졸은 뒤로 못 간다
});

test('moving onto an enemy captures it; capturing the king ends the game', () => {
  const g = newGame(T0, [pc('han-cha-0', 0, 5), pc('cho-ma-0', 0, 2), pc('cho-king-0', 4, 1), pc('han-king-0', 4, 8)]);
  const ev = move(g, 'han', 'han-cha-0', { x: 0, y: 2 }, S);
  assert.equal(ev.captured.id, 'cho-ma-0');
  assert.equal(g.pieces.some((p) => p.id === 'cho-ma-0'), false);
  const ev2 = move(g, 'han', 'han-king-0', { x: 4, y: 7 }, S + 400);
  assert.equal(ev2.over, false);
  // 차가 궁 줄로 와서 잡는다
  move(g, 'han', 'han-cha-0', { x: 4, y: 2 }, S + 4000);
  const end = move(g, 'han', 'han-cha-0', { x: 4, y: 1 }, S + 8000);
  assert.equal(end.over, true);
  assert.equal(g.phase, 'over');
  assert.deepEqual(g.result, { winner: 'han', reason: 'king' });
  assert.equal(checkMove(g, 'han', 'han-king-0', { x: 4, y: 8 }, S + 9000), 'over');
});

test('from 2 minutes on every cooldown is halved', () => {
  const g = newGame(T0);
  assert.equal(cooldownMs(g, 'cha', S + FRENZY_AT - 1), 4000);
  assert.equal(cooldownMs(g, 'cha', S + FRENZY_AT), 2000);
  assert.equal(cooldownMs(g, 'jol', S + FRENZY_AT), 750);
});

test('at 3 minutes the side with more piece points wins; equal points is a draw', () => {
  const g = newGame(T0, [pc('han-cha-0', 0, 5), pc('cho-ma-0', 0, 2), pc('cho-king-0', 4, 1), pc('han-king-0', 4, 8)]);
  assert.equal(scoreOf(g, 'han'), 13);
  assert.equal(scoreOf(g, 'cho'), 5);
  assert.equal(timeUp(g, S + END_AT - 1), null);
  assert.deepEqual(timeUp(g, S + END_AT), { winner: 'han', reason: 'time' });
  assert.equal(g.phase, 'over');
  assert.equal(timeUp(g, S + END_AT + 5), null); // 한 번만

  const d = newGame(T0);
  assert.deepEqual(timeUp(d, S + END_AT), { winner: null, reason: 'time' });
});

test('resign gives the win to the other side', () => {
  const g = newGame(T0);
  resign(g, 'cho');
  assert.deepEqual(g.result, { winner: 'han', reason: 'resign' });
  assert.equal(g.phase, 'over');
});

test('kingThreatened sees an enemy piece that could take the king', () => {
  const g = newGame(T0, [pc('cho-cha-0', 4, 4), pc('han-king-0', 4, 8), pc('cho-king-0', 4, 1)]);
  assert.equal(kingThreatened(g, 'han'), true);
  assert.equal(kingThreatened(g, 'cho'), false);
  g.pieces.push(pc('han-jol-0', 4, 6));
  assert.equal(kingThreatened(g, 'han'), false);
});

test('applyEvent mirrors a host event onto a guest copy', () => {
  const host = newGame(T0), guest = newGame(T0);
  const ev = move(host, 'han', 'han-jol-0', { x: 0, y: 5 }, S);
  applyEvent(guest, ev, S + 50);
  const p = guest.pieces.find((q) => q.id === 'han-jol-0');
  assert.deepEqual([p.x, p.y, p.readyAt], [0, 5, S + 50 + 1500]);
  assert.equal(guest.seq, 1);
});
