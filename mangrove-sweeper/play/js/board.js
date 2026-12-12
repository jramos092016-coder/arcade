/**
 * Mangrove Sweeper board model.
 *
 * Tide gauges count sleeping gators in four straight lines. A mangrove root
 * or the map edge stops a line. Shoal fish count oyster beds in the eight
 * surrounding pockets. The kayak must walk from the put-in to the dock on
 * safe water and visit every oyster, without retracing a pocket.
 */

export const TERRAIN = {
  WATER: 0,
  MANGROVE: 1,
  START: 2,
  DOCK: 3,
};

export const FACE = {
  HIDDEN: 0,
  SAND: 1,
  GATOR: 2,
  OYSTER: 3,
  TIDE: 4,
  FISH: 5,
};

export const BIT = {
  EMPTY: 1,
  GATOR: 2,
  OYSTER: 4,
};

export function blankBoard(w, h) {
  const n = w * h;
  return {
    w,
    h,
    terrain: new Uint8Array(n),
    face: new Uint8Array(n),
    clueN: new Int8Array(n),
    solution: new Uint8Array(n),
    gatorTotal: 0,
    oysterTotal: 0,
    shortStrokes: 0,
    seed: 0,
    roll: 0,
    difficulty: '',
    title: '',
    coach: '',
    lesson: 0,
    dateKey: '',
  };
}

export function index(w, r, c) {
  return r * w + c;
}

export function rowOf(w, i) {
  return Math.floor(i / w);
}

export function colOf(w, i) {
  return i % w;
}

export function manhattan(w, a, b) {
  return Math.abs(rowOf(w, a) - rowOf(w, b)) + Math.abs(colOf(w, a) - colOf(w, b));
}

export function isOrtho(w, a, b) {
  return manhattan(w, a, b) === 1;
}

export function neigh4(w, h, i) {
  const r = rowOf(w, i);
  const c = colOf(w, i);
  const out = [];
  if (r > 0) out.push(i - w);
  if (r + 1 < h) out.push(i + w);
  if (c > 0) out.push(i - 1);
  if (c + 1 < w) out.push(i + 1);
  return out;
}

export function neigh8(w, h, i) {
  const r = rowOf(w, i);
  const c = colOf(w, i);
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < h && cc < w) out.push(rr * w + cc);
    }
  }
  return out;
}

/** Cells a tide gauge can see. Mangroves and the border stop each line. */
export function rayIndices(board, i) {
  const { w, h, terrain } = board;
  const r = rowOf(w, i);
  const c = colOf(w, i);
  const out = [];
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of dirs) {
    let rr = r + dr;
    let cc = c + dc;
    while (rr >= 0 && cc >= 0 && rr < h && cc < w) {
      const j = rr * w + cc;
      if (terrain[j] === TERRAIN.MANGROVE) break;
      out.push(j);
      rr += dr;
      cc += dc;
    }
  }
  return out;
}

export function tideTotal(board, i) {
  let n = 0;
  for (const j of rayIndices(board, i)) {
    if (board.solution[j] === BIT.GATOR) n++;
  }
  return n;
}

export function fishTotal(board, i) {
  let n = 0;
  for (const j of neigh8(board.w, board.h, i)) {
    if (board.solution[j] === BIT.OYSTER) n++;
  }
  return n;
}

export function computeClueNumbers(board) {
  const n = board.w * board.h;
  for (let i = 0; i < n; i++) {
    if (board.face[i] === FACE.TIDE) board.clueN[i] = tideTotal(board, i);
    else if (board.face[i] === FACE.FISH) board.clueN[i] = fishTotal(board, i);
    else board.clueN[i] = 0;
  }
}

export function recount(board) {
  let g = 0;
  let o = 0;
  for (let i = 0; i < board.solution.length; i++) {
    if (board.solution[i] === BIT.GATOR) g++;
    else if (board.solution[i] === BIT.OYSTER) o++;
  }
  board.gatorTotal = g;
  board.oysterTotal = o;
}

