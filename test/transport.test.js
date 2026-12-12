import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapConnection } from '../js/net/transport.js';

function fakeConn() {
  const h = {};
  return {
    open: true, sent: [],
    on(ev, f) { (h[ev] ??= []).push(f); },
    emit(ev, ...a) { for (const f of h[ev] ?? []) f(...a); },
    send(m) { this.sent.push(m); },
    close() { this.open = false; this.emit('close'); },
  };
}
function fakeTimers() {
  let now = 0, id = 0;
  const q = new Map();
  return {
    now: () => now,
    setTimeout: (fn, ms) => { q.set(++id, { fn, at: now + ms }); return id; },
    clearTimeout: (i) => q.delete(i),
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const next = [...q.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        q.delete(next[0]); now = next[1].at; next[1].fn();
      }
      now = end;
    },
  };
}

test('a silent connection counts as closed after the heartbeat timeout', async () => {
  const conn = fakeConn(), timers = fakeTimers();
  const t = await wrapConnection(conn, { timers });
  let closed = 0;
  t.onClose(() => closed++);
  timers.advance(5000);
  assert.equal(closed, 0);
  assert.ok(conn.sent.some((m) => m.t === 'ping'), 'sends pings');
  timers.advance(2000);
  assert.equal(closed, 1);
  timers.advance(10000);
  assert.equal(closed, 1, 'closes only once');
});

test('incoming data keeps the connection alive and pings are not passed on', async () => {
  const conn = fakeConn(), timers = fakeTimers();
  const t = await wrapConnection(conn, { timers });
  const got = [];
  let closed = 0;
  t.onMessage((m) => got.push(m));
  t.onClose(() => closed++);
  for (let i = 0; i < 10; i++) { timers.advance(2000); conn.emit('data', { t: 'ping' }); }
  conn.emit('data', { t: 'hello' });
  assert.equal(closed, 0);
  assert.deepEqual(got, [{ t: 'hello' }]);
});
