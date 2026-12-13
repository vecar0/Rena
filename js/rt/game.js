// 실시간 장기 난투 규칙. 순수 함수 모음: 시각 t(ms)는 호출하는 쪽이 넘긴다.
import { initialPieces, pieceAt, enemy } from '../rules/board.js';
import { legalMoves } from '../rules/moves.js';
import { SCORE } from '../rules/constants.js';

export const COOLDOWN = { jol: 1500, sa: 2000, king: 2000, ma: 3000, sang: 3000, po: 3500, cha: 4000 };
export const GAP = 400;            // 내 말끼리 최소 간격
export const COUNTDOWN = 3000;     // 3·2·1
export const FRENZY_AT = 120000;   // 최후의 결전: 대기시간 절반
export const END_AT = 180000;      // 시간 끝: 점수 판정

export function newGame(t0, pieces = initialPieces()) {
  return {
    pieces: pieces.map((p) => ({ ...p, readyAt: 0 })),
    terrain: [],
    players: { han: { traits: [] }, cho: { traits: [] } }, // legalMoves가 읽는 자리
    startAt: t0 + COUNTDOWN,
    sideReadyAt: { han: 0, cho: 0 },
    phase: 'play',
    result: null,
    seq: 0,
  };
}

export const cooldownMs = (state, kind, t) => (t >= state.startAt + FRENZY_AT ? COOLDOWN[kind] / 2 : COOLDOWN[kind]);

export function checkMove(state, side, id, to, t) {
  if (state.phase === 'over') return 'over';
  if (t < state.startAt) return 'countdown';
  const p = state.pieces.find((q) => q.id === id);
  if (!p) return 'gone';
  if (p.side !== side) return 'not-yours';
  if (t < p.readyAt) return 'cooling';
  if (t < state.sideReadyAt[side]) return 'gap';
  if (!legalMoves(state, id).some((q) => q.x === to?.x && q.y === to?.y)) return 'illegal';
  return null;
}

function place(state, p, to, cd, t) {
  const from = { x: p.x, y: p.y };
  const captured = pieceAt(state.pieces, to.x, to.y) ?? null;
  if (captured) state.pieces = state.pieces.filter((q) => q !== captured);
  p.x = to.x; p.y = to.y;
  p.readyAt = t + cd;
  state.seq += 1;
  if (captured?.kind === 'king') { state.phase = 'over'; state.result = { winner: p.side, reason: 'king' }; }
  return { seq: state.seq, side: p.side, id: p.id, from, to: { x: to.x, y: to.y }, captured, cd, over: state.phase === 'over' };
}

// 검사된 수를 적용한다(상태를 바꾼다)
export function move(state, side, id, to, t) {
  const p = state.pieces.find((q) => q.id === id);
  state.sideReadyAt[side] = t + GAP;
  return place(state, p, to, cooldownMs(state, p.kind, t), t);
}

// 참가자 쪽 사본에 방장 사건을 그대로 적용한다
export function applyEvent(state, ev, t) {
  const p = state.pieces.find((q) => q.id === ev.id);
  if (!p) return;
  state.sideReadyAt[ev.side] = t + GAP;
  place(state, p, ev.to, ev.cd, t);
  state.seq = ev.seq;
}

export const scoreOf = (state, side) => state.pieces.filter((p) => p.side === side && p.kind !== 'king').reduce((s, p) => s + SCORE[p.kind], 0);

export function timeUp(state, t) {
  if (state.phase === 'over' || t < state.startAt + END_AT) return null;
  const h = scoreOf(state, 'han'), c = scoreOf(state, 'cho');
  state.phase = 'over';
  state.result = { winner: h > c ? 'han' : c > h ? 'cho' : null, reason: 'time' };
  return state.result;
}

export function resign(state, side) {
  state.phase = 'over';
  state.result = { winner: enemy(side), reason: 'resign' };
  return state.result;
}

export function kingThreatened(state, side) {
  const king = state.pieces.find((p) => p.side === side && p.kind === 'king');
  if (!king) return false;
  return state.pieces.some((p) => p.side !== side && legalMoves(state, p.id).some((q) => q.x === king.x && q.y === king.y));
}
