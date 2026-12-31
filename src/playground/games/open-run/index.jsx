import { useCallback, useEffect, useRef, useState } from 'react';
import { FEVER_NEED, createRun, metersOf, scoreOf, step, tap } from './engine';
import { bankRun, levelOf, loadSave, rankOf, spriteOf, writeSave } from './progress';
import { buzz, createSound } from './sound';
import { createScene } from './scene';
import { themeOf } from './themes';
import { ChapterCard, EndCard, FeverCut, Frame, Hud, PauseCard, ReadyCard, RunTip, Stage } from './hud';

const CARD_AFTER = 0.4;
const RESUME_HOLD = 0.8;
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];

const CAUSES = {
  cone: ['줄 서는 콘에 걸렸다!', '콘: 새치기는 안 돼요'],
  cones: ['대기줄 콘에 와르르!', '줄 서기부터 다시'],
  box: ['굿즈 상자에 덕통사고!', '상자 속 굿즈는 무사합니다'],
  puddle: ['물웅덩이 첨벙! 포카가 젖는다', '특전이 작붕될 뻔'],
  banner: ['현수막에 머리 콩!', '신나도 뛰면 안 될 때가 있다'],
  carrier: ['원정러 캐리어에 걸렸다!', '캐리어는 멀리서 왔다'],
  stack: ['품절 탑을 못 넘었다!', '2단 점프는 아껴 두지 말 것'],
};

