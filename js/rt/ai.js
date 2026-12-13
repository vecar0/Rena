// CPU 상대: 몇백 ms마다 준비된 말들의 수를 점수 매겨 하나 고른다.
// 궁 잡기 > 값 큰 말 잡기 > 노려지는 말 피하기 > 장군 막기 > 앞으로. 쉬움은 앞날을 안 보고 덜 정확하다.
import { legalMoves } from '../rules/moves.js';
import { pieceAt, enemy, forward } from '../rules/board.js';
import { SCORE } from '../rules/constants.js';
import { kingThreatened } from './game.js';

export const THINK = { easy: [1100, 300], normal: [550, 200] }; // [평균, ±흔들림] ms

// side의 말이 갈 수 있는 칸 모음 (대기시간은 무시: 곧 올 위험까지 본다)
export function attacks(state, side) {
  const out = new Set();
  for (const p of state.pieces) if (p.side === side) for (const q of legalMoves(state, p.id)) out.add(`${q.x},${q.y}`);
  return out;
}

const value = (kind) => (kind === 'king' ? 60 : SCORE[kind]);

function after(state, p, to) {
  return {
    ...state,
    pieces: state.pieces.filter((q) => !(q.x === to.x && q.y === to.y)).map((q) => (q === p ? { ...q, x: to.x, y: to.y } : q)),
  };
}

export function aiMove(state, side, t, rng, level = 'normal') {
  if (state.phase === 'over' || t < state.startAt || t < state.sideReadyAt[side]) return null;
  const ready = state.pieces.filter((p) => p.side === side && p.readyAt <= t);
  if (!ready.length) return null;
  const foe = enemy(side);
  const sharp = level === 'normal';
  const danger = attacks(state, foe);
  const kingInDanger = sharp && kingThreatened(state, side);
  const cands = [];
  for (const p of ready) {
    const here = danger.has(`${p.x},${p.y}`);
    for (const to of legalMoves(state, p.id)) {
      const target = pieceAt(state.pieces, to.x, to.y);
      if (target?.kind === 'king') return { id: p.id, to: { x: to.x, y: to.y } }; // 바로 끝낸다
      let s = target ? value(target.kind) * 10 : 0;
      if (sharp) {
        const next = after(state, p, to);
        const risk = attacks(next, foe).has(`${to.x},${to.y}`);
        if (risk) s -= value(p.kind) * 8;
        else if (here) s += value(p.kind) * 6; // 노려지던 말이 피한다
        if (kingInDanger && !kingThreatened(next, side)) s += 600;
      } else if (danger.has(`${to.x},${to.y}`)) s -= value(p.kind) * 3;
      if (p.kind === 'jol' && to.y - p.y === forward(side)) s += 2;
      s += rng() * (sharp ? 3 : 12);
      cands.push({ s, id: p.id, to: { x: to.x, y: to.y } });
    }
  }
  if (!cands.length) return null;
  cands.sort((a, b) => b.s - a.s);
  const pool = sharp ? cands.slice(0, 1) : cands.slice(0, 4);
  const best = pool[Math.floor(rng() * pool.length)];
  return best.s < -5 ? null : { id: best.id, to: best.to };
}
