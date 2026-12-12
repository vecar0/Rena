// 연출 확인용 하네스(?demo=events). 실제 판정(resolveTurn)으로 이벤트를 만들어 재생한다.
import { createMatch } from './rules/setup.js';
import { resolveTurn } from './rules/resolve.js';
import { createStage, reducedMotion } from './view/stage.js';
import { createFx, sfx, FONT } from './view/fx.js';
import { playEvents } from './view/player.js';

const none = { move: null, atk: 0, def: null, read: null };
const mv = (pieceId, x, y, atk = 0) => ({ ...none, move: { pieceId, to: { x, y }, trait: false }, atk });

// 장면: [판 고치기, 한의 수, 초의 수]
const SCENES = {
  clash: [(s) => at(s, 'cho-jol-2', 4, 4), mv('han-jol-2', 4, 5, 3), mv('cho-jol-2', 4, 5, 1)],
  blocked: [(s) => drop(s, 'han-jol-0'), mv('han-cha-0', 0, 3, 0), { ...mv('cho-jol-4', 8, 4), def: { pieceId: 'cho-jol-0', gi: 3 } }],
  read: [(s) => { s.players.cho.gi = 6; }, mv('han-jol-2', 4, 5, 2), { ...none, read: { pieceId: 'han-jol-2', to: { x: 4, y: 5 } } }],
  capture: [(s) => drop(s, 'han-jol-0'), mv('han-cha-0', 0, 3, 2), mv('cho-jol-4', 8, 4)],
  janggun: [(s) => { drop(s, 'cho-jol-2'); at(s, 'han-cha-0', 3, 5); }, mv('han-cha-0', 4, 5, 1), mv('cho-jol-0', 0, 4)],
  win: [(s) => { drop(s, 'cho-jol-2'); at(s, 'han-cha-0', 4, 4); }, mv('han-cha-0', 4, 1, 3), mv('cho-jol-0', 0, 4)],
};
function at(s, id, x, y) { const p = s.pieces.find((q) => q.id === id); p.x = x; p.y = y; }
function drop(s, id) { s.pieces = s.pieces.filter((q) => q.id !== id); }

for (const el of document.querySelectorAll('.screen')) el.hidden = el.id !== 'scr-match';
document.querySelector('.desk').hidden = true;
const canvas = document.getElementById('stage');
const stage = createStage(canvas, { onPick: (x, y) => console.log('pick', x, y) });
const fx = { ...createFx(stage), sfx };
await Promise.all([document.fonts.load(`12px ${FONT}`), document.fonts.load(`15px Galmuri14`, "장군승리")]).catch(() => {});

function scene(name) {
  const [fix, han, cho] = SCENES[name];
  const s = createMatch('demo-seed', 'demo');
  s.phase = 'play';
  s.terrain = [];
  fix(s);
  return s;
}

window.__demo = {
  ready: true,
  scenes: Object.keys(SCENES),
  async run(name) {
    const pre = scene(name);
    stage.setState(pre, 'han');
    const { events } = resolveTurn(structuredClone(pre), { han: SCENES[name][1], cho: SCENES[name][2] });
    const t = performance.now();
    await playEvents(events, { stage, fx, mySide: 'han', reducedMotion: reducedMotion() });
    return performance.now() - t;
  },
  boardOffset: () => stage.st.offset,
};
