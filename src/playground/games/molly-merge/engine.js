export const W = 360
export const H = 500
export const LINE_Y = 86
export const DROP_Y = 46
export const STEP = 1 / 120
export const OVER_LIMIT = 2
export const COOLDOWN = 0.45
export const AUTO_DROP = 6
export const AUTO_REPEAT = 2
export const COMBO_WINDOW = 0.9
export const LOWER_AFTER = 220
export const LOWER_PER_DROP = 1

export const TIERS = [
  { name: '꼬질 몰리', r: 16, color: '#F8C3CF', art: 'face-messy', points: 2 },
  { name: '안경 몰리', r: 21, color: '#FFC98A', art: 'face-glasses', points: 4 },
  { name: '천사 몰리', r: 27, color: '#FFEC8F', art: 'face-angel', points: 8 },
  { name: '버럭 몰리', r: 33, color: '#FF9D86', art: 'face-angry', points: 14 },
  { name: '생일 몰리', r: 40, color: '#BCE7A0', art: 'birthday', points: 22 },
  { name: '메이드 몰리', r: 48, color: '#9FDFE9', art: 'maid', points: 34 },
  { name: '집사 몰리', r: 56, color: '#A9C0FF', art: 'butler', points: 50 },
  { name: '마법사 몰리', r: 65, color: '#CDB0F7', art: 'wizard', points: 72 },
  { name: '북부대공 몰리', r: 75, color: '#E3F0FA', art: 'duke', points: 100 },
  { name: '악녀 몰리', r: 87, color: '#FFC52E', art: 'villainess', points: 150 },
]

export const TOP_TIER = TIERS.length - 1
export const CLEAR_BONUS = 1000
const MAX_COMBO = 5

const GRAVITY = 1600
const ITERATIONS = 10
const MAX_SPEED = 900
const MAX_PUSH = 1.6
const MAX_RISE = 420
const FRICTION = 0.03
const CONTACT_MARGIN = 0.6
const SLEEP_SPEED = 9
const SLEEP_AFTER = 0.5
const GROW_SPEED = 90

const POOLS = [
  { from: 0, weights: [50, 34, 16] },
  { from: 20, weights: [38, 32, 21, 9] },
  { from: 70, weights: [30, 29, 23, 13, 5] },
]

export function pickTier(dropCount, rng) {
  let pool = POOLS[0]
  for (const p of POOLS) if (dropCount >= p.from) pool = p
  const total = pool.weights.reduce((a, b) => a + b, 0)
  let roll = rng() * total
  for (let i = 0; i < pool.weights.length; i++) {
    roll -= pool.weights[i]
    if (roll < 0) return i
  }
  return 0
}

export function createGame(rng) {
  return {
    bodies: [],
    current: pickTier(0, rng),
    next: pickTier(1, rng),
    aim: W / 2,
    queued: null,
    cooldown: 0,
    idle: 0,
    auto: false,
    drops: 0,
    score: 0,
    combo: 0,
    comboLeft: 0,
    bestCombo: 0,
    lineY: LINE_Y,
    danger: 0,
    over: false,
    time: 0,
    acc: 0,
    nextId: 1,
    events: [],
  }
}

export function clampAim(x, tier) {
  const r = TIERS[tier].r
  if (!Number.isFinite(x)) return W / 2
  return Math.min(W - r, Math.max(r, x))
}

export function autoDelay(state) {
  return state.auto ? AUTO_REPEAT : AUTO_DROP
}

export function createBody(state, tier, x, y) {
  const r = TIERS[tier].r
  return {
    id: state.nextId++,
    tier,
    x,
    y,
    px: x,
    py: y,
    vx: 0,
    vy: 0,
    r,
    age: 0,
    over: 0,
    still: 0,
    sleeping: false,
    island: 0,
    squash: 0,
    mergeDelay: 0,
  }
}

export function requestDrop(state, x) {
  if (state.over) return false
  state.aim = clampAim(x, state.current)
  state.queued = state.aim
  return true
}

