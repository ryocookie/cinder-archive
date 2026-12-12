// Small synthesised WebAudio effects — page rustles, candle pops, bell
// tolls. No audio files. M toggles mute; the context starts lazily on
// the first user gesture so browsers never block it.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain = 0.08, delay = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const buffer = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * dur)), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const amp = ac.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    source.connect(filter).connect(amp).connect(ac.destination);
    source.start(t0);
  }

  const sounds = {
    card() { noise(0.08, 0.05); tone(520, 0.06, 'triangle', 0.05, 700); },
    strike() { noise(0.12, 0.1); tone(180, 0.14, 'sawtooth', 0.09, 70); },
    hit() { tone(120, 0.16, 'square', 0.09, 60); noise(0.1, 0.07); },
    power() { tone(392, 0.2, 'sine', 0.1); tone(587, 0.26, 'sine', 0.09, null, 0.08); tone(784, 0.3, 'sine', 0.07, null, 0.16); },
    turn() { tone(660, 0.08, 'triangle', 0.06, 880); },
    pickup() { tone(880, 0.09, 'sine', 0.08); tone(1175, 0.14, 'sine', 0.07, null, 0.07); },
    buy() { tone(988, 0.07, 'square', 0.05); tone(1319, 0.12, 'square', 0.04, null, 0.06); },
    heal() { tone(523, 0.25, 'sine', 0.08, 784); },
    upgrade() { tone(523, 0.12, 'triangle', 0.09); tone(659, 0.12, 'triangle', 0.09, null, 0.09); tone(784, 0.2, 'triangle', 0.09, null, 0.18); },
    relic() { tone(784, 0.3, 'sine', 0.1); tone(1047, 0.4, 'sine', 0.08, null, 0.1); },
    combat() { tone(196, 0.3, 'sawtooth', 0.07, 147); },
    boss() { tone(98, 0.6, 'sawtooth', 0.12, 65); tone(147, 0.6, 'sawtooth', 0.08, 98, 0.12); },
    victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, null, i * 0.09)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, null, i * 0.14)); },
    select() { tone(740, 0.05, 'triangle', 0.05); },
  };

  return {
    play(name) {
      try { sounds[name]?.(); } catch { /* audio is decoration; never break the game */ }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
  };
}
