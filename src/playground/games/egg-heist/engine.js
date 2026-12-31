export const TRACK = 100
export const MOLE_MAX = 93
export const MAX_CARRY = 3
export const MAX_HEARTS = 3
export const COMBO_CARRY = 2

export const EGGS = [
  { name: '일반', value: 10, pos: 21 },
  { name: '은', value: 30, pos: 43 },
  { name: '금', value: 80, pos: 65 },
  { name: '무지개', value: 200, pos: 87 },
]

export const SENTRY = { pos: 32, reach: 6, sleep: 2.1, warn: 0.45, awake: 0.85, jolt: 0.16 }
export const SQUEAK = { spots: [11, 54, 76], reach: 3, sneak: 0.11, run: 0.05 }

export const TWISTS = [
  { id: 'squeak', night: 3, label: '삐걱 마루 등장!' },
  { id: 'sentry', night: 5, label: '보초 몰리 추가!' },
  { id: 'dark', night: 7, label: '굴 불이 꺼졌어!' },
]

const TUNING = {
  sneak: 22,
  run: 35,
  load: 0.14,
  riseBase: 0.045,
  riseDepth: 0.18,
  runNoise: 0.65,
  twitchWarn: 0.55,
  joltSneak: 0.25,
  joltRun: 0.015,
  dawn: 20,
  caughtPause: 1.1,
}

export const hasTwist = (night, id) => TWISTS.some((t) => t.id === id && night >= t.night)

export const multiplier = (streak) => 1 + Math.min(streak, 8) * 0.25

export const haulMultiplier = (count, streak) => (count >= COMBO_CARRY ? multiplier(streak) : 1)

export const carryValue = (carry) => carry.reduce((sum, i) => sum + EGGS[i].value, 0)

export const loadFactor = (count) => 1 - TUNING.load * count

export const nightHeat = (night) => 1 + 0.12 * (night - 1) + 0.016 * (night - 1) ** 2

export const chaseSpeed = (night) => 62 + 4 * (night - 1)

export const startleTime = (night) => Math.max(0.3, 0.7 - 0.025 * (night - 1))

export const noiseRate = (pos, night) => (TUNING.riseBase + TUNING.riseDepth * (pos / TRACK)) * nightHeat(night)

const twitchGap = (night, rng) => Math.max(0.7, 1.1 + rng() * 2.4 - night * 0.05)

const freshTrip = (s, rng) => {
  s.pos = 0
  s.carry = []
  s.taken = EGGS.map(() => false)
  s.meter = 0
  s.woke = false
  s.facing = 1
  s.guard = { mode: 'sleep', pos: TRACK, t: 0 }
  s.twitch = 0
  s.gap = twitchGap(s.night, rng)
}

const freshNight = (s, rng) => {
  s.clock = TUNING.dawn
  s.squeakAt = SQUEAK.spots[Math.floor(rng() * SQUEAK.spots.length) % SQUEAK.spots.length]
  s.sentryT = rng() * SENTRY.sleep
  s.sentryHit = false
}

export function createGame(rng) {
  const s = {
    phase: 'ready',
    night: 1,
    hearts: MAX_HEARTS,
    score: 0,
    streak: 0,
    time: 0,
    pause: 0,
    needRelease: false,
    moving: 0,
    deepest: -1,
    lost: 0,
    onSqueak: false,
  }
  freshNight(s, rng)
  freshTrip(s, rng)
  return s
}

export function sentryMode(s) {
  const cycle = SENTRY.sleep + SENTRY.warn + SENTRY.awake
  const t = s.sentryT % cycle
  if (t < SENTRY.sleep) return 'sleep'
  return t < SENTRY.sleep + SENTRY.warn ? 'warn' : 'awake'
}

function wake(s, events) {
  s.meter = 1
  s.woke = true
  s.streak = 0
  s.twitch = 0
  s.guard = { mode: 'startle', pos: TRACK, t: startleTime(s.night) }
  events.push({ type: 'wake' })
}

function loseHeart(s, events, type, rng) {
  const lost = carryValue(s.carry)
  s.lost = lost
  s.hearts -= 1
  s.streak = 0
  s.phase = 'caught'
  s.pause = TUNING.caughtPause
  s.needRelease = true
  s.moving = 0
  events.push({ type, lost, pos: s.pos, carry: s.carry.slice() })
}

