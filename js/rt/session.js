// 실시간 대국 세션. 방장이 판의 주인이다: 참가자는 "이 말을 여기로"만 보내고, 방장이 검사해 적용한 사건을 돌려준다.
// 공정하게 하려고 방장 자기 입력도 측정한 편도 지연만큼 늦게 처리한다.
import { newGame, checkMove, move, applyEvent, timeUp, resign } from './game.js';
import { enemy } from '../rules/board.js';
import { createLoopbackPair } from '../net/transport.js';
import { aiMove, THINK } from './ai.js';

const realTimers = { now: () => performance.now(), setTimeout: (f, ms) => setTimeout(f, ms), clearTimeout: (id) => clearTimeout(id) };
const TICK = 250, MAX_LAT = 150;

export class RtSession {
  constructor({ transport, role, name, timers = realTimers, rng = Math.random }) {
    Object.assign(this, { role, name, timers, rng, handlers: {}, state: null, mySide: null, opponentName: '', latency: 0, rematch: { me: false, them: false }, loop: 0, ended: false });
    this.transport = transport;
    transport.onMessage((m) => this.handle(m));
    transport.onClose(() => this.lost());
  }

  on(ev, fn) { (this.handlers[ev] ??= []).push(fn); }
  emit(ev, ...a) { for (const f of this.handlers[ev] ?? []) f(...a); }
  send(m) { this.transport.send(m); }
  now() { return this.timers.now(); }

  start() {
    this.send({ t: 'hello', name: this.name });
    if (this.role === 'host') this.begin();
  }

  // ---- 방장 ----
  begin() {
    const guestSide = this.rng() < 0.5 ? 'han' : 'cho';
    this.mySide = enemy(guestSide);
    this.state = newGame(this.now());
    this.ended = false;
    this.rematch = { me: false, them: false };
    this.send({ t: 'start', guestSide });
    this.emit('start', this.state, this.mySide);
    this.timers.clearTimeout(this.loop);
    let n = 0;
    const tick = () => {
      if (this.state.phase !== 'over' && timeUp(this.state, this.now())) this.finish();
      if (n++ % 4 === 0) this.send({ t: 'rtt', ts: this.now() });
      if (!this.ended) this.loop = this.timers.setTimeout(tick, TICK);
    };
    this.loop = this.timers.setTimeout(tick, TICK);
  }

  judge(side, id, to) {
    if (!this.state) return;
    const why = checkMove(this.state, side, id, to, this.now());
    if (why) {
      if (side === this.mySide) this.emit('reject', why);
      else this.send({ t: 'reject', id, reason: why });
      return;
    }
    const ev = move(this.state, side, id, to, this.now());
    this.send({ t: 'ev', ev });
    this.emit('move', ev);
    if (ev.over) this.finish();
  }

  finish() {
    if (this.ended) return;
    this.ended = true;
    this.timers.clearTimeout(this.loop);
    if (this.role === 'host') this.send({ t: 'over', result: this.state.result });
    this.emit('over', this.state.result);
  }

  // ---- 공통 ----
  // 내 수를 보낸다. 바로 막히는 이유가 있으면 그 이유를 돌려준다(화면 안내용).
  move(id, to) {
    if (!this.state) return 'countdown';
    const why = checkMove(this.state, this.mySide, id, to, this.now());
    if (why) return why;
    if (this.role === 'guest') { this.send({ t: 'move', id, to }); return null; }
    if (this.latency > 0) this.timers.setTimeout(() => this.judge(this.mySide, id, to), this.latency);
    else this.judge(this.mySide, id, to);
    return null;
  }

  resign() {
    if (!this.state || this.state.phase === 'over') return;
    if (this.role === 'guest') { this.send({ t: 'resign' }); return; }
    resign(this.state, this.mySide);
    this.finish();
  }

  requestRematch() {
    this.rematch.me = true;
    this.send({ t: 'rematch' });
    this.maybeRematch();
  }

  maybeRematch() {
    if (this.role === 'host' && this.rematch.me && this.rematch.them) this.begin();
  }

  close() {
    this.ended = true;
    this.timers.clearTimeout(this.loop);
    this.transport.close();
  }

  lost() {
    this.timers.clearTimeout(this.loop);
    if (this.state && this.state.phase !== 'over' && !this.ended) {
      this.state.phase = 'over';
      this.state.result = { winner: this.mySide, reason: 'disconnect' };
      this.ended = true;
      this.emit('over', this.state.result);
    }
    this.emit('closed');
  }

  handle(m) {
    const host = this.role === 'host';
    switch (m?.t) {
      case 'hello': this.opponentName = String(m.name ?? '').slice(0, 16); this.emit('opponent', this.opponentName); break;
      case 'rematch': this.rematch.them = true; this.emit('rematch-requested'); this.maybeRematch(); break;
      case 'move': if (host) this.judge(enemy(this.mySide), m.id, m.to); break;
      case 'resign':
        if (host && this.state && this.state.phase !== 'over') { resign(this.state, enemy(this.mySide)); this.finish(); }
        break;
      case 'rtt': if (!host) this.send({ t: 'rtt-back', ts: m.ts }); break;
      case 'rtt-back':
        if (host) { this.latency = Math.min(MAX_LAT, Math.max(0, (this.now() - m.ts) / 2)); this.send({ t: 'lat', ms: this.latency }); }
        break;
      case 'lat': if (!host) this.latency = m.ms; break;
      case 'start':
        if (host) break;
        this.mySide = m.guestSide;
        this.state = newGame(this.now() - this.latency);
        this.ended = false;
        this.rematch = { me: false, them: false };
        this.emit('start', this.state, this.mySide);
        break;
      case 'ev':
        if (host || !this.state) break;
        applyEvent(this.state, m.ev, this.now() - this.latency);
        this.emit('move', m.ev);
        break;
      case 'reject': if (!host) this.emit('reject', m.reason); break;
      case 'over':
        if (host || !this.state) break;
        this.state.phase = 'over';
        this.state.result = m.result;
        this.ended = true;
        this.emit('over', m.result);
        break;
    }
  }
}

// 연습 대국: CPU는 루프백으로 붙은 참가자다
export function connectCpu(name, { level = 'normal', timers = realTimers, rng = Math.random } = {}) {
  const [a, b] = createLoopbackPair();
  const me = new RtSession({ transport: a, role: 'host', name, timers, rng });
  const cpu = new RtSession({ transport: b, role: 'guest', name: level === 'easy' ? 'CPU (쉬움)' : 'CPU', timers, rng });
  const [base, spread] = THINK[level];
  let think = 0;
  const loop = () => {
    const s = cpu.state;
    if (s && s.phase !== 'over') {
      const pick = aiMove(s, cpu.mySide, timers.now(), rng, level);
      if (pick) cpu.move(pick.id, pick.to);
    }
    think = timers.setTimeout(loop, base + (rng() * 2 - 1) * spread);
  };
  cpu.on('start', () => { timers.clearTimeout(think); think = timers.setTimeout(loop, base); });
  cpu.on('rematch-requested', () => cpu.requestRematch());
  cpu.on('closed', () => timers.clearTimeout(think));
  me.cpu = cpu;
  cpu.start();
  return me;
}
