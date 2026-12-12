/**
 * Deduction solver. It never guesses: it only propagates counts, subset
 * differences, and single-pocket case elimination. A board is solvable
 * when every hidden pocket is forced to one identity.
 */

import { BIT, FACE, TERRAIN, neigh8, rayIndices } from './board.js';

const ALL = BIT.EMPTY | BIT.GATOR | BIT.OYSTER;

function isSingle(mask) {
  return mask > 0 && (mask & (mask - 1)) === 0;
}

function applyCount(scope, masks, bit, need) {
  if (need < 0) return false;
  let possible = 0;
  let forced = 0;
  const poss = [];
  const loose = [];
  for (let k = 0; k < scope.length; k++) {
    const i = scope[k];
    const m = masks[i];
    if (m & bit) {
      possible++;
      poss.push(i);
      if (m === bit) forced++;
      else loose.push(i);
    }
  }
  if (forced > need || possible < need) return false;
  if (forced === need) {
    let changed = false;
    for (const i of loose) {
      const next = masks[i] & ~bit;
      if (next === 0) return false;
      if (next !== masks[i]) {
        masks[i] = next;
        changed = true;
      }
    }
    return changed ? true : null;
  }
  if (possible === need) {
    let changed = false;
    for (const i of poss) {
      if (masks[i] !== bit) {
        masks[i] = bit;
        changed = true;
      }
    }
    return changed ? true : null;
  }
  return null;
}

function isSubset(scope, setB) {
  for (let k = 0; k < scope.length; k++) {
    if (!setB.has(scope[k])) return false;
  }
  return true;
}

function difference(scopeB, setA) {
  const diff = [];
  for (let k = 0; k < scopeB.length; k++) {
    if (!setA.has(scopeB[k])) diff.push(scopeB[k]);
  }
  return diff;
}

function propagate(constraints, masks) {
  let any = false;
  for (let guard = 0; guard < 64; guard++) {
    let changed = false;
    for (const c of constraints) {
      const r = applyCount(c.scope, masks, c.bit, c.need);
      if (r === false) return false;
      if (r === true) changed = true;
    }
    for (let a = 0; a < constraints.length; a++) {
      const A = constraints[a];
      if (A.scope.length === 0) continue;
      for (let b = 0; b < constraints.length; b++) {
        if (a === b) continue;
        const B = constraints[b];
        if (A.bit !== B.bit) continue;
        if (A.scope.length > B.scope.length) continue;
        if (!isSubset(A.scope, B.set)) continue;
        if (A.scope.length === B.scope.length) {
          if (A.need !== B.need) return false;
          continue;
        }
        const needDiff = B.need - A.need;
        if (needDiff < 0) return false;
        const diff = difference(B.scope, A.set);
        const r = applyCount(diff, masks, A.bit, needDiff);
        if (r === false) return false;
        if (r === true) changed = true;
      }
    }
    if (!changed) return any ? true : 'stable';
    any = true;
  }
  return false;
}

function bitsOf(mask) {
  const out = [];
  if (mask & BIT.EMPTY) out.push(BIT.EMPTY);
  if (mask & BIT.GATOR) out.push(BIT.GATOR);
  if (mask & BIT.OYSTER) out.push(BIT.OYSTER);
  return out;
}

/** Drop any identity that contradicts the current clues. Trials are restored. */
function eliminate(constraints, masks, vars) {
  const updates = [];
  for (const i of vars) {
    const m = masks[i];
    if (m === 0) return false;
    if (isSingle(m)) continue;
    const options = bitsOf(m);
    let keep = 0;
    for (const opt of options) {
      const snap = masks.slice();
      masks[i] = opt;
      const ok = propagate(constraints, masks);
      masks.set(snap);
      if (ok !== false) keep |= opt;
    }
    if (keep === 0) return false;
    if (keep !== m) updates.push([i, keep]);
  }
  if (updates.length === 0) return 'stable';
  for (const [i, keep] of updates) masks[i] = keep;
  return true;
}

function scopeFor(puzzle, origin, bitKnownFace, neighbors) {
  let known = 0;
  const scope = [];
  for (const j of neighbors) {
    if (puzzle.terrain[j] !== TERRAIN.WATER) continue;
    if (puzzle.face[j] === bitKnownFace) known++;
    else if (puzzle.face[j] === FACE.HIDDEN) scope.push(j);
  }
  return { need: puzzle.clueN[origin] - known, scope };
}

function allSingles(vars, masks) {
  for (const i of vars) {
    if (!isSingle(masks[i])) return false;
  }
  return true;
}

export function solve(puzzle) {
  const n = puzzle.w * puzzle.h;
  const masks = new Uint8Array(n);
  const vars = [];
  let shownG = 0;
  let shownO = 0;
  for (let i = 0; i < n; i++) {
    if (puzzle.terrain[i] !== TERRAIN.WATER) continue;
    if (puzzle.face[i] === FACE.GATOR) shownG++;
    else if (puzzle.face[i] === FACE.OYSTER) shownO++;
    else if (puzzle.face[i] === FACE.HIDDEN) {
      masks[i] = ALL;
      vars.push(i);
    }
  }
  const needG = puzzle.gatorTotal - shownG;
  const needO = puzzle.oysterTotal - shownO;
  if (needG < 0 || needO < 0) {
    return { solved: false, guessed: false, contradiction: true, masks };
  }

  const constraints = [
    { bit: BIT.GATOR, need: needG, scope: vars.slice() },
    { bit: BIT.OYSTER, need: needO, scope: vars.slice() },
  ];
  for (let i = 0; i < n; i++) {
    if (puzzle.face[i] === FACE.TIDE) {
      const built = scopeFor(puzzle, i, FACE.GATOR, rayIndices(puzzle, i));
      if (built.need < 0) {
        return { solved: false, guessed: false, contradiction: true, masks };
      }
      constraints.push({ bit: BIT.GATOR, need: built.need, scope: built.scope });
    } else if (puzzle.face[i] === FACE.FISH) {
      const built = scopeFor(puzzle, i, FACE.OYSTER, neigh8(puzzle.w, puzzle.h, i));
      if (built.need < 0) {
        return { solved: false, guessed: false, contradiction: true, masks };
      }
      constraints.push({ bit: BIT.OYSTER, need: built.need, scope: built.scope });
    }
  }
  for (const c of constraints) c.set = new Set(c.scope);

  const guardMax = vars.length * 4 + 8;
  let chain = 0;
  let twoStep = 0;
  const pack = (extra) => ({ ...extra, masks, chain, twoStep });
  for (let guard = 0; guard < guardMax; guard++) {
    const prop = propagate(constraints, masks);
    chain += 1;
    if (prop === false) {
      return pack({ solved: false, guessed: false, contradiction: true });
    }
    if (allSingles(vars, masks)) {
      return pack({ solved: true, guessed: false, contradiction: false });
    }
    const elim = eliminate(constraints, masks, vars);
    if (elim === false) {
      return pack({ solved: false, guessed: false, contradiction: true });
    }
    if (elim === 'stable') {
      return pack({ solved: false, guessed: true, contradiction: false });
    }
    twoStep += 1;
    chain += 1;
  }
  return pack({ solved: false, guessed: true, contradiction: false });
}
