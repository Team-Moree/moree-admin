import { MOLLIES, MOLLY_BY_ID, RARITIES } from './mollies';

export const TUNING = {
  barStart: 50,
  battleMs: 30000,
  graceMs: 1800,
  tapPush: 0.72,
  botPush: 3,
  warmupStart: 0.35,
  warmupStep: 0.11,
  surgeAtMs: 11000,
  surgeWarmupMs: 20000,
  surgePerSec: 0.36,
  botGrowth: 0.055,
  botRebirth: 1.56,
  rebirthPower: 1.5,
  rebirthRound: 10,
  bossEvery: 5,
  bossStrength: 1.15,
  relief: 0.85,
  reliefFloor: 0.45,
  levelBase: 220,
  levelStep: 0.06,
  maxInputPerSec: 20,
  comboResetMs: 700,
  feverTaps: 65,
  feverMs: 5000,
  feverMul: 3,
  comboMilestone: 25,
  shieldHits: 12,
  shieldBurst: 1.5,
  eggMs: 3000,
  eggHits: 5,
  eggPush: 11,
  fragmentsPerEgg: 3,
  switchCeiling: 50,
  autoCapPerSec: 2,
  autoShareOfBot: 0.12,
  botMollyShare: 0.7,
  mollyMaxLevel: 5,
  mollyLevelStep: 0.25,
  hatchCracks: 3,
  legendPity: 40,
};

const NEW_SAVE = {
  v: 1,
  round: 1,
  rebirths: 0,
  deok: 0,
  runDeok: 0,
  fails: 0,
  wins: 0,
  losses: 0,
  bestRound: 1,
  bestCombo: 0,
  taps: 0,
  mollies: {},
  eggs: 0,
  fragments: 0,
  sinceLegend: 0,
  question: 0,
};

const count = (value, fallback, min = 0) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min ? value : fallback;

export function parseSave(raw, question = 0) {
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    data = null;
  }
  if (!data || typeof data !== 'object' || data.v !== NEW_SAVE.v) return { ...NEW_SAVE, mollies: {}, question };

  const mollies = {};
  Object.entries(data.mollies && typeof data.mollies === 'object' ? data.mollies : {}).forEach(([id, level]) => {
    if (Object.hasOwn(MOLLY_BY_ID, id) && count(level, 0, 1)) {
      mollies[id] = Math.min(TUNING.mollyMaxLevel, Math.floor(level));
    }
  });
  const int = (key, min = 0) => Math.floor(count(data[key], NEW_SAVE[key], min));
  return {
    v: NEW_SAVE.v,
    round: int('round', 1),
    rebirths: Math.min(int('rebirths'), 100),
    deok: count(data.deok, 0),
    runDeok: count(data.runDeok, 0),
    fails: int('fails'),
    wins: int('wins'),
    losses: int('losses'),
    bestRound: int('bestRound', 1),
    bestCombo: int('bestCombo'),
    taps: int('taps'),
    mollies,
    eggs: int('eggs'),
    fragments: int('fragments') % TUNING.fragmentsPerEgg,
    sinceLegend: int('sinceLegend') % TUNING.legendPity,
    question: int('question'),
  };
}

export const createState = (save) => ({ phase: 'pick', save, battle: null, result: null, hatch: { cracks: 0, reveal: null }, fx: [] });

export const levelOf = (runDeok) => 1 + Math.floor(Math.sqrt(runDeok / TUNING.levelBase));

export const levelFloor = (level) => TUNING.levelBase * (level - 1) ** 2;

export const isBossRound = (round) => round % TUNING.bossEvery === 0;

export const canRebirth = (save) => save.round >= TUNING.rebirthRound;

export const legendIn = (save) => TUNING.legendPity - save.sinceLegend;

export function mollyStats(mollies) {
  let tapBonus = 0;
  let autoPerSec = 0;
  Object.entries(mollies).forEach(([id, level]) => {
    const scale = 1 + TUNING.mollyLevelStep * (level - 1);
    tapBonus += MOLLY_BY_ID[id].tapBonus * scale;
    autoPerSec += MOLLY_BY_ID[id].autoPerSec * scale;
  });
  return { tapBonus, autoPerSec: Math.min(TUNING.autoCapPerSec, autoPerSec) };
}

