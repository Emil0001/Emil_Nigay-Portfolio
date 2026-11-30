// Optional synthesized sounds: no downloads, and no audio before user opt-in.
export function createWorldAudio() {
  let context: AudioContext | undefined;
  let enabled = false;
  let lastStep = 0;
  function note(
    frequency: number,
    duration: number,
    volume: number,
    delay = 0,
    type: OscillatorType = 'sine',
  ) {
    if (!enabled || !context || context.state !== 'running') return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator(),
      gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }
  return {
    toggle() {
      enabled = !enabled;
      if (enabled) {
        context ??= new AudioContext();
        void context.resume();
      } else if (context) void context.suspend();
      return enabled;
    },
    step(time: number, bridge: boolean) {
      if (time - lastStep < 290) return;
      lastStep = time;
      note(bridge ? 145 : 95, 0.065, 0.018, 0, 'triangle');
    },
    chime() {
      [659.25, 783.99].forEach((n, i) => note(n, 0.45, 0.035, i * 0.1));
    },
    dispose() {
      if (context) void context.close();
    },
  };
}
