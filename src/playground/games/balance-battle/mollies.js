const SURPRISED = '/lab/mascot-surprised.png';
const MOUND = '/lab/mascot-mound.png';

export const RARITIES = {
  common: { label: '일반', odds: 60, color: '#9aa4b8' },
  rare: { label: '희귀', odds: 28, color: '#4da3ff' },
  epic: { label: '영웅', odds: 10, color: '#b57bff' },
  legend: { label: '전설', odds: 2, color: '#ffc53d' },
};

const molly = (id, name, rarity, src, filter, prop, autoPerSec, tapBonus) => ({
  id, name, rarity, look: { src, filter, prop }, autoPerSec, tapBonus,
});

export const MOLLIES = [
  molly('sprout', '새싹 몰리', 'common', SURPRISED, 'none', '🌱', 0.15, 0.01),
  molly('digger', '땅파기 몰리', 'common', MOUND, 'none', '⛏️', 0.15, 0.01),
  molly('ticket', '티켓 몰리', 'common', SURPRISED, 'sepia(1) saturate(2.4) hue-rotate(60deg)', '🎫', 0.15, 0.01),
  molly('snack', '간식 몰리', 'common', MOUND, 'sepia(1) saturate(2.8) hue-rotate(-18deg)', '🍪', 0.15, 0.01),
  molly('camera', '찍덕 몰리', 'common', SURPRISED, 'sepia(1) saturate(1.8) hue-rotate(160deg)', '📷', 0.15, 0.01),
  molly('lightstick', '응원 몰리', 'rare', SURPRISED, 'sepia(1) saturate(4) hue-rotate(280deg)', '🪄', 0.25, 0.02),
  molly('runner', '오픈런 몰리', 'rare', MOUND, 'sepia(1) saturate(4) hue-rotate(170deg)', '👟', 0.25, 0.02),
  molly('gacha', '가챠 몰리', 'rare', SURPRISED, 'sepia(1) saturate(4) hue-rotate(90deg)', '🔮', 0.25, 0.02),
  molly('wizard', '성지순례 몰리', 'epic', MOUND, 'sepia(1) saturate(5) hue-rotate(220deg)', '🗺️', 0.4, 0.03),
  molly('knight', '굿즈 수호 몰리', 'epic', SURPRISED, 'sepia(1) saturate(3) hue-rotate(190deg) brightness(1.15)', '🛡️', 0.4, 0.03),
  molly('golden', '황금 몰리', 'legend', SURPRISED, 'sepia(1) saturate(6) brightness(1.2)', '👑', 0.7, 0.05),
  molly('comet', '별똥별 몰리', 'legend', MOUND, 'sepia(1) saturate(5) hue-rotate(310deg) brightness(1.3)', '🌠', 0.7, 0.05),
];

export const MOLLY_BY_ID = Object.fromEntries(MOLLIES.map((m) => [m.id, m]));
