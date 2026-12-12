/** First-session rules. One click from the title into the tiny creek. */

export function audioMuted(hostMute, soundOn) {
  if (hostMute === true) return true;
  return !soundOn;
}

/** First sound on the opening creek cannot be a misread. */
export function openingSound(protect, isGator) {
  if (!protect) return 'normal';
  return isGator ? 'protect' : 'safe';
}

export function welcomeLine(save) {
  if (!save?.firstSessionDone) return '';
  const parts = ['Welcome back.'];
  if (save.bestStreak) parts.push(`Best streak ${save.bestStreak}.`);
  else if (save.streak) parts.push(`Streak ${save.streak}.`);
  if (save.lastSummary && !save.bestStreak && !save.streak) parts.push(save.lastSummary);
  return parts.join(' ');
}

export function levelId(mode, board) {
  if (!board) return 'estuary';
  if (mode === 'lesson') return `lesson-${board.lesson}`;
  if (mode === 'daily') return `daily-${board.dateKey}`;
  if (mode === 'archive') return `archive-${board.dateKey}`;
  return `practice-${board.difficulty || 'creek'}`;
}
