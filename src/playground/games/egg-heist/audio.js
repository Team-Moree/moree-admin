const SOUNDS = {
  step: [[180, 0, 0.04, 'triangle', 0.03]],
  pick0: [[520, 0, 0.09, 'square', 0.06], [780, 0.06, 0.1, 'square', 0.05]],
  pick1: [[660, 0, 0.09, 'square', 0.06], [990, 0.06, 0.12, 'square', 0.05]],
  pick2: [[784, 0, 0.09, 'square', 0.06], [1175, 0.07, 0.1, 'square', 0.05], [1568, 0.14, 0.14, 'square', 0.04]],
  pick3: [[880, 0, 0.1, 'square', 0.06], [1109, 0.08, 0.1, 'square', 0.05], [1319, 0.16, 0.1, 'square', 0.05], [1760, 0.24, 0.24, 'square', 0.04]],
  twitch: [[110, 0, 0.18, 'sawtooth', 0.09], [98, 0.2, 0.18, 'sawtooth', 0.09]],
  jolt: [[80, 0, 0.22, 'sawtooth', 0.12]],
  squeak: [[1200, 0, 0.07, 'sawtooth', 0.05], [900, 0.07, 0.1, 'sawtooth', 0.05]],
  wake: [[440, 0, 0.12, 'square', 0.1], [622, 0.12, 0.12, 'square', 0.1], [440, 0.24, 0.12, 'square', 0.1], [622, 0.36, 0.18, 'square', 0.1]],
  bank: [[523, 0, 0.1, 'triangle', 0.12], [659, 0.08, 0.1, 'triangle', 0.12], [784, 0.16, 0.1, 'triangle', 0.12], [1047, 0.24, 0.26, 'triangle', 0.12]],
  caught: [[392, 0, 0.18, 'square', 0.09], [294, 0.18, 0.18, 'square', 0.09], [196, 0.36, 0.4, 'square', 0.09]],
  over: [[330, 0, 0.2, 'triangle', 0.12], [262, 0.2, 0.2, 'triangle', 0.12], [220, 0.4, 0.2, 'triangle', 0.12], [165, 0.6, 0.5, 'triangle', 0.12]],
}

export function createAudio() {
  let context = null

  return {
    enable() {
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) return
      context = context || new Context()
      context.resume().catch(() => {})
    },
    play(name) {
      if (!context) return
      const now = context.currentTime
      for (const [freq, at, length, type, volume] of SOUNDS[name]) {
        const osc = context.createOscillator()
        const gain = context.createGain()
        osc.type = type
        osc.frequency.value = freq
        gain.gain.setValueAtTime(volume, now + at)
        gain.gain.exponentialRampToValueAtTime(0.001, now + at + length)
        osc.connect(gain).connect(context.destination)
        osc.start(now + at)
        osc.stop(now + at + length + 0.02)
      }
    },
    disable() {
      context?.close().catch(() => {})
      context = null
    },
  }
}
