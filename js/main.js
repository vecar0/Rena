// 진입점: 로비 → 대기실 → 드래프트 → 대국 → 결과. ?demo=events면 연출 데모 하네스를 띄운다.
import { RtSession, connectCpu } from './rt/session.js';
import { hostRoom, joinRoom, makeRoomCode } from './net/transport.js';
import { legalMoves } from './rules/moves.js';
import { FRENZY_AT, END_AT, kingThreatened } from './rt/game.js';
import { createStage, reducedMotion, STAGE_W, STAGE_H } from './view/stage.js';
import { createFx, sfx, audio, FONT, BIG } from './view/fx.js';
import { drawPiece, PIECE_SCALE } from './view/sprites.js';
import { $, show, toast, hideToast, renderBar, renderResult, clock } from './view/screens.js';

const params = new URLSearchParams(location.search);
boot();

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

  addEventListener('pagehide', () => session?.close());

  function leave() {
    session?.close();
    session = null;
    peer?.destroy?.();
    peer = null;
    hideToast();
    show('scr-lobby');
  }

  for (const [id, level] of [['#btn-cpu', 'normal'], ['#btn-cpu-easy', 'easy']]) {
    $(id).addEventListener('click', () => {
      session = connectCpu(myName(), { level });
      wire(session);
      session.start();
    });
  }

  $('#btn-host').addEventListener('click', async () => {
    const name = myName();
    for (let tries = 0; tries < 4; tries++) {
      const code = makeRoomCode();
      try {
        peer = await hostRoom(code, (transport) => {
          if (session) { transport.close(); return; } // 한 방에는 한 사람만
          session = new RtSession({ transport, role: 'host', name });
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
      session = new RtSession({ transport: res.transport, role: 'guest', name: myName() });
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

  // ---- 대국 ----
  let ui = null; // { selected, stats, oppName, startAt, warned, frenzy, beat, msgUntil }
  const opp = () => (session.mySide === 'han' ? 'cho' : 'han');
  const now = () => performance.now();
  const st = () => session?.state;
  const pieceAt = (x, y) => st().pieces.find((p) => p.x === x && p.y === y);
  let pendingOpp = '';

  const WHY = {
    countdown: '아직 시작 전이에요', cooling: '그 말은 쉬는 중이에요', gap: '조금만 천천히! 내 말끼리 0.4초 간격이 있어요',
    gone: '그 말은 이미 잡혔어요', illegal: '그 칸으로는 못 가요', over: '판이 끝났어요', 'not-yours': '내 말이 아니에요',
  };
  function say(text, ms = 1400) { $('#hint').textContent = text; ui.msgUntil = now() + ms; }

  function wire(s) {
    s.on('opponent', (n) => { pendingOpp = n; if (ui) { ui.oppName = n; refreshBars(); } });
    s.on('start', (state, side) => {
      if (s !== session) return;
      ui = { selected: null, stats: { captured: 0, lost: 0 }, oppName: s.opponentName || pendingOpp || '상대', startAt: state.startAt, warned: false, frenzy: false, beat: 0, msgUntil: 0, over: false };
      hideToast();
      show('scr-match');
      stage.setState(state, side);
      $('#btn-resign').disabled = false;
      refreshBars();
      countdown(state.startAt);
    });
    s.on('move', (ev) => {
      if (s !== session || !ui) return;
      stage.applyMove(ev, st().pieces.find((p) => p.id === ev.id)?.readyAt ?? now() + ev.cd);
      if (ev.captured) {
        const mine = ev.captured.side === s.mySide;
        if (mine) ui.stats.lost++; else ui.stats.captured++;
        const big = ev.captured.kind === 'king' || ev.captured.kind === 'cha';
        fx.play(ev.captured.kind === 'king' ? 'smite' : big ? 'crit-hit' : 'blunt-hit', ev.to.x, ev.to.y, { speed: 1.4 }).catch(() => {});
        sfx('capture');
        stage.shake(big ? 4 : 2, big ? 260 : 140);
      }
      if (ui.selected === ev.captured?.id) select(null);
      else if (ui.selected) select(ui.selected); // 판이 바뀌었으니 갈 칸을 다시 센다
      checkDanger();
      refreshBars();
    });
    s.on('reject', (why) => { if (ui) say(WHY[why] || '그 수는 못 둬요'); });
    s.on('over', (result) => {
      if (s !== session || !ui || ui.over) return;
      ui.over = true;
      select(null);
      stage.st.danger = false;
      document.body.classList.remove('pressure');
      $('#btn-resign').disabled = true;
      const won = result.winner === s.mySide;
      sfx(result.winner == null ? 'reveal' : won ? 'win' : 'lose');
      if (won && result.reason === 'king') fx.play('firework', 0, 0, { screen: true }).catch(() => {});
      ui.stats.ms = Math.min(END_AT, now() - ui.startAt);
      fx.cutin({ kind: 'win', text: result.winner == null ? '무승부' : won ? '勝 승리!' : '敗 패배', ms: reducedMotion() ? 300 : 1100 })
        .then(() => { if (s === session) renderResult(result, s.mySide, ui.stats); });
    });
    s.on('rematch-requested', () => toast('상대가 재대결을 원해요'));
    s.on('closed', () => { if (s === session && ui && !ui.over) toast('상대와 연결이 끊겼어요', 6000); });
  }

  // 3·2·1·시작! (입력은 세션 시계가 막는다. 이건 보여 주기만)
  function countdown(startAt) {
    const steps = [['3', 3000], ['2', 2000], ['1', 1000], ['시작!', 0]];
    for (const [text, before] of steps) {
      const wait = startAt - before - now();
      if (wait < -400) continue;
      setTimeout(() => {
        if (!ui) return;
        sfx(before ? 'tick' : 'clash');
        fx.cutin({ kind: 'clash', text, ms: before ? 800 : 600 });
      }, Math.max(0, wait));
    }
  }

  function checkDanger() {
    const s = st();
    if (!s || s.phase === 'over') return;
    const d = kingThreatened(s, session.mySide);
    stage.st.danger = d;
    if (d && !ui.warned) { sfx('janggun'); fx.cutin({ kind: 'janggun', text: '장군!', ms: 650 }); }
    ui.warned = d;
  }

  // ---- 말 고르기 ----
  function select(id) {
    const s = st();
    const p = id && s?.pieces.find((q) => q.id === id);
    ui.selected = p ? id : null;
    stage.setSelected(ui.selected);
    stage.setLegal(p ? legalMoves(s, id) : []);
  }

  function onPick(x, y) {
    const s = st();
    if (!ui || !s || s.phase === 'over' || ui.over) return;
    const p = pieceAt(x, y);
    if (ui.selected && stage.st.legal.some((q) => q.x === x && q.y === y)) {
      const why = session.move(ui.selected, { x, y });
      if (why) say(WHY[why] || '그 수는 못 둬요');
      else sfx('lock');
      select(null);
      return;
    }
    if (p?.side === session.mySide && p.id !== ui.selected) {
      if (p.readyAt > now()) { say(`쉬는 중이에요 (${((p.readyAt - now()) / 1000).toFixed(1)}초)`); return; }
      select(p.id);
    } else select(null);
  }

  function refreshBars() {
    if (!ui || !session) return;
    renderBar($('#bar-me'), { side: session.mySide, name: session.name, captured: ui.stats.captured });
    renderBar($('#bar-opp'), { side: opp(), name: ui.oppName || session.opponentName || '상대', captured: ui.stats.lost });
  }

  // ---- 버튼 ----
  $('#btn-resign').addEventListener('click', () => { if (st()?.phase === 'play' && confirm('정말 기권할까요?')) session.resign(); });
  $('#btn-rematch').addEventListener('click', () => {
    if (!session) return;
    session.requestRematch();
    $('#btn-rematch').disabled = true;
    $('#btn-rematch').textContent = '상대를 기다리는 중…';
  });
  $('#btn-lobby').addEventListener('click', leave);
  addEventListener('keydown', (e) => { if (ui && e.key === 'Escape') select(null); });

  // ---- 시계: 남은 시간, 최후의 결전, 마지막 10초 ----
  (function tick() {
    const s = st();
    if (ui && s && !ui.over) {
      const t = now(), since = t - ui.startAt;
      const left = END_AT - Math.max(0, since);
      const frenzy = since >= FRENZY_AT;
      $('#clock-label').textContent = since < 0 ? '준비' : `${frenzy ? '결전 ' : ''}${clock(left)}`;
      $('#timer i').style.width = `${(Math.min(END_AT, left) / END_AT) * 100}%`;
      $('#timer').classList.toggle('low', frenzy);
      if (frenzy && !ui.frenzy) { ui.frenzy = true; sfx('janggun'); fx.cutin({ kind: 'janggun', text: '최후의 결전!', ms: 1100 }); say('최후의 결전: 쉬는 시간이 절반이에요', 2500); }
      const pressure = left > 0 && left <= 10000;
      document.body.classList.toggle('pressure', pressure);
      const sec = Math.ceil(left / 1000);
      if (pressure && sec !== ui.beat) { ui.beat = sec; sfx('heart'); }
      if (t > ui.msgUntil) $('#hint').textContent = since < 0 ? '곧 시작해요' : ui.selected ? '갈 칸을 누르세요' : '내 말을 누르고, 갈 칸을 누르세요';
    }
    requestAnimationFrame(tick);
  })();

  if (params.has('debug')) {
    window.__debug = {
      state: () => session?.state,
      mySide: () => session?.mySide,
      session: () => session,
      now,
      legal: () => stage.st.legal,
      cooling: () => [...stage.st.cool].filter(([, c]) => c.until > now()).map(([id]) => id),
      hint: () => $('#hint').textContent,
      clientOf(x, y) {
        const { px, py } = stage.toPixel(x, y);
        const r = $('#stage').getBoundingClientRect();
        return { x: r.left + (px / STAGE_W) * r.width, y: r.top + (py / STAGE_H) * r.height };
      },
    };
  }
}