function release(state, x, rng, auto) {
  const jitter = (rng() - 0.5) * 0.6
  const body = createBody(state, state.current, clampAim(x + jitter, state.current), DROP_Y)
  body.vy = 160
  state.bodies.push(body)
  state.drops += 1
  state.cooldown = COOLDOWN
  state.combo = 0
  state.comboLeft = 0
  state.idle = 0
  state.auto = auto
  state.queued = null
  state.current = state.next
  state.next = pickTier(state.drops + 1, rng)
  state.aim = clampAim(state.aim, state.current)
  state.events.push({ type: 'drop', tier: body.tier, x: body.x, y: body.y })
  const lineY = LINE_Y + Math.max(0, state.drops - LOWER_AFTER) * LOWER_PER_DROP
  if (lineY > state.lineY) {
    if (state.lineY === LINE_Y) state.events.push({ type: 'lower' })
    state.lineY = lineY
  }
}

export function advance(state, dt, rng) {
  if (state.over) return
  state.acc += Math.min(Math.max(dt, 0), 0.1)
  while (state.acc >= STEP && !state.over) {
    state.acc -= STEP
    tick(state, rng)
  }
}

export function tick(state, rng) {
  state.time += STEP
  state.cooldown = Math.max(0, state.cooldown - STEP)
  if (state.drops > 0) state.idle += STEP
  if (state.cooldown === 0) {
    if (state.queued !== null) release(state, state.queued, rng, false)
    else if (state.idle >= autoDelay(state)) release(state, state.aim, rng, true)
  }
  if (state.comboLeft > 0) {
    state.comboLeft -= STEP
    if (state.comboLeft <= 0) {
      state.comboLeft = 0
      state.combo = 0
    }
  }
  const merges = simulate(state)
  if (merges.length) applyMerges(state, merges)
  judge(state)
}

function wakeIsland(bodies, island) {
  for (const b of bodies) {
    if (b.sleeping && b.island === island) wake(b)
  }
}

function wake(b) {
  b.sleeping = false
  b.still = 0
  b.px = b.x
  b.py = b.y
  b.vx = 0
  b.vy = 0
}

function keepInside(b) {
  if (b.x < b.r) b.x = b.r
  else if (b.x > W - b.r) b.x = W - b.r
  if (b.y > H - b.r) {
    b.y = H - b.r
    b.x -= (b.x - b.px) * FRICTION * 0.3
  }
}

function find(parent, i) {
  while (parent[i] !== i) {
    parent[i] = parent[parent[i]]
    i = parent[i]
  }
  return i
}

