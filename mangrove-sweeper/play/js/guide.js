/**
 * One-cell-at-a-time steps for the opening creek.
 * Only the pointed-at cell advances the tutorial.
 */

import { BIT, FACE, TERRAIN, evaluatePath } from './board.js';

function findCell(board, pred) {
  for (let i = 0; i < board.terrain.length; i++) {
    if (pred(i)) return i;
  }
  return -1;
}

/** Seven taps on lesson 1: gauge, sound, then the short wake to the dock. */
export function openingSteps(board) {
  const w = board.w;
  const tide = findCell(board, (i) => board.face[i] === FACE.TIDE);
  const oyster = findCell(board, (i) => board.solution[i] === BIT.OYSTER && board.face[i] === FACE.HIDDEN);
  const start = findCell(board, (i) => board.terrain[i] === TERRAIN.START);
  const dock = findCell(board, (i) => board.terrain[i] === TERRAIN.DOCK);
  const steps = [
    { id: 'gauge', index: tide },
    { id: 'sound', index: oyster },
    { id: 'buoy', index: start },
    { id: 'sand', index: start + w },
    { id: 'bed', index: oyster },
    { id: 'channel', index: oyster + 1 },
    { id: 'dock', index: dock },
  ];
  if (steps.some((step) => step.index < 0 || step.index >= board.terrain.length)) {
    throw new Error('The opening creek is missing a tutorial cell.');
  }
  const path = steps.slice(2).map((step) => step.index);
  if (evaluatePath(board, path) !== 'win') {
    throw new Error('The opening wake does not reach the dock.');
  }
  return steps;
}

export function createGuide(steps) {
  let cursor = 0;
  let status = 'active';
  return {
    status: () => status,
    step: () => (status === 'active' ? steps[cursor] : null),
    index: () => cursor,
    length: steps.length,
    allows(cell) {
      return status === 'active' && cell === steps[cursor].index;
    },
    act(cell) {
      if (status !== 'active' || cell !== steps[cursor].index) return 'blocked';
      cursor += 1;
      if (cursor >= steps.length) {
        status = 'done';
        return 'complete';
      }
      return 'next';
    },
    skip() {
      if (status !== 'active') return status;
      status = 'skipped';
      return 'skip';
    },
  };
}
