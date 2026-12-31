import { EGGS, MAX_CARRY, MAX_HEARTS, SENTRY, SQUEAK, TRACK, carryValue, hasTwist, haulMultiplier, sentryMode } from './engine'

export const INK = '#2b1d14'
const GREEN = '#00b050'
const CREAM = '#fff4d6'
const GOLD = '#ffd23f'
const RED = '#ff4d5e'
const FONT = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", sans-serif'

export const TIERS = [
  { name: '일반 캔뱃지', top: '#8fe3a8', mark: '#00803a', text: '#c9f7d7' },
  { name: '은 아크릴', top: '#cfd8e6', mark: '#5d6b82', text: '#e6edf7' },
  { name: '금 네소', top: '#ffd23f', mark: '#a86b00', text: '#ffd23f' },
  { name: '무지개 시크릿', top: null, mark: '#7a2bbf', text: '#ffb3e6' },
]

export function layout(width, height) {
  const compact = height < 700
  const padHeight = compact ? 100 : 120
  const top = 132
  const bottom = height - padHeight - 14
  const homeY = top + (compact ? 38 : 50)
  const egg = compact ? 34 : 42
  const guard = compact ? 34 : 46
  const secretY = bottom - egg / 2 - guard * 2.2
  const deepY = homeY + ((secretY - homeY) * TRACK) / EGGS[EGGS.length - 1].pos
  const cx = Math.round(width * 0.42)
  return {
    width,
    height,
    compact,
    padHeight,
    top,
    bottom,
    homeY,
    deepY,
    cx,
    half: Math.min(64, Math.round(width * 0.17)),
    mole: compact ? 56 : 72,
    egg,
    guard,
    y: (pos) => homeY + (pos / TRACK) * (deepY - homeY),
  }
}

function label(ctx, text, x, y, { size = 16, fill = '#fff', stroke = INK, line, weight = 900, align = 'center', tilt = 0, max } = {}) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.font = `${weight} ${size}px ${FONT}`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  if (stroke) {
    ctx.lineJoin = 'round'
    ctx.lineWidth = line ?? Math.max(3, size * 0.24)
    ctx.strokeStyle = stroke
    ctx.strokeText(text, 0, 0, max)
  }
  ctx.fillStyle = fill
  ctx.fillText(text, 0, 0, max)
  ctx.restore()
}

function box(ctx, x, y, w, h, r, fill, line = 3, stroke = INK) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  if (line) {
    ctx.lineWidth = line
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}

function oval(ctx, x, y, rx, ry, fill, line = 3, stroke = INK) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (line) {
    ctx.lineWidth = line
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}

function sprite(ctx, image, x, y, height, { flip = false, tilt = 0, sx = 1, sy = 1 } = {}) {
  if (!image?.complete || !image.naturalWidth) return
  const width = height * (image.naturalWidth / image.naturalHeight)
  ctx.save()
  ctx.translate(x, y + height / 2)
  ctx.rotate(tilt)
  ctx.scale(flip ? -sx : sx, sy)
  ctx.drawImage(image, -width / 2, -height, width, height)
  ctx.restore()
}

function star(ctx, x, y, r, fill) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const d = i % 2 ? r * 0.36 : r
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

function drawEgg(ctx, x, y, size, tier, time, tilt = 0) {
  const { top, mark } = TIERS[tier]
  const rx = size * 0.42
  const ry = size * 0.52
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  const path = () => {
    ctx.beginPath()
    ctx.moveTo(0, -ry)
    ctx.bezierCurveTo(rx * 0.95, -ry, rx * 1.18, ry * 0.05, rx * 1.02, ry * 0.42)
    ctx.bezierCurveTo(rx * 0.82, ry * 1.12, -rx * 0.82, ry * 1.12, -rx * 1.02, ry * 0.42)
    ctx.bezierCurveTo(-rx * 1.18, ry * 0.05, -rx * 0.95, -ry, 0, -ry)
    ctx.closePath()
  }
  path()
  ctx.save()
  ctx.clip()
  ctx.fillStyle = '#fff7e2'
  ctx.fillRect(-size, -size, size * 2, size * 2)
  if (top) ctx.fillStyle = top
  else {
    const shift = (time * 14) % size
    const rainbow = ctx.createLinearGradient(-rx - shift, -ry, rx + size - shift, ry * 0.4)
    const hues = ['#ff6b8b', '#ffd23f', '#6ee7a0', '#6ac6ff', '#c58bff', '#ff6b8b']
    hues.forEach((c, i) => rainbow.addColorStop(i / (hues.length - 1), c))
    ctx.fillStyle = rainbow
  }
  ctx.fillRect(-size, -size, size * 2, size * 1.08)
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.beginPath()
  ctx.ellipse(-rx * 0.45, -ry * 0.48, rx * 0.2, ry * 0.26, 0.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  path()
  ctx.lineWidth = Math.max(2, size * 0.075)
  ctx.strokeStyle = INK
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-rx * 1.02, size * 0.08)
  ctx.lineTo(rx * 1.02, size * 0.08)
  ctx.stroke()
  star(ctx, 0, size * 0.25, size * 0.16, mark)
  ctx.restore()
}

