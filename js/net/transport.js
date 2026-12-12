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

const PREFIX = 'dsjg-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const makeRoomCode = (rng = Math.random) => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(rng() * CODE_CHARS.length)]).join('');

function fail(kind, message) { const e = new Error(message); e.kind = kind; return e; }

// wrap an opened PeerJS DataConnection
export function wrapConnection(conn) {
  return new Promise((resolve, reject) => {
    const t = {
      send: (m) => { if (conn.open) conn.send(m); },
      onMessage: (f) => conn.on('data', f),
      onClose: (f) => { conn.on('close', f); conn.on('error', f); },
      close: () => conn.close(),
    };
    if (conn.open) resolve(t);
    conn.on('open', () => resolve(t));
    conn.on('error', () => reject(fail('network', '연결에 실패했어요')));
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
