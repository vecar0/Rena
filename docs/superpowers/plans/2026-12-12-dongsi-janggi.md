# 동시 장기 — 기세 대결 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 장기판 위에서 두 사람이 동시에 수와 기세를 몰래 정하고 함께 공개하는 1:1 실시간 도트 웹게임을 만든다. 친구 대전(PeerJS)과 CPU 연습 모드를 둔다.

**Architecture:**
- 규칙은 DOM이 없는 순수 ES 모듈(`js/rules/`)이고 결정론적이다. 같은 시드와 같은 수를 넣으면 양쪽 브라우저가 같은 결과를 계산한다.
- 네트워크는 "봉인 후 공개" 프로토콜을 주고받는 `Session` 하나로 처리한다. 연결 수단(Transport)만 PeerJS와 로컬 루프백(CPU, 테스트) 중에서 바꿔 끼운다.
- 화면은 저해상도 캔버스 한 장에 도트로 그리고 정수배로 확대한다. 판정이 돌려준 이벤트 목록을 연출 플레이어가 순서대로 재생한다.

**Tech Stack:**
- 바닐라 JS ES 모듈, 빌드 도구 없음
- 테스트: Node 22 내장 `node --test`, 브라우저 테스트: Playwright(설치되어 있음)
- `peerjs@1.5.4`(vendor), pixelfx 0.3.1(MIT, vendor), Galmuri 2.40.3 폰트(jsDelivr)

**Spec:** `docs/superpowers/specs/2026-12-12-dongsi-janggi-design.md` — 규칙 숫자는 이 문서를 그대로 따른다. 계획과 스펙이 다르면 스펙이 우선이다.

## Global Constraints

- 판 9×10 (교차점 좌표 `x 0..8`, `y 0..9`). 초는 위쪽(y 0~3), 한은 아래쪽(y 6~9). 궁성은 `x 3..5`이고, 초는 `y 0..2`, 한은 `y 7..9`다.
- 시작 배치: 뒷줄 왼쪽부터 `차 마 상 사 · 사 상 마 차`. 궁은 초 `(4,1)`, 한 `(4,8)`. 포는 초 `(1,2),(7,2)`, 한 `(1,7),(7,7)`. 졸은 초 `y=3`, 한 `y=6`의 `x=0,2,4,6,8`.
- 점수: 차 13, 포 7, 마 5, 상 3, 사 3, 졸 2. 충돌 판정에서 궁은 100.
- 기세: 시작 3, 공개 후 매 턴 +1, 잡으면 +2, 최대 10. 공격·수비는 각각 0~3. "다 읽었다!"는 4(통찰이면 3). 건 기세는 결과와 상관없이 소모한다.
- 턴 제한 15초, 드래프트 한 장에 15초, 80턴이 지나면 점수 합으로 판정, 3턴 연속 빈 시간초과면 기권패, 연결이 끊기면 30초 유예.
- 드래프트: 특성 12종 중 6장 공개, 순서 A B B A, 각자 2장.
- 지형: 바위 2쌍, 늪 1쌍, 기세 샘 1쌍. 판 중심 기준 점대칭이고, y 3~6의 빈칸에만 놓인다.
- 비용 $0. 외부 이미지와 유료 API는 쓰지 않는다. 그림은 코드와 pixelfx로만 만든다.
- 그림체는 전부 도트다. 캔버스는 `image-rendering: pixelated`로 정수배 확대한다. UI 글꼴은 Galmuri다.
- 사용자에게 보이는 문구는 전부 한국어다.
- 390px 폭에서 가로 스크롤이 생기지 않아야 한다. `prefers-reduced-motion`에서는 흔들림과 슬로모션을 끈다.
- 코드, 문서, 커밋에는 기존 작품(포켓몬 등)의 이름이나 캐릭터를 쓰지 않는다.

## Review Focus

1. **동시에 같은 말을 서로 노리는 꼬인 상황**: A가 B를 잡으러 가고, B는 A를 수비 대상으로 고른 상대 말을 잡으러 가는 식의 상황이다. 판정 순서 1→2→3이 매번 같은 결과를 내야 하고, 같은 말이 두 번 잡히면 안 된다. → Task 3 테스트 `no double capture when both moves target each other's origin`
2. **시간이 끝날 때 반쯤 고른 수**: 말만 고르고 도착 칸은 안 고른 상태라면 그 수는 쉬기로 처리한다. 걸어 둔 기세는 가진 것 이하로 잘라 그대로 낸다. → Task 5 테스트 `timeout with partial order submits sanitized order`
3. **봉인 공개가 어긋난 경우**: 해시가 다르거나, 턴 번호가 다르거나, 공개가 늦게 오면 화면이 멈추지 않고 "부정 수 감지" 또는 재동기화 오류를 띄워야 한다. → Task 7 테스트 `mismatched reveal ends match with cheat-detected`
4. **재대결 직후 이전 판의 메시지가 늦게 도착**: 판마다 `matchId`를 붙여서 이전 판 메시지는 버린다. → Task 7 테스트 `stale messages from previous match are ignored`
5. **휴대폰 세로 화면과 터치**: 390×844에서 판의 모든 교차점을 누를 수 있어야 하고(터치 영역 ≥ 28px), 기세 버튼과 확정 버튼이 화면 밖으로 나가면 안 된다. → Task 12 Playwright 테스트 `mobile 390 layout fits and is tappable`

