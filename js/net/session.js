import { createMatch, assignSides } from '../rules/setup.js';
import { applyDraftPick, autoDraftPick, sanitizeOrder, playTurn, stateHash, resign } from '../rules/match.js';
import { makeRng } from '../rules/rng.js';
import { enemy } from '../rules/board.js';
import { TURN_LIMIT_MS, DRAFT_PICK_MS, GRACE_MS } from '../rules/constants.js';
import { aiDraftPick, aiOrder } from '../ai.js';
import { createLoopbackPair } from './transport.js';

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const randomHex = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
const realTimers = { now: () => Date.now(), setTimeout: (f, ms) => setTimeout(f, ms), clearTimeout: (id) => clearTimeout(id) };

export class Session {
  constructor({ transport, role, name, timers = realTimers }) {
    Object.assign(this, { role, name, timers, handlers: {}, q: Promise.resolve(), epoch: 0, mid: null, state: null, mySide: null, opponentName: '' });
    this.attach(transport);
  }

  on(ev, fn) { (this.handlers[ev] ??= []).push(fn); }
  emit(ev, ...a) { for (const f of this.handlers[ev] ?? []) f(...a); }
  send(m) { this.transport.send({ ...m, mid: m.mid ?? this.mid }); }
  queue(fn) { this.q = this.q.then(fn).catch((e) => this.emit('error', { kind: 'bug', message: String(e?.stack ?? e) })); }
  later(fn, ms) { return this.timers.setTimeout(fn, ms); }
  clear(...ids) { for (const id of ids) if (id) this.timers.clearTimeout(id); }

  attach(transport) {
    this.transport = transport;
    this.clear(this.graceTimer); this.graceTimer = null;
    transport.onMessage((m) => this.receive(m));
    transport.onClose(() => this.lost(transport));
    if (this.turnData?.commit) this.send({ t: 'commit', turn: this.state.turn, hash: this.turnData.commit.hash });
    if (this.turnData?.revealed) this.sendReveal();
  }

  start() {
    this.send({ t: 'hello', name: this.name, ver: 1, mid: 'hello' });
    this.queue(() => this.beginSeed());
  }

  receive(m) { this.queue(() => this.handle(m)); }

  async handle(m) {
    if (m.t === 'hello') { this.opponentName = String(m.name ?? '').slice(0, 16); this.emit('opponent', this.opponentName); return; }
    if (m.mid !== this.mid) return; // stale or foreign match
    const h = {
      'seed-commit': () => { this.seed.theirHash = m.hash; this.send({ t: 'seed-reveal', salt: this.seed.salt }); },
      'seed-reveal': () => this.finishSeed(m.salt),
      'draft-pick': () => this.oppDraft(m),
      commit: () => this.oppCommit(m),
      reveal: () => this.oppReveal(m),
      sync: () => this.checkSync(m.turn, m.hash),
      resign: () => { if (this.state.phase !== 'over') { this.state = resign(this.state, enemy(this.mySide)); this.finish(); } },
      rematch: async () => { this.rematch.them = true; this.emit('rematch-requested'); await this.maybeRematch(); },
    }[m.t];
    if (h) await h();
  }

  // ---- seed: commit-reveal of two salts
  async beginSeed() {
    this.epoch += 1;
    this.mid = `pending:${this.epoch}`;
    this.rematch = { me: false, them: false };
    this.state = null;
    const salt = randomHex();
    this.seed = { salt, theirHash: null };
    this.send({ t: 'seed-commit', hash: await sha256(salt) });
  }

  async finishSeed(theirSalt) {
    if ((await sha256(theirSalt)) !== this.seed.theirHash) return this.cheat('시드가 약속과 달라요');
    const [hs, gs] = this.role === 'host' ? [this.seed.salt, theirSalt] : [theirSalt, this.seed.salt];
    const seed = await sha256(hs + gs);
    this.mid = seed.slice(0, 8);
    this.state = createMatch(seed, this.mid);
    this.mySide = assignSides(seed)[this.role];
    this.hashes = {}; this.pendingSync = {};
    this.emit('match', this.state, this.mySide);
    this.afterDraftChange();
  }

  // ---- draft (public information, no sealing)
  pickDraft(traitId) {
    const s = this.state;
    if (s?.phase !== 'draft' || s.draft.order[s.draft.index] !== this.mySide) return;
    this.send({ t: 'draft-pick', index: s.draft.index, traitId });
    this.state = applyDraftPick(s, this.mySide, traitId);
    this.afterDraftChange();
  }

  oppDraft(m) {
    const s = this.state;
    if (s.phase !== 'draft' || m.index !== s.draft.index || s.draft.order[m.index] !== enemy(this.mySide)) return;
    this.state = applyDraftPick(s, enemy(this.mySide), m.traitId);
    this.afterDraftChange();
  }

  afterDraftChange() {
    this.clear(this.draftTimer);
    this.emit('draft', this.state);
    const s = this.state;
    if (s.phase === 'play') return this.startTurn();
    this.deadline = this.timers.now() + DRAFT_PICK_MS;
    if (s.draft.order[s.draft.index] === this.mySide) {
      this.draftTimer = this.later(() => this.pickDraft(autoDraftPick(this.state, makeRng(`${s.seed}:draft:${s.draft.index}`))), DRAFT_PICK_MS);
    }
  }

  // ---- turns: commit, then reveal once both committed
  startTurn() {
    this.turnData = { order: {}, commit: null, oppHash: null, revealed: false, oppText: null };
    this.deadline = this.timers.now() + TURN_LIMIT_MS;
    this.clear(this.turnTimer);
    this.turnTimer = this.later(() => this.lockIn(true), TURN_LIMIT_MS);
    this.emit('turn-start', this.state);
  }

