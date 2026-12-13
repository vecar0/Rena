// 화면 DOM: 화면 전환, 알림, 대국자 띠, 결과.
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

export function renderBar(bar, { side, name, captured }) {
  const seal = bar.querySelector('.seal');
  seal.className = `seal ${side}`;
  seal.textContent = SIDE_NAME[side];
  bar.querySelector('.nm').textContent = name;
  bar.querySelector('.cap').textContent = `잡은 말 ${captured}`;
}

export const clock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function renderResult(result, mySide, stats) {
  const won = result.winner === mySide;
  const title = $('#result .result-title');
  title.textContent = result.winner == null ? '무승부' : won ? '승리' : '패배';
  title.classList.toggle('lose', result.winner != null && !won);
  const why = {
    king: won ? '상대 궁을 잡았어요' : '궁을 잃었어요',
    time: result.winner == null ? '시간이 다 됐고, 남은 말 점수가 같아요' : `시간이 다 돼서 남은 말 점수로 ${won ? '이겼어요' : '졌어요'}`,
    resign: won ? '상대가 기권했어요' : '기권했어요',
    disconnect: '상대 연결이 끊겼어요',
  }[result.reason] ?? '';
  $('#result .result-why').textContent = why;
  $('#result .result-stats').innerHTML =
    `<dt>잡은 말</dt><dd>${stats.captured}</dd><dt>잃은 말</dt><dd>${stats.lost}</dd><dt>걸린 시간</dt><dd>${clock(stats.ms)}</dd>`;
  const re = $('#btn-rematch');
  re.disabled = result.reason === 'disconnect';
  re.textContent = '재대결';
  $('#result').hidden = false;
}
