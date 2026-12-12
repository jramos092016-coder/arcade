/**
 * Hand-authored lessons, one idea at a time. Clue numbers come from the map,
 * then the same no-guess solver used for generated charts has to finish them.
 */

import {
  BIT,
  FACE,
  TERRAIN,
  blankBoard,
  computeClueNumbers,
  evaluatePath,
  findSimpleTour,
  puzzleView,
  recount,
} from './board.js';
import { solve } from './solver.js';

const LESSON_DEFS = [
  {
    lesson: 1,
    title: 'The tide gauge',
    coach: 'A tide gauge counts sleeping gators in four straight lines. Roots and the edge of the map stop the look. This gauge can see only one pocket, and it reads 1, so that pocket is a gator. The harbor counted one oyster bed — the other dark pocket. Sound it, then paddle from the buoy to the dock.',
    rows: [
      '. . # . .',
      '# # T # #',
      '. . g . .',
      '. S # D .',
      '. . o . .',
    ],
  },
  {
    lesson: 2,
    title: 'Shoal fish',
    coach: 'A shoal fish counts oyster beds in the eight pockets around it. This fish reads 1, and only one neighbor is still dark. Sound that oyster. The other dark pocket is empty sand, safe to cross. A wake that reaches the dock without the oyster does not finish the trip.',
    rows: [
      '# # # # #',
      '# F o . #',
      '# . . e #',
      '# S . D #',
      '. . . . .',
    ],
  },
  {
    lesson: 3,
    title: 'Roots stop the tide',
    coach: 'Prop roots cut a line of sight. The gauge on the left reads 0: every pocket it can actually see is clear, even though a gator sleeps further along that same row, behind a root. The gauge on the right can see that gator. Sound the oyster and paddle the open channel.',
    rows: [
      'T . . # g',
      '. . . # T',
      'S . F o D',
      'e . . . .',
    ],
  },
  {
    lesson: 4,
    title: 'Lay the wake',
    coach: 'Tap the put-in buoy, then trace a wake through safe water, one pocket at a time, up, down, left, or right. Visit both open oyster beds and finish on the dock. Sleeping gators and roots are not for paddling. Tap a pocket already on the wake to rewind back to it.',
    rows: [
      'G . O . .',
      '. S . . O',
      '. . # . .',
      '. . . D .',
    ],
  },
  {
    lesson: 5,
    title: 'Read the estuary',
    coach: 'Two gauges, one fish, and the harbor notes. Each dark pocket follows from the numbers, including a gator the top gauge cannot see because roots block that line. One oyster is already open on the sandbar. The fish marks the other. Both belong on your wake.',
    rows: [
      '# # T # # g',
      '. . g . # T',
      '. S # . D #',
      '. . o F . .',
      '. O . . . e',
      '. . . . . .',
    ],
  },
  {
    lesson: 6,
    title: 'Gauge and fish',
    coach: 'Use both tools. The tide gauge can see only one pocket, and it reads 1, so that pocket is a gator. The fish reads 1, and only one neighbor is dark, so that pocket is the oyster. Sound it and paddle it to the dock.',
    rows: [
      '. . # . .',
      '# # T # #',
      '. . g . .',
      '. S # o F',
      '. . . . D',
    ],
  },
  {
    lesson: 7,
    title: 'Reading a zero',
    coach: 'A gauge that reads 0 is clear water. Nothing it can see is a gator. The fish still marks the oyster. Sound that bed and paddle the straight channel to the dock.',
    rows: [
      'T . . . .',
      '# # # # #',
      'S . o F D',
      'e . . . .',
    ],
  },
  {
    lesson: 8,
    title: 'A safe pocket',
    coach: 'You never have to guess. Follow the numbered chain: the gauge names the gator, the fish names the oyster, and the last dark pocket has to be sand. Sound that sand, then the oyster, and paddle home.',
    rows: [
      '. . # . .',
      '# # T # #',
      'e . g . .',
      '. S # D .',
      '. . o F .',
    ],
    chain: [[1, 2], [2, 2], [4, 3], [4, 2], [2, 0]],
  },
];

