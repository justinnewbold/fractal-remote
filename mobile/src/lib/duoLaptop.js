/*
 * LAPTOP MODE: THE iPHONE DUO HALF FOLDED, STANDING ON AN AMP OR A TABLE.
 *
 * "I know if you fold your screen halfway like a laptop, you can set it up
 * to do something cool" and then "Yes" to a picture and the thing itself
 * (Justin, 23 December 2026). Half folded with the fold across the middle,
 * the top screen faces you and the bottom one lies flat, so the top is for
 * reading (the preset, the scene, what comes next, the tuner, the song's
 * notes) and the bottom is for pressing (the scenes, the pedals and Play's
 * own row of buttons), like a small floorboard.
 *
 * IT IS STAGE VIEW, DRAWN ANOTHER WAY (components/LaptopView), and comes up
 * by itself: App opens Stage view as the Duo is propped up with Play on
 * screen, and puts back what was there as it is opened flat or shut. So the
 * tuner, Android's back, the link going down and everything else that knows
 * Stage view knows this. His account only, a Duo extra with a switch of its
 * own (lib/duoExtras 'laptop').
 *
 * THE FOLD IS THE PHONE’S OWN SENSOR (read in lib/duoLaptopHere), which his logs have
 * shown right on a real Duo: "hinge partiallyOpen at 91°; fold runs across
 * at y 456, 40 tall; window 669×951", and 105° and 117° the same way.
 *
 * The rules are here and nothing here imports anything, so the tests run it
 * as it is. NOT SEEN ON A DUO YET.
 */

/** Half the fold's own height as the phone reports it (40 points): what each screen keeps clear of the crease. */
export const LAPTOP_BAND = 20
/** The hinge, in degrees, that counts as propped up; and, once it is, how far it may go before it is not (a screen tipped back a little must not flip the app). */
export const LAPTOP_FROM = { least: 55, most: 145 }
export const LAPTOP_STAYS = { least: 40, most: 160 }
/** How long the hinge must have been there: opening the phone all the way goes past every angle. */
export const LAPTOP_SETTLE_MS = 500

const num = (n) => Math.max(0, Number(n) || 0)

/** Whether a reading of the fold is the phone standing like a laptop. `was` is the answer before it. Anything unread is no. */
export function laptopFolded(reading, was = false) {
  const h = reading?.hinge
  const f = reading?.fold
  if (!h || h.status !== 'partiallyOpen' || !Number.isFinite(h.angle)) return false
  if (!f || !(f.width > f.height)) return false
  const { least, most } = was ? LAPTOP_STAYS : LAPTOP_FROM
  return h.angle >= least && h.angle <= most
}

/**
 * The readings turned into one yes or no, told only when it has stood for
 * LAPTOP_SETTLE_MS. Hand every reading to `seen`; `stop` when done.
 */
export function laptopWatch({ onFolded, later = setTimeout, cancel = clearTimeout } = {}) {
  let is = false
  let timer = null
  const drop = () => {
    if (timer !== null) cancel(timer)
    timer = null
  }
  return {
    seen(reading) {
      const want = laptopFolded(reading, is)
      if (want === is) return drop()
      if (timer !== null) return undefined
      timer = later(() => {
        timer = null
        is = want
        onFolded?.(is)
      }, LAPTOP_SETTLE_MS)
      return undefined
    },
    stop: drop
  }
}

/** Nothing propped up: `up` the phone standing, `kept` the tool to put back beside Play, `auto` whether Stage view was opened by the fold, `on` whether it was on screen at the last draw, `done` whether it has been closed by hand since. */
export const LAPTOP_REST = Object.freeze({ up: false, kept: null, auto: false, on: false, done: false })

/**
 * What the fold does to the screen, asked at every draw. `was` is the state
 * after the last draw, `up` the phone standing now, `view` App's word for
 * Stage view. `tool` is what is beside Play on two sides (null for none),
 * `lent` what the tuner's side had borrowed, `ready` Play really on screen
 * (past the sign-in, no waiting screen), `held` a block's knobs open on
 * Play, `wide` a window that shows two sides.
 *
 * Answers `next`, the state to keep; `screen`, where to go, or null to stay;
 * and `keep`, a tool to come back when the window is wide again.
 *
 *   Propped up on Play, with a tool beside it or not: Laptop mode, the tool
 *   kept. Not with the tool filling the window (somebody is working in it),
 *   and not over a held block's knobs.
 *   Another screen opened from it (Edit, All presets, Settings): left alone,
 *   and Laptop mode comes back when that screen gives way to Play.
 *   Done, or a swipe back: Play, until the phone is opened flat and propped
 *   up again, or Stage view is opened by hand, which is Laptop mode while it
 *   stands. (Straight from it to Play is always one of those two; every other
 *   way to Play goes by another screen, or is this file's own.)
 *   Opened flat or shut: what was there. Stage view opened by hand stays.
 */
