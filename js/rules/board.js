import { COLS, ROWS } from './constants.js';

const BACK = ['cha', 'ma', 'sang', 'sa', null, 'sa', 'sang', 'ma', 'cha'];

export function initialPieces() {
  const out = [], count = {};
  const add = (side, kind, x, y) => {
    const k = `${side}-${kind}`;
    const n = (count[k] = (count[k] ?? -1) + 1);
    out.push({ id: `${k}-${n}`, side, kind, x, y, stuck: 0, outside: false });
  };
  for (const [side, back, king, po, jol] of [['cho', 0, 1, 2, 3], ['han', 9, 8, 7, 6]]) {
    BACK.forEach((kind, x) => kind && add(side, kind, x, back));
    add(side, 'king', 4, king);
    add(side, 'po', 1, po); add(side, 'po', 7, po);
    for (const x of [0, 2, 4, 6, 8]) add(side, 'jol', x, jol);
  }
  return out;
}

export const onBoard = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;
export const pieceAt = (pieces, x, y) => pieces.find((p) => p.x === x && p.y === y);
export const terrainAt = (terrain, x, y) => terrain.find((t) => t.x === x && t.y === y);
export const enemy = (side) => (side === 'han' ? 'cho' : 'han');
export const forward = (side) => (side === 'han' ? -1 : 1);

// which palace a point belongs to, or null
export function palaceOf(x, y) {
  if (x < 3 || x > 5) return null;
  if (y <= 2) return 'cho';
  if (y >= 7) return 'han';
  return null;
}
export const inPalace = (side, x, y) => palaceOf(x, y) === side;
const centerY = (side) => (side === 'cho' ? 1 : 8);
// points on the palace diagonals: 4 corners + center
export function onPalaceDiagonal(x, y) {
  const s = palaceOf(x, y);
  if (!s) return false;
  const dy = y - centerY(s);
  return (x === 4 && dy === 0) || (Math.abs(x - 4) === 1 && Math.abs(dy) === 1);
}
