// 판 + 말 18종 + 지형 3종을 4배로 그린 PNG를 만든다. 사용: node e2e/sprites-sheet.mjs [출력경로]
import { serve, chromium } from './serve.mjs';

const out = process.argv[2] || 'sprites-sheet.png';
const srv = await serve();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(srv.url + '/e2e/blank.html');
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.evaluate(async () => {
  const S = await import('/js/view/sprites.js');
  const W = S.BOARD_W + 200, H = S.BOARD_H;
  const c = document.createElement('canvas');
  c.width = W * 4; c.height = H * 4;
  c.style.imageRendering = 'pixelated';
  document.body.append(c);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.scale(4, 4);
  ctx.fillStyle = '#16121c'; ctx.fillRect(0, 0, W, H);
  const terrain = [{ x: 1, y: 3, type: 'rock' }, { x: 7, y: 6, type: 'rock' }, { x: 5, y: 4, type: 'swamp' }, { x: 3, y: 5, type: 'swamp' }, { x: 2, y: 4, type: 'spring' }, { x: 6, y: 5, type: 'spring' }];
  S.drawBoard(ctx, terrain, 0.3, false);
  const kinds = ['king', 'cha', 'po', 'ma', 'sang', 'sa', 'jol'];
  // 실제 배치 몇 개
  const p = (side, kind, x, y, opt) => { const q = S.toPixel(x, y, false); S.drawPiece(ctx, { side, kind }, q.px, q.py, opt); };
  p('cho', 'king', 4, 1); p('han', 'king', 4, 8); p('cho', 'cha', 0, 0); p('han', 'cha', 8, 9);
  p('cho', 'jol', 4, 3); p('han', 'jol', 4, 6, { selected: true }); p('han', 'ma', 2, 7, { ghost: true }); p('cho', 'po', 7, 2, { flash: true });
  // 오른쪽 목록: 한/초 × 7종 (졸·궁은 진영별 글자)
  kinds.forEach((k, i) => {
    S.drawPiece(ctx, { side: 'han', kind: k }, S.BOARD_W + 24, 16 + i * 20);
    S.drawPiece(ctx, { side: 'cho', kind: k }, S.BOARD_W + 48, 16 + i * 20);
  });
  ['rock', 'swamp', 'spring'].forEach((type, i) => {
    ctx.save(); ctx.translate(S.BOARD_W + 80 - 16, 16 + i * 20 - 16); S.drawTerrain(ctx, { x: 0, y: 0, type }, 0.3); ctx.restore();
  });
  // 확대 글자(10배)로 한자 판독 확인
  const keys = Object.keys(S.HANJA);
  keys.forEach((k, i) => {
    const ox = S.BOARD_W + 100 + (i % 3) * 32, oy = 4 + Math.floor(i / 3) * 32;
    ctx.fillStyle = '#f4e6c8'; ctx.fillRect(ox - 1, oy - 1, 22, 22);
    S.HANJA[k].forEach((row, r) => [...row].forEach((ch, cc) => { if (ch === '#') { ctx.fillStyle = '#1d120a'; ctx.fillRect(ox + cc * 2, oy + r * 2, 2, 2); } }));
  });
});
await page.locator('canvas').screenshot({ path: out });
await browser.close(); srv.close();
if (errors.length) { console.error(errors); process.exit(1); }
console.log('wrote', out);
