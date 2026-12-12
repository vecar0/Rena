// 진입점: 로비 → 대기실 → 드래프트 → 대국 → 결과. ?demo=events면 연출 데모 하네스를 띄운다.
import { Session, connectCpu } from './net/session.js';
import { hostRoom, joinRoom, makeRoomCode } from './net/transport.js';
import { legalMoves } from './rules/moves.js';
import { traitCost, readCost, usableTrait } from './rules/traits.js';
import { stateHash } from './rules/match.js';
import { TRAITS, TURN_LIMIT_MS, DRAFT_PICK_MS } from './rules/constants.js';
import { createStage, reducedMotion, STAGE_W, STAGE_H } from './view/stage.js';
import { createFx, sfx, audio, FONT, BIG } from './view/fx.js';
import { playEvents } from './view/player.js';
import { drawPiece, PIECE_SCALE } from './view/sprites.js';
import { $, show, toast, hideToast, renderBar, renderDraft, renderResult } from './view/screens.js';

const params = new URLSearchParams(location.search);
if (params.has('demo')) await import('./demo.js');
else boot();

// 로비 표지 위 로고: 한 궁과 초 궁이 마주 선다
function drawLogo(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(PIECE_SCALE, 0, 0, PIECE_SCALE, 0, 0);
  drawPiece(ctx, { side: 'han', kind: 'king' }, 20, 18);
  drawPiece(ctx, { side: 'cho', kind: 'king' }, 56, 18);
}

