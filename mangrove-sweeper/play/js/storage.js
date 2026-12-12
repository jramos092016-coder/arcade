/** Progress, streaks, and in-progress charts live in localStorage only. */

const KEY = 'sunnyside.mangroveSweeper.v1';

export function defaultSave() {
  return {
    v: 1,
    sound: true,
    streak: 0,
    lastStreakDate: null,
    daily: {},
    practiceBest: { easy: null, medium: null, hard: null, expert: null },
    practiceClears: { easy: 0, medium: 0, hard: 0, expert: 0 },
    practiceRun: null,
    lessons: [false, false, false, false, false, false, false, false],
    archive: {},
    starBook: {},
    bestStreak: 0,
    graceLeft: 0,
    funnel: { lessons: {}, events: [] },
    theme: 'estuary',
    freeHints: {},
    firstSessionDone: false,
    lastSummary: '',
    hadWin: false,
    tutorial: { done: false, hints: {} },
  };
}

export function shapeSave(data) {
  const base = defaultSave();
  if (!data || data.v !== 1) return base;
  const hints = data.tutorial?.hints;
  return {
    ...base,
    ...data,
    practiceBest: { ...base.practiceBest, ...(data.practiceBest || {}) },
    practiceClears: { ...base.practiceClears, ...(data.practiceClears || {}) },
    lessons: padLessons(data.lessons),
    daily: data.daily && typeof data.daily === 'object' ? data.daily : {},
    archive: data.archive && typeof data.archive === 'object' ? data.archive : {},
    starBook: data.starBook && typeof data.starBook === 'object' ? data.starBook : {},
    funnel: {
      lessons: data.funnel?.lessons || {},
      events: Array.isArray(data.funnel?.events) ? data.funnel.events : [],
    },
    tutorial: {
      done: data.tutorial?.done === true,
      hints: hints && typeof hints === 'object' ? { ...hints } : {},
    },
  };
}

function padLessons(list) {
  const lessons = Array.isArray(list) ? list.slice(0, 8) : [];
  while (lessons.length < 8) lessons.push(false);
  return lessons;
}

export function loadSave() {
  try {
    if (typeof localStorage === 'undefined') return defaultSave();
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    return shapeSave(JSON.parse(raw));
  } catch {
    return defaultSave();
  }
}

export function writeSave(data) {
  try {
    if (typeof localStorage === 'undefined') return;
    const daily = data.daily || {};
    const keys = Object.keys(daily).sort();
    while (keys.length > 45) {
      delete daily[keys.shift()];
    }
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* Private mode and full disks should not break the paddle. */
  }
}
