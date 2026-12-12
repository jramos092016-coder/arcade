/**
 * CrazyGames SDK v3 adapter.
 * The host page may inject the SDK. This build never loads it and never
 * calls the network. Without a host SDK every method is a safe no-op,
 * and the optional 2x harvest boost stays hidden.
 */

export function effectiveMuted(playerMuted, hostMuted) {
  return !!(hostMuted || playerMuted);
}

function readHostMute(value) {
  if (typeof value === "boolean") return value;
  if (value && typeof value.muteAudio === "boolean") return value.muteAudio;
  return false;
}

export function createSdk() {
  let sdk = null;
  let available = false;
  let playing = false;
  let hostMuted = false;
  let muteListener = null;

  function publishMute(next) {
    hostMuted = !!next;
    if (muteListener) muteListener(hostMuted);
  }

  function call(fn) {
    try {
      fn();
    } catch (err) {
      /* The host SDK is optional. Gameplay must continue. */
    }
  }

  return {
    get available() {
      return available;
    },
    async init() {
      try {
        const root = typeof window !== "undefined" ? window.CrazyGames : null;
        if (!root) return;
        const candidate = root.SDK || root;
        if (!candidate || typeof candidate.init !== "function") return;
        await candidate.init();
        sdk = candidate;
        available = true;
        bindHostMute();
      } catch (err) {
        sdk = null;
        available = false;
      }
    },
    gameplayStart() {
      if (!sdk || playing) return;
      playing = true;
      call(() => sdk.game?.gameplayStart?.());
    },
    gameplayStop() {
      if (!sdk || !playing) return;
      playing = false;
      call(() => sdk.game?.gameplayStop?.());
    },
    get hostMuted() {
      return available && hostMuted;
    },
    onHostMute(fn) {
      muteListener = fn;
      if (available) fn(hostMuted);
    },
    requestRewarded(onReward, onFail) {
      if (!available || typeof sdk?.ad?.requestAd !== "function") {
        onFail?.("unavailable");
        return;
      }
      this.gameplayStop();
      try {
        sdk.ad.requestAd("rewarded", {
          adStarted: () => {},
          adFinished: () => {
            this.gameplayStart();
            onReward?.();
          },
          adError: () => {
            this.gameplayStart();
            onFail?.("error");
          },
        });
      } catch (err) {
        this.gameplayStart();
        onFail?.("error");
      }
    },
  };

  function bindHostMute() {
    try {
      const game = sdk?.game;
      if (!game) return;
      if (game.settings) publishMute(readHostMute(game.settings));
      const listen = game.addSettingsChangeListener;
      if (typeof listen === "function") {
        listen.call(game, (settings) => publishMute(readHostMute(settings)));
      }
      if (typeof game.getSettings === "function") {
        Promise.resolve(game.getSettings()).then((settings) => publishMute(readHostMute(settings))).catch(() => {});
      }
    } catch (err) {
      /* Missing settings must not affect itch builds. */
    }
  }
}
