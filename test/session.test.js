import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoopbackPair } from '../js/net/transport.js';
import { Session } from '../js/net/session.js';
import { stateHash } from '../js/rules/match.js';
import { aiDraftPick, aiOrder } from '../js/ai.js';
import { makeRng } from '../js/rules/rng.js';
import { GRACE_MS } from '../js/rules/constants.js';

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
const once = (s, ev) => new Promise((r) => s.on(ev, (...a) => r(a)));
const tick = () => new Promise((r) => setTimeout(r, 5));

function pair({ tamper } = {}) {
  const [a, b] = createLoopbackPair();
  if (tamper) { const send = b.send.bind(b); b.send = (m) => send(tamper(m)); }
  const timers = fakeTimers();
  const host = new Session({ transport: a, role: 'host', name: 'A', timers });
  const guest = new Session({ transport: b, role: 'guest', name: 'B', timers });
  return { host, guest, timers, a, b };
}

// both sides play with the AI as soon as they may act
function autoplay(s, seed) {
  const rng = makeRng(seed);
  s.on('draft', (st) => { if (st.phase === 'draft' && st.draft.order[st.draft.index] === s.mySide) s.pickDraft(aiDraftPick(st, s.mySide, rng)); });
  s.on('turn-start', (st) => { s.setOrder(aiOrder(st, s.mySide, rng)); s.lockIn(); });
}

test('both sessions reach the same match and side split', async () => {
  const { host, guest } = pair();
  const pm = Promise.all([once(host, 'match'), once(guest, 'match')]);
  host.start(); guest.start();
  const [[hs, hSide], [gs, gSide]] = await pm;
  assert.equal(stateHash(hs), stateHash(gs));
  assert.notEqual(hSide, gSide);
  assert.equal(host.opponentName, 'B');
});

test('draft then turns progress and states stay in sync for 10 turns', async () => {
  const { host, guest } = pair();
  autoplay(host, 'h'); autoplay(guest, 'g');
  const hashes = { host: [], guest: [] };
  let errors = 0;
  for (const [k, s] of [['host', host], ['guest', guest]]) {
    s.on('turn', ({ state }) => hashes[k].push(stateHash(state)));
    s.on('error', () => errors++);
  }
  host.start(); guest.start();
  for (let i = 0; i < 200 && (hashes.host.length < 10 || hashes.guest.length < 10); i++) await tick();
  assert.ok(hashes.host.length >= 10, `host turns ${hashes.host.length}`);
  assert.deepEqual(hashes.host.slice(0, 10), hashes.guest.slice(0, 10));
  assert.equal(errors, 0);
});

test('opponent order is not readable before both commits', async () => {
  const { host, guest, a } = pair();
  const seen = [];
  a.onMessage((m) => seen.push(m));
  const ready = Promise.all([once(host, 'turn-start'), once(guest, 'turn-start')]);
  autoplayDraftOnly(host, 'h'); autoplayDraftOnly(guest, 'g');
  host.start(); guest.start();
  await ready;
  seen.length = 0;
  guest.setOrder({ move: null, atk: 0, def: null, read: null });
  guest.lockIn();
  for (let i = 0; i < 200 && !seen.some((m) => m.t === 'commit'); i++) await tick();
  await tick();
  assert.ok(seen.some((m) => m.t === 'commit'));
  assert.ok(!seen.some((m) => m.t === 'reveal' || 'orderText' in m || 'order' in m));
});

function autoplayDraftOnly(s, seed) {
  const rng = makeRng(seed);
  s.on('draft', (st) => { if (st.phase === 'draft' && st.draft.order[st.draft.index] === s.mySide) s.pickDraft(aiDraftPick(st, s.mySide, rng)); });
}