function boot() {
  // ---- 로비 ----
  drawLogo($('#logo'));
  const nameInput = $('#name');
  try { nameInput.value = localStorage.getItem('dsjg-name') || ''; } catch {}
  const myName = () => {
    const n = nameInput.value.trim().slice(0, 12) || '이름 없는 기사';
    try { localStorage.setItem('dsjg-name', n); } catch {}
    return n;
  };
  const hashCode = location.hash.slice(1).toUpperCase();
  if (/^[A-Z0-9]{5}$/.test(hashCode)) $('#join-code').value = hashCode;

  let session = null, peer = null;
  const stage = createStage($('#stage'), { onPick });
  const fx = { ...createFx(stage), sfx };
  document.fonts.load(`12px ${FONT}`).catch(() => {});
  document.fonts.load(`15px ${BIG}`, '장군승리將軍勝').catch(() => {});

  addEventListener('pagehide', () => session?.transport?.close?.());

  function leave() {
    session?.transport?.close?.();
    session = null;
    peer?.destroy?.();
    peer = null;
    hideToast();
    show('scr-lobby');
  }

  $('#btn-cpu').addEventListener('click', () => {
    session = connectCpu(myName());
    wire(session);
    session.start();
  });

  $('#btn-host').addEventListener('click', async () => {
    const name = myName();
    for (let tries = 0; tries < 4; tries++) {
      const code = makeRoomCode();
      try {
        peer = await hostRoom(code, (transport) => {
          if (session && session.state) { session.attach(transport); hideToast(); return; } // 재접속
          session = new Session({ transport, role: 'host', name });
          wire(session);
          session.start();
        });
        const link = location.origin + location.pathname + '#' + code;
        $('#room-code').textContent = code;
        $('#invite-link').value = link;
        show('scr-room');
        return;
      } catch (e) {
        if (e.kind !== 'taken') { toast('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요'); return; }
      }
    }
    toast('빈 방 코드를 찾지 못했어요. 다시 눌러 주세요');
  });

  $('#btn-copy-link').addEventListener('click', async () => {
    const link = $('#invite-link');
    try { await navigator.clipboard.writeText(link.value); toast('초대 링크를 복사했어요'); }
    catch { link.focus(); link.select(); toast('링크를 길게 눌러 복사해 주세요'); }
  });
  $('#btn-cancel').addEventListener('click', leave);

  $('#btn-join').addEventListener('click', async () => {
    const code = $('#join-code').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(code)) { toast('방 코드 5자리를 적어 주세요'); return; }
    const btn = $('#btn-join');
    btn.disabled = true;
    try {
      const res = await joinRoom(code);
      peer = res.peer;
      session = new Session({ transport: res.transport, role: 'guest', name: myName() });
      wire(session);
      session.start();
    } catch (e) {
      toast(e.kind === 'not-found' ? '방을 찾을 수 없어요' : '연결하지 못했어요. 잠시 뒤 다시 시도해 주세요');
    } finally { btn.disabled = false; }
  });
  $('#join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-join').click(); });

  const muteBtn = $('#btn-mute');
  const setMute = (m) => {
    audio.muted = m;
    muteBtn.setAttribute('aria-pressed', String(m));
    muteBtn.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기');
    try { localStorage.setItem('dsjg-mute', m ? '1' : ''); } catch {}
  };
  try { setMute(localStorage.getItem('dsjg-mute') === '1'); } catch {}
  muteBtn.addEventListener('click', () => setMute(!audio.muted));

  // ---- 대국 상태 ----
  let ui = null; // { offer, order, selected, mode, traitOn, sealed, stats, oppName }
  let uiQ = Promise.resolve();
  const later = (fn) => { uiQ = uiQ.then(fn).catch((e) => console.error(e)); };
  const opp = () => (session.mySide === 'han' ? 'cho' : 'han');
  const freshOrder = () => ({ move: null, atk: 0, def: null, read: null });

  function wire(s) {
    s.on('opponent', (n) => { if (ui) ui.oppName = n; else pendingOpp = n; refreshBars(); });
    s.on('match', (state, side) => later(() => {
      if (s !== session) return;
      ui = { offer: [...state.draft.offer], order: freshOrder(), selected: null, mode: 'move', traitOn: false, sealed: true, stats: { captured: 0, lost: 0, reads: 0 }, oppName: s.opponentName || pendingOpp || '상대' };
      show('scr-match');
      stage.setState(state, side);
      stage.setPlan(null);
      stage.setLegal([]);
      $('#draft').hidden = false;
      $('#controls').hidden = true;
      onDraft(state);
    }));
    s.on('draft', (state) => later(() => { if (s === session && ui) onDraft(state); }));
    s.on('turn-start', (state) => later(() => { if (s === session) onTurnStart(state); }));
    s.on('locked', () => { if (ui) { ui.sealed = true; sfx('lock'); refreshControls(); } });
    s.on('opponent-locked', () => { $('#opp-locked').hidden = false; });
    s.on('turn', ({ events, state }) => later(async () => {
      if (s !== session) return;
      $('#opp-locked').hidden = true;
      stage.setPlan(null);
      stage.setLegal([]);
      for (const e of events) {
        if (e.type === 'capture') {
          const side = e.pieceId.split('-')[0];
          if (side === s.mySide) ui.stats.lost++; else ui.stats.captured++;
        }
        if (e.type === 'read' && e.hit && e.by === s.mySide) ui.stats.reads++;
      }
      await playEvents(events, { stage, fx, mySide: s.mySide, reducedMotion: reducedMotion() });
      stage.setState(state, s.mySide);
      refreshBars(state);
    }));
    s.on('over', (state) => later(() => {
      if (s !== session) return;
      ui.sealed = true;
      refreshControls();
      renderResult(state, s.mySide, ui.stats);
    }));
    s.on('rematch-requested', () => toast('상대가 재대결을 원해요'));
    s.on('reconnecting', (ms) => toast(`상대 연결이 끊겼어요… ${Math.ceil(ms / 1000)}초 기다리는 중`, 0));
    s.on('error', (e) => {
      if (e.kind === 'cheat') toast('부정 수가 감지되어 판이 무효가 됐어요', 6000);
      else if (e.kind === 'desync') toast('두 화면의 판이 달라져서 판을 멈췄어요', 6000);
      else if (e.kind === 'disconnect') toast('상대와 연결이 끊겼어요', 6000);
      else { console.error(e.message); toast('문제가 생겼어요. 로비로 돌아가 다시 시작해 주세요', 6000); }
    });
  }
  let pendingOpp = '';

  function onDraft(state) {
    renderDraft(state, session.mySide, ui.offer, (id) => session.pickDraft(id));
    refreshBars(state);
  }

  function onTurnStart(state) {
    hideToast();
    $('#draft').hidden = true;
    $('#controls').hidden = false;
    ui.order = freshOrder();
    ui.selected = null;
    ui.mode = 'move';
    ui.traitOn = false;
    ui.sealed = false;
    stage.setState(state, session.mySide);
    syncPlan();
  }

  // ---- 수 고르기 ----
  const st = () => session.state;
  const pieceAt = (x, y) => st().pieces.find((p) => p.x === x && p.y === y);
  const activeTrait = (piece) => {
    if (!ui.traitOn || !piece) return false;
    return st().players[session.mySide].traits.find((t) => usableTrait(st(), piece, t)) || false;
  };

  function onPick(x, y) {
    if (!ui || ui.sealed || st()?.phase !== 'play') return;
    const p = pieceAt(x, y);
    const legal = stage.st.legal;
    const isLegal = legal.some((q) => q.x === x && q.y === y);
    if (ui.mode === 'def') {
      if (p?.side === session.mySide) { ui.order.def = { pieceId: p.id, gi: ui.order.def?.gi || ui.pendingDef || 1 }; ui.pendingDef = 0; ui.mode = 'move'; }
      return syncPlan();
    }
    if (ui.mode === 'read') {
      if (ui.selected && isLegal) {
        ui.order.read = { pieceId: ui.selected, to: { x, y } };
        ui.selected = null; ui.mode = 'move';
      } else if (p?.side === opp()) ui.selected = p.id;
      else ui.selected = null;
      return syncPlan();
    }
    if (ui.selected && isLegal) {
      const piece = st().pieces.find((q) => q.id === ui.selected);
      ui.order.move = { pieceId: ui.selected, to: { x, y }, trait: activeTrait(piece) };
      ui.selected = null;
    } else if (p?.side === session.mySide && ui.selected !== p.id) ui.selected = p.id;
    else ui.selected = null;
    syncPlan();
  }

  function spendOf(order) {
    const s = st();
    return order.atk + (order.def?.gi ?? 0) + (order.read ? readCost(s, session.mySide) : 0) + traitCost(s, session.mySide, order);
  }

  function syncPlan() {
    const s = st();
    if (!ui || !s) return;
    if (!ui.order.move) ui.order.atk = 0;
    // 선택한 말의 합법 칸
    let legal = [];
    if (ui.selected) {
      const piece = s.pieces.find((q) => q.id === ui.selected);
      legal = piece ? legalMoves(s, piece.id, { trait: ui.mode === 'read' ? false : activeTrait(piece) }) : [];
    }
    stage.setLegal(legal);
    stage.setPlan({ ...ui.order, selected: ui.selected });
    stage.st.dim = ui.mode === 'read' ? 0.3 : 0;
    stage.st.auras.clear();
    if (ui.order.move && ui.order.atk) stage.setAura(ui.order.move.pieceId, ui.order.atk);
    session.setOrder(ui.order);
    refreshBars(s);
    refreshControls();
  }

  function refreshControls() {
    if (!ui || !session?.state) return;
    const s = st();
    const gi = s.players[session.mySide].gi;
    const o = ui.order;
    const spare = gi - spendOf(o);
    const playing = s.phase === 'play';
    $('#controls').classList.toggle('sealed', ui.sealed);
    for (const b of document.querySelectorAll('#bet-atk button[data-v]')) {
      const v = +b.dataset.v;
      b.setAttribute('aria-pressed', String(o.atk === v));
      b.disabled = ui.sealed || (v > 0 && !o.move) || v - o.atk > spare;
    }
    const dg = o.def?.gi ?? 0;
    for (const b of document.querySelectorAll('#bet-def button[data-v]')) {
      const v = +b.dataset.v;
      b.setAttribute('aria-pressed', String(!!o.def && dg === v));
      b.disabled = ui.sealed || v - dg > spare;
    }
    const defBtn = $('#btn-def-pick');
    defBtn.setAttribute('aria-pressed', String(ui.mode === 'def'));
    const defPiece = o.def && s.pieces.find((p) => p.id === o.def.pieceId);
    defBtn.textContent = ui.mode === 'def' ? '내 말을 누르세요' : defPiece ? `수비: ${KIND[defPiece.kind]}` : '수비할 말';
    const rc = readCost(s, session.mySide);
    const read = $('#btn-read');
    read.textContent = o.read ? '읽기 취소' : `다 읽었다! (${rc})`;
    read.setAttribute('aria-pressed', String(ui.mode === 'read' || !!o.read));
    read.disabled = ui.sealed || (!o.read && rc > spare);
    const mine = s.players[session.mySide].traits.filter((t) => !TRAITS[t].passive);
    const tb = $('#btn-trait');
    const selPiece = s.pieces.find((p) => p.id === (ui.selected || o.move?.pieceId));
    const usable = selPiece && mine.find((t) => usableTrait(s, selPiece, t));
    tb.disabled = ui.sealed || !usable || (!ui.traitOn && TRAITS[usable].cost > spare);
    tb.textContent = usable ? `${TRAITS[usable].name} ${ui.traitOn ? '켬' : '끔'} (${TRAITS[usable].cost})` : '특성';
    tb.setAttribute('aria-pressed', String(ui.traitOn));
    const lock = $('#btn-lock');
    lock.disabled = ui.sealed || !playing;
    lock.classList.toggle('done', ui.sealed && playing);
    lock.textContent = ui.sealed && playing ? '확정함' : '확정';
    $('#btn-resign').disabled = !playing;
    $('#hint').textContent = hintText();
  }
  const KIND = { king: '궁', cha: '차', po: '포', ma: '마', sang: '상', sa: '사', jol: '졸' };

  function hintText() {
    const o = ui.order;
    if (ui.sealed) return '확정했어요. 상대를 기다리는 중…';
    if (ui.mode === 'def') return '지킬 내 말을 누르세요';
    if (ui.mode === 'read') return ui.selected ? '상대 말이 갈 칸을 누르세요' : '상대가 움직일 말을 누르세요';
    if (ui.selected) return '갈 칸을 누르세요 (같은 말을 다시 누르면 취소)';
    if (!o.move) return '움직일 내 말을 누르세요. 그냥 확정하면 쉬어요';
    return '기세를 걸고 확정하세요 (1~3, Enter)';
  }

  function refreshBars(state = session?.state) {
    if (!ui || !state) return;
    const me = session.mySide, them = opp();
    renderBar($('#bar-me'), { side: me, name: session.name, gi: state.players[me].gi, spend: state.phase === 'play' && !ui.sealed ? Math.min(state.players[me].gi, spendOf(ui.order)) : 0, traits: state.players[me].traits });
    renderBar($('#bar-opp'), { side: them, name: ui.oppName || session.opponentName || '상대', gi: state.players[them].gi, traits: state.players[them].traits });
    $('#turn-no').textContent = state.phase === 'draft' ? '특성 고르기' : `${state.turn + 1}턴`;
  }

  // ---- 버튼 ----
  for (const b of document.querySelectorAll('#bet-atk button[data-v]')) b.addEventListener('click', () => { if (!ui || ui.sealed) return; ui.order.atk = +b.dataset.v; syncPlan(); });
  for (const b of document.querySelectorAll('#bet-def button[data-v]')) b.addEventListener('click', () => {
    if (!ui || ui.sealed) return;
    const v = +b.dataset.v;
    if (!ui.order.def) { if (v > 0) { ui.mode = 'def'; ui.pendingDef = v; } }
    else ui.order.def = v ? { ...ui.order.def, gi: v } : null;
    syncPlan();
  });
  $('#btn-def-pick').addEventListener('click', () => { if (!ui || ui.sealed) return; ui.mode = ui.mode === 'def' ? 'move' : 'def'; ui.selected = null; syncPlan(); });
  $('#btn-read').addEventListener('click', () => {
    if (!ui || ui.sealed) return;
    if (ui.order.read) ui.order.read = null;
    else ui.mode = ui.mode === 'read' ? 'move' : 'read';
    ui.selected = null;
    syncPlan();
  });
  $('#btn-trait').addEventListener('click', () => {
    if (!ui || ui.sealed) return;
    ui.traitOn = !ui.traitOn;
    const m = ui.order.move;
    if (m) {
      const piece = st().pieces.find((p) => p.id === m.pieceId);
      const t = activeTrait(piece);
      const ok = legalMoves(st(), m.pieceId, { trait: t }).some((q) => q.x === m.to.x && q.y === m.to.y);
      ui.order.move = ok ? { ...m, trait: t } : null; // 특성을 끄면 못 가는 칸이면 수를 지운다
      if (!ok) ui.selected = m.pieceId;
    }
    syncPlan();
  });
  $('#btn-lock').addEventListener('click', () => { if (ui && !ui.sealed) session.lockIn(); });
  $('#btn-resign').addEventListener('click', () => { if (session?.state?.phase === 'play' && confirm('정말 기권할까요?')) session.resign(); });
  $('#btn-rematch').addEventListener('click', () => {
    if (!session) return;
    session.requestRematch();
    $('#btn-rematch').disabled = true;
    $('#btn-rematch').textContent = '상대를 기다리는 중…';
  });
  $('#btn-lobby').addEventListener('click', leave);
  addEventListener('keydown', (e) => {
    if (!ui || ui.sealed || e.target.tagName === 'INPUT') return;
    if (['1', '2', '3', '0'].includes(e.key) && ui.order.move) { ui.order.atk = Math.min(+e.key, ui.order.atk + (st().players[session.mySide].gi - spendOf(ui.order))); syncPlan(); }
    if (e.key === 'Enter') { e.preventDefault(); session.lockIn(); }
    if (e.key === 'Escape') { ui.selected = null; ui.mode = 'move'; syncPlan(); }
  });

  // 남은 시간 막대
  let lastBeat = 0;
  (function tick() {
    const s = session;
    if (s?.deadline && s.state && s.state.phase !== 'over') {
      const total = s.state.phase === 'draft' ? DRAFT_PICK_MS : TURN_LIMIT_MS;
      const left = Math.max(0, s.deadline - Date.now());
      $('#timer i').style.width = `${(left / total) * 100}%`;
      $('#timer').classList.toggle('low', left < 5000);
      // 마지막 5초: 아직 내가 둘 차례일 때만 심장이 뛴다
      const st0 = s.state;
      const mustAct = st0.phase === 'play' ? ui && !ui.sealed : st0.draft.order[st0.draft.index] === s.mySide;
      const pressure = mustAct && left > 0 && left < 5000;
      document.body.classList.toggle('pressure', pressure);
      const sec = Math.ceil(left / 1000);
      if (pressure && sec !== lastBeat) { lastBeat = sec; sfx('heart'); }
    } else document.body.classList.remove('pressure');
    requestAnimationFrame(tick);
  })();

  if (params.has('debug')) {
    window.__debug = {
      state: () => session?.state,
      mySide: () => session?.mySide,
      stateHash: () => stateHash(session.state),
      auraOf: (id) => stage.st.auras.get(id) || 0,
      legal: () => stage.st.legal,
      clientOf(x, y) {
        const { px, py } = stage.toPixel(x, y);
        const r = $('#stage').getBoundingClientRect();
        return { x: r.left + (px / STAGE_W) * r.width, y: r.top + (py / STAGE_H) * r.height };
      },
    };
  }
}
