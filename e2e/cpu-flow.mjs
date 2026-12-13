// 로비 → CPU(쉬움) → 카운트다운 → 실시간으로 여러 수 → 쉬는 말 표시 → 기권 → 결과 → 재대결. 콘솔 에러 0건.
// 사용: node e2e/cpu-flow.mjs [스크린샷 폴더]
import { mkdirSync } from 'node:fs';
import { serve, chromium } from './serve.mjs';
import { dbg, waitStart, playMove, movedTo } from './helpers.mjs';

const dir = process.argv[2] || 'e2e-shots';
mkdirSync(dir, { recursive: true });
const srv = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const shot = (n) => page.screenshot({ path: `${dir}/${n}.png` });
const check = (ok, msg) => { if (!ok) throw new Error(msg); console.log('ok', msg); };

try {
  await page.goto(srv.url + '/?debug');
  await page.fill('#name', '테스터');
  await shot('1-lobby');
  await page.click('#btn-cpu-easy');
  await page.waitForSelector('#scr-match:not([hidden])');
  check((await page.textContent('#clock-label')) === '준비', 'clock shows the countdown');
  await page.waitForTimeout(1200);
  await shot('2-countdown');

  await waitStart(page);
  const first = await playMove(page);
  check(first, 'found a piece to move');
  await movedTo(page, first.id, first.to);
  check(true, 'my move landed on the board');
  check((await dbg(page, () => window.__debug.cooling())).includes(first.id), 'the moved piece shows a cooldown ring');
  // 쉬는 말을 다시 누르면 안내가 뜬다
  const p = await dbg(page, (id) => window.__debug.state().pieces.find((q) => q.id === id), first.id);
  if (p) {
    const at = await dbg(page, ([x, y]) => window.__debug.clientOf(x, y), [p.x, p.y]);
    await page.mouse.click(at.x, at.y);
    check((await dbg(page, () => window.__debug.hint())).includes('쉬는 중'), 'tapping a resting piece says it is resting');
  }
  // 몇 초 동안 계속 둔다
  let moves = 1;
  const until = Date.now() + 7000;
  while (Date.now() < until && (await dbg(page, () => window.__debug.state().phase)) === 'play') {
    await page.waitForTimeout(450);
    const m = await playMove(page);
    if (m) moves++;
  }
  check(moves >= 4, `made ${moves} moves in real time`);
  const cpuMoved = await dbg(page, () => window.__debug.state().seq - 0);
  check(cpuMoved > moves, `the CPU moved too (${cpuMoved} total moves)`);
  await shot('3-play');

  if ((await dbg(page, () => window.__debug.state().phase)) !== 'over') {
    page.once('dialog', (d) => d.accept());
    await page.click('#btn-resign');
  }
  await page.waitForSelector('#result:not([hidden])', { timeout: 10000 });
  await shot('4-result');
  check(/패배|승리|무승부/.test(await page.textContent('#result')), 'result screen shows the outcome');

  const oldStart = await dbg(page, () => window.__debug.state().startAt);
  await page.click('#btn-rematch');
  await page.waitForFunction((t) => window.__debug.state().phase === 'play' && window.__debug.state().startAt > t && document.querySelector('#result').hidden, oldStart, { timeout: 10000 });
  check(true, 'rematch starts a new game');
} catch (e) {
  errors.push('FLOW: ' + e.message.split('\n')[0]);
  await shot('error');
}
await browser.close(); srv.close();
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log('cpu-flow OK');
