import { onBoard, pieceAt, terrainAt, palaceOf, onPalaceDiagonal, forward } from './board.js';
import { hasTrait, usableTrait } from './traits.js';

const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

function blockerAt(state, x, y) {
  const p = pieceAt(state.pieces, x, y);
  if (p) return p;
  const t = terrainAt(state.terrain, x, y);
  return t && t.type === 'rock' ? { rock: true } : null;
}

// a diagonal step inside one palace along its lines
function diagStep(x, y, dx, dy) {
  const nx = x + dx, ny = y + dy;
  if (!onPalaceDiagonal(x, y) || !onPalaceDiagonal(nx, ny)) return null;
  if (palaceOf(x, y) !== palaceOf(nx, ny)) return null;
  return [nx, ny];
}

// squares along a ray; diagonal rays follow palace lines only
function ray(x, y, dx, dy) {
  const out = [];
  const diag = dx !== 0 && dy !== 0;
  for (;;) {
    let n;
    if (diag) n = diagStep(x, y, dx, dy);
    else n = onBoard(x + dx, y + dy) ? [x + dx, y + dy] : null;
    if (!n) return out;
    [x, y] = n;
    out.push([x, y]);
  }
}

// ma (far=1) / sang (far=2) leaps; intermediate squares must be empty unless ignoreLeg
function leap(state, px, py, far, ignoreLeg) {
  const out = [];
  for (const [dx, dy] of ORTH) {
    const lx = px + dx, ly = py + dy;
    if (!onBoard(lx, ly) || (!ignoreLeg && blockerAt(state, lx, ly))) continue;
    for (const s of [-1, 1]) {
      const ddx = dx === 0 ? s : dx, ddy = dy === 0 ? s : dy;
      let x = lx, y = ly, ok = true;
      for (let i = 1; i <= far; i++) {
        x += ddx; y += ddy;
        if (!onBoard(x, y)) { ok = false; break; }
        if (i < far && !ignoreLeg && blockerAt(state, x, y)) { ok = false; break; }
      }
      if (ok) out.push([x, y]);
    }
  }
  return out;
}

export function legalMoves(state, pieceId, { trait = false } = {}) {
  const p = state.pieces.find((q) => q.id === pieceId);
  if (!p || p.stuck > 0) return [];
  trait = usableTrait(state, p, trait);
  const res = [];
  const canLand = (x, y) => {
    const b = blockerAt(state, x, y);
    return !b || (!b.rock && b.side !== p.side);
  };
  const push = (x, y) => { if (onBoard(x, y) && canLand(x, y)) res.push({ x, y }); };

  if (p.kind === 'cha') {
    for (const [dx, dy] of [...ORTH, ...DIAG]) {
      let pass = trait === 'gwantong' ? 1 : 0;
      for (const [x, y] of ray(p.x, p.y, dx, dy)) {
        const b = blockerAt(state, x, y);
        if (!b) { res.push({ x, y }); continue; }
        if (!b.rock && b.side !== p.side) res.push({ x, y });
        if (b.rock || pass-- <= 0) break;
      }
    }
  } else if (p.kind === 'po') {
    const linked = hasTrait(state, p.side, 'yeonhwan');
    for (const [dx, dy] of [...ORTH, ...DIAG]) {
      let screened = false;
      for (const [x, y] of ray(p.x, p.y, dx, dy)) {
        const b = blockerAt(state, x, y);
        if (!screened) {
          if (!b) continue;
          if (b.kind === 'po' && !linked) break;
          screened = true; continue;
        }
        if (!b) { if (trait !== 'pogyeok') res.push({ x, y }); continue; }
        if (!b.rock && b.side !== p.side && (b.kind !== 'po' || linked)) res.push({ x, y });
        break;
      }
    }
  } else if (p.kind === 'ma' && trait === 'idan') {
    const seen = new Set();
    for (const [fx, fy] of leap(state, p.x, p.y, 1, false)) {
      if (blockerAt(state, fx, fy)) continue;
      for (const [x, y] of leap(state, fx, fy, 1, false)) {
        const k = `${x},${y}`;
        if ((x === p.x && y === p.y) || seen.has(k)) continue;
        seen.add(k); push(x, y);
      }
    }
  } else if (p.kind === 'ma' || p.kind === 'sang') {
    for (const [x, y] of leap(state, p.x, p.y, p.kind === 'ma' ? 1 : 2, trait === 'doyak')) push(x, y);
  } else if (p.kind === 'king' && p.outside) {
    for (const [dx, dy] of ORTH) if (palaceOf(p.x + dx, p.y + dy) === p.side) push(p.x + dx, p.y + dy);
  } else if (p.kind === 'sa' || p.kind === 'king') {
    for (const [dx, dy] of ORTH) {
      const x = p.x + dx, y = p.y + dy;
      if (trait === 'talchul' && palaceOf(x, y) !== p.side) push(x, y);
    }
    for (const [dx, dy] of ORTH) {
      const x = p.x + dx, y = p.y + dy;
      if (palaceOf(x, y) === p.side) push(x, y);
    }
    for (const [dx, dy] of DIAG) {
      const n = diagStep(p.x, p.y, dx, dy);
      if (n && palaceOf(...n) === p.side) push(...n);
    }
  } else if (p.kind === 'jol') {
    const f = forward(p.side);
    push(p.x, p.y + f); push(p.x - 1, p.y); push(p.x + 1, p.y);
    if (palaceOf(p.x, p.y) && palaceOf(p.x, p.y) !== p.side) {
      for (const dx of [-1, 1]) {
        const n = diagStep(p.x, p.y, dx, f);
        if (n) push(...n);
      }
    }
  }
  return res;
}
