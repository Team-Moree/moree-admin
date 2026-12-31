import { useEffect, useRef, useState } from 'react'
import styled, { keyframes } from 'styled-components'
import { createAudio } from './audio'
import { INK, TIERS, draw, layout } from './draw'
import { EGGS, createGame, step } from './engine'
import { banner, burst, createFx, pop, say, shake, updateFx } from './fx'
import { loadBest, saveBest } from './store'

const STEP = 1 / 120
const HOLD_KEYS = ['Space', 'Enter', 'ArrowDown']
const PICK_LINES = ['득템!', '오, 은이다', '금 네소…!', '시크릿!!']
const TIER_COLORS = [
  ['#8fe3a8', '#fff'],
  ['#e6edf7', '#9fb0cc'],
  ['#ffd23f', '#fff3b0'],
  ['#ff6b8b', '#ffd23f', '#6ee7a0', '#6ac6ff', '#c58bff'],
]
const RANKS = [
  [1400, '덕질의 신'],
  [1000, '고인물'],
  [700, '성덕'],
  [450, '덕후'],
  [250, '입덕'],
  [100, '입덕 부정기'],
  [0, '머글'],
]
const IMAGES = { mole: 'goods-thief', angry: 'face-angry', guard2: 'face-glasses', house: 'house' }

const rankOf = (score) => RANKS.find(([min]) => score >= min)[1]

const buzz = (pattern) => {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    return
  }
}

const Root = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #17131f;
  color: ${INK};
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: none;
`

const Column = styled.div`
  position: absolute;
  top: env(safe-area-inset-top);
  bottom: env(safe-area-inset-bottom);
  left: 50%;
  width: 100%;
  max-width: 480px;
  overflow: hidden;
  transform: translateX(-50%);

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: pointer;
    touch-action: none;
  }
`

const Round = styled.button`
  position: absolute;
  top: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  padding: 0;
  font-size: 20px;
  font-weight: 900;
  color: ${INK};
  cursor: pointer;
  background: #fff4d6;
  border: 3px solid ${INK};
  border-radius: 15px;
  box-shadow: 0 3px 0 ${INK};
  touch-action: manipulation;

  &:focus-visible {
    outline: 3px solid #1d6bff;
    outline-offset: 2px;
  }
`

const rise = keyframes`
  from { transform: translateY(24px) scale(0.94); opacity: 0; }
  to { transform: none; opacity: 1; }
`

const Veil = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(23, 19, 31, 0.66);
`

const Card = styled.div`
  width: 100%;
  max-width: 340px;
  padding: 16px 18px 18px;
  text-align: center;
  background-color: #fff4d6;
  background-image: radial-gradient(#f3d58a 18%, transparent 19%);
  background-size: 14px 14px;
  border: 4px solid ${INK};
  border-radius: 22px;
  box-shadow: 6px 6px 0 ${INK};
  animation: ${rise} 0.22s ease-out;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  img {
    width: 82px;
    height: 82px;
    object-fit: contain;
  }
`

const Rank = styled.div`
  display: inline-block;
  padding: 4px 16px 5px;
  font-size: 22px;
  font-weight: 900;
  color: #fff;
  background: #00b050;
  border: 3px solid ${INK};
  border-radius: 12px;
  transform: rotate(-3deg);
`

const Score = styled.div`
  margin-top: 8px;
  font-size: 52px;
  font-weight: 900;
  line-height: 1.1;
  letter-spacing: -2px;
`

const Record = styled.div`
  font-size: 15px;
  font-weight: 900;
  color: ${(p) => (p.$fresh ? '#d6002f' : INK)};
  word-break: keep-all;
`

const Facts = styled.div`
  margin: 10px 0 14px;
  padding: 8px 10px;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.6;
  background: #fff;
  border: 3px solid ${INK};
  border-radius: 12px;
  word-break: keep-all;
`

const Again = styled.button`
  width: 100%;
  padding: 16px;
  font: inherit;
  font-size: 24px;
  font-weight: 900;
  color: #fff;
  cursor: pointer;
  background: #00b050;
  border: 4px solid ${INK};
  border-radius: 18px;
  box-shadow: 0 5px 0 ${INK};
  touch-action: manipulation;

  &:active {
    transform: translateY(4px);
    box-shadow: 0 1px 0 ${INK};
  }

  &:focus-visible {
    outline: 3px solid #1d6bff;
    outline-offset: 3px;
  }
`

const resultLine = (score, previous) => {
  if (score > previous) return previous > 0 ? `신기록! 지난 최고보다 +${(score - previous).toLocaleString()}` : '첫 기록 달성!'
  if (score === previous && score > 0) return `최고 기록과 동점! ${previous.toLocaleString()}`
  if (previous === 0) return '집까지 가져오면 점수가 쌓여'
  return `최고 ${previous.toLocaleString()} · ${(previous - score).toLocaleString()}점만 더!`
}