---

## File Structure

| 파일 | 책임 |
|---|---|
| `package.json` | `"type": "module"`, `"test": "node --test test/"` |
| `js/rules/constants.js` | 판 크기, 궁성, 점수, 기세 숫자, 특성 정의 표, 지형 종류 |
| `js/rules/rng.js` | 문자열 시드를 해시해서 mulberry32 난수 생성 |
| `js/rules/board.js` | 초기 배치, 칸 조회, 궁성 판정 |
| `js/rules/moves.js` | 말별 합법 이동(특성과 지형 반영) |
| `js/rules/setup.js` | `createMatch(seed)`: 진영, 지형, 드래프트 카드 |
| `js/rules/resolve.js` | `resolveTurn`: 판정 순서 1~5 |
| `js/rules/match.js` | 단계 진행(드래프트 → 대국 → 종료), 수 검증과 정리, 시간초과, 해시 |
| `js/ai.js` | CPU의 드래프트와 수 결정 |
| `js/net/transport.js` | `LoopbackTransport`, `PeerTransport` |
| `js/net/session.js` | 봉인 후 공개 프로토콜, 판 진행, 재대결, 끊김 처리 |
| `js/view/sprites.js` | 판, 말, 한자 비트맵, 지형 도트 그림 |
| `js/view/stage.js` | 캔버스 확대, 좌표 변환, 그리기 루프, 화면 흔들림 |
| `js/view/fx.js` | pixelfx 래퍼, 컷인, 기세 오라, 효과음 |
| `js/view/player.js` | 이벤트 목록 재생(연출 순서) |
| `js/view/screens.js` | 로비, 대기실, 드래프트, 대국 HUD, 결과 DOM |
| `js/main.js` | 진입점, 화면 전환, 세션 연결 |
| `index.html`, `css/style.css` | 뼈대와 스타일 (기존 `index.html`은 교체) |
| `vendor/peerjs.min.js`, `vendor/pixelfx/` | 외부 라이브러리 사본 (pixelfx는 LICENSE와 NOTICE 포함) |
| `test/*.test.js` | Node 테스트 |
| `e2e/*.mjs` | Playwright 스크립트 |

## 공통 자료형 (모든 Task가 이 이름을 쓴다)

```js
// Side = 'han' | 'cho'
// Kind = 'king'|'cha'|'po'|'ma'|'sang'|'sa'|'jol'
// Piece = { id: string, side: Side, kind: Kind, x: number, y: number,
//           stuck: number /*늪: 남은 묶임 턴*/, outside: boolean /*탈출로 궁성 밖*/ }
// Terrain = { x, y, type: 'rock'|'swamp'|'spring' }
// PlayerState = { side, gi: number, traits: string[], idleStreak: number }
// MatchState = { matchId, seed, turn: number, phase: 'draft'|'play'|'over',
//   pieces: Piece[], terrain: Terrain[], players: { han: PlayerState, cho: PlayerState },
//   draft: { offer: string[], order: Side[], index: number },
//   result: null | { winner: Side|null, reason: 'king'|'points'|'idle'|'resign'|'disconnect'|'cheat'|'draw' } }
// Order = { move: { pieceId, to: {x,y}, trait: boolean } | null,
//           atk: 0..3, def: { pieceId, gi: 0..3 } | null,
//           read: { pieceId, to: {x,y} } | null, timedOut?: boolean }
// Event = { type, ...data }   // 목록은 Task 3
```

- 말 id 형식은 `${side}-${kind}-${n}`이다(예: `han-cha-0`). 승급한 졸은 id를 유지하고 `kind`만 `'cha'`로 바뀐다.
- 특성 id: `gwantong, jilju, pogyeok, yeonhwan, doyak, idan, dolgyeok, howi, gyeolsok, seunggeup, talchul, tongchal`

---

### Task 1: 규칙 기반 — 상수, 난수, 판, 말 이동

**Files:**
- Create: `package.json`, `js/rules/constants.js`, `js/rules/rng.js`, `js/rules/board.js`, `js/rules/moves.js`
- Test: `test/moves.test.js`, `test/rng.test.js`

**Interfaces:**
- Produces:
  - `TRAITS: Record<id, { name: string, kind: Kind|'any', cost: number|0, passive: boolean, desc: string }>`(한국어 이름과 설명은 스펙 3.6 표 그대로), `SCORE`, `GI = { start:3, income:1, capture:2, max:10, betMax:3, read:4, readInsight:3 }`, `TURN_LIMIT_MS=15000`, `DRAFT_PICK_MS=15000`, `MAX_TURNS=80`, `IDLE_LOSS=3`, `GRACE_MS=30000`
  - `makeRng(seed: string) → () => number` (0 이상 1 미만)
  - `initialPieces() → Piece[]`, `pieceAt(pieces, x, y) → Piece|undefined`, `inPalace(side, x, y) → boolean`, `terrainAt(terrain, x, y) → Terrain|undefined`
  - `legalMoves(state: MatchState, pieceId, { trait=false } = {}) → {x,y}[]`

