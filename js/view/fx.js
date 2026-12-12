// pixelfx 래퍼, 컷인, WebAudio 효과음.
import { createFrame, clearFrame, createFx as makeFx, composite } from '../../vendor/pixelfx/core/index.js';
import * as parry from '../../vendor/pixelfx/fx/impacts/parry.js';
import * as critHit from '../../vendor/pixelfx/fx/impacts/crit-hit.js';
import * as impactFrame from '../../vendor/pixelfx/fx/impacts/impact-frame.js';
import * as bluntHit from '../../vendor/pixelfx/fx/impacts/blunt-hit.js';
import * as shieldBlock from '../../vendor/pixelfx/fx/impacts/shield-block.js';
import * as timeStop from '../../vendor/pixelfx/fx/arcane/time-stop.js';
import * as smite from '../../vendor/pixelfx/fx/holy/smite.js';
import * as cartoonPow from '../../vendor/pixelfx/fx/explosions/cartoon-pow.js';
import * as firework from '../../vendor/pixelfx/fx/explosions/firework-burst.js';
import * as burnAway from '../../vendor/pixelfx/fx/transitions/burn-away.js';
import { STAGE_W, STAGE_H, reducedMotion } from './stage.js';

export const EFFECTS = {
  parry, 'crit-hit': critHit, 'impact-frame': impactFrame, 'blunt-hit': bluntHit, 'shield-block': shieldBlock,
  'time-stop': timeStop, smite, 'cartoon-pow': cartoonPow, firework, 'burn-away': burnAway,
};

export const FONT = "'Galmuri11', 'Galmuri9', monospace";
export const BIG = "'Galmuri14', 'Galmuri11', monospace";
const SIDE_COLOR = { han: '#ff5a5f', cho: '#5aa0ff' };

export function createFx(stage) {
  const frame = createFrame(STAGE_W, STAGE_H);
  const img = new ImageData(STAGE_W, STAGE_H);
  const buf = document.createElement('canvas');
  buf.width = STAGE_W; buf.height = STAGE_H;
  const bctx = buf.getContext('2d');
  const live = new Set(); // {fx, speed, done}
  let last = performance.now();

  // 판 층: pixelfx 이펙트를 프레임 하나에 모아 그린다.
  stage.st.layers.push((ctx) => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!live.size) return;
    clearFrame(frame);
    for (const e of live) {
      e.fx.update(dt * e.speed);
      e.fx.draw(frame);
      if (e.fx.done()) { live.delete(e); e.done(); }
    }
    composite(frame, img.data, null);
    bctx.putImageData(img, 0, 0);
    ctx.drawImage(buf, 0, 0);
  });

  function play(id, x, y, { speed = 1, screen = false, ...opts } = {}) {
    const mod = EFFECTS[id];
    if (!mod) return Promise.reject(new Error('unknown fx ' + id));
    let at;
    if (screen) at = { x: STAGE_W / 2, y: STAGE_H / 2 };
    else { const p = stage.toPixel(x, y); at = { x: p.px, y: p.py + 12 }; } // 이펙트 원점은 발밑
    return new Promise((done) => {
      const fx = makeFx(mod, { ...opts, x: at.x, y: at.y });
      live.add({ fx, speed, done });
    });
  }

  // 컷인: 사선 띠가 쓸고 들어와서 글자를 박고 빠진다.
  function cutin({ kind, left = '', right = '', text = '', leftSide, rightSide, ms }) {
    const reduce = reducedMotion();
    const dur = ms ?? (reduce ? 300 : 700);
    const look = {
      clash: { band: '#1d120a', edge: '#ffffff', ink: '#ffe14a' },
      read: { band: '#2a1240', edge: '#c86bff', ink: '#f3dcff' },
      janggun: { band: '#3a0a0e', edge: '#ff4040', ink: '#ffffff' },
      win: { band: '#3a2a06', edge: '#ffd34a', ink: '#fff6c8' },
    }[kind];
    const start = performance.now();
    return new Promise((done) => {
      const draw = (ctx) => {
        const k = (performance.now() - start) / dur;
        if (k >= 1) {
          stage.st.overlays.splice(stage.st.overlays.indexOf(draw), 1);
          done();
          return;
        }
        const inK = reduce ? 1 : Math.min(1, k / 0.18);
        const outK = reduce ? 1 : Math.min(1, (1 - k) / 0.15);
        const h = Math.round(70 * Math.min(inK, outK));
        const cy = STAGE_H / 2;
        ctx.save();
        // 기울어진 띠
        ctx.translate(STAGE_W / 2, cy);
        ctx.transform(1, -0.12, 0, 1, 0, 0);
        ctx.fillStyle = look.edge;
        ctx.fillRect(-STAGE_W, -h / 2 - 2, STAGE_W * 2, h + 4);
        ctx.fillStyle = look.band;
        ctx.fillRect(-STAGE_W, -h / 2, STAGE_W * 2, h);
        // 속도선
        if (!reduce) {
          for (let i = 0; i < 14; i++) {
            const ly = ((i * 37) % Math.max(1, h)) - h / 2;
            const lx = ((performance.now() / 2 + i * 53) % (STAGE_W * 2)) - STAGE_W;
            ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.25)' : look.edge;
            ctx.fillRect(lx, Math.round(ly), 30 + (i % 4) * 10, 1);
          }
        }
        ctx.restore();
        if (h < 30) return;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const slide = reduce ? 0 : Math.round((1 - inK) * 80);
        if (left !== '' || right !== '') {
          ctx.font = `24px ${FONT}`;
          outlined(ctx, String(left), 52 - slide, cy - 4, SIDE_COLOR[leftSide] || look.ink);
          outlined(ctx, String(right), STAGE_W - 52 + slide, cy - 4, SIDE_COLOR[rightSide] || look.ink);
          ctx.font = `15px ${BIG}`;
          outlined(ctx, 'VS', STAGE_W / 2, cy - 4, look.edge);
        }
        if (text) {
          ctx.font = kind === 'janggun' || kind === 'win' ? `30px ${BIG}` : `15px ${BIG}`;
          const ty = left !== '' || right !== '' ? cy + 20 : cy;
          outlined(ctx, text, STAGE_W / 2, ty, look.ink);
        }
        ctx.restore();
      };
      stage.st.overlays.push(draw);
    });
  }

  return { play, cutin, sfx, get live() { return live.size; } };
}

