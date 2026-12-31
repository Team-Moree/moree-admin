const POOL = 90

export function createFx(reduced) {
  return {
    reduced,
    particles: Array.from({ length: POOL }, () => ({ life: 0 })),
    cursor: 0,
    pops: [],
    shake: 0,
    squash: 0,
    bubble: null,
    banner: null,
    flyers: [],
    dawn: false,
  }
}

export function burst(fx, x, y, colors, count, speed = 170) {
  const n = fx.reduced ? Math.ceil(count / 4) : count
  for (let i = 0; i < n; i++) {
    const p = fx.particles[fx.cursor]
    fx.cursor = (fx.cursor + 1) % POOL
    const angle = Math.random() * Math.PI * 2
    const v = speed * (0.35 + Math.random() * 0.65)
    Object.assign(p, {
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 60,
      size: 3 + Math.random() * 4,
      spin: Math.random() * 6,
      color: colors[i % colors.length],
      life: 0.45 + Math.random() * 0.35,
      star: i % 3 === 0,
    })
  }
}

export function pop(fx, text, x, y, options = {}) {
  if (fx.pops.length > 10) fx.pops.shift()
  fx.pops.push({ text, x, y, age: 0, life: 0.9, size: 22, fill: '#fff', tilt: 0, rise: 34, ...options })
}

export function say(fx, text, life = 1.1) {
  fx.bubble = { text, age: 0, life }
}

export function banner(fx, title, sub, life, pos) {
  fx.banner = { title, sub, age: 0, life, pos }
}

export function shake(fx, amount) {
  if (!fx.reduced) fx.shake = Math.max(fx.shake, amount)
}

export function updateFx(fx, dt) {
  for (const p of fx.particles) {
    if (p.life <= 0) continue
    p.life -= dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 420 * dt
  }
  for (const item of fx.pops) item.age += dt
  fx.pops = fx.pops.filter((item) => item.age < item.life)
  for (const f of fx.flyers) f.age += dt
  fx.flyers = fx.flyers.filter((f) => f.age < f.life)
  fx.shake = Math.max(0, fx.shake - dt * 28)
  fx.squash = Math.max(0, fx.squash - dt * 4)
  for (const key of ['bubble', 'banner']) {
    if (!fx[key]) continue
    fx[key].age += dt
    if (fx[key].age >= fx[key].life) fx[key] = null
  }
}