- [ ] **Step 1: 실패하는 테스트 작성** (`test/moves.test.js`, 테스트마다 판을 직접 꾸린다)
  - `initial setup has 16 pieces per side at spec squares`: 한 궁 `(4,8)`, 초 포 `(1,2)`, 한 졸 5개가 y=6.
  - `cha slides until blocked and can capture enemy`: 빈 줄에서 끝까지 가고, 적 말 칸은 포함하고, 아군 말 칸은 제외한다.
  - `cha moves diagonally inside palace`: `(3,7)`의 차가 `(4,8)`이 비어 있으면 `(5,9)`까지 간다.
  - `po needs exactly one screen and cannot jump or capture po`
  - `ma blocked by leg (myeok)`: `(4,5)`에 말이 있으면 `(4,4)`의 마는 `(3,6)`, `(5,6)`으로 못 간다.
  - `sang blocked on either path square`
  - `sa and king stay in palace along lines`
  - `jol moves forward or sideways, never back; diagonal-forward in enemy palace`
  - `rock blocks entry and sliding but serves as po screen`
  - `swamp-stuck piece has no legal moves`: `stuck>0`이면 `[]`.
- [ ] **Step 2: 실행해서 실패 확인** — Run: `npm test` / Expected: 모듈이 없어서 FAIL
- [ ] **Step 3: 구현** — 상수, `makeRng`(FNV-1a 32비트 해시 → mulberry32), `board.js`, `moves.js`. 특성 반영은 Task 4에서 하므로 여기서는 `trait` 인자를 받기만 하고 무시한다.
- [ ] **Step 4: 테스트 통과 확인** — `test/rng.test.js`: 같은 시드는 같은 수열, 다른 시드는 다른 수열. Run: `npm test` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "Add janggi board and piece movement rules"`

### Task 2: 판 만들기 — 지형과 드래프트 카드

**Files:**
- Create: `js/rules/setup.js`
- Test: `test/setup.test.js`

**Interfaces:**
- Consumes: `makeRng`, `initialPieces`, `TRAITS`
- Produces: `createMatch(seed: string, matchId: string) → MatchState` (phase `'draft'`, 양쪽 gi 3, traits [], turn 1). 진영 배정은 `'host'`/`'guest'`에 대해 시드로 정하고 `assignSides(seed) → { host: Side, guest: Side }`로 내보낸다. 드래프트 A 역시 시드로 정한다: `draft.order = [A, B, B, A]`.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `same seed gives identical match`: `createMatch('s1','m')`를 두 번 하면 깊은 비교로 같다.
  - `terrain counts and point symmetry`: rock 4, swamp 2, spring 2. 모든 지형 `(x,y)`마다 `(8-x, 9-y)`에 같은 종류가 있다.
  - `terrain only on empty squares in rows 3..6`: 초기 말과 겹치지 않는다.
  - `draft offers 6 distinct traits with order A,B,B,A`
- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: 구현** — 후보 칸은 y 3~4의 빈칸이다. 하나를 뽑고 짝은 `(8-x, 9-y)`로 정한다. 쌍끼리 겹치면 다시 뽑는다. 드래프트 카드는 rng로 섞어서 앞의 6장을 쓴다.
- [ ] **Step 4: 통과 확인** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "Add seeded match setup with terrain and draft"`

### Task 3: 턴 판정 — 기세, 충돌, 수비, "다 읽었다!", 승패

**Files:**
- Create: `js/rules/resolve.js`
- Test: `test/resolve.test.js`

**Interfaces:**
- Consumes: `legalMoves`, `SCORE`, `GI`, `MAX_TURNS`
- Produces: `resolveTurn(state: MatchState, orders: { han: Order, cho: Order }) → { state: MatchState, events: Event[] }`. 입력 state는 바꾸지 않고 복사해서 쓴다. orders는 Task 5의 `sanitizeOrder`를 거친 합법 수라고 가정한다.
- 이벤트 종류(이 이름과 필드는 Task 9가 그대로 쓴다):
  - `reveal {orders}`, `read {by, hit: boolean, pieceId, to}`, `spend {side, amount}`
  - `move {pieceId, from, to}`, `whiff {pieceId, to}`
  - `clash {a, b, atkA, atkB, winner: pieceId|null}`, `blocked {pieceId, targetId, atk, def}`, `capture {pieceId, by}`
  - `bombard {pieceId, targetId}`, `promote {pieceId}`, `stuck {pieceId}`, `spring {side, x, y}`, `income {side, amount}`
  - `janggun {side /*위협받는 쪽*/}`, `end {winner, reason}`

- [ ] **Step 1: 실패하는 테스트 작성** (작은 판을 직접 꾸리고 특성은 없다)
  - `bets are spent even without contact`: 공격 2 + 수비 1을 걸고 아무 일도 없으면 gi는 `3 - 3 + 1 = 1`.
  - `same-square clash: higher atk wins, winner +2 gi`
  - `clash tie on atk falls to score, then both removed on equal score`: 졸 대 졸이 0 대 0이면 둘 다 사라진다.
  - `swap clash is detected`: A가 B 칸으로, B가 A 칸으로 가면 `clash`가 난다.
  - `capture stationary piece when atk >= def`: 0 대 0이면 잡는다.
  - `blocked when def > atk and attacker returns to origin`
  - `moving into a vacated square is a whiff, no capture`
  - `read hit cancels opponent move and refunds`: 성공한 쪽 gi는 `start - 4 + 4 + 1`, 상대 말은 제자리이고 상대 공격 기세는 소모된다.
  - `read miss costs 4`
  - `no double capture when both moves target each other's origin` (Review Focus 1)
  - `income +1 after resolution and cap at 10`
  - `entering swamp sets stuck so piece cannot move next turn`
  - `piece on spring at end of turn gives +1 gi to its side`
  - `king capture ends game; both kings captured same turn is draw`
  - `turn 80 ends by score sum, equal is draw`
  - `janggun event when a legal enemy move reaches the king after resolution`
- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: 구현** — 스펙 3.4의 순서 1~5를 그대로 따른다. 충돌 판정에 쓰는 공격 기세는 Task 4가 제공할 훅 `effectiveAtk(state, piece, order)`, `effectiveDef(state, piece, gi)`로 계산한다. 지금은 원래 값을 그대로 돌려주는 기본 구현을 `resolve.js` 안에 둔다.
- [ ] **Step 4: 통과 확인** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "Add simultaneous turn resolution with gi bets"`

### Task 4: 특성 12종

**Files:**
- Create: `js/rules/traits.js`
- Modify: `js/rules/moves.js`, `js/rules/resolve.js`
- Test: `test/traits.test.js`

**Interfaces:**
- Consumes: `TRAITS`, `resolveTurn`의 훅 지점
- Produces:
  - `hasTrait(state, side, id) → boolean`
  - `traitCost(state, side, order) → number` (발동형 특성 비용. 발동이 불가능하면 0)
  - `effectiveAtk(state, piece, order) → number`, `effectiveDef(state, piece, gi) → number`

- [ ] **Step 1: 실패하는 테스트 작성** — 특성마다 테스트 1개 이상, 스펙 3.6의 효과를 그대로 검사한다.
  - `gwantong lets cha pass one piece`
  - `jilju adds +1 atk in cha clash`
  - `pogyeok removes target without moving, respects def`
  - `yeonhwan lets po jump and capture po`
  - `doyak ignores myeok`
  - `idan moves ma twice, final square only`
  - `dolgyeok +2 extra gi on sang capture`
  - `howi +1 def for sa adjacent to king`
  - `gyeolsok +1 def with side-adjacent jol`
  - `seunggeup turns jol to cha on far rank`
  - `talchul lets king step 1 outside palace, then only toward palace`
  - `tongchal makes read cost 3`
  - `trait cost is spent and counts toward gi limit`
- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: 구현** — `legalMoves`에서 `trait: true`이면 관통, 연환(상시), 도약, 이단, 탈출을 반영한다. 포격은 이동이 아니라 `move.to`를 대상 칸으로 쓰고 말은 제자리에 둔다. 승급과 돌격은 resolve 단계에서 처리한다.
- [ ] **Step 4: 통과 확인** — Run: `npm test` / Expected: 전체 PASS (Task 3 테스트 포함)
- [ ] **Step 5: 커밋** — `git commit -m "Add 12 piece traits"`

### Task 5: 판 진행 — 드래프트, 수 검증, 시간초과, 상태 해시

**Files:**
- Create: `js/rules/match.js`
- Test: `test/match.test.js`

**Interfaces:**
- Consumes: `createMatch`, `resolveTurn`, `legalMoves`, `traitCost`
- Produces:
  - `applyDraftPick(state, side, traitId) → MatchState` (차례가 아니거나 없는 카드면 throw. 4픽이 끝나면 phase `'play'`)
  - `autoDraftPick(state, rng) → traitId`
  - `sanitizeOrder(state, side, order) → Order`: 불법 수는 null로, 기세는 0~3으로 자르고, 총합이 gi를 넘으면 read → trait → def → atk 순서로 0으로 만든다
  - `isEmptyOrder(order) → boolean`
  - `playTurn(state, orders) → { state, events }`: 정리 → idleStreak 갱신(시간초과이면서 빈 수면 +1, 아니면 0. 3이면 기권패) → `resolveTurn`
  - `stateHash(state) → string`: 정렬된 JSON의 FNV-1a 해시
  - `resign(state, side) → MatchState`

- [ ] **Step 1: 실패하는 테스트 작성**
  - `draft follows A,B,B,A and moves to play`
  - `illegal draft pick throws`
  - `sanitizeOrder drops illegal move and clamps bets to gi`
  - `timeout with partial order submits sanitized order` (Review Focus 2: `move.to`가 없으면 move를 null로 하고, 기세는 유지하되 gi 이하로 자른다)
  - `three idle timeouts in a row lose by idle`
  - `stateHash equal for equal states, differs after a move`
- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "Add match flow, order sanitizing and state hash"`

### Task 6: CPU AI와 headless 시뮬레이션

**Files:**
- Create: `js/ai.js`
- Test: `test/sim.test.js`

**Interfaces:**
- Consumes: `legalMoves`, `sanitizeOrder`, `playTurn`, `createMatch`, `applyDraftPick`
- Produces:
  - `aiDraftPick(state, side, rng) → traitId`
  - `aiOrder(state, side, rng) → Order`
  - 점수 규칙(스펙 5의 [내 결정]): 잡을 수 있는 수를 우선하고, 상대 합법 수가 닿는 내 말 중 점수가 가장 높은 말에 수비 1~2, 20% 확률로 허세 공격 기세, 궁이 위협받으면 피하는 수를 최우선, "다 읽었다!"는 상대 합법 수가 1~2개뿐일 때만 쓴다

