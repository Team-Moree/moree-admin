import styled, { css, keyframes } from 'styled-components';
import { LOOKS, levelOf, nextLook, spriteOf } from './progress';

const INK = '#2b1d14';
const GREEN = '#00b050';

const num = (value) => value.toLocaleString('ko-KR');

export const Frame = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #17131f;
`;

export const Stage = styled.div`
  position: relative;
  width: 100%;
  max-width: 480px;
  height: 100%;
  overflow: hidden;
  color: ${INK};
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;

  :where(button) {
    font: inherit;
    color: ${INK};
    cursor: pointer;
    touch-action: none;
  }

  button:focus-visible {
    outline: 3px solid #1d6bff;
    outline-offset: 2px;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

const Top = styled.div`
  position: absolute;
  top: calc(10px + env(safe-area-inset-top));
  left: 10px;
  right: 10px;
  pointer-events: none;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const Round = styled.button`
  flex: none;
  width: 44px;
  height: 44px;
  font-size: 20px;
  font-weight: 900;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 14px;
  box-shadow: 3px 3px 0 ${INK};
  pointer-events: auto;
`;

const Meters = styled.div`
  flex: 1;
  text-align: center;
  font-weight: 900;
  line-height: 1.05;

  strong {
    display: block;
    font-size: 30px;
    letter-spacing: -1px;
    color: #fff;
    paint-order: stroke fill;
    -webkit-text-stroke: 6px ${INK};
    font-variant-numeric: tabular-nums;
  }

  span {
    font-size: 12px;
    padding: 1px 8px;
    background: rgba(255, 255, 255, 0.85);
    border-radius: 999px;
  }
`;

const Chip = styled.div`
  flex: none;
  min-width: 112px;
  padding: 4px 10px 5px;
  font-size: 13px;
  font-weight: 900;
  white-space: nowrap;
  color: #fff;
  background: ${GREEN};
  border: 3px solid ${INK};
  border-radius: 12px;
  box-shadow: 3px 3px 0 ${INK};

  b {
    margin-left: 5px;
    font-size: 19px;
    font-variant-numeric: tabular-nums;
  }
`;

const Gauge = styled.div`
  position: relative;
  flex: 1;
  height: 32px;
  overflow: hidden;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 12px;
  box-shadow: 3px 3px 0 ${INK};

  i {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, #ffe14d, #ff8fab);
    transform-origin: left;
    transform: scaleX(0);
  }

  span {
    position: relative;
    display: block;
    font-size: 13px;
    font-weight: 900;
    line-height: 26px;
    text-align: center;
  }
`;

export function Hud({ refs, sound, onExit, onSound }) {
  return (
    <Top>
      <Row>
        <Round type="button" aria-label="놀이터로 돌아가기" onClick={onExit}>←</Round>
        <Meters>
          <strong ref={refs.meters}>0m</strong>
          <span ref={refs.score}>0점</span>
        </Meters>
        <Round type="button" aria-label={sound ? '소리 끄기' : '소리 켜기'} aria-pressed={sound} onClick={onSound}>
          {sound ? '🔊' : '🔇'}
        </Round>
      </Row>
      <Row style={{ marginTop: 10 }}>
        <Chip>속도<b ref={refs.speed}>+0</b></Chip>
        <Gauge>
          <i ref={refs.fill} />
          <span ref={refs.gauge}>덕력 0 / 14</span>
        </Gauge>
      </Row>
    </Top>
  );
}

const slide = keyframes`
  0% { transform: translateX(-110%) rotate(-3deg); }
  12% { transform: translateX(3%) rotate(-3deg); }
  18%, 82% { transform: translateX(0) rotate(-3deg); }
  100% { transform: translateX(115%) rotate(-3deg); }
`;

const fade = keyframes`
  0%, 100% { opacity: 0; }
  12%, 85% { opacity: 1; }
`;

const Band = styled.div`
  position: absolute;
  top: calc(122px + env(safe-area-inset-top));
  left: -8px;
  right: -8px;
  pointer-events: none;
  animation: ${slide} ${(p) => p.$seconds}s ease-out both;

  @media (prefers-reduced-motion: reduce) {
    animation-name: ${fade};
  }
`;

const Chapter = styled.div`
  padding: 8px 20px 10px;
  text-align: center;
  background: #fff;
  border-top: 4px solid ${INK};
  border-bottom: 4px solid ${INK};

  strong {
    display: block;
    font-size: 21px;
    font-weight: 900;
    letter-spacing: -0.5px;
  }

  span {
    display: block;
    font-size: 13px;
    font-weight: 700;
    word-break: keep-all;
  }
`;

export function ChapterCard({ number, theme }) {
  return (
    <Band $seconds={2.3}>
      <Chapter>
        <strong>제{number}장 · {theme.name}</strong>
        <span>“{theme.line}”</span>
      </Chapter>
    </Band>
  );
}

const Cut = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 104px;
  padding: 0 18px;
  overflow: hidden;
  color: #fff;
  background-color: #ff4d6d;
  background-image:
    radial-gradient(rgba(255, 255, 255, 0.28) 22%, transparent 23%),
    repeating-conic-gradient(from 0deg at 22% 50%, rgba(255, 225, 77, 0.55) 0deg 3deg, transparent 3deg 10deg);
  background-size: 9px 9px, auto;
  border-top: 4px solid ${INK};
  border-bottom: 4px solid ${INK};

  img {
    width: 98px;
    height: 98px;
    object-fit: contain;
  }

  div {
    flex: 1;
    text-align: center;
    font-weight: 900;
    paint-order: stroke fill;
    -webkit-text-stroke: 5px ${INK};
  }

  strong {
    display: block;
    font-size: 34px;
    letter-spacing: -1px;
    color: #ffe14d;
  }

  span {
    font-size: 16px;
  }
`;

export function FeverCut() {
  return (
    <Band $seconds={1.25}>
      <Cut>
        <img src={spriteOf('face-angry')} alt="" />
        <div>
          <strong>덕력 폭발!!</strong>
          <span>필살 · 응원 돌진</span>
        </div>
      </Cut>
    </Band>
  );
}

const pulse = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.07); }
`;

const Center = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  top: calc(128px + env(safe-area-inset-top));
  text-align: center;
  font-weight: 900;
  pointer-events: none;

  h1 {
    display: inline-block;
    margin: 0;
    padding: 6px 16px 9px;
    font-size: 30px;
    font-weight: 900;
    letter-spacing: -1px;
    color: #fff;
    background: ${GREEN};
    border: 3px solid ${INK};
    border-radius: 14px;
    box-shadow: 4px 4px 0 ${INK};
    transform: rotate(-3deg);
  }

  p {
    margin: 10px 16px 0;
    font-size: 14px;
    word-break: keep-all;
  }
`;

