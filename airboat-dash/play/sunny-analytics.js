/* Airboat Dash analytics. No-op until analytics-config.js has a game key and a secret.
   GameAnalytics.min.js (MIT) is bundled and loaded only then. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.SunnyAnalytics = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  function gaSafe(v) { return String(v).replace(/[^A-Za-z0-9 _\-\.\(\)!\?]/g, "_").slice(0, 64); }
  var OPT = "ad_stats_off";
  var queue = [];
  var loading = false;
  var ready = false;
  var booted = false;

  function cfg() { return root.SUNNY_ANALYTICS || {}; }

  function keysReady() {
    var c = cfg();
    return !!(c.gameKey && c.secretKey);
  }

  function optedOut() {
    try { return localStorage.getItem(OPT) === "1"; } catch (e) { return false; }
  }

  function ga() {
    return root.gameanalytics && root.gameanalytics.GameAnalytics;
  }

  function setOptOut(on) {
    try {
      if (on) localStorage.setItem(OPT, "1");
      else localStorage.removeItem(OPT);
    } catch (e) {}
    if (on) queue.length = 0;
    var GA = ga();
    if (GA && GA.setEnabledEventSubmission) {
      try { GA.setEnabledEventSubmission(!on); } catch (e) {}
    }
    if (!on) boot();
  }

  function boot() {
    if (!keysReady() || optedOut()) return;
    var GA = ga();
    if (GA) { initSdk(); return; }
    if (booted || loading) return;
    if (!root.document || !root.document.createElement) return;
    booted = true;
    loading = true;
    var s = root.document.createElement("script");
    s.src = "GameAnalytics.min.js";
    s.async = true;
    s.onload = function () { loading = false; initSdk(); };
    s.onerror = function () { loading = false; booted = false; };
    (root.document.head || root.document.documentElement).appendChild(s);
  }

  function initSdk() {
    var GA = ga();
    if (!GA || ready) return;
    try {
      GA.configureBuild(String(cfg().build || "1.0.0"));
      GA.setEnabledEventSubmission(!optedOut());
      GA.initialize(String(cfg().gameKey), String(cfg().secretKey));
      ready = true;
      flush();
    } catch (e) { ready = false; }
  }

  function enqueue(fn) {
    if (!keysReady() || optedOut()) return;
    queue.push(fn);
    boot();
    if (ready) flush();
  }

  function flush() {
    var GA = ga();
    var enums = root.gameanalytics || {};
    if (!ready || !GA) return;
    while (queue.length) {
      try { queue.shift()(GA, enums.EGAProgressionStatus || {}); } catch (e) {}
    }
  }

  function progression(status, id, score) {
    enqueue(function (GA, S) {
      var name = status === "complete" ? S.Complete : status === "fail" ? S.Fail : S.Start;
      var step = gaSafe(id || "run");
      if (typeof score === "number") GA.addProgressionEvent(name, "run", step, undefined, score);
      else GA.addProgressionEvent(name, "run", step);
    });
  }

  function level(status, id, score) { progression(status, id, score); }

  function screen(name) {
    enqueue(function (GA) { GA.addDesignEvent("quit:" + String(name || "screen"), 1); });
  }

  function firstWin(ms) {
    enqueue(function (GA) { GA.addDesignEvent("first_win_seconds", Math.max(0, Math.round((ms || 0) / 1000))); });
  }

  function design(name) {
    enqueue(function (GA) { GA.addDesignEvent(String(name || "event"), 1); });
  }

  /* Run length and crash cause, sent beside the local ad_funnel bins. */
  function run(meters, cause, seconds) {
    enqueue(function (GA) {
      var m = Math.max(0, Math.round(meters || 0));
      GA.addDesignEvent("run:length", m);
      GA.addDesignEvent("crash:" + String(cause || "unknown"), m);
      if (typeof seconds === "number") GA.addDesignEvent("run:seconds", Math.max(0, Math.round(seconds)));
    });
  }

  return {
    level: level,
    screen: screen,
    firstWin: firstWin,
    design: design,
    run: run,
    setOptOut: setOptOut,
    optedOut: optedOut,
    enabled: keysReady
  };
});
