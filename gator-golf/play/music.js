/* Gator Golf 1.9.0 background music: self-made, generated live with WebAudio (no audio files, no licence needed).
   Cheerful, light swamp-cozy loop: marimba-like plucks, soft bass and a shaker, ~96 BPM, 8 bars.
   Starts after the first tap/click/key (autoplay rules). Follows the game's sound toggle (save gg.snd),
   the CrazyGames mute and tab visibility. Modest volume. */
(function () {
  "use strict";
  var BPM = 96, STEP = 60 / BPM / 2; /* eighth notes */
  var VOL = 0.16;
  var ctx = null, master = null, timer = null, nextT = 0, step = 0, started = false;
  var N = { C2: 65.41, F2: 87.31, G2: 98.0, A2: 110.0, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0 };
  /* 8 bars x 8 eighths; chords per bar: C, Am, F, G, C, Am, F, G */
  var MEL = [
    "E5", null, "G5", "E5", "D5", null, "C5", null,   "A4", null, "C5", "E5", "D5", "C5", "A4", null,
    "F4", null, "A4", "C5", "D5", null, "C5", "A4",   "G4", null, "B4", "D5", "G5", "D5", "B4", null,
    "C5", "D5", "E5", null, "G5", null, "E5", "D5",   "C5", null, "A4", "C5", "E5", null, "C5", null,
    "A4", null, "C5", "D5", "C5", "A4", "G4", null,   "G4", "A4", "B4", "D5", "C5", null, null, null
  ];
  var BASS = ["C3", "A2", "F2", "G2", "C3", "A2", "F2", "G2"];
  var CHORD = [["E4", "G4"], ["C4", "E4"], ["A3", "C4"], ["B3", "D4"], ["E4", "G4"], ["C4", "E4"], ["A3", "C4"], ["B3", "D4"]];
  function soundOn() {
    try { var s = JSON.parse(localStorage.getItem("gg") || "{}"); if (s.snd === false) return false; } catch (e) {}
    var b = document.getElementById("snd");
    if (b && b.getAttribute("aria-pressed") === "true") return false;
    if (window.__portalMuted || window.__cgMuteAudio) return false;
    if (document.hidden) return false;
    return true;
  }
  function ensure() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
      master.connect(lp); lp.connect(ctx.destination);
    } catch (e) { return false; }
    return true;
  }
  function pluck(freq, t, dur, vol, type) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "triangle"; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function shaker(t, vol) {
    var len = Math.floor(ctx.sampleRate * 0.05), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = ctx.createBufferSource(); s.buffer = buf;
    var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 6000;
    var g = ctx.createGain(); g.gain.value = vol;
    s.connect(hp); hp.connect(g); g.connect(master); s.start(t);
  }
  function schedule() {
    if (!ctx) return;
    while (nextT < ctx.currentTime + 0.25) {
      var i = step % 64, bar = Math.floor(i / 8), e = i % 8;
      var m = MEL[i];
      if (m) { pluck(N[m], nextT, STEP * 1.6, 0.55, "triangle"); pluck(N[m] * 2, nextT, STEP * 0.6, 0.08, "sine"); }
      if (e === 0 || e === 4) pluck(N[BASS[bar]] * (e === 4 ? 1.5 : 1), nextT, STEP * 2.2, 0.5, "sine");
      if (e === 2 || e === 6) { var c = CHORD[bar]; pluck(N[c[0]], nextT, STEP * 1.2, 0.16, "sine"); pluck(N[c[1]], nextT, STEP * 1.2, 0.16, "sine"); }
      shaker(nextT, e % 2 ? 0.05 : 0.09);
      nextT += STEP; step++;
    }
  }
  function setLevel(on) {
    if (!ctx) return;
    try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(on ? VOL : 0, ctx.currentTime, 0.25); } catch (e) { master.gain.value = on ? VOL : 0; }
  }
  function tick() {
    if (!ctx) return;
    var on = soundOn();
    if (on && ctx.state === "suspended") ctx.resume().catch(function () {});
    setLevel(on);
    if (on) schedule();
    else nextT = Math.max(nextT, ctx.currentTime + 0.05);
  }
  function start() {
    if (started) return;
    if (!ensure()) return;
    started = true;
    if (ctx.state === "suspended") ctx.resume().catch(function () {});
    nextT = ctx.currentTime + 0.1; step = 0;
    timer = setInterval(tick, 80); tick();
  }
  ["pointerdown", "touchend", "mousedown", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, start, { passive: true, capture: true });
  });
  document.addEventListener("visibilitychange", function () { if (started) tick(); });
  window.GGMusic = { get started() { return started; }, soundOn: soundOn,
    state: function () { return ctx ? ctx.state : "none"; }, level: function () { return master ? master.gain.value : 0; } };
})();
