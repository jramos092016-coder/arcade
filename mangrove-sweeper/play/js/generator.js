/**
 * Builds estuary charts and keeps only those the deduction solver finishes
 * with every hidden pocket identified. No guess-search is used.
 */

import { mulberry32, mixSeed, randInt, shuffle } from './rng.js';
import {
  BIT,
  FACE,
  TERRAIN,
  blankBoard,
  computeClueNumbers,
  findSimpleTour,
  manhattan,
  neigh4,
  neigh8,
  puzzleView,
  rayIndices,
  recount,
} from './board.js';
import { solve } from './solver.js';
import { inDepthBand } from './progress.js';

const SPECS = {
  easy: { w: 6, h: 6, mangroves: 4, gators: 2, oysters: 2, minDist: 3, extra: 2 },
  medium: { w: 8, h: 8, mangroves: 7, gators: 4, oysters: 3, minDist: 4, extra: 1 },
  hard: { w: 8, h: 8, mangroves: 9, gators: 6, oysters: 3, minDist: 5, extra: 0 },
  daily: { w: 8, h: 8, mangroves: 7, gators: 4, oysters: 3, minDist: 4, extra: 1 },
  expert: { w: 10, h: 10, mangroves: 10, gators: 6, oysters: 3, minDist: 6, extra: 0 },
};

const NAMES = {
  easy: 'Easy creek',
  medium: 'Branching creek',
  hard: 'Deep estuary',
  daily: 'Daily estuary',
  expert: 'Expert creek',
};

function hiddenCount(board, cells) {
  let n = 0;
  for (const j of cells) if (board.face[j] === FACE.HIDDEN) n++;
  return n;
}

function pickKind(rng, board, i) {
  const tideN = hiddenCount(board, rayIndices(board, i));
  const fishN = hiddenCount(board, neigh8(board.w, board.h, i));
  if (tideN === 0 && fishN === 0) return null;
  if (tideN === 0) return FACE.FISH;
  if (fishN === 0) return FACE.TIDE;
  return rng() < 0.55 ? FACE.TIDE : FACE.FISH;
}

function masksMatch(board, result) {
  for (let i = 0; i < board.solution.length; i++) {
    if (board.terrain[i] !== TERRAIN.WATER) continue;
    if (board.face[i] !== FACE.HIDDEN) continue;
    if (result.masks[i] !== board.solution[i]) return false;
  }
  return true;
}

function deduce(board) {
  computeClueNumbers(board);
  recount(board);
  const result = solve(puzzleView(board));
  if (!result.solved || result.guessed || result.contradiction) return null;
  if (!masksMatch(board, result)) return null;
  return result;
}

function connectedWater(terrain, w, h) {
  const n = w * h;
  let start = -1;
  let water = 0;
  for (let i = 0; i < n; i++) {
    if (terrain[i] !== TERRAIN.MANGROVE) {
      water++;
      if (start < 0) start = i;
    }
  }
  if (start < 0) return false;
  const seen = new Uint8Array(n);
  const q = [start];
  seen[start] = 1;
  let reached = 0;
  while (q.length) {
    const i = q.pop();
    reached++;
    for (const j of neigh4(w, h, i)) {
      if (seen[j] || terrain[j] === TERRAIN.MANGROVE) continue;
      seen[j] = 1;
      q.push(j);
    }
  }
  return reached === water;
}

function safeAt(board, i) {
  return board.terrain[i] !== TERRAIN.MANGROVE && board.solution[i] !== BIT.GATOR;
}

function reachesAll(board) {
  const { w, h, terrain } = board;
  const n = w * h;
  let start = -1;
  let dock = -1;
  for (let i = 0; i < n; i++) {
    if (terrain[i] === TERRAIN.START) start = i;
    else if (terrain[i] === TERRAIN.DOCK) dock = i;
  }
  const seen = new Uint8Array(n);
  const q = [start];
  seen[start] = 1;
  while (q.length) {
    const i = q.pop();
    for (const j of neigh4(w, h, i)) {
      if (seen[j] || !safeAt(board, j)) continue;
      seen[j] = 1;
      q.push(j);
    }
  }
  if (!seen[dock]) return false;
  for (let i = 0; i < n; i++) {
    if (board.solution[i] === BIT.OYSTER && !seen[i]) return false;
  }
  return true;
}

function oystersOpen(board) {
  const { w, h } = board;
  for (let i = 0; i < board.solution.length; i++) {
    if (board.solution[i] !== BIT.OYSTER) continue;
    let degree = 0;
    for (const j of neigh4(w, h, i)) if (safeAt(board, j)) degree++;
    if (degree < 2) return false;
  }
  return true;
}