export function tapPower(save) {
  const level = 1 + TUNING.levelStep * (levelOf(save.runDeok) - 1);
  return level * TUNING.rebirthPower ** save.rebirths * (1 + mollyStats(save.mollies).tapBonus);
}

export function botStrength(save) {
  const growth = 1 + TUNING.botGrowth * (save.round - 1);
  const boss = isBossRound(save.round) ? TUNING.bossStrength : 1;
  const relief = Math.max(TUNING.reliefFloor, TUNING.relief ** save.fails);
  const rival = (1 + mollyStats(save.mollies).tapBonus) ** TUNING.botMollyShare;
  return growth * TUNING.botRebirth ** save.rebirths * rival * boss * relief;
}

export const botAggression = (round) => Math.min(1, TUNING.warmupStart + TUNING.warmupStep * (round - 1));

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function schedule(random, amount, from, to) {
  const span = (to - from) / Math.max(1, amount);
  return Array.from({ length: amount }, (_, i) => from + span * i + random() * span * 0.6);
}

function startBattle(save, side, seed) {
  const random = seeded(seed);
  const boss = isBossRound(save.round);
  const shields = boss ? 3 : save.round === 1 ? 0 : random() < 0.65 ? 1 : 0;
  const eggs = random() < 0.4 ? 2 : 1;
  return {
    side,
    boss,
    bar: TUNING.barStart,
    elapsed: 0,
    started: false,
    taps: 0,
    gained: 0,
    recent: [],
    combo: 0,
    maxCombo: 0,
    idle: 0,
    charge: 0,
    feverLeft: 0,
    shield: null,
    shieldTimes: schedule(random, shields, 3500, 16000),
    egg: null,
    eggTimes: schedule(random, eggs, 2500, 13000),
    eggXs: Array.from({ length: eggs }, () => 0.18 + random() * 0.64),
    eggsGrabbed: 0,
    switched: false,
    crossed: {},
  };
}

const pushPerTap = (save, battle) =>
  (TUNING.tapPush * tapPower(save) * (battle.feverLeft > 0 ? TUNING.feverMul : 1)) / botStrength(save);

export const surgeStart = (round) => TUNING.surgeAtMs + (1 - botAggression(round)) * TUNING.surgeWarmupMs;

export const surge = (round, elapsed) => 1 + (TUNING.surgePerSec * Math.max(0, elapsed - surgeStart(round))) / 1000;

function crossings(battle, fx) {
  const crossed = { ...battle.crossed };
  const mark = (key, hit) => {
    if (hit && !crossed[key]) {
      crossed[key] = true;
      fx.push({ type: key });
    }
  };
  mark('ahead', battle.bar >= 70);
  mark('almost', battle.bar >= 88);
  mark('danger', battle.bar <= 22);
  return { ...battle, crossed };
}

function finish(state, save, battle, won, reason, fx) {
  const eggsWon = won ? (battle.boss ? 2 : 1) : 0;
  const next = {
    ...save,
    wins: save.wins + (won ? 1 : 0),
    losses: save.losses + (won ? 0 : 1),
    round: save.round + (won ? 1 : 0),
    fails: won ? 0 : save.fails + 1,
    bestRound: Math.max(save.bestRound, save.round + (won ? 1 : 0)),
    eggs: save.eggs + eggsWon,
  };
  fx.push({ type: won ? 'win' : 'lose' });
  return {
    ...state,
    phase: 'result',
    save: next,
    battle: null,
    hatch: { cracks: 0, reveal: null },
    result: {
      won,
      reason,
      side: battle.side,
      boss: battle.boss,
      round: save.round,
      ms: battle.elapsed,
      taps: battle.taps,
      maxCombo: battle.maxCombo,
      gained: battle.gained,
      eggsWon,
      eggsGrabbed: battle.eggsGrabbed,
    },
    fx,
  };
}

function settle(state, save, battle, fx) {
  const marked = crossings(battle, fx);
  if (marked.bar >= 100) return finish(state, save, { ...marked, bar: 100 }, true, 'push', fx);
  if (marked.bar <= 0) return finish(state, save, { ...marked, bar: 0 }, false, 'push', fx);
  if (marked.elapsed >= TUNING.battleMs) return finish(state, save, marked, marked.bar >= TUNING.barStart, 'time', fx);
  return { ...state, save, battle: marked, fx };
}

