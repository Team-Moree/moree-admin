import styled, { css, keyframes } from 'styled-components'

const INK = '#2b1d14'
const GREEN = '#00b050'

const still = css`
  @media (prefers-reduced-motion: reduce) {
    animation-name: ${keyframes`from { opacity: 0; } to { opacity: 1; }`};
  }
`

export const Root = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  color: ${INK};
  background: #3a2340;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;

  button {
    font: inherit;
    color: inherit;
    cursor: pointer;
    touch-action: manipulation;
  }

  button:focus-visible {
    outline: 3px solid #1d6bff;
    outline-offset: 2px;
  }

  img {
    pointer-events: none;
    -webkit-user-drag: none;
  }
`

export const Column = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  max-width: 480px;
  height: 100%;
  margin: 0 auto;
  padding: calc(8px + env(safe-area-inset-top)) env(safe-area-inset-right) calc(8px + env(safe-area-inset-bottom))
    env(safe-area-inset-left);
  background-color: #ff8fab;
  background-image: radial-gradient(rgba(255, 255, 255, 0.4) 18%, transparent 19%);
  background-size: 14px 14px;
`

export const Top = styled.header`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px 6px;
`

export const Round = styled.button`
  display: grid;
  flex: none;
  place-items: center;
  width: 42px;
  height: 42px;
  padding: 0;
  background: ${(p) => (p.$on ? '#ffd166' : '#fff')};
  border: 3px solid ${INK};
  border-radius: 50%;
  box-shadow: 2px 2px 0 ${INK};

  &:active {
    transform: translate(2px, 2px);
    box-shadow: none;
  }

  svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: ${INK};
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
`

export const Score = styled.div`
  flex: 1;
  min-width: 0;
  text-align: center;
  line-height: 1.05;

  b {
    display: block;
    font-size: 30px;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
    color: #fff;
    paint-order: stroke fill;
    -webkit-text-stroke: 6px ${INK};
  }

  small {
    display: inline-block;
    margin-top: 1px;
    font-size: 12px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
`

export const Next = styled.div`
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  height: 46px;
  padding: 0 4px 0 9px;
  font-size: 12px;
  font-weight: 900;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 999px;
`

export const Ball = styled.span`
  display: grid;
  flex: none;
  place-items: center;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.55) 0 48%, transparent 48%), ${(p) => p.$color};
  border: ${(p) => (p.$size > 60 ? 4 : 2.5)}px solid ${INK};
  border-radius: 50%;

  img {
    width: 82%;
    height: 82%;
    object-fit: contain;
    filter: ${(p) => (p.$hidden ? 'brightness(0) opacity(0.3)' : 'none')};
  }
`

export const Stage = styled.div`
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
  outline: none;
  cursor: crosshair;
`

export const Box = styled.div`
  position: relative;
  overflow: hidden;
  background: #fff6dc;
  border: 4px solid ${INK};
  border-radius: 8px 8px 24px 24px;
  box-shadow: 0 0 0 4px #fff, 0 0 0 7px ${INK};

  canvas {
    display: block;
  }
`

const rise = keyframes`
  from { opacity: 0; transform: translateY(10px) scale(0.9); }
  to { opacity: 1; transform: none; }
`

const passing = keyframes`
  0% { opacity: 0; transform: translateY(8px) scale(0.92); }
  12%, 80% { opacity: 1; transform: none; }
  100% { opacity: 0; }
`

export const Hint = styled.p`
  position: absolute;
  top: 46%;
  left: 50%;
  width: max-content;
  max-width: 92%;
  margin: 0;
  padding: 9px 14px;
  font-size: 14px;
  font-weight: 900;
  text-align: center;
  word-break: keep-all;
  pointer-events: none;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 14px;
  box-shadow: 3px 3px 0 ${INK};
  transform: translateX(-50%);
`

export const Episode = styled.div`
  position: absolute;
  top: 30%;
  right: 0;
  left: 0;
  padding: 10px 8px;
  text-align: center;
  color: #fff;
  pointer-events: none;
  background: ${INK};
  animation: ${passing} 1.7s ease-out both;
  ${still}

  small {
    display: block;
    font-size: 12px;
    font-weight: 800;
    color: #ffd166;
  }

  b {
    font-size: 19px;
    font-weight: 900;
    word-break: keep-all;
  }
`

const slide = keyframes`
  0% { opacity: 0; transform: translateX(-100%); }
  14% { opacity: 1; transform: translateX(3%); }
  20%, 84% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateX(60%); }
`