export default function Game({ onExit }) {
  const [screen, setScreen] = useState('ready');
  const [save, setSave] = useState(loadSave);
  const [result, setResult] = useState(null);
  const [chapter, setChapter] = useState(null);
  const [fever, setFever] = useState(0);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const tipRef = useRef(null);
  const metersRef = useRef(null);
  const scoreRef = useRef(null);
  const speedRef = useRef(null);
  const fillRef = useRef(null);
  const gaugeRef = useRef(null);
  const gameRef = useRef(null);

  if (!gameRef.current) {
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const sound = createSound();
    sound.setEnabled(save.sound);
    gameRef.current = {
      save,
      sound,
      scene: createScene({ sound, calm }),
      screen: 'ready',
      run: createRun({ level: levelOf(save.totalSteps).level, random: Math.random }),
      banked: { steps: 0, meters: 0 },
      bestBefore: save.best,
      wearing: save.look,
      fresh: null,
      hold: 0,
      crashed: 0,
      overAt: 0,
    };
  }

  const show = useCallback((next) => {
    gameRef.current.screen = next;
    setScreen(next);
  }, []);

  const keep = useCallback((next) => {
    gameRef.current.save = next;
    writeSave(next);
    setSave(next);
  }, []);

  const bank = useCallback(() => {
    const game = gameRef.current;
    const { run, banked } = game;
    if (run.phase === 'ready') return;
    const { save: next, fresh } = bankRun(game.save, run, banked, metersOf(run), scoreOf(run));
    if (fresh.length) game.fresh = fresh.at(-1);
    keep(next);
  }, [keep]);

  const consume = useCallback((events) => {
    const game = gameRef.current;
    const { run } = game;
    for (const event of events) {
      game.scene.handle(event, run);
      if (event.type === 'start') setChapter({ number: 1, theme: themeOf(0), key: performance.now() });
      if (event.type === 'checkpoint') {
        setFever(0);
        setChapter({ number: event.number + 1, theme: themeOf(event.number), key: performance.now() });
      }
      if (event.type === 'fever') {
        setChapter(null);
        setFever(performance.now());
      }
      if (event.type === 'crash') {
        bank();
        game.crashed = 0;
        setChapter(null);
        setFever(0);
        show('crashed');
      }
    }
  }, [bank, show]);

  const press = useCallback(() => {
    const game = gameRef.current;
    if (game.screen === 'paused') {
      game.hold = RESUME_HOLD;
      show('running');
      return;
    }
    if (game.screen !== 'ready' && game.screen !== 'running') return;
    const events = tap(game.run);
    if (game.screen === 'ready') show('running');
    consume(events);
  }, [consume, show]);

  const again = useCallback(() => {
    const game = gameRef.current;
    if (game.screen !== 'over') return;
    game.run = createRun({ level: levelOf(game.save.totalSteps).level, random: Math.random });
    game.run.phase = 'running';
    game.banked = { steps: 0, meters: 0 };
    game.bestBefore = game.save.best;
    game.wearing = game.save.look;
    game.fresh = null;
    game.hold = 0;
    game.scene.reset();
    setResult(null);
    show('running');
    consume([{ type: 'start' }]);
  }, [consume, show]);

  const toggleSound = () => {
    const game = gameRef.current;
    const sound = !game.save.sound;
    game.sound.setEnabled(sound);
    if (sound) game.sound.checkpoint();
    keep({ ...game.save, sound });
  };

  const chooseLook = (look) => {
    buzz(10);
    gameRef.current.wearing = look;
    keep({ ...gameRef.current.save, look });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const context = canvas.getContext('2d');
    const images = new Map();
    const size = { width: 0, height: 0, ratio: 1 };
    let frame = 0;
    let last = performance.now();
    const written = new Map();

    const imageOf = (id) => {
      if (!images.has(id)) {
        const image = new Image();
        image.src = spriteOf(id);
        images.set(id, image);
      }
      return images.get(id);
    };

    const resize = () => {
      size.width = stage.clientWidth;
      size.height = stage.clientHeight;
      size.ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(size.width * size.ratio);
      canvas.height = Math.round(size.height * size.ratio);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);

    const write = (ref, text) => {
      if (ref.current && written.get(ref) !== text) {
        ref.current.textContent = text;
        written.set(ref, text);
      }
    };

    const finish = () => {
      const game = gameRef.current;
      const { run } = game;
      const score = scoreOf(run);
      const meters = metersOf(run);
      const lines = CAUSES[run.cause];
      setResult({
        score,
        meters,
        steps: run.steps,
        rank: rankOf(meters),
        cause: lines[Math.floor(Math.random() * lines.length)],
        place: themeOf(run.checkpoints).name,
        isNew: score > game.bestBefore,
        fresh: game.fresh,
      });
      game.overAt = performance.now();
      show('over');
    };

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const game = gameRef.current;
      if (game.screen === 'paused' || !size.width) return;
      const { run, scene } = game;

      if (game.hold > 0) game.hold -= dt;
      const moving = game.screen === 'running' && game.hold <= 0;
      if (moving) consume(step(run, dt, Math.random));
      if (game.screen === 'crashed') {
        game.crashed += dt;
        if (game.crashed >= CARD_AFTER) finish();
      }

      scene.update(dt, run, moving);
      scene.draw(context, size, run, imageOf(game.wearing), moving);

      const meters = metersOf(run);
      write(metersRef, `${meters.toLocaleString('ko-KR')}m`);
      write(scoreRef, `${scoreOf(run).toLocaleString('ko-KR')}점`);
      write(speedRef, `+${run.steps.toLocaleString('ko-KR')}`);
      write(gaugeRef, game.hold > 0 ? '준비…' : run.fever > 0 ? '피버 돌진!' : `덕력 ${run.streak} / ${FEVER_NEED}`);
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${run.fever > 0 ? run.fever / 4 : run.streak / FEVER_NEED})`;
      }
      if (tipRef.current) tipRef.current.style.display = run.time < 5 ? '' : 'none';
    };
    frame = requestAnimationFrame(loop);

    const onKey = (event) => {
      const jump = JUMP_KEYS.includes(event.code);
      const confirm = event.code === 'Enter' && event.target.tagName !== 'BUTTON';
      if (!jump && !confirm) return;
      event.preventDefault();
      if (event.repeat) return;
      const game = gameRef.current;
      if (game.screen === 'over') {
        if (performance.now() - game.overAt > 300) again();
        return;
      }
      press();
    };

    const onHide = () => {
      const game = gameRef.current;
      last = performance.now();
      if (!document.hidden) return;
      if (game.screen === 'running') {
        bank();
        show('paused');
      }
    };

    const onLeave = () => {
      if (gameRef.current.screen === 'running' || gameRef.current.screen === 'paused') bank();
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      onLeave();
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pagehide', onLeave);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [again, bank, consume, press, show]);

  const onPointerDown = (event) => {
    if (event.target.closest('button') || event.button > 0) return;
    event.preventDefault();
    press();
  };

  return (
    <Frame>
      <Stage ref={stageRef} onPointerDown={onPointerDown} onContextMenu={(event) => event.preventDefault()}>
        <canvas ref={canvasRef} />
        <Hud
          refs={{ meters: metersRef, score: scoreRef, speed: speedRef, fill: fillRef, gauge: gaugeRef }}
          sound={save.sound}
          onExit={onExit}
          onSound={toggleSound}
        />
        {screen === 'running' && <RunTip tipRef={tipRef} />}
        {chapter && <ChapterCard key={chapter.key} number={chapter.number} theme={chapter.theme} />}
        {fever > 0 && <FeverCut key={fever} />}
        {screen === 'ready' && <ReadyCard save={save} onLook={chooseLook} />}
        {screen === 'paused' && <PauseCard />}
        {screen === 'over' && result && <EndCard result={result} save={save} onLook={chooseLook} onAgain={again} />}
      </Stage>
    </Frame>
  );
}
