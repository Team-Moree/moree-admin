import { MAX_LEVEL } from './engine';

const KEY = 'moree-play-open-run-v1';

export const LOOKS = [
  { id: 'cheer', name: '응원단 몰리', at: 0 },
  { id: 'fan', name: '고인물 덕후 몰리', at: 600 },
  { id: 'popper', name: '생일카페 몰리', at: 2000 },
  { id: 'maid', name: '콜라보 메이드 몰리', at: 4500 },
  { id: 'wizard', name: '이세계 마법사 몰리', at: 8000 },
  { id: 'butler', name: '집사 몰리', at: 13000 },
  { id: 'villainess', name: '회귀한 악녀 몰리', at: 20000 },
  { id: 'duke', name: '북부대공 몰리', at: 30000 },
];

const RANKS = [
  [6000, '덕질의 신'],
  [4000, '고인물'],
  [2500, '성덕'],
  [1500, '덕후'],
  [800, '입덕'],
  [300, '입덕 부정기'],
  [0, '머글'],
];

export const rankOf = (meters) => RANKS.find(([from]) => meters >= from)[1];

export const spriteOf = (id) => `/lab/mollies/${id}.webp`;

const stepsFor = (level) => 150 * level + 40 * level * level;

export const levelOf = (totalSteps) => {
  let level = 0;
  while (level < MAX_LEVEL && totalSteps >= stepsFor(level + 1)) level += 1;
  if (level === MAX_LEVEL) return { level, ratio: 1, left: 0 };
  const floor = stepsFor(level);
  const span = stepsFor(level + 1) - floor;
  return { level, ratio: (totalSteps - floor) / span, left: stepsFor(level + 1) - totalSteps };
};

export const unlockedLooks = (totalMeters) => LOOKS.filter((look) => totalMeters >= look.at);

export const nextLook = (totalMeters) => LOOKS.find((look) => totalMeters < look.at) ?? null;

const count = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

const clean = (raw) => {
  const totalMeters = count(raw?.totalMeters);
  const owned = unlockedLooks(totalMeters);
  return {
    best: count(raw?.best),
    totalSteps: count(raw?.totalSteps),
    totalMeters,
    look: owned.some((look) => look.id === raw?.look) ? raw.look : owned.at(-1).id,
    sound: raw?.sound === true,
  };
};

export const loadSave = () => {
  try {
    return clean(JSON.parse(window.localStorage.getItem(KEY)));
  } catch {
    return clean(null);
  }
};

export const writeSave = (save) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    return false;
  }
  return true;
};

export const bankRun = (save, run, banked, meters, score) => {
  const totalMeters = save.totalMeters + meters - banked.meters;
  const fresh = unlockedLooks(totalMeters).filter((look) => look.at > save.totalMeters);
  const next = {
    ...save,
    best: Math.max(save.best, score),
    totalSteps: save.totalSteps + run.steps - banked.steps,
    totalMeters,
    look: fresh.length ? fresh.at(-1).id : save.look,
  };
  banked.steps = run.steps;
  banked.meters = meters;
  return { save: next, fresh };
};
