// 화면 DOM: 화면 전환, 기세 칸, 특성 표, 드래프트 카드, 결과, 알림.
import { TRAITS, GI, KIND_NAME } from '../rules/constants.js';

export const $ = (s) => document.querySelector(s);
const SIDE_NAME = { han: '한', cho: '초' };

export function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  $('#result').hidden = true;
}

let toastTimer = 0;
export function toast(text, ms = 3000) {
  const t = $('#toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}
export const hideToast = () => { $('#toast').hidden = true; };

// 기세 칸 10개: 가진 만큼 놋쇠, 이번 턴에 걸 만큼은 붉게 깜빡인다.
export function renderGi(el, gi, spend = 0) {
  let h = '';
  for (let i = 0; i < GI.max; i++) h += `<i class="${i < gi - spend ? 'on' : i < gi ? 'spend' : ''}"></i>`;
  el.innerHTML = h + `<b>${gi}</b>`;
}

export function renderBar(bar, { side, name, gi, spend = 0, traits }) {
  const seal = bar.querySelector('.seal');
  seal.className = `seal ${side}`;
  seal.textContent = SIDE_NAME[side];
  bar.querySelector('.nm').textContent = name;
  renderGi(bar.querySelector('.gi'), gi, spend);
  bar.querySelector('.traits').innerHTML = traits.map((t) => `<i title="${TRAITS[t].desc}">${TRAITS[t].glyph} ${TRAITS[t].name}</i>`).join('');
}

// 드래프트: 처음 공개된 6장을 그대로 두고, 가져간 카드에 표시한다.
export function renderDraft(state, mySide, offer, onPick) {
  const wrap = $('#draft-cards');
  const opp = mySide === 'han' ? 'cho' : 'han';
  const myTurn = state.phase === 'draft' && state.draft.order[state.draft.index] === mySide;
  $('#draft').classList.toggle('side-cho', mySide === 'cho');
  wrap.innerHTML = '';
  for (const id of offer) {
    const t = TRAITS[id];
    const owner = state.players[mySide].traits.includes(id) ? 'mine' : state.players[opp].traits.includes(id) ? 'theirs' : '';
    const b = document.createElement('button');
    b.className = `card ${owner}`;
    if (owner) b.dataset.owner = owner === 'mine' ? '내 것' : '상대';
    else b.dataset.trait = id;
    b.disabled = !!owner || !myTurn;
    const target = t.kind === 'any' ? '모든 말' : KIND_NAME[t.kind];
    const cost = t.passive ? '늘 켜짐' : `발동 기세 ${t.cost}`;
    b.innerHTML = `<span class="g">${t.glyph}</span><span class="n">${t.name}</span><span class="m">${target} · ${cost}</span><span class="d">${t.desc}</span>`;
    b.addEventListener('click', () => onPick(id));
    wrap.append(b);
  }
  const left = state.draft.order.length - state.draft.index;
  $('#draft-hint').textContent = state.phase !== 'draft' ? '' : myTurn ? `특성을 하나 고르세요 (남은 선택 ${left})` : '상대가 고르는 중…';
}

const REASON = {
  king: '궁을 잡았어요', points: '80턴이 지나 남은 말 점수로 가렸어요', idle: '3턴 연속 아무것도 두지 않았어요',
  resign: '기권했어요', disconnect: '상대 연결이 끊겼어요', cheat: '부정 수가 감지되어 판이 무효가 됐어요', draw: '점수가 같아요',
  desync: '두 화면의 판이 달라져서 판을 멈췄어요',
};

export function renderResult(state, mySide, stats) {
  const r = state.result;
  const title = $('#result .result-title');
  const won = r.winner === mySide;
  title.textContent = r.winner == null ? '무승부' : won ? '승리' : '패배';
  title.classList.toggle('lose', r.winner != null && !won);
  let why = REASON[r.reason] ?? '';
  if (r.reason === 'resign') why = won ? '상대가 기권했어요' : '기권했어요';
  if (r.reason === 'idle') why = won ? '상대가 3턴 연속 두지 않았어요' : '3턴 연속 아무것도 두지 않았어요';
  if (r.reason === 'king') why = won ? '상대 궁을 잡았어요' : '궁을 잃었어요';
  $('#result .result-why').textContent = why;
  $('#result .result-stats').innerHTML =
    `<dt>잡은 말</dt><dd>${stats.captured}</dd><dt>잃은 말</dt><dd>${stats.lost}</dd>` +
    `<dt>"다 읽었다!" 성공</dt><dd>${stats.reads}</dd><dt>둔 턴</dt><dd>${state.turn}</dd>`;
  const re = $('#btn-rematch');
  re.disabled = r.reason === 'cheat' || r.reason === 'disconnect';
  re.textContent = '재대결';
  $('#result').hidden = false;
}