function outlined(ctx, s, x, y, color) {
  ctx.fillStyle = '#000000';
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctx.fillText(s, x + dx, y + dy);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---- 효과음: 전부 합성 ----
let ac = null;
export const audio = { muted: false };
function ensure() {
  if (audio.muted) return null;
  if (!ac) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(a, { type = 'square', f0, f1 = f0, at = 0, dur = 0.1, vol = 0.15 }) {
  const t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(a, { at = 0, dur = 0.15, vol = 0.2, hp = 400 }) {
  const t = a.currentTime + at;
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination);
  s.start(t);
}

const SOUNDS = {
  lock: (a) => { tone(a, { f0: 660, dur: 0.05 }); tone(a, { f0: 990, at: 0.05, dur: 0.08 }); },
  reveal: (a) => { tone(a, { type: 'triangle', f0: 110, f1: 80, dur: 0.6, vol: 0.25 }); tone(a, { type: 'sine', f0: 220, f1: 210, dur: 0.8, vol: 0.12 }); },
  clash: (a) => { tone(a, { type: 'sine', f0: 140, f1: 40, dur: 0.3, vol: 0.4 }); noise(a, { dur: 0.25, vol: 0.3, hp: 800 }); },
  capture: (a) => { noise(a, { dur: 0.2, vol: 0.25, hp: 1500 }); tone(a, { f0: 400, f1: 100, dur: 0.15 }); },
  block: (a) => { tone(a, { type: 'triangle', f0: 1200, f1: 1100, dur: 0.25, vol: 0.12 }); tone(a, { type: 'triangle', f0: 1800, dur: 0.15, vol: 0.06 }); },
  read: (a) => { tone(a, { type: 'sawtooth', f0: 1200, f1: 150, dur: 0.6, vol: 0.08 }); tone(a, { type: 'sine', f0: 600, at: 0.3, dur: 0.4, vol: 0.1 }); },
  janggun: (a) => { tone(a, { type: 'sine', f0: 90, f1: 45, dur: 0.5, vol: 0.5 }); tone(a, { type: 'triangle', f0: 180, f1: 170, at: 0.1, dur: 1.0, vol: 0.15 }); },
  tick: (a) => tone(a, { f0: 1500, dur: 0.03, vol: 0.06 }),
  heart: (a) => { tone(a, { type: 'sine', f0: 70, f1: 40, dur: 0.12, vol: 0.4 }); tone(a, { type: 'sine', f0: 60, f1: 35, at: 0.18, dur: 0.14, vol: 0.3 }); },
  win: (a) => [523, 659, 784, 1047].forEach((f, i) => tone(a, { f0: f, at: i * 0.1, dur: 0.2, vol: 0.12 })),
  lose: (a) => [392, 330, 262, 196].forEach((f, i) => tone(a, { type: 'triangle', f0: f, at: i * 0.15, dur: 0.3, vol: 0.15 })),
};

export function sfx(name) {
  const a = ensure();
  if (a && SOUNDS[name]) SOUNDS[name](a);
}