const Go = styled.div`
  display: inline-block;
  margin-top: 14px;
  padding: 8px 18px;
  font-size: 20px;
  background: #ffe14d;
  border: 3px solid ${INK};
  border-radius: 999px;
  box-shadow: 3px 3px 0 ${INK};
  animation: ${pulse} 1s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Bottom = styled.div`
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: calc(10px + env(safe-area-inset-bottom));
`;

const Panel = styled.div`
  padding: 9px 10px 10px;
  background: rgba(255, 255, 255, 0.94);
  border: 3px solid ${INK};
  border-radius: 16px;
  box-shadow: 3px 3px 0 ${INK};
`;

const Line = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  font-size: 12px;
  font-weight: 800;

  b {
    font-size: 15px;
    font-weight: 900;
  }
`;

const grow = keyframes`
  from { transform: scaleX(0); }
`;

const Bar = styled.div`
  height: 12px;
  margin: 4px 0 6px;
  overflow: hidden;
  background: #eee6da;
  border: 2px solid ${INK};
  border-radius: 999px;

  i {
    display: block;
    height: 100%;
    background: ${GREEN};
    transform: scaleX(${(p) => p.$ratio});
    transform-origin: left;
    animation: ${grow} 0.7s ease-out;
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      animation: none;
    }
  }
`;

