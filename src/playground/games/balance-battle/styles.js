import styled, { css, keyframes } from 'styled-components';

export const INK = '#1c1220';
export const GREEN = '#00b050';
export const SIDES = {
  a: { main: '#ff4d6d', deep: '#c81e4c' },
  b: { main: '#4c6fff', deep: '#2a3fc4' },
};

const rise = keyframes`
  from { opacity: 0; transform: translateY(14px) scale(0.96); }
  to { opacity: 1; transform: none; }
`;
const bob = keyframes`
  50% { transform: translateY(-6px); }
`;
const spin = keyframes`
  to { transform: rotate(1turn); }
`;
const cut = keyframes`
  0% { transform: translateX(-105%) skewY(-7deg); }
  16%, 80% { transform: translateX(0) skewY(-7deg); }
  100% { transform: translateX(105%) skewY(-7deg); }
`;
const banner = keyframes`
  0% { opacity: 0; transform: scale(1.6) rotate(-6deg); }
  14%, 78% { opacity: 1; transform: scale(1) rotate(-4deg); }
  100% { opacity: 0; transform: scale(0.9) rotate(-4deg); }
`;
const holo = keyframes`
  to { background-position: 200% 0; }
`;
const still = css`
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
const dots = css`
  background-image: radial-gradient(rgba(255, 255, 255, 0.14) 22%, transparent 23%);
  background-size: 12px 12px;
`;

export const Root = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  overflow: hidden;
  color: #fff;
  background: #17131f;
  font-weight: 700;
  word-break: keep-all;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;

  button {
    font: inherit;
    cursor: pointer;
    touch-action: manipulation;
  }

  button:focus-visible {
    outline: 3px solid #ffe45c;
    outline-offset: 2px;
  }

  img {
    pointer-events: none;
    -webkit-user-drag: none;
  }
`;

export const Hud = styled.header`
  position: relative;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: calc(8px + env(safe-area-inset-top)) 10px 8px;
`;

export const Round = styled.div`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  line-height: 1.25;
  text-align: center;
  white-space: nowrap;

  b {
    display: block;
    font-size: 16px;
    font-weight: 900;
  }

  span {
    opacity: 0.7;
  }
`;

export const IconButton = styled.button`
  flex: none;
  min-width: 40px;
  height: 40px;
  padding: 0 10px;
  color: ${INK};
  font-size: 16px;
  font-weight: 900;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 12px;
  box-shadow: 0 3px 0 ${INK};
`;

export const Betray = styled(IconButton)`
  font-size: 13px;
  background: ${(p) => (p.$hot ? '#ffe45c' : '#fff')};
  animation: ${(p) => (p.$hot ? css`${bob} 0.6s ease-in-out infinite` : 'none')};
  ${still}

  &:disabled {
    cursor: default;
    opacity: 0.35;
  }
`;

export const Body = styled.main`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: 4px 14px calc(12px + env(safe-area-inset-bottom));
  overflow-y: auto;
  ${dots}
`;

export const EpisodeTag = styled.span`
  align-self: center;
  padding: 3px 12px;
  color: ${INK};
  font-size: 13px;
  font-weight: 900;
  background: ${(p) => (p.$boss ? '#ffe45c' : '#fff')};
  border: 3px solid ${INK};
  border-radius: 999px;
`;

export const Dilemma = styled.h2`
  margin: 10px 0 0;
  color: #fff;
  font-size: clamp(22px, 6.6vw, 28px);
  font-weight: 900;
  line-height: 1.25;
  letter-spacing: -0.8px;
  text-align: center;
`;

export const Choices = styled.div`
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  flex: 1;
  gap: 12px;
  min-height: 170px;
  max-height: 380px;
  margin: 14px 0 8px;

  > i {
    position: absolute;
    top: 50%;
    left: 50%;
    display: grid;
    width: 52px;
    height: 52px;
    color: ${INK};
    font-size: 18px;
    font-style: normal;
    font-weight: 900;
    background: #ffe45c;
    border: 3px solid ${INK};
    border-radius: 50%;
    transform: translate(-50%, -50%) rotate(-8deg);
    place-items: center;
    pointer-events: none;
  }
`;

