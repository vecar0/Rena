// 도트 그림: 판, 말, 한자 비트맵, 지형. 모든 좌표는 무대 픽셀(정수) 단위다.

export const CELL = 16;
const MARGIN = 16;
export const BOARD_W = 8 * CELL + 2 * MARGIN;
export const BOARD_H = 9 * CELL + 2 * MARGIN;

export const COLOR = {
  wood: '#d9a05b', woodLight: '#e8b872', woodDark: '#b07a3c', ink: '#3b2414',
  han: '#d8343a', hanDark: '#8a1c22', cho: '#2f6fd8', choDark: '#163c86',
  disc: '#f4e6c8', discShade: '#cdb68c', outline: '#1d120a', select: '#ffe14a',
  water: '#4aa3c9', waterLight: '#9fe0f0',
};

// 10x10, '#' = 먹. 차 車, 포 包, 마 馬, 상 象, 사 士, 졸 兵/卒, 궁 漢/楚
export const HANJA = {
  cha: [
    '##########',
    '....##....',
    '.########.',
    '.#..##..#.',
    '.########.',
    '.#..##..#.',
    '.########.',
    '....##....',
    '##########',
    '....##....',
  ],
  po: [
    '..#.......',
    '.########.',
    '#.......#.',
    '..####..#.',
    '..#..#..#.',
    '..####..#.',
    '..#.....#.',
    '..#...#.#.',
    '..#####.#.',
    '.......##.',
  ],
  ma: [
    '.#######..',
    '.#..#.....',
    '.######...',
    '.#..#.....',
    '.######...',
    '.#..#.....',
    '.########.',
    '........#.',
    '.#.#.#..#.',
    '#.#.#..##.',
  ],
  sang: [
    '...###....',
    '..#..#....',
    '.#######..',
    '.#..#..#..',
    '.#######..',
    '...##...#.',
    '..#.#.##..',
    '.#..##....',
    '...#.#.#..',
    '.##..#..##',
  ],
  sa: [
    '..........',
    '....##....',
    '....##....',
    '##########',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '.########.',
    '..........',
  ],
  jol_han: [
    '......##..',
    '..####....',
    '..#.......',
    '..#######.',
    '..#...#...',
    '..#...#...',
    '##########',
    '...#..#...',
    '..#....#..',
    '.#......#.',
  ],
  jol_cho: [
    '....#.....',
    '##########',
    '.#....#...',
    '#.#..#.#..',
    '...#....#.',
    '....##....',
    '##########',
    '....##....',
    '....##....',
    '....##....',
  ],
  king_han: [
    '#..#..#...',
    '.#.######.',
    '....#..#..',
    '#..######.',
    '.#.#.##.#.',
    '...######.',
    '..#..##...',
    '.#.######.',
    '#....##...',
    '#...#..##.',
  ],
  king_cho: [
    '.#....#...',
    '####.####.',
    '.##...##..',
    '#.#..#.#.#',
    '..######..',
    '..#....#..',
    '..######..',
    '..#.#.....',
    '.#..####..',
    '#.#......#',
  ],
};

export function toPixel(x, y, flipped) {
  const gx = flipped ? 8 - x : x;
  const gy = flipped ? 9 - y : y;
  return { px: MARGIN + gx * CELL, py: MARGIN + gy * CELL };
}

function rect(ctx, color, x, y, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// 도트 원: 픽셀 중심이 반지름 안이면 칠한다.
function disc(ctx, color, cx, cy, r) {
  ctx.fillStyle = color;
  for (let dy = -r; dy < r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - (dy + 0.5) ** 2) + 0.5);
    ctx.fillRect(cx - half, cy + dy, half * 2, 1);
  }
}

// 장기알 팔각형: 반지름 r(가로·세로 2r), 모서리를 cut만큼 깎는다.
function octagon(ctx, color, cx, cy, r, cut) {
  ctx.fillStyle = color;
  for (let dy = -r; dy < r; dy++) {
    const edge = Math.min(dy + r, r - 1 - dy);
    const inset = Math.max(0, cut - edge);
    ctx.fillRect(cx - r + inset, cy + dy, 2 * r - 2 * inset, 1);
  }
}

function line(ctx, color, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) rect(ctx, color, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n);
}

