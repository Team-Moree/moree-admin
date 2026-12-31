import { useEffect, useReducer, useRef, useState } from 'react';
import { TUNING, canRebirth, createState, isBossRound, levelOf, parseSave, reduce } from './engine';
import { MOLLIES, art } from './mollies';
import { QUESTIONS } from './questions';
import { buzz, createSound, pop, shake, squash } from './effects';
import Arena from './Arena';
import { Collection, Hatchery, RebirthConfirm, Result } from './panels';
import * as S from './styles';

const KEY = 'moree-play-balance-battle-v1';
const LOCK_MS = { result: 450, pick: 250, battle: 0 };
const QUIET_MS = 250;

const BOSSES = [
  { name: '전학생 몰리', img: 'youngest' },
  { name: '흑화한 라이벌 몰리', img: 'face-angry' },
  { name: '학생회장 몰리', img: 'butler' },
  { name: '최종 보스 몰리', img: 'boss' },
];
const BOTS = [
  { name: '팬클럽 몰리', img: 'fan' },
  { name: '파티 몰리', img: 'birthday' },
  { name: '예능 몰리', img: 'variety' },
  { name: '메인보컬 몰리', img: 'mainvocal' },
  { name: '메이드 몰리', img: 'maid' },
  { name: '인형 수집가 몰리', img: 'doll' },
];
const RANKS = [[25, '덕질의 신'], [17, '고인물'], [11, '성덕'], [7, '덕후'], [4, '입덕'], [2, '입덕 부정기'], [1, '머글']];
const ULTIMATES = ['통장 파쇄권', '전권 정주행', '막차 전력질주', '한정판 선점', '무한 앵콜', '떡밥 폭식'];
const SHOUTS = ['퍼억!', '콰앙!', '영업이다!', '아직이야!', '내 최애야!', '밀어!', '두둥!', '못 참지!'];
const LINES = [
  '머리로 고르지 말고 심장으로 골라!',
  '취향 존중. 하지만 이 판은 못 져.',
  '떡밥은 식기 전에 두드려야 해.',
  '고민은 3초면 충분해. 가자!',
  '어느 쪽이든 난 네 편이야.',
];
const BANNERS = {
  ahead: ['밀어붙인다!', '#ffe45c'],
  almost: ['거의 다 왔어!', '#ffe45c'],
  danger: ['위험해!', '#ff8a8a'],
  surge: ['봇 폭주!', '#ff8a8a'],
  shield: ['방패 등장!', '#bfe9ff'],
  break: ['와장창!', '#ffffff'],
  switch: ['배신!', '#ffe45c'],
  egg: ['황금알이다!', '#ffe45c'],
};

const partnerOf = (mollies) => {
  const owned = MOLLIES.filter((m) => mollies[m.id]);
  return owned.at(-1) ?? { id: null, name: '머리띠 몰리', src: art('face-glasses') };
};

function load() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function store(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    return;
  }
}

const seed = () => Math.floor(Math.random() * 2 ** 31);

