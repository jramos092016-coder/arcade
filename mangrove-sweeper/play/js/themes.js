/** Board looks. Numbers always sit on the same cream badge. */

import { PROGRESS } from './progress.js';

const badge = '#fff8ec';
const ink = '#14302c';

export const THEMES = {
  estuary: { id: 'estuary', title: 'Estuary', access: 'free', lagoon0: '#0a4e54', lagoon1: '#06343a', pool: '#083f46', hidden0: '#1c9aa0', hidden1: '#0c6c74', sand0: '#f0ddb4', sand1: '#d7b888', leaf: '#145c34', badge, ink },
  contrast: { id: 'contrast', title: 'High contrast', access: 'free', lagoon0: '#041416', lagoon1: '#02090a', pool: '#062022', hidden0: '#0e7490', hidden1: '#083344', sand0: '#fff4d6', sand1: '#f5e0a8', leaf: '#166534', badge, ink },
  colorblind: { id: 'colorblind', title: 'Colorblind safe', access: 'free', lagoon0: '#1e3a5f', lagoon1: '#0f2744', pool: '#16324f', hidden0: '#3b82f6', hidden1: '#1d4ed8', sand0: '#fde68a', sand1: '#f5c542', leaf: '#0f766e', badge, ink },
  dawn: { id: 'dawn', title: 'Dawn', access: 'stars', stars: 10, lagoon0: '#9a5b4a', lagoon1: '#6b3a42', pool: '#7a4650', hidden0: '#e7a08a', hidden1: '#c47b78', sand0: '#fff1d6', sand1: '#f3d2a4', leaf: '#3f6b45', badge, ink },
  lagoon: { id: 'lagoon', title: 'Lagoon', access: 'stars', stars: 25, lagoon0: '#0f766e', lagoon1: '#115e59', pool: '#134e4a', hidden0: '#5eead4', hidden1: '#14b8a6', sand0: '#ecfccb', sand1: '#d9f99d', leaf: '#166534', badge, ink },
  dusk: { id: 'dusk', title: 'Dusk', access: 'stars', stars: 50, lagoon0: '#4c1d95', lagoon1: '#312e81', pool: '#3b2f6b', hidden0: '#818cf8', hidden1: '#6366f1', sand0: '#fde68a', sand1: '#fcd34d', leaf: '#065f46', badge, ink },
  storm: { id: 'storm', title: 'Storm', access: 'stars', stars: 90, lagoon0: '#334155', lagoon1: '#1e293b', pool: '#273449', hidden0: '#94a3b8', hidden1: '#64748b', sand0: '#e7e5e4', sand1: '#d6d3d1', leaf: '#3f6212', badge, ink },
  night: { id: 'night', title: 'Night water', access: 'tides', lagoon0: '#172554', lagoon1: '#0b1224', pool: '#111b36', hidden0: '#1e3a8a', hidden1: '#1e40af', sand0: '#e0e7ff', sand1: '#c7d2fe', leaf: '#14532d', badge, ink },
  sandbar: { id: 'sandbar', title: 'Sandbar', access: 'tides', lagoon0: '#0e7490', lagoon1: '#155e75', pool: '#164e63', hidden0: '#67e8f9', hidden1: '#22d3ee', sand0: '#ffedd5', sand1: '#fdba74', leaf: '#3f6212', badge, ink },
  copper: { id: 'copper', title: 'Copper', access: 'tides', lagoon0: '#7c2d12', lagoon1: '#431407', pool: '#5c2a1a', hidden0: '#fb923c', hidden1: '#ea580c', sand0: '#fef3c7', sand1: '#fcd34d', leaf: '#365314', badge, ink },
  glass: { id: 'glass', title: 'Glass', access: 'tides', lagoon0: '#155e75', lagoon1: '#164e63', pool: '#134e5a', hidden0: '#a5f3fc', hidden1: '#67e8f9', sand0: '#f8fafc', sand1: '#e2e8f0', leaf: '#047857', badge, ink },
  moon: { id: 'moon', title: 'Moon', access: 'tides', lagoon0: '#3f3f46', lagoon1: '#27272a', pool: '#323238', hidden0: '#d4d4d8', hidden1: '#a1a1aa', sand0: '#faf5ff', sand1: '#e9d5ff', leaf: '#3f6212', badge, ink },
};

export function relativeLuminance(hex) {
  const n = hex.replace('#', '');
  const ch = [0, 2, 4].map((i) => {
    const v = parseInt(n.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a, b) {
  const L1 = relativeLuminance(a);
  const L2 = relativeLuminance(b);
  const hi = Math.max(L1, L2);
  const lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}

export function themeById(id) {
  return THEMES[id] || THEMES.estuary;
}

export function availableThemes(starTotal, ownsTides) {
  return Object.values(THEMES).map((theme) => {
    let unlocked = theme.access === 'free';
    let reason = '';
    if (theme.access === 'stars') {
      const need = theme.stars ?? PROGRESS.starThemes.find((row) => row.id === theme.id)?.stars ?? 0;
      unlocked = starTotal >= need;
      reason = unlocked ? '' : `${need} stars`;
    }
    if (theme.access === 'tides') {
      unlocked = !!ownsTides;
      reason = unlocked ? '' : 'Tide Themes';
    }
    return { ...theme, unlocked, reason };
  });
}