export const CutIn = styled.div`
  position: absolute;
  top: 108px;
  right: -4px;
  left: -4px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 7px 10px;
  pointer-events: none;
  background-color: ${(p) => p.$color};
  background-image: repeating-conic-gradient(
    from 0deg at 22% 50%,
    rgba(255, 255, 255, 0.55) 0deg 3deg,
    transparent 3deg 11deg
  );
  border-top: 4px solid ${INK};
  border-bottom: 4px solid ${INK};
  animation: ${slide} 1.5s ease-out both;
  ${still}

  img {
    width: 74px;
    height: 74px;
    object-fit: contain;
    filter: drop-shadow(3px 3px 0 rgba(43, 29, 20, 0.35));
  }

  div {
    min-width: 0;
    color: #fff;
    paint-order: stroke fill;
    -webkit-text-stroke: 5px ${INK};
  }

  small {
    display: block;
    font-size: 13px;
    font-weight: 900;
  }

  b {
    font-size: 23px;
    font-weight: 900;
    white-space: nowrap;
  }
`

export const Talk = styled.div`
  display: none;
  align-items: center;
  gap: 8px;
  margin: 0 10px 8px;

  img {
    width: 44px;
    height: 44px;
    object-fit: contain;
  }

  p {
    display: flex;
    flex: 1;
    align-items: center;
    min-height: 48px;
    margin: 0;
    padding: 6px 12px;
    font-size: 13px;
    font-weight: 800;
    line-height: 1.35;
    word-break: keep-all;
    background: #fff;
    border: 3px solid ${INK};
    border-radius: 14px;
  }

  @media (min-height: 720px) {
    display: flex;
  }
`

export const Dex = styled.nav`
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  gap: 3px;
  margin: 0 8px;
  padding: 4px 4px 2px;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 14px;

  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    min-width: 0;
    padding: 0;
    font-size: 9px;
    font-weight: 900;
    line-height: 1.1;
    background: none;
    border: 0;
  }

  button > span:first-child {
    width: 100%;
    max-width: 38px;
    height: auto;
    aspect-ratio: 1;
  }
`

export const Veil = styled.div`
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow: hidden;
  background: rgba(30, 14, 36, 0.66);
`

export const Panel = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 320px;
  max-height: 100%;
  padding: 16px 18px 18px;
  overflow-y: auto;
  text-align: center;
  word-break: keep-all;
  background: #fffaf0;
  border: 4px solid ${INK};
  border-radius: 20px;
  box-shadow: 6px 6px 0 ${INK};
  animation: ${rise} 0.22s ease-out both;
  ${still}

  h2 {
    margin: 4px 0 0;
    font-size: 24px;
    font-weight: 900;
    letter-spacing: -0.5px;
  }

  p {
    margin: 6px 0 0;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.45;
  }
`

export const Tag = styled.span`
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 900;
  color: #fff;
  background: ${INK};
  border-radius: 999px;
`

export const Big = styled.strong`
  margin-top: 2px;
  font-size: 48px;
  font-weight: 900;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
  color: #fff;
  paint-order: stroke fill;
  -webkit-text-stroke: 8px ${INK};
`

export const Meter = styled.div`
  flex: none;
  width: 100%;
  height: 14px;
  margin-top: 8px;
  overflow: hidden;
  background: #fff;
  border: 2.5px solid ${INK};
  border-radius: 999px;

  i {
    display: block;
    height: 100%;
    background: ${(p) => (p.$record ? '#ffc52e' : GREEN)};
  }
`

export const Primary = styled.button`
  flex: none;
  width: 100%;
  margin-top: 14px;
  padding: 13px;
  font-size: 22px;
  font-weight: 900;
  background: ${GREEN};
  border: 3px solid ${INK};
  border-radius: 16px;
  box-shadow: 4px 4px 0 ${INK};

  && {
    color: #fff;
    font-size: 22px;
    font-weight: 900;
  }

  &:active {
    transform: translate(3px, 3px);
    box-shadow: 1px 1px 0 ${INK};
  }
`

export const Plain = styled.button`
  flex: none;
  margin-top: 8px;
  padding: 6px 12px;
  background: none;
  border: 0;
  text-decoration: underline;

  && {
    font-size: 13px;
    font-weight: 800;
  }
`

const spin = keyframes`
  to { transform: rotate(360deg); }
`

const fall = keyframes`
  from { transform: translateY(-10vh) rotate(0deg); }
  to { transform: translateY(110vh) rotate(320deg); }
`

export const Rays = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  width: 1200px;
  height: 1200px;
  margin: -600px 0 0 -600px;
  pointer-events: none;
  background: repeating-conic-gradient(rgba(255, 209, 102, 0.45) 0deg 5deg, transparent 5deg 15deg);
  animation: ${spin} 26s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`

export const Petal = styled.i`
  position: absolute;
  top: 0;
  width: 14px;
  height: 18px;
  pointer-events: none;
  background: #ff4d6d;
  border: 2px solid ${INK};
  border-radius: 80% 0 80% 0;
  animation: ${fall} 3.4s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`

export const Sfx = styled.span`
  display: block;
  font-size: 54px;
  font-weight: 900;
  line-height: 1;
  color: #ffd166;
  paint-order: stroke fill;
  -webkit-text-stroke: 9px ${INK};
  transform: rotate(-6deg);
`
