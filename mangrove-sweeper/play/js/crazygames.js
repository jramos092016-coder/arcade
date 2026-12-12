/**
 * CrazyGames SDK v3 hooks. Every call is a no-op when the SDK was not
 * injected by the host page. This file never loads a remote script.
 */

/** Host mute, or null when the SDK did not provide a setting. */
export function muteAudioFrom(sdk) {
  try {
    if (!sdk?.game?.settings || !('muteAudio' in sdk.game.settings)) return null;
    return !!sdk.game.settings.muteAudio;
  } catch {
    return null;
  }
}

export function audioMuted(hostMute, soundOn) {
  if (hostMute === true) return true;
  return !soundOn;
}

export function readSdk(scope) {
  const root = scope ?? (typeof globalThis !== 'undefined' ? globalThis : undefined);
  const sdk = root && root.CrazyGames && root.CrazyGames.SDK;
  return sdk || null;
}

export function createPlatform(getSdk = () => readSdk()) {
  const platform = {
    sdk: null,
    ready: false,
    async init() {
      let sdk = null;
      try {
        sdk = getSdk();
      } catch {
        sdk = null;
      }
      this.sdk = sdk;
      if (!sdk) return false;
      try {
        if (typeof sdk.init === 'function') await sdk.init();
      } catch {
        /* The host may already have initialized it. */
      }
      this.ready = true;
      return true;
    },
    gameplayStart() {
      try {
        this.sdk?.game?.gameplayStart?.();
      } catch {
        /* no-op */
      }
    },
    gameplayStop() {
      try {
        this.sdk?.game?.gameplayStop?.();
      } catch {
        /* no-op */
      }
    },
    bindMute(onChange) {
      if (!this.sdk?.game || typeof onChange !== 'function') return;
      const emit = (settings) => {
        try {
          onChange(!!(settings && settings.muteAudio));
        } catch {
          /* The game keeps its own mute when the host callback throws. */
        }
      };
      try {
        if (this.sdk.game.settings) emit(this.sdk.game.settings);
        if (typeof this.sdk.game.addSettingsChangeListener === 'function') {
          this.sdk.game.addSettingsChangeListener(emit);
        }
      } catch {
        /* No SDK means no override. */
      }
    },
    hasRewarded() {
      return typeof this.sdk?.ad?.requestAd === 'function';
    },
    requestRewarded() {
      const sdk = this.sdk;
      if (typeof sdk?.ad?.requestAd !== 'function') {
        return Promise.resolve(false);
      }
      return new Promise((resolve) => {
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          resolve(!!ok);
        };
        const timer = setTimeout(() => finish(false), 30000);
        const done = (ok) => {
          clearTimeout(timer);
          finish(ok);
        };
        try {
          const ret = sdk.ad.requestAd('rewarded', {
            adStarted: () => {},
            adFinished: () => done(true),
            adError: () => done(false),
          });
          if (ret && typeof ret.then === 'function') {
            ret.then((res) => {
              if (res === true || res?.success || res?.status === 'viewed') done(true);
              else if (res && res.status && res.status !== 'viewed') done(false);
            }).catch(() => done(false));
          }
        } catch {
          done(false);
        }
      });
    },
  };
  return platform;
}