function layOut(rng, spec) {
  const { w, h } = spec;
  const n = w * h;
  const terrain = new Uint8Array(n);
  const order = [];
  for (let i = 0; i < n; i++) order.push(i);
  shuffle(rng, order);
  let placed = 0;
  for (const i of order) {
    if (placed >= spec.mangroves) break;
    if (terrain[i] === TERRAIN.MANGROVE) continue;
    terrain[i] = TERRAIN.MANGROVE;
    placed++;
    if (placed < spec.mangroves && rng() < 0.5) {
      const open = neigh4(w, h, i).filter((j) => terrain[j] === TERRAIN.WATER);
      if (open.length) {
        terrain[open[randInt(rng, open.length)]] = TERRAIN.MANGROVE;
        placed++;
      }
    }
  }
  if (!connectedWater(terrain, w, h)) return null;

  const water = [];
  for (let i = 0; i < n; i++) if (terrain[i] === TERRAIN.WATER) water.push(i);
  const need = spec.gators + spec.oysters + 6;
  if (water.length < need) return null;

  let start = -1;
  let dock = -1;
  for (let t = 0; t < 40 && start < 0; t++) {
    const a = water[randInt(rng, water.length)];
    const b = water[randInt(rng, water.length)];
    if (a !== b && manhattan(w, a, b) >= spec.minDist) {
      start = a;
      dock = b;
    }
  }
  if (start < 0) return null;

  const pool = water.filter((i) => i !== start && i !== dock);
  if (pool.length < spec.gators + spec.oysters) return null;

  for (let p = 0; p < 16; p++) {
    shuffle(rng, pool);
    const board = blankBoard(w, h);
    board.terrain.set(terrain);
    board.terrain[start] = TERRAIN.START;
    board.terrain[dock] = TERRAIN.DOCK;
    for (let g = 0; g < spec.gators; g++) {
      board.solution[pool[g]] = BIT.GATOR;
      board.face[pool[g]] = FACE.HIDDEN;
    }
    for (let o = 0; o < spec.oysters; o++) {
      const i = pool[spec.gators + o];
      board.solution[i] = BIT.OYSTER;
      board.face[i] = FACE.HIDDEN;
    }
    for (let k = spec.gators + spec.oysters; k < pool.length; k++) {
      board.solution[pool[k]] = BIT.EMPTY;
      board.face[pool[k]] = FACE.HIDDEN;
    }
    if (!oystersOpen(board)) continue;
    if (!reachesAll(board)) continue;
    const tour = findSimpleTour(board);
    if (!tour) continue;
    board.shortStrokes = tour.strokes;
    recount(board);
    return board;
  }
  return null;
}

function listHiddenEmpties(board) {
  const out = [];
  for (let i = 0; i < board.face.length; i++) {
    if (board.terrain[i] === TERRAIN.WATER && board.face[i] === FACE.HIDDEN && board.solution[i] === BIT.EMPTY) {
      out.push(i);
    }
  }
  return out;
}

function addClues(rng, board, spec) {
  const empties = listHiddenEmpties(board);
  shuffle(rng, empties);
  const added = [];

  for (const i of empties) {
    const kind = pickKind(rng, board, i);
    if (!kind) continue;
    board.face[i] = kind;
    added.push(i);
    if (added.length >= 3 && added.length % 2 === 0) {
      if (deduce(board)) break;
    }
  }

  if (!deduce(board)) {
    for (const i of empties) {
      if (board.face[i] !== FACE.HIDDEN) continue;
      board.face[i] = FACE.SAND;
      if (deduce(board)) break;
    }
  }
  if (!deduce(board)) return null;

  for (let k = added.length - 1; k >= 0; k--) {
    const i = added[k];
    if (board.face[i] !== FACE.TIDE && board.face[i] !== FACE.FISH) continue;
    const prev = board.face[i];
    board.face[i] = FACE.HIDDEN;
    if (deduce(board)) added.splice(k, 1);
    else board.face[i] = prev;
  }

  let tide = 0;
  let fish = 0;
  const pool = [];
  for (let i = 0; i < board.face.length; i++) {
    if (board.face[i] === FACE.TIDE) tide++;
    else if (board.face[i] === FACE.FISH) fish++;
    else if (board.solution[i] === BIT.EMPTY && board.terrain[i] === TERRAIN.WATER && board.face[i] !== FACE.TIDE && board.face[i] !== FACE.FISH) {
      pool.push(i);
    }
  }
  shuffle(rng, pool);
  if (!tide && pool.length) board.face[pool.pop()] = FACE.TIDE;
  if (!fish && pool.length) board.face[pool.pop()] = FACE.FISH;

  let extras = 0;
  while (extras < spec.extra && pool.length) {
    const i = pool.pop();
    if (board.face[i] === FACE.TIDE || board.face[i] === FACE.FISH) continue;
    const kind = pickKind(rng, board, i) || (extras % 2 === 0 ? FACE.TIDE : FACE.FISH);
    board.face[i] = kind;
    extras++;
  }

  const result = deduce(board);
  if (!result) return null;
  const hidden = board.face.reduce((n, f, i) => n + (f === FACE.HIDDEN && board.terrain[i] === TERRAIN.WATER ? 1 : 0), 0);
  if (hidden < board.gatorTotal + board.oysterTotal) return null;
  return result;
}

function attempt(rng, spec) {
  const board = layOut(rng, spec);
  if (!board) return null;
  const result = addClues(rng, board, spec);
  if (!result) return null;
  board.deduction = { chain: result.chain || 1, twoStep: result.twoStep || 0 };
  return board;
}

export function generate(difficulty, seed) {
  const spec = SPECS[difficulty];
  if (!spec) throw new Error(`Unknown creek: ${difficulty}`);
  const base = seed >>> 0;
  let fallback = null;
  for (let k = 0; k < 80; k++) {
    const rng = mulberry32(mixSeed(base, k));
    const board = attempt(rng, spec);
    if (!board) continue;
    board.seed = base;
    board.roll = k;
    board.difficulty = difficulty;
    board.title = NAMES[difficulty] || 'Estuary';
    if (!fallback) fallback = board;
    if (inDepthBand(difficulty, board.deduction)) return board;
  }
  if (fallback) return fallback;
  throw new Error(`No fully deduced ${difficulty} estuary for seed ${base}`);
}
