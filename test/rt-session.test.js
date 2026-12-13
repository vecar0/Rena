import test from 'node:test';
import assert from 'node:assert/strict';
import { RtSession } from '../js/rt/session.js';
import { COUNTDOWN, END_AT } from '../js/rt/game.js';
import { createLoopbackPair } from '../js/net/transport.js';

// 손으로 돌리는 시계: advance(ms)는 그동안 울릴 타이머를 순서대로 부른다
function fakeTimers() {
  let now = 0, id = 0;
  const q = [];
  return {
    now: () => now,
    setTimeout: (f, ms) => { q.push({ id: ++id, at: now + ms, f }); return id; },
    clearTimeout: (i) => { const k = q.findIndex((e) => e.id === i); if (k >= 0) q.splice(k, 1); },
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        q.sort((a, b) => a.at - b.at || a.id - b.id);
        if (!q.length || q[0].at > end) break;
        const e = q.shift();
        now = e.at;
        e.f();
        await flush();
      }
      now = end;
      await flush();
    },
  };
}
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

async function pair({ rng = () => 0.2 } = {}) {
  const timers = fakeTimers();
  const [a, b] = createLoopbackPair();
  const host = new RtSession({ transport: a, role: 'host', name: '방장', timers, rng });
  const guest = new RtSession({ transport: b, role: 'guest', name: '손님', timers, rng });
  const log = { host: [], guest: [] };
  for (const [k, s] of [['host', host], ['guest', guest]]) {
    for (const ev of ['start', 'move', 'reject', 'over', 'opponent', 'rematch-requested']) s.on(ev, (x) => log[k].push([ev, x]));
  }
  guest.start(); host.start();
  await flush();
  return { timers, host, guest, log };
}
const own = (s, kind) => ({ ...s.state.pieces.find((p) => p.side === s.mySide && p.kind === kind) }); // 복사본: 수가 적용돼도 처음 자리를 기억한다
const fwd = (s) => (s.mySide === 'han' ? -1 : 1);
const board = (s) => JSON.stringify(s.state.pieces.map(({ id, x, y }) => [id, x, y]).sort());

test('both sides start on opposite sides and learn each other\'s names', async () => {
  const { host, guest, log } = await pair();
  assert.ok(host.mySide && guest.mySide && host.mySide !== guest.mySide);
  assert.equal(host.opponentName, '손님');
  assert.equal(guest.opponentName, '방장');
  assert.equal(log.host.filter(([e]) => e === 'start').length, 1);
  assert.equal(log.guest.filter(([e]) => e === 'start').length, 1);
});

test('a guest move after the countdown lands on both boards', async () => {
  const { timers, host, guest } = await pair();
  await timers.advance(COUNTDOWN);
  const j = own(guest, 'jol');
  assert.equal(guest.move(j.id, { x: j.x, y: j.y + fwd(guest) }), null);
  await flush();
  assert.equal(host.state.pieces.find((p) => p.id === j.id).y, j.y + fwd(guest));
  assert.equal(board(host), board(guest));
});

test('a move during the countdown or on a resting piece is refused and boards stay equal', async () => {
  const { timers, host, guest, log } = await pair();
  const j = own(guest, 'jol');
  assert.equal(guest.move(j.id, { x: j.x, y: j.y + fwd(guest) }), 'countdown');
  await timers.advance(COUNTDOWN);
  guest.move(j.id, { x: j.x, y: j.y + fwd(guest) });
  await flush();
  assert.equal(guest.move(j.id, { x: j.x, y: j.y + 2 * fwd(guest) }), 'cooling'); // 손님 쪽에서 먼저 막는다
  // 손님 시계가 앞서도 방장이 막는다
  guest.state.pieces.find((p) => p.id === j.id).readyAt = 0;
  guest.state.sideReadyAt[guest.mySide] = 0;
  guest.move(j.id, { x: j.x, y: j.y + 2 * fwd(guest) });
  await flush();
  assert.ok(log.guest.some(([e, r]) => e === 'reject' && r === 'cooling'));
  assert.equal(host.state.pieces.find((p) => p.id === j.id).y, j.y + fwd(guest));
});

