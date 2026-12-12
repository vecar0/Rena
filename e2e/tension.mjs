// 시간 압박과 기세 오라: 공격 3을 건 말에 오라 3, 마지막 5초에 body.pressure, 타이머가 줄고, 15초면 자동 확정.
import { serve, chromium } from './serve.mjs';

const srv = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const dbg = (fn, arg) => page.evaluate(fn, arg);
const check = (ok, msg) => { if (!ok) errors.push(msg); else console.log('ok', msg); };

try {
  await page.goto(srv.url + '/?debug');
  await page.click('#btn-cpu');
  await page.waitForSelector('#draft-cards .card', { timeout: 10000 });
  for (let i = 0; i < 60 && (await dbg(() => window.__debug.state()?.phase)) === 'draft'; i++) {
    const card = await page.$('#draft-cards .card[data-trait]:not([disabled])');
    if (card) await card.click();
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => !document.querySelector('#btn-lock').disabled, null, { timeout: 15000 });
  const t0 = Date.now();
  const turn0 = await dbg(() => window.__debug.state().turn);
  // 졸 하나를 앞으로 보내고 공격 3
  const jol = await dbg(() => window.__debug.state().pieces.find((p) => p.side === window.__debug.mySide() && p.kind === 'jol'));
  const from = await dbg(([x, y]) => window.__debug.clientOf(x, y), [jol.x, jol.y]);
  await page.mouse.click(from.x, from.y);
  const legal = await dbg(() => window.__debug.legal());
  const to = await dbg(([x, y]) => window.__debug.clientOf(x, y), [legal[0].x, legal[0].y]);
  await page.mouse.click(to.x, to.y);
  await page.click('#bet-atk button[data-v="3"]');
  check((await dbg((id) => window.__debug.auraOf(id), jol.id)) === 3, 'aura level 3 on the piece with attack 3');
  await page.waitForTimeout(100);
  await page.screenshot({ path: (process.argv[2] || '.') + '/aura.png', clip: { x: from.x - 70, y: from.y - 90, width: 140, height: 150 } });

  check(!(await dbg(() => document.body.classList.contains('pressure'))), 'no pressure early in the turn');
  const w1 = await dbg(() => parseFloat(document.querySelector('#timer i').style.width));
  await page.waitForTimeout(Math.max(0, 11000 - (Date.now() - t0)));
  const w2 = await dbg(() => parseFloat(document.querySelector('#timer i').style.width));
  check(w2 < w1, `timer shrinks (${w1.toFixed(1)}% → ${w2.toFixed(1)}%)`);
  check(await dbg(() => document.body.classList.contains('pressure')), 'body.pressure in the last 5 seconds');
  await page.screenshot({ path: (process.argv[2] || '.') + '/pressure.png' });
  await page.waitForFunction((t) => window.__debug.state().turn > t, turn0, { timeout: 9000 });
  check(true, 'auto-locked and resolved after 15 seconds');
  await page.waitForTimeout(3500);
  check(!(await dbg(() => document.body.classList.contains('pressure'))), 'pressure clears on the next turn');
} catch (e) {
  errors.push('FLOW: ' + e.message);
}
await browser.close(); srv.close();
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log('tension OK');