- [ ] **Step 1: 실패하는 테스트 작성**
  - `aiOrder is always legal after sanitize` (시드 20개, 매 턴 `sanitizeOrder(aiOrder) ≡ aiOrder`)
  - `50 AI vs AI matches finish without throwing within MAX_TURNS`: 결과 phase가 `'over'`이고, 이유 분포를 로그로 남긴다
  - `ai takes a free capture when available`
- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** — Run: `npm test` / Expected: PASS, 50판 3초 이내
- [ ] **Step 5: 커밋** — `git commit -m "Add CPU AI and headless 50-match simulation"`

### Task 7: 네트워크 — Transport와 봉인 후 공개 Session

**Files:**
- Create: `js/net/transport.js`, `js/net/session.js`, `vendor/peerjs.min.js` (`https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js`를 받아 둔다)
- Test: `test/session.test.js`

**Interfaces:**
- Consumes: `createMatch`, `applyDraftPick`, `playTurn`, `stateHash`, `sanitizeOrder`, `resign`, `aiDraftPick`, `aiOrder`
- Produces:
  - Transport 공통 형태: `{ send(msg: object): void, onMessage(fn), onClose(fn), close() }`
  - `createLoopbackPair() → [Transport, Transport]` (메시지는 `structuredClone`해서 microtask로 전달)
  - `hostRoom(code: string) → Promise<{ transport, peer }>`, `joinRoom(code) → Promise<{ transport, peer }>`. PeerJS ID는 `'dsjg-v1-' + code`. 에러 시 reject하고 `err.kind`는 `'taken' | 'not-found' | 'network'`
  - `makeRoomCode(rng=Math.random) → string` (5자리. `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`에서 고름)
  - `class Session { constructor({ transport, role: 'host'|'guest', name }) ; start() ; pickDraft(traitId) ; setOrder(order) ; lockIn() ; resign() ; requestRematch() ; on(event, fn) }`
  - Session 이벤트: `'match' (state, mySide)`, `'draft' (state)`, `'opponent-locked'`, `'turn' ({ events, state })`, `'over' (state)`, `'rematch-requested'`, `'error' ({ kind: 'cheat'|'desync'|'disconnect', message })`, `'reconnecting' (msLeft)`
  - `connectCpu(name) → Session`: 루프백 한쪽에 AI 세션을 붙인다(AI는 0.6~1.2초 뒤 확정)
- 메시지 프로토콜 (모든 메시지에 `matchId` 포함, 시드 교환 단계는 `matchId: 'pending'`):
  1. `hello {name, ver:1}`
  2. `seed-commit {hash}` → `seed-reveal {salt}` → 시드 = `sha256(hostSalt + guestSalt)`, matchId = 시드 앞 8자
  3. `draft-pick {index, traitId}` (드래프트는 공개 정보라 봉인하지 않는다)
  4. `commit {turn, hash}` (`hash = sha256(JSON(order) + salt)`) → 둘 다 받으면 `reveal {turn, order, salt}`
  5. 양쪽이 `playTurn` 후 `sync {turn, hash: stateHash}`. 다르면 `'error' desync`
  6. `resign {}`, `rematch {}` (둘 다 보내면 새 salt로 2단계부터)
- 시간은 각자 로컬 타이머로 잰다. 15초가 지나면 현재 order에 `timedOut: true`를 붙여 자동 commit한다. 드래프트도 15초가 지나면 차례인 쪽이 `autoDraftPick(state, makeRng(seed + ':draft:' + index))`로 자동 선택해서 보낸다.
- 스펙 5장의 "방장이 판정하고 결과 해시를 보낸다"는, 양쪽이 같은 결정론적 함수로 계산하고 `sync` 해시를 서로 대조하는 방식으로 구현한다. 무작위 요소는 이미 공동 시드에서만 나오므로 방장 판정과 결과가 같고, 방장에게 숨은 권한이 없다.
- 끊기면 `'reconnecting'`을 1초마다 알린다. guest는 다시 `joinRoom`을 시도하고 host는 기다린다. 30초가 지나면 남은 쪽의 승리(`reason 'disconnect'`)로 끝낸다.

- [ ] **Step 1: 실패하는 테스트 작성** (루프백 쌍과 Node `crypto.subtle` 사용)
  - `both sessions reach the same match and side split`
  - `draft then turns progress and states stay in sync for 10 turns` (양쪽 모두 `aiOrder` 사용)
  - `opponent order is not readable before both commits`: guest가 commit한 직후 host가 받은 메시지 어디에도 order 원문이 없다
  - `mismatched reveal ends match with cheat-detected` (Review Focus 3: reveal 원문을 조작해서 보내면 `'error' cheat`)
  - `stale messages from previous match are ignored` (Review Focus 4)
  - `rematch starts a fresh match with new seed`
  - `disconnect past grace awards win to remaining side` (가짜 타이머 주입: `Session`이 `{ now, setTimeout }`을 옵션으로 받는다)
- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: 구현** — `PeerTransport`는 Node 테스트에서 import하지 않도록 `transport.js` 안에서 `window.Peer`를 지연 참조한다.
- [ ] **Step 4: 통과 확인** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "Add commit-reveal session over loopback and PeerJS"`

### Task 8: 도트 그림 — 판, 말, 한자, 지형 + pixelfx 반입

**Files:**
- Create: `js/view/sprites.js`, `vendor/pixelfx/` (pixelfx 체크아웃의 `src/core/`, 아래 이펙트 파일, `LICENSE`, `NOTICE.md`)
- Create: `e2e/sprites-sheet.mjs` (스프라이트 시트 PNG를 스크래치 폴더에 렌더)

**Interfaces:**
- Produces:
  - `CELL = 16`, `BOARD_W = 8*CELL + 32`, `BOARD_H = 9*CELL + 32` (여백 16)
  - `drawBoard(ctx, terrain, t)`: 나무색 판, 먹선, 궁성 대각선, 강 글씨 "楚河 漢界" 대신 물결 도트. 늪과 샘은 `t`(초)로 애니메이션
  - `drawPiece(ctx, piece, px, py, { selected, ghost, flash })`: 지름 14px 원형 말. 한은 빨강, 초는 파랑, 한자는 10×10 비트맵
  - `HANJA: Record<'cha'|'po'|'ma'|'sang'|'sa'|'jol_han'|'jol_cho'|'king_han'|'king_cho', string[]>` (10줄 문자열, `#`=먹)
  - `toPixel(x, y, flipped) → {px, py}` (내 진영이 초면 판을 뒤집어 그린다)
- 반입할 pixelfx 이펙트(렌더해서 확인한 뒤 확정): `explosions/cartoon-pow`, `impacts/ground-slam`, `impacts/shield-block`, `arcane/time-stop`, `ice/ice-shatter`, `holy/smite`, `explosions/firework-burst`, `transitions/burn-away`, `lightning/charge-up`, `arcane/rune-circle`

- [ ] **Step 1:** pixelfx 체크아웃에서 후보 10종을 `node tools/render.mjs <id>`로 렌더하고 contact sheet를 눈으로 확인한다. 화면 크기(최대 240px 폭)에 비해 너무 크거나 장기와 안 맞는 것은 같은 계열의 다른 이펙트로 바꾸고, 최종 목록을 `vendor/pixelfx/README.md`에 적는다.
- [ ] **Step 2:** 이펙트 파일이 import하는 `src/core` 경로가 vendor 위치에서 풀리는지 확인한다. Run: `node -e "import('./vendor/pixelfx/fx/explosions/cartoon-pow.js').then(m=>console.log(Object.keys(m)))"` / Expected: `meta`, 그리기 함수 등 export 이름 출력
- [ ] **Step 3:** `sprites.js` 구현
- [ ] **Step 4:** `node e2e/sprites-sheet.mjs`로 판 전체 + 말 18종(한·초 × 9) + 지형 3종을 PNG로 렌더하고 확인한다. 기준: 한자를 읽을 수 있어야 하고(4배 확대에서 차/포/마/상/사/졸/궁 구분), 한과 초 색이 확실히 구분되어야 한다.
- [ ] **Step 5: 커밋** — `git commit -m "Add pixel sprites and vendor pixelfx effects"`

### Task 9: 무대, 입력, 연출 플레이어

**Files:**
- Create: `js/view/stage.js`, `js/view/fx.js`, `js/view/player.js`

**Interfaces:**
- Consumes: sprites(Task 8), Event 목록(Task 3), pixelfx(`createFrame, clearFrame, createFx, composite`)
- Produces:
  - `createStage(canvas, { onPick(x, y) }) → { setState(state, mySide), setPlan(order), setLegal(squares), setAura(pieceId, level), shake(power, ms), render loop }`. 내부 해상도는 `STAGE_W=240, STAGE_H=256`이고, 판은 가운데에 놓고 남는 곳은 컷인과 이펙트 영역이다. 확대 배율은 `floor(min(availW/240, availH/256))`이고 최소 1이다. 좌표 변환은 확대 배율을 반영한다.
  - `createFx(stage) → { play(id, x, y, opts) → Promise, cutin({ kind: 'clash'|'read'|'janggun'|'win', left, right, text }) → Promise, sfx(name) }`. sfx 이름: `lock, reveal, clash, capture, block, read, janggun, tick, heart, win, lose`
  - `playEvents(events, ctx: { stage, fx, mySide, reducedMotion }) → Promise<void>`: 스펙 4.3 표의 순서대로 재생한다. 공개는 화면 정지 0.3초 → 화살표 0.4초 → 슬로모션 이동 0.6초. 한 턴 연출 전체는 3초 안쪽, reducedMotion이면 1초 안쪽.
