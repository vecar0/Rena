// 도트 그림: 판, 말, 지형. 모든 좌표는 무대 픽셀(정수) 단위다.
// 말은 진영 색 도트 그림(글자 없음). 말과 판 바탕은 한 번 픽셀 단위로 그려 캐시하고, 매 프레임에는 캐시를 찍기만 한다.

export const CELL = 30;
export const MARGIN = 22;
export const BOARD_W = 8 * CELL + 2 * MARGIN;
export const BOARD_H = 9 * CELL + 2 * MARGIN;

// 실제 장기알처럼 크기가 다르다: 궁이 가장 크고, 사와 졸이 가장 작다.
export const PIECE_SIZE = { king: 30, cha: 28, po: 28, ma: 28, sang: 28, sa: 26, jol: 26 };

// 말 그림 16x16. '#' 테두리, a 진영색, b 진영 밝은색, k 먹, w 흰빛, g 금, '.' 비움
export const ICON = {
  king: [ // 왕관
    '................',
    '..#....#....#...',
    '.#g#..#g#..#g#..',
    '.#gg#.#g#.#gg#..',
    '.#ggg#ggg#ggg#..',
    '.#ggggggggggg#..',
    '.#gwgggaggggg#..',
    '.#ggggaaagggg#..',
    '.#gggggaggggg#..',
    '.#############..',
    '.#aaaaaaaaaaa#..',
    '.#abababababa#..',
    '.#aaaaaaaaaaa#..',
    '.#############..',
    '................',
    '................',
  ],
  cha: [ // 깃발 단 전차
    '......#.........',
    '......#aa#......',
    '......#aaa#.....',
    '......#aa#......',
    '......#.........',
    '.#############..',
    '.#bbbbbbbbbbb#..',
    '.#aaaaaaaaaaa#..',
    '.#aaaaaaaaaaa#..',
    '.#############..',
    '..###....###....',
    '.#kwk#..#kwk#...',
    '.#wkw#..#wkw#...',
    '.#kwk#..#kwk#...',
    '..###....###....',
    '................',
  ],
  po: [ // 연기 뿜는 대포
    '.............ww.',
    '...........##.w.',
    '.........##ab#..',
    '.......##abba#..',
    '.....##abbaa#...',
    '...##abbaaa#....',
    '..#abbaaa##.....',
    '..#aaaa##.......',
    '...####.........',
    '....###.........',
    '..#kgggk#.......',
    '.#kgkgkgk#......',
    '.#gkgggkg#......',
    '.#kgkgkgk#......',
    '..#kgggk#.......',
    '...#####........',
  ],
  ma: [ // 갈기 날리는 말머리
    '......##.#......',
    '.....#a##a#.....',
    '....#aaaaaa#....',
    '...#aaaaaaaa#...',
    '..#aawkaaaaab#..',
    '.#aaaaaaaaaabb#.',
    '#aaaaaaaaaaabb#.',
    '#kaaa###aaaabb#.',
    '.###...#aaaabb#.',
    '.......#aaaabb#.',
    '......#aaaaabb#.',
    '......#aaaaab#..',
    '.....#aaaaaab#..',
    '.....#aaaaaaa#..',
    '.....#########..',
    '................',
  ],
  sang: [ // 상아 달린 코끼리
    '................',
    '.....######.....',
    '...##aaaaaa##...',
    '..#aaaaaaaaaa#..',
    '.#abaaaaaaaaaa#.',
    '.#abwkaaaaaaaa#.',
    '.#aaaaaaaaaaaa#.',
    '#aawaaaaaaaaaa#.',
    '#a#wwaaaaaaaaa#.',
    '#a#.##aaaaaaaa#.',
    '#a#..#aaa##aaa#.',
    '#a#..#aaa##aaa#.',
    '.##..#aaa##aaa#.',
    '.....#kkk##kkk#.',
    '.....##########.',
    '................',
  ],
  sa: [ // 갓 쓴 호위
    '................',
    '......####......',
    '.....#kkkk#.....',
    '..############..',
    '...#kkkkkkkk#...',
    '....#wwwwww#....',
    '....#wkwwkw#....',
    '....#wwwwww#....',
    '.....#wwww#.....',
    '...##aaaaaa##...',
    '..#aabaaaabaa#..',
    '..#aabaaaabaa#..',
    '..#aaaaggaaaa#..',
    '..#aaaaaaaaaa#..',
    '..############..',
    '................',
  ],
  jol: [ // 창 든 병졸
    '.............#..',
    '............#w#.',
    '.....###.....#..',
    '....#aaa#....#..',
    '...#aaaaa#...#..',
    '...#######...#..',
    '...#wwwww#...#..',
    '...#wkwkw#...#..',
    '...#wwwww#..##..',
    '....#www#..#a#..',
    '..##aaaaa##a#...',
    '.#aabaaabaa#....',
    '.#aabaaabaa#....',
    '.#aaaaaaaaa#....',
    '.###########....',
    '................',
  ],
};

