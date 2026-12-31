import { useState } from 'react';
import { TUNING, canRebirth, legendIn, mollyStats } from './engine';
import { MOLLIES, MOLLY_BY_ID, RARITIES, art } from './mollies';
import * as S from './styles';

const percent = (value) => `${Math.round(value * 100)}%`;

export function Hatchery({ state, onHatch, onClose }) {
  const { save, hatch } = state;
  const [odds, setOdds] = useState(false);
  if (hatch.reveal) {
    const molly = MOLLY_BY_ID[hatch.reveal.id];
    const rarity = RARITIES[molly.rarity];
    return (
      <>
        <S.Reveal $color={rarity.color} $shine={molly.rarity === 'epic' || molly.rarity === 'legend'} aria-live="polite">
          <img src={molly.src} alt="" />
          <div>
            <span>
              {rarity.label} · {hatch.reveal.isNew ? '새 친구!' : hatch.reveal.maxed ? '이미 최고 레벨' : `중복! Lv.${hatch.reveal.level}로 성장`}
            </span>
            <strong>{molly.name}</strong>
            <span>“{molly.line}”</span>
          </div>
        </S.Reveal>
        {save.eggs > 0 && (
          <S.Row style={{ marginTop: 6 }}>
            <S.Chip type="button" $hot onClick={onClose}>
              다음 알 ({save.eggs}개 남음)
            </S.Chip>
          </S.Row>
        )}
      </>
    );
  }
  if (save.eggs < 1) return null;
  return (
    <>
      <S.EggButton type="button" onClick={onHatch}>
        <span key={hatch.cracks} style={{ transform: `rotate(${[0, -12, 12][hatch.cracks]}deg)` }}>
          <S.Golden $size={52} $color="#fff1cf" $edge="#e8b96a" />
        </span>
        <span>
          {['알이 생겼다! 3번 두드려 부화', '쩍… 2번만 더!', '금이 쫙! 마지막 한 번!'][hatch.cracks]}
          {save.eggs > 1 ? ` · ${save.eggs}개` : ''}
        </span>
      </S.EggButton>
      <S.Info type="button" onClick={() => setOdds(!odds)} aria-expanded={odds}>
        ⓘ 확률
      </S.Info>
      {odds && <Odds save={save} />}
    </>
  );
}

export function Odds({ save }) {
  return (
    <p>
      {Object.values(RARITIES).map((r) => `${r.label} ${r.odds}%`).join(' · ')}
      <br />
      전설 확정까지 알 {legendIn(save)}개 · 황금알 조각 {save.fragments}/{TUNING.fragmentsPerEgg}
    </p>
  );
}

export function Collection({ save, partnerId, onClose }) {
  const [picked, setPicked] = useState(partnerId);
  const stats = mollyStats(save.mollies);
  const molly = save.mollies[picked] ? MOLLY_BY_ID[picked] : null;
  return (
    <S.Scrim>
      <S.Panel role="dialog" aria-label="몰리 도감">
        <h3>
          몰리 도감 {Object.keys(save.mollies).length}/{MOLLIES.length}
        </h3>
        <p>
          모은 몰리: 탭 힘 +{percent(stats.tapBonus)} · 자동 응원 초당 {stats.autoPerSec.toFixed(1)}번
        </p>
        <S.Book>
          {MOLLIES.map((m) => {
            const level = save.mollies[m.id];
            return (
              <li key={m.id}>
                <button type="button" onClick={() => setPicked(m.id)} style={{ borderColor: level ? undefined : '#b9b2a2' }}>
                  <img src={m.src} alt="" style={level ? undefined : { filter: 'brightness(0)', opacity: 0.18 }} />
                  {level ? `${m.name} Lv.${level}` : `??? (${RARITIES[m.rarity].label})`}
                </button>
              </li>
            );
          })}
        </S.Book>
        <p style={{ minHeight: 20 }}>{molly ? `“${molly.line}”` : '아직 만나지 못한 몰리예요.'}</p>
        <Odds save={save} />
        <S.Big type="button" onClick={onClose}>
          닫기
        </S.Big>
      </S.Panel>
    </S.Scrim>
  );
}

export function RebirthConfirm({ save, onConfirm, onClose }) {
  if (!canRebirth(save)) return null;
  return (
    <S.Scrim>
      <S.Panel role="dialog" aria-label="환생">
        <img src={art('face-angel')} alt="" width="96" height="96" />
        <h3>{save.rebirths + 2}회차로 환생할까?</h3>
        <p>
          <b>사라지는 것</b>: 지금 {save.round}화 진행도, 덕력 레벨
          <br />
          <b>남는 것</b>: 몰리, 알, 기록
          <br />
          <b>얻는 것</b>: 탭 힘 영구 {TUNING.rebirthPower}배 (상대도 함께 강해져요)
        </p>
        <S.Big type="button" onClick={onConfirm} style={{ margin: '10px 0 12px' }}>
          환생한다
        </S.Big>
        <S.Chip type="button" onClick={onClose}>
          아직은 아니야
        </S.Chip>
      </S.Panel>
    </S.Scrim>
  );
}

export function Result({ state, question, onNext, onRetry, onHatch, onCloseHatch, onRebirth, primaryRef }) {
  const { result, save } = state;
  const side = question[result.side];
  return (
    <S.Scrim>
      <S.Panel role="dialog" aria-label="결과">
        <S.Verdict $won={result.won}>{result.won ? '승리!' : '아깝다!'}</S.Verdict>
        <p>
          {result.reason === 'time' ? '30초 종료. ' : ''}
          {result.won ? `${side.emoji} ${side.label} 진영이 밀어냈다` : '봇이 조금 지쳤어요. 다시 하면 더 쉬워져요'}
        </p>
        <S.Stats>
          <div>
            <dt>탭</dt>
            <dd>{result.taps}</dd>
          </div>
          <div>
            <dt>최고 콤보</dt>
            <dd>{result.maxCombo}</dd>
          </div>
          <div>
            <dt>덕력</dt>
            <dd>+{Math.floor(result.gained).toLocaleString('ko-KR')}</dd>
          </div>
          <div>
            <dt>시간</dt>
            <dd>{(result.ms / 1000).toFixed(1)}초</dd>
          </div>
        </S.Stats>
        <Hatchery state={state} onHatch={onHatch} onClose={onCloseHatch} />
        <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
          <S.Big ref={primaryRef} type="button" onClick={result.won ? onNext : onRetry}>
            {result.won ? `다음 ${save.round}화 ▶` : '한 판 더 ↻'}
          </S.Big>
          <S.Row>
            {!result.won && (
              <S.Chip type="button" onClick={onNext}>
                다른 주제로
              </S.Chip>
            )}
            {canRebirth(save) && (
              <S.Chip type="button" onClick={onRebirth}>
                ♻️ 환생
              </S.Chip>
            )}
          </S.Row>
        </div>
      </S.Panel>
    </S.Scrim>
  );
}
