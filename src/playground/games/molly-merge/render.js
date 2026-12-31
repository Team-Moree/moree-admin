import { AUTO_DROP, H, OVER_LIMIT, STEP, TIERS, TOP_TIER, W, autoDelay } from './engine'
import { art } from './lore'

const INK = '#2b1d14'
const FONT = "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Pretendard', sans-serif"
const PARTICLES = 180
const POPUPS = 16

function landingY(state, x, r) {
  let y = H - r
  for (const b of state.bodies) {
    const dx = Math.abs(x - b.x)
    const min = r + b.r
    if (dx >= min) continue
    y = Math.min(y, b.y - Math.sqrt(min * min - dx * dx))
  }
  return y
}

function outlined(ctx, text, x, y, size, color) {
  ctx.font = `900 ${size}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(3, size * 0.24)
  ctx.strokeStyle = INK
  ctx.strokeText(text, x, y)
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

function star(ctx, x, y, r, spin) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = spin + (i * Math.PI) / 4
    const d = i % 2 ? r * 0.38 : r
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  ctx.closePath()
}

export function createRenderer(canvas, reduced) {
  const ctx = canvas.getContext('2d')
  const images = TIERS.map((_, i) => {
    const img = new Image()
    img.src = art(i)
    return img
  })
  let k = 1
  let sprites = []
  let backdrop = null
  const tilts = new Map()
  const particles = Array.from({ length: PARTICLES }, () => ({ life: 0 }))
  const popups = Array.from({ length: POPUPS }, () => ({ life: 0 }))
  let cursor = 0
  let popupCursor = 0
  let shakeTime = 0
  let shakePower = 0
  let lines = 0
  let clock = 0

  images.forEach((img, i) => {
    img.onload = () => {
      sprites[i] = null
    }
  })

  const offscreen = (w, h) => {
    const node = document.createElement('canvas')
    node.width = Math.max(1, Math.ceil(w))
    node.height = Math.max(1, Math.ceil(h))
    return node
  }

  const makeSprite = (tier) => {
    const { r, color } = TIERS[tier]
    const size = (r + 3) * 2
    const node = offscreen(size * k, size * k)
    const g = node.getContext('2d')
    g.scale(node.width / size, node.height / size)
    g.translate(size / 2, size / 2)
    const line = Math.min(4, 1.8 + r / 40)

    g.beginPath()
    g.arc(0, 0, r - line / 2, 0, Math.PI * 2)
    g.save()
    g.clip()
    g.fillStyle = color
    g.fillRect(-r, -r, r * 2, r * 2)
    g.fillStyle = 'rgba(255,255,255,0.55)'
    g.fillRect(-r, -r, r * 2, r * 0.95)
    g.fillStyle = 'rgba(43,29,20,0.12)'
    const gap = Math.max(5, r / 6)
    for (let y = r * 0.1; y < r; y += gap) {
      for (let x = -r; x < r; x += gap) {
        g.beginPath()
        g.arc(x + ((y / gap) % 2) * (gap / 2), y, gap * 0.17, 0, Math.PI * 2)
        g.fill()
      }
    }
    if (tier === TOP_TIER) {
      g.fillStyle = 'rgba(255,255,255,0.4)'
      for (let i = 0; i < 12; i++) {
        g.beginPath()
        g.moveTo(0, 0)
        g.arc(0, 0, r, (i * Math.PI) / 6, (i * Math.PI) / 6 + Math.PI / 14)
        g.fill()
      }
    }
    g.restore()

    const img = images[tier]
    if (img.complete && img.naturalWidth) {
      const face = TIERS[tier].art.startsWith('face-')
      const ratio = img.naturalWidth / img.naturalHeight
      const reach = r * (face ? 1.68 : 1.86)
      let h = reach / Math.sqrt(1 + ratio * ratio) * 1.22
      h = Math.min(h, reach, reach / ratio)
      const w = h * ratio
      g.drawImage(img, -w / 2, -h / 2 + (face ? r * 0.04 : r * 0.02), w, h)
    }

    g.beginPath()
    g.arc(0, 0, r - line * 1.7, Math.PI * 1.1, Math.PI * 1.38)
    g.strokeStyle = 'rgba(255,255,255,0.95)'
    g.lineWidth = line * 1.2
    g.lineCap = 'round'
    g.stroke()
    g.beginPath()
    g.arc(0, 0, r - line / 2, 0, Math.PI * 2)
    g.strokeStyle = INK
    g.lineWidth = line
    g.stroke()
    return node
  }

  const makeBackdrop = () => {
    const node = offscreen(W * k, H * k)
    const g = node.getContext('2d')
    g.scale(node.width / W, node.height / H)
    const fill = g.createLinearGradient(0, 0, 0, H)
    fill.addColorStop(0, '#fffdf4')
    fill.addColorStop(1, '#ffe9bd')
    g.fillStyle = fill
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(214,160,60,0.16)'
    for (let y = 8; y < H; y += 16) {
      for (let x = 8 + ((y / 16) % 2) * 8; x < W; x += 16) {
        g.beginPath()
        g.arc(x, y, 2.2, 0, Math.PI * 2)
        g.fill()
      }
    }
    return node
  }

  const sprite = (tier) => sprites[tier] || (sprites[tier] = makeSprite(tier))

  const stamp = (tier, x, y, scale = 1, angle = 0, sx = 1, sy = 1) => {
    const r = TIERS[tier].r
    const size = (r + 3) * 2 * scale
    ctx.save()
    ctx.translate(x, y + r * scale * (1 - sy))
    ctx.scale(sx, sy)
    ctx.rotate(angle)
    ctx.drawImage(sprite(tier), -size / 2, -size / 2, size, size)
    ctx.restore()
  }

  const emit = (x, y, vx, vy, life, color, size, kind) => {
    const p = particles[cursor]
    cursor = (cursor + 1) % PARTICLES
    Object.assign(p, { x, y, vx, vy, life, max: life, color, size, kind })
  }

  const drawDanger = (state) => {
    const y = state.lineY
    const hot = state.danger > 0.25
    const pulse = reduced ? 1 : 0.65 + 0.35 * Math.sin(clock * Math.PI * 3)
    if (hot) {
      const tint = ctx.createLinearGradient(0, 0, 0, y + 50)
      tint.addColorStop(0, `rgba(255,59,78,${0.34 * pulse})`)
      tint.addColorStop(1, 'rgba(255,59,78,0)')
      ctx.fillStyle = tint
      ctx.fillRect(0, 0, W, y + 50)
    }
    ctx.beginPath()
    ctx.setLineDash([11, 8])
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.lineWidth = hot ? 4 : 2.5
    ctx.strokeStyle = hot ? `rgba(230,30,60,${0.55 + 0.45 * pulse})` : 'rgba(0,140,66,0.7)'
    ctx.stroke()
    ctx.setLineDash([])
  }

  const drawHeld = (state, view) => {
    if (state.over) return
    const tier = state.current
    const r = TIERS[tier].r
    const x = state.queued ?? state.aim
    const ready = state.queued === null ? 1 - state.cooldown / 0.45 : 1
    if (ready < 0.4) return
    const y = Math.max(r + 3, 46)
    const end = landingY(state, x, r)
    ctx.beginPath()
    ctx.setLineDash([2, 9])
    ctx.lineCap = 'round'
    ctx.moveTo(x, y + r + 6)
    ctx.lineTo(x, Math.max(y + r + 6, end))
    ctx.lineWidth = view.holding ? 4 : 2.5
    ctx.strokeStyle = view.holding ? 'rgba(43,29,20,0.6)' : 'rgba(43,29,20,0.28)'
    ctx.stroke()
    ctx.setLineDash([])
    if (view.holding && end > y + r * 2) {
      ctx.beginPath()
      ctx.arc(x, end, r, 0, Math.PI * 2)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(43,29,20,0.3)'
      ctx.stroke()
    }
    const bob = reduced || view.holding ? 0 : Math.sin(clock * 3.2) * 2
    stamp(tier, x, y + bob, Math.min(1, 0.55 + ready * 0.45))
    if (state.drops === 0) return
    const limit = autoDelay(state)
    const left = limit - state.idle
    const show = limit === AUTO_DROP ? 3 : limit
    if (left < show && left > 0) {
      ctx.beginPath()
      ctx.arc(x, y + bob, r + 6, -Math.PI / 2, -Math.PI / 2 + (left / show) * Math.PI * 2)
      ctx.lineWidth = 4
      ctx.strokeStyle = '#ff6b35'
      ctx.stroke()
      const side = x > W / 2 ? -1 : 1
      outlined(ctx, `${Math.ceil(left)}초 뒤 낙하`, x + side * (r + 46), y, 13, '#fff')
    }
  }

  const draw = (state, view, dt) => {
    clock += dt
    if (!backdrop) backdrop = makeBackdrop()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(backdrop, 0, 0)
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)

    shakeTime = Math.max(0, shakeTime - dt)
    if (shakeTime > 0) {
      const power = shakePower * (shakeTime / 0.22)
      ctx.translate((Math.random() - 0.5) * power, (Math.random() - 0.5) * power)
    }

    lines = Math.max(0, lines - dt)
    if (lines > 0) {
      ctx.fillStyle = `rgba(43,29,20,${Math.min(0.16, lines * 0.4)})`
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + (i % 3) * 0.05
        const inner = 150 + (i % 5) * 24
        ctx.beginPath()
        ctx.moveTo(W / 2 + Math.cos(a) * inner, H / 2 + Math.sin(a) * inner)
        ctx.lineTo(W / 2 + Math.cos(a - 0.035) * 460, H / 2 + Math.sin(a - 0.035) * 460)
        ctx.lineTo(W / 2 + Math.cos(a + 0.035) * 460, H / 2 + Math.sin(a + 0.035) * 460)
        ctx.fill()
      }
    }

    drawDanger(state)

    const alpha = Math.min(1, state.acc / STEP)
    const seen = new Set()
    let worst = null
    for (const b of state.bodies) {
      const x = b.sleeping ? b.x : b.px + (b.x - b.px) * alpha
      const y = b.sleeping ? b.y : b.py + (b.y - b.py) * alpha
      let tilt = tilts.get(b.id)
      if (!tilt) tilts.set(b.id, (tilt = { a: 0, x }))
      tilt.a = Math.max(-0.55, Math.min(0.55, tilt.a + (x - tilt.x) / b.r)) * Math.exp(-dt * 0.9)
      tilt.x = x
      seen.add(b.id)
      const squash = reduced ? 0 : b.squash * Math.cos((1 - b.squash) * 9)
      stamp(b.tier, x, y, b.r / TIERS[b.tier].r, tilt.a, 1 + squash * 0.14, 1 - squash * 0.14)
      if (b.over > 0.25) {
        ctx.beginPath()
        ctx.arc(x, y, b.r + 3, -Math.PI / 2, -Math.PI / 2 + Math.min(1, b.over / OVER_LIMIT) * Math.PI * 2)
        ctx.lineWidth = 5
        ctx.strokeStyle = '#e61e3c'
        ctx.stroke()
        if (!worst || b.over > worst.over) worst = { over: b.over }
      }
      if (b.tier === TOP_TIER && !reduced) {
        ctx.fillStyle = '#fff'
        for (let i = 0; i < 3; i++) {
          const a = clock * 1.4 + (i * Math.PI * 2) / 3
          star(ctx, x + Math.cos(a) * b.r, y + Math.sin(a) * b.r, 8, clock)
          ctx.fill()
        }
      }
    }
    for (const id of tilts.keys()) if (!seen.has(id)) tilts.delete(id)

    drawHeld(state, view)

    for (const p of particles) {
      if (p.life <= 0) continue
      p.life -= dt
      const t = Math.max(0, p.life / p.max)
      if (p.kind === 'ring') {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (1.7 - t * 0.7), 0, Math.PI * 2)
        ctx.lineWidth = 7 * t
        ctx.strokeStyle = `rgba(255,255,255,${t})`
        ctx.stroke()
        continue
      }
      p.vy += 700 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = Math.min(1, t * 2)
      ctx.fillStyle = p.color
      ctx.strokeStyle = INK
      ctx.lineWidth = 1.5
      if (p.kind === 'star') star(ctx, p.x, p.y, p.size * 1.7, t * 6)
      else {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      }
      ctx.fill()
      ctx.stroke()
      ctx.globalAlpha = 1
    }

    for (const p of popups) {
      if (p.life <= 0) continue
      p.life -= dt
      const age = p.max - p.life
      const grow = reduced ? 1 : age < 0.12 ? 0.6 + (age / 0.12) * 0.55 : Math.max(1, 1.15 - (age - 0.12))
      ctx.globalAlpha = Math.min(1, Math.max(0, p.life * 4))
      const half = p.text.length * p.size * grow * 0.46
      outlined(ctx, p.text, Math.max(half, Math.min(W - half, p.x)), p.y - (reduced ? 0 : age * 34), p.size * grow, p.color)
      ctx.globalAlpha = 1
    }

    if (worst) outlined(ctx, `위험! ${Math.max(0, OVER_LIMIT - worst.over).toFixed(1)}초`, W / 2, state.lineY + 24, 24, '#ff5470')
  }

  return {
    draw,
    resize(width, height, dpr) {
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      k = canvas.width / W
      sprites = []
      backdrop = null
    },
    burst(x, y, tier, strong) {
      const { r, color } = TIERS[tier]
      emit(x, y, 0, 0, 0.34, color, r, 'ring')
      const amount = reduced ? 4 : Math.min(30, 8 + tier * 2 + (strong ? 8 : 0))
      for (let i = 0; i < amount; i++) {
        const a = (i / amount) * Math.PI * 2 + Math.random() * 0.4
        const v = 90 + Math.random() * 190 + tier * 10
        emit(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, Math.cos(a) * v, Math.sin(a) * v - 90, 0.45 + Math.random() * 0.35, i % 3 ? color : '#fff', 2.5 + Math.random() * 3, i % 4 === 0 ? 'star' : 'dot')
      }
    },
    popup(x, y, text, size = 20, color = '#fff', life = 0.85, slot = null) {
      let p = slot && popups.find((q) => q.slot === slot)
      if (!p) {
        p = popups[popupCursor]
        popupCursor = (popupCursor + 1) % POPUPS
      }
      Object.assign(p, { x, y, text, size, color, life, max: life, slot })
    },
    shake(power) {
      if (reduced) return
      shakeTime = 0.22
      shakePower = power
    },
    speedLines() {
      if (!reduced) lines = 0.6
    },
    reset() {
      tilts.clear()
      for (const p of particles) p.life = 0
      for (const p of popups) p.life = 0
      shakeTime = 0
      lines = 0
    },
  }
}
