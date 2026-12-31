const KEY = 'moree-play-molly-merge-v1'

const count = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0)

export function load() {
  let data = null
  try {
    data = JSON.parse(window.localStorage.getItem(KEY))
  } catch {
    data = null
  }
  const found = Array.isArray(data?.found) ? data.found.filter((t) => Number.isInteger(t) && t >= 0 && t < 10) : []
  return { best: count(data?.best), runs: count(data?.runs), sound: data?.sound === true, found: [...new Set(found)] }
}

export function save(data) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    return false
  }
  return true
}
