import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createLobby, openDrop, reduce } from './engine';
import { loadSave, record, writeSave } from './storage';
import { createSound } from './sound';
import { Cancel, CaptchaStage, Lobby, Pay, Queue, Result, Seats, Wait } from './stages';
import * as S from './styles';

const STAGES = { wait: Wait, queue: Queue, captcha: CaptchaStage, seats: Seats, cancel: Cancel, pay: Pay };
const STEPS = [['wait', '클릭'], ['queue', '대기'], ['captcha', '보안문자'], ['seats', '좌석'], ['pay', '결제']];
const MESSAGES = {
  early: '아직 오픈 전이에요!',
  refresh: '맨 뒤로 밀려났어요…',
  typo: '틀렸어요. 새 문자를 입력해 주세요',
  taken: '이미 선택된 좌석입니다',
  stolen: '고른 자리가 방금 팔렸어요!',
  expired: '결제 시간이 지나 좌석이 풀렸어요',
  missing: '아직 고르지 않은 항목이 있어요',
  mismatch: '몰리의 메모와 달라요!',
};
const RESULT_LOCK_MS = 500;

const buzz = (pattern) => navigator.vibrate?.(pattern);

const createClock = () => {
  let lost = 0;
  let hiddenAt = null;
  return {
    now: () => (hiddenAt ?? performance.now()) - lost,
    pause: () => {
      hiddenAt ??= performance.now();
    },
    resume: () => {
      if (hiddenAt === null) return;
      lost += performance.now() - hiddenAt;
      hiddenAt = null;
    },
  };
};

export default function Game({ onExit }) {
  const [, render] = useReducer((n) => n + 1, 0);
  const [clock] = useState(createClock);
  const [sound] = useState(createSound);
  const [save, setSave] = useState(loadSave);
  const [improved, setImproved] = useState(false);
  const [toast, setToast] = useState(null);
  const stateRef = useRef(null);
  stateRef.current ??= createLobby();
  const saveRef = useRef(save);
  const beat = useRef(null);
  const state = stateRef.current;
  const { phase } = state;
  const playing = phase !== 'lobby' && phase !== 'result';

  const keep = (next) => {
    saveRef.current = next;
    setSave(next);
    writeSave(next);
  };

  const react = ({ type }) => {
    if (MESSAGES[type]) {
      setToast({ text: MESSAGES[type], key: performance.now() });
      sound.play('bad');
      buzz(60);
      return;
    }
    if (type === 'result') {
      const { result } = stateRef.current;
      const outcome = record(saveRef.current, stateRef.current);
      keep(outcome.save);
      setImproved(outcome.improved);
      setToast(null);
      sound.play(result.won ? 'win' : 'lose');
      buzz(result.won ? [30, 40, 60] : 80);
      return;
    }
    sound.play(type);
    buzz(type === 'tap' ? 6 : 20);
  };

  const send = (event) => {
    const previous = stateRef.current;
    const next = reduce(previous, { ...event, at: clock.now() });
    stateRef.current = next;
    if (next !== previous) next.fx.forEach(react);
    render();
  };
  const sendRef = useRef(send);
  sendRef.current = send;
  const onSeat = useCallback((seat) => sendRef.current({ type: 'seat', seat }), []);

  const begin = (show) => {
    sound.set(saveRef.current.sound);
    setToast(null);
    beat.current = null;
    send({ type: 'start', show, seed: Math.floor(Math.random() * 2 ** 31) });
  };

  const settled = (action) => () => {
    if (clock.now() - stateRef.current.enteredAt >= RESULT_LOCK_MS) action();
  };

  const cue = () => {
    const current = stateRef.current;
    const at = clock.now();
    let next = null;
    if (current.phase === 'wait') next = Math.max(0, Math.ceil((current.openAt - at) / 1000));
    if (current.phase === 'cancel') next = openDrop(current, at);
    if (next === beat.current) return;
    beat.current = next;
    if (current.phase === 'wait' && next === 0) sound.play('open');
    if (current.phase === 'wait' && next > 0 && next <= 5 && !(current.show.blind && next < 3)) sound.play('tick');
    if (current.phase === 'cancel' && next) sound.play('drop');
  };

  useEffect(() => {
    if (!playing) return undefined;
    let frame = requestAnimationFrame(function step() {
      sendRef.current({ type: 'tick' });
      cue();
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    const onVisibility = () => (document.hidden ? clock.pause() : clock.resume());
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      sound.close();
    };
  }, [clock, sound]);

  useEffect(() => {
    if (phase !== 'captcha') return undefined;
    const onKey = (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === 'Backspace') sendRef.current({ type: 'erase' });
      if (/^Key[A-Z]$/.test(event.code)) sendRef.current({ type: 'letter', letter: event.code.slice(3) });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  const toggleSound = () => {
    const next = !save.sound;
    sound.set(next);
    keep({ ...saveRef.current, sound: next });
  };

  const Stage = STAGES[phase];
  const at = clock.now();
  const stepIndex = STEPS.findIndex(([id]) => id === (phase === 'cancel' ? 'seats' : phase));

  return (
    <S.Root>
      <S.Hud>
        <S.Icon type="button" aria-label={phase === 'lobby' ? '놀이터로 돌아가기' : '공연 목록으로 돌아가기'} onClick={phase === 'lobby' ? onExit : () => send({ type: 'lobby' })}>
          ←
        </S.Icon>
        <S.Heading>
          <b>{state.show?.name ?? '몰리 티켓팅'}</b>
          <span>{playing ? `오픈 후 ${(Math.max(0, at - state.openAt) / 1000).toFixed(1)}초` : '정각에 눌러, 자리를 잡아라'}</span>
        </S.Heading>
        <S.Icon type="button" aria-label={save.sound ? '소리 끄기' : '소리 켜기'} aria-pressed={save.sound} onClick={toggleSound}>
          {save.sound ? '🔊' : '🔇'}
        </S.Icon>
      </S.Hud>
      {playing && (
        <S.Steps>
          {STEPS.map(([id, label], i) => (
            <li key={id} data-state={i === stepIndex ? 'now' : i < stepIndex ? 'done' : 'next'} aria-current={i === stepIndex ? 'step' : undefined}>
              {label}
            </li>
          ))}
        </S.Steps>
      )}
      <S.Stage key={phase}>
        {phase === 'lobby' && <Lobby save={save} onStart={begin} />}
        {Stage && <Stage state={state} at={at} send={send} onSeat={onSeat} />}
        {phase === 'result' && (
          <Result state={state} improved={improved} onRetry={settled(() => begin(state.show))} onLobby={settled(() => send({ type: 'lobby' }))} />
        )}
      </S.Stage>
      {toast && phase !== 'lobby' && (
        <S.Toast key={toast.key} role="alert" onAnimationEnd={() => setToast(null)}>
          {toast.text}
        </S.Toast>
      )}
    </S.Root>
  );
}