function tap(state, event) {
  let battle = state.battle;
  let save = state.save;
  const recent = battle.recent.filter((at) => battle.elapsed - at < 1000);
  if (recent.length >= TUNING.maxInputPerSec) return { ...state, fx: [] };

  const fx = [];
  const fever = battle.feverLeft > 0;
  const gain = tapPower(save) * (fever ? TUNING.feverMul : 1);
  const push = pushPerTap(save, battle);
  const combo = battle.combo + 1;
  const level = levelOf(save.runDeok);

  battle = {
    ...battle,
    started: true,
    recent: [...recent, battle.elapsed],
    taps: battle.taps + 1,
    gained: battle.gained + gain,
    combo,
    maxCombo: Math.max(battle.maxCombo, combo),
    idle: 0,
  };
  save = {
    ...save,
    deok: save.deok + gain,
    runDeok: save.runDeok + gain,
    taps: save.taps + 1,
    bestCombo: Math.max(save.bestCombo, combo),
  };
  fx.push({ type: 'tap', gain, fever, egg: Boolean(event.egg && battle.egg) });
  if (combo % TUNING.comboMilestone === 0) fx.push({ type: 'combo', combo });
  if (levelOf(save.runDeok) > level) fx.push({ type: 'level', level: levelOf(save.runDeok) });

  if (!fever) {
    const charge = battle.charge + 1;
    if (charge >= TUNING.feverTaps) {
      battle = { ...battle, charge: 0, feverLeft: TUNING.feverMs };
      fx.push({ type: 'fever' });
    } else {
      battle = { ...battle, charge };
    }
  }

  if (battle.shield) {
    const hits = battle.shield.hits - 1;
    if (hits > 0) {
      battle = { ...battle, shield: { hits } };
      fx.push({ type: 'block' });
    } else {
      battle = { ...battle, shield: null, bar: battle.bar + TUNING.shieldHits * push * TUNING.shieldBurst };
      fx.push({ type: 'break' });
    }
  } else {
    battle = { ...battle, bar: battle.bar + push };
  }

  if (event.egg && battle.egg) {
    const hits = battle.egg.hits + 1;
    if (hits < TUNING.eggHits) {
      battle = { ...battle, egg: { ...battle.egg, hits } };
    } else {
      const fragments = save.fragments + 1;
      const whole = fragments >= TUNING.fragmentsPerEgg;
      save = { ...save, fragments: whole ? 0 : fragments, eggs: save.eggs + (whole ? 1 : 0) };
      battle = { ...battle, egg: null, eggsGrabbed: battle.eggsGrabbed + 1, bar: battle.bar + TUNING.eggPush };
      fx.push({ type: 'grab', whole });
    }
  }

  return settle(state, save, battle, fx);
}

function tick(state, { dt }) {
  let { battle } = state;
  const fx = [];
  const elapsed = battle.elapsed + dt;
  const surgeAt = surgeStart(state.save.round);
  if (battle.elapsed < surgeAt && elapsed >= surgeAt) fx.push({ type: 'surge' });
  const started = battle.started || elapsed >= TUNING.graceMs;
  battle = {
    ...battle,
    elapsed,
    started,
    idle: battle.idle + dt,
    feverLeft: Math.max(0, battle.feverLeft - dt),
  };

  if (battle.combo && battle.idle >= TUNING.comboResetMs) {
    battle = { ...battle, combo: 0, charge: Math.floor(battle.charge / 2) };
  }

  if (!battle.shield && battle.shieldTimes.length && elapsed >= battle.shieldTimes[0]) {
    battle = { ...battle, shield: { hits: TUNING.shieldHits }, shieldTimes: battle.shieldTimes.slice(1) };
    fx.push({ type: 'shield' });
  }

  if (battle.egg) {
    const left = battle.egg.left - dt;
    if (left > 0) {
      battle = { ...battle, egg: { ...battle.egg, left } };
    } else {
      battle = { ...battle, egg: null };
      fx.push({ type: 'eggGone' });
    }
  } else if (battle.eggTimes.length && elapsed >= battle.eggTimes[0]) {
    battle = {
      ...battle,
      egg: { left: TUNING.eggMs, hits: 0, x: battle.eggXs[0] },
      eggTimes: battle.eggTimes.slice(1),
      eggXs: battle.eggXs.slice(1),
    };
    fx.push({ type: 'egg' });
  }

  if (started) {
    const botPush = TUNING.botPush * botAggression(state.save.round) * surge(state.save.round, elapsed);
    let bar = battle.bar - (botPush * dt) / 1000;
    if (!battle.shield) {
      const auto = mollyStats(state.save.mollies).autoPerSec * pushPerTap(state.save, battle);
      bar += (Math.min(auto, TUNING.botPush * TUNING.autoShareOfBot) * dt) / 1000;
    }
    battle = { ...battle, bar };
  }

  return settle(state, state.save, battle, fx);
}