function parseRows(rows) {
  const raw = rows.map((row) => row.replace(/ /g, ''));
  const w = raw[0].length;
  const h = raw.length;
  if (raw.some((row) => row.length !== w)) {
    throw new Error('A lesson map is ragged.');
  }
  return { w, h, raw };
}

export function compileLesson(def) {
  const { w, h, raw } = parseRows(def.rows);
  const board = blankBoard(w, h);
  board.lesson = def.lesson;
  board.title = def.title;
  board.coach = def.coach;
  board.difficulty = 'lesson';
  board.seed = def.lesson;

  const glyph = {
    '#': 'mangrove',
    '.': 'sand',
    S: 'start',
    D: 'dock',
    T: 'tide',
    F: 'fish',
    g: 'gator',
    o: 'oyster',
    e: 'empty',
    G: 'shownGator',
    O: 'shownOyster',
  };

  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const ch = raw[r][c];
      const kind = glyph[ch];
      const i = r * w + c;
      if (!kind) throw new Error(`Lesson ${def.lesson} has an unknown mark "${ch}".`);
      if (kind === 'mangrove') {
        board.terrain[i] = TERRAIN.MANGROVE;
      } else if (kind === 'start') {
        board.terrain[i] = TERRAIN.START;
      } else if (kind === 'dock') {
        board.terrain[i] = TERRAIN.DOCK;
      } else if (kind === 'sand') {
        board.terrain[i] = TERRAIN.WATER;
        board.face[i] = FACE.SAND;
        board.solution[i] = BIT.EMPTY;
      } else if (kind === 'tide') {
        board.terrain[i] = TERRAIN.WATER;
        board.face[i] = FACE.TIDE;
        board.solution[i] = BIT.EMPTY;
      } else if (kind === 'fish') {
        board.terrain[i] = TERRAIN.WATER;
        board.face[i] = FACE.FISH;
        board.solution[i] = BIT.EMPTY;
      } else if (kind === 'gator') {
        board.terrain[i] = TERRAIN.WATER;
        board.face[i] = FACE.HIDDEN;
        board.solution[i] = BIT.GATOR;
      } else if (kind === 'oyster') {
        board.terrain[i] = TERRAIN.WATER;
        board.face[i] = FACE.HIDDEN;
        board.solution[i] = BIT.OYSTER;
      } else if (kind === 'empty') {
        board.terrain[i] = TERRAIN.WATER;
        board.face[i] = FACE.HIDDEN;
        board.solution[i] = BIT.EMPTY;
      } else if (kind === 'shownGator') {
        board.terrain[i] = TERRAIN.WATER;
        board.face[i] = FACE.GATOR;
        board.solution[i] = BIT.GATOR;
      } else if (kind === 'shownOyster') {
        board.terrain[i] = TERRAIN.WATER;
        board.face[i] = FACE.OYSTER;
        board.solution[i] = BIT.OYSTER;
      }
    }
  }

  let starts = 0;
  let docks = 0;
  for (let i = 0; i < w * h; i++) {
    if (board.terrain[i] === TERRAIN.START) starts++;
    if (board.terrain[i] === TERRAIN.DOCK) docks++;
  }
  if (starts !== 1 || docks !== 1) {
    throw new Error(`Lesson ${def.lesson} needs one put-in and one dock.`);
  }

  computeClueNumbers(board);
  recount(board);
  const tour = findSimpleTour(board);
  if (!tour || evaluatePath(board, tour.path) !== 'win') {
    throw new Error(`Lesson ${def.lesson} has no paddle route.`);
  }
  board.shortStrokes = tour.strokes;
  if (def.chain) board.chain = def.chain.map(([r, c]) => r * w + c);
  const result = solve(puzzleView(board));
  board.deduction = { chain: result.chain || 1, twoStep: result.twoStep || 0 };
  if (!result.solved || result.guessed) {
    throw new Error(`Lesson ${def.lesson} is not solved by deduction alone.`);
  }
  for (let i = 0; i < w * h; i++) {
    if (board.face[i] !== FACE.HIDDEN) continue;
    if (result.masks[i] !== board.solution[i]) {
      throw new Error(`Lesson ${def.lesson} deduction does not match the chart.`);
    }
  }
  return board;
}

export const LESSONS = LESSON_DEFS.map(compileLesson);