export function drawBoard(ctx, terrain = [], t = 0, flipped = false) {
  // 나무판: 결 무늬를 고정 패턴으로
  rect(ctx, COLOR.woodDark, 0, 0, BOARD_W, BOARD_H);
  rect(ctx, COLOR.wood, 2, 2, BOARD_W - 4, BOARD_H - 4);
  for (let y = 4; y < BOARD_H - 4; y += 7) {
    for (let x = 4 + ((y * 13) % 11); x < BOARD_W - 8; x += 23) rect(ctx, COLOR.woodLight, x, y, 5, 1);
  }
  // 먹선
  for (let i = 0; i <= 9; i++) rect(ctx, COLOR.ink, MARGIN, MARGIN + i * CELL, 8 * CELL + 1, 1);
  for (let i = 0; i <= 8; i++) rect(ctx, COLOR.ink, MARGIN + i * CELL, MARGIN, 1, 9 * CELL + 1);
  // 궁성 대각선
  for (const top of [0, 7]) {
    const a = toPixel(3, top, false), b = toPixel(5, top + 2, false);
    line(ctx, COLOR.ink, a.px, a.py, b.px, b.py);
    line(ctx, COLOR.ink, b.px, a.py, a.px, b.py);
  }
  // 강: y=4와 y=5 사이의 물결 도트
  const ry = MARGIN + 4 * CELL + 5;
  for (let x = MARGIN + 2; x < MARGIN + 8 * CELL - 2; x++) {
    const w = Math.round(Math.sin(x * 0.5 + t * 3) * 1.5);
    if (x % 3 !== 0) rect(ctx, COLOR.water, x, ry + 2 + w);
    if (x % 5 === 0) rect(ctx, COLOR.waterLight, x, ry + 4 - w);
  }
  for (const cell of terrain) drawTerrain(ctx, cell, t, flipped);
}

export function drawTerrain(ctx, { x, y, type }, t = 0, flipped = false) {
  const { px, py } = toPixel(x, y, flipped);
  if (type === 'rock') {
    disc(ctx, '#2a2a33', px, py + 1, 7);
    disc(ctx, '#6b6b78', px, py, 6);
    disc(ctx, '#8e8e9c', px - 1, py - 2, 3);
    rect(ctx, '#c4c4d0', px - 3, py - 4, 2, 1);
    rect(ctx, '#3e3e48', px + 1, py + 2, 3, 1);
  } else if (type === 'swamp') {
    disc(ctx, '#1e3318', px, py, 7);
    disc(ctx, '#3d5c22', px, py, 6);
    disc(ctx, '#557a2c', px - 2, py - 1, 2);
    const b = Math.floor(t * 2) % 3; // 거품
    rect(ctx, '#8fb84a', px + 2 - b, py + 1 - b, 2, 2);
    rect(ctx, '#8fb84a', px - 3 + b, py + 2, 1, 1);
  } else if (type === 'spring') {
    const glow = Math.sin(t * 4) > 0;
    disc(ctx, '#0f4a5c', px, py, 7);
    disc(ctx, glow ? '#3fd0e8' : '#2aa8c4', px, py, 5);
    disc(ctx, '#bff6ff', px, py, 2);
    const s = Math.floor(t * 6) % 4; // 반짝임이 돈다
    const sx = [0, 5, 0, -5][s], sy = [-5, 0, 5, 0][s];
    rect(ctx, '#ffffff', px + sx, py + sy);
  }
}

export function drawPiece(ctx, piece, px, py, { selected = false, ghost = false, flash = false } = {}) {
  const main = piece.side === 'han' ? COLOR.han : COLOR.cho;
  const dark = piece.side === 'han' ? COLOR.hanDark : COLOR.choDark;
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.45;
  const fill = (c) => (flash ? '#ffffff' : c);
  if (selected) octagon(ctx, COLOR.select, px, py, 9, 4);
  octagon(ctx, COLOR.outline, px, py + 1, 7, 3); // 그림자 (지름 14)
  octagon(ctx, COLOR.outline, px, py, 7, 3);
  octagon(ctx, fill(main), px, py, 6, 3);
  octagon(ctx, fill(COLOR.disc), px, py, 5, 2);
  rect(ctx, fill(COLOR.discShade), px - 3, py + 5, 6, 1);
  const key = piece.kind === 'jol' || piece.kind === 'king' ? `${piece.kind}_${piece.side}` : piece.kind;
  const glyph = HANJA[key];
  const ink = flash ? main : dark;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) if (glyph[r][c] === '#') rect(ctx, ink, px - 5 + c, py - 5 + r);
  }
  ctx.restore();
}
