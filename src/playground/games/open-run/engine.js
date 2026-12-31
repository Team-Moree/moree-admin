export const TICK = 1 / 120;
export const PLAYER_X = 72;
export const UNITS_PER_METER = 16;
export const CHECKPOINT_UNITS = 500 * UNITS_PER_METER;
export const STRIDE = 44;
export const PLAYER_W = 26;
export const PLAYER_H = 46;
export const FEVER_NEED = 14;
export const FEVER_SECONDS = 4;
export const MAX_LEVEL = 20;

const GRAVITY = 1900;
const JUMP_SPEED = 620;
const AIR_JUMP_SPEED = 540;
const BUFFER_SECONDS = 0.12;
const FEVER_BOOST = 1.7;
const CLEAR_AFTER_FEVER_SECONDS = 1.9;
const GRACE_SECONDS = 0.6;
const SPAWN_AHEAD = 900;

export const OBSTACLES = {
  cone: { w: 24, bottom: 0, top: 33, before: 0.28, after: 0.36, near: 30, from: 0, weight: 3 },
  box: { w: 36, bottom: 0, top: 36, before: 0.28, after: 0.36, near: 28, from: 0, weight: 2 },
  puddle: { w: 68, bottom: 0, top: 4, before: 0.3, after: 0.36, near: 10, from: 60, weight: 2 },
  banner: { w: 50, bottom: 64, top: 600, before: 0.16, after: 0.12, near: 8, from: 90, weight: 2.4 },
  carrier: { w: 32, bottom: 0, top: 46, before: 0.28, after: 0.36, near: 26, from: 130, weight: 2 },
  stack: { w: 38, bottom: 0, top: 106, before: 0.55, after: 0.5, near: 18, from: 260, weight: 1.3 },
  cones: { w: 58, bottom: 0, top: 33, before: 0.3, after: 0.36, near: 28, from: 350, weight: 1.6 },
};

export const speedAt = (dist, level) => {
  const meters = dist / UNITS_PER_METER;
  return 232 + level * 2 + 300 * (1 - Math.exp(-meters / 1100)) + 0.07 * meters;
};

export const viewWidthAt = (speed) => 400 + Math.min(90, Math.max(0, (speed - 232) * 0.19));

export const scoreOf = (run) =>
  Math.floor((run.dist / UNITS_PER_METER + run.bonus) * (1 + run.level * 0.02));

export const metersOf = (run) => Math.floor(run.dist / UNITS_PER_METER);

export const createPlayer = () => ({ y: 0, vy: 0, jumps: 0, buffer: 0 });

export const jumpPlayer = (player) => {
  if (player.jumps >= 2) {
    player.buffer = BUFFER_SECONDS;
    return null;
  }
  const air = player.jumps > 0;
  player.vy = air ? AIR_JUMP_SPEED : JUMP_SPEED;
  player.jumps += 1;
  return air ? 'double' : 'jump';
};

export const movePlayer = (player, events) => {
  if (player.y > 0 || player.vy > 0) {
    player.vy -= GRAVITY * TICK;
    player.y += player.vy * TICK;
    if (player.y <= 0) {
      player.y = 0;
      player.vy = 0;
      player.jumps = 0;
      events?.push({ type: 'land' });
      if (player.buffer > 0) {
        player.buffer = 0;
        jumpPlayer(player);
        events?.push({ type: 'jump' });
      }
    }
  }
  if (player.buffer > 0) player.buffer -= TICK;
};

export const clearanceOf = (player, obstacle, dist) => {
  if (Math.abs(obstacle.x - dist) >= (obstacle.w + PLAYER_W) / 2 - 6) return Infinity;
  const above = player.y - obstacle.top;
  const below = obstacle.bottom - (player.y + PLAYER_H);
  return Math.max(above, below);
};

const pickKind = (meters, random) => {
  const open = Object.entries(OBSTACLES).filter(([, spec]) => meters >= spec.from);
  let roll = random() * open.reduce((sum, [, spec]) => sum + spec.weight, 0);
  for (const [kind, spec] of open) {
    roll -= spec.weight;
    if (roll <= 0) return kind;
  }
  return 'cone';
};

const addStick = (run, x, y) => {
  run.items.push({ id: ++run.nextId, x, y, taken: false, missed: false });
};

const addSticks = (run, kind, x, speed, random) => {
  if (random() > 0.52) return;
  if (kind === 'banner') {
    for (const offset of [-44, 0, 44]) addStick(run, x + offset, 24);
    return;
  }
  const [edge, peak] = kind === 'stack' ? [142, 184] : [96, 122];
  addStick(run, x - speed * 0.17, edge);
  addStick(run, x, peak);
  addStick(run, x + speed * 0.17, edge);
};

const spawnNext = (run, random) => {
  const meters = run.genX / UNITS_PER_METER;
  const speed = speedAt(run.genX, run.level);
  const kind = run.spawned === 0 ? 'cone' : pickKind(meters, random);
  const spec = OBSTACLES[kind];
  const breath = (0.06 + 0.5 * Math.exp(-meters / 900)) * (0.5 + random());
  let x = run.genX + (run.genAfter + spec.before + breath) * speed;

  const gate = run.genCheckpoint * CHECKPOINT_UNITS;
  if (x + spec.w / 2 > gate - speed * 0.9) {
    const reopen = gate + speed * 1.4;
    for (let i = -2; i <= 2; i += 1) addStick(run, gate + i * 56, 24);
    x = Math.max(x, reopen);
    run.genCheckpoint += 1;
  }

  const widen = kind === 'puddle' ? Math.min(70, (speed - 232) * 0.25) : 0;
  run.obstacles.push({
    id: ++run.nextId,
    kind,
    x,
    w: spec.w + widen,
    bottom: spec.bottom,
    top: spec.top,
    passed: false,
    knocked: false,
    clearance: Infinity,
  });
  addSticks(run, kind, x, speed, random);
  run.genX = x;
  run.genAfter = spec.after;
  run.spawned += 1;
};