export default function Game({ onExit }) {
  const [, render] = useReducer((n) => n + 1, 0);
  const stateRef = useRef(null);
  stateRef.current ??= createState(parseSave(load()));
  const state = stateRef.current;
  const { phase, save } = state;

  const [sound] = useState(createSound);
  const [soundOn, setSoundOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sheet, setSheet] = useState(null);
  const [notice, setNotice] = useState(null);
  const [cutIn, setCutIn] = useState(null);

  const refs = { arena: useRef(null), me: useRef(null), enemy: useRef(null), spark: useRef(null) };
  const stage = useRef(null);
  const pool = useRef(null);
  const primary = useRef(null);
  const touch = useRef(null);
  const gain = useRef(0);
  const openedAt = useRef(-Infinity);
  const downAt = useRef(-Infinity);
  const armed = useRef(false);
  const dirty = useRef(false);

  const question = QUESTIONS[save.question % QUESTIONS.length];
  const boss = isBossRound(save.round);
  const rival = boss
    ? BOSSES[(save.round / TUNING.bossEvery - 1) % BOSSES.length]
    : BOTS[save.question % BOTS.length];
  const partner = partnerOf(save.mollies);
  const rank = RANKS.find(([level]) => levelOf(save.runDeok) >= level)[1];

  const flush = () => {
    if (!dirty.current) return;
    dirty.current = false;
    store(stateRef.current.save);
  };

  const flash = (text, color) => setNotice({ text, color, key: performance.now() });

  const react = (fx) => {
    const box = refs.arena.current?.getBoundingClientRect();
    const at = touch.current ?? (box && { x: box.width / 2, y: box.height * 0.72 });
    if (BANNERS[fx.type]) flash(...BANNERS[fx.type]);
    switch (fx.type) {
      case 'tap': {
        gain.current = fx.gain;
        sound.play('tap', 1 + Math.min(stateRef.current.battle?.combo ?? 0, 60) / 60);
        buzz(6);
        squash(refs.me.current);
        squash(refs.spark.current, -0.5);
        if (!at) break;
        const taps = stateRef.current.battle?.taps ?? 0;
        const emoji = question[stateRef.current.battle?.side ?? 'a'].emoji;
        const lean = Math.random() * 90 - 45;
        pop(pool.current, emoji, at.x, at.y - 8, { size: fx.fever ? 46 : 34, dx: lean, dy: -70 - Math.random() * 60, tilt: lean / 2 });
        pop(pool.current, `+${fx.gain < 10 ? fx.gain.toFixed(1).replace('.0', '') : Math.round(fx.gain)}`, at.x + lean / 3, at.y - 34, {
          size: fx.fever ? 32 : 22,
          color: fx.fever ? '#ffe45c' : '#fff',
          dy: -48,
          ms: 500,
        });
        if (taps % 9 === 0 && box) {
          pop(pool.current, SHOUTS[Math.floor(Math.random() * SHOUTS.length)], box.width * (0.2 + Math.random() * 0.6), box.height * (0.34 + Math.random() * 0.3), {
            size: 34,
            color: '#ffe45c',
            tilt: Math.random() * 24 - 12,
            dy: -24,
            ms: 700,
          });
        }
        break;
      }
      case 'block':
        sound.play('block');
        if (at && stateRef.current.battle?.shield?.hits % 3 === 0) pop(pool.current, '막혔다!', at.x, at.y - 60, { size: 28, color: '#bfe9ff', ms: 500 });
        break;
      case 'combo':
        flash(`${fx.combo} 콤보!`, '#ffffff');
        break;
      case 'level':
        if (box) pop(pool.current, `덕력 Lv.${fx.level}!`, box.width / 2, box.height * 0.62, { size: 26, color: '#7dffb0', ms: 900, dy: -50 });
        break;
      case 'fever':
        setNotice(null);
        setCutIn({ name: ULTIMATES[Math.floor(Math.random() * ULTIMATES.length)], key: performance.now() });
        sound.play('fever');
        buzz([20, 30, 40]);
        shake(stage.current, 7);
        break;
      case 'break':
        sound.play('break');
        buzz(40);
        shake(stage.current, 10);
        break;
      case 'grab':
        flash(fx.whole ? '알 획득!' : '뺏었다!', '#ffe45c');
        sound.play('grab');
        buzz(30);
        shake(stage.current, 8);
        break;
      case 'eggGone':
        if (box) pop(pool.current, '수호자: 이건 못 줘!', box.width / 2, 80, { size: 16, ms: 900, dy: -20 });
        break;
      case 'switch':
      case 'egg':
      case 'crack':
      case 'hatch':
        sound.play(fx.type === 'switch' ? 'break' : fx.type);
        break;
      case 'win':
      case 'lose':
        sound.play(fx.type);
        buzz(fx.type === 'win' ? [30, 40, 60] : 80);
        break;
      default:
    }
  };

  const send = (event) => {
    const previous = stateRef.current;
    const next = reduce(previous, event);
    if (next === previous) return;
    stateRef.current = next;
    if (next.save !== previous.save) dirty.current = true;
    if (next.phase !== previous.phase) {
      openedAt.current = performance.now();
      armed.current = false;
      setNotice(null);
      setCutIn(null);
    }
    if (next.phase !== 'battle') flush();
    next.fx.forEach(react);
    render();
  };

  const ready = () => {
    const now = performance.now();
    armed.current ||= now - openedAt.current >= LOCK_MS[stateRef.current.phase] && now - downAt.current >= QUIET_MS;
    return armed.current;
  };
  const press = () => {
    ready();
    downAt.current = performance.now();
  };
  const guard = (action) => () => {
    if (ready()) action();
  };

  const hit = (event, egg) => {
    if (paused) {
      setPaused(false);
      return;
    }
    const box = refs.arena.current?.getBoundingClientRect();
    touch.current = box && event ? { x: event.clientX - box.left, y: event.clientY - box.top } : null;
    send({ type: 'tap', egg });
  };

  const hatch = guard(() => send({ type: 'hatch', rarityRoll: Math.random(), pickRoll: Math.random() }));
  const next = guard(() => send({ type: 'next' }));
  const retry = guard(() => send({ type: 'retry', seed: seed() }));

  useEffect(() => {
    if (phase !== 'battle' || paused) return undefined;
    let last = performance.now();
    let saved = last;
    let frame = requestAnimationFrame(function step(now) {
      const dt = Math.min(50, Math.max(0, now - last));
      last = Math.max(last, now);
      send({ type: 'tick', dt });
      if (now - saved > 1000) {
        saved = now;
        flush();
      }
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, paused]);

  useEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      flush();
      if (stateRef.current.phase === 'battle') setPaused(true);
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', flush);
      flush();
      sound.close();
    };
  }, []);

  useEffect(() => {
    const key = (event) => {
      if (event.code !== 'Space' && event.code !== 'Enter' && event.code !== 'NumpadEnter') return;
      if (stateRef.current.phase !== 'battle') {
        if (event.repeat || !ready()) event.preventDefault();
        if (!event.repeat) press();
        return;
      }
      if (event.target.closest?.('button:focus-visible:not([data-egg])')) return;
      event.preventDefault();
      if (!event.repeat) hit(null, Boolean(stateRef.current.battle.egg));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  useEffect(() => {
    if (phase !== 'result') return undefined;
    const timer = setTimeout(() => primary.current?.focus({ preventScroll: true }), LOCK_MS.result);
    return () => clearTimeout(timer);
  }, [phase]);

  const toggleSound = () => {
    sound.set(!soundOn);
    setSoundOn(!soundOn);
  };

  const battle = state.battle;
  const seconds = battle ? Math.ceil((TUNING.battleMs - battle.elapsed) / 1000) : 0;

  return (
    <S.Root ref={stage} onPointerDownCapture={press}>
      <S.Hud>
        <S.IconButton type="button" onClick={onExit} aria-label="놀이터로 돌아가기">
          ‹
        </S.IconButton>
        <S.Round>
          {battle ? (
            <>
              <b style={{ color: seconds <= 8 ? '#ff8a8a' : undefined }}>
                {boss ? '보스 ' : ''}제{save.round}화 · {seconds}초
              </b>
              <span>{question.title}</span>
            </>
          ) : (
            <>
              <b>덕질 밸런스 연타 대전</b>
              <span>
                최고 {save.bestRound}화 · {save.wins}승 {save.losses}패{save.rebirths ? ` · ${save.rebirths + 1}회차` : ''}
              </span>
            </>
          )}
        </S.Round>
        {battle && (
          <S.Betray
            type="button"
            $hot={!battle.switched && battle.bar < 32}
            disabled={battle.switched}
            onClick={() => send({ type: 'switch' })}
          >
            배신!
          </S.Betray>
        )}
        <S.IconButton type="button" onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? '소리 끄기' : '소리 켜기'}>
          {soundOn ? '🔊' : '🔇'}
        </S.IconButton>
      </S.Hud>

      {battle ? (
        <Arena state={state} question={question} partner={partner} rival={rival} gain={gain.current} refs={refs} onTap={hit} />
      ) : (
        <S.Body>
          <S.EpisodeTag $boss={boss}>
            {boss ? `⚠ 보스전 · ${rival.name}` : `제${save.round}화`}
          </S.EpisodeTag>
          <S.Dilemma>{question.title}</S.Dilemma>
          <S.Choices key={save.question}>
            {['a', 'b'].map((side) => (
              <S.Choice key={side} type="button" $side={side} onClick={guard(() => send({ type: 'pick', side, seed: seed() }))}>
                <em aria-hidden="true">{question[side].emoji}</em>
                <strong>{question[side].label}</strong>
              </S.Choice>
            ))}
            <i>VS</i>
          </S.Choices>
          <S.Hint>한쪽을 고르고 마구 두드려서 밀어내면 승리!</S.Hint>
          <S.Talk>
            <img src={boss ? art(rival.img) : partner.src} alt="" />
            <p>
              <b>{boss ? rival.name : `${partner.name} · ${rank}`}</b>
              {boss
                ? '여기서부턴 방패를 세 번 꺼낼 거야. 각오해.'
                : save.fails
                  ? '괜찮아! 연습 봇도 조금 지쳤어. 이번엔 된다.'
                  : LINES[save.question % LINES.length]}
            </p>
          </S.Talk>
          <S.Row>
            <S.Chip type="button" onClick={() => setSheet('book')}>
              📖 도감 {Object.keys(save.mollies).length}/{MOLLIES.length}
            </S.Chip>
            {save.eggs > 0 && (
              <S.Chip type="button" $hot onClick={() => setSheet('hatch')}>
                🥚 알 부화 {save.eggs}
              </S.Chip>
            )}
            {canRebirth(save) && (
              <S.Chip type="button" onClick={() => setSheet('rebirth')}>
                ♻️ 환생
              </S.Chip>
            )}
          </S.Row>
        </S.Body>
      )}

      <S.Pool ref={pool} aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => (
          <i key={i} />
        ))}
      </S.Pool>
      {notice && battle && (
        <S.Banner key={notice.key} $color={notice.color} onAnimationEnd={() => setNotice(null)}>
          {notice.text}
        </S.Banner>
      )}
      {cutIn && battle && (
        <S.CutIn key={cutIn.key} onAnimationEnd={() => setCutIn(null)}>
          <img src={partner.src} alt="" />
          <div>
            <b>각성!</b>
            <span>필살기 · {cutIn.name}</span>
          </div>
        </S.CutIn>
      )}

      {paused && battle && (
        <S.Scrim as="button" type="button" onClick={() => setPaused(false)} style={{ border: 0, color: '#fff', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>
          일시정지 · 눌러서 계속
        </S.Scrim>
      )}
      {phase === 'result' && !sheet && (
        <Result
          state={state}
          question={question}
          primaryRef={primary}
          onNext={next}
          onRetry={retry}
          onHatch={hatch}
          onCloseHatch={() => send({ type: 'closeHatch' })}
          onRebirth={guard(() => setSheet('rebirth'))}
        />
      )}
      {sheet === 'book' && <Collection save={save} partnerId={partner.id} onClose={() => setSheet(null)} />}
      {sheet === 'hatch' && (
        <S.Scrim>
          <S.Panel role="dialog" aria-label="알 부화">
            <h3>알 부화</h3>
            <Hatchery state={state} onHatch={hatch} onClose={() => send({ type: 'closeHatch' })} />
            <p>
              <S.Chip
                type="button"
                onClick={() => {
                  send({ type: 'closeHatch' });
                  setSheet(null);
                }}
              >
                닫기
              </S.Chip>
            </p>
          </S.Panel>
        </S.Scrim>
      )}
      {sheet === 'rebirth' && (
        <RebirthConfirm
          save={save}
          onClose={() => setSheet(null)}
          onConfirm={() => {
            setSheet(null);
            send({ type: 'rebirth' });
          }}
        />
      )}
    </S.Root>
  );
}
