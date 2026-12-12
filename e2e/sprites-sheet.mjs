// 판(시작 배치 + 지형) + 말 14종을 PNG로 그린다. 사용: node e2e/sprites-sheet.mjs [출력경로] [배율]
import { serve, chromium } from './serve.mjs';

const out = process.argv[2] || 'sprites-sheet.png';
const zoom = Number(process.argv[3] || 3);
const srv = await serve();
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(srv.url + '/e2e/blank.html');
await page.evaluate(async (zoom) => {
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = 'https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css';
  document.head.append(link);
  await new Promise((r) => { link.onload = r; link.onerror = r; });
  const S = await import('/js/view/sprites.js');
  const { createMatch } = await import('/js/rules/setup.js');
  await S.loadSpriteFonts();
  const W = S.BOARD_W + 90, H = S.BOARD_H;
  const c = document.createElement('canvas');
  c.width = W * zoom; c.height = H * zoom;
  document.body.append(c);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.scale(zoom, zoom);
  ctx.fillStyle = '#16121c'; ctx.fillRect(0, 0, W, H);
  const m = createMatch('sheet-seed', 'sheet');
  S.drawBoard(ctx, m.terrain, 0.3, false);
  for (const p of m.pieces) {
    const q = S.toPixel(p.x, p.y, false);
    S.drawPiece(ctx, p, q.px, q.py, { selected: p.id === 'han-ma-0', flash: p.id === 'cho-po-1', t: 0 });
  }
  const kinds = ['king', 'cha', 'po', 'ma', 'sang', 'sa', 'jol'];
  kinds.forEach((k, i) => {
    S.drawPiece(ctx, { side: 'han', kind: k }, S.BOARD_W + 24, 24 + i * 38);
    S.drawPiece(ctx, { side: 'cho', kind: k }, S.BOARD_W + 62, 24 + i * 38);
  });
}, zoom);
await page.locator('canvas').screenshot({ path: out });
await browser.close(); srv.close();
if (errors.length) { console.error(errors); process.exit(1); }
console.log('wrote', out);
