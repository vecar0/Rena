// Review Focus 5: mobile 390 layout fits and is tappable — 390x844에서 가로 스크롤 없음, 교차점 간격 ≥ 28px, 확정 버튼이 화면 안.
import { serve, chromium } from './serve.mjs';
import { dbg, finishDraft } from './play-helpers.mjs';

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
  await page.tap('#btn-cpu');
  await page.waitForSelector('#scr-match:not([hidden])');
  await finishDraft(page);
  await page.waitForFunction(() => !document.querySelector('#btn-lock').disabled, null, { timeout: 15000 });
  const m = await dbg(page, () => {
    const a = window.__debug.clientOf(0, 0), b = window.__debug.clientOf(1, 0), c = window.__debug.clientOf(0, 1);
    const lock = document.querySelector('#btn-lock').getBoundingClientRect();
    const bets = [...document.querySelectorAll('.bets button')].map((x) => x.getBoundingClientRect());
    return { sw: document.documentElement.scrollWidth, dx: Math.abs(b.x - a.x), dy: Math.abs(c.y - a.y), lockBottom: lock.bottom, lockRight: lock.right,
      betsIn: bets.every((r) => r.right <= 390 && r.left >= 0 && r.height >= 40) };
  });
  check(m.sw <= 390, `match screen has no horizontal scroll (${m.sw})`);
  check(m.dx >= 28 && m.dy >= 28, `intersection spacing ${m.dx.toFixed(1)} x ${m.dy.toFixed(1)} px >= 28`);
  check(m.lockBottom <= 844 && m.lockRight <= 390, `confirm button on screen (bottom ${Math.round(m.lockBottom)})`);
  check(m.betsIn, 'gi buttons on screen and at least 40px tall');
  // 실제 터치로 말 선택 → 합법 칸 표시
  const me = await dbg(page, () => window.__debug.state().pieces.find((p) => p.side === window.__debug.mySide() && p.kind === 'jol'));
  const at = await dbg(page, ([x, y]) => window.__debug.clientOf(x, y), [me.x, me.y]);
  await page.touchscreen.tap(at.x, at.y);
  check((await dbg(page, () => window.__debug.legal().length)) > 0, 'tapping a piece shows its legal squares');
  await page.screenshot({ path: (process.argv[2] || '.') + '/mobile.png' });
} catch (e) { errors.push('FLOW: ' + e.message.split('\n')[0]); }
await browser.close(); srv.close();
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log('mobile OK');
