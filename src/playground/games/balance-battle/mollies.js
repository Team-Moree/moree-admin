export const art = (name) => `/lab/mollies/${name}.webp`;

export const RARITIES = {
  common: { label: '일반', odds: 60, color: '#b8c0d0' },
  rare: { label: '희귀', odds: 28, color: '#4da3ff' },
  epic: { label: '영웅', odds: 10, color: '#b57bff' },
  legend: { label: '전설', odds: 2, color: '#ffc53d' },
};

const molly = (id, name, rarity, autoPerSec, tapBonus, line) => ({ id, name, rarity, src: art(id), autoPerSec, tapBonus, line });

export const MOLLIES = [
  molly('youngest', '입덕 새내기 몰리', 'common', 0.15, 0.01, '어제 입덕했는데 벌써 통장이 가벼워요.'),
  molly('waiting', '존버 몰리', 'common', 0.15, 0.01, '재입고될 때까지 여기서 안 움직여.'),
  molly('snack', '간식 몰리', 'common', 0.15, 0.01, '정주행에는 과자가 필수지.'),
  molly('camera', '찍덕 몰리', 'common', 0.15, 0.01, '방금 표정 봤어? 나만 찍었어.'),
  molly('popper', '생일카페 몰리', 'common', 0.15, 0.01, '최애 생일은 국경일이야.'),
  molly('cheer', '응원 몰리', 'rare', 0.25, 0.02, '목은 쉬어도 팔은 안 쉰다!'),
  molly('gamer', '겜덕 몰리', 'rare', 0.25, 0.02, '한 판만 더. 진짜 마지막.'),
  molly('fanart', '금손 몰리', 'rare', 0.25, 0.02, '떡밥이 없으면 내가 그리면 돼.'),
  molly('wizard', '전생했더니 마법사 몰리', 'epic', 0.4, 0.03, '이세계에도 가챠는 있더라.'),
  molly('villainess', '악녀 몰리', 'epic', 0.4, 0.03, '오호호, 그 굿즈는 제가 선점했답니다.'),
  molly('duke', '북부대공 몰리', 'legend', 0.7, 0.05, '…네 최애라면, 내가 지켜주지.'),
  molly('center', '센터 몰리', 'legend', 0.7, 0.05, '등장만으로 2D가 4D가 된다.'),
];

export const MOLLY_BY_ID = Object.fromEntries(MOLLIES.map((m) => [m.id, m]));
