/**
 * SunnyAnalytics.level / screen / firstWin.
 * No-op until analytics-config.js has a game key and a secret.
 * Opt-out is stored on this device and blocks every send.
 */

import { ANALYTICS } from './analytics-config.js';

const OPT_KEY = 'sunnyAnalytics.optOut';
const WIN_KEY = 'sunnyAnalytics.firstWin';

function browserStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function createAnalytics({ config = ANALYTICS, storage = browserStorage(), loadSdk } = {}) {
  let sdkPromise = null;
  let ready = null;

  function keysOn() {
    return !!(config.gameKey && config.secretKey);
  }

  function optedOut() {
    try {
      return storage?.getItem(OPT_KEY) === '1';
    } catch {
      return false;
    }
  }

  function load() {
    if (!keysOn() || optedOut()) return Promise.resolve(null);
    if (!sdkPromise) {
      const loader = loadSdk || defaultLoadSdk;
      sdkPromise = Promise.resolve()
        .then(() => loader())
        .then((ga) => {
          const api = ga?.GameAnalytics || ga?.gameanalytics?.GameAnalytics || globalThis.gameanalytics?.GameAnalytics;
          if (!api?.initialize) return null;
          api.configureBuild?.(config.build);
          api.setEnabledEventSubmission?.(true);
          api.initialize(config.gameKey, config.secretKey);
          ready = api;
          return api;
        })
        .catch(() => null);
    }
    return sdkPromise;
  }

  function status(name, api) {
    const root = api && (globalThis.gameanalytics || {});
    const enums = root.EGAProgressionStatus || {};
    if (name === 'start') return enums.Start ?? 'Start';
    if (name === 'complete') return enums.Complete ?? 'Complete';
    return enums.Fail ?? 'Fail';
  }

  function level(phase, id, score) {
    if (!keysOn() || optedOut() || !id) return;
    load().then((api) => {
      if (!api?.addProgressionEvent) return;
      const args = [status(phase, api), 'mangrove', String(id)];
      if (phase === 'complete' && Number.isFinite(score)) args.push(undefined, score);
      api.addProgressionEvent(...args);
    });
  }

  function screen(name) {
    if (!keysOn() || optedOut() || !name) return;
    load().then((api) => {
      api?.addDesignEvent?.(`quit:${name}`);
    });
  }

  function design(name) {
    if (!keysOn() || optedOut() || !name) return;
    load().then((api) => {
      api?.addDesignEvent?.(name);
    });
  }

  function firstWin(ms) {
    if (!keysOn() || optedOut()) return;
    try {
      if (storage?.getItem(WIN_KEY) === '1') return;
      storage?.setItem(WIN_KEY, '1');
    } catch {
      /* ignore */
    }
    load().then((api) => {
      api?.addDesignEvent?.('first_win_seconds', Math.max(0, Math.round((ms || 0) / 1000)));
    });
  }

  function setOptOut(value) {
    try {
      storage?.setItem(OPT_KEY, value ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (value && ready?.setEnabledEventSubmission) ready.setEnabledEventSubmission(false);
  }

  return {
    level,
    screen,
    design,
    firstWin,
    setOptOut,
    optedOut,
    enabled: keysOn,
  };
}

function defaultLoadSdk() {
  if (typeof document === 'undefined') return Promise.resolve(null);
  if (globalThis.gameanalytics) return Promise.resolve(globalThis.gameanalytics);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('./GameAnalytics.min.js', import.meta.url).href;
    script.async = true;
    script.onload = () => resolve(globalThis.gameanalytics || null);
    script.onerror = () => reject(new Error('analytics'));
    document.head.appendChild(script);
  });
}

export const SunnyAnalytics = createAnalytics();
if (typeof globalThis !== 'undefined') globalThis.SunnyAnalytics = SunnyAnalytics;
