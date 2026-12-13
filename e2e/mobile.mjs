// 휴대폰 390x844: 가로 스크롤 없음, 교차점 간격 ≥ 28px, 기권 버튼이 화면 안, 터치로 말을 옮길 수 있다.
import { serve, chromium } from './serve.mjs';
import { dbg, waitStart, playMove, movedTo } from './helpers.mjs';

const srv = await serve();
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const check = (ok, msg) => { if (!ok) errors.push(msg); else console.log('ok', msg); };
try {
  await page.goto(srv.url + '/?debug');
  check((await dbg(page, () => document.documentElement.scrollWidth)) <= 390, 'lobby has no horizontal scroll');
  await page.tap('#btn-cpu-easy');
  await page.waitForSelector('#scr-match:not([hidden])');
  await waitStart(page);
  const m = await dbg(page, () => {
    const a = window.__debug.clientOf(0, 0), b = window.__debug.clientOf(1, 0), c = window.__debug.clientOf(0, 1);
    const r = document.querySelector('#btn-resign').getBoundingClientRect();
    return { sw: document.documentElement.scrollWidth, dx: Math.abs(b.x - a.x), dy: Math.abs(c.y - a.y), bottom: r.bottom };
  });
  check(m.sw <= 390, `match screen has no horizontal scroll (${m.sw})`);
  check(m.dx >= 28 && m.dy >= 28, `intersection spacing ${m.dx.toFixed(1)} x ${m.dy.toFixed(1)} px >= 28`);
  check(m.bottom <= 844, `resign button on screen (bottom ${Math.round(m.bottom)})`);
  const mv = await playMove(page, { tap: true });
  if (mv) await movedTo(page, mv.id, mv.to);
  check(!!mv, 'a piece moves by touch');
  await page.waitForTimeout(800);
  await page.screenshot({ path: (process.argv[2] || '.') + '/mobile.png' });
} catch (e) { errors.push('FLOW: ' + e.message.split('\n')[0]); }
await browser.close(); srv.close();
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log('mobile OK');
