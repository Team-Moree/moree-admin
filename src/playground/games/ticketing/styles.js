import styled, { css, keyframes } from 'styled-components';

export const INK = '#2b1d14';
const GREEN = '#00b050';

const rise = keyframes`
  from { opacity: 0; transform: translateY(14px); }
`;
const bob = keyframes`
  50% { transform: translateY(-6px); }
`;
const stamp = keyframes`
  from { opacity: 0; transform: scale(2.4) rotate(-24deg); }
`;
const glow = keyframes`
  50% { box-shadow: 0 0 0 5px rgba(255, 228, 92, 0.75); }
`;
const toast = keyframes`
  0% { opacity: 0; transform: translate(-50%, 12px) scale(0.9); }
  12%, 80% { opacity: 1; transform: translate(-50%, 0); }
  100% { opacity: 0; transform: translate(-50%, -8px); }
`;
const still = css`
  @media (prefers-reduced-motion: reduce) {
    animation-duration: 1ms;
    animation-iteration-count: 1;
  }
`;
const box = css`
  border: 3px solid ${INK};
  border-radius: 14px;
  box-shadow: 3px 3px 0 ${INK};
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
  color: ${INK};
  font-weight: 700;
  word-break: keep-all;
  background-color: #e4f3ff;
  background-image: radial-gradient(#bfe0f8 18%, transparent 19%);
  background-size: 14px 14px;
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

  button:disabled {
    cursor: default;
  }

  button:focus-visible {
    outline: 3px solid #1d6bff;
    outline-offset: 2px;
  }

  p, h2, h3 {
    margin: 0;
  }

  img {
    pointer-events: none;
    object-fit: contain;
  }
`;

export const Hud = styled.header`
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: calc(8px + env(safe-area-inset-top)) 10px 8px;
`;

export const Icon = styled.button`
  flex: none;
  width: 42px;
  height: 42px;
  padding: 0;
  font-size: 18px;
  background: #fff;
  ${box}
`;

export const Heading = styled.div`
  flex: 1;
  min-width: 0;
  text-align: center;

  b {
    display: block;
    overflow: hidden;
    font-size: 16px;
    font-weight: 900;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }
`;

export const Steps = styled.ol`
  display: flex;
  flex: none;
  gap: 4px;
  margin: 0;
  padding: 0 10px 8px;
  list-style: none;

  li {
    flex: 1;
    padding: 3px 0;
    font-size: 11px;
    font-weight: 800;
    text-align: center;
    background: rgba(255, 255, 255, 0.75);
    border-radius: 999px;
  }

  li[data-state='done'] {
    background: #a8e6bf;
  }

  li[data-state='now'] {
    color: #fff;
    background: ${INK};
  }
`;

export const Body = styled.main`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  padding: 4px 14px calc(16px + env(safe-area-inset-bottom));
  overflow-y: auto;
  animation: ${rise} 0.2s ease-out;
  ${still}
`;

export const Panel = styled.section`
  padding: 14px;
  text-align: center;
  background: #fff;
  ${box}
`;

export const Speech = styled.div`
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;

  img {
    flex: none;
    width: 76px;
    height: 76px;
    animation: ${bob} 1.8s ease-in-out infinite;
    ${still}
  }

  p {
    flex: 1;
    padding: 9px 12px;
    font-size: 14px;
    line-height: 1.4;
    background: #fff;
    ${box}
  }
`;

export const Show = styled.button`
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  color: #fff !important;
  text-align: left;
  background: ${(p) => p.$color};
  ${box}

  &:active {
    transform: translate(2px, 2px);
    box-shadow: 1px 1px 0 ${INK};
  }

  img {
    flex: none;
    width: 76px;
    height: 76px;
  }

  div {
    flex: 1;
    min-width: 0;
  }

  em {
    display: inline-block;
    padding: 1px 9px;
    color: ${INK};
    font-size: 12px;
    font-style: normal;
    font-weight: 800;
    background: #fff;
    border-radius: 999px;
  }

  strong {
    display: block;
    margin: 4px 0 2px;
    font-size: 19px;
    font-weight: 900;
    letter-spacing: -0.5px;
  }

  span {
    display: block;
    font-size: 12px;
    line-height: 1.4;
  }
`;

export const Clock = styled.div`
  font-size: clamp(40px, 13vw, 58px);
  font-weight: 900;
  line-height: 1.15;
  letter-spacing: -1px;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$hot ? '#e5383b' : INK)};
`;

export const Primary = styled.button`
  flex: none;
  width: 100%;
  min-height: 60px;
  padding: 10px;
  color: #fff !important;
  font-size: 20px !important;
  font-weight: 900 !important;
  background: ${(p) => p.$color ?? GREEN};
  ${box}

  &:active:not(:disabled) {
    transform: translate(2px, 2px);
    box-shadow: 1px 1px 0 ${INK};
  }

  &:disabled,
  &[data-dim='true'] {
    background: #8c8f96;
  }
`;

export const Secondary = styled.button`
  flex: 1;
  min-height: 46px;
  padding: 6px 12px;
  font-size: 14px !important;
  background: #fff;
  ${box}
`;

export const Row = styled.div`
  display: flex;
  flex: none;
  gap: 10px;
`;

export const Bar = styled.div`
  height: 20px;
  margin: 10px 0;
  overflow: hidden;
  background: #eee;
  border: 3px solid ${INK};
  border-radius: 999px;

  i {
    display: block;
    height: 100%;
    background: ${(p) => p.$color ?? GREEN};
    transform-origin: left;
  }
`;

