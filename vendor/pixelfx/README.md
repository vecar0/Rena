# pixelfx 0.3.1 (부분 사본)

출처: https://github.com/patch-gg/pixelfx (MIT, `LICENSE`와 `NOTICE.md` 참고).
`core/`는 원본 `src/core/` 전체이고, `fx/`에는 게임에서 쓰는 이펙트와 그 `_lib.js`만 담았다.

| 장면 | 이펙트 |
|---|---|
| 충돌(같은 칸 맞붙음) | `impacts/impact-frame` (화면 전체 집중선) + `impacts/parry` |
| 잡기 | `impacts/crit-hit` |
| 수비 성공(막힘) | `impacts/shield-block` |
| "다 읽었다!" 적중 | `arcane/time-stop` (빠르게 재생) |
| 장군 | `holy/smite` |
| 포격 | `impacts/blunt-hit` |
| 강조 글자 | `explosions/cartoon-pow` (`text` 옵션, ASCII만) |
| 승리 | `explosions/firework-burst` |
| 화면 전환 | `transitions/burn-away` |

기세 오라는 알맞은 반복 이펙트가 없어 `js/view/fx.js`에서 직접 그린다.
