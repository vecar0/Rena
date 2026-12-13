// 실제 PeerJS(0.peerjs.com)로 두 브라우저가 실시간 대전: 방 만들기 → 링크로 참가 → 카운트다운 → 서로의 수가 상대 판에 보임
// → 두 판 같음 → 기권 결과 → 재대결 → 한쪽 탭 닫으면 남은 쪽 승리. 없는 코드로 참가하면 "방을 찾을 수 없어요".
import { serve, chromium } from './serve.mjs';
import { dbg, waitStart, playMove, movedTo } from './helpers.mjs';

const dir = process.argv[2] || '.';
const srv = await serve();
const browser = await chromium.launch();
const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); else console.log('ok', msg); };
async function open(name) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 820 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/peer|WebRTC|ICE/i.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  return { ctx, page };
}
const boardOf = (page) => dbg(page, () => JSON.stringify(window.__debug.state().pieces.map(({ id, x, y }) => [id, x, y]).sort()));

try {
  const A = await open('A'), B = await open('B');
  await A.page.goto(srv.url + '/?debug');
  await A.page.fill('#name', '가나');
  await A.page.click('#btn-host');
  await A.page.waitForSelector('#scr-room:not([hidden])', { timeout: 20000 });
  const code = (await A.page.textContent('#room-code')).trim();
  const link = await A.page.inputValue('#invite-link');
  check(/^[A-Z0-9]{5}$/.test(code) && link.endsWith('#' + code), `room code ${code} and invite link`);

  await B.page.goto(srv.url + '/?debug#' + code);
  check((await B.page.inputValue('#join-code')) === code, 'join code prefilled from the link');
  await B.page.fill('#name', '다라');
  await B.page.click('#btn-join');
  for (const P of [A, B]) await P.page.waitForSelector('#scr-match:not([hidden])', { timeout: 30000 });
  check(true, 'both reached the match screen');
  await A.page.waitForFunction(() => document.querySelector('#bar-opp .nm').textContent === '다라', null, { timeout: 5000 });
  check(true, 'host sees the guest name');
  check((await dbg(A.page, () => window.__debug.mySide())) !== (await dbg(B.page, () => window.__debug.mySide())), 'the two players are on opposite sides');

  await Promise.all([waitStart(A.page), waitStart(B.page)]);
  const ma = await playMove(A.page);
  await movedTo(B.page, ma.id, ma.to, 5000);
  check(true, "the host's move shows on the guest's board");
  const mb = await playMove(B.page);
  await movedTo(A.page, mb.id, mb.to, 5000);
  check(true, "the guest's move shows on the host's board");
  // 둘이 동시에 몇 초 더 둔다
  const until = Date.now() + 6000;
  while (Date.now() < until && (await dbg(A.page, () => window.__debug.state().phase)) === 'play') {
    await Promise.all([playMove(A.page), playMove(B.page)]);
    await A.page.waitForTimeout(500);
  }
  await A.page.waitForTimeout(800);
  const seqA = await dbg(A.page, () => window.__debug.state().seq), seqB = await dbg(B.page, () => window.__debug.state().seq);
  check(seqA === seqB && seqA >= 6, `both boards saw the same ${seqA} moves`);
  check((await boardOf(A.page)) === (await boardOf(B.page)), 'both boards are identical');
  await A.page.screenshot({ path: `${dir}/two-A.png` });
  await B.page.screenshot({ path: `${dir}/two-B.png` });

  if ((await dbg(A.page, () => window.__debug.state().phase)) === 'play') {
    A.page.once('dialog', (d) => d.accept());
    await A.page.click('#btn-resign');
  }
  for (const P of [A, B]) await P.page.waitForSelector('#result:not([hidden])', { timeout: 15000 });
  const ra = await A.page.textContent('#result .result-title'), rb = await B.page.textContent('#result .result-title');
  const ended = await dbg(A.page, () => window.__debug.state().result.reason);
  check(ended !== 'resign' || (ra === '패배' && rb === '승리'), `resign result A=${ra} B=${rb} (${ended})`);

  const old = await dbg(A.page, () => window.__debug.state().startAt);
  await Promise.all([A.page.click('#btn-rematch'), B.page.click('#btn-rematch')]);
  await A.page.waitForFunction((t) => window.__debug.state().phase === 'play' && window.__debug.state().startAt > t && document.querySelector('#result').hidden, old, { timeout: 20000 });
  await B.page.waitForFunction(() => window.__debug.state().phase === 'play' && document.querySelector('#result').hidden, null, { timeout: 20000 });
  check(true, 'rematch started a new game on both sides');

  await B.ctx.close();
  await A.page.waitForSelector('#result:not([hidden])', { timeout: 30000 });
  check((await A.page.textContent('#result .result-why')).includes('연결이 끊겼어요'), 'host wins by disconnect when the guest tab closes');

  const C = await open('C');
  await C.page.goto(srv.url + '/');
  await C.page.fill('#join-code', 'ZZZZ9');
  await C.page.click('#btn-join');
  await C.page.waitForFunction(() => document.querySelector('#toast').textContent.includes('방을 찾을 수 없어요'), null, { timeout: 20000 });
  check(true, 'unknown code shows "방을 찾을 수 없어요"');
} catch (e) {
  errors.push('FLOW: ' + e.message.split('\n')[0]);
}
await browser.close(); srv.close();
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log('two-player OK');
