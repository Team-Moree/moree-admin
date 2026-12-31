const KEY = 'moree-play-egg-heist-v1'

export function loadBest() {
  try {
    const best = JSON.parse(window.localStorage.getItem(KEY))?.best
    return Number.isFinite(best) && best > 0 ? Math.floor(best) : 0
  } catch {
    return 0
  }
}

export function saveBest(best) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ best }))
  } catch {
    return
  }
}