export default function Game({ onExit }) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const controlRef = useRef(null)
  const [sound, setSound] = useState(false)
  const [result, setResult] = useState(null)
  const [paused, setPaused] = useState(false)
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const audio = createAudio()
    const images = Object.fromEntries(
      Object.entries(IMAGES).map(([key, file]) => {
        const image = new Image()
        image.src = `/lab/mollies/${file}.webp`
        return [key, image]
      }),
    )
    const pointers = new Set()
    const keys = new Set()
    let game = createGame(Math.random)
    let fx = createFx(motion.matches)
    let best = loadBest()
    let deepest = -1
    let banks = 0
    let view = layout(360, 640)
    let frame = 0
    let last = 0
    let acc = 0
    let clock = 0
    let stride = 0
    let frozen = false

    const release = () => {
      pointers.clear()
      keys.clear()
    }

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = canvas
      if (!width || !height) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2.5)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      view = layout(width, height)
    }

    const moleAt = () => [view.cx, view.y(game.pos)]

    const onEvent = (event) => {
      const [x, y] = moleAt()
      if (event.type === 'start') {
        buzz(10)
        audio.play('step')
      } else if (event.type === 'pick') {
        const tier = event.tier
        deepest = Math.max(deepest, tier)
        fx.squash = 1
        burst(fx, x, y - 10, TIER_COLORS[tier], 10 + tier * 9, 130 + tier * 45)
        pop(fx, `+${EGGS[tier].value}`, x + 56, y - 24, { size: 24 + tier * 5, fill: TIERS[tier].text })
        say(fx, game.carry.length >= 2 && tier < 3 ? '한 개만 더…?' : PICK_LINES[tier])
        if (tier === 3) {
          banner(fx, '최애 등장!', '무지개 시크릿 특전', 0.9, 0)
          pop(fx, '번쩍', x - 58, y - 40, { size: 30, fill: '#ffb3e6', tilt: -0.25 })
        }
        shake(fx, 2 + tier * 2)
        buzz(12 + tier * 10)
        audio.play(`pick${tier}`)
      } else if (event.type === 'twitch') {
        say(fx, '헉, 멈춰…', 0.7)
        buzz([25, 30, 25])
        audio.play('twitch')
      } else if (event.type === 'jolt') {
        if (event.heard) {
          pop(fx, '쿵! 들렸다', view.cx, view.y(76), { size: 28, fill: '#ff8a94', tilt: -0.08 })
          shake(fx, 9)
          buzz(60)
          audio.play('jolt')
        } else {
          pop(fx, '휴…', view.cx, view.y(80), { size: 20 })
        }
      } else if (event.type === 'squeak') {
        pop(fx, '삐걱!', x - 50, y, { size: 26, fill: '#ffd9a8', tilt: -0.2 })
        shake(fx, 5)
        buzz(35)
        audio.play('squeak')
      } else if (event.type === 'spotted') {
        pop(fx, '들켰다!', x + 40, y - 30, { size: 24, fill: '#ffd23f' })
        shake(fx, 6)
        buzz(50)
        audio.play('jolt')
      } else if (event.type === 'wake') {
        pop(fx, '두둥!', view.cx - view.half - 24, view.y(80), { size: 46, fill: '#ff4d5e', tilt: -0.14, life: 1, rise: 16 })
        say(fx, '으아 튀어!!')
        shake(fx, 14)
        buzz([60, 40, 90])
        audio.play('wake')
      } else if (event.type === 'bank') {
        banks += 1
        event.carry.forEach((tier, i) => {
          fx.flyers.push({ x: view.cx, y: view.homeY - i * 18, tier, age: 0, life: 0.45 + i * 0.09, bend: (i - 1) * 60 })
        })
        const big = event.points >= 120
        burst(fx, view.cx, view.homeY, ['#00b050', '#ffd23f', '#fff', '#ff8fab'], big ? 36 : 14, big ? 260 : 150)
        pop(fx, `+${event.points}`, view.cx, view.y(16), { size: big ? 42 : 30, fill: '#ffd23f', life: 1.1 })
        if (event.mult > 1) pop(fx, `콤보 ×${event.mult}`, view.cx + 74, view.y(8), { size: 18, fill: '#8fe3a8' })
        if (!event.clean) pop(fx, '아슬아슬 세이프!', view.cx, view.y(30), { size: 20 })
        const line = banks === 1
          ? '저장 완료! 깊을수록 비싸'
          : big ? '휴, 성덕!' : event.carry.length < 2 ? '2개부터 콤보야' : '무사 귀환!'
        say(fx, line, 1.6)
        shake(fx, big ? 8 : 3)
        buzz(big ? [20, 30, 40] : 20)
        audio.play('bank')
      } else if (event.type === 'night') {
        if (event.twist) banner(fx, `제${event.night}화`, event.twist, 1.7, 54)
        else pop(fx, `제${event.night}화`, view.width / 2, view.y(46), { size: 26, life: 0.8 })
      } else if (event.type === 'emptyHome') {
        say(fx, '빈손은 좀…', 0.9)
      } else if (event.type === 'caught' || event.type === 'dawn') {
        fx.dawn = event.type === 'dawn'
        fx.bubble = null
        fx.banner = null
        burst(fx, x, y, ['#ff4d5e', '#fff4d6', '#ffd23f'], 30, 240)
        shake(fx, 16)
        buzz([90, 50, 90])
        audio.play('caught')
      } else if (event.type === 'over') {
        const score = game.score
        const previous = best
        best = Math.max(best, score)
        saveBest(best)
        release()
        audio.play('over')
        setArmed(false)
        setResult({ score, previous, night: game.night, deepest })
      }
    }

    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.1, Math.max(0, (now - (last || now)) / 1000))
      last = now
      const holding = pointers.size > 0 || keys.size > 0
      if (!frozen) {
        acc += dt
        clock += dt
        while (acc >= STEP) {
          acc -= STEP
          for (const event of step(game, holding, STEP, Math.random)) onEvent(event)
        }
        updateFx(fx, dt)
        if (game.phase === 'play' && game.moving !== 0) {
          stride += dt
          const gap = game.moving > 0 ? 0.34 : 0.15
          if (stride >= gap) {
            stride = 0
            audio.play('step')
            if (game.moving < 0) burst(fx, view.cx, view.y(game.pos) + view.mole * 0.45, ['#d9b08c', '#fff4d6'], 2, 60)
          }
        }
      }
      draw(ctx, view, { s: game, images, fx, time: clock, holding, best })
    }

    const down = (event) => {
      if (event.button > 0) return
      event.preventDefault()
      canvas.setPointerCapture?.(event.pointerId)
      pointers.add(event.pointerId)
    }
    const up = (event) => pointers.delete(event.pointerId)
    const keyDown = (event) => {
      if (!HOLD_KEYS.includes(event.code)) return
      if (event.repeat) event.preventDefault()
      if (event.target.closest?.('button')) return
      event.preventDefault()
      if (!event.repeat) keys.add(event.code)
    }
    const keyUp = (event) => keys.delete(event.code)
    const visibility = () => {
      if (!document.hidden) return
      release()
      if (game.phase === 'play' || game.phase === 'caught') {
        frozen = true
        setPaused(true)
      }
    }
    const block = (event) => event.preventDefault()
    const motionChange = () => {
      fx.reduced = motion.matches
    }

    const root = rootRef.current
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('lostpointercapture', up)
    root.addEventListener('contextmenu', block)
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', visibility)
    motion.addEventListener('change', motionChange)
    frame = requestAnimationFrame(tick)

    controlRef.current = {
      restart() {
        release()
        game = createGame(Math.random)
        fx = createFx(motion.matches)
        deepest = -1
        banks = 0
        acc = 0
        setResult(null)
      },
      resume() {
        release()
        frozen = false
        last = 0
        setPaused(false)
      },
      sound(on) {
        if (on) {
          audio.enable()
          audio.play('pick1')
        } else audio.disable()
      },
    }

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('lostpointercapture', up)
      root.removeEventListener('contextmenu', block)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', visibility)
      motion.removeEventListener('change', motionChange)
      audio.disable()
    }
  }, [])

  useEffect(() => {
    if (!result) return undefined
    const timer = setTimeout(() => setArmed(true), 300)
    return () => clearTimeout(timer)
  }, [result])

  const toggleSound = (event) => {
    if (event.detail > 0) event.currentTarget.blur()
    controlRef.current.sound(!sound)
    setSound(!sound)
  }

  return (
    <Root ref={rootRef}>
      <Column>
        <canvas ref={canvasRef} role="img" aria-label="황금알 도둑. 꾹 누르면 살금살금 들어가고 손을 떼면 집으로 돌아옵니다." />
        <Round type="button" style={{ left: 10 }} aria-label="놀이터로 돌아가기" onClick={onExit}>←</Round>
        <Round type="button" style={{ right: 10 }} aria-label={sound ? '소리 끄기' : '소리 켜기'} aria-pressed={sound} onClick={toggleSound}>
          {sound ? '🔊' : '🔇'}
        </Round>
        {paused && !result && (
          <Veil>
            <Card role="dialog" aria-label="일시정지">
              <Score style={{ fontSize: 30, margin: '4px 0 14px' }}>잠깐 멈춤</Score>
              <Again type="button" autoFocus onClick={() => controlRef.current.resume()}>계속하기</Again>
            </Card>
          </Veil>
        )}
        {result && (
          <Veil>
            <Card role="dialog" aria-label="결과">
              <img src="/lab/mollies/goods-thief.webp" alt="" draggable={false} />
              <div>
                <Rank>{rankOf(result.score)}</Rank>
              </div>
              <Score>{result.score.toLocaleString()}</Score>
              <Record $fresh={result.score > result.previous}>{resultLine(result.score, result.previous)}</Record>
              <Facts>
                제{result.night}화까지 버팀
                <br />
                {result.deepest < 0 ? '아직 챙긴 알이 없어' : `제일 깊이 손댄 알: ${TIERS[result.deepest].name}`}
              </Facts>
              <Again type="button" autoFocus onClick={() => armed && controlRef.current.restart()}>한 판 더</Again>
            </Card>
          </Veil>
        )}
      </Column>
    </Root>
  )
}