test('when both go for the same piece at once, the second move is refused', async () => {
  const { timers, host, guest, log } = await pair();
  // 두 졸을 마주 세운다: 방장 졸을 손님 졸 바로 앞에
  const g = own(guest, 'jol'), h = host.state.pieces.find((p) => p.side === host.mySide && p.kind === 'jol' && p.x === g.x);
  for (const s of [host, guest]) {
    const hp = s.state.pieces.find((p) => p.id === h.id);
    hp.y = g.y + fwd(guest);
  }
  await timers.advance(COUNTDOWN);
  host.move(h.id, { x: g.x, y: g.y }); // 방장이 손님 졸을 잡고
  guest.move(g.id, { x: g.x, y: g.y + fwd(guest) }); // 손님도 같은 순간 방장 졸을 잡으러 간다
  await flush();
  assert.equal(host.state.pieces.some((p) => p.id === g.id), false);
  assert.ok(log.guest.some(([e, r]) => e === 'reject' && r === 'gone'));
  assert.equal(board(host), board(guest));
});

test('the host\'s own move waits for the measured one-way latency', async () => {
  const { timers, host, guest } = await pair();
  await timers.advance(COUNTDOWN);
  host.latency = 100;
  const j = own(host, 'jol');
  host.move(j.id, { x: j.x, y: j.y + fwd(host) });
  await flush();
  assert.equal(host.state.pieces.find((p) => p.id === j.id).y, j.y);
  await timers.advance(100);
  assert.equal(host.state.pieces.find((p) => p.id === j.id).y, j.y + fwd(host));
  assert.equal(board(host), board(guest));
});

test('resigning ends the game on both sides', async () => {
  const { timers, guest, log } = await pair();
  await timers.advance(COUNTDOWN);
  guest.resign();
  await flush();
  const hOver = log.host.find(([e]) => e === 'over')[1], gOver = log.guest.find(([e]) => e === 'over')[1];
  assert.equal(hOver.reason, 'resign');
  assert.deepEqual(hOver, gOver);
  assert.notEqual(hOver.winner, guest.mySide);
});

test('time running out ends the game once, and later moves are ignored', async () => {
  const { timers, host, guest, log } = await pair();
  await timers.advance(COUNTDOWN + END_AT + 300);
  assert.equal(log.host.filter(([e]) => e === 'over').length, 1);
  assert.equal(log.guest.filter(([e]) => e === 'over').length, 1);
  assert.deepEqual(log.guest.find(([e]) => e === 'over')[1], { winner: null, reason: 'time' });
  const j = own(guest, 'jol');
  assert.equal(guest.move(j.id, { x: j.x, y: j.y + fwd(guest) }), 'over');
  const before = board(host);
  host.move(own(host, 'jol').id, { x: 0, y: 0 });
  await flush();
  assert.equal(board(host), before);
});

test('if the connection drops mid-game, the one left wins', async () => {
  const { timers, host, log } = await pair();
  await timers.advance(COUNTDOWN);
  host.transport.close();
  await flush();
  assert.deepEqual(log.host.find(([e]) => e === 'over')[1], { winner: host.mySide, reason: 'disconnect' });
});

test('rematch starts a new game when both ask', async () => {
  const { timers, host, guest, log } = await pair();
  await timers.advance(COUNTDOWN);
  guest.resign();
  await flush();
  guest.requestRematch();
  await flush();
  assert.ok(log.host.some(([e]) => e === 'rematch-requested'));
  assert.equal(log.host.filter(([e]) => e === 'start').length, 1);
  host.requestRematch();
  await flush();
  assert.equal(log.host.filter(([e]) => e === 'start').length, 2);
  assert.equal(log.guest.filter(([e]) => e === 'start').length, 2);
  assert.equal(host.state.phase, 'play');
  assert.equal(guest.state.phase, 'play');
});
