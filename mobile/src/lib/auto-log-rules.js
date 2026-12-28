/**
 * WHEN THE APP'S LOG GOES BY ITSELF.
 *
 * "If they opted in couldn't we technically have logs auto submitted?"
 * (Justin, 27 December 2026.) Under "Help make Fractal Remote better?", once
 * the Yes was given to words that say so (lib/gear-share-rules
 * SHARE_LOGS_KEY). Only after something went wrong (lib/problem-rules says
 * what counts), a couple of minutes on, so the log holds what came after it
 * too, or as the app leaves the screen. Once an hour and six times a day at
 * most: a bad evening is one or two logs, not fifty.
 *
 * What is owed is kept on the device, so a crash's log goes the next time
 * the app opens, with the runs before in it. No imports: test/auto-log.mjs
 * runs it whole. The phone's side is lib/autoLog.js.
 */
export const AUTO_LOG_KEY = 'fractal.autoLog.v1'
/** How long after the first problem the log goes. */
export const AFTER_MS = 2 * 60 * 1000
export const APART_MS = 60 * 60 * 1000
export const A_DAY = 6
/** A send that did not get through is tried again no sooner than this. */
export const TRY_AGAIN_MS = 5 * 60 * 1000

const empty = () => ({ since: 0, kinds: {}, last: 0, day: '', sent: 0 })

/**
 *   storage  { getItem(key), setItem(key, value) }
 *   send     (kinds) => true (kept), false (the server's own no), null (did not get through)
 */
export function createAutoLog({ storage, send, now = Date.now }) {
  let state = empty()
  let going = null
  let tried = 0
  const keep = () => Promise.resolve(storage.setItem(AUTO_LOG_KEY, JSON.stringify(state))).catch(() => {})
  const today = () => new Date(now()).toISOString().slice(0, 10)

  async function load() {
    try {
      const was = JSON.parse(await storage.getItem(AUTO_LOG_KEY))
      if (was && typeof was === 'object' && was.kinds && typeof was.kinds === 'object') state = { ...empty(), ...was }
    } catch {
      /* Nothing kept, or nothing that reads: nothing is owed. */
    }
  }

  function add(kind) {
    if (!kind) return Promise.resolve()
    if (!state.since) state.since = now()
    state.kinds[kind] = Math.min(999, (state.kinds[kind] || 0) + 1)
    return keep()
  }

  /* A clock set back counts as long enough, so nothing is ever parked by one. */
  const past = (from, ms) => !from || now() < from || now() - from >= ms
  function due(leaving = false) {
    if (!state.since || going) return false
    if (!leaving && !past(state.since, AFTER_MS)) return false
    if (!past(state.last, APART_MS) || !past(tried, TRY_AGAIN_MS)) return false
    return state.day !== today() || state.sent < A_DAY
  }

  async function sendNow() {
    const { since, kinds } = state
    state = { ...state, since: 0, kinds: {} }
    tried = now()
    let answer = null
    try {
      answer = await send({ ...kinds })
    } catch {
      answer = null
    }
    if (answer === null || answer === undefined) {
      const both = { ...kinds }
      for (const [k, n] of Object.entries(state.kinds)) both[k] = Math.min(999, (both[k] || 0) + n)
      state = { ...state, since, kinds: both }
    } else {
      tried = 0
      const day = today()
      state = { ...state, last: now(), sent: state.day === day ? state.sent + 1 : 1, day }
    }
    await keep()
    return answer === true
  }

  /** Send if one is owed and it is time. `leaving`: the app is going off the screen, so do not wait. */
  function look({ leaving = false } = {}) {
    if (!due(leaving)) return Promise.resolve(false)
    going = sendNow().finally(() => {
      going = null
    })
    return going
  }

  /** Turned off: nothing is owed any more. */
  function clear() {
    state = { ...state, since: 0, kinds: {} }
    return keep()
  }

  return { load, add, look, clear, due }
}