- [ ] **Step 1:** `e2e/player-demo.mjs`: Playwright로 `?demo=events` 페이지를 연다. 미리 정한 이벤트 시퀀스(충돌, 막힘, 읽기 성공, 장군, 잡기, 승리)를 재생하면서 각 단계를 스크린샷으로 찍는다. 콘솔 에러는 0건이어야 한다.
- [ ] **Step 2: 실행해서 실패 확인** — Run: `node e2e/player-demo.mjs` / Expected: 페이지와 모듈이 없어서 실패
- [ ] **Step 3:** 구현. `index.html`은 `?demo=events`일 때 데모 하네스를 띄운다(Task 10에서 정식 화면을 붙인다).
- [ ] **Step 4:** 다시 실행하고 스크린샷 6장을 눈으로 확인한다. 기준: 컷인 글자가 읽히고, 이펙트가 판 위 올바른 칸에 뜨고, 흔들림 후 판이 제자리로 돌아온다.
- [ ] **Step 5: 커밋** — `git commit -m "Add stage, effects and event playback"`

### Task 10: 화면 — 로비, 대기실, 드래프트, 대국 HUD, 결과

**Files:**
- Create: `js/view/screens.js`, `js/main.js`, `css/style.css`
- Modify: `index.html` (기존 게임을 지우고 새 뼈대로 교체. `<title>`과 `claude:search` 메타 포함)

**Interfaces:**
- Consumes: `Session`, `connectCpu`, `hostRoom`, `joinRoom`, `makeRoomCode`, `createStage`, `playEvents`, `TRAITS`, `GI`
- Produces: DOM id 고정 (Playwright가 사용): `#name`, `#btn-host`, `#btn-join`, `#join-code`, `#btn-cpu`, `#room-code`, `#btn-copy-link`, `#draft-cards .card[data-trait]`, `#bet-atk button[data-v]`, `#bet-def button[data-v]`, `#btn-def-pick`, `#btn-trait`, `#btn-read`, `#btn-lock`, `#timer`, `#opp-locked`, `#gi-me`, `#gi-opp`, `#result`, `#btn-rematch`, `#btn-lobby`, `#toast`
- 화면 동작(스펙 4.1, 4.2):
  - 로비: 닉네임은 localStorage에 저장한다(try/catch). URL hash가 5자리 코드면 `#join-code`를 미리 채운다.
  - 대기실: 코드와 초대 링크(`location.origin + location.pathname + '#' + code`), 복사 버튼(실패하면 링크 텍스트 선택)
  - 드래프트: 판 미리보기, 카드 6장(한자 1자 + 이름 + 대상 + 비용 + 설명), 내 차례가 아니면 비활성, 15초 타이머
  - 대국: 스펙 4.2 배치를 따른다. 말을 탭하면 합법 칸이 빛나고, 칸을 탭하면 수가 정해진다. 수비는 `#btn-def-pick` → 내 말 탭. "다 읽었다!"는 판이 어두워지고 상대 말 → 칸을 탭한다. 키보드 단축키: `1~3` 공격 기세, `Enter` 확정.
  - 오류 문구: 방 없음 "방을 찾을 수 없어요", 코드 사용 중이면 새 코드로 다시 시도, 끊김 "상대 연결이 끊겼어요… 30초 기다리는 중", 부정 "부정 수가 감지되어 판이 무효가 됐어요"
- [ ] **Step 1:** `e2e/cpu-flow.mjs`: 로비 → CPU 연습 → 드래프트 2장 선택 → 수를 두고 기세 걸고 확정 5턴 → 기권 → 결과 화면 → 재대결 → 드래프트 화면 확인. 콘솔 에러 0건.
- [ ] **Step 2: 실패 확인** — Run: `node e2e/cpu-flow.mjs` / Expected: FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** — Run: `python3 -m http.server 8123 &` 실행 후 `node e2e/cpu-flow.mjs` / Expected: PASS, 스크린샷을 눈으로 확인
- [ ] **Step 5: 커밋** — `git commit -m "Add lobby, draft, battle HUD and result screens"`

### Task 11: 긴장 연출 마무리 — 타이머 압박, 기세 오라, 효과음

**Files:**
- Modify: `js/view/screens.js`, `js/view/fx.js`, `js/view/stage.js`

- [ ] **Step 1:** `e2e/tension.mjs`: CPU 판에서 아무것도 안 하고 10초를 기다린 뒤, 마지막 5초 구간에서 `body.classList.contains('pressure')`인지, `#timer`가 줄어드는지, 공격 기세 3을 건 말에 오라 레벨 3이 붙는지(`window.__debug.auraOf(id) === 3`) 확인한다. 15초가 지나면 자동 확정되는지도 확인한다.
- [ ] **Step 2: 실패 확인** — Run: `node e2e/tension.mjs` / Expected: FAIL
- [ ] **Step 3: 구현** — 압박 구간의 심장 소리, 붉은 테두리 맥동, 타이머 떨림. 기세 오라는 단계별로 커지는 불꽃(pixelfx `lightning/charge-up`을 색 바꿔 사용하거나 직접 그린 도트 불꽃). 음소거 토글(localStorage). `window.__debug`는 `?debug` 쿼리에서만 만든다.
- [ ] **Step 4: 통과 확인** — Run: `node e2e/tension.mjs` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "Add time pressure, gi auras and sound"`

### Task 12: 실제 2인 대전과 완료 기준 검증

**Files:**
- Create: `e2e/two-player.mjs`, `e2e/mobile.mjs`
- Modify: 필요하면 버그 수정

- [ ] **Step 1:** `e2e/two-player.mjs`: 브라우저 컨텍스트 2개를 띄운다. A가 방을 만들고, B가 `#코드` 링크로 참가한다(실제 0.peerjs.com 사용). 드래프트 후 10턴을 진행하면서 매 턴 양쪽 `window.__debug.stateHash()`가 같은지 확인한다. 그다음 A가 기권하면 A에는 패배, B에는 승리가 떠야 한다. 재대결 → 드래프트까지 확인한다. 없는 코드로 참가하면 "방을 찾을 수 없어요"가 떠야 한다. B 탭을 닫으면 A에 재접속 대기 문구가 떠야 한다.
- [ ] **Step 2:** `e2e/mobile.mjs`: `mobile 390 layout fits and is tappable` (Review Focus 5). 390×844에서 `scrollWidth <= 390`, 판 교차점 간격 ≥ 28 CSS px, `#btn-lock`이 화면 안에 있는지 확인한다.
- [ ] **Step 3:** 실행. Run: `npm test && node e2e/cpu-flow.mjs && node e2e/tension.mjs && node e2e/two-player.mjs && node e2e/mobile.mjs` / Expected: 전부 PASS, 콘솔 에러 0건
- [ ] **Step 4:** 스펙 7장 완료 기준을 한 줄씩 대조해서 각 항목을 증명하는 테스트 이름을 `docs/superpowers/plans/2026-12-12-dongsi-janggi.md` 맨 아래 "검증 결과" 표에 적는다
- [ ] **Step 5: 커밋 & 푸시** — `git commit -m "Add end-to-end tests and verify completion criteria"` 후 `git push -u origin claude/modest-hopper-wnddua`

