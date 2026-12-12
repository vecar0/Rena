import { onBoard, pieceAt, terrainAt, palaceOf, onPalaceDiagonal, forward } from './board.js';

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

export function legalMoves(state, pieceId, { trait = false } = {}) {
  const p = state.pieces.find((q) => q.id === pieceId);
  if (!p || p.stuck > 0) return [];
  const res = [];
  const canLand = (x, y) => {
    const b = blockerAt(state, x, y);
    return !b || (!b.rock && b.side !== p.side);
  };
  const push = (x, y) => { if (onBoard(x, y) && canLand(x, y)) res.push({ x, y }); };

  if (p.kind === 'cha') {
    for (const [dx, dy] of [...ORTH, ...DIAG]) {
      for (const [x, y] of ray(p.x, p.y, dx, dy)) {
        const b = blockerAt(state, x, y);
        if (!b) { res.push({ x, y }); continue; }
        if (!b.rock && b.side !== p.side) res.push({ x, y });
        break;
      }
    }
  } else if (p.kind === 'po') {
    for (const [dx, dy] of [...ORTH, ...DIAG]) {
      let screened = false;
      for (const [x, y] of ray(p.x, p.y, dx, dy)) {
        const b = blockerAt(state, x, y);
        if (!screened) {
          if (!b) continue;
          if (b.kind === 'po') break;
          screened = true; continue;
        }
        if (!b) { res.push({ x, y }); continue; }
        if (!b.rock && b.side !== p.side && b.kind !== 'po') res.push({ x, y });
        break;
      }
    }
  } else if (p.kind === 'ma' || p.kind === 'sang') {
    const far = p.kind === 'ma' ? 1 : 2;
    for (const [dx, dy] of ORTH) {
      const lx = p.x + dx, ly = p.y + dy;
      if (!onBoard(lx, ly) || blockerAt(state, lx, ly)) continue;
      for (const s of [-1, 1]) {
        const ddx = dx === 0 ? s : dx, ddy = dy === 0 ? s : dy;
        let x = lx, y = ly, ok = true;
        for (let i = 1; i <= far; i++) {
          x += ddx; y += ddy;
          if (!onBoard(x, y)) { ok = false; break; }
          if (i < far && blockerAt(state, x, y)) { ok = false; break; }
        }
        if (ok) push(x, y);
      }
    }
  } else if (p.kind === 'sa' || p.kind === 'king') {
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
