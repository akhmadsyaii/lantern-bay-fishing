// Sound effects, synthesised with WebAudio — no audio files anywhere.
// The context is created lazily on the first user gesture (browsers block
// audio before one), and every method is a no-op until then, so headless
// runs and muted play never throw.

export function createSfx() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch { /* audio is decoration; never break the game */ }
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const g = c.createGain();
      g.gain.value = vol || 0.2;
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t0);
    } catch { /* see above */ }
  }

  return {
    // Call from any real gesture so the browser unlocks audio.
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() { tone(660, 0.07, 'triangle', 0.12); },
    cast() { noise(0.28, 0.16, 900); tone(320, 0.22, 'sine', 0.08, 140); },
    plip() { tone(880, 0.12, 'sine', 0.18, 320); noise(0.1, 0.1, 2400); },
    bite() { tone(520, 0.1, 'square', 0.14, 780); tone(780, 0.12, 'square', 0.12, 1040, 0.09); },
    reel() { tone(190 + Math.random() * 60, 0.05, 'triangle', 0.05); },
    splash() { noise(0.35, 0.22, 1600); },
    snap() { noise(0.18, 0.3, 3000); tone(180, 0.25, 'sawtooth', 0.16, 60); },
    catchFish() {
      tone(523, 0.12, 'triangle', 0.2);
      tone(659, 0.12, 'triangle', 0.2, null, 0.1);
      tone(784, 0.2, 'triangle', 0.22, null, 0.2);
    },
    surge() { tone(140, 0.5, 'sawtooth', 0.2, 420); noise(0.5, 0.2, 900); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, null, i * 0.13));
    },
    lose() {
      tone(392, 0.35, 'sine', 0.18, 330);
      tone(311, 0.5, 'sine', 0.16, 262, 0.3);
    },
    coin() { tone(1320, 0.08, 'sine', 0.1, 1760); },
  };
}