  setOrder(order) { if (this.turnData && !this.turnData.commit) this.turnData.order = order; }

  lockIn(timedOut = false) {
    this.queue(async () => {
      const td = this.turnData;
      if (!td || td.commit || this.state?.phase !== 'play') return;
      const order = sanitizeOrder(this.state, this.mySide, { ...td.order, ...(timedOut ? { timedOut: true } : {}) });
      const text = JSON.stringify(order), salt = randomHex();
      td.commit = { text, salt, hash: await sha256(text + salt) };
      this.clear(this.turnTimer);
      this.send({ t: 'commit', turn: this.state.turn, hash: td.commit.hash });
      this.emit('locked', order);
      await this.maybeReveal();
    });
  }

  async oppCommit(m) {
    if (!this.turnData || m.turn !== this.state.turn || this.turnData.oppHash) return;
    this.turnData.oppHash = m.hash;
    this.emit('opponent-locked');
    await this.maybeReveal();
  }

  sendReveal() { this.send({ t: 'reveal', turn: this.state.turn, orderText: this.turnData.commit.text, salt: this.turnData.commit.salt }); }

  async maybeReveal() {
    const td = this.turnData;
    if (!td.commit || !td.oppHash || td.revealed) return;
    td.revealed = true;
    this.sendReveal();
    await this.maybeResolve();
  }

  async oppReveal(m) {
    const td = this.turnData;
    if (!td || m.turn !== this.state.turn || td.oppText) return;
    if (!td.oppHash || (await sha256(m.orderText + m.salt)) !== td.oppHash) return this.cheat('공개한 수가 봉인한 수와 달라요');
    td.oppText = m.orderText;
    await this.maybeResolve();
  }

  async maybeResolve() {
    const td = this.turnData;
    if (!td.revealed || !td.oppText) return;
    const turn = this.state.turn;
    const orders = { [this.mySide]: JSON.parse(td.commit.text), [enemy(this.mySide)]: JSON.parse(td.oppText) };
    const { state, events } = playTurn(this.state, orders);
    this.state = state;
    this.turnData = null;
    this.hashes[turn] = stateHash(state);
    this.send({ t: 'sync', turn, hash: this.hashes[turn] });
    if (this.pendingSync[turn]) this.checkSync(turn, this.pendingSync[turn]);
    this.emit('turn', { events, state });
    if (state.phase === 'over') this.finish();
    else this.startTurn();
  }

  checkSync(turn, hash) {
    if (!this.hashes[turn]) { this.pendingSync[turn] = hash; return; }
    if (this.hashes[turn] !== hash) this.fail('desync', '두 화면의 판이 달라졌어요');
  }

  // ---- endings
  resign() {
    if (!this.state || this.state.phase === 'over') return;
    this.send({ t: 'resign' });
    this.state = resign(this.state, this.mySide);
    this.finish();
  }

  finish() {
    this.clear(this.turnTimer, this.draftTimer);
    this.turnData = null;
    this.emit('over', this.state);
  }

  cheat(message) { this.fail('cheat', message, 'cheat'); }

  fail(kind, message, reason = kind) {
    this.emit('error', { kind, message });
    if (this.state && this.state.phase !== 'over') {
      this.state = { ...this.state, phase: 'over', result: { winner: null, reason } };
      this.finish();
    }
  }

  requestRematch() {
    if (this.state?.phase !== 'over' || this.rematch.me) return;
    this.rematch.me = true;
    this.send({ t: 'rematch' });
    this.queue(() => this.maybeRematch());
  }

  // runs inside the message queue, so the opponent's next seed message already finds the new mid
  async maybeRematch() {
    if (!this.rematch.me || !this.rematch.them || this.rematch.started) return;
    this.rematch.started = true;
    await this.beginSeed();
  }

  lost(transport) {
    if (transport !== this.transport || this.graceTimer) return;
    if (!this.state || this.state.phase === 'over') { this.emit('error', { kind: 'disconnect', message: '상대와 연결이 끊겼어요' }); return; }
    const end = this.timers.now() + GRACE_MS;
    const beat = () => {
      const left = end - this.timers.now();
      if (left <= 0) {
        this.graceTimer = null;
        this.state = { ...this.state, phase: 'over', result: { winner: this.mySide, reason: 'disconnect' } };
        this.finish();
        return;
      }
      this.emit('reconnecting', left);
      this.graceTimer = this.later(beat, Math.min(1000, left));
    };
    beat();
  }
}

// practice match: the opponent is a local AI session over a loopback pair
export function connectCpu(name, { timers = realTimers, rng = Math.random } = {}) {
  const [a, b] = createLoopbackPair();
  const me = new Session({ transport: a, role: 'host', name, timers });
  const cpu = new Session({ transport: b, role: 'guest', name: 'CPU', timers });
  const think = (fn) => timers.setTimeout(fn, 600 + rng() * 600);
  cpu.on('draft', (s) => { if (s.phase === 'draft' && s.draft.order[s.draft.index] === cpu.mySide) think(() => cpu.pickDraft(aiDraftPick(cpu.state, cpu.mySide, rng))); });
  cpu.on('turn-start', () => think(() => { cpu.setOrder(aiOrder(cpu.state, cpu.mySide, rng)); cpu.lockIn(); }));
  cpu.on('rematch-requested', () => cpu.requestRematch());
  cpu.start();
  return me;
}