function hatch(state, { rarityRoll, pickRoll }) {
  const { save } = state;
  if (save.eggs < 1) return { ...state, fx: [] };
  const cracks = state.hatch.cracks + 1;
  if (cracks < TUNING.hatchCracks) {
    return { ...state, hatch: { cracks, reveal: null }, fx: [{ type: 'crack' }] };
  }

  let rarity = 'legend';
  if (legendIn(save) > 1) {
    let left = rarityRoll * 100;
    rarity = Object.keys(RARITIES).find((key) => (left -= RARITIES[key].odds) < 0) ?? 'common';
  }
  const pool = MOLLIES.filter((m) => m.rarity === rarity);
  const { id } = pool[Math.min(pool.length - 1, Math.floor(pickRoll * pool.length))];
  const owned = save.mollies[id] ?? 0;
  const level = Math.min(TUNING.mollyMaxLevel, owned + 1);
  return {
    ...state,
    save: {
      ...save,
      eggs: save.eggs - 1,
      mollies: { ...save.mollies, [id]: level },
      sinceLegend: rarity === 'legend' ? 0 : save.sinceLegend + 1,
    },
    hatch: { cracks: 0, reveal: { id, level, isNew: !owned, maxed: owned === level } },
    fx: [{ type: 'hatch', rarity }],
  };
}

export function reduce(state, event) {
  switch (event.type) {
    case 'pick':
      if (state.phase !== 'pick') return state;
      return { ...state, phase: 'battle', battle: startBattle(state.save, event.side, event.seed), result: null, fx: [{ type: 'start' }] };
    case 'retry':
      if (state.phase !== 'result' || state.result.won) return state;
      return {
        ...state,
        phase: 'battle',
        battle: startBattle(state.save, state.result.side, event.seed),
        result: null,
        hatch: { cracks: 0, reveal: null },
        fx: [{ type: 'start' }],
      };
    case 'tap':
      return state.phase === 'battle' ? tap(state, event) : state;
    case 'tick':
      return state.phase === 'battle' ? tick(state, event) : state;
    case 'switch': {
      const { battle } = state;
      if (state.phase !== 'battle' || battle.switched) return state;
      return {
        ...state,
        battle: {
          ...battle,
          switched: true,
          side: battle.side === 'a' ? 'b' : 'a',
          bar: Math.min(TUNING.switchCeiling, 100 - battle.bar),
          crossed: {},
        },
        fx: [{ type: 'switch' }],
      };
    }
    case 'next':
      if (state.phase !== 'result') return state;
      return {
        ...state,
        phase: 'pick',
        result: null,
        hatch: { cracks: 0, reveal: null },
        save: { ...state.save, question: state.save.question + 1 },
        fx: [],
      };
    case 'hatch':
      return state.phase === 'battle' ? state : hatch(state, event);
    case 'closeHatch':
      return { ...state, hatch: { cracks: 0, reveal: null }, fx: [] };
    case 'rebirth': {
      if (state.phase === 'battle' || !canRebirth(state.save)) return state;
      const save = {
        ...state.save,
        round: 1,
        runDeok: 0,
        fails: 0,
        rebirths: state.save.rebirths + 1,
        question: state.save.question + (state.phase === 'result' ? 1 : 0),
      };
      return { ...createState(save), fx: [{ type: 'rebirth' }] };
    }
    default:
      return state;
  }
}