test('mismatched reveal ends match with cheat-detected', async () => {
  const tamper = (m) => (m.t === 'reveal' ? { ...m, orderText: m.orderText.replace('"atk":0', '"atk":3') } : m);
  const { host, guest } = pair({ tamper });
  autoplayDraftOnly(host, 'h'); autoplayDraftOnly(guest, 'g');
  const err = once(host, 'error');
  const ready = Promise.all([once(host, 'turn-start'), once(guest, 'turn-start')]);
  host.start(); guest.start();
  await ready;
  guest.setOrder({ move: null, atk: 0, def: null, read: null }); guest.lockIn();
  host.setOrder({ move: null, atk: 0, def: null, read: null }); host.lockIn();
  const [e] = await err;
  assert.equal(e.kind, 'cheat');
});

test('rematch starts a fresh match with new seed', async () => {
  const { host, guest } = pair();
  const first = Promise.all([once(host, 'match'), once(guest, 'match')]);
  host.start(); guest.start();
  const [[s1]] = await first;
  host.resign();
  for (let i = 0; i < 200 && guest.state.phase !== 'over'; i++) await tick();
  assert.equal(guest.state.phase, 'over');
  const second = Promise.all([once(host, 'match'), once(guest, 'match')]);
  host.requestRematch(); guest.requestRematch();
  const [[s2], [g2]] = await second;
  assert.notEqual(s1.seed, s2.seed);
  assert.equal(stateHash(s2), stateHash(g2));
});

test('stale messages from previous match are ignored', async () => {
  const { host, guest, b } = pair();
  const old = [];
  b.onMessage((m) => old.push(m));
  const first = Promise.all([once(host, 'match'), once(guest, 'match')]);
  host.start(); guest.start();
  await first;
  const [, hostSide] = [null, host.mySide];
  // host picks a draft card if it is its turn, so an old draft-pick message exists
  if (host.state.draft.order[0] === hostSide) host.pickDraft(host.state.draft.offer[0]);
  else guest.pickDraft(guest.state.draft.offer[0]);
  await tick();
  host.resign(); await tick();
  const second = Promise.all([once(host, 'match'), once(guest, 'match')]);
  host.requestRematch(); guest.requestRematch();
  await second;
  const before = stateHash(guest.state);
  let errors = 0; guest.on('error', () => errors++);
  for (const m of old) guest.receive(m);
  await tick();
  assert.equal(stateHash(guest.state), before);
  assert.equal(errors, 0);
});

test('disconnect past grace awards win to remaining side', async () => {
  const { host, guest, timers, a } = pair();
  const first = Promise.all([once(host, 'match'), once(guest, 'match')]);
  host.start(); guest.start();
  await first;
  const over = once(host, 'over');
  const ticks = [];
  host.on('reconnecting', (ms) => ticks.push(ms));
  a.close();
  timers.advance(GRACE_MS + 10);
  const [st] = await over;
  assert.deepEqual(st.result, { winner: host.mySide, reason: 'disconnect' });
  assert.ok(ticks.length >= 30);
});

test('connectCpu plays a draft and a turn against the AI', async () => {
  const { connectCpu } = await import('../js/net/session.js');
  const timers = fakeTimers();
  const me = connectCpu('나', { timers, rng: makeRng('cpu') });
  autoplay(me, 'me');
  let turns = 0; me.on('turn', () => turns++);
  me.start();
  for (let i = 0; i < 100 && turns < 2; i++) { await tick(); timers.advance(1300); }
  assert.ok(turns >= 2, `turns ${turns}`);
  assert.equal(me.opponentName, 'CPU');
});

test('rematch accepted in reply to the request (as the CPU does) starts a new match', async () => {
  const { host, guest } = pair();
  const first = Promise.all([once(host, 'match'), once(guest, 'match')]);
  host.start(); guest.start();
  await first;
  host.resign();
  for (let i = 0; i < 200 && guest.state.phase !== 'over'; i++) await tick();
  guest.on('rematch-requested', () => guest.requestRematch());
  let matched = 0;
  host.on('match', () => matched++);
  guest.on('match', () => matched++);
  host.requestRematch();
  for (let i = 0; i < 200 && matched < 2; i++) await tick();
  assert.equal(matched, 2, 'both sides started the rematch');
  assert.equal(host.state.phase, 'draft');
});
