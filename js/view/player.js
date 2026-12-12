// 판정 이벤트 목록을 스펙 4.3 순서대로 재생한다. 재생 중에는 stage.st.pieces(화면용 사본)만 바꾼다.
// 순서: 화면 정지 → 화살표 → 읽기 → 충돌 컷인 → 이동(슬로모션) → 막힘/잡기/포격 → 장군 → 승패.

const SIDE_COLOR = { han: '#ff5a5f', cho: '#5aa0ff' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function tween(ms, fn) {
  if (ms <= 0) { fn(1); return Promise.resolve(); }
  const start = performance.now();
  return new Promise((done) => {
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / ms);
      fn(k);
      if (k < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
}
const easeOut = (k) => 1 - (1 - k) ** 3;

export async function playEvents(events, { stage, fx, mySide, reducedMotion = false }) {
  const T = reducedMotion
    ? { freeze: 0, arrow: 120, move: 180, cut: 220, hit: 80, end: 250 }
    : { freeze: 300, arrow: 400, move: 600, cut: 650, hit: 250, end: 700 };
  const st = stage.st;
  const find = (id) => st.pieces.find((p) => p.id === id);
  const of = (type) => events.filter((e) => e.type === type);
  const shake = (power, ms) => { if (!reducedMotion) stage.shake(power, ms); };
  const pos = (p) => ({ x: p.x, y: p.y });

  // 1. 공개: 화면 정지 → 양쪽 화살표가 동시에 그려진다
  const reveal = events.find((e) => e.type === 'reveal');
  fx.sfx('reveal');
  if (T.freeze) { st.dim = 0.35; await wait(T.freeze); }
  st.arrows = [];
  const arrowOf = {};
  for (const side of ['han', 'cho']) {
    const o = reveal?.orders?.[side];
    const p = o?.move && find(o.move.pieceId);
    if (!p) continue;
    arrowOf[side] = { from: pos(p), to: o.move.to, color: SIDE_COLOR[side], progress: 0 };
    st.arrows.push(arrowOf[side]);
    if (o.atk > 0) stage.setAura(p.id, o.atk);
  }
  await tween(T.arrow, (k) => { for (const a of st.arrows) a.progress = k; });
  st.dim = 0;

  // 2. 다 읽었다!
  for (const e of of('read')) {
    if (!e.hit) continue;
    const victim = e.by === 'han' ? 'cho' : 'han';
    fx.sfx('read');
    fx.play('time-stop', 0, 0, { screen: true, speed: reducedMotion ? 6 : 2.5 });
    if (arrowOf[victim]) arrowOf[victim].broken = true;
    st.dim = 0.25;
    await fx.cutin({ kind: 'read', text: e.by === mySide ? '다 읽고 있었다!' : '읽혔다!', ms: T.cut });
    st.dim = 0;
  }

  // 3. 충돌 컷인
  for (const e of of('clash')) {
    const a = find(e.a), b = find(e.b);
    const mineA = a?.side === mySide;
    const mine = mineA ? e.atkA : e.atkB, theirs = mineA ? e.atkB : e.atkA;
    const winnerMove = events.find((m) => m.type === 'move' && m.pieceId === e.winner);
    const spot = winnerMove?.to || (b && pos(b));
    fx.sfx('clash');
    if (!reducedMotion) fx.play('impact-frame', 0, 0, { screen: true });
    if (spot) fx.play('parry', spot.x, spot.y);
    shake(4, 350);
    await fx.cutin({
      kind: 'clash', left: mine, right: theirs, leftSide: mySide, rightSide: mySide === 'han' ? 'cho' : 'han',
      text: e.winner == null ? '맞잡혔다!' : find(e.winner)?.side === mySide ? '밀어냈다!' : '밀렸다!', ms: T.cut,
    });
  }

  // 4. 이동(슬로모션)과 막힘 되튕김
  const moves = of('move').map((m) => ({ p: find(m.pieceId), from: m.from, to: m.to })).filter((m) => m.p);
  const bounces = of('blocked').map((e) => ({ p: find(e.pieceId), t: find(e.targetId) })).filter((m) => m.p && m.t);
  for (const b of bounces) { fx.sfx('block'); fx.play('shield-block', b.t.x, b.t.y, { flip: b.p.x > b.t.x }); }
  await tween(T.move, (k) => {
    const e = easeOut(k);
    for (const m of moves) {
      m.p.x = m.to.x; m.p.y = m.to.y;
      const s = stage.toPixel(m.from.x, m.from.y), d = stage.toPixel(m.to.x, m.to.y);
      m.p.dx = (s.px - d.px) * (1 - e); m.p.dy = (s.py - d.py) * (1 - e);
    }
    for (const b of bounces) {
      const s = stage.toPixel(b.p.x, b.p.y), d = stage.toPixel(b.t.x, b.t.y);
      const out = Math.sin(Math.PI * k) * 0.55; // 반쯤 갔다가 튕겨 돌아온다
      b.p.dx = (d.px - s.px) * out; b.p.dy = (d.py - s.py) * out;
    }
  });
  for (const m of [...moves, ...bounces]) { m.p.dx = 0; m.p.dy = 0; }

  // 5. 포격, 잡기, 승급, 지형
  for (const e of of('bombard')) { fx.play('blunt-hit', e.to.x, e.to.y); shake(3, 250); }
  const captures = of('capture');
  if (captures.length) {
    fx.sfx('capture');
    shake(2, 250);
    for (const e of captures) {
      const v = find(e.pieceId);
      if (!v) continue;
      fx.play('crit-hit', v.x, v.y);
      v.flash = true;
    }
    await wait(T.hit / 2);
    st.pieces = st.pieces.filter((p) => !captures.some((e) => e.pieceId === p.id));
    await wait(T.hit / 2);
  }
  for (const e of of('promote')) {
    const p = find(e.pieceId);
    if (p) { p.kind = 'cha'; p.flash = true; setTimeout(() => { p.flash = false; }, 200); }
  }
  for (const e of of('spring')) fx.play('cartoon-pow', e.x, e.y, { text: '+1', speed: 2.5 });
  for (const e of of('stuck')) { const p = find(e.pieceId); if (p) p.alpha = 0.7; }

  st.arrows = [];
  st.auras.clear();

  // 6. 장군
  const jang = of('janggun');
  if (jang.length) {
    fx.sfx('janggun');
    for (const e of jang) {
      const k = st.pieces.find((p) => p.side === e.side && p.kind === 'king');
      if (k) fx.play('smite', k.x, k.y, { speed: reducedMotion ? 5 : 2.5 });
    }
    shake(3, 300);
    await fx.cutin({ kind: 'janggun', text: '將軍 장군!', ms: T.cut });
  }

  // 7. 승패
  const end = events.find((e) => e.type === 'end');
  if (end) {
    const won = end.winner === mySide;
    fx.sfx(end.winner == null ? 'reveal' : won ? 'win' : 'lose');
    if (end.winner) fx.play('firework', 4, 4, { speed: 1.5 });
    await fx.cutin({ kind: 'win', text: end.winner == null ? '무승부' : won ? '勝 승리!' : '敗 패배', ms: T.end });
  }
}