export const generate = (run, until, random) => {
  while (run.genX < until) spawnNext(run, random);
};

export const createRun = ({ level = 0, random }) => {
  const run = {
    phase: 'ready',
    level: Math.min(MAX_LEVEL, Math.max(0, level)),
    time: 0,
    carry: 0,
    dist: 0,
    speed: 0,
    steps: 0,
    nextStepAt: STRIDE,
    player: createPlayer(),
    obstacles: [],
    items: [],
    nextId: 0,
    spawned: 0,
    genX: 420,
    genAfter: 0,
    genCheckpoint: 1,
    checkpoints: 0,
    streak: 0,
    fever: 0,
    grace: 0,
    bonus: 0,
    sticks: 0,
    nears: 0,
    cause: null,
  };
  run.speed = speedAt(0, run.level);
  generate(run, SPAWN_AHEAD, random);
  return run;
};

export const tap = (run) => {
  if (run.phase === 'dead') return [];
  const events = [];
  if (run.phase === 'ready') {
    run.phase = 'running';
    events.push({ type: 'start' });
  }
  const type = jumpPlayer(run.player);
  if (type) events.push({ type });
  return events;
};

const endFever = (run, events) => {
  run.fever = 0;
  run.grace = GRACE_SECONDS;
  const safeUntil = run.dist + speedAt(run.dist, run.level) * CLEAR_AFTER_FEVER_SECONDS;
  for (const obstacle of run.obstacles) {
    if (!obstacle.passed && !obstacle.knocked && obstacle.x < safeUntil) {
      obstacle.knocked = true;
      events.push({ type: 'knock', obstacle });
    }
  }
  events.push({ type: 'feverEnd' });
};

const touchObstacles = (run, events) => {
  for (const obstacle of run.obstacles) {
    if (obstacle.passed || obstacle.knocked) continue;
    const clearance = clearanceOf(run.player, obstacle, run.dist);
    if (run.fever > 0) {
      if (obstacle.x - run.dist < 30) {
        obstacle.knocked = true;
        run.bonus += 10;
        events.push({ type: 'knock', obstacle, bonus: 10 });
      }
      continue;
    }
    if (clearance < 0 && run.grace <= 0) {
      run.phase = 'dead';
      run.cause = obstacle.kind;
      events.push({ type: 'crash', obstacle });
      return;
    }
    obstacle.clearance = Math.min(obstacle.clearance, clearance);
    if (run.dist - obstacle.x > (obstacle.w + PLAYER_W) / 2) {
      obstacle.passed = true;
      if (run.grace <= 0 && obstacle.clearance < OBSTACLES[obstacle.kind].near) {
        run.nears += 1;
        run.bonus += 25;
        events.push({ type: 'near', bonus: 25 });
      }
    }
  }
};

const touchItems = (run, events) => {
  const middle = run.player.y + PLAYER_H / 2;
  for (const item of run.items) {
    if (item.taken || item.missed) continue;
    const dx = item.x - run.dist;
    const inMagnet = run.fever > 0 && dx < 150;
    if (inMagnet || (Math.abs(dx) < 30 && Math.abs(item.y - middle) < 42)) {
      item.taken = true;
      run.sticks += 1;
      run.bonus += 5;
      if (run.fever <= 0) run.streak += 1;
      events.push({ type: 'stick', item, streak: run.streak });
      if (run.streak >= FEVER_NEED) {
        run.streak = 0;
        run.fever = FEVER_SECONDS;
        events.push({ type: 'fever' });
      }
    } else if (dx < -36) {
      item.missed = true;
      if (run.fever <= 0 && run.streak > 0) {
        run.streak = 0;
        events.push({ type: 'streakLost' });
      }
    }
  }
};

const advance = (run, random, events) => {
  run.time += TICK;
  if (run.grace > 0) run.grace -= TICK;
  if (run.fever > 0) {
    run.fever -= TICK;
    if (run.fever <= 0) endFever(run, events);
  }
  run.speed = speedAt(run.dist, run.level) * (run.fever > 0 ? FEVER_BOOST : 1);
  run.dist += run.speed * TICK;
  movePlayer(run.player, events);

  while (run.dist >= run.nextStepAt) {
    run.steps += 1;
    run.nextStepAt += STRIDE;
    events.push({ type: 'step', steps: run.steps });
  }

  touchObstacles(run, events);
  if (run.phase !== 'running') return;
  touchItems(run, events);

  if (run.dist >= (run.checkpoints + 1) * CHECKPOINT_UNITS) {
    run.checkpoints += 1;
    run.bonus += 100;
    events.push({ type: 'checkpoint', number: run.checkpoints, bonus: 100 });
  }

  generate(run, run.dist + SPAWN_AHEAD, random);
  if (run.obstacles.length && run.obstacles[0].x < run.dist - 400) run.obstacles.shift();
  if (run.items.length && run.items[0].x < run.dist - 400) run.items.shift();
};

export const step = (run, dt, random) => {
  const events = [];
  if (run.phase !== 'running') return events;
  run.carry += Math.min(dt, 0.1);
  while (run.carry >= TICK && run.phase === 'running') {
    run.carry -= TICK;
    advance(run, random, events);
  }
  return events;
};
