import { Component, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import styled, { css } from 'styled-components';
import { games } from './games';

const INK = '#2b1d14';

const Screen = styled.div`
  position: fixed;
  inset: 0;
  height: 100dvh;
  overflow: hidden;
  background: #17131f;
  color: ${INK};
`;

const Hub = styled.main`
  height: 100%;
  overflow-y: auto;
  padding: calc(20px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom));
  background-color: #fff4d6;
  background-image: radial-gradient(#f3d58a 18%, transparent 19%);
  background-size: 14px 14px;
`;

const Column = styled.div`
  max-width: 480px;
  margin: 0 auto;
`;

const Title = styled.h1`
  display: inline-block;
  margin-bottom: 6px;
  padding: 6px 16px 8px;
  font-size: 30px;
  font-weight: 900;
  letter-spacing: -1px;
  color: #fff;
  background: #00b050;
  border: 3px solid ${INK};
  border-radius: 14px;
  box-shadow: 4px 4px 0 ${INK};
  transform: rotate(-2deg);
`;

const Lead = styled.p`
  margin: 10px 2px 18px;
  font-size: 15px;
  font-weight: 700;
  word-break: keep-all;
`;

const Cards = styled.div`
  display: grid;
  gap: 16px;
`;

const speedLines = css`
  background-image: repeating-conic-gradient(
    from 0deg at 78% 50%,
    rgba(255, 255, 255, 0.2) 0deg 4deg,
    transparent 4deg 11deg
  );
`;

const Card = styled.button`
  position: relative;
  display: block;
  width: 100%;
  min-height: 154px;
  padding: 14px 150px 14px 16px;
  overflow: hidden;
  font: inherit;
  text-align: left;
  color: #fff;
  cursor: pointer;
  background-color: ${(p) => p.$colors[0]};
  border: 3px solid ${INK};
  border-radius: 18px;
  box-shadow: 5px 5px 0 ${INK};
  touch-action: manipulation;
  transition: transform 0.08s, box-shadow 0.08s;
  ${speedLines}

  &::after {
    content: '';
    position: absolute;
    right: -46px;
    bottom: -62px;
    width: 210px;
    height: 210px;
    background: ${(p) => p.$colors[1]};
    border: 3px solid ${INK};
    border-radius: 50%;
  }

  &:active {
    transform: translate(4px, 4px);
    box-shadow: 1px 1px 0 ${INK};
  }

  &:focus-visible {
    outline: 3px solid #1d6bff;
    outline-offset: 3px;
  }

  img {
    position: absolute;
    right: 8px;
    bottom: 4px;
    z-index: 1;
    width: 134px;
    height: 134px;
    object-fit: contain;
  }
`;

const Episode = styled.span`
  display: inline-block;
  padding: 2px 9px;
  font-size: 12px;
  font-weight: 800;
  color: ${INK};
  background: #fff;
  border: 2px solid ${INK};
  border-radius: 999px;
`;

const Name = styled.strong`
  display: block;
  margin: 9px 0 3px;
  font-size: 22px;
  font-weight: 900;
  line-height: 1.2;
  letter-spacing: -0.6px;
  word-break: keep-all;
  paint-order: stroke fill;
  -webkit-text-stroke: 5px ${INK};
`;

const Tagline = styled.span`
  display: block;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.35;
  word-break: keep-all;
  paint-order: stroke fill;
  -webkit-text-stroke: 3px ${INK};
`;

const Notice = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  height: 100%;
  padding: 24px;
  font-size: 17px;
  font-weight: 800;
  text-align: center;
  color: #fff;

  button {
    padding: 12px 22px;
    font: inherit;
    color: #fff;
    cursor: pointer;
    background: #00b050;
    border: 3px solid ${INK};
    border-radius: 14px;
  }
`;

class GameBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Notice role="alert">
        게임을 불러오지 못했어요.
        <button type="button" onClick={this.props.onExit}>놀이터로 돌아가기</button>
      </Notice>
    );
  }
}

export default function Playground() {
  const [params, setParams] = useSearchParams();
  const selected = games.find(({ id }) => id === params.get('game'));
  const exit = () => setParams({}, { replace: true });

  if (selected) {
    const { id, Game } = selected;
    return (
      <Screen>
        <GameBoundary key={id} onExit={exit}>
          <Suspense fallback={<Notice role="status">몰리 준비 중…</Notice>}>
            <Game onExit={exit} />
          </Suspense>
        </GameBoundary>
      </Screen>
    );
  }

  return (
    <Screen>
      <Hub>
        <Column>
          <Title>모리 놀이터</Title>
          <Lead>오늘은 어떤 몰리로 놀까?</Lead>
          <Cards>
            {games.map(({ id, episode, label, title, tagline, cover, colors }) => (
              <Card key={id} type="button" $colors={colors} onClick={() => setParams({ game: id }, { replace: true })}>
                <Episode>{episode} · {label}</Episode>
                <Name>{title}</Name>
                <Tagline>{tagline}</Tagline>
                <img src={cover} alt="" draggable={false} />
              </Card>
            ))}
          </Cards>
        </Column>
      </Hub>
    </Screen>
  );
}
