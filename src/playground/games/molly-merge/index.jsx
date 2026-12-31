import { useCallback, useEffect, useRef, useState } from 'react'
import { H, TOP_TIER, W, advance, clampAim, createGame, requestDrop } from './engine'
import { createAudio } from './audio'
import { CARDS, EPISODES, SHOUTS, TALK, art, rankOf } from './lore'
import { createRenderer } from './render'
import { load, save } from './storage'
import * as S from './styles'

const KEY_SPEED = 260
const KEY_STEP = 12

const fmt = (n) => n.toLocaleString('ko-KR')

const pick = (list) => list[Math.floor(Math.random() * list.length)]

function Capsule({ tier, size, hidden }) {
  return (
    <S.Ball $size={size} $color={hidden ? '#e6dccb' : CARDS[tier].color} $hidden={hidden}>
      <img src={art(tier)} alt="" draggable={false} />
    </S.Ball>
  )
}

function EndCard({ end, onRestart, onExit }) {
  const button = useRef(null)
  useEffect(() => {
    const timer = setTimeout(() => button.current?.focus({ preventScroll: true }), 600)
    return () => clearTimeout(timer)
  }, [])

  const gap = end.prevBest - end.score
  const line = !end.prevBest
    ? '첫 기록 등록!'
    : gap < 0
      ? `신기록! 이전보다 ${fmt(-gap)}점 높아요`
      : gap === 0
        ? '최고 기록과 동점!'
        : `최고 ${fmt(end.prevBest)}점까지 ${fmt(gap)}점`
  const record = !end.prevBest || gap < 0
  const share = end.prevBest ? Math.min(1, end.score / end.prevBest) : 1

  return (
    <S.Veil>
      <S.Panel role="dialog" aria-label="결과">
        <S.Tag>제{end.episode}화 끝</S.Tag>
        <p>이번 판 덕력 등급</p>
        <h2>{rankOf(end.maxTier)}</h2>
        <Capsule tier={end.maxTier} size={84} />
        <p>
          최고 {CARDS[end.maxTier].name} · 최대 {end.combo}연쇄
        </p>
        <S.Big>{fmt(end.score)}</S.Big>
        <S.Meter $record={record}>
          <i style={{ width: `${share * 100}%` }} />
        </S.Meter>
        <p>{line}</p>
        <S.Primary ref={button} type="button" onClick={onRestart}>
          한 판 더
        </S.Primary>
        <S.Plain type="button" onClick={onExit}>
          놀이터로
        </S.Plain>
      </S.Panel>
    </S.Veil>
  )
}

function CharacterCard({ tier, found, onClose }) {
  const card = CARDS[tier]
  const hint = tier === 0 ? '캡슐을 떨어뜨리면 만날 수 있어요.' : `${CARDS[tier - 1].name} 둘을 붙이면 만날 수 있어요.`
  return (
    <S.Veil onClick={(e) => e.target === e.currentTarget && onClose()}>
      <S.Panel role="dialog" aria-label="도감">
        <S.Tag>
          No.{card.no} {found ? card.stage : '미발견'}
        </S.Tag>
        <div style={{ marginTop: 12 }}>
          <Capsule tier={tier} size={160} hidden={!found} />
        </div>
        <h2>{found ? card.name : '???'}</h2>
        <p>{found ? card.line : hint}</p>
        <S.Primary type="button" onClick={onClose} autoFocus>
          닫기
        </S.Primary>
      </S.Panel>
    </S.Veil>
  )
}

