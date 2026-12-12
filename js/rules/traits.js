import { TRAITS, GI } from './constants.js';
import { inPalace } from './board.js';

export const hasTrait = (state, side, id) => state.players[side].traits.includes(id);

// the trait a move really uses: owned, active, matching the piece kind — else false
export function usableTrait(state, piece, trait) {
  const t = TRAITS[trait];
  if (!t || t.passive || !piece || piece.kind !== t.kind || !hasTrait(state, piece.side, trait)) return false;
  return trait;
}

export function traitCost(state, side, order) {
  const m = order.move;
  if (!m?.trait) return 0;
  const piece = state.pieces.find((p) => p.id === m.pieceId);
  return piece?.side === side && usableTrait(state, piece, m.trait) ? TRAITS[m.trait].cost : 0;
}

export function effectiveAtk(state, piece, order, { clash = false } = {}) {
  return order.atk + (clash && piece.kind === 'cha' && hasTrait(state, piece.side, 'jilju') ? 1 : 0);
}

export function effectiveDef(state, piece, gi) {
  let d = gi;
  const own = state.pieces.filter((p) => p.side === piece.side && p !== piece);
  if (piece.kind === 'sa' && hasTrait(state, piece.side, 'howi')) {
    const k = own.find((p) => p.kind === 'king');
    if (k && Math.max(Math.abs(k.x - piece.x), Math.abs(k.y - piece.y)) === 1) d += 1;
  }
  if (piece.kind === 'jol' && hasTrait(state, piece.side, 'gyeolsok')) {
    if (own.some((p) => p.kind === 'jol' && p.y === piece.y && Math.abs(p.x - piece.x) === 1)) d += 1;
  }
  return d;
}

export const readCost = (state, side) => (hasTrait(state, side, 'tongchal') ? GI.readInsight : GI.read);
export const captureBonus = (state, by) => (by.kind === 'sang' && hasTrait(state, by.side, 'dolgyeok') ? 2 : 0);

export function afterMove(state, p) {
  const events = [];
  const farRank = p.side === 'han' ? 0 : 9;
  if (p.kind === 'jol' && p.y === farRank && hasTrait(state, p.side, 'seunggeup')) {
    p.kind = 'cha';
    events.push({ type: 'promote', pieceId: p.id });
  }
  if (p.kind === 'king') p.outside = !inPalace(p.side, p.x, p.y);
  return events;
}
