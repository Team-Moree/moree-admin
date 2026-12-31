export function createAudio() {
  let ctx = null

  const unlock = () => {
    const Ctor = window.AudioContext || window.webkitAudioContext
    if (!Ctor) return
    try {
      if (!ctx) ctx = new Ctor()
      if (ctx.state === 'suspended') ctx.resume()
    } catch {
      ctx = null
    }
  }

  const tone = (from, to, length, type = 'sine', gain = 0.12, delay = 0) => {
    if (!ctx) return
    const at = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + length)
    amp.gain.setValueAtTime(gain, at)
    amp.gain.exponentialRampToValueAtTime(0.001, at + length)
    osc.connect(amp).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + length)
  }

  const sounds = {
    drop: () => tone(300, 170, 0.09, 'triangle', 0.1),
    merge: (tier, combo) => {
      const base = 620 - tier * 38 + (combo - 1) * 90
      tone(base, base * 1.6, 0.12, 'sine', 0.16)
      tone(base * 1.5, base * 2.2, 0.1, 'triangle', 0.07, 0.05)
    },
    fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.18, 'triangle', 0.12, i * 0.09)),
    warn: () => tone(880, 760, 0.08, 'square', 0.05),
    over: () => [392, 311, 233].forEach((f, i) => tone(f, f * 0.9, 0.2, 'triangle', 0.12, i * 0.14)),
  }

  return {
    unlock,
    play: (name, ...args) => sounds[name](...args),
    close: () => {
      ctx?.close().catch(() => {})
      ctx = null
    },
  }
}
