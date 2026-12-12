/**
 * One contextual line the first time a later mechanic is on the board.
 * Fish, roots, a zero, rewind, then the caution buoy.
 */

import { BIT, FACE, TERRAIN } from './board.js';

const ORDER = ['fish', 'roots', 'zero', 'rewind', 'flag'];

function gatorBehindRoot(board) {
  const { w, h, terrain, solution } = board;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (let i = 0; i < terrain.length; i++) {
    if (board.face[i] !== FACE.TIDE) continue;
    const r = Math.floor(i / w);
    const c = i % w;
    for (const [dr, dc] of dirs) {
      let rr = r + dr;
      let cc = c + dc;
      let blocked = false;
      while (rr >= 0 && cc >= 0 && rr < h && cc < w) {
        const j = rr * w + cc;
        if (terrain[j] === TERRAIN.MANGROVE) blocked = true;
        else if (blocked && solution[j] === BIT.GATOR) return true;
        rr += dr;
        cc += dc;
      }
    }
  }
  return false;
}

export function boardCues(board) {
  let fish = false;
  let zero = false;
  let flag = false;
  for (let i = 0; i < board.face.length; i++) {
    if (board.face[i] === FACE.FISH) fish = true;
    if (board.face[i] === FACE.TIDE && board.clueN[i] === 0) zero = true;
    if (board.solution[i] === BIT.GATOR && board.face[i] === FACE.HIDDEN) flag = true;
  }
  return {
    fish,
    roots: gatorBehindRoot(board),
    zero,
    rewind: (board.oysterTotal || 0) >= 2,
    flag,
  };
}

/** The first unseen cue this board actually contains, or null. */
export function nextCue(board, seen = {}) {
  const cues = boardCues(board);
  for (const id of ORDER) {
    if (cues[id] && !seen[id]) return id;
  }
  return null;
}
