import { SHOWS, TIERS } from './engine';

const KEY = 'moree-play-ticketing-v1';

const count = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

const clean = (raw) => ({
  sound: raw?.sound === true,
  runs: count(raw?.runs),
  wins: count(raw?.wins),
  reaction: count(raw?.reaction) || null,
  best: Object.fromEntries(
    SHOWS.filter(({ id }) => count(raw?.best?.[id]?.score) && TIERS[raw.best[id].tier]).map(({ id }) => [
      id,
      { score: count(raw.best[id].score), tier: raw.best[id].tier },
    ]),
  ),
});

export const loadSave = () => {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return clean(null);
  }
};

export const writeSave = (save) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    return false;
  }
  return true;
};

export const record = (save, { show, reaction, result }) => {
  const { won, score, tier } = result;
  const improved = won && score > (save.best[show.id]?.score ?? 0);
  return {
    improved,
    save: {
      ...save,
      runs: save.runs + 1,
      wins: save.wins + (won ? 1 : 0),
      reaction: reaction === null ? save.reaction : Math.min(save.reaction ?? Infinity, Math.max(1, Math.round(reaction))),
      best: improved ? { ...save.best, [show.id]: { score, tier } } : save.best,
    },
  };
};
