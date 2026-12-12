import { GI, SCORE, MAX_TURNS } from './constants.js';
import { enemy, terrainAt } from './board.js';
import { legalMoves } from './moves.js';
import { effectiveAtk, effectiveDef, traitCost, readCost, captureBonus, afterMove, usableTrait } from './traits.js';

const SIDES = ['han', 'cho'];
const same = (a, b) => a.x === b.x && a.y === b.y;

export function resolveTurn(input, orders) {
  const state = structuredClone(input);
  const events = [{ type: 'reveal', orders: structuredClone(orders) }];
  const byId = (id) => state.pieces.find((p) => p.id === id);
  const occupant = (pos) => state.pieces.find((p) => same(p, pos));
  const gi = (side, d) => { state.players[side].gi += d; };

  // 1. pay every bet up front
  for (const s of SIDES) {
    const o = orders[s];
    const cost = o.atk + (o.def?.gi ?? 0) + (o.read ? readCost(state, s) : 0) + traitCost(state, s, o);
    if (cost) { gi(s, -cost); events.push({ type: 'spend', side: s, amount: cost }); }
  }

  // 2. reads
  const moves = { han: orders.han.move, cho: orders.cho.move };
  for (const s of SIDES) {
    const r = orders[s].read;
    if (!r) continue;
    const m = orders[enemy(s)].move;
    const hit = !!m && m.pieceId === r.pieceId && same(m.to, r.to);
    if (hit) { moves[enemy(s)] = null; gi(s, readCost(state, s)); }
    events.push({ type: 'read', by: s, hit, pieceId: r.pieceId, to: r.to });
  }

  // 3. moves
  const wasStuck = new Set(state.pieces.filter((p) => p.stuck > 0).map((p) => p.id));
  const moved = new Set();
  const capture = (victim, by) => {
    state.pieces = state.pieces.filter((p) => p !== victim);
    events.push({ type: 'capture', pieceId: victim.id, by: by?.id ?? null });
    if (by) gi(by.side, GI.capture + captureBonus(state, by));
  };
  const place = (p, to) => {
    const from = { x: p.x, y: p.y };
    p.x = to.x; p.y = to.y; moved.add(p.id);
    events.push({ type: 'move', pieceId: p.id, from, to: { ...to } });
  };

  // pogyeok: the po fires at a square and stays put
  const bombards = [];
  for (const s of SIDES) {
    const m = moves[s];
    if (m && usableTrait(state, byId(m.pieceId), m.trait) === 'pogyeok') { bombards.push({ side: s, m, p: byId(m.pieceId) }); moves[s] = null; }
  }
  const live = SIDES.filter((s) => moves[s]).map((s) => ({ side: s, m: moves[s], p: byId(moves[s].pieceId) }));
  const bombardPlan = bombards.map((x) => {
    const target = occupant(x.m.to);
    if (!target || live.some((y) => y.p === target)) return { ...x, target: null };
    const d = orders[target.side].def?.pieceId === target.id ? orders[target.side].def.gi : 0;
    return { ...x, target, atk: effectiveAtk(state, x.p, orders[x.side]), def: effectiveDef(state, target, d) };
  });
  const [a, b] = live;
  const clash = a && b && (same(a.m.to, b.m.to) || (same(a.m.to, b.p) && same(b.m.to, a.p)));

  if (clash) {
    const atkA = effectiveAtk(state, a.p, orders[a.side], { clash: true }), atkB = effectiveAtk(state, b.p, orders[b.side], { clash: true });
    let w = null;
    if (atkA !== atkB) w = atkA > atkB ? a : b;
    else if (SCORE[a.p.kind] !== SCORE[b.p.kind]) w = SCORE[a.p.kind] > SCORE[b.p.kind] ? a : b;
    events.push({ type: 'clash', a: a.p.id, b: b.p.id, atkA, atkB, winner: w?.p.id ?? null });
    if (w) {
      const l = w === a ? b : a;
      capture(l.p, w.p);
      place(w.p, w.m.to);
    } else {
      capture(a.p, null);
      capture(b.p, null);
    }
  } else {
    // decide each move against the pre-move board
    const plan = live.map((x) => {
      const other = live.find((y) => y !== x);
      const target = occupant(x.m.to);
      if (target && other && target === other.p) return { ...x, kind: 'vacated', other };
      if (target) {
        const d = orders[target.side].def?.pieceId === target.id ? orders[target.side].def.gi : 0;
        const atk = effectiveAtk(state, x.p, orders[x.side]);
        const def = effectiveDef(state, target, d);
        return { ...x, kind: atk >= def ? 'capture' : 'blocked', target, atk, def };
      }
      return { ...x, kind: 'empty' };
    });
    // a blocked mover never left, so a move into its origin attacks it
    for (const x of plan) {
      if (x.kind !== 'vacated') continue;
      const o = plan.find((y) => y.side !== x.side);
      if (o.kind === 'blocked') {
        x.kind = 'capture'; x.target = o.p;
        x.atk = effectiveAtk(state, x.p, orders[x.side]); x.def = effectiveDef(state, o.p, 0);
        if (x.atk < x.def) { x.kind = 'blocked'; continue; }
      }
    }
    for (const x of plan) {
      if (x.kind === 'blocked') events.push({ type: 'blocked', pieceId: x.p.id, targetId: x.target.id, atk: x.atk, def: x.def });
    }
    for (const x of plan) {
      if (!state.pieces.includes(x.p)) continue;
      if (x.kind === 'capture') { capture(x.target, x.p); place(x.p, x.m.to); }
      else if (x.kind === 'vacated') { events.push({ type: 'whiff', pieceId: x.p.id, to: x.m.to }); place(x.p, x.m.to); }
      else if (x.kind === 'empty') place(x.p, x.m.to);
    }
  }
  for (const x of bombardPlan) {
    if (!x.target) { events.push({ type: 'bombard', pieceId: x.p.id, targetId: null, to: x.m.to }); continue; }
    if (x.atk < x.def) { events.push({ type: 'blocked', pieceId: x.p.id, targetId: x.target.id, atk: x.atk, def: x.def }); continue; }
    events.push({ type: 'bombard', pieceId: x.p.id, targetId: x.target.id, to: x.m.to });
    if (state.pieces.includes(x.target)) capture(x.target, x.p);
  }
  for (const p of state.pieces) if (moved.has(p.id)) events.push(...afterMove(state, p));

  // 4. terrain
  for (const p of state.pieces) {
    const t = terrainAt(state.terrain, p.x, p.y);
    if (moved.has(p.id) && t?.type === 'swamp') { p.stuck = 1; events.push({ type: 'stuck', pieceId: p.id }); }
    else if (wasStuck.has(p.id)) p.stuck = Math.max(0, p.stuck - 1);
    if (t?.type === 'spring') { gi(p.side, 1); events.push({ type: 'spring', side: p.side, x: p.x, y: p.y }); }
  }

  // 5. income and cap
  for (const s of SIDES) {
    gi(s, GI.income);
    events.push({ type: 'income', side: s, amount: GI.income });
    state.players[s].gi = Math.min(GI.max, Math.max(0, state.players[s].gi));
  }

  // 6. end of game
  const king = (s) => state.pieces.some((p) => p.side === s && p.kind === 'king');
  let result = null;
  if (!king('han') && !king('cho')) result = { winner: null, reason: 'draw' };
  else if (!king('han')) result = { winner: 'cho', reason: 'king' };
  else if (!king('cho')) result = { winner: 'han', reason: 'king' };
  else if (state.turn >= MAX_TURNS) {
    const pts = (s) => state.pieces.filter((p) => p.side === s && p.kind !== 'king').reduce((n, p) => n + SCORE[p.kind], 0);
    const h = pts('han'), c = pts('cho');
    result = h === c ? { winner: null, reason: 'draw' } : { winner: h > c ? 'han' : 'cho', reason: 'points' };
  }
  if (result) {
    state.phase = 'over'; state.result = result;
    events.push({ type: 'end', ...result });
  } else {
    for (const s of SIDES) {
      const k = state.pieces.find((p) => p.side === s && p.kind === 'king');
      const threat = state.pieces.some((p) => p.side !== s && legalMoves(state, p.id).some((q) => same(q, k)));
      if (threat) events.push({ type: 'janggun', side: s });
    }
  }
  state.turn += 1;
  return { state, events };
}
