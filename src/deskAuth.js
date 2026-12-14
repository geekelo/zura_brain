/** Front-desk gate. Checked only in the browser; this is not a server login. */
export const FRONT_DESK_CODE = 'frontstaff'
export const FRONT_DESK_SESSION_MS = 6 * 60 * 60 * 1000

const STORAGE_KEY = 'zura.frontDesk'

/** Fallback when sessionStorage is blocked. Lost on refresh. */
let memoryExp = 0

function clearSession() {
  memoryExp = 0
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* Private mode can block storage. */
  }
}

function readExp() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return memoryExp
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed.exp === 'number') {
      memoryExp = parsed.exp
      return parsed.exp
    }
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* Ignore unreadable storage and use the in-memory expiry. */
  }
  return memoryExp
}

/** Milliseconds left in the current sign-in. Clears the session once it has ended. */
export function frontDeskSessionRemainingMs(now = Date.now()) {
  const exp = readExp()
  if (!exp) return 0
  const remaining = exp - now
  if (remaining <= 0) {
    clearSession()
    return 0
  }
  return remaining
}

export function isFrontDeskAuthed(now = Date.now()) {
  return frontDeskSessionRemainingMs(now) > 0
}

export function setFrontDeskAuthed(on, now = Date.now()) {
  if (!on) {
    clearSession()
    return
  }
  const exp = now + FRONT_DESK_SESSION_MS
  memoryExp = exp
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ exp }))
  } catch {
    /* Private mode can block storage; the in-memory gate still applies. */
  }
}

/** @returns {string} empty when the code is valid */
export function frontDeskCodeError(value) {
  const code = String(value ?? '').trim()
  if (!code) return 'Enter the front desk code.'
  if (code.toLowerCase() !== FRONT_DESK_CODE) return 'That code is not recognized.'
  return ''
}
