import { memo } from 'react';
import { BLIND_MS, CANCEL_MS, PAYMENT, RECEIVE, SHOWS, TIERS, isShownTaken, openDrop, queueLeft, rankOf, seatName, tierOf } from './engine';
import * as S from './styles';

const art = (name) => `/lab/mollies/${name}.webp`;
const seconds = (ms) => `${(Math.max(0, ms) / 1000).toFixed(2)}초`;

const clockText = (left) => {
  const tenths = 600 - Math.ceil(left / 100);
  if (tenths >= 600) return '20:00:00.0';
  return `19:59:${String(Math.floor(tenths / 10)).padStart(2, '0')}.${tenths % 10}`;
};

function Speech({ who, children }) {
  return (
    <S.Speech>
      <img src={art(who)} alt="" />
      <p>{children}</p>
    </S.Speech>
  );
}

export function Lobby({ save, onStart }) {
  return (
    <S.Body>
      <Speech who="fan">저녁 8시 정각에 예매가 열려. 어떤 공연부터 연습할래?</Speech>
      {SHOWS.map((show) => {
        const best = save.best[show.id];
        return (
          <S.Show key={show.id} type="button" $color={show.color} onClick={() => onStart(show)}>
            <img src={art(show.art)} alt="" />
            <div>
              <em>{show.level}</em>
              <strong>{show.name}</strong>
              <span>
                {show.venue} · {show.count > 1 ? `${show.count}연석` : '1매'} · 약 {show.sellout / 1000}초 매진
              </span>
              <span>{best ? `최고 ${best.score}점 · ${TIERS[best.tier].label} · ${rankOf(best.score)}` : '아직 예매 기록이 없어요'}</span>
            </div>
          </S.Show>
        );
      })}
      <S.Panel>
        <S.Small>
          도전 {save.runs}번 · 성공 {save.wins}번 · 가장 빠른 클릭 {save.reaction ? seconds(save.reaction) : '없음'}
        </S.Small>
      </S.Panel>
      <S.Small>실제 예매처와 관계없는 연습용 게임이에요.</S.Small>
    </S.Body>
  );
}

export function Wait({ state, at, send }) {
  const left = state.openAt - at;
  const open = left <= 0;
  const hidden = state.show.blind && !open && left <= BLIND_MS;
  const locked = at < state.lockedUntil;
  let label = '예매 오픈 전';
  if (open) label = '예매하기';
  if (locked) label = '새로고침 중…';
  if (hidden && !locked) label = '예매하기';
  return (
    <S.Body>
      <S.Panel>
        <S.Small>현재 서버 시각</S.Small>
        <S.Clock $hot={left <= 3000}>{hidden ? '19:59:??' : clockText(left)}</S.Clock>
        <S.Small>오픈 20:00:00</S.Small>
      </S.Panel>
      <Speech who={open ? 'cheer' : 'waiting'}>
        {open && '열렸다! 지금이야!'}
        {!open && hidden && '시계가 멈췄어! 마음속으로 세서 정각에 눌러!'}
        {!open && !hidden && '정각이 되면 바로 눌러. 너무 일찍 누르면 새로고침하느라 늦어져.'}
      </Speech>
      <S.Primary
        type="button"
        $color={state.show.color}
        data-dim={locked || (!open && !hidden)}
        style={{ minHeight: 120, marginTop: 'auto' }}
        onClick={() => send({ type: 'reserve' })}
      >
        {label}
      </S.Primary>
    </S.Body>
  );
}

export function Queue({ state, at, send }) {
  const { from, until } = state.queue;
  const ratio = Math.min(1, (at - from) / (until - from));
  return (
    <S.Body>
      <S.Panel>
        <S.Small>나의 대기 순서</S.Small>
        <S.Big>{queueLeft(state, at).toLocaleString('ko-KR')}번</S.Big>
        <S.Bar $color={state.show.color}>
          <i style={{ transform: `scaleX(${ratio})` }} />
        </S.Bar>
        <S.Small>새로고침하면 맨 뒤로 가요.</S.Small>
      </S.Panel>
      <S.Row>
        <S.Secondary type="button" onClick={() => send({ type: 'refresh' })}>멈춘 것 같은데? 새로고침</S.Secondary>
      </S.Row>
      <Speech who="snack">클릭까지 {seconds(state.reaction)} 걸렸어. 건드리지 말고 기다리자.</Speech>
    </S.Body>
  );
}

