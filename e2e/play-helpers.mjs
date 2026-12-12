// e2e 공용: 드래프트 자동 선택과 한 턴 두기 (window.__debug 사용, ?debug 필요)
export const dbg = (page, fn, arg) => page.evaluate(fn, arg);

export async function finishDraft(page) {
  for (let i = 0; i < 120 && (await dbg(page, () => window.__debug.state()?.phase)) !== 'play'; i++) {
    const card = await page.$('#draft-cards .card[data-trait]:not([disabled])');
    if (card) await card.click().catch(() => {});
    await page.waitForTimeout(250);
  }
}

// 갈 곳이 있는 내 말을 하나 골라 첫 합법 칸으로 보내고, 공격 기세 atk를 걸고 확정한다.
export async function playOne(page, atk = 1) {
  await page.waitForFunction(() => !document.querySelector('#btn-lock').disabled, null, { timeout: 20000 });
  const ids = await dbg(page, () => window.__debug.state().pieces.filter((p) => p.side === window.__debug.mySide()).map((p) => p.id));
  for (const id of ids.sort(() => 0.5 - Math.random())) {
    const p = await dbg(page, (id) => window.__debug.state().pieces.find((q) => q.id === id), id);
    if (!p) continue;
    const at = await dbg(page, ([x, y]) => window.__debug.clientOf(x, y), [p.x, p.y]);
    await page.mouse.click(at.x, at.y);
    const legal = await dbg(page, () => window.__debug.legal());
    if (!legal.length) { await page.mouse.click(at.x, at.y); continue; }
    const to = await dbg(page, ([x, y]) => window.__debug.clientOf(x, y), [legal[0].x, legal[0].y]);
    await page.mouse.click(to.x, to.y);
    break;
  }
  const b = await page.$(`#bet-atk button[data-v="${atk}"]:not([disabled])`);
  if (b) await b.click();
  await page.click('#btn-lock');
}
