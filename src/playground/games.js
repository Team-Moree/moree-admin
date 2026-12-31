import { lazy } from 'react';

const modules = import.meta.glob('./games/*/index.jsx');

const GAMES = [
  {
    id: 'balance-battle',
    episode: '제1화',
    title: '덕질 밸런스 연타 대전',
    tagline: '고르고, 두드리고, 각성해라',
    label: '무한 연타',
    cover: '/lab/mollies/face-angry.webp',
    colors: ['#ff4d6d', '#4361ee'],
  },
  {
    id: 'egg-heist',
    episode: '제2화',
    title: '황금알 도둑',
    tagline: '한 개만 더… 그게 화근이었다',
    label: '심장 쫄깃',
    cover: '/lab/mollies/goods-thief.webp',
    colors: ['#3c2a6b', '#f7b801'],
  },
  {
    id: 'open-run',
    episode: '제3화',
    title: '팝업 오픈런',
    tagline: '선착순 특전은 내가 받는다',
    label: '점점 빨라짐',
    cover: '/lab/mollies/cheer.webp',
    colors: ['#00b050', '#8fe3ff'],
  },
  {
    id: 'molly-merge',
    episode: '제4화',
    title: '몰리 합치기',
    tagline: '최애와 최애가 만나면?',
    label: '합체 진화',
    cover: '/lab/mollies/duke.webp',
    colors: ['#ff8fab', '#ffd166'],
  },
  {
    id: 'ticketing',
    episode: '제5화',
    title: '몰리 티켓팅',
    tagline: '정각에 눌러, 자리를 잡아라',
    label: '피켓팅 훈련',
    cover: '/lab/mollies/fan.webp',
    colors: ['#4361ee', '#ffe45c'],
  },
];

export const games = GAMES.filter(({ id }) => modules[`./games/${id}/index.jsx`]).map((game) => ({
  ...game,
  Game: lazy(modules[`./games/${game.id}/index.jsx`]),
}));
