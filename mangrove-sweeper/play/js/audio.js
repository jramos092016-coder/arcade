/** Small synthesized estuary sounds. Nothing loads from the network. */

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ac() {
    if (muted || typeof AudioContext === 'undefined') return null;
    try {
      if (!ctx) ctx = new AudioContext();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, gain, delay = 0, slide = 0) {
    const a = ac();
    if (!a) return;
    try {
      const t = a.currentTime + delay;
      const osc = a.createOscillator();
      const amp = a.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slide > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(48, slide), t + dur);
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(gain, t + 0.018);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(amp);
      amp.connect(a.destination);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch {
      /* A missing audio device should stay silent. */
    }
  }

  return {
    setMuted(value) {
      muted = !!value;
    },
    sand() {
      tone(494, 0.09, 'sine', 0.045);
      tone(740, 0.08, 'sine', 0.03, 0.045);
    },
    oyster() {
      [659, 880, 1174].forEach((freq, i) => tone(freq, 0.14, 'sine', 0.05, i * 0.055));
    },
    flag() {
      tone(196, 0.07, 'triangle', 0.04);
    },
    mistake() {
      tone(392, 0.22, 'sine', 0.04, 0, 180);
    },
    paddle() {
      tone(262, 0.05, 'sine', 0.028);
    },
    win() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.24, 'triangle', 0.05, i * 0.11));
    },
  };
}