export const COLOR = {
  outline: '#1a0f08', select: '#ffe14a',
  han: { line: '#5a0c18', main: '#d8343a', light: '#ff8a7a', lacquer: '#d8343a', glow: '#ff6a5a' },
  cho: { line: '#0c2a5a', main: '#2f78d6', light: '#8ab8ff', lacquer: '#2f78d6', glow: '#5aa8ff' },
};


export function toPixel(x, y, flipped) {
  const gx = flipped ? 8 - x : x;
  const gy = flipped ? 9 - y : y;
  return { px: MARGIN + gx * CELL, py: MARGIN + gy * CELL };
}

// ---------- 픽셀 버퍼 도구 ----------
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixHex = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function buffer(w, h) {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  return {
    set(x, y, color) {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const [r, g, b] = hex(color);
      const i = (y * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    },
    done() { ctx.putImageData(img, 0, 0); return canvas; },
  };
}

// 팔각형 안인지: (dx, dy)는 중심에서 픽셀 중심까지, r은 반지름, cut은 모서리 깎임
const inOct = (dx, dy, r, cut) => Math.abs(dx) <= r && Math.abs(dy) <= r && Math.abs(dx) + Math.abs(dy) <= 2 * r - cut;


// ---------- 말 ----------
const pieceCache = new Map();

function pieceSprite(side, kind, flash) {
  const key = `${side}/${kind}/${flash}`;
  if (pieceCache.has(key)) return pieceCache.get(key);
  const S = PIECE_SIZE[kind], r = S / 2, cut = Math.round(S * 0.3);
  const W = S + 2, H = S + 6, cx = W / 2, cy = r + 1;
  const pal = COLOR[side];
  const b = buffer(W, H);
  const face = flash ? '#ffffff' : '#f3e2b8';
  const grain = flash ? '#ffffff' : '#e7d09f';
  const hi = flash ? '#ffffff' : '#fff8de';
  const shade = flash ? '#e8e8f0' : '#bf9558';
  const ring = kind === 'king' ? '#e8b830' : pal.lacquer;

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    let body = false, outline = false;
    for (let k = 0; k <= 3; k++) { // 옆면 두께 3px + 외곽선
      if (inOct(dx, dy - k, r, cut)) body = true;
      if (inOct(dx, dy - k, r + 1, cut)) outline = true;
    }
    if (inOct(dx, dy, r, cut)) {
      if (!inOct(dx, dy, r - 1, cut)) b.set(x, y, dx + dy < 0 ? hi : shade); // 윗면 베벨
      else if (kind === 'king' && !inOct(dx, dy, r - 2, cut)) b.set(x, y, flash ? '#ffffff' : pal.lacquer);
      else if (!inOct(dx, dy, r - 3, cut) && inOct(dx, dy, r - 2, cut)) b.set(x, y, flash ? '#ffffff' : ring); // 옻칠 테
      else b.set(x, y, (y * 5 + Math.floor((x + y * 0.4) / 4)) % 7 === 0 ? grain : face); // 회양목 결
    } else if (body) b.set(x, y, dy > r + 1.5 ? '#5c3d1c' : '#8c6233');
    else if (outline) b.set(x, y, COLOR.outline);
  }

  // 그림: 16x16 도트 그림을 진영 색으로 칠해 가운데 박는다. 빈 가장자리는 빼고 실제 그림 크기로 맞춘다.
  const icon = ICON[kind];
  const ink = { '#': pal.line, a: pal.main, b: pal.light, k: '#2b1a0e', w: '#fff8de', g: '#e8b830' };
  const cols = icon.map((row) => [...row].map((c, x) => (c !== '.' ? x : -1))).flat().filter((x) => x >= 0);
  const rows = icon.map((row, y) => (/[^.]/.test(row) ? y : -1)).filter((y) => y >= 0);
  const ox = Math.round(cx - (Math.min(...cols) + Math.max(...cols) + 1) / 2);
  const oy = Math.round(cy - (rows[0] + rows[rows.length - 1] + 1) / 2) - 1;
  icon.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    b.set(ox + x, oy + y, flash ? (c === '#' ? pal.main : '#ffffff') : ink[c]);
  }));

  const sprite = { canvas: b.done(), cx, cy, r };
  pieceCache.set(key, sprite);
  return sprite;
}

