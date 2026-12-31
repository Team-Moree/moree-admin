const MIN_PARTIAL_LENGTH = 3;
const MAX_WORDS = 5;
const MAX_SUGGESTIONS = 8;
const NOISE_WORD = /^(팝업|팝업스토어|팝업샵|팝업카페|스토어|콜라보|콜라보카페|카페|전시|전시회|특별전|기념|공식|페어|온리샵|크리스마스|윈터|홀리데이|한정|오픈|in|pop|up|popup|store|shop|cafe|the|\d+주년|\d+)$/;

const normalize = (text) => (text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

export const formatFandomTarget = ({ name, type, source }) => {
  if (type === 'WORK') return `${name} (작품)`;
  return source ? `${name} (${source})` : name;
};

export const toFandomTargetOption = (target) => ({
  value: target.fandomTargetId,
  label: formatFandomTarget(target),
});

const splitTitle = (title) => (title || '')
  .split(/[^\p{L}\p{N}]+/u)
  .map(normalize)
  .filter(Boolean);

export const extractSearchWords = (title) => [...new Set(splitTitle(title))]
  .filter((word) => word.length >= 2 && !NOISE_WORD.test(word))
  .slice(0, MAX_WORDS);

export const pickTitleMatches = (title, targets) => {
  const words = splitTitle(title);
  const phrases = new Set();
  words.forEach((_, start) => {
    for (let end = start + 1; end <= words.length; end += 1) phrases.add(words.slice(start, end).join(''));
  });
  const meaningful = words.filter((word) => word.length >= MIN_PARTIAL_LENGTH && !NOISE_WORD.test(word));

  const rank = ({ name, type }) => {
    const target = normalize(name);
    if (!target || NOISE_WORD.test(target)) return null;
    const typeRank = type === 'WORK' ? 0 : 1;
    if (phrases.has(target)) return typeRank;
    if (type !== 'WORK') return null;
    const partial = meaningful.some((word) => target.startsWith(word)
      || (target.length >= MIN_PARTIAL_LENGTH && word.startsWith(target)));
    return partial ? 2 : null;
  };

  return [...new Map(targets.map((target) => [target.fandomTargetId, target])).values()]
    .map((target) => ({ target, rank: rank(target) }))
    .filter((item) => item.rank !== null)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, MAX_SUGGESTIONS)
    .map((item) => item.target);
};
