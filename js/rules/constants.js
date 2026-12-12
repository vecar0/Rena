export const COLS = 9, ROWS = 10;
export const SCORE = { cha: 13, po: 7, ma: 5, sang: 3, sa: 3, jol: 2, king: 100 };
export const GI = { start: 3, income: 1, capture: 2, max: 10, betMax: 3, read: 4, readInsight: 3 };
export const TURN_LIMIT_MS = 15000, DRAFT_PICK_MS = 15000, MAX_TURNS = 80, IDLE_LOSS = 3, GRACE_MS = 30000;
export const KIND_NAME = { king: '궁', cha: '차', po: '포', ma: '마', sang: '상', sa: '사', jol: '졸' };
export const TERRAIN_NAME = { rock: '바위', swamp: '늪', spring: '기세 샘' };

// spec 3.6
export const TRAITS = {
  gwantong:  { name: '관통', glyph: '貫', kind: 'cha',  cost: 2, passive: false, desc: '이번 이동에서 경로 위의 말 하나를 뚫고 지나간다' },
  jilju:     { name: '질주', glyph: '疾', kind: 'cha',  cost: 0, passive: true,  desc: '차가 충돌하면 공격 기세 +1로 친다' },
  pogyeok:   { name: '포격', glyph: '砲', kind: 'po',   cost: 3, passive: false, desc: '움직이지 않고, 포가 잡을 수 있는 상대 말 하나를 제거한다' },
  yeonhwan:  { name: '연환', glyph: '連', kind: 'po',   cost: 0, passive: true,  desc: '포가 포를 받침으로 넘거나 잡을 수 있다' },
  doyak:     { name: '도약', glyph: '躍', kind: 'ma',   cost: 1, passive: false, desc: '이번 이동에서 멱을 무시한다' },
  idan:      { name: '이단', glyph: '二', kind: 'ma',   cost: 3, passive: false, desc: '마 이동을 두 번 연속으로 한다 (최종 칸만 도착)' },
  dolgyeok:  { name: '돌격', glyph: '突', kind: 'sang', cost: 0, passive: true,  desc: '상으로 잡으면 기세 +2를 추가로 얻는다' },
  howi:      { name: '호위', glyph: '護', kind: 'sa',   cost: 0, passive: true,  desc: '궁 바로 옆 칸의 사는 수비 기세 +1로 친다' },
  gyeolsok:  { name: '결속', glyph: '結', kind: 'jol',  cost: 0, passive: true,  desc: '좌우에 내 졸이 붙은 졸은 수비 기세 +1로 친다' },
  seunggeup: { name: '승급', glyph: '昇', kind: 'jol',  cost: 0, passive: true,  desc: '상대 진영 맨 끝 줄에 닿으면 차가 된다' },
  talchul:   { name: '탈출', glyph: '脫', kind: 'king', cost: 3, passive: false, desc: '이번 이동에서 궁성 밖 1칸까지 나갈 수 있다' },
  tongchal:  { name: '통찰', glyph: '察', kind: 'any',  cost: 0, passive: true,  desc: '"다 읽었다!" 비용이 4에서 3으로 줄어든다' },
};
export const TRAIT_IDS = Object.keys(TRAITS);