const Looks = styled.div`
  display: grid;
  grid-template-columns: repeat(${LOOKS.length}, 1fr);
  gap: 3px;
  margin-top: 6px;
`;

const Look = styled.button`
  height: 44px;
  min-width: 0;
  padding: 1px;
  background: ${(p) => (p.$on ? '#b8f5cf' : '#fff')};
  border: ${(p) => (p.$on ? `3px solid ${GREEN}` : '2px solid rgba(43, 29, 20, 0.3)')};
  border-radius: 9px;

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    ${(p) => p.disabled && css`
      filter: brightness(0);
      opacity: 0.22;
    `}
  }
`;

function Growth({ save }) {
  const level = levelOf(save.totalSteps);
  const next = nextLook(save.totalMeters);
  const chosen = LOOKS.find((look) => look.id === save.look);
  return (
    <>
      <Line>
        <b>덕력 Lv.{level.level}</b>
        <span>시작 속도 +{level.level * 2} · 점수 +{level.level * 2}%</span>
      </Line>
      <Bar $ratio={level.ratio}><i /></Bar>
      <Line>
        <span>{level.left ? `다음 레벨까지 ${num(level.left)}걸음` : '만렙 달성!'}</span>
        <span>{next ? `다음 몰리까지 ${num(next.at - save.totalMeters)}m` : '몰리 전원 집합!'}</span>
      </Line>
      <Line style={{ marginTop: 6, justifyContent: 'center' }}>
        <span>{chosen.name}</span>
      </Line>
    </>
  );
}

function Wardrobe({ save, onLook }) {
  return (
    <Looks>
      {LOOKS.map((look) => {
        const locked = save.totalMeters < look.at;
        return (
          <Look
            key={look.id}
            type="button"
            disabled={locked}
            $on={save.look === look.id}
            aria-label={locked ? `잠긴 몰리, 누적 ${look.at}m` : look.name}
            aria-pressed={save.look === look.id}
            onClick={() => onLook(look.id)}
          >
            <img src={spriteOf(look.id)} alt="" draggable={false} />
          </Look>
        );
      })}
    </Looks>
  );
}

export function ReadyCard({ save, onLook }) {
  return (
    <>
      <Center>
        <h1>팝업 오픈런</h1>
        <p>{save.best ? `최고 점수 ${num(save.best)}점 · 누적 ${num(save.totalMeters)}m` : '제3화: 선착순 특전은 내가 받는다'}</p>
        <Go>탭해서 출발!</Go>
        <p>탭 = 점프 · 공중에서 또 탭 = 2단 점프</p>
      </Center>
      <Bottom>
        <Panel>
          <Growth save={save} />
          <Wardrobe save={save} onLook={onLook} />
        </Panel>
      </Bottom>
    </>
  );
}

const Veil = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: calc(8px + env(safe-area-inset-top)) 16px calc(8px + env(safe-area-inset-bottom));
  background: rgba(23, 19, 31, 0.55);
`;

const Paused = styled.div`
  padding: 18px 24px;
  font-size: 22px;
  font-weight: 900;
  text-align: center;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 18px;

  span {
    display: block;
    font-size: 14px;
  }
`;

export function PauseCard() {
  return (
    <Veil>
      <Paused role="status">
        잠깐 멈춤
        <span>탭하면 이어서 달려요</span>
      </Paused>
    </Veil>
  );
}

const rise = keyframes`
  from { transform: translateY(40px) scale(0.92); opacity: 0; }