export const pieceRadius = (kind) => PIECE_SIZE[kind] / 2;

export function drawPiece(ctx, piece, px, py, { selected = false, ghost = false, flash = false, t = 0 } = {}) {
  const s = pieceSprite(piece.side, piece.kind, flash);
  ctx.save();
  if (ghost) ctx.globalAlpha *= 0.45;
  ctx.fillStyle = 'rgba(40,20,5,0.35)'; // 바닥 그림자
  ctx.fillRect(px - s.r + 3, py + s.r + 3, s.r * 2 - 6, 2);
  if (selected) {
    ctx.fillStyle = Math.floor(t * 4) % 2 === 0 ? COLOR.select : '#fff6b0';
    const R = s.r + 3;
    ctx.fillRect(px - R, py - R, 2 * R, 2);
    ctx.fillRect(px - R, py + R + 2, 2 * R, 2);
    ctx.fillRect(px - R, py - R, 2, 2 * R + 4);
    ctx.fillRect(px + R - 2, py - R, 2, 2 * R + 4);
  }
  ctx.drawImage(s.canvas, Math.round(px - s.cx), Math.round(py - s.cy));
  ctx.restore();
}

// ---------- 판 ----------
const boardCache = new Map();

function boardBase(flipped) {
  const key = String(flipped);
  if (boardCache.has(key)) return boardCache.get(key);
  const W = BOARD_W, H = BOARD_H, F = 7; // 테두리 두께
  const b = buffer(W, H);
  const woods = ['#d4a05c', '#dba966', '#e1b16f', '#e8bb7b'];
  const topSide = flipped ? 'han' : 'cho', botSide = flipped ? 'cho' : 'han';
  const palace = (x, y) => {
    const gx = (x - MARGIN) / CELL, gy = (y - MARGIN) / CELL;
    if (gx < 3 || gx > 5) return null;
    if (gy >= 0 && gy <= 2) return topSide;
    if (gy >= 7 && gy <= 9) return botSide;
    return null;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (edge === 0) { b.set(x, y, '#140a04'); continue; }
    if (edge < F) {
      // 호두나무 테두리: 위·왼쪽 모서리는 밝고 아래·오른쪽은 어둡다
      const lit = edge === y || edge === x;
      let c = edge === 1 ? (lit ? '#8a5a34' : '#2e180c') : edge === F - 1 ? '#22120a' : '#4a2a17';
      if (edge > 1 && edge < F - 1 && (y * 7 + x * 3) % 13 === 0) c = '#5a3520';
      b.set(x, y, c);
      continue;
    }
    // 나무결: 굽이치는 줄무늬를 4단계로 나눈다
    const w = Math.sin(y * 0.22 + Math.sin(x * 0.03 + y * 0.011) * 2.2 + Math.sin(x * 0.009) * 3);
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    let c = woods[Math.max(0, Math.min(3, Math.floor((w + 1) * 1.6 + (n - Math.floor(n)) * 0.5)))];
    const p = palace(x, y);
    if (p) c = mixHex(c, p === 'han' ? '#d8343a' : '#2f78d6', 0.12);
    b.set(x, y, c);
  }
  // 옹이 두 개
  for (const [kx, ky] of [[MARGIN + CELL * 6 + 9, MARGIN + CELL * 2 + 11], [MARGIN + CELL + 13, MARGIN + CELL * 7 + 7]]) {
    for (let y = -3; y <= 3; y++) for (let x = -5; x <= 5; x++) {
      const d = (x * x) / 25 + (y * y) / 9;
      if (d <= 1) b.set(kx + x, ky + y, d < 0.35 ? '#8c5a2c' : d < 0.7 ? '#b07a3e' : '#c48c4a');
    }
  }
  // 새긴 먹선: 어두운 선, 오른쪽 아래에 밝은 턱
  const ink = '#2b1a0e', lip = '#f2cd92';
  const stroke = (pts) => { for (const [x, y] of pts) b.set(x + 1, y + 1, lip); for (const [x, y] of pts) b.set(x, y, ink); };
  const range = (n) => Array.from({ length: n + 1 }, (_, i) => i);
  const L = MARGIN, R = MARGIN + 8 * CELL, T = MARGIN, B = MARGIN + 9 * CELL;
  const lines = [];
  for (let i = 0; i <= 9; i++) lines.push(...range(R - L).map((k) => [L + k, T + i * CELL]));
  for (let i = 0; i <= 8; i++) lines.push(...range(B - T).map((k) => [L + i * CELL, T + k]));
  for (const top of [0, 7]) {
    const y0 = T + top * CELL, x0 = L + 3 * CELL;
    lines.push(...range(2 * CELL).flatMap((k) => [[x0 + k, y0 + k], [x0 + 2 * CELL - k, y0 + k]]));
  }
  // 바깥 굵은 테두리선
  lines.push(...range(R - L + 6).flatMap((k) => [[L - 3 + k, T - 3], [L - 3 + k, B + 3]]));
  lines.push(...range(B - T + 6).flatMap((k) => [[L - 3, T - 3 + k], [R + 3, T - 3 + k]]));
  stroke(lines);
  // 포·졸 자리 표시(꺾쇠)
  const marks = [[1, 2], [7, 2], [1, 7], [7, 7], ...[0, 2, 4, 6, 8].flatMap((x) => [[x, 3], [x, 6]])];
  const bracket = [];
  for (const [gx, gy] of marks) {
    const cx = L + gx * CELL, cy = T + gy * CELL;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const ex = cx + sx * 4, ey = cy + sy * 4;
      if (ex < L || ex > R) continue;
      for (let i = 0; i < 5; i++) bracket.push([ex + sx * i, ey], [ex, ey + sy * i]);
    }
  }
  stroke(bracket);
  // 놋쇠 모서리 장식
  for (const [ox, oy, fx, fy] of [[1, 1, 1, 1], [W - 2, 1, -1, 1], [1, H - 2, 1, -1], [W - 2, H - 2, -1, -1]]) {
    for (let i = 0; i < 13; i++) for (let j = 0; j < 5; j++) {
      const c = j === 0 ? '#f7d77a' : j === 4 ? '#7a5612' : '#d9a93a';
      b.set(ox + fx * i, oy + fy * j, c);
      b.set(ox + fx * j, oy + fy * i, c);
    }
    b.set(ox + fx * 2, oy + fy * 2, '#fff3c0'); // 못
    b.set(ox + fx * 3, oy + fy * 3, '#6a4a10');
  }
  const base = b.done();
  boardCache.set(key, base);
  return base;
}

