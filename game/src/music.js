// Generative ambient music: two slow detuned pad voices and a filtered
// noise bed that sounds like water, with the filter opening a little as the
// day moves toward dusk. No files, no notes written down anywhere — the
// loop is built from oscillators. Starts only after a user gesture.

export function createMusic() {
  let ctx = null;
  let master = null;
  let started = false;
  let padNodes = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.0;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  return {
    // Begin the loop (call after a gesture). timeOfDay is 0 (dawn) to 1 (dusk).
    start(timeOfDay) {
      const c = ensure();
      if (!c || started) return;
      started = true;
      try {
        const t0 = c.currentTime;
        // Pad: a root and a fifth, slowly beating against each other.
        const freqs = [110, 164.81, 220.0];
        padNodes = freqs.map((f, i) => {
          const osc = c.createOscillator();
          osc.type = i === 2 ? 'triangle' : 'sine';
          osc.frequency.value = f;
          osc.detune.value = i === 0 ? -4 : 3;
          const g = c.createGain();
          g.gain.value = i === 2 ? 0.018 : 0.035;
          // Slow breathing: the pad swells and fades over ~14 seconds.
          const lfo = c.createOscillator();
          lfo.frequency.value = 1 / (13 + i * 3);
          const lfoGain = c.createGain();
          lfoGain.gain.value = 0.012;
          lfo.connect(lfoGain);
          lfoGain.connect(g.gain);
          osc.connect(g);
          g.connect(master);
          osc.start(t0);
          lfo.start(t0);
          return { osc, lfo, gain: g };
        });
        // Water bed: looped noise through a lowpass that wanders slowly.
        const len = c.sampleRate * 3;
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = last * 0.96 + white * 0.04;
          data[i] = last * 2.2;
        }
        const src = c.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        const waterGain = c.createGain();
        waterGain.gain.value = 0.05;
        const wander = c.createOscillator();
        wander.frequency.value = 1 / 23;
        const wanderGain = c.createGain();
        wanderGain.gain.value = 160;
        wander.connect(wanderGain);
        wanderGain.connect(filter.frequency);
        src.connect(filter);
        filter.connect(waterGain);
        waterGain.connect(master);
        src.start(t0);
        wander.start(t0);
        padNodes.push({ water: true });
        master.gain.linearRampToValueAtTime(0.5, t0 + 2.5);
        this.setTimeOfDay(timeOfDay ?? 0);
      } catch {
        started = false;
      }
    },
    // Shift the pad a little warmer as the day darkens (0 = dawn, 1 = dusk).
    setTimeOfDay(t) {
      if (!ctx || !master || !started) return;
      try {
        master.gain.setTargetAtTime(0.42 + t * 0.12, ctx.currentTime, 1.5);
      } catch { /* decoration only */ }
    },
    stop() {
      if (!ctx || !started) return;
      try {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      } catch { /* decoration only */ }
      started = false;
      padNodes = null;
    },
  };
}
