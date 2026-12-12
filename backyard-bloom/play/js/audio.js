/**
 * Soft synthesized audio. No samples, no network.
 * An ambient pad, a sun-shower hiss, and a few garden tones.
 */

export function createAudio() {
  let ctx = null;
  let master = null;
  let ambient = null;
  let rainGain = null;
  let muted = false;
  let started = false;

  function context() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(ctx.destination);
    }
    master.gain.value = muted ? 0 : 0.85;
    return ctx;
  }

  function startBed() {
    if (!ctx || started) return;
    started = true;
    ambient = ctx.createGain();
    ambient.gain.value = 0.0001;
    ambient.connect(master);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 640;
    filter.connect(ambient);

    for (const freq of [220, 277.18, 329.63]) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = freq === 220 ? 0.22 : 0.09;
      osc.connect(gain);
      gain.connect(filter);
      osc.start();
    }

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.03;
    lfo.connect(lfoGain);
    lfoGain.connect(ambient.gain);
    lfo.start();
    ambient.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 1.6);

    const seconds = 2;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 2026;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807 + 11) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "highpass";
    band.frequency.value = 700;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    noise.connect(band);
    band.connect(rainGain);
    rainGain.connect(master);
    noise.start();
  }

  function tone(freq, dur, type, volume, delay = 0) {
    const c = context();
    if (!c || muted) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  return {
    setMuted(next) {
      muted = !!next;
      if (master) master.gain.value = muted ? 0 : 0.85;
    },
    get muted() {
      return muted;
    },
    resume() {
      const c = context();
      if (!c) return;
      if (c.state === "suspended") c.resume();
      startBed();
    },
    setWeather(raining) {
      if (!rainGain || !ctx || muted) return;
      rainGain.gain.setTargetAtTime(raining ? 0.045 : 0, ctx.currentTime, 0.35);
    },
    click() {
      tone(560, 0.05, "sine", 0.035);
    },
    plant() {
      tone(392, 0.08, "triangle", 0.04);
      tone(588, 0.1, "sine", 0.03, 0.05);
    },
    water() {
      tone(240, 0.09, "sine", 0.03);
      tone(520, 0.07, "triangle", 0.02, 0.03);
    },
    bloom() {
      tone(784, 0.16, "sine", 0.025);
    },
    harvest() {
      tone(523.25, 0.12, "sine", 0.05);
      tone(659.25, 0.14, "sine", 0.045, 0.07);
      tone(783.99, 0.16, "sine", 0.04, 0.13);
      tone(1046.5, 0.22, "triangle", 0.028, 0.18);
    },
    unlock() {
      tone(349.23, 0.1, "triangle", 0.045);
      tone(523.25, 0.14, "sine", 0.04, 0.08);
      tone(659.25, 0.18, "sine", 0.035, 0.15);
    },
    chirp() {
      const base = 1280 + (Date.now() % 500);
      tone(base, 0.06, "sine", 0.02);
      tone(base * 1.35, 0.08, "sine", 0.016, 0.05);
    },
  };
}