/** What the solver is allowed to see. The solution array is omitted. */
export function puzzleView(board) {
  return {
    w: board.w,
    h: board.h,
    terrain: board.terrain,
    face: board.face,
    clueN: board.clueN,
    gatorTotal: board.gatorTotal,
    oysterTotal: board.oysterTotal,
  };
}

export function isSafeTrue(board, i) {
  if (board.terrain[i] === TERRAIN.MANGROVE) return false;
  if (board.solution[i] === BIT.GATOR) return false;
  return true;
}

/**
 * Shortest simple walk (no revisited pocket) from put-in to dock through
 * every oyster. Returns null when none is found within the node budget.
 */
export const TOUR_BUDGET = 12000;

export function findSimpleTour(board, nodeLimit = TOUR_BUDGET) {
  const { w, h, terrain, solution } = board;
  const n = w * h;
  let start = -1;
  let dock = -1;
  const oysterAt = new Int8Array(n);
  oysterAt.fill(-1);
  const oysters = [];
  for (let i = 0; i < n; i++) {
    if (terrain[i] === TERRAIN.START) start = i;
    else if (terrain[i] === TERRAIN.DOCK) dock = i;
    if (solution[i] === BIT.OYSTER) {
      oysterAt[i] = oysters.length;
      oysters.push(i);
    }
  }
  if (start < 0 || dock < 0) return null;
  const full = (1 << oysters.length) - 1;
  const passable = (i) => terrain[i] !== TERRAIN.MANGROVE && solution[i] !== BIT.GATOR;

  const heat = (i, mask) => {
    let best = 99;
    let pending = false;
    for (let k = 0; k < oysters.length; k++) {
      if (mask & (1 << k)) continue;
      pending = true;
      const d = manhattan(w, i, oysters[k]);
      if (d < best) best = d;
    }
    if (!pending) best = manhattan(w, i, dock);
    return best;
  };

  const visited = new Uint8Array(n);
  const path = [];
  let best = null;
  let nodes = 0;

  function dfs(i, mask) {
    if (best && path.length >= best.length) return;
    if (nodes++ > nodeLimit) return;
    if (oysterAt[i] >= 0) mask |= 1 << oysterAt[i];
    path.push(i);
    visited[i] = 1;
    if (mask === full && terrain[i] === TERRAIN.DOCK) {
      best = path.slice();
    } else {
      const nbrs = neigh4(w, h, i).filter((j) => !visited[j] && passable(j));
      nbrs.sort((a, b) => heat(a, mask) - heat(b, mask));
      for (const j of nbrs) {
        dfs(j, mask);
        if (nodes > nodeLimit) break;
      }
    }
    visited[i] = 0;
    path.pop();
  }

  dfs(start, 0);
  if (!best) return null;
  return { path: best, strokes: best.length - 1 };
}

/** 'win' | 'need-oyster' | 'building' | 'empty' | 'invalid' */
export function evaluatePath(board, path) {
  if (!path || path.length === 0) return 'empty';
  if (board.terrain[path[0]] !== TERRAIN.START) return 'invalid';
  const seen = new Set();
  for (let k = 0; k < path.length; k++) {
    const i = path[k];
    if (seen.has(i)) return 'invalid';
    seen.add(i);
    if (k > 0 && !isOrtho(board.w, path[k - 1], i)) return 'invalid';
    if (!isSafeTrue(board, i)) return 'invalid';
  }
  let missing = 0;
  for (let i = 0; i < board.solution.length; i++) {
    if (board.solution[i] === BIT.OYSTER && !seen.has(i)) missing++;
  }
  const atDock = board.terrain[path[path.length - 1]] === TERRAIN.DOCK;
  if (atDock && missing === 0) return 'win';
  if (atDock && missing > 0) return 'need-oyster';
  return 'building';
}
