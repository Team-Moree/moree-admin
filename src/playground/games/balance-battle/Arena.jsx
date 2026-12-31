import { TUNING, levelOf } from './engine';
import { MOLLY_BY_ID, art } from './mollies';
import * as S from './styles';

const lineAt = (bar) => 74 - Math.max(0, Math.min(100, bar)) * 0.56;

export default function Arena({ state, question, partner, rival, gain, refs, onTap }) {
  const { battle, save } = state;
  const mine = question[battle.side];
  const theirs = question[battle.side === 'a' ? 'b' : 'a'];
  const enemy = battle.side === 'a' ? 'b' : 'a';
  const line = lineAt(battle.bar);
  const fever = battle.feverLeft > 0;
  const eggAt = battle.egg ? (battle.egg.x < 0.5 ? 14 + battle.egg.x * 24 : 62 + battle.egg.x * 24) : 0;
  const face = (src) => (src.includes('face-') ? { padding: '10%' } : undefined);
  const chase = battle.egg ? 1 - battle.egg.left / TUNING.eggMs : 0;
  const helpers = Object.keys(save.mollies).slice(-5);
  const charge = fever ? battle.feverLeft / TUNING.feverMs : battle.charge / TUNING.feverTaps;

  return (
    <S.Arena
      ref={refs.arena}
      $enemy={enemy}
      $boss={battle.boss}
      onPointerDown={(e) => onTap(e, Boolean(e.target.closest('[data-egg]')))}
      onContextMenu={(e) => e.preventDefault()}
    >
      <S.Tag style={{ top: 8 }}>
        {theirs.emoji} {theirs.label} · {rival.name} <span style={{ opacity: 0.65 }}>(연습 봇)</span>
      </S.Tag>
      <S.Layer style={{ transform: `translateY(${line - 100}%)` }}>
        <S.Fighter $top={false} style={{ bottom: 14 }}>
          <img ref={refs.enemy} src={art(rival.img)} style={face(art(rival.img))} alt="" />
          {battle.shield && <S.Shield>{battle.shield.hits}</S.Shield>}
        </S.Fighter>
      </S.Layer>
      <S.Mine $side={battle.side} $fever={fever} style={{ transform: `translateY(${line}%)` }}>
        <S.Fighter $top style={{ top: 12 }}>
          <img ref={refs.me} src={partner.src} style={face(partner.src)} alt="" />
        </S.Fighter>
      </S.Mine>
      {fever && <S.SpeedLines />}
      <S.Spark style={{ top: `${line}%` }}>
        <span ref={refs.spark} />
      </S.Spark>
      {battle.egg && (
        <>
          <S.Guardian
            src={art('face-angry')}
            alt=""
            style={{ left: `${eggAt + (eggAt > 50 ? -1 : 1) * (1 - chase) * 46}%`, transform: `scale(${0.8 + chase * 0.5})` }}
          />
          <S.Egg type="button" data-egg aria-label="황금알 뺏기" style={{ left: `${eggAt}%` }}>
            <S.Golden $size={50} />
            <b>황금알! {battle.egg.hits}/{TUNING.eggHits}</b>
          </S.Egg>
        </>
      )}
      {!battle.taps && <S.Coach>아무 데나 마구 두드려!</S.Coach>}
      <S.Footer>
        {helpers.length > 0 && (
          <S.Helpers>
            {helpers.map((id, i) => (
              <img key={id} src={MOLLY_BY_ID[id].src} alt="" style={{ animationDelay: `${i * -0.17}s` }} />
            ))}
            <span>자동 응원 중</span>
          </S.Helpers>
        )}
        <div>
          <span>
            <b>{battle.combo}</b> 콤보
          </span>
          <span>
            Lv.{levelOf(save.runDeok)} 덕력 <b>{Math.floor(save.deok).toLocaleString('ko-KR')}</b>
            {gain > 1.5 ? ` (+${gain.toFixed(1)})` : ''}
          </span>
        </div>
        <S.Gauge $fever={fever} aria-label={fever ? '각성 중' : '각성 게이지'}>
          <i style={{ transform: `scaleX(${charge})` }} />
        </S.Gauge>
        <div style={{ justifyContent: 'center', margin: '3px 0 0' }}>{fever ? '각성 중! 밀어내는 힘 3배' : `내 편 · ${mine.emoji} ${mine.label}`}</div>
      </S.Footer>
    </S.Arena>
  );
}
