/**
 * SunnyAnalytics. A no-op until analytics-config.js has a game key and a secret.
 * With keys, it loads the bundled GameAnalytics SDK once and sends progression events.
 */

import { ANALYTICS } from "./analytics-config.js";

const OPT_KEY = "backyard-bloom-analytics-opt-out";
let memoryOff = null;

function storageGet() {
  try {
    if (typeof localStorage !== "undefined") return localStorage.getItem(OPT_KEY) === "1";
  } catch (err) {
    /* Fall through to the in-memory flag. */
  }
  return memoryOff === true;
}

function storageSet(off) {
  memoryOff = !!off;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(OPT_KEY, off ? "1" : "0");
  } catch (err) {
    /* Private mode can refuse storage. The in-memory flag still applies. */
  }
}

export function createAnalytics(config = ANALYTICS) {
  let optedOut = storageGet();
  let loading = null;
  let ga = null;

  function keysReady() {
    return !!(config.gameKey && config.secretKey);
  }

  function active() {
    return keysReady() && !optedOut;
  }

  function loadSdk() {
    if (ga) return Promise.resolve(ga);
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = config.sdkUrl;
        script.async = true;
        script.onload = () => {
          const root = window.gameanalytics;
          const api = root && root.GameAnalytics;
          if (!api || typeof api.initialize !== "function") {
            reject(new Error("analytics-sdk"));
            return;
          }
          try {
            api.configureBuild(config.build || "1.0.0");
            api.setEnabledEventSubmission(true);
            api.initialize(config.gameKey, config.secretKey);
          } catch (err) {
            reject(err);
            return;
          }
          ga = { api, status: root.EGAProgressionStatus || { Start: 1, Complete: 2, Fail: 3 } };
          resolve(ga);
        };
        script.onerror = () => reject(new Error("analytics-sdk"));
        document.head.appendChild(script);
      }).catch(() => null);
    }
    return loading;
  }

  function send(fn) {
    if (!active()) return;
    loadSdk().then((api) => {
      if (!api || optedOut) return;
      try {
        fn(api);
      } catch (err) {
        /* Analytics must never break the yard. */
      }
    });
  }

  return {
    get enabled() {
      return active();
    },
    get optedOut() {
      return optedOut;
    },
    setOptOut(off) {
      optedOut = !!off;
      storageSet(optedOut);
      if (ga && ga.api && typeof ga.api.setEnabledEventSubmission === "function") {
        try {
          ga.api.setEnabledEventSubmission(!optedOut);
        } catch (err) {
          /* ignore */
        }
      }
    },
    level(kind, id, score) {
      const codeName = kind === "start" ? "Start" : kind === "complete" ? "Complete" : kind === "fail" ? "Fail" : "";
      if (!codeName || !id) return;
      send((loaded) => {
        const code = loaded.status[codeName];
        if (typeof score === "number") loaded.api.addProgressionEvent(code, "yard", String(id), undefined, score);
        else loaded.api.addProgressionEvent(code, "yard", String(id));
      });
    },
    screen(name) {
      if (!name) return;
      send((loaded) => loaded.api.addDesignEvent(`screen:${name}`));
    },
    firstWin(ms) {
      const seconds = Math.max(0, Math.round(Number(ms) / 1000));
      send((loaded) => loaded.api.addDesignEvent("first_win_seconds", seconds));
    },
    design(eventId) {
      if (!eventId) return;
      send((loaded) => loaded.api.addDesignEvent(String(eventId)));
    },
  };
}

export const SunnyAnalytics = createAnalytics();
if (typeof window !== "undefined") window.SunnyAnalytics = SunnyAnalytics;
