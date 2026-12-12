// 무대: 292x322 저해상도 캔버스 한 장. 판, 말, 계획 화살표, 오라, 이펙트 층, 컷인 층을 그린다.
import { BOARD_W, BOARD_H, CELL, MARGIN, drawBoard, drawPiece, toPixel, pieceRadius } from './sprites.js';

export const STAGE_W = BOARD_W + 8;
export const STAGE_H = BOARD_H + 8;
const OX = (STAGE_W - BOARD_W) / 2;
const OY = (STAGE_H - BOARD_H) / 2;

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createStage(canvas, { onPick = () => {} } = {}) {
  canvas.width = STAGE_W;
  canvas.height = STAGE_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const st = {
    pieces: [],          // 화면에 보이는 말 {id, side, kind, x, y, dx, dy, flash, alpha}
    terrain: [],
    flipped: false,
    mySide: 'han',
    plan: null,
    legal: [],
    auras: new Map(),
    arrows: [],          // {from:{x,y}, to:{x,y}, color, progress 0..1, broken}
    layers: [],          // 판 위 그리기 함수 (이펙트 등): fn(ctx, t)
    overlays: [],        // 화면 전체 그리기 함수 (컷인 등): fn(ctx, t)
    dim: 0,              // 화면 정지 때 어둡게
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
    st.scale = Math.max(1, Math.floor(Math.min((availW * dpr) / STAGE_W, (availH * dpr) / STAGE_H)));
    canvas.style.width = (STAGE_W * st.scale) / dpr + 'px';
    canvas.style.height = (STAGE_H * st.scale) / dpr + 'px';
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
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#16121c';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.setTransform(1, 0, 0, 1, sx, sy);
    ctx.save();
    ctx.translate(OX, OY);
    drawBoard(ctx, st.terrain, t, st.flipped);
    ctx.restore();
    drawLegal(t);
    drawPlan();
    for (const a of st.arrows) drawArrow(a);
    drawAuras(t);
    for (const p of st.pieces) {
      const { px: x, py: y } = px(p.x, p.y);
      ctx.save();
      ctx.globalAlpha = p.alpha ?? 1;
      drawPiece(ctx, p, Math.round(x + (p.dx || 0)), Math.round(y + (p.dy || 0)), { flash: p.flash, selected: p.id === st.plan?.selected, t });
      ctx.restore();
    }
    drawPlanGhost();
    for (const fn of st.layers) fn(ctx, t);
    if (st.dim > 0) {
      ctx.fillStyle = `rgba(10,6,20,${st.dim})`;
      ctx.fillRect(-8, -8, STAGE_W + 16, STAGE_H + 16);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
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

  function drawArrow({ from, to, color = '#ffe14a', progress = 1, broken = false }) {
    const a = px(from.x, from.y), b = px(to.x, to.y);
    const n = Math.max(Math.abs(b.px - a.px), Math.abs(b.py - a.py));
    const end = Math.floor(n * progress);
    for (let i = 0; i <= end; i++) {
      if (broken && i % 4 < 2) continue;
      const x = Math.round(a.px + ((b.px - a.px) * i) / n), y = Math.round(a.py + ((b.py - a.py) * i) / n);
      ctx.fillStyle = '#1d120a';
      ctx.fillRect(x - 2, y - 2, 5, 5);
    }
    for (let i = 0; i <= end; i++) {
      if (broken && i % 4 < 2) continue;
      const x = Math.round(a.px + ((b.px - a.px) * i) / n), y = Math.round(a.py + ((b.py - a.py) * i) / n);
      ctx.fillStyle = color;
      ctx.fillRect(x - 1, y - 1, 3, 3);
    }
    if (progress >= 1 && !broken) { // 도착 칸 표시: 네 귀퉁이 꺾쇠
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.fillStyle = '#1d120a';
        ctx.fillRect(b.px + sx * 12 - (sx < 0 ? 1 : 4), b.py + sy * 12 - 1, 6, 3);
        ctx.fillRect(b.px + sx * 12 - 1, b.py + sy * 12 - (sy < 0 ? 1 : 4), 3, 6);
        ctx.fillStyle = color;
        ctx.fillRect(b.px + sx * 12 - (sx < 0 ? 0 : 3), b.py + sy * 12, 4, 1);
        ctx.fillRect(b.px + sx * 12, b.py + sy * 12 - (sy < 0 ? 0 : 3), 1, 4);
      }
    }
  }

  // 내 계획: 이동 화살표, 수비 방패 표식, 읽기 표식
  function drawPlan() {
    const o = st.plan;
    if (!o) return;
    if (o.move) {
      const p = st.pieces.find((q) => q.id === o.move.pieceId);
      if (p) drawArrow({ from: p, to: o.move.to, color: '#ffe14a' });
    }
    if (o.read) {
      const p = st.pieces.find((q) => q.id === o.read.pieceId);
      if (p) drawArrow({ from: p, to: o.read.to, color: '#c86bff' });
    }
  }
  function drawPlanGhost() {
    const o = st.plan;
    if (o?.def) {
      const p = st.pieces.find((q) => q.id === o.def.pieceId);
      if (p) {
        const { px: x, py: y } = px(p.x, p.y);
        // 작은 방패 + 단계 점
        const sx = x + 6, sy = y - pieceRadius(p.kind) - 4;
        ctx.fillStyle = '#1d120a'; ctx.fillRect(sx - 1, sy - 1, 11, 11); ctx.fillRect(sx + 1, sy + 10, 7, 2);
        ctx.fillStyle = '#5fd0ff'; ctx.fillRect(sx, sy, 9, 7); ctx.fillRect(sx + 1, sy + 7, 7, 2); ctx.fillRect(sx + 3, sy + 9, 3, 1);
        ctx.fillStyle = '#c8f4ff'; ctx.fillRect(sx, sy, 9, 1);
        for (let i = 0; i < o.def.gi; i++) { ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + 1 + i * 3, sy + 3, 2, 2); }
      }
    }
  }

  // 기세 오라: 단계(1~3)만큼 커지는 도트 불꽃
  function drawAuras(t) {
    for (const [id, level] of st.auras) {
      const p = st.pieces.find((q) => q.id === id);
      if (!p || level <= 0) continue;
      const { px: x, py: y } = px(p.x, p.y);
      const hot = ['#ffffff', '#fff07a', '#ffc23c', '#f47a24', '#c8361a'];
      const r = pieceRadius(p.kind) + 2 + level * 2;
      for (let i = 0; i < 10 + level * 6; i++) {
        const a = (i / (10 + level * 6)) * Math.PI * 2;
        const flick = (Math.sin(t * 12 + i * 1.7) + 1) / 2;
        const h = Math.round(1 + flick * (level + 1));
        const bx = Math.round(x + Math.cos(a) * (r - 2)), by = Math.round(y + Math.sin(a) * (r - 2) - flick * level);
        ctx.fillStyle = hot[Math.min(4, Math.floor(flick * 3) + (i % 2))];
        ctx.fillRect(bx, by - h, 1, h);
      }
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
      st.arrows = [];
      st.auras.clear();
    },
    setPlan(order) { st.plan = order; },
    setLegal(squares) { st.legal = squares || []; },
    setAura(pieceId, level) { if (level > 0) st.auras.set(pieceId, level); else st.auras.delete(pieceId); },
    shake(power, ms) { st.shakePower = power; st.shakeUntil = performance.now() + ms; },
    destroy() { cancelAnimationFrame(raf); removeEventListener('resize', fit); ro?.disconnect(); },
  };
}
