/* SunnyAnalytics. No network and no SDK until sunny-analytics-config.js has both keys. */
(function (root) {
  var cfg = root.SUNNY_ANALYTICS_CONFIG || { gameKey: "", secretKey: "", build: "5" };
  var off = false;
  try { off = root.localStorage && root.localStorage.sunnyAnalyticsOff === "1"; } catch (e) {}
  var booted = null;

  function keysOn() { return !!(cfg.gameKey && cfg.secretKey); }
  function enabled() { return keysOn() && !off; }

  function boot() {
    if (!enabled()) return Promise.resolve(false);
    if (booted) return booted;
    booted = new Promise(function (res) {
      if (!root.document) { res(false); return; }
      var s = root.document.createElement("script");
      s.src = "vendor/GameAnalytics.min.js";
      s.onload = function () {
        try {
          var GA = root.gameanalytics.GameAnalytics;
          GA.setEnabledEventSubmission(true);
          GA.configureBuild(cfg.build || "5");
          GA.initialize(cfg.gameKey, cfg.secretKey);
          res(true);
        } catch (e) { res(false); }
      };
      s.onerror = function () { res(false); };
      root.document.head.appendChild(s);
    });
    return booted;
  }

  function send(fn) {
    if (!enabled()) return;
    boot().then(function (ok) { if (ok) { try { fn(); } catch (e) {} } });
  }

  var api = {
    level: function (kind, id, score) {
      send(function () {
        var S = root.gameanalytics.EGAProgressionStatus;
        var GA = root.gameanalytics.GameAnalytics;
        var status = kind === "complete" ? S.Complete : kind === "fail" ? S.Fail : S.Start;
        var pid = String(id).replace(/:/g, "_");
        if (kind === "complete" && score != null) GA.addProgressionEvent(status, "sunny", pid, undefined, score);
        else GA.addProgressionEvent(status, "sunny", pid);
      });
    },
    screen: function (name) {
      send(function () {
        root.gameanalytics.GameAnalytics.addDesignEvent("quit_" + String(name).replace(/:/g, "_"));
      });
    },
    firstWin: function (ms) {
      send(function () {
        root.gameanalytics.GameAnalytics.addDesignEvent("first_win_seconds", Math.round((ms || 0) / 1000));
      });
    },
    design: function (name) {
      send(function () {
        root.gameanalytics.GameAnalytics.addDesignEvent(String(name).replace(/:/g, "_"));
      });
    },
    setOptOut: function (value) {
      off = !!value;
      try { root.localStorage.sunnyAnalyticsOff = off ? "1" : "0"; } catch (e) {}
      if (off && root.gameanalytics && root.gameanalytics.GameAnalytics.setEnabledEventSubmission) {
        try { root.gameanalytics.GameAnalytics.setEnabledEventSubmission(false); } catch (e) {}
      }
    },
    optedOut: function () { return off; },
    enabled: enabled
  };
  if (typeof module !== "undefined") module.exports = api;
  root.SunnyAnalytics = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
