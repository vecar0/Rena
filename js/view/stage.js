// 무대: 292x322 저해상도 좌표의 캔버스 한 장 (실제 픽셀은 K배: 말만 그 촘촘함을 쓴다). 판, 말, 대기 원, 이펙트 층, 컷인 층을 그린다.
import { BOARD_W, BOARD_H, CELL, MARGIN, PIECE_SCALE as K, drawBoard, drawPiece, toPixel, pieceRadius } from './sprites.js';

export const STAGE_W = BOARD_W + 8;
export const STAGE_H = BOARD_H + 8;
const OX = (STAGE_W - BOARD_W) / 2;
const OY = (STAGE_H - BOARD_H) / 2;

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createStage(canvas, { onPick = () => {} } = {}) {
  canvas.width = STAGE_W * K;
  canvas.height = STAGE_H * K;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const st = {
    pieces: [],          // 화면에 보이는 말 {id, side, kind, x, y, dx, dy, flash, alpha}
    terrain: [],
    flipped: false,
    mySide: 'han',
    selected: null,      // 고른 내 말 id
    legal: [],
    cool: new Map(),     // 쉬는 말: id -> {until, total} (performance.now 기준)
    slides: new Map(),   // 미끄러지는 말: id -> {fx, fy, start, ms}
    danger: false,       // 내 궁이 노려지는 중
    layers: [],          // 판 위 그리기 함수 (이펙트 등): fn(ctx, t)
    overlays: [],        // 화면 전체 그리기 함수 (컷인 등): fn(ctx, t)
    dim: 0,
    shakeUntil: 0, shakePower: 0,
    scale: 1,
    offset: { x: 0, y: 0 },
  };

  // 판 좌표(교차점) -> 무대 픽셀
  const px = (x, y) => {
    const p = toPixel(x, y, st.flipped);
    return { px: OX + p.px, py: OY + p.py };
  };

  function fit() {
    const parent = canvas.parentElement;
    const availW = parent ? parent.clientWidth : innerWidth;
    const availH = parent ? parent.clientHeight || innerHeight : innerHeight;
    // 기기 픽셀 기준 정수배: 휴대폰(DPR 3)에서도 도트가 번지지 않는다.
    const dpr = globalThis.devicePixelRatio || 1;
    const fitK = Math.min((availW * dpr) / canvas.width, (availH * dpr) / canvas.height);
    st.scale = fitK >= 1 ? Math.floor(fitK) : fitK; // 아주 작은 화면만 정수배를 포기한다
    canvas.style.width = (canvas.width * st.scale) / dpr + 'px';
    canvas.style.height = (canvas.height * st.scale) / dpr + 'px';
  }
  fit();
  addEventListener('resize', fit);
  const ro = typeof ResizeObserver === 'function' && canvas.parentElement ? new ResizeObserver(fit) : null;
  ro?.observe(canvas.parentElement);

  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * STAGE_W;
    const sy = ((e.clientY - r.top) / r.height) * STAGE_H;
    let gx = Math.round((sx - OX - MARGIN) / CELL), gy = Math.round((sy - OY - MARGIN) / CELL);
    if (gx < 0 || gx > 8 || gy < 0 || gy > 9) return;
    if (st.flipped) { gx = 8 - gx; gy = 9 - gy; }
    onPick(gx, gy);
  });

  const t0 = performance.now();
  let raf = 0;
  function frame(now) {
    const t = (now - t0) / 1000;
    let sx = 0, sy = 0;
    if (now < st.shakeUntil && !reducedMotion()) {
      const k = (st.shakeUntil - now) / 300;
      sx = Math.round((Math.random() * 2 - 1) * st.shakePower * Math.min(1, k));
      sy = Math.round((Math.random() * 2 - 1) * st.shakePower * Math.min(1, k));
    }
    st.offset = { x: sx, y: sy };
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.fillStyle = '#16121c';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.setTransform(K, 0, 0, K, sx * K, sy * K);
    ctx.save();
    ctx.translate(OX, OY);
    drawBoard(ctx, st.terrain, t, st.flipped);
    ctx.restore();
    drawLegal(t);
    if (st.danger) drawDanger(t);
    for (const p of st.pieces) {
      const { px: x0, py: y0 } = px(p.x, p.y);
      const sl = st.slides.get(p.id);
      let x = x0 + (p.dx || 0), y = y0 + (p.dy || 0);
      if (sl) {
        const k = Math.min(1, (now - sl.start) / sl.ms);
        const e = 1 - (1 - k) ** 3;
        x = sl.fx + (x0 - sl.fx) * e; y = sl.fy + (y0 - sl.fy) * e - Math.sin(k * Math.PI) * 6;
        if (k >= 1) st.slides.delete(p.id);
      }
      x = Math.round(x); y = Math.round(y);
      ctx.save();
      ctx.globalAlpha = p.alpha ?? 1;
      drawPiece(ctx, p, x, y, { flash: p.flash, selected: p.id === st.selected, t });
      ctx.restore();
      const c = st.cool.get(p.id);
      if (c && now < c.until) drawCool(x, y, pieceRadius(p.kind), (c.until - now) / c.total, p.side === st.mySide);
    }
    for (const fn of st.layers) fn(ctx, t);
    if (st.dim > 0) {
      ctx.fillStyle = `rgba(10,6,20,${st.dim})`;
      ctx.fillRect(-8, -8, STAGE_W + 16, STAGE_H + 16);
    }
    ctx.setTransform(K, 0, 0, K, 0, 0);
    for (const fn of st.overlays) fn(ctx, t);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  function drawLegal(t) {
    const blink = Math.floor(t * 3) % 2;
    for (const q of st.legal) {
      const { px: x, py: y } = px(q.x, q.y);
      ctx.fillStyle = blink ? '#ffe14a' : '#fff6b0';
      ctx.fillRect(x - 2, y - 2, 4, 4);
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  // 쉬는 말: 살짝 어둡게 하고, 남은 시간만큼 둘레에 원을 그린다(12시에서 시계 방향으로 줄어든다)
  function drawCool(x, y, r, left, mine) {
    ctx.fillStyle = 'rgba(12, 14, 30, 0.38)';
    for (let dy = -r + 2; dy < r - 2; dy++) {
      const half = Math.round(Math.sqrt((r - 2) ** 2 - (dy + 0.5) ** 2));
      ctx.fillRect(x - half, y + dy, half * 2, 1);
    }
    const R = r + 2.5, n = Math.ceil(64 * left);
    for (let i = 0; i < 64; i++) {
      const a = -Math.PI / 2 + (i / 64) * Math.PI * 2;
      const qx = x + Math.cos(a) * R, qy = y + Math.sin(a) * R;
      ctx.fillStyle = i < n ? (mine ? '#ffe14a' : '#ffffff') : 'rgba(0,0,0,0.25)';
      ctx.fillRect(qx - 1, qy - 1, 2, 2);
    }
  }

  // 내 궁이 노려질 때: 궁 둘레가 붉게 뛴다
  function drawDanger(t) {
    const k = st.pieces.find((p) => p.side === st.mySide && p.kind === 'king');
    if (!k) return;
    const { px: x, py: y } = px(k.x, k.y);
    const pulse = (Math.sin(t * 12) + 1) / 2;
    const R = pieceRadius('king') + 4 + pulse * 3;
    ctx.fillStyle = `rgba(255, 60, 60, ${0.25 + pulse * 0.3})`;
    for (let dy = -R; dy < R; dy++) {
      const half = Math.round(Math.sqrt(R * R - (dy + 0.5) ** 2));
      ctx.fillRect(x - half, y + dy, half * 2, 1);
    }
  }

  return {
    canvas,
    st,
    toPixel: px,
    setState(state, mySide = st.mySide) {
      st.mySide = mySide;
      st.flipped = mySide === 'cho';
      st.terrain = state.terrain;
      st.pieces = state.pieces.map((p) => ({ ...p, dx: 0, dy: 0, alpha: 1, flash: false }));
      st.cool.clear();
      st.slides.clear();
      st.selected = null;
      st.legal = [];
      st.danger = false;
    },
    // 방장이 확정한 수 하나를 화면에 옮긴다
    applyMove(ev, until) {
      if (ev.captured) st.pieces = st.pieces.filter((p) => p.id !== ev.captured.id);
      const p = st.pieces.find((q) => q.id === ev.id);
      if (!p) return;
      const from = px(p.x, p.y);
      p.x = ev.to.x; p.y = ev.to.y;
      st.slides.set(p.id, { fx: from.px, fy: from.py, start: performance.now(), ms: reducedMotion() ? 1 : 140 });
      st.cool.set(p.id, { until, total: ev.cd });
    },
    setSelected(id) { st.selected = id; },
    setLegal(squares) { st.legal = squares || []; },
    shake(power, ms) { st.shakePower = power; st.shakeUntil = performance.now() + ms; },
    destroy() { cancelAnimationFrame(raf); removeEventListener('resize', fit); ro?.disconnect(); },
  };
}
