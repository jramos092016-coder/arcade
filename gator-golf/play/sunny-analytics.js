/* No-op until analytics-config.js has a game key and a secret. Then it loads the bundled SDK. */
(function (root) {
  function gaSafe(v){return String(v).replace(/[^A-Za-z0-9 _\-\.\(\)!\?]/g,"_").slice(0,64);}
  var booted = null;
  var optedOut = false;

  function cfg() { return root.SUNNY_GA || {}; }
  function keysOn() {
    var c = cfg();
    return !!(c.gameKey && c.secretKey);
  }
  function boot() {
    if (!keysOn() || optedOut) return Promise.resolve(false);
    if (booted) return booted;
    booted = new Promise(function (resolve) {
      if (!root.document) { resolve(false); return; }
      var s = root.document.createElement("script");
      s.src = "vendor/GameAnalytics.min.js";
      s.onload = function () {
        try {
          var GA = root.gameanalytics.GameAnalytics;
          GA.setEnabledEventSubmission(!optedOut);
          GA.configureBuild(cfg().build || "5");
          GA.initialize(cfg().gameKey, cfg().secretKey);
          resolve(true);
        } catch (e) { resolve(false); }
      };
      s.onerror = function () { resolve(false); };
      root.document.head.appendChild(s);
    });
    return booted;
  }
  function send(fn) {
    if (!keysOn() || optedOut) return;
    boot().then(function (ok) {
      if (!ok || optedOut) return;
      try { fn(); } catch (e) {}
    });
  }

  root.SunnyAnalytics = {
    setOptOut: function (off) {
      optedOut = !!off;
      try {
        if (root.gameanalytics) root.gameanalytics.GameAnalytics.setEnabledEventSubmission(!optedOut);
      } catch (e) {}
    },
    level: function (status, id, score) {
      send(function () {
        var GA = root.gameanalytics.GameAnalytics;
        var S = root.gameanalytics.EGAProgressionStatus;
        var map = { start: S.Start, complete: S.Complete, fail: S.Fail };
        var st = map[status];
        if (!st) return;
        if (status === "complete" && score != null) GA.addProgressionEvent(st, "gator", gaSafe(id), undefined, score);
        else GA.addProgressionEvent(st, "gator", gaSafe(id));
      });
    },
    screen: function (name) {
      send(function () {
        root.gameanalytics.GameAnalytics.addDesignEvent("screen:" + name);
      });
    },
    firstWin: function (ms) {
      send(function () {
        root.gameanalytics.GameAnalytics.addDesignEvent("first_win", Math.round((ms || 0) / 1000));
      });
    },
    design: function (name) {
      send(function () {
        root.gameanalytics.GameAnalytics.addDesignEvent(String(name));
      });
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
