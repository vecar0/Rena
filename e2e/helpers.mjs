// e2e 공용: 디버그 훅 부르기, 시작 기다리기, 준비된 내 말 하나 옮기기
export const dbg = (page, fn, arg) => page.evaluate(fn, arg);

export async function waitStart(page) {
  await page.waitForFunction(() => window.__debug?.state()?.phase === 'play' && window.__debug.now() >= window.__debug.state().startAt + 50, null, { timeout: 15000 });
}

// 준비된 내 말을 눌러 첫 합법 칸으로 보낸다. 옮긴 말 id와 목적지를 돌려준다(못 옮기면 null)
export async function playMove(page, { tap = false } = {}) {
  const ids = await dbg(page, () => {
    const d = window.__debug, s = d.state();
    return s.pieces.filter((p) => p.side === d.mySide() && p.readyAt <= d.now() && p.kind !== 'king').map((p) => p.id);
  });
  for (const id of ids) {
    const p = await dbg(page, (id) => window.__debug.state().pieces.find((q) => q.id === id), id);
    if (!p) continue;
    const at = await dbg(page, ([x, y]) => window.__debug.clientOf(x, y), [p.x, p.y]);
    if (tap) await page.touchscreen.tap(at.x, at.y); else await page.mouse.click(at.x, at.y);
    const legal = await dbg(page, () => window.__debug.legal());
    if (!legal.length) continue;
    const to = legal[legal.length - 1];
    const c = await dbg(page, ([x, y]) => window.__debug.clientOf(x, y), [to.x, to.y]);
    if (tap) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
    return { id, to };
  }
  return null;
}

export async function movedTo(page, id, to, timeout = 3000) {
  await page.waitForFunction(([id, x, y]) => {
    const p = window.__debug.state().pieces.find((q) => q.id === id);
    return !p || (p.x === x && p.y === y);
  }, [id, to.x, to.y], { timeout });
}
