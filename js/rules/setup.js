import { makeRng } from './rng.js';
import { initialPieces, pieceAt } from './board.js';
import { GI, TRAIT_IDS } from './constants.js';

const TERRAIN_PAIRS = [['rock', 2], ['swamp', 1], ['spring', 1]];

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function assignSides(seed) {
  return makeRng(seed + ':sides')() < 0.5 ? { host: 'han', guest: 'cho' } : { host: 'cho', guest: 'han' };
}

export function createMatch(seed, matchId) {
  const rng = makeRng(seed);
  const pieces = initialPieces();
  // cho half rows 3..4; each pick is mirrored through the board centre
  const cells = [];
  for (let y = 3; y <= 4; y++) for (let x = 0; x < 9; x++) if (!pieceAt(pieces, x, y)) cells.push([x, y]);
  const picks = shuffle(cells, rng);
  const terrain = [];
  for (const [type, pairs] of TERRAIN_PAIRS) {
    for (let i = 0; i < pairs; i++) {
      const [x, y] = picks.pop();
      terrain.push({ x, y, type }, { x: 8 - x, y: 9 - y, type });
    }
  }
  const first = rng() < 0.5 ? 'han' : 'cho';
  const second = first === 'han' ? 'cho' : 'han';
  const player = (side) => ({ side, gi: GI.start, traits: [], idleStreak: 0 });
  return {
    matchId, seed, turn: 1, phase: 'draft', pieces, terrain,
    players: { han: player('han'), cho: player('cho') },
    draft: { offer: shuffle(TRAIT_IDS, rng).slice(0, 6), order: [first, second, second, first], index: 0 },
    result: null,
  };
}