export const Choice = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: 0;
  padding: 10px 6px;
  color: #fff;
  background-color: ${(p) => SIDES[p.$side].main};
  background-image: repeating-conic-gradient(from 0deg at 50% 38%, rgba(255, 255, 255, 0.16) 0deg 5deg, transparent 5deg 14deg);
  border: 4px solid ${INK};
  border-radius: 20px;
  box-shadow: 0 6px 0 ${SIDES.a.deep};
  box-shadow: 0 6px 0 ${(p) => SIDES[p.$side].deep};

  &:active {
    transform: translateY(4px) scale(0.98);
    box-shadow: 0 2px 0 ${(p) => SIDES[p.$side].deep};
  }

  em {
    font-size: clamp(48px, 15vw, 68px);
    font-style: normal;
    line-height: 1;
    filter: drop-shadow(0 4px 0 rgba(28, 18, 32, 0.45));
  }

  strong {
    font-size: clamp(17px, 5vw, 21px);
    font-weight: 900;
    line-height: 1.25;
    text-shadow: 0 2px 0 ${INK};
  }
`;

export const Hint = styled.p`
  margin: 2px 0 8px;
  font-size: 13px;
  text-align: center;
  opacity: 0.85;
`;

export const Talk = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-bottom: 10px;

  img {
    flex: none;
    width: clamp(60px, 11vh, 92px);
    height: clamp(60px, 11vh, 92px);
    object-fit: contain;
    animation: ${bob} 1.8s ease-in-out infinite;
    ${still}
  }

  p {
    flex: 1;
    margin: 0;
    padding: 8px 12px;
    color: ${INK};
    font-size: 13px;
    line-height: 1.45;
    background: #fff;
    border: 3px solid ${INK};
    border-radius: 14px;
    box-shadow: 0 0 0 2px #fff;
  }

  b {
    display: block;
    color: ${GREEN};
    font-size: 12px;
    font-weight: 900;
  }
`;

export const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
`;

export const Chip = styled.button`
  padding: 8px 12px;
  color: ${INK};
  font-size: 13px;
  font-weight: 900;
  background: ${(p) => (p.$hot ? '#ffe45c' : '#fff')};
  border: 3px solid ${INK};
  border-radius: 12px;
  box-shadow: 0 3px 0 ${INK};
`;

export const Big = styled.button`
  width: 100%;
  padding: 14px;
  color: #fff;
  font-size: 20px;
  font-weight: 900;
  background: ${GREEN};
  border: 4px solid ${INK};
  border-radius: 16px;
  box-shadow: 0 5px 0 ${INK};
  text-shadow: 0 2px 0 ${INK};

  &:active {
    transform: translateY(3px);
    box-shadow: 0 2px 0 ${INK};
  }
`;

export const Arena = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background-color: ${(p) => SIDES[p.$enemy].deep};
  ${dots}
  border-top: 4px solid ${INK};
  cursor: pointer;
  touch-action: none;
  filter: ${(p) => (p.$boss ? 'saturate(0.85) brightness(0.86)' : 'none')};
`;