export function laptopNext({ was = LAPTOP_REST, up = false, view = 'stageview', screen = null, tool = null, lent = null, full = false, ready = false, held = false, wide = false } = {}) {
  const stay = (next) => ({ next, screen: null, keep: null })
  if (!up) {
    if (!was.up) return stay(was)
    if (!was.auto || screen !== view) return stay(LAPTOP_REST)
    return { next: LAPTOP_REST, screen: wide && was.kept ? was.kept : 'stage', keep: wide ? null : was.kept }
  }
  const rose = !was.up
  const now = rose ? { ...LAPTOP_REST, up: true } : was
  if (screen === view) {
    /* The unit has gone and the waiting screen is Play's: give way to it. Only where the fold opened this. */
    if (now.auto && !ready) return { next: { ...now, on: false }, screen: 'stage', keep: null }
    return stay({ ...now, on: true, done: false, auto: now.auto && !now.done })
  }
  if (now.on && screen === 'stage') return stay({ ...now, on: false, done: true, auto: false })
  if (rose && tool && ready && !full && !held) return { next: { ...now, auto: true, kept: tool === 'tuner' ? lent : tool }, screen: view, keep: null }
  if (screen === 'stage' && ready && !held && !now.done) return { next: { ...now, auto: true }, screen: view, keep: null }
  /* A tool opened since is the player's own choice of what goes beside Play: nothing older is put back over it. */
  return stay({ ...now, on: false, kept: tool && !rose ? null : now.kept })
}

/** The gap between tiles, the row of buttons at the foot, and the gap between the scenes, the pedals and that row. */
export const LAPTOP_GAP = 8
export const LAPTOP_FOOT = 64
export const LAPTOP_BETWEEN = 12
/** No tile smaller than this; and none taller than the last, however few there are. */
export const LAPTOP_TILE = { wide: 72, tall: 52, most: 160 }

/* The rows a count of tiles may sit in, fewest across first. */
function rowsOf(count, width) {
  const n = Math.floor(num(count))
  if (!n) return [{ cols: 0, rows: 0, wide: 0, spare: 0 }]
  const out = []
  for (let cols = 1; cols <= n; cols++) {
    const wide = Math.floor((width - (cols - 1) * LAPTOP_GAP) / cols)
    if (wide < LAPTOP_TILE.wide && cols > 1) break
    const rows = Math.ceil(n / cols)
    out.push({ cols, rows, wide, spare: cols * rows - n })
  }
  return out
}

/**
 * How the bottom screen is filled: the scenes over the pedals over the row
 * of buttons, every tile one height, the arrangement whose tiles are nearest
 * their best shape (a scene has a name on it, so wider than tall; a pedal
 * near square) with no short last row where one can be avoided. `scrolls`
 * where even the least tiles are more than the room.
 */
export function laptopPlan({ width = 0, height = 0, scenes = 0, pedals = 0 } = {}) {
  const w = num(width)
  const h = num(height)
  if (!w || !h) return null
  const parts = (scenes > 0 ? 1 : 0) + (pedals > 0 ? 1 : 0)
  const free = Math.max(0, h - LAPTOP_FOOT - parts * LAPTOP_BETWEEN)
  let best = null
  let least = null
  for (const s of rowsOf(scenes, w)) {
    for (const p of rowsOf(pedals, w)) {
      const rows = s.rows + p.rows
      if (!rows) continue
      const gaps = (Math.max(0, s.rows - 1) + Math.max(0, p.rows - 1)) * LAPTOP_GAP
      const tall = Math.min(LAPTOP_TILE.most, Math.floor((free - gaps) / rows))
      if (!least || rows < least.rows) least = { s, p, rows }
      if (tall < LAPTOP_TILE.tall) continue
      const off = (one, want) => (one.rows ? Math.abs(Math.log(one.wide / tall / want)) + one.spare / one.cols : 0)
      const score = off(s, 1.6) + off(p, 1.15)
      if (!best || score < best.score) best = { s, p, tall, score }
    }
  }
  if (best) return { scenes: best.s, pedals: best.p, tall: best.tall, scrolls: false }
  return { scenes: least?.s || rowsOf(0)[0], pedals: least?.p || rowsOf(0)[0], tall: LAPTOP_TILE.tall, scrolls: Boolean(least) }
}

/** How tall the tuner is on the top screen: read from a stand, so far taller than Stage view's strip. */
export const laptopTuner = (height) => Math.round(Math.min(150, Math.max(72, num(height) * 0.36)))