function backdrop(ctx, L, s, time, images) {
  const { width, height, top, bottom, homeY, cx, half } = L
  const dawn = s.phase === 'ready' ? 0 : 1 - Math.max(0, Math.min(1, s.clock / 9))
  const sky = ctx.createLinearGradient(0, 0, 0, homeY + 24)
  sky.addColorStop(0, '#1d1a3d')
  sky.addColorStop(1, `rgb(${Math.round(74 + 181 * dawn)}, ${Math.round(58 + 112 * dawn)}, ${Math.round(128 - 20 * dawn)})`)
  ctx.fillStyle = sky
  ctx.fillRect(-20, -20, width + 40, homeY + 50)
  for (let i = 0; i < 14; i++) star(ctx, (i * 97) % width, 8 + ((i * 53) % 120), 2 + (i % 3), `rgba(255,244,214,${(0.7 - 0.6 * dawn).toFixed(2)})`)
  const ground = homeY + 22
  const earth = ctx.createLinearGradient(0, ground, 0, height)
  earth.addColorStop(0, '#96623f')
  earth.addColorStop(0.55, '#5e3b35')
  earth.addColorStop(1, '#33213f')
  ctx.fillStyle = earth
  ctx.fillRect(-20, ground, width + 40, height - ground + 20)
  ctx.fillStyle = 'rgba(43,29,20,0.22)'
  for (let y = ground + 16; y < bottom; y += 18) {
    for (let x = (Math.floor(y / 18) % 2) * 9; x < width; x += 18) {
      ctx.beginPath()
      ctx.arc(x, y, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  box(ctx, -20, ground - 7, width + 40, 13, 6, GREEN)
  box(ctx, cx - half, ground - 2, half * 2, bottom - ground + 2, [6, 6, 30, 30], '#3d261f', 4)
  const room = ctx.createLinearGradient(0, L.y(62), 0, bottom)
  room.addColorStop(0, 'rgba(122,74,160,0)')
  room.addColorStop(1, 'rgba(122,74,160,0.75)')
  box(ctx, cx - half + 3, L.y(62), half * 2 - 6, bottom - L.y(62) - 3, [0, 0, 27, 27], room, 0)
  sprite(ctx, images.house, Math.min(width - 40, cx + half + 46), ground - (L.compact ? 52 : 66) / 2 - 3, L.compact ? 52 : 66)
  label(ctx, '보관실', cx - half - 8, bottom - 12, { size: 12, fill: '#e3c9ff', align: 'right' })
  ctx.fillStyle = 'rgba(255,244,214,0.16)'
  for (let i = 0; i < 6; i++) {
    const y = L.y(10 + i * 14) + 8
    ctx.beginPath()
    ctx.arc(cx + (i % 2 ? half - 14 : -half + 14), y, 3, 0, Math.PI * 2)
    ctx.fill()
  }
}

function squeakPlank(ctx, L, s) {
  if (!hasTwist(s.night, 'squeak')) return
  const y = L.y(s.squeakAt)
  const h = L.y(SQUEAK.reach * 2) - L.y(0)
  box(ctx, L.cx - L.half + 4, y - h / 2, L.half * 2 - 8, h, 4, '#c98a4b', 3)
  ctx.strokeStyle = 'rgba(43,29,20,0.6)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(L.cx - L.half + 12, y)
  ctx.lineTo(L.cx + L.half - 12, y)
  ctx.stroke()
  label(ctx, '삐걱 마루', L.cx - L.half - 8, y, { size: 12, fill: '#ffd9a8', align: 'right' })
}

function eggs(ctx, L, s, time) {
  EGGS.forEach((egg, i) => {
    if (s.taken[i]) return
    const y = L.y(egg.pos)
    const glow = ctx.createRadialGradient(L.cx, y, 2, L.cx, y, L.egg)
    glow.addColorStop(0, i === 3 ? 'rgba(255,170,235,0.55)' : i === 2 ? 'rgba(255,210,63,0.5)' : 'rgba(255,244,214,0.3)')
    glow.addColorStop(1, 'rgba(255,244,214,0)')
    oval(ctx, L.cx, y, L.egg, L.egg, glow, 0)
    drawEgg(ctx, L.cx, y, L.egg, i, time, Math.sin(time * 2.4 + i * 1.7) * 0.07)
    if (i >= 2) star(ctx, L.cx + L.egg * 0.48, y - L.egg * 0.4, 4 + Math.sin(time * 5 + i) * 2, '#fff')
  })
}

function eggLabels(ctx, L, s) {
  const x = L.cx + L.half + 10
  EGGS.forEach((egg, i) => {
    const y = L.y(egg.pos)
    const taken = s.taken[i]
    ctx.save()
    ctx.globalAlpha = taken ? 0.45 : 1
    label(ctx, taken ? `${TIERS[i].name} ✓` : TIERS[i].name, x, y - 10, { size: 13, align: 'left', max: L.width - x - 6 })
    label(ctx, `+${egg.value}`, x, y + 9, { size: 16 + i * 2.5, fill: TIERS[i].text, align: 'left' })
    ctx.restore()
  })
}

function sentry(ctx, L, s, images) {
  if (!hasTwist(s.night, 'sentry')) return
  const mode = sentryMode(s)
  const y = L.y(SENTRY.pos)
  const reach = L.y(SENTRY.reach) - L.y(0)
  const x = Math.max(30, L.cx - L.half - 24)
  if (mode !== 'sleep') {
    ctx.beginPath()
    ctx.moveTo(x + 10, y)
    ctx.lineTo(L.cx + L.half - 4, y - reach)
    ctx.lineTo(L.cx + L.half - 4, y + reach)
    ctx.closePath()
    ctx.fillStyle = mode === 'awake' ? 'rgba(255,210,63,0.62)' : 'rgba(255,210,63,0.2)'
    ctx.fill()
    ctx.setLineDash(mode === 'awake' ? [] : [5, 5])
    ctx.lineWidth = 2
    ctx.strokeStyle = GOLD
    ctx.stroke()
    ctx.setLineDash([])
  }
  ctx.save()
  if (mode === 'sleep') ctx.globalAlpha = 0.7
  sprite(ctx, images.guard2, x, y, L.compact ? 40 : 50, { tilt: mode === 'sleep' ? -0.3 : 0 })
  ctx.restore()
  const mark = mode === 'sleep' ? 'z z' : mode === 'warn' ? '?' : '!'
  label(ctx, mark, x + 4, y - (L.compact ? 27 : 34), { size: mode === 'sleep' ? 12 : 22, fill: mode === 'awake' ? RED : '#fff' })
  label(ctx, '보초', x, y + (L.compact ? 27 : 33), { size: 11 })
}

function guardianHead(ctx, x, y, r, twitching, time) {
  const breathe = 1 + Math.sin(time * 2.2) * 0.04
  ctx.save()
  ctx.translate(x + (twitching ? Math.sin(time * 46) * 3 : 0), y)
  ctx.scale(breathe, 2 - breathe)
  oval(ctx, 0, 0, r * 1.08, r, '#ad7142', 4)
  oval(ctx, 0, r * 0.3, r * 0.46, r * 0.4, '#f1d7b4', 0)
  oval(ctx, 0, r * 0.14, r * 0.17, r * 0.12, '#f3a98b', 2.5)
  ctx.strokeStyle = INK
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  for (const side of [-1, 1]) {
    const ex = side * r * 0.48
    if (twitching && side === 1) {
      oval(ctx, ex, -r * 0.14, r * 0.17, r * 0.13, '#fff', 2.5)
      oval(ctx, ex - 2, -r * 0.13, r * 0.07, r * 0.07, INK, 0)
    } else {
      ctx.beginPath()
      ctx.arc(ex, -r * 0.2, r * 0.15, 0.15 * Math.PI, 0.85 * Math.PI)
      ctx.stroke()
    }
  }
  ctx.beginPath()
  ctx.arc(0, r * 0.45, r * 0.13, 0.1 * Math.PI, 0.9 * Math.PI)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-r * 0.86, -r * 0.5)
  ctx.quadraticCurveTo(-r * 0.2, -r * 1.45, r * 0.75, -r * 0.95)
  ctx.quadraticCurveTo(r * 1.2, -r * 0.8, r * 1.22, -r * 0.3)
  ctx.quadraticCurveTo(r * 0.8, -r * 0.75, r * 0.72, -r * 0.62)
  ctx.quadraticCurveTo(0, -r * 0.95, -r * 0.86, -r * 0.5)
  ctx.closePath()
  ctx.fillStyle = '#9ed9b4'
  ctx.fill()
  ctx.stroke()
  oval(ctx, r * 1.22, -r * 0.24, r * 0.17, r * 0.17, '#fff7e2', 3)
  ctx.restore()
}

function guardian(ctx, L, s, images, time) {
  const awake = s.guard.mode !== 'sleep'
  const y = awake ? L.y(s.guard.pos) : L.bottom - L.guard - 2
  if (awake) {
    const jitter = s.guard.mode === 'startle' ? Math.sin(time * 60) * 3 : Math.sin(time * 18) * 2
    sprite(ctx, images.angry, L.cx + jitter, y, L.guard * 2.6, { tilt: Math.sin(time * 14) * 0.08 })
    label(ctx, '!!', L.cx + L.guard * 1.3, y - L.guard, { size: 30, fill: RED, tilt: 0.2 })
    return
  }
  const twitching = s.twitch > 0
  guardianHead(ctx, L.cx, y, L.guard, twitching, time)
  if (twitching) {
    label(ctx, '움찔!', L.cx - L.guard * 1.4, y - L.guard * 0.9, { size: 24, fill: GOLD, tilt: -0.2 })
  } else {
    for (let i = 0; i < 3; i++) {
      const k = (time * 0.45 + i / 3) % 1
      ctx.save()
      ctx.globalAlpha = Math.sin(k * Math.PI)
      label(ctx, 'z', L.cx - L.guard * 1.15 - k * 20, y - L.guard * 0.3 - k * 34, { size: 12 + k * 12 })
      ctx.restore()
    }
  }
}

function mole(ctx, L, s, images, fx, time) {
  const x = L.cx
  const sneaking = s.moving > 0
  const running = s.moving < 0
  const bob = fx.reduced ? 0 : sneaking ? Math.sin(time * 9) * 2.5 : running ? -Math.abs(Math.sin(time * 16)) * 7 : Math.sin(time * 2.5)
  const y = L.y(s.pos) + bob
  if (running && !fx.reduced) {
    ctx.strokeStyle = 'rgba(255,244,214,0.8)'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    for (const [dx, len] of [[-24, 20], [0, 30], [24, 17]]) {
      const from = y + L.mole * 0.5 + ((time * 90 + dx) % 9)
      ctx.beginPath()
      ctx.moveTo(x + dx, from)
      ctx.lineTo(x + dx, from + len)
      ctx.stroke()
    }
  }
  const squash = fx.squash
  sprite(ctx, images.mole, x, y, L.mole, {
    flip: s.facing < 0,
    tilt: running ? -0.12 : sneaking ? Math.sin(time * 4.5) * 0.09 : 0,
    sx: 1 + squash * 0.22 + (sneaking ? 0.04 : 0),
    sy: 1 - squash * 0.2 - (sneaking ? 0.06 : 0),
  })
  const egg = L.egg * 0.66
  s.carry.forEach((tier, i) => {
    const sway = Math.sin(time * (running ? 14 : 7) + i) * (i + 1) * (running ? 2.6 : 1.2)
    drawEgg(ctx, x + sway, y - L.mole * 0.52 - egg * 0.3 - i * egg * 0.72, egg, tier, time, sway * 0.025)
  })
}

function coach(ctx, L, s, time) {
  const first = s.night === 1 && s.score === 0 && s.hearts === MAX_HEARTS
  if (!first) return
  const x = Math.max(36, L.cx - L.half - 30)
  if (s.phase === 'ready') {
    const bounce = Math.sin(time * 4) * 4
    label(ctx, '꾹', x, L.y(38) - 20, { size: 30, fill: GREEN })
    label(ctx, '▼', x, L.y(38) + 10 + bounce, { size: 24, fill: GREEN })
    label(ctx, '▲', x, L.y(70) - 8 - bounce, { size: 24, fill: GOLD })
    label(ctx, '떼면', x, L.y(70) + 20, { size: 22, fill: GOLD })
    return
  }
  if (s.phase !== 'play' || s.moving === 0) return
  const down = s.moving > 0
  const y = L.y(s.pos)
  label(ctx, down ? '▼' : '▲', x, y + (down ? 12 : -12), { size: 24, fill: down ? GREEN : GOLD })
  label(ctx, down ? '살금' : '후다닥', x, y + (down ? -12 : 14), { size: 16, fill: down ? GREEN : GOLD })
}

function darkness(ctx, L, s) {
  if (!hasTwist(s.night, 'dark')) return
  const ground = L.homeY + 22
  const y = L.y(s.pos)
  const radius = L.compact ? 82 : 104
  const dark = ctx.createRadialGradient(L.cx, y, radius * 0.5, L.cx, y, radius)
  dark.addColorStop(0, 'rgba(10,8,24,0)')
  dark.addColorStop(1, 'rgba(10,8,24,0.86)')
  ctx.fillStyle = dark
  ctx.fillRect(-20, ground, L.width + 40, L.bottom - ground + 4)
}

function meter(ctx, L, s, images, time) {
  const hot = s.meter > 0.7
  const twitching = s.twitch > 0
  const jitter = twitching ? Math.sin(time * 50) * 3 : hot && s.moving !== 0 ? Math.sin(time * 34) * 1.5 : 0
  const x = 50 + jitter
  const y = 100
  const w = L.width - 62
  box(ctx, x, y, w, 24, 12, '#241b33', 3)
  const fill = Math.max(0, Math.min(1, s.meter))
  if (fill > 0.01) {
    box(ctx, x + 3, y + 3, Math.max(18, (w - 6) * fill), 18, 9, fill < 0.5 ? '#4ddc7f' : fill < 0.75 ? GOLD : RED, 0)
  }
  const state = s.guard.mode !== 'sleep' ? '깼다!! 도망쳐!' : twitching ? '움찔…! 손 떼!' : hot ? '곧 깨겠어…' : '수호자 기척'
  label(ctx, state, x + w / 2, y + 12.5, { size: 13 })
  oval(ctx, 26, y + 12, 19, 19, s.guard.mode !== 'sleep' ? RED : twitching ? GOLD : '#c9b8ff', 3)
  if (s.guard.mode !== 'sleep') sprite(ctx, images.angry, 26, y + 12, 34)
  else guardianHead(ctx, 26, y + 15, 12, twitching, time)
}

function heart(ctx, x, y, size, full) {
  ctx.beginPath()
  ctx.moveTo(x, y + size * 0.42)
  ctx.bezierCurveTo(x - size * 0.9, y - size * 0.14, x - size * 0.4, y - size * 0.72, x, y - size * 0.24)
  ctx.bezierCurveTo(x + size * 0.4, y - size * 0.72, x + size * 0.9, y - size * 0.14, x, y + size * 0.42)
  ctx.fillStyle = full ? RED : '#4a3f63'
  ctx.fill()
  ctx.lineWidth = 2.5
  ctx.strokeStyle = INK
  ctx.stroke()
}

function hud(ctx, L, s, best) {
  label(ctx, '점수', L.width / 2, 17, { size: 11, fill: '#d9cfff' })
  label(ctx, s.score.toLocaleString(), L.width / 2, 42, { size: 30, fill: CREAM, max: L.width - 130 })
  for (let i = 0; i < MAX_HEARTS; i++) heart(ctx, 24 + i * 29, 77, 24, i < s.hearts)
  label(ctx, `제${s.night}화`, L.width / 2, 77, { size: 17 })
  if (s.phase === 'ready') {
    label(ctx, `최고 ${best.toLocaleString()}`, L.width - 12, 77, { size: 14, fill: GOLD, align: 'right' })
    return
  }
  const urgent = s.clock < 6
  label(ctx, `해 뜨기 ${Math.ceil(s.clock)}초`, L.width - 12, 77, { size: urgent ? 16 : 13, fill: urgent ? RED : '#d9cfff', align: 'right' })
}

function pad(ctx, L, s, holding, time) {
  const x = 10
  const w = L.width - 20
  const h = L.padHeight
  const y = L.height - h - 8
  const sneaking = holding && !s.needRelease
  const danger = s.phase === 'play' && (s.twitch > 0 || s.guard.mode !== 'sleep')
  const away = s.pos > 0
  const tone = danger ? RED : sneaking ? GREEN : away ? GOLD : CREAM
  const press = sneaking ? 3 : 0
  box(ctx, x, y + 5, w, h - 2, 22, INK, 0)
  box(ctx, x, y + press, w, h - 2, 22, tone, 3)
  const mid = L.width / 2
  const ink = tone === CREAM || tone === GOLD ? INK : '#fff'
  const stroke = tone === CREAM || tone === GOLD ? null : INK
  const text = (value, row, size, fill = ink) => label(ctx, value, mid, y + press + h * row, { size, fill, stroke, max: w - 24 })

  if (s.phase === 'ready') {
    const beat = 1 + Math.sin(time * 4) * 0.04
    text('꾹 누르면 살금살금, 떼면 후다닥!', 0.5, 19 * beat)
    return
  }
  if (s.phase !== 'play') {
    text(s.phase === 'over' ? '오늘 덕질 끝!' : '앗…!', 0.5, 24)
    return
  }
  if (s.needRelease) {
    text('손을 뗐다가 다시 꾹!', 0.5, 22)
    return
  }

  const action = danger
    ? sneaking ? '지금 손 떼!' : '그대로 도망쳐!'
    : sneaking ? '살금살금… 떼면 집으로' : away ? '후다닥! 다시 꾹 누르면 더 깊이' : '꾹 눌러서 출발!'
  text(action, 0.2, danger ? 22 : 15)

  if (s.carry.length === 0) {
    text('아직 빈손', 0.52, 22)
  } else {
    const mult = haulMultiplier(s.carry.length, s.streak)
    const points = Math.round(carryValue(s.carry) * mult)
    text(`지금 +${points}점${mult > 1 ? `  (콤보 ×${mult})` : ''}`, 0.52, 27)
  }

  const next = EGGS.findIndex((egg, i) => !s.taken[i] && egg.pos > s.pos)
  if (next < 0) {
    text('더 깊은 알은 없어. 이제 돌아가!', 0.81, 13)
    return
  }
  const swap = s.carry.length >= MAX_CARRY
  if (swap && next <= Math.min(...s.carry)) {
    text('두 손 가득! 이제 돌아가!', 0.81, 13)
    return
  }
  const lead = swap ? '바꿔 들기' : s.carry.length ? '한 개만 더?' : '첫 알'
  text(`${lead} → ${TIERS[next].name} +${EGGS[next].value}`, 0.81, 14)
}

function effects(ctx, L, fx) {
  for (const p of fx.particles) {
    if (p.life <= 0) continue
    ctx.save()
    ctx.globalAlpha = Math.min(1, p.life * 3)
    if (p.star) star(ctx, p.x, p.y, p.size * 1.7, p.color)
    else {
      ctx.translate(p.x, p.y)
      ctx.rotate(p.spin + p.life * 6)
      box(ctx, -p.size / 2, -p.size / 2, p.size, p.size, 2, p.color, 1.5)
    }
    ctx.restore()
  }
  for (const f of fx.flyers) {
    const k = Math.min(1, f.age / f.life)
    const ease = k * k
    const x = f.x + (L.width / 2 - f.x) * ease + Math.sin(k * Math.PI) * f.bend
    const y = f.y + (42 - f.y) * ease
    drawEgg(ctx, x, y, L.egg * (1 - 0.4 * k), f.tier, f.age, k * 8)
  }
}

function speech(ctx, L, s, fx) {
  if (!fx.bubble) return
  const { text, age } = fx.bubble
  const grow = fx.reduced ? 1 : Math.min(1, 0.6 + age * 4)
  ctx.save()
  ctx.font = `900 13px ${FONT}`
  const w = ctx.measureText(text).width + 20
  const right = Math.max(w + 6, L.cx - L.mole * 0.42)
  const y = Math.max(L.homeY - 18, L.y(s.pos) - 6)
  ctx.translate(right, y)
  ctx.scale(grow, grow)
  box(ctx, -w, -15, w, 30, 10, '#fff', 3)
  ctx.beginPath()
  ctx.moveTo(-3, -5)
  ctx.lineTo(8, 2)
  ctx.lineTo(-3, 7)
  ctx.fillStyle = '#fff'
  ctx.fill()
  label(ctx, text, -w / 2, 1, { size: 13, fill: INK, stroke: null })
  ctx.restore()
}

function pops(ctx, fx) {
  for (const item of fx.pops) {
    const k = item.age / item.life
    ctx.save()
    ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1
    const scale = fx.reduced ? 1 : k < 0.15 ? 0.6 + (k / 0.15) * 0.55 : Math.max(1, 1.15 - (k - 0.15))
    ctx.translate(item.x, item.y - item.rise * k)
    ctx.scale(scale, scale)
    label(ctx, item.text, 0, 0, { size: item.size, fill: item.fill, tilt: item.tilt })
    ctx.restore()
  }
}

function titleCard(ctx, L, fx) {
  if (!fx.banner) return
  const { title, sub, age, life, pos } = fx.banner
  const slide = fx.reduced ? 0 : Math.max(0, 1 - age * 7) * -L.width + Math.max(0, age - (life - 0.18)) * 6 * L.width
  const y = L.y(pos)
  ctx.save()
  ctx.translate(slide, 0)
  ctx.translate(L.width / 2, y)
  ctx.rotate(-0.04)
  box(ctx, -L.width, -34, L.width * 2, 68, 0, '#fff', 4)
  box(ctx, -L.width, -28, L.width * 2, 56, 0, INK, 0)
  label(ctx, title, 0, sub ? -12 : 0, { size: sub ? 16 : 28, fill: GOLD })
  if (sub) label(ctx, sub, 0, 11, { size: 24, max: L.width - 30 })
  ctx.restore()
}

function speedLines(ctx, L, color) {
  const cx = L.width / 2
  const cy = (L.top + L.bottom) / 2
  const far = Math.hypot(L.width, L.height)
  ctx.fillStyle = color
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2
    const near = Math.max(L.width, L.bottom - L.top) * (0.5 + ((i * 7) % 5) * 0.03)
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * near, cy + Math.sin(a) * near)
    ctx.lineTo(cx + Math.cos(a - 0.035) * far, cy + Math.sin(a - 0.035) * far)
    ctx.lineTo(cx + Math.cos(a + 0.035) * far, cy + Math.sin(a + 0.035) * far)
    ctx.fill()
  }
}