`;

const Sheet = styled.div`
  width: 100%;
  max-width: 360px;
  padding: 12px 12px 14px;
  background-color: #fff8e6;
  background-image: radial-gradient(#f6dfa0 16%, transparent 17%);
  background-size: 11px 11px;
  border: 4px solid ${INK};
  border-radius: 20px;
  box-shadow: 6px 6px 0 ${INK};
  animation: ${rise} 0.18s ease-out;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  img {
    width: 66px;
    height: 66px;
    object-fit: contain;
  }

  h2 {
    margin: 0;
    font-size: 19px;
    font-weight: 900;
    line-height: 1.25;
    letter-spacing: -0.5px;
    word-break: keep-all;
  }

  span {
    font-size: 12px;
    font-weight: 800;
  }
`;

const Big = styled.div`
  margin: 6px 0 8px;
  text-align: center;
  font-weight: 900;

  strong {
    display: block;
    font-size: 46px;
    line-height: 1.05;
    letter-spacing: -2px;
    color: ${GREEN};
    paint-order: stroke fill;
    -webkit-text-stroke: 7px ${INK};
  }

  span {
    display: inline-block;
    margin-top: 2px;
    padding: 2px 10px;
    font-size: 13px;
    background: #ffe14d;
    border: 2px solid ${INK};
    border-radius: 999px;
  }
`;

const Score = styled.div`
  margin-bottom: 8px;
  text-align: center;
  font-size: 13px;
  font-weight: 800;

  b {
    font-size: 17px;
  }

  em {
    display: block;
    font-style: normal;
    color: ${(p) => (p.$new ? '#e8173d' : INK)};
    font-size: ${(p) => (p.$new ? '17px' : '13px')};
  }
`;

const shine = keyframes`
  from { background-position: 0% 50%; }
  to { background-position: 200% 50%; }
`;

const Fresh = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 8px;
  padding: 4px 8px;
  font-size: 14px;
  font-weight: 900;
  background: linear-gradient(90deg, #ffd1dc, #fff3a8, #c9f7dd, #c9e4ff, #ffd1dc);
  background-size: 200% 100%;
  border: 3px solid ${INK};
  border-radius: 14px;
  animation: ${shine} 2.5s linear infinite;

  img {
    width: 48px;
    height: 48px;
    object-fit: contain;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Again = styled.button`
  display: block;
  width: 100%;
  margin-top: 10px;
  padding: 12px;
  font-size: 24px;
  font-weight: 900;
  color: #fff;
  background: ${GREEN};
  border: 4px solid ${INK};
  border-radius: 16px;
  box-shadow: 0 5px 0 ${INK};

  &:active {
    transform: translateY(4px);
    box-shadow: 0 1px 0 ${INK};
  }
`;

export function EndCard({ result, save, onLook, onAgain }) {
  return (
    <Veil>
      <Sheet role="dialog" aria-label="결과">
        <Head>
          <img src={spriteOf('face-messy')} alt="" />
          <div>
            <span>제3화 결과 · {result.place}</span>
            <h2>{result.cause}</h2>
          </div>
        </Head>
        <Big>
          <strong>{num(result.meters)}m</strong>
          <span>{result.rank} · 속도 +{num(result.steps)}</span>
        </Big>
        <Score $new={result.isNew}>
          점수 <b>{num(result.score)}</b> · 최고 {num(save.best)}
          <em>{result.isNew ? '신기록! 성덕 인증' : `최고 기록까지 ${num(save.best - result.score + 1)}점`}</em>
        </Score>
        {result.fresh && (
          <Fresh>
            <img src={spriteOf(result.fresh.id)} alt="" />
            <div>새 몰리 등장!<br />{result.fresh.name}</div>
          </Fresh>
        )}
        <Panel>
          <Growth save={save} />
          <Wardrobe save={save} onLook={onLook} />
        </Panel>
        <Again type="button" onClick={onAgain}>한 판 더!</Again>
      </Sheet>
    </Veil>
  );
}

const Tip = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(34px + env(safe-area-inset-bottom));
  text-align: center;
  font-size: 14px;
  font-weight: 900;
  pointer-events: none;

  span {
    padding: 5px 14px;
    background: rgba(255, 255, 255, 0.9);
    border: 2px solid ${INK};
    border-radius: 999px;
  }
`;

export function RunTip({ tipRef }) {
  return (
    <Tip ref={tipRef}>
      <span>탭 점프 · 공중에서 한 번 더</span>
    </Tip>
  );
}
