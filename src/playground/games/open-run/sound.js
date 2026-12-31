export const createSound = () => {
  let context = null;
  let enabled = false;

  const ready = () => {
    if (!enabled) return null;
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume();
      return context;
    } catch {
      return null;
    }
  };

  const tone = (from, to, length, { type = 'square', volume = 0.05, delay = 0 } = {}) => {
    const audio = ready();
    if (!audio) return;
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  };

  const chord = (notes, gap, length, options) => {
    notes.forEach((note, index) => tone(note, note, length, { ...options, delay: index * gap }));
  };

  return {
    setEnabled: (value) => {
      enabled = value;
      if (value) ready();
    },
    jump: () => tone(320, 620, 0.12, { type: 'triangle', volume: 0.09 }),
    double: () => tone(520, 1040, 0.14, { type: 'triangle', volume: 0.09 }),
    land: () => tone(160, 70, 0.07, { type: 'sine', volume: 0.08 }),
    stick: (streak) => tone(660 * 2 ** (Math.min(streak, 14) / 14), 1320 * 2 ** (Math.min(streak, 14) / 14), 0.07, { volume: 0.035 }),
    near: () => chord([988, 1319], 0.05, 0.08, { volume: 0.04 }),
    knock: () => tone(220, 90, 0.12, { volume: 0.05 }),
    fever: () => chord([523, 659, 784, 1047, 1319], 0.07, 0.16, { volume: 0.05 }),
    checkpoint: () => chord([659, 784, 988, 1319], 0.1, 0.18, { type: 'triangle', volume: 0.09 }),
    crash: () => {
      tone(200, 45, 0.3, { type: 'sawtooth', volume: 0.09 });
      tone(90, 40, 0.35, { type: 'square', volume: 0.06 });
    },
  };
};

export const buzz = (pattern) => {
  try {
    if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(pattern);
  } catch {
    return false;
  }
  return true;
};