export const Layer = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
`;

export const Mine = styled(Layer)`
  background-color: ${(p) => (p.$fever ? '#ff9f1c' : SIDES[p.$side].main)};
  ${dots}
  border-top: 6px solid #fff;
  box-shadow: 0 -5px 0 ${INK};

  &::before {
    content: '';
    position: absolute;
    top: -20px;
    right: 0;
    left: 0;
    height: 14px;
    background: conic-gradient(from 135deg at top, #0000, #fff 1deg 89deg, #0000 90deg) bottom / 22px 100%;
    transform: rotate(180deg);
  }
`;

export const SpeedLines = styled.div`
  position: absolute;
  top: -40%;
  left: -70%;
  width: 240%;
  height: 180%;
  background: repeating-conic-gradient(rgba(255, 255, 255, 0.28) 0deg 2deg, transparent 2deg 9deg);
  mask-image: radial-gradient(transparent 18%, #000 46%);
  animation: ${spin} 8s linear infinite;
  pointer-events: none;
  ${still}
`;

export const Tag = styled.div`
  position: absolute;
  left: 50%;
  max-width: 92%;
  padding: 3px 12px;
  overflow: hidden;
  font-size: 13px;
  font-weight: 900;
  white-space: nowrap;
  text-overflow: ellipsis;
  background: ${INK};
  border-radius: 999px;
  transform: translateX(-50%);
`;

export const Fighter = styled.div`
  position: absolute;
  left: 50%;
  width: clamp(92px, 17vh, 132px);
  height: clamp(92px, 17vh, 132px);
  margin-left: calc(clamp(92px, 17vh, 132px) / -2);

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: ${(p) => (p.$top ? 'top' : 'bottom')};
    filter: drop-shadow(0 0 3px #fff) drop-shadow(0 4px 0 rgba(28, 18, 32, 0.4));
    transform-origin: ${(p) => (p.$top ? 'top' : 'bottom')};
  }
`;

export const Shield = styled.div`
  position: absolute;
  inset: -14px;
  display: grid;
  color: #fff;
  font-size: 34px;
  font-weight: 900;
  background: rgba(150, 220, 255, 0.38);
  border: 5px dashed #fff;
  border-radius: 50%;
  text-shadow: 0 0 4px ${INK}, 0 3px 0 ${INK};
  place-items: center;
`;

export const Spark = styled.div`
  position: absolute;
  left: 50%;
  width: 0;
  height: 0;

  span {
    position: absolute;
    top: -26px;
    left: -26px;
    width: 52px;
    height: 52px;
    background: #ffe45c;
    clip-path: polygon(50% 0, 61% 32%, 98% 20%, 74% 50%, 98% 80%, 61% 68%, 50% 100%, 39% 68%, 2% 80%, 26% 50%, 2% 20%, 39% 32%);
  }
`;

export const Egg = styled.button`
  position: absolute;
  top: 34px;
  z-index: 3;
  width: 88px;
  height: 96px;
  margin-left: -44px;
  padding: 0;
  font-size: 58px;
  line-height: 1;
  background: radial-gradient(rgba(255, 236, 120, 0.95), rgba(255, 236, 120, 0) 70%);
  border: 0;
  touch-action: none;

  b {
    position: absolute;
    right: 0;
    bottom: -4px;
    left: 0;
    color: #ffe45c;
    font-size: 13px;
    font-weight: 900;
    white-space: nowrap;
    text-shadow: 0 0 3px ${INK}, 0 2px 0 ${INK};
  }
`;

export const Golden = styled.i`
  display: inline-block;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size * 1.25}px;
  background: radial-gradient(circle at 34% 30%, #fffbe0 8%, ${(p) => p.$color ?? '#ffc928'} 34%, ${(p) => p.$edge ?? '#e59500'} 100%);
  border: 4px solid ${INK};
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
`;

export const Guardian = styled.img`
  position: absolute;
  top: 46px;
  z-index: 2;
  width: 62px;
  height: 62px;
  margin-left: -31px;
  pointer-events: none;
`;

export const Footer = styled.div`
  position: absolute;
  right: 12px;
  bottom: calc(10px + env(safe-area-inset-bottom));
  left: 12px;
  pointer-events: none;

  > div {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 5px;
    font-size: 13px;
    text-shadow: 0 2px 0 ${INK};
  }

  b {
    font-size: 26px;
    font-weight: 900;
    line-height: 1;
  }
`;

export const Helpers = styled.p`
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  margin: 0 0 6px;
  font-size: 11px;

  img {
    width: 46px;
    height: 46px;
    object-fit: contain;
    filter: drop-shadow(0 0 2px #fff);
    animation: ${bob} 0.7s ease-in-out infinite;
    ${still}
  }

  span {
    margin-left: 4px;
    text-shadow: 0 2px 0 ${INK};
  }
`;

export const Gauge = styled.div`
  position: relative;
  height: 16px;
  overflow: hidden;
  background: ${INK};
  border: 3px solid ${INK};
  border-radius: 999px;

  i {
    display: block;
    width: 100%;
    height: 100%;
    background: ${(p) => (p.$fever ? '#fff' : '#ffe45c')};
    transform-origin: left;
  }
`;

export const Coach = styled.div`
  position: absolute;
  bottom: 74px;
  left: 50%;
  padding: 8px 16px;
  color: ${INK};
  font-size: 15px;
  font-weight: 900;
  white-space: nowrap;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 999px;
  transform: translateX(-50%);
  pointer-events: none;
`;

export const Pool = styled.div`
  position: absolute;
  inset: 0;
  z-index: 4;
  overflow: hidden;
  pointer-events: none;

  i {
    position: absolute;
    opacity: 0;
    font-style: normal;
    font-weight: 900;
    line-height: 1;
    white-space: nowrap;
    text-shadow: -2px 0 ${INK}, 2px 0 ${INK}, 0 -2px ${INK}, 0 3px ${INK};
  }
`;

export const Banner = styled.div`
  position: absolute;
  top: 56%;
  right: 0;
  left: 0;
  z-index: 6;
  color: ${(p) => p.$color};
  font-size: clamp(34px, 11vw, 48px);
  font-weight: 900;
  letter-spacing: -1px;
  text-align: center;
  text-shadow: -3px 0 ${INK}, 3px 0 ${INK}, 0 -3px ${INK}, 0 5px ${INK}, 3px 5px ${INK};
  animation: ${banner} 1s ease-out both;
  pointer-events: none;
`;

export const CutIn = styled.div`
  position: absolute;
  top: 34%;
  right: -10px;
  left: -10px;
  z-index: 7;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 128px;
  padding: 0 22px;
  overflow: hidden;
  background-color: ${INK};
  background-image: repeating-linear-gradient(178deg, transparent 0 9px, rgba(255, 228, 92, 0.3) 9px 11px);
  border-top: 5px solid #ffe45c;
  border-bottom: 5px solid #ffe45c;
  animation: ${cut} 1.15s ease-out both;
  pointer-events: none;

  img {
    flex: none;
    width: 112px;
    height: 112px;
    object-fit: contain;
  }

  b {
    display: block;
    color: #ffe45c;
    font-size: 36px;
    font-weight: 900;
    line-height: 1.1;
  }

  span {
    font-size: 15px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation-timing-function: step-end;
  }
`;

export const Scrim = styled.div`
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  padding: calc(12px + env(safe-area-inset-top)) 14px calc(12px + env(safe-area-inset-bottom));
  overflow-y: auto;
  background: rgba(23, 19, 31, 0.86);
`;

export const Panel = styled.section`
  width: 100%;
  margin: auto;
  padding: 16px 14px;
  color: ${INK};
  text-align: center;
  background: #fff8e7;
  border: 4px solid ${INK};
  border-radius: 20px;
  box-shadow: 0 0 0 4px #fff;
  animation: ${rise} 0.22s ease-out both;
  ${still}

  h3 {
    margin: 0 0 4px;
    font-size: 24px;
    font-weight: 900;
  }

  p {
    margin: 4px 0;
    font-size: 13px;
    line-height: 1.5;
  }
`;

export const Verdict = styled.h2`
  margin: 0;
  color: ${(p) => (p.$won ? '#ffe45c' : '#cfd6ff')};
  font-size: 46px;
  font-weight: 900;
  line-height: 1.15;
  text-shadow: -3px 0 ${INK}, 3px 0 ${INK}, 0 -3px ${INK}, 0 5px ${INK};
  transform: rotate(-3deg);
`;

export const Stats = styled.dl`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin: 10px 0;

  div {
    min-width: 0;
    padding: 6px 2px;
    background: #fff;
    border: 2px solid ${INK};
    border-radius: 10px;
  }

  dt {
    font-size: 11px;
    opacity: 0.65;
  }

  dd {
    margin: 0;
    font-size: 16px;
    font-weight: 900;
  }
`;

export const EggButton = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 132px;
  justify-content: center;
  color: ${INK};
  font-size: 13px;
  background: #fff;
  border: 3px dashed ${INK};
  border-radius: 16px;
  touch-action: none;
`;

export const Info = styled.button`
  display: block;
  margin: 4px 0 0 auto;
  padding: 2px 4px;
  color: ${INK};
  font-size: 12px;
  background: none;
  border: 0;
  opacity: 0.7;
`;

export const Reveal = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 132px;
  padding: 8px 10px;
  text-align: left;
  background: linear-gradient(115deg, ${(p) => p.$color} 20%, #fff 40%, ${(p) => p.$color} 60%);
  background-size: 200% 100%;
  border: 4px solid ${INK};
  border-radius: 16px;
  animation: ${rise} 0.25s ease-out both, ${(p) => (p.$shine ? css`${holo} 1.6s linear infinite` : 'none')};
  ${still}

  img {
    flex: none;
    width: 108px;
    height: 108px;
    object-fit: contain;
    filter: drop-shadow(0 0 4px #fff);
  }

  strong {
    display: block;
    font-size: 18px;
    font-weight: 900;
    line-height: 1.25;
  }

  span {
    display: block;
    font-size: 12px;
    line-height: 1.4;
  }
`;

export const Book = styled.ul`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin: 10px 0;
  padding: 0;
  list-style: none;

  button {
    width: 100%;
    height: 100%;
    padding: 6px 2px;
    color: ${INK};
    font-size: 11px;
    line-height: 1.3;
    background: #fff;
    border: 3px solid ${INK};
    border-radius: 12px;
  }

  img {
    display: block;
    width: 58px;
    height: 58px;
    margin: 0 auto 2px;
    object-fit: contain;
  }
`;
