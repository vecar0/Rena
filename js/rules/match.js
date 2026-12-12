import { GI, IDLE_LOSS } from './constants.js';
import { enemy, onBoard } from './board.js';
import { legalMoves } from './moves.js';
import { resolveTurn } from './resolve.js';
import { traitCost, readCost, usableTrait } from './traits.js';
import { hashStr } from './rng.js';

export function applyDraftPick(input, side, traitId) {
  const { draft } = input;
  if (input.phase !== 'draft' || draft.order[draft.index] !== side) throw new Error('지금은 이 쪽의 차례가 아니에요');
  if (!draft.offer.includes(traitId)) throw new Error(`고를 수 없는 특성: ${traitId}`);
  const state = structuredClone(input);
  state.players[side].traits.push(traitId);
  state.draft.offer = state.draft.offer.filter((t) => t !== traitId);
  state.draft.index += 1;
  if (state.draft.index >= state.draft.order.length) state.phase = 'play';
  return state;
}

export const autoDraftPick = (state, rng) => state.draft.offer[Math.floor(rng() * state.draft.offer.length)];

const clampBet = (v) => Math.max(0, Math.min(GI.betMax, Math.floor(Number(v) || 0)));
const isPos = (p) => p && Number.isInteger(p.x) && Number.isInteger(p.y) && onBoard(p.x, p.y);

export function sanitizeOrder(state, side, order = {}) {
  const own = (id) => state.pieces.find((p) => p.id === id && p.side === side);
  const legal = (m) => !!m && legalMoves(state, m.pieceId, { trait: m.trait }).some((q) => q.x === m.to.x && q.y === m.to.y);
  let move = null;
  const m = order.move;
  if (m && own(m.pieceId) && isPos(m.to)) {
    move = { pieceId: m.pieceId, to: { x: m.to.x, y: m.to.y }, trait: usableTrait(state, own(m.pieceId), m.trait) };
    if (!legal(move)) move = null;
  }
  let atk = move ? clampBet(order.atk) : 0;
  let def = null;
  if (order.def && own(order.def.pieceId) && order.def.pieceId !== move?.pieceId && clampBet(order.def.gi) > 0) {
    def = { pieceId: order.def.pieceId, gi: clampBet(order.def.gi) };
  }
  let read = null;
  const r = order.read;
  if (r && state.pieces.some((p) => p.id === r.pieceId && p.side === enemy(side)) && isPos(r.to)) read = { pieceId: r.pieceId, to: { x: r.to.x, y: r.to.y } };

  const out = () => ({ move, atk, def, read, ...(order.timedOut ? { timedOut: true } : {}) });
  const cost = () => atk + (def?.gi ?? 0) + (read ? readCost(state, side) : 0) + traitCost(state, side, out());
  const budget = state.players[side].gi;
  if (cost() > budget) read = null;
  if (cost() > budget && move?.trait) {
    move = { ...move, trait: false };
    if (!legal(move)) { move = null; atk = 0; }
  }
  if (cost() > budget) def = null;
  while (cost() > budget && atk > 0) atk -= 1;
  return out();
}

export const isEmptyOrder = (o) => !o.move && !o.def && !o.read && !o.atk;

export function playTurn(input, orders) {
  const clean = { han: sanitizeOrder(input, 'han', orders.han), cho: sanitizeOrder(input, 'cho', orders.cho) };
  const state = structuredClone(input);
  for (const s of ['han', 'cho']) {
    const p = state.players[s];
    p.idleStreak = clean[s].timedOut && isEmptyOrder(clean[s]) ? p.idleStreak + 1 : 0;
  }
  const idle = ['han', 'cho'].filter((s) => state.players[s].idleStreak >= IDLE_LOSS);
  if (idle.length) {
    state.phase = 'over';
    state.result = idle.length === 2 ? { winner: null, reason: 'draw' } : { winner: enemy(idle[0]), reason: 'idle' };
    return { state, events: [{ type: 'reveal', orders: clean }, { type: 'end', ...state.result }] };
  }
  return resolveTurn(state, clean);
}

function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}
export const stateHash = (state) => hashStr(stable(state)).toString(16).padStart(8, '0');

export function resign(input, side) {
  const state = structuredClone(input);
  state.phase = 'over';
  state.result = { winner: enemy(side), reason: 'resign' };
  return state;
}