export const Big = styled.strong`
  display: block;
  font-size: 44px;
  font-weight: 900;
  line-height: 1.2;
  letter-spacing: -1px;
  font-variant-numeric: tabular-nums;
`;

export const Small = styled.p`
  font-size: 13px;
  line-height: 1.5;
`;

export const Captcha = styled.svg`
  display: block;
  width: 100%;
  max-height: 120px;
  background: #fdf3d1;
  border: 3px solid ${INK};
  border-radius: 12px;
`;

export const Typed = styled.div`
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 12px;

  span {
    width: 38px;
    height: 44px;
    font-size: 24px;
    font-weight: 900;
    line-height: 38px;
    border: 3px solid ${INK};
    border-radius: 10px;
  }
`;

export const Keys = styled.div`
  display: grid;
  flex: none;
  grid-template-columns: repeat(4, 1fr);
  gap: 9px;

  button {
    min-height: 54px;
    font-size: 22px;
    font-weight: 900;
    background: #fff;
    ${box}
  }

  button:active {
    background: #ffe45c;
  }

  button:last-child {
    grid-column: 1 / -1;
    min-height: 44px;
    font-size: 15px;
  }
`;

export const Hall = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  min-height: 280px;
  max-height: 520px;
  padding: 10px;
  background: #fff;
  ${box}

  > b {
    flex: none;
    padding: 3px;
    color: #fff;
    font-size: 13px;
    text-align: center;
    background: ${INK};
    border-radius: 6px 6px 40px 40px;
  }
`;

export const Grid = styled.div`
  display: grid;
  flex: 1;
  grid-template-columns: repeat(${(p) => p.$cols}, minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
  gap: 4px;
  min-height: 0;

  button {
    min-width: 0;
    min-height: 0;
    padding: 0;
    font-size: 13px;
    font-weight: 900;
    line-height: 1;
    background: var(--tier);
    border: 2px solid ${INK};
    border-radius: 8px 8px 4px 4px;
  }

  button[data-state='gone'] {
    background: #d9dade;
    border-color: #c3c5cb;
  }

  button[data-state='mine'] {
    background: #ffe45c;
    transform: scale(1.12);
  }

  button[data-state='drop'] {
    background: #ffe45c;
    animation: ${glow} 0.35s infinite;
    ${still}
  }
`;

export const Legend = styled.div`
  display: flex;
  flex: none;
  justify-content: center;
  gap: 12px;
  font-size: 12px;

  span::before {
    content: '';
    display: inline-block;
    width: 11px;
    height: 11px;
    margin-right: 4px;
    vertical-align: -1px;
    background: var(--tier);
    border: 2px solid ${INK};
    border-radius: 4px;
  }
`;

export const Field = styled.fieldset`
  flex: none;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;

  legend {
    padding: 0 0 6px;
    font-size: 14px;
    font-weight: 900;
  }

  div {
    display: flex;
    gap: 8px;
  }

  button {
    flex: 1;
    min-height: 48px;
    padding: 4px;
    font-size: 14px;
    background: #fff;
    ${box}
  }

  button[aria-pressed='true'],
  button[aria-checked='true'] {
    background: #ffe45c;
  }
`;

export const Memo = styled.div`
  flex: none;
  padding: 10px 14px;
  font-size: 14px;
  line-height: 1.5;
  background: #fff3a6;
  border: 2px dashed ${INK};
  border-radius: 6px;
  transform: rotate(-1deg);

  b {
    font-size: 17px;
    font-weight: 900;
  }
`;

export const Ticket = styled.section`
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  padding: 14px;
  color: #fff;
  background: ${(p) => p.$color};
  ${box}

  img {
    width: 104px;
    height: 104px;
  }

  div {
    flex: 1;
    min-width: 0;
    padding-left: 12px;
    border-left: 3px dashed rgba(255, 255, 255, 0.7);
  }

  span {
    display: block;
    font-size: 13px;
    line-height: 1.5;
  }

  strong {
    display: block;
    font-size: 25px;
    font-weight: 900;
    line-height: 1.25;
  }

  em {
    position: absolute;
    top: -8px;
    right: 8px;
    padding: 3px 10px;
    color: #e5383b;
    font-size: 14px;
    font-style: normal;
    font-weight: 900;
    background: #fff;
    border: 3px solid #e5383b;
    border-radius: 8px;
    transform: rotate(7deg);
    animation: ${stamp} 0.35s 0.15s ease-in backwards;
    ${still}
  }
`;

export const Table = styled.dl`
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px 12px;
  margin: 8px 0 0;
  font-size: 14px;

  dt {
    text-align: left;
  }

  dd {
    margin: 0;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
  }

  [data-slow='true'] {
    color: #d62839;
  }
`;

export const Toast = styled.div`
  position: absolute;
  bottom: 23%;
  left: 50%;
  z-index: 5;
  width: max-content;
  max-width: 88%;
  padding: 10px 16px;
  color: #fff;
  font-size: 15px;
  font-weight: 900;
  text-align: center;
  background: #d62839;
  border: 3px solid ${INK};
  border-radius: 14px;
  transform: translate(-50%, 0);
  pointer-events: none;
  animation: ${toast} 1.5s both;
`;

export const Stage = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
`;
