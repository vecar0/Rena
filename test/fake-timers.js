// 손으로 돌리는 시계: advance(ms)는 그동안 울릴 타이머를 순서대로 부른다
export const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

export function fakeTimers() {
  let now = 0, id = 0;
  const q = [];
  return {
    now: () => now,
    setTimeout: (f, ms) => { q.push({ id: ++id, at: now + ms, f }); return id; },
    clearTimeout: (i) => { const k = q.findIndex((e) => e.id === i); if (k >= 0) q.splice(k, 1); },
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        q.sort((a, b) => a.at - b.at || a.id - b.id);
        if (!q.length || q[0].at > end) break;
        const e = q.shift();
        now = e.at;
        e.f();
        await flush();
      }
      now = end;
      await flush();
    },
  };
}
