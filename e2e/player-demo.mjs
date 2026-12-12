// ?demo=events 하네스로 연출 6종을 재생하고 스크린샷을 찍는다. 콘솔 에러 0건, 한 턴 3초(움직임 줄이기 1초) 안쪽을 확인한다.
// 사용: node e2e/player-demo.mjs [스크린샷 폴더]
import { mkdirSync } from 'node:fs';
import { serve, chromium } from './serve.mjs';

const dir = process.argv[2] || 'e2e-shots';
mkdirSync(dir, { recursive: true });
const srv = await serve();
const browser = await chromium.launch();
const fail = (m) => { console.error('FAIL', m); process.exitCode = 1; };

async function session(reduced) {
  const page = await browser.newPage({ viewport: { width: 480, height: 560 } });
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(srv.url + '/?demo=events');
  await page.waitForFunction(() => window.__demo?.ready, null, { timeout: 10000 });
  return { page, errors };
}

// 장면별 스크린샷 시점(ms): 컷인이나 이펙트가 한창일 때
const SHOTS = { clash: 1000, blocked: 1150, read: 950, capture: 1100, janggun: 1700, win: 2000 };

const { page, errors } = await session(false);
for (const [name, at] of Object.entries(SHOTS)) {
  const run = page.evaluate((n) => window.__demo.run(n), name);
  await page.waitForTimeout(at);
  await page.locator('canvas').screenshot({ path: `${dir}/${name}.png` });
  const ms = await run;
  console.log(name, Math.round(ms) + 'ms');
  if (ms > 3000) fail(`${name} took ${ms}ms (> 3000)`);
}
// 흔들림이 끝나면 판이 제자리여야 한다: 같은 장면의 정지 화면 두 장이 같아야 한다
await page.waitForTimeout(400);
const a = await page.locator('canvas').screenshot({ path: `${dir}/after.png` });
const off = await page.evaluate(() => window.__demo.boardOffset());
if (off.x || off.y) fail('board not back in place: ' + JSON.stringify(off));
if (errors.length) fail('console errors: ' + errors.join(' | '));
await page.close();

const r = await session(true);
for (const name of Object.keys(SHOTS)) {
  const ms = await r.page.evaluate((n) => window.__demo.run(n), name);
  console.log('reduced', name, Math.round(ms) + 'ms');
  if (ms > 1000) fail(`reduced ${name} took ${ms}ms (> 1000)`);
}
if (r.errors.length) fail('console errors (reduced): ' + r.errors.join(' | '));

await browser.close(); srv.close();
console.log(process.exitCode ? 'player-demo FAILED' : 'player-demo OK');