function caughtPanel(ctx, L, s, images, fx) {
  if (s.phase !== 'caught') return
  ctx.fillStyle = 'rgba(23,19,31,0.55)'
  ctx.fillRect(-20, L.top, L.width + 40, L.bottom - L.top)
  if (!fx.reduced) speedLines(ctx, L, 'rgba(255,255,255,0.3)')
  const dawn = fx.dawn
  const y = (L.top + L.bottom) / 2
  const w = L.width - 48
  box(ctx, 24, y - 100, w, 200, 18, CREAM, 5)
  sprite(ctx, dawn ? images.mole : images.angry, L.width / 2, y - 45, 92)
  label(ctx, dawn ? '해 떴다!' : '잡혔다!', L.width / 2, y + 22, { size: 34, fill: RED, tilt: -0.05 })
  label(ctx, s.lost > 0 ? `들고 있던 굿즈 ${s.lost}점 압수` : '하트 하나를 잃었다', L.width / 2, y + 58, { size: 17, fill: INK, stroke: null, max: w - 20 })
  label(ctx, s.hearts > 0 ? `남은 하트 ${s.hearts}개 · 점수는 안전` : '모은 점수는 그대로!', L.width / 2, y + 82, { size: 13, fill: '#7a5a48', stroke: null, max: w - 20 })
}

export function draw(ctx, L, { s, images, fx, time, holding, best }) {
  ctx.save()
  if (fx.shake > 0) ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake)
  backdrop(ctx, L, s, time, images)
  squeakPlank(ctx, L, s)
  eggs(ctx, L, s, time)
  sentry(ctx, L, s, images)
  darkness(ctx, L, s)
  eggLabels(ctx, L, s)
  guardian(ctx, L, s, images, time)
  mole(ctx, L, s, images, fx, time)
  coach(ctx, L, s, time)
  if (s.guard.mode !== 'sleep' && s.phase === 'play' && !fx.reduced) speedLines(ctx, L, 'rgba(255,77,94,0.3)')
  speech(ctx, L, s, fx)
  effects(ctx, L, fx)
  hud(ctx, L, s, best)
  meter(ctx, L, s, images, time)
  titleCard(ctx, L, fx)
  caughtPanel(ctx, L, s, images, fx)
  pad(ctx, L, s, holding, time)
  pops(ctx, fx)
  ctx.restore()
}
