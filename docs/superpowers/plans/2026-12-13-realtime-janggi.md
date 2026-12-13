# 실시간 장기 난투 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 턴제 "동시 장기"를 대기시간이 있는 실시간 장기 난투 "기세 장기"로 바꾼다.

**Architecture:** 순수 규칙 코어(`js/rt/game.js`, 시각 ms를 인자로 받음) 위에 방장 판정 세션(`js/rt/session.js`)과 CPU(`js/rt/ai.js`)를 둔다. 화면은 기존 무대/이펙트/로비를 재사용하고 `js/main.js`의 대국 부분만 실시간용으로 다시 쓴다. 턴제 전용 코드는 지운다.

**Tech Stack:** 바닐라 JS ES 모듈, Node 22 `node --test`, Playwright(전역), PeerJS 1.5.4.

**Spec:** `docs/superpowers/specs/2026-12-13-realtime-janggi-design.md`

## Global Constraints
- 대기시간(ms): `{ jol: 1500, sa: 2000, king: 2000, ma: 3000, sang: 3000, po: 3500, cha: 4000 }`, 내 말끼리 간격 `GAP = 400`.
- 카운트다운 `COUNTDOWN = 3000`, 최후의 결전 `FRENZY_AT = 120000`(시작 기준, 대기시간 절반), 판 끝 `END_AT = 180000`.
- 시간 끝 판정: 남은 말 점수 합(`SCORE`, 궁 제외), 같으면 무승부.
- 방장 자기 입력 지연 = min(150, 왕복/2) ms.
- 기존 `legalMoves(state, pieceId)`를 그대로 쓴다(state에 `terrain: []`, `players: {han:{traits:[]},cho:{traits:[]}}`).
- 화면 문구는 한국어, 해요체.

## Review Focus
1. 대기 중인 말을 참가자가 눌러 보냄 → 방장이 거절, 판은 두 쪽 같게 유지.
2. 같은 순간 두 사람이 서로의 말을 잡으러 감 → 방장 도착 순서대로 처리, 두 번째 수는 말이 없으면 거절.
3. 시간 끝과 궁 잡기가 겹침 → 먼저 처리된 쪽 하나만 결과.
4. 판이 끝난 뒤 들어온 수 → 무시.
5. 접속 끊김 → 남은 쪽 승리 화면.
(1·2·4는 Task 2 테스트, 3·5는 Task 2/1 테스트에 넣는다.)

---

### Task 1: 실시간 규칙 코어
**Files:** Create `js/rt/game.js`, Test `test/rt-game.test.js`
**Interfaces — Produces:**
- `COOLDOWN, GAP, COUNTDOWN, FRENZY_AT, END_AT`
- `newGame(t0) -> state` (`startAt = t0 + COUNTDOWN`, pieces with `readyAt: 0`, `sideReadyAt {han,cho}`, `phase 'play'`, `result null`, `seq 0`)
- `cooldownMs(state, kind, t) -> ms` (최후의 결전이면 절반)
- `checkMove(state, side, id, to, t) -> null | 'over'|'countdown'|'not-yours'|'gone'|'cooling'|'gap'|'illegal'`
- `move(state, side, id, to, t) -> ev` (상태를 바꾼다. ev `{seq, side, id, from, to, captured, cd, over}`; 궁을 잡으면 `phase 'over'`, `result {winner, reason:'king'}`)
- `applyEvent(state, ev, t)` (참가자 쪽 미러: 검사 없이 적용, `readyAt = t + ev.cd`)
- `timeUp(state, t) -> result|null` (끝났으면 상태 종료, reason `'time'`, winner 또는 null)
- `resign(state, side)` reason `'resign'`; `scoreOf(state, side)`; `kingThreatened(state, side) -> bool`
- [ ] 실패하는 테스트: 카운트다운 중 거절, 첫 수 허용, 같은 말 대기 중 'cooling', 0.4초 안 다른 말 'gap', 남의 말 'not-yours', 불법 칸 'illegal', 잡기, 궁 잡으면 over 후 'over', 2분 뒤 대기시간 절반, 3분 뒤 점수 판정·무승부, kingThreatened.
- [ ] 구현, 통과, 커밋.

