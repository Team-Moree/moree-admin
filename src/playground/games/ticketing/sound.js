const NOTES = {
  tap: [[520, 0.05]],
  tick: [[880, 0.06]],
  open: [[1175, 0.12], [1568, 0.22]],
  queue: [[440, 0.08], [660, 0.1]],
  captcha: [[660, 0.08], [880, 0.12]],
  seats: [[660, 0.08], [990, 0.12]],
  pay: [[784, 0.08], [1047, 0.14]],
  cancel: [[392, 0.16], [330, 0.2]],
  drop: [[1319, 0.08], [1568, 0.08]],
  bad: [[220, 0.12], [165, 0.18]],
  win: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]],
  lose: [[392, 0.18], [311, 0.18], [233, 0.3]],
};

export const createSound = () => {
  let ctx = null;
  let on = false;

  return {
    set: (next) => {
      on = next;
      if (!on) return;
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx ??= new Context();
      ctx.resume().catch(() => {});
    },
    play: (name) => {
      if (!on || !ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      let at = ctx.currentTime;
      NOTES[name].forEach(([pitch, length]) => {
        const tone = ctx.createOscillator();
        const volume = ctx.createGain();
        tone.type = name === 'bad' ? 'square' : 'triangle';
        tone.frequency.value = pitch;
        volume.gain.setValueAtTime(name === 'bad' ? 0.05 : 0.12, at);
        volume.gain.exponentialRampToValueAtTime(0.001, at + length);
        tone.connect(volume).connect(ctx.destination);
        tone.start(at);
        tone.stop(at + length);
        at += length * 0.8;
      });
    },
    close: () => {
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
};