function bank(s, events, rng) {
  if (s.carry.length === 0) {
    s.meter = 0
    s.woke = false
    s.guard = { mode: 'sleep', pos: TRACK, t: 0 }
    s.twitch = 0
    events.push({ type: 'emptyHome' })
    return
  }
  const mult = haulMultiplier(s.carry.length, s.streak)
  const points = Math.round(carryValue(s.carry) * mult)
  const clean = !s.woke
  const carry = s.carry.slice()
  s.score += points
  s.streak = !clean ? 0 : carry.length >= COMBO_CARRY ? s.streak + 1 : s.streak
  s.night += 1
  events.push({ type: 'bank', points, mult, clean, carry })
  const twist = TWISTS.find((t) => t.night === s.night)
  events.push({ type: 'night', night: s.night, twist: twist ? twist.label : null })
  freshNight(s, rng)
  freshTrip(s, rng)
}

function pickEggs(s, from, to, events) {
  EGGS.forEach((egg, i) => {
    if (s.taken[i] || from > egg.pos || to < egg.pos) return
    let dropped = null
    if (s.carry.length >= MAX_CARRY) {
      const worst = Math.min(...s.carry)
      if (worst >= i) return
      s.carry.splice(s.carry.indexOf(worst), 1)
      s.taken[worst] = false
      dropped = worst
    }
    s.carry.push(i)
    s.taken[i] = true
    s.deepest = Math.max(s.deepest, i)
    events.push({ type: 'pick', tier: i, dropped })
  })
}

export function step(s, holding, dt, rng) {
  const events = []
  if (!holding) s.needRelease = false
  const pressing = holding && !s.needRelease

  if (s.phase === 'over') return events
  if (s.phase === 'ready') {
    if (!pressing) return events
    s.phase = 'play'
    events.push({ type: 'start' })
  }
  s.time += dt

  if (s.phase === 'caught') {
    s.pause -= dt
    if (s.pause > 0) return events
    if (s.hearts <= 0) {
      s.phase = 'over'
      events.push({ type: 'over' })
      return events
    }
    s.phase = 'play'
    freshNight(s, rng)
    freshTrip(s, rng)
    return events
  }

  const from = s.pos
  const speed = (pressing ? TUNING.sneak : TUNING.run) * loadFactor(s.carry.length)
  if (pressing) {
    s.pos = Math.min(MOLE_MAX, s.pos + speed * dt)
    s.facing = 1
  } else if (s.pos > 0) {
    s.pos = Math.max(0, s.pos - speed * dt)
    s.facing = -1
  }
  s.moving = s.pos > from ? 1 : s.pos < from ? -1 : 0
  if (s.moving > 0) pickEggs(s, from, s.pos, events)

  if (s.moving < 0 && s.pos === 0) {
    bank(s, events, rng)
    return events
  }

  s.clock -= dt
  if (s.clock <= 0) {
    s.clock = 0
    loseHeart(s, events, 'dawn', rng)
    return events
  }

  if (hasTwist(s.night, 'sentry')) {
    s.sentryT += dt
    const mode = sentryMode(s)
    if (mode !== 'awake') s.sentryHit = false
    else if (!s.sentryHit && s.pos > 0 && Math.abs(s.pos - SENTRY.pos) <= SENTRY.reach && s.guard.mode === 'sleep') {
      s.sentryHit = true
      s.meter += SENTRY.jolt
      events.push({ type: 'spotted' })
    }
  }

  if (s.guard.mode === 'startle') {
    s.guard.t -= dt
    if (s.guard.t <= 0) s.guard.mode = 'chase'
  } else if (s.guard.mode === 'chase') {
    s.guard.pos -= chaseSpeed(s.night) * dt
    if (s.guard.pos <= s.pos) {
      s.guard.pos = s.pos
      loseHeart(s, events, 'caught', rng)
    }
  } else if (s.pos > 0) {
    if (hasTwist(s.night, 'squeak')) {
      const on = Math.abs(s.pos - s.squeakAt) <= SQUEAK.reach
      if (on && !s.onSqueak) {
        s.meter += s.moving > 0 ? SQUEAK.sneak : SQUEAK.run
        events.push({ type: 'squeak' })
      }
      s.onSqueak = on
    }
    if (s.moving !== 0 || pressing) {
      s.meter += noiseRate(s.pos, s.night) * (pressing ? 1 : TUNING.runNoise) * dt
    }
    if (s.twitch > 0) {
      s.twitch -= dt
      if (s.twitch <= 0) {
        s.twitch = 0
        s.meter += pressing ? TUNING.joltSneak : TUNING.joltRun
        events.push({ type: 'jolt', heard: pressing })
        s.gap = twitchGap(s.night, rng)
      }
    } else if (s.pos > EGGS[0].pos * 0.6) {
      s.gap -= dt
      if (s.gap <= 0) {
        s.twitch = TUNING.twitchWarn
        events.push({ type: 'twitch' })
      }
    }
    if (s.meter >= 1) wake(s, events)
  }

  return events
}
