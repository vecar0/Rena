// 실제 PeerJS(0.peerjs.com)로 두 브라우저가 대전: 방 만들기 → 링크로 참가 → 드래프트 → 10턴 해시 일치 → 기권 결과
// → 재대결 → 드래프트 → 한쪽 탭 닫기 재접속 대기 문구. 없는 코드로 참가하면 "방을 찾을 수 없어요".
import { serve, chromium } from './serve.mjs';
import { dbg, finishDraft, playOne } from './play-helpers.mjs';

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
  check((await A.page.textContent('#bar-opp .nm')) === '다라', 'host sees the guest name');

  await Promise.all([finishDraft(A.page), finishDraft(B.page)]);
  check((await dbg(A.page, () => window.__debug.stateHash())) === (await dbg(B.page, () => window.__debug.stateHash())), 'same state after draft');

  for (let t = 0; t < 10; t++) {
    const before = await dbg(A.page, () => window.__debug.state().turn);
    if ((await dbg(A.page, () => window.__debug.state().phase)) !== 'play') break;
    await Promise.all([playOne(A.page, t % 3), playOne(B.page, (t + 1) % 3)]);
    for (const P of [A, B]) await P.page.waitForFunction((b) => window.__debug.state().turn > b || window.__debug.state().phase === 'over', before, { timeout: 20000 });
    const ha = await dbg(A.page, () => window.__debug.stateHash()), hb = await dbg(B.page, () => window.__debug.stateHash());
    if (ha !== hb) { errors.push(`hash differs at turn ${before}`); break; }
  }
  check(!errors.some((e) => e.startsWith('hash')), 'state hashes matched every turn');
  await A.page.screenshot({ path: `${dir}/two-A.png` });

  if ((await dbg(A.page, () => window.__debug.state().phase)) === 'play') {
    A.page.once('dialog', (d) => d.accept());
    await A.page.click('#btn-resign');
  }
  for (const P of [A, B]) await P.page.waitForSelector('#result:not([hidden])', { timeout: 15000 });
  const ra = await A.page.textContent('#result .result-title'), rb = await B.page.textContent('#result .result-title');
  const ended = await dbg(A.page, () => window.__debug.state().result.reason);
  check(ended !== 'resign' || (ra === '패배' && rb === '승리'), `resign result A=${ra} B=${rb} (${ended})`);

  await Promise.all([A.page.click('#btn-rematch'), B.page.click('#btn-rematch')]);
  for (const P of [A, B]) await P.page.waitForFunction(() => window.__debug.state()?.phase === 'draft' && document.querySelector('#result').hidden, null, { timeout: 20000 });
  check(true, 'rematch reached a new draft on both sides');

  await B.ctx.close();
  await A.page.waitForFunction(() => /연결이 끊겼어요… \d+초 기다리는 중/.test(document.querySelector('#toast').textContent), null, { timeout: 30000 });
  check(true, 'host shows the reconnect wait after the guest tab closes');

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