function Reveal({ onClose }) {
  const card = CARDS[TOP_TIER]
  return (
    <S.Veil>
      <S.Rays />
      {Array.from({ length: 12 }, (_, i) => (
        <S.Petal key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 0.43)}s` }} />
      ))}
      <S.Panel role="dialog" aria-label="최애 등장">
        <S.Sfx>두둥</S.Sfx>
        <p>최애 등장</p>
        <img src={art(TOP_TIER)} alt="" width="190" height="185" draggable={false} />
        <h2>{card.name}</h2>
        <p>{card.line}</p>
        <S.Primary type="button" onClick={onClose}>
          계속하기
        </S.Primary>
      </S.Panel>
    </S.Veil>
  )
}

export default function Game({ onExit }) {
  const saved = useRef(null)
  if (!saved.current) saved.current = load()
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const boxRef = useRef(null)
  const api = useRef({})
  const modalRef = useRef(null)

  const [hud, setHud] = useState({ score: 0, best: saved.current.best, next: 0 })
  const [found, setFound] = useState(saved.current.found)
  const [sound, setSound] = useState(saved.current.sound)
  const [end, setEnd] = useState(null)
  const [modal, setModal] = useState(null)
  const [cutin, setCutin] = useState(null)
  const [episode, setEpisode] = useState(null)
  const [talk, setTalk] = useState(TALK.start)
  const [hint, setHint] = useState(true)

  const openModal = useCallback((next) => {
    modalRef.current = next
    setModal(next)
    api.current.release?.()
  }, [])

  const closeModal = useCallback(() => openModal(null), [openModal])

  useEffect(() => {
    const data = saved.current
    const canvas = canvasRef.current
    const box = boxRef.current
    const stage = stageRef.current
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const renderer = createRenderer(canvas, media.matches)
    const audio = createAudio()
    const view = { holding: false }
    const keys = new Set()
    let state
    let run
    let pointer = null
    let frame = 0
    let last = null
    let endTimer = 0
    let cutinKey = 0

    const persist = () => {
      data.best = Math.max(data.best, state.score)
      save(data)
    }

    const start = () => {
      clearTimeout(endTimer)
      state = createGame(Math.random)
      run = { prevBest: data.best, maxTier: 0, shown: new Set(), beat: 0, revealed: false, episode: data.runs + 1 }
      renderer.reset()
      setEnd(null)
      setCutin(null)
      setHud({ score: 0, best: data.best, next: state.next })
      setEpisode({ no: run.episode, title: EPISODES[data.runs % EPISODES.length] })
      setTalk(TALK.start)
    }

    const play = (...args) => {
      if (data.sound) audio.play(...args)
    }

    const buzz = (pattern) => {
      if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(pattern)
    }

    const discover = (tier) => {
      run.maxTier = Math.max(run.maxTier, tier)
      if (data.found.includes(tier)) return false
      data.found = [...data.found, tier]
      setFound(data.found)
      persist()
      return true
    }

    const onMerge = (event) => {
      const { x, y, tier, points, combo } = event
      const fresh = discover(tier)
      renderer.burst(x, y, tier, combo > 1)
      renderer.popup(x, y, `+${fmt(points)}`, 17 + tier + combo * 2, combo > 1 ? '#ffd166' : '#fff')
      if (combo > 1) {
        renderer.popup(W / 2, H * 0.42, `${combo}연쇄 ${SHOUTS[combo]}`, 25 + combo, '#7dffb0', 1, 'combo')
        setTalk(pick(TALK.combo))
      } else if (tier >= 3) setTalk(pick(TALK.merge))
      if (combo >= 4) renderer.speedLines()
      renderer.shake(tier < 3 ? 0 : tier * 1.1)
      buzz(tier < 5 ? 12 : [20, 30, 30])
      play('merge', tier, combo)
      const first = !run.shown.has(tier)
      run.shown.add(tier)
      if (tier === TOP_TIER && !run.revealed) {
        run.revealed = true
        play('fanfare')
        openModal({ type: 'reveal' })
      } else if ((fresh && tier >= 3) || (first && tier >= 6)) {
        setCutin({ key: (cutinKey += 1), tier, fresh })
        if (fresh) setTalk(TALK.found)
        if (tier >= 6) play('fanfare')
      }
    }

    const finish = () => {
      data.runs += 1
      persist()
      setTalk(TALK.over)
      setCutin(null)
      buzz([60, 50, 120])
      play('over')
      const summary = { score: state.score, prevBest: run.prevBest, maxTier: run.maxTier, combo: state.bestCombo, episode: run.episode }
      endTimer = setTimeout(() => setEnd(summary), 700)
    }

    const consume = () => {
      if (!state.events.length) return
      for (const event of state.events) {
        if (event.type === 'drop') {
          discover(event.tier)
          setHint(false)
          play('drop')
        } else if (event.type === 'merge') onMerge(event)
        else if (event.type === 'clear') {
          renderer.burst(event.x, event.y, TOP_TIER, true)
          renderer.popup(W / 2, H * 0.4, '최종화! 대단원', 38, '#ffd166', 1.8)
          renderer.popup(W / 2, H * 0.5, `+${fmt(event.points)}`, 34, '#fff', 1.8)
          renderer.speedLines()
          renderer.shake(14)
          buzz([60, 40, 60, 40, 120])
          play('fanfare')
        } else if (event.type === 'lower') {
          renderer.popup(W / 2, H * 0.34, '마감 임박! 천장 하강', 28, '#ff8fab', 2)
          setTalk(TALK.lower)
        } else if (event.type === 'over') finish()
      }
      state.events.length = 0
      data.best = Math.max(data.best, state.score)
      setHud({ score: state.score, best: data.best, next: state.next })
    }

    const warn = () => {
      const beat = state.danger > 0.25 ? 1 + Math.floor(state.danger * 2.5) : 0
      if (beat > run.beat && !state.over) {
        play('warn')
        buzz(25)
        if (run.beat === 0) setTalk(TALK.danger)
      }
      run.beat = beat
    }

    const loop = (now) => {
      const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000)
      last = now
      const paused = modalRef.current !== null
      if (!paused && !state.over) {
        const turn = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)
        if (turn) state.aim = clampAim(state.aim + turn * KEY_SPEED * dt, state.current)
        advance(state, dt, Math.random)
        consume()
        warn()
      }
      renderer.draw(state, view, paused ? 0 : dt)
      frame = requestAnimationFrame(loop)
    }

    const fit = () => {
      const width = stage.clientWidth - 22
      const height = stage.clientHeight - 22
      const scale = Math.max(0.2, Math.min(width / W, height / H))
      box.style.width = `${W * scale + 8}px`
      box.style.height = `${H * scale + 8}px`
      renderer.resize(W * scale, H * scale, Math.min(2.5, window.devicePixelRatio || 1))
    }

    const aimAt = (clientX) => {
      const rect = canvas.getBoundingClientRect()
      state.aim = clampAim(((clientX - rect.left) / rect.width) * W, state.current)
    }

    const release = () => {
      pointer = null
      view.holding = false
      keys.clear()
    }

    const blocked = () => modalRef.current !== null || state.over

    const down = (e) => {
      if (blocked() || pointer !== null || e.button > 0) return
      e.preventDefault()
      if (data.sound) audio.unlock()
      pointer = e.pointerId
      view.holding = true
      stage.setPointerCapture?.(e.pointerId)
      aimAt(e.clientX)
    }

    const move = (e) => {
      if (blocked()) return
      if (pointer === e.pointerId || (pointer === null && e.pointerType === 'mouse')) aimAt(e.clientX)
    }

    const up = (e) => {
      if (pointer !== e.pointerId) return
      pointer = null
      view.holding = false
      if (blocked()) return
      aimAt(e.clientX)
      requestDrop(state, state.aim)
      buzz(6)
    }

    const cancel = (e) => {
      if (pointer !== e.pointerId) return
      pointer = null
      view.holding = false
    }

    const keydown = (e) => {
      if (e.key === 'Escape') {
        if (modalRef.current) closeModal()
        return
      }
      if (blocked()) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        if (!e.repeat) state.aim = clampAim(state.aim + (e.key === 'ArrowLeft' ? -KEY_STEP : KEY_STEP), state.current)
        keys.add(e.key)
        return
      }
      if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'ArrowDown') return
      if (e.target.closest?.('button') && e.key !== 'ArrowDown') return
      e.preventDefault()
      if (e.repeat) return
      if (data.sound) audio.unlock()
      requestDrop(state, state.aim)
    }

    const keyup = (e) => keys.delete(e.key)

    const visibility = () => {
      release()
      last = null
      if (!document.hidden) return
      persist()
      if (state.drops > 0 && !state.over && modalRef.current === null) openModal({ type: 'pause' })
    }

    api.current = {
      release,
      restart: () => {
        openModal(null)
        start()
      },
      toggleSound: () => {
        data.sound = !data.sound
        if (data.sound) {
          audio.unlock()
          audio.play('merge', 1, 1)
        }
        setSound(data.sound)
        persist()
      },
    }

    start()
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    const pointers = [
      ['pointerdown', down],
      ['pointermove', move],
      ['pointerup', up],
      ['pointercancel', cancel],
    ]
    for (const [name, handler] of pointers) stage.addEventListener(name, handler)
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', release)
    window.addEventListener('pagehide', persist)
    document.addEventListener('visibilitychange', visibility)
    frame = requestAnimationFrame(loop)

    return () => {
      persist()
      cancelAnimationFrame(frame)
      clearTimeout(endTimer)
      observer.disconnect()
      for (const [name, handler] of pointers) stage.removeEventListener(name, handler)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', release)
      window.removeEventListener('pagehide', persist)
      document.removeEventListener('visibilitychange', visibility)
      audio.close()
    }
  }, [openModal, closeModal])

  useEffect(() => {
    if (!cutin) return undefined
    const timer = setTimeout(() => setCutin(null), 1500)
    return () => clearTimeout(timer)
  }, [cutin])

  useEffect(() => {
    if (!episode) return undefined
    const timer = setTimeout(() => setEpisode(null), 1700)
    return () => clearTimeout(timer)
  }, [episode])

  const tap = (action) => (e) => {
    if (e.detail > 0) e.currentTarget.blur()
    action()
  }

  return (
    <S.Root onContextMenu={(e) => e.preventDefault()}>
      <S.Column>
        <S.Top>
          <S.Round type="button" aria-label="놀이터로 돌아가기" onClick={onExit}>
            <svg viewBox="0 0 24 24">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </S.Round>
          <S.Round type="button" aria-label="소리" aria-pressed={sound} $on={sound} onClick={tap(() => api.current.toggleSound())}>
            <svg viewBox="0 0 24 24">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              <path d={sound ? 'M16.5 8.5a5 5 0 010 7M19.5 6a9 9 0 010 12' : 'M17 9l5 6M22 9l-5 6'} />
            </svg>
          </S.Round>
          <S.Score>
            <b>{fmt(hud.score)}</b>
            <small>최고 {fmt(hud.best)}</small>
          </S.Score>
          <S.Next aria-label={`다음 ${CARDS[hud.next].name}`}>
            다음
            <Capsule tier={hud.next} size={36} />
          </S.Next>
        </S.Top>

        <S.Stage ref={stageRef}>
          <S.Box ref={boxRef}>
            <canvas ref={canvasRef} role="img" aria-label="몰리 캡슐 상자" />
            {hint && !end && <S.Hint>좌우로 끌어 조준, 손을 떼면 쏙!</S.Hint>}
            {episode && (
              <S.Episode key={episode.no}>
                <small>제{episode.no}화</small>
                <b>{episode.title}</b>
              </S.Episode>
            )}
            {cutin && (
              <S.CutIn key={cutin.key} $color={CARDS[cutin.tier].color}>
                <img src={art(cutin.tier)} alt="" />
                <div>
                  <small>{cutin.fresh ? '도감 신규 등록!' : '두둥, 등장!'}</small>
                  <b>{CARDS[cutin.tier].name}</b>
                </div>
              </S.CutIn>
            )}
          </S.Box>
        </S.Stage>

        <S.Talk>
          <img src="/lab/mollies/face-glasses.webp" alt="" />
          <p>{talk}</p>
        </S.Talk>

        <S.Dex aria-label="몰리 도감">
          {CARDS.map((card, tier) => {
            const known = found.includes(tier)
            return (
              <button
                key={card.no}
                type="button"
                aria-label={known ? card.name : `미발견 몰리 ${card.no}`}
                onClick={tap(() => openModal({ type: 'card', tier }))}
              >
                <Capsule tier={tier} size={32} hidden={!known} />
                {known ? card.no : '??'}
              </button>
            )
          })}
        </S.Dex>
      </S.Column>

      {end && !modal && <EndCard end={end} onRestart={() => api.current.restart()} onExit={onExit} />}
      {modal?.type === 'card' && <CharacterCard tier={modal.tier} found={found.includes(modal.tier)} onClose={closeModal} />}
      {modal?.type === 'reveal' && <Reveal onClose={closeModal} />}
      {modal?.type === 'pause' && (
        <S.Veil>
          <S.Panel role="dialog" aria-label="일시정지">
            <h2>잠깐 휴덕 중</h2>
            <p>캡슐은 그대로 멈춰 있어요.</p>
            <S.Primary type="button" onClick={closeModal} autoFocus>
              다시 입덕
            </S.Primary>
          </S.Panel>
        </S.Veil>
      )}
    </S.Root>
  )
}
