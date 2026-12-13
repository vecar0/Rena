// Transport: { send(msg), onMessage(fn), onClose(fn), close() }

export function createLoopbackPair() {
  const end = () => ({
    handlers: [], closers: [], peer: null, closed: false,
    send(m) {
      const p = this.peer;
      if (this.closed) return;
      queueMicrotask(() => { if (!p.closed) for (const f of p.handlers) f(structuredClone(m)); });
    },
    onMessage(f) { this.handlers.push(f); },
    onClose(f) { this.closers.push(f); },
    close() {
      if (this.closed) return;
      this.closed = this.peer.closed = true;
      for (const f of [...this.closers, ...this.peer.closers]) f();
    },
  });
  const a = end(), b = end();
  a.peer = b; b.peer = a;
  return [a, b];
}

const PREFIX = 'gsjg-rt1-'; // 실시간판: 예전 턴제판과 섞이지 않게
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const makeRoomCode = (rng = Math.random) => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(rng() * CODE_CHARS.length)]).join('');

function fail(kind, message) { const e = new Error(message); e.kind = kind; return e; }

const realTimers = { now: () => Date.now(), setTimeout: (f, ms) => setTimeout(f, ms), clearTimeout: (id) => clearTimeout(id) };

// wrap an opened PeerJS DataConnection. A ping goes out every beatMs; if nothing arrives for deadMs the
// connection counts as closed (a closed tab does not always close the WebRTC channel quickly).
export function wrapConnection(conn, { timers = realTimers, beatMs = 2000, deadMs = 6000 } = {}) {
  return new Promise((resolve, reject) => {
    const closers = [], handlers = [];
    let last = timers.now(), dead = false, beat = 0;
    const die = () => {
      if (dead) return;
      dead = true;
      timers.clearTimeout(beat);
      for (const f of closers) f();
    };
    const pulse = () => {
      if (dead) return;
      if (timers.now() - last >= deadMs) return die();
      if (conn.open) conn.send({ t: 'ping' });
      beat = timers.setTimeout(pulse, beatMs);
    };
    conn.on('data', (m) => {
      last = timers.now();
      if (m?.t !== 'ping') for (const f of handlers) f(m);
    });
    conn.on('close', die);
    conn.on('error', die);
    const t = {
      send: (m) => { if (conn.open && !dead) conn.send(m); },
      onMessage: (f) => handlers.push(f),
      onClose: (f) => closers.push(f),
      close: () => { die(); conn.close(); },
    };
    let started = false;
    const ready = () => { if (started) return; started = true; last = timers.now(); beat = timers.setTimeout(pulse, beatMs); resolve(t); };
    if (conn.open) ready();
    conn.on('open', ready);
    conn.on('error', () => { if (!started) reject(fail('network', '연결에 실패했어요')); });
  });
}

// host: resolves with the peer once the room code is registered; onGuest(transport) fires per connection
export function hostRoom(code, onGuest) {
  return new Promise((resolve, reject) => {
    const peer = new window.Peer(PREFIX + code);
    peer.on('open', () => resolve(peer));
    peer.on('connection', (conn) => wrapConnection(conn).then(onGuest, () => {}));
    peer.on('error', (e) => reject(fail(e.type === 'unavailable-id' ? 'taken' : 'network', e.message)));
  });
}

export function joinRoom(code, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const peer = new window.Peer();
    const timer = setTimeout(() => { peer.destroy(); reject(fail('network', '연결 시간이 초과됐어요')); }, timeoutMs);
    peer.on('open', () => {
      const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      wrapConnection(conn).then((transport) => { clearTimeout(timer); resolve({ transport, peer }); }, reject);
    });
    peer.on('error', (e) => {
      clearTimeout(timer); peer.destroy();
      reject(fail(e.type === 'peer-unavailable' ? 'not-found' : 'network', e.message));
    });
  });
}