export function CaptchaStage({ state, send }) {
  const { answer, keys, tilt, lines, typed } = state.captcha;
  const step = 300 / answer.length;
  return (
    <S.Body>
      <S.Panel>
        <S.Small>보안문자를 순서대로 눌러 주세요</S.Small>
        <S.Captcha viewBox="0 0 300 90" role="img" aria-label={`보안문자 ${answer.join(' ')}`} style={{ marginTop: 8 }}>
          {answer.map((letter, i) => {
            const x = step * (i + 0.5);
            const y = 46 + tilt[i].drop;
            return (
              <text
                key={letter}
                x={x}
                y={y}
                fontSize="44"
                fontWeight="900"
                fill={i % 2 ? '#4361ee' : '#c81e4c'}
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${tilt[i].turn} ${x} ${y})`}
              >
                {letter}
              </text>
            );
          })}
          {lines.map(([a, b], i) => (
            <path key={i} d={`M0 ${a + 10} Q150 ${90 - a} 300 ${b + 10}`} fill="none" stroke="#2b1d14" strokeOpacity="0.35" strokeWidth="2" />
          ))}
        </S.Captcha>
        <S.Typed aria-live="polite">
          {answer.map((letter, i) => (
            <span key={letter}>{typed[i] ?? ''}</span>
          ))}
        </S.Typed>
      </S.Panel>
      <S.Keys>
        {keys.map((letter) => (
          <button key={letter} type="button" onClick={() => send({ type: 'letter', letter })}>{letter}</button>
        ))}
        <button type="button" onClick={() => send({ type: 'erase' })}>지우기</button>
      </S.Keys>
    </S.Body>
  );
}

const MARKS = { free: '', gone: '', mine: '✓', drop: '!' };
const STATE_LABELS = { free: '선택 가능', gone: '판매 완료', mine: '선택함', drop: '취소표' };

const SeatMap = memo(function SeatMap({ show, marks, onSeat }) {
  return (
    <S.Hall>
      <b>STAGE</b>
      <S.Grid $cols={show.cols}>
        {marks.split(',').map((mark, seat) => {
          const tier = TIERS[tierOf(show, seat)];
          return (
            <button
              key={seat}
              type="button"
              data-state={mark}
              aria-label={`${tier.label} ${seatName(show, seat)} ${STATE_LABELS[mark]}`}
              style={{ '--tier': tier.color }}
              onClick={() => onSeat(seat)}
            >
              {MARKS[mark]}
            </button>
          );
        })}
      </S.Grid>
    </S.Hall>
  );
});

const Legend = () => (
  <S.Legend>
    {Object.values(TIERS).map(({ label, color }) => (
      <span key={label} style={{ '--tier': color }}>{label}</span>
    ))}
  </S.Legend>
);

export function Seats({ state, at, send, onSeat }) {
  const { show, picked, takenAt } = state;
  const marks = takenAt.map((_, seat) => {
    if (picked.includes(seat)) return 'mine';
    return isShownTaken(state, seat, at) ? 'gone' : 'free';
  });
  const left = marks.filter((mark) => mark !== 'gone').length;
  const locked = at < state.lockedUntil;
  const missing = show.count - picked.length;
  let label = `${picked.map((seat) => seatName(show, seat)).join(', ')} 선택 완료`;
  if (missing) label = show.count > 1 ? `붙은 자리 ${missing}개를 더 골라 주세요` : '좌석을 골라 주세요';
  if (locked) label = '좌석을 다시 불러오는 중…';
  return (
    <S.Body>
      <S.Small style={{ textAlign: 'center' }}>
        남은 좌석 <b>{left}</b>석{show.count > 1 ? ` · 나란히 ${show.count}자리` : ''}
      </S.Small>
      <SeatMap show={show} marks={marks.join(',')} onSeat={onSeat} />
      <Legend />
      <S.Primary type="button" $color={show.color} disabled={locked || missing > 0} onClick={() => send({ type: 'confirm' })}>
        {label}
      </S.Primary>
    </S.Body>
  );
}

export function Cancel({ state, at, onSeat }) {
  const drop = openDrop(state, at);
  const marks = state.takenAt.map((_, seat) => (drop?.seats.includes(seat) ? 'drop' : 'gone'));
  const left = state.enteredAt + CANCEL_MS - at;
  return (
    <S.Body>
      <Speech who="face-messy">매진이야… 하지만 취소표가 나올 거야. 노란 자리가 보이면 바로 눌러!</Speech>
      <SeatMap show={state.show} marks={marks.join(',')} onSeat={onSeat} />
      <S.Bar $color="#e5383b" style={{ flex: 'none', margin: 0 }}>
        <i style={{ transform: `scaleX(${Math.max(0, left / CANCEL_MS)})` }} />
      </S.Bar>
    </S.Body>
  );
}

function Choices({ title, options, value, onPick }) {
  return (
    <S.Field>
      <legend>{title}</legend>
      <div>
        {options.map((option) => (
          <button key={option} type="button" aria-pressed={value === option} onClick={() => onPick(option)}>{option}</button>
        ))}
      </div>
    </S.Field>
  );
}

export function Pay({ state, at, send }) {
  const { show, form, memo: note, picked, enteredAt } = state;
  const left = enteredAt + show.payMs - at;
  const change = (patch) => send({ type: 'form', patch });
  return (
    <S.Body>
      <S.Panel style={{ padding: '10px 14px' }}>
        <S.Small>
          {TIERS[tierOf(show, picked[0])].label} {picked.map((seat) => seatName(show, seat)).join(', ')} · {Math.max(0, Math.ceil(left / 1000))}초 안에 결제
        </S.Small>
        <S.Bar $color={left < 4000 ? '#e5383b' : show.color} style={{ margin: '6px 0 0' }}>
          <i style={{ transform: `scaleX(${Math.max(0, left / show.payMs)})` }} />
        </S.Bar>
      </S.Panel>
      <S.Memo>
        몰리의 메모 <b>{note.receive}, {note.payment}</b> 꼭 확인!
      </S.Memo>
      <Choices title="수령 방법" options={RECEIVE} value={form.receive} onPick={(receive) => change({ receive })} />
      <Choices title="결제 수단" options={PAYMENT} value={form.payment} onPick={(payment) => change({ payment })} />
      <S.Field>
        <div>
          <button type="button" role="checkbox" aria-checked={form.agreed} onClick={() => change({ agreed: !form.agreed })}>
            {form.agreed ? '✓ ' : ''}취소 수수료와 약관에 모두 동의
          </button>
        </div>
      </S.Field>
      <S.Primary type="button" $color={show.color} style={{ minHeight: 52, marginTop: 'auto' }} onClick={() => send({ type: 'pay' })}>결제하기</S.Primary>
    </S.Body>
  );
}

const PAR_MS = { reaction: 400, queue: 2800, captcha: 4500, seats: 4500, pay: 5000 };
const TIPS = {
  reaction: '클릭이 늦었어. 59초부터는 버튼에 손을 올려 두자.',
  queue: '대기가 길었어. 정각에 가깝게 누를수록 앞 번호를 받아.',
  captcha: '보안문자에서 오래 걸렸어. 한 글자씩 말고 통째로 외워서 눌러 보자.',
  seats: '좌석에서 오래 고민했어. 맨 앞보다 조금 뒤나 옆자리를 노리면 이선좌가 줄어.',
  pay: '결제에서 시간을 썼어. 수령 방법과 결제 수단은 미리 정해 두자.',
};

export function Result({ state, improved, onRetry, onLobby }) {
  const { show, result, reaction, spent, mistakes } = state;
  const splits = [
    ['reaction', '예매 버튼 클릭', reaction],
    ['queue', '대기열', spent.queue],
    ['captcha', '보안문자', spent.captcha],
    ['seats', '좌석 선택', spent.seats],
    ['cancel', '취소표 대기', spent.cancel],
    ['pay', '결제', spent.pay],
  ].filter(([, , ms]) => ms != null);
  const slowest = splits
    .filter(([key, , ms]) => ms > PAR_MS[key])
    .sort((a, b) => b[2] / PAR_MS[b[0]] - a[2] / PAR_MS[a[0]])[0]?.[0];
  const calm = reaction === null ? '예매 버튼을 못 눌렀어. 정각이 되면 바로 눌러 보자.' : '군더더기가 없었어. 이대로 본 예매에 가도 되겠는데?';
  return (
    <S.Body>
      {result.won ? (
        <S.Ticket $color={show.color}>
          <img src={art(result.rescued ? 'popper' : show.art)} alt="" />
          <div>
            <span>{show.name}</span>
            <strong>{TIERS[result.tier].label}</strong>
            <span>{result.seats.map((seat) => seatName(show, seat)).join(', ')}</span>
            <span>{result.score}점 · {rankOf(result.score)}</span>
          </div>
          <em>{result.rescued ? '취소표 성공' : improved ? '최고 기록' : '예매 완료'}</em>
        </S.Ticket>
      ) : (
        <S.Panel>
          <img src={art('face-angel')} alt="" width="120" height="120" />
          <h2>이번 공연은 매진됐어요</h2>
        </S.Panel>
      )}
      <S.Panel>
        <h3>구간별 기록</h3>
        <S.Table>
          {splits.map(([key, label, ms]) => [
            <dt key={key} data-slow={key === slowest}>{label}</dt>,
            <dd key={`${key}-ms`} data-slow={key === slowest}>{seconds(ms)}</dd>,
          ])}
          <dt>실수</dt>
          <dd>{mistakes}번</dd>
        </S.Table>
      </S.Panel>
      <Speech who="director">{TIPS[slowest] ?? calm}</Speech>
      <S.Primary type="button" $color={show.color} style={{ marginTop: 'auto' }} onClick={onRetry}>다시 도전</S.Primary>
      <S.Row>
        <S.Secondary type="button" onClick={onLobby}>다른 공연 고르기</S.Secondary>
      </S.Row>
    </S.Body>
  );
}
