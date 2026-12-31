export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const NOTES = {
  tap: [[330, 0.04, 'square', 0.03]],
  block: [[140, 0.05, 'square', 0.05]],
  break: [[180, 0.1, 'sawtooth', 0.08], [520, 0.16, 'square', 0.06]],
  fever: [[523, 0.1, 'square', 0.07], [659, 0.1, 'square', 0.07], [880, 0.24, 'square', 0.07]],
  grab: [[988, 0.08, 'triangle', 0.1], [1319, 0.18, 'triangle', 0.1]],
  egg: [[740, 0.1, 'triangle', 0.08], [620, 0.1, 'triangle', 0.08]],
  crack: [[220, 0.05, 'square', 0.07]],
  hatch: [[660, 0.1, 'triangle', 0.1], [990, 0.25, 'triangle', 0.1]],
  win: [[523, 0.1, 'square', 0.07], [784, 0.1, 'square', 0.07], [1047, 0.3, 'square', 0.07]],
  lose: [[294, 0.16, 'triangle', 0.1], [196, 0.3, 'triangle', 0.1]],
};

export function createSound() {
  let context = null;
  let on = false;
  return {
    set(next) {
      on = next;
      const Audio = window.AudioContext ?? window.webkitAudioContext;
      if (on && !context && Audio) context = new Audio();
      if (on) context?.resume?.();
    },
    play(name, pitch = 1) {
      if (!on || !context || !NOTES[name]) return;
      let at = context.currentTime;
      NOTES[name].forEach(([freq, length, type, volume]) => {
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = type;
        osc.frequency.value = freq * pitch;
        gain.gain.setValueAtTime(volume, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + length);
        osc.connect(gain).connect(context.destination);
        osc.start(at);
        osc.stop(at + length);
        at += length * 0.7;
      });
    },
    close() {
      context?.close?.();
      context = null;
    },
  };
}

export const buzz = (pattern) => navigator.vibrate?.(pattern);

const cursors = new WeakMap();

function nextNode(pool) {
  const index = cursors.get(pool) ?? 0;
  cursors.set(pool, (index + 1) % pool.children.length);
  return pool.children[index];
}

export function pop(pool, text, x, y, { color = '#fff', size = 22, dx = 0, dy = -90, ms = 650, tilt = 0 } = {}) {
  if (!pool) return;
  const node = nextNode(pool);
  const still = reducedMotion();
  node.textContent = text;
  node.style.color = color;
  node.style.fontSize = `${size}px`;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  node.getAnimations?.().forEach((a) => a.cancel());
  const at = (mx, my, scale) => `translate(-50%, -50%) translate(${mx}px, ${my}px) rotate(${tilt}deg) scale(${scale})`;
  node.animate?.(
    [
      { opacity: 1, transform: at(0, 0, still ? 1 : 0.6) },
      { opacity: 1, transform: at(still ? 0 : dx * 0.6, still ? 0 : dy * 0.6, still ? 1 : 1.15), offset: 0.4 },
      { opacity: 0, transform: at(still ? 0 : dx, still ? 0 : dy, 1) },
    ],
    { duration: ms, easing: 'ease-out' },
  );
}

export function squash(node, amount = 0.14) {
  if (!node || reducedMotion()) return;
  node.animate?.(
    [{ transform: `scale(${1 + amount}, ${1 - amount})` }, { transform: 'scale(1, 1)' }],
    { duration: 130, easing: 'ease-out' },
  );
}

export function shake(node, power = 6) {
  if (!node || reducedMotion()) return;
  node.animate?.(
    [0, -1, 1, -0.6, 0.6, 0].map((k) => ({ transform: `translate(${k * power}px, ${-k * power * 0.4}px)` })),
    { duration: 220 },
  );
}