export function drawBoard(ctx, terrain = [], t = 0, flipped = false) {
  ctx.drawImage(boardBase(flipped), 0, 0);
  // 강(4행과 5행 사이): 잔물결이 흐른다
  const y0 = MARGIN + 4 * CELL + 6, y1 = MARGIN + 5 * CELL - 6;
  for (let i = 0; i < 26; i++) {
    const x = MARGIN + 4 + ((i * 37 + Math.floor(t * 14)) % (8 * CELL - 8));
    const y = y0 + ((i * 11) % (y1 - y0));
    const m = (x - MARGIN) % CELL;
    if (m < 3 || m > CELL - 7) continue;
    ctx.fillStyle = i % 3 ? 'rgba(120,200,230,0.55)' : 'rgba(230,250,255,0.8)';
    ctx.fillRect(x, y, 3 + (i % 3), 1);
  }
  for (const cell of terrain) drawTerrain(ctx, cell, t, flipped);
}

// ---------- 지형 ----------
function ellipse(ctx, color, cx, cy, rx, ry) {
  ctx.fillStyle = color;
  for (let dy = -ry; dy < ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((dy + 0.5) / ry) ** 2)));
    if (half > 0) ctx.fillRect(cx - half, cy + dy, half * 2, 1);
  }
}

export function drawTerrain(ctx, { x, y, type }, t = 0, flipped = false) {
  const { px, py } = toPixel(x, y, flipped);
  const R = 12;
  if (type === 'rock') {
    ellipse(ctx, 'rgba(40,20,5,0.4)', px + 1, py + 9, R, 4);
    ellipse(ctx, '#1e1e26', px, py, R, R - 1);
    ellipse(ctx, '#55555f', px, py, R - 1, R - 2);
    ellipse(ctx, '#74747f', px - 2, py - 2, R - 4, R - 5);
    ellipse(ctx, '#9898a4', px - 4, py - 4, 4, 3);
    ctx.fillStyle = '#d4d4de'; ctx.fillRect(px - 6, py - 7, 3, 1); ctx.fillRect(px - 7, py - 6, 1, 1);
    ctx.fillStyle = '#34343e';
    for (let i = 0; i < 6; i++) ctx.fillRect(px + 1 + i, py - 2 + (i >> 1), 1, 1); // 금
    ctx.fillStyle = '#5a7a32'; ctx.fillRect(px - 8, py + 6, 5, 2); ctx.fillRect(px + 3, py + 8, 4, 1); // 이끼
    ctx.fillStyle = '#86a846'; ctx.fillRect(px - 7, py + 6, 2, 1);
  } else if (type === 'swamp') {
    ellipse(ctx, '#12200c', px, py + 1, R + 1, R - 2);
    ellipse(ctx, '#243a16', px, py + 1, R, R - 3);
    ellipse(ctx, '#33501f', px - 1, py, R - 3, R - 6);
    const k = (t * 0.8) % 1; // 퍼지는 물결
    const rr = 2 + k * 7;
    ctx.fillStyle = `rgba(150,190,90,${(1 - k) * 0.8})`;
    for (let a = 0; a < 16; a++) ctx.fillRect(Math.round(px + Math.cos(a * 0.39) * rr), Math.round(py + Math.sin(a * 0.39) * rr * 0.6), 1, 1);
    const bub = Math.floor(t * 2) % 4;
    ctx.fillStyle = '#9cc454'; ctx.fillRect(px + 4, py + 3 - bub, 2, 2);
    ctx.fillStyle = '#d6f08a'; ctx.fillRect(px + 4, py + 3 - bub, 1, 1);
    for (const [rx, h, sway] of [[-9, 11, 0], [-7, 8, 1], [8, 10, 2]]) { // 갈대
      const s = Math.round(Math.sin(t * 2 + sway));
      ctx.fillStyle = '#6f9a34'; ctx.fillRect(px + rx, py - h + 4, 1, h);
      ctx.fillStyle = '#7a4a22'; ctx.fillRect(px + rx + s, py - h + 2, 2, 3);
    }
  } else if (type === 'spring') {
    const pulse = (Math.sin(t * 4) + 1) / 2;
    ellipse(ctx, `rgba(90,220,255,${0.15 + pulse * 0.15})`, px, py, R + 3, R + 1);
    ellipse(ctx, '#2a2f38', px, py, R + 1, R);
    ellipse(ctx, '#6e7886', px, py, R, R - 1);
    ellipse(ctx, '#0e5a78', px, py, R - 2, R - 3);
    ellipse(ctx, pulse > 0.5 ? '#3fd0e8' : '#2ab4d4', px, py, R - 4, R - 5);
    ellipse(ctx, '#bff6ff', px, py, 3, 2);
    for (let i = 0; i < 4; i++) { // 떠오르는 기세 방울
      const k = (t * 0.7 + i / 4) % 1;
      const sx = px + Math.round(Math.sin(i * 2.1 + t) * 5);
      const sy = Math.round(py - k * 18);
      ctx.fillStyle = k < 0.6 ? '#ffffff' : '#9fe8ff';
      ctx.fillRect(sx, sy, 1, 1);
      if (k < 0.3) ctx.fillRect(sx - 1, sy, 3, 1);
    }
  }
}