---

## 배포 (구현 후 사용자 확인 필요)

친구와 하려면 공개 웹 주소가 필요하다. 구현이 끝나면 GitHub Pages와 Netlify 중 하나를 사용자에게 묻고, 승인을 받은 뒤에 배포한다. 배포는 외부 공개라서 승인 없이 하지 않는다.

## 검증 결과

스펙 7장 완료 기준과 그것을 증명하는 테스트. 실행: `npm test && node e2e/cpu-flow.mjs && node e2e/tension.mjs && node e2e/two-player.mjs && node e2e/mobile.mjs && node e2e/player-demo.mjs`

| 완료 기준 | 증명하는 테스트 |
|---|---|
| 말 7종 이동이 장기 규칙과 같다(멱, 포 받침, 궁성 대각선) | `cha slides until blocked…`, `cha moves diagonally inside palace`, `po needs exactly one screen…`, `ma blocked by leg (myeok)`, `sang blocked on either path square`, `sa and king stay in palace along lines`, `jol moves forward or sideways…` |
| 두 창이 방 코드로 연결되고 지형 → 드래프트 → 대국 | e2e `two-player`: room code and invite link, both reached the match screen, same state after draft |
| 동시에 정하고, 둘 다 확정하거나 15초면 동시 공개 | `opponent order is not readable before both commits`, `timeout with partial order submits sanitized order`, e2e `tension`: auto-locked and resolved after 15 seconds |
| 충돌: 기세 → 점수 → 둘 다 사라짐 | `same-square clash: higher atk wins…`, `clash tie on atk falls to score`, `clash with equal atk and score removes both`, `swap clash is detected` |
| 수비가 공격보다 크면 튕겨 돌아감 | `blocked when def > atk and attacker returns to origin` |
| 떠난 칸으로 들어가면 헛손질 | `moving into a vacated square is a whiff, no capture` |
| "다 읽었다!" 적중 시 무효 + 환급, 빗나가면 4 손실 | `read hit cancels opponent move and refunds`, `read miss costs 4` |
| 기세 +1, 잡으면 +2, 최대 10, 가진 것보다 못 건다 | `income +1 after resolution and cap at 10`, `same-square clash…winner +2 gi`, `sanitizeOrder drops illegal move and clamps bets to gi`, `trait cost is spent and counts toward gi limit` |
| 특성 12종 | `gwantong…`, `jilju…`, `pogyeok…`, `yeonhwan…`, `doyak…`, `idan…`, `dolgyeok…`, `howi…`, `gyeolsok…`, `seunggeup…`, `talchul…`, `tongchal…` |
| 지형 3종 점대칭 배치와 동작 | `terrain counts and point symmetry`, `terrain only on empty squares in rows 3..6`, `rock blocks entry…`, `entering swamp sets stuck…`, `piece on spring at end of turn gives +1 gi…` |
| 궁 잡으면 승패 반대로, 동시면 무승부 | `king capture ends game`, `both kings captured same turn is draw`, e2e `two-player`: resign result A=패배 B=승리 |
| 공개 전 상대 수 원문이 메모리에 없음 | `opponent order is not readable before both commits`, `mismatched reveal ends match with cheat-detected` |
| 매 턴 양쪽 판 해시 일치 | `draft then turns progress and states stay in sync for 10 turns`, e2e `two-player`: state hashes matched every turn (실제 PeerJS) |
| CPU 50판 자동 진행 | `50 AI vs AI matches finish without throwing within MAX_TURNS` |
| 390px 폭에서 가로 스크롤 없이 플레이 | e2e `mobile`: mobile 390 layout fits and is tappable |
| 콘솔 에러 0건 | e2e `cpu-flow`, `tension`, `two-player`, `mobile`, `player-demo` 모두 콘솔 에러를 실패로 처리 |
