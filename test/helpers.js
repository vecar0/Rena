// Build a small MatchState for rule tests. spec: [side, kind, x, y]
export function mk(specs, { terrain = [], traits = { han: [], cho: [] }, gi = { han: 3, cho: 3 } } = {}) {
  const count = {};
  const pieces = specs.map(([side, kind, x, y]) => {
    const k = `${side}-${kind}`;
    const n = (count[k] = (count[k] ?? -1) + 1);
    return { id: `${k}-${n}`, side, kind, x, y, stuck: 0, outside: false };
  });
  return {
    matchId: 't', seed: 't', turn: 1, phase: 'play', pieces, terrain,
    players: {
      han: { side: 'han', gi: gi.han, traits: traits.han, idleStreak: 0 },
      cho: { side: 'cho', gi: gi.cho, traits: traits.cho, idleStreak: 0 },
    },
    draft: { offer: [], order: [], index: 0 }, result: null,
  };
}
export const sq = (list) => list.map(({ x, y }) => `${x},${y}`).sort();
export const has = (list, x, y) => list.some((p) => p.x === x && p.y === y);