### Task 2: 방장 판정 세션 + CPU 연결
**Files:** Create `js/rt/session.js`, Test `test/rt-session.test.js`
**Interfaces — Consumes:** Task 1. `createLoopbackPair`, `wrapConnection`(기존 transport).
**Produces:** `class RtSession({transport, role, name, timers, rng})` with `start()`, `move(id, to)`, `resign()`, `requestRematch()`, `close()`, `on(ev, fn)`; fields `state, mySide, opponentName, latency`; events `'opponent'(name)`, `'start'(state, mySide)`, `'move'(ev)`, `'reject'(reason)`, `'over'(result)`, `'rematch-requested'`.
메시지: `hello{name}`, `start{guestSide, t: msUntilStart}`, `move{id,to}`, `ev{...ev}`, `reject{id,reason}`, `over{result}`, `resign`, `rematch`, `rtt{ts}`/`rtt-back{ts}`, `lat{ms}`. 방장은 250ms마다 `timeUp` 검사, 1초마다 rtt. 연결이 닫히면 진행 중이면 남은 쪽 승리 reason `'disconnect'`.
- [ ] 실패하는 테스트(루프백 + 가짜 타이머): 시작 시 두 진영 다름; 카운트다운 뒤 참가자 수가 두 판에 같게 반영; 대기 중 수 거절되고 판 같음; 같은 시각 맞잡기 두 번째 거절; 방장 수는 지연만큼 늦게 적용; 기권 → 두 쪽 over; 시간 끝 → over 한 번; 끝난 뒤 수 무시; 연결 끊김 → over disconnect; 재대결 둘 다 누르면 새 start.
- [ ] 구현, 통과, 커밋.

### Task 3: CPU
**Files:** Create `js/rt/ai.js`, Modify `js/rt/session.js` (`connectCpu(name, {level, timers, rng}) -> RtSession`), Test `test/rt-ai.test.js`
**Produces:** `aiMove(state, side, t, rng, level) -> {id, to} | null`; level `'easy'|'normal'`, 생각 간격 easy 1100±300ms, normal 550±200ms.
- [ ] 실패하는 테스트: 궁을 잡을 수 있으면 잡음; 차와 졸 중 차를 잡음; 준비된 말이 없으면 null; normal은 노려지는 차를 피함; CPU 대 CPU 가상 시간 3분 안에 끝남.
- [ ] 구현, 통과, 커밋.

### Task 4: 화면과 대국 흐름
**Files:** Modify `index.html`, `css/style.css`, `js/main.js`, `js/view/stage.js`(대기 원, 미끄러지는 이동; 계획·오라 그리기 삭제), `js/view/screens.js`(바·결과 단순화), `js/view/fx.js`(카운트다운/결전 컷인 모양). Delete 턴제 전용: `js/rules/{match,resolve,setup}.js`, `js/net/session.js`, `js/ai.js`, `js/view/player.js`, `js/demo.js`, 해당 테스트, `e2e/{player-demo,tension,play-helpers}.mjs`.
- 대국 화면: 상대 바(이름, 잡은 말 수), 시계(남은 시간 m:ss, 결전 표시, 막대), 판, 내 바, 안내 한 줄, 기권. 로비 CPU 버튼 둘(쉬움/보통), 규칙 설명 새로.
- 조작: 준비된 내 말 누르기 → 갈 칸 표시 → 칸 누르기 → 전송. 대기 중이면 안내 "쉬는 중". Esc 취소.
- 연출: 3·2·1·시작 컷인, 잡기 이펙트+소리, 내 궁 노려질 때 장군 경고(처음 노려질 때 한 번 컷인+소리, 노려지는 동안 빨간 테두리), 2분 "최후의 결전!", 마지막 10초 압박, 승패 컷인과 결과 화면(이유, 잡은 말, 잃은 말, 걸린 시간), 재대결.
- `window.__debug` (?debug): `state, mySide, legal(id), clientOf(x,y), ready(id)`.
- [ ] e2e 실패 확인 → 구현 → `e2e/cpu-flow.mjs`(CPU 판 시작, 카운트다운 후 수 두기, 대기 원, 기권, 결과, 재대결) 통과, `e2e/mobile.mjs` 통과.
- [ ] 커밋.

### Task 5: 실제 두 사람 연결 검증
**Files:** Modify `e2e/two-player.mjs`.
- [ ] 진짜 PeerJS로: 방 만들기·참가, 두 쪽 대국 화면, 참가자 수가 방장 판에 보임, 방장 수가 참가자 판에 보임, 두 판 같음, 기권 → 승/패, 재대결.
- [ ] 전체 `npm test` + e2e 통과, 커밋, 푸시.