function simulate(state) {
  const bodies = state.bodies
  const n = bodies.length
  for (let i = 0; i < n; i++) {
    const b = bodies[i]
    b.age += STEP
    b.squash = Math.max(0, b.squash - STEP * 5)
    b.mergeDelay = Math.max(0, b.mergeDelay - STEP)
    if (b.sleeping) continue
    const target = TIERS[b.tier].r
    if (b.r < target) b.r = Math.min(target, b.r + GROW_SPEED * STEP)
    b.vy += GRAVITY * STEP
    const speed = Math.hypot(b.vx, b.vy)
    if (speed > MAX_SPEED) {
      b.vx *= MAX_SPEED / speed
      b.vy *= MAX_SPEED / speed
    }
    b.px = b.x
    b.py = b.y
    b.x += b.vx * STEP
    b.y += b.vy * STEP
  }

  bodies.sort((a, b) => b.y - a.y)
  let maxR = 0
  for (const b of bodies) if (b.r > maxR) maxR = b.r

  const merges = []
  const taken = new Set()
  const parent = bodies.map((_, i) => i)

  for (let it = 0; it < ITERATIONS; it++) {
    const first = it === 0
    for (let i = 0; i < n; i++) {
      const a = bodies[i]
      const reach = a.r + maxR + CONTACT_MARGIN + MAX_PUSH * ITERATIONS
      for (let j = i + 1; j < n; j++) {
        const b = bodies[j]
        if (a.y - b.y > reach) break
        if (a.sleeping && b.sleeping) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const min = a.r + b.r
        const lim = min + CONTACT_MARGIN
        const d2 = dx * dx + dy * dy
        if (d2 >= lim * lim) continue
        if (a.sleeping) wakeIsland(bodies, a.island)
        if (b.sleeping) wakeIsland(bodies, b.island)
        if (first) {
          const ra = find(parent, i)
          const rb = find(parent, j)
          if (ra !== rb) parent[ra] = rb
        }
        if (a.tier === b.tier && a.mergeDelay === 0 && b.mergeDelay === 0 && !taken.has(a) && !taken.has(b)) {
          taken.add(a)
          taken.add(b)
          merges.push([a, b])
        }
        if (d2 >= min * min) continue
        let d = Math.sqrt(d2)
        let nx
        let ny
        if (d > 1e-6) {
          nx = dx / d
          ny = dy / d
        } else {
          d = 0
          nx = a.id < b.id ? 1 : -1
          ny = 0
        }
        const push = Math.min(min - d, MAX_PUSH)
        const wa = b.r * b.r
        const wb = a.r * a.r
        const sa = wa / (wa + wb)
        const sb = 1 - sa
        a.x -= nx * push * sa
        a.y -= ny * push * sa
        b.x += nx * push * sb
        b.y += ny * push * sb
        if (first) {
          const rx = b.x - b.px - (a.x - a.px)
          const ry = b.y - b.py - (a.y - a.py)
          const along = rx * nx + ry * ny
          const tx = (rx - along * nx) * FRICTION
          const ty = (ry - along * ny) * FRICTION
          a.x += tx * sa
          a.y += ty * sa
          b.x -= tx * sb
          b.y -= ty * sb
        }
      }
    }
    for (let i = 0; i < n; i++) if (!bodies[i].sleeping) keepInside(bodies[i])
  }

  const rest = new Map()
  for (let i = 0; i < n; i++) {
    const b = bodies[i]
    if (b.sleeping) continue
    const before = b.vy
    b.vx = ((b.x - b.px) / STEP) * 0.996
    b.vy = ((b.y - b.py) / STEP) * 0.996
    const out = Math.hypot(b.vx, b.vy)
    if (out > MAX_SPEED) {
      b.vx *= MAX_SPEED / out
      b.vy *= MAX_SPEED / out
    }
    if (b.vy < -MAX_RISE) b.vy = -MAX_RISE
    const jolt = before - b.vy
    if (jolt > 180) b.squash = Math.max(b.squash, Math.min(1, jolt / 700))
    const calm = Math.hypot(b.vx, b.vy) < SLEEP_SPEED && b.r >= TIERS[b.tier].r
    b.still = calm ? b.still + STEP : 0
    const root = find(parent, i)
    rest.set(root, Math.min(rest.has(root) ? rest.get(root) : Infinity, b.still))
  }
  for (let i = 0; i < n; i++) {
    const b = bodies[i]
    if (b.sleeping) continue
    const root = find(parent, i)
    if (rest.get(root) >= SLEEP_AFTER) {
      b.sleeping = true
      b.island = bodies[root].id
      b.vx = 0
      b.vy = 0
      b.px = b.x
      b.py = b.y
    }
  }
  return merges
}

function applyMerges(state, merges) {
  const gone = new Set()
  const born = []
  for (const [a, b] of merges) {
    gone.add(a)
    gone.add(b)
    state.combo = state.comboLeft > 0 ? Math.min(MAX_COMBO, state.combo + 1) : 1
    state.comboLeft = COMBO_WINDOW
    state.bestCombo = Math.max(state.bestCombo, state.combo)
    const x = (a.x + b.x) / 2
    const y = (a.y + b.y) / 2
    if (a.tier === TOP_TIER) {
      const points = CLEAR_BONUS * state.combo
      state.score += points
      state.events.push({ type: 'clear', x, y, tier: a.tier, points, combo: state.combo })
      continue
    }
    const tier = a.tier + 1
    const points = TIERS[tier].points * state.combo
    state.score += points
    const body = createBody(state, tier, x, y)
    body.r = Math.max(a.r, b.r)
    body.vx = (a.vx + b.vx) / 2
    body.vy = (a.vy + b.vy) / 2 - 60
    body.over = Math.max(a.over, b.over) * 0.5
    body.age = 0.5
    body.squash = 1
    body.mergeDelay = 0.12
    keepInside(body)
    born.push(body)
    state.events.push({ type: 'merge', x: body.x, y: body.y, tier, points, combo: state.combo })
  }
  state.bodies = state.bodies.filter((b) => !gone.has(b)).concat(born)
  for (const b of state.bodies) if (b.sleeping) wake(b)
}

function judge(state) {
  let danger = 0
  for (const b of state.bodies) {
    const above = b.age > 1 && b.y - b.r < state.lineY
    b.over = above ? b.over + STEP : Math.max(0, b.over - STEP * 2)
    if (b.over > danger) danger = b.over
  }
  state.danger = danger
  if (danger >= OVER_LIMIT) {
    state.over = true
    state.queued = null
    state.events.push({ type: 'over' })
  }
}
