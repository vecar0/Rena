// 로비 → CPU 연습 → 드래프트 → 5턴(수 + 기세 + 확정) → 기권 → 결과 → 재대결 → 드래프트. 콘솔 에러 0건.
// 사용: node e2e/cpu-flow.mjs [스크린샷 폴더]
import { mkdirSync } from 'node:fs';
import { serve, chromium } from './serve.mjs';

const dir = process.argv[2] || 'e2e-shots';
mkdirSync(dir, { recursive: true });
const srv = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const shot = (n) => page.screenshot({ path: `${dir}/${n}.png` });
const dbg = (fn, arg) => page.evaluate(fn, arg);

try {
  await page.goto(srv.url + '/?debug');
  await page.fill('#name', '테스터');
  await shot('1-lobby');
  await page.click('#btn-cpu');

  // 드래프트: 내 차례마다 열린 카드를 고른다
  await page.waitForSelector('#draft-cards .card[data-trait]', { timeout: 10000 });
  await shot('2-draft');
  for (let i = 0; i < 60 && (await dbg(() => window.__debug.state()?.phase)) === 'draft'; i++) {
    const card = await page.$('#draft-cards .card[data-trait]:not([disabled])');
    if (card) await card.click();
    await page.waitForTimeout(300);
  }
  if ((await dbg(() => window.__debug.state()?.phase)) !== 'play') throw new Error('draft did not finish');
  const mine = await dbg(() => window.__debug.state().players[window.__debug.mySide()].traits.length);
  if (mine !== 2) throw new Error('expected 2 traits, got ' + mine);

  for (let turn = 0; turn < 5; turn++) {
    await page.waitForFunction(() => !document.querySelector('#btn-lock').disabled, null, { timeout: 15000 });
    const before = await dbg(() => window.__debug.state().turn);
    // 내 말 중 갈 곳이 있는 것을 눌러서 합법 칸 중 하나로 보낸다
    const pieces = await dbg(() => window.__debug.state().pieces.filter((p) => p.side === window.__debug.mySide()).map((p) => p.id));
    let moved = false;
    for (const id of pieces) {
      const p = await dbg((id) => window.__debug.state().pieces.find((q) => q.id === id), id);
      const at = await dbg(([x, y]) => window.__debug.clientOf(x, y), [p.x, p.y]);
      await page.mouse.click(at.x, at.y);
      const legal = await dbg(() => window.__debug.legal());
      if (!legal.length) continue;
      const to = await dbg(([x, y]) => window.__debug.clientOf(x, y), [legal[0].x, legal[0].y]);
      await page.mouse.click(to.x, to.y);
      moved = true;
      break;
    }
    if (!moved) throw new Error('no movable piece');
    await page.click('#bet-atk button[data-v="1"]');
    if (turn === 0) await shot('3-plan');
    await page.keyboard.press('Enter');
    await page.waitForFunction((b) => window.__debug.state().turn > b || window.__debug.state().phase === 'over', before, { timeout: 20000 });
    if ((await dbg(() => window.__debug.state().phase)) === 'over') break;
  }
  await page.waitForTimeout(500);
  await shot('4-battle');

  // 기권 → 결과
  await page.waitForFunction(() => !document.querySelector('#btn-resign').disabled, null, { timeout: 15000 }).catch(() => {});
  if ((await dbg(() => window.__debug.state().phase)) !== 'over') {
    page.once('dialog', (d) => d.accept());
    await page.click('#btn-resign');
  }
  await page.waitForSelector('#result:not([hidden])', { timeout: 10000 });
  await shot('5-result');
  const text = await page.textContent('#result');
  if (!/패배|승리|무승부/.test(text)) throw new Error('result text: ' + text);

  // 재대결 → 새 드래프트
  await page.click('#btn-rematch');
  await page.waitForFunction(() => window.__debug.state()?.phase === 'draft' && document.querySelector('#result').hidden, null, { timeout: 10000 });
  await page.waitForSelector('#draft-cards .card[data-trait]');
  await shot('6-rematch-draft');
} catch (e) {
  errors.push('FLOW: ' + e.message);
  await shot('error');
}
await browser.close(); srv.close();
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log('cpu-flow OK');
