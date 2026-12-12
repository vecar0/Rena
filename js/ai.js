import { SCORE, TRAITS } from './rules/constants.js';
import { enemy } from './rules/board.js';
import { legalMoves } from './rules/moves.js';
import { sanitizeOrder } from './rules/match.js';
import { traitCost, readCost } from './rules/traits.js';

const PREF = ['tongchal', 'jilju', 'gyeolsok', 'howi', 'dolgyeok', 'seunggeup', 'doyak', 'gwantong', 'yeonhwan', 'pogyeok', 'idan', 'talchul'];

export function aiDraftPick(state, side, rng) {
  const offer = state.draft.offer;
  if (rng() < 0.3) return offer[Math.floor(rng() * offer.length)];
  return PREF.find((t) => offer.includes(t)) ?? offer[0];
}

const key = (p) => `${p.x},${p.y}`;

function reach(state, side) {
  const out = new Set();
  for (const p of state.pieces) if (p.side === side) for (const q of legalMoves(state, p.id)) out.add(key(q));
  return out;
}

export function aiOrder(state, side, rng) {
  const foe = enemy(side);
  const mine = state.pieces.filter((p) => p.side === side);
  const threats = reach(state, foe);
  const king = mine.find((p) => p.kind === 'king');
  const inCheck = king && threats.has(key(king));
  const gi = state.players[side].gi;

  const candidates = [];
  for (const p of mine) {
    const traits = [false, ...state.players[side].traits.filter((t) => !TRAITS[t].passive && TRAITS[t].kind === p.kind)];
    for (const trait of traits) {
      for (const to of legalMoves(state, p.id, { trait })) {
        const move = { pieceId: p.id, to, trait };
        if (trait && traitCost(state, side, { move, atk: 0, def: null, read: null }) > gi) continue;
        const target = state.pieces.find((q) => q.x === to.x && q.y === to.y);
        let score = rng() * 2;
        if (target) score += SCORE[target.kind] * 10;
        if (threats.has(key(to))) score -= SCORE[p.kind] * 4;
        if (p.kind === 'king') score += inCheck && !threats.has(key(to)) ? 1000 : -6;
        if (p.kind === 'jol') score += 1;
        if (trait) score -= 3;
        candidates.push({ move, score, capture: !!target });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  const order = { move: best?.move ?? null, atk: 0, def: null, read: null };
  if (best) order.atk = best.capture ? 1 + (rng() < 0.3 ? 1 : 0) : rng() < 0.2 ? 1 : 0;

  const exposed = mine
    .filter((p) => p.id !== best?.move.pieceId && threats.has(key(p)))
    .sort((a, b) => SCORE[b.kind] - SCORE[a.kind])[0];
  if (exposed) order.def = { pieceId: exposed.id, gi: SCORE[exposed.kind] >= 7 ? 2 : 1 };

  const foeMoves = state.pieces.filter((p) => p.side === foe).flatMap((p) => legalMoves(state, p.id).map((to) => ({ pieceId: p.id, to })));
  if (foeMoves.length > 0 && foeMoves.length <= 2 && gi >= readCost(state, side) + 1) order.read = foeMoves[Math.floor(rng() * foeMoves.length)];

  return sanitizeOrder(state, side, order);
}
