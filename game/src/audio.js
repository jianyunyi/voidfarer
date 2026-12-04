// A tiny onboard synthesizer. Oscillators only; no samples or downloaded audio.
export function createAudio() {
  let context = null;
  let muted = false;
  function unlock() {
    if (muted) return;
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch { /* Silent flight remains playable when audio is unavailable. */ }
  }
  function note(frequency, offset, length, gain = 0.045, shape = 'sine') {
    if (!context || muted || context.state !== 'running') return;
    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(gain, start + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(envelope).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }
  return {
    unlock,
    get muted() { return muted; },
    toggle() { muted = !muted; if (!muted) unlock(); return muted; },
    play(event) {
      if (event.type === 'discovery') {
        [440, 554.365, 659.255, 880].forEach((frequency, i) => note(frequency, i * 0.1, 0.65));
      } else if (event.type === 'collect' || event.type === 'dock') {
        note(329.628, 0, 0.2, 0.035, 'triangle'); note(659.255, 0.12, 0.4);
      } else if (event.type === 'warning') {
        note(180, 0, 0.2, 0.035, 'triangle'); note(150, 0.25, 0.3, 0.03, 'triangle');
      } else if (event.type === 'end') {
        [330, 440, 660].forEach((frequency, i) => note(frequency, i * 0.18, 0.8));
      } else if (event.type === 'launch') {
        note(220, 0, 0.35, 0.03, 'triangle'); note(440, 0.15, 0.5);
      }
    },
  };
}
