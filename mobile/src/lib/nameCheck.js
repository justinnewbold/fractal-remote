/**
 * THE PRESET NAMES ON SHOW, ASKED OF THE UNIT AGAIN.
 *
 * "The preset list on the left side doesn't completely correspond to the
 * actual preset" (a customer's FM9 over Bluetooth, 31 December 2026). A name
 * the app had once was never asked for again, so presets moved or renamed on
 * the unit or in Fractal's editor kept their old names in every list. The
 * preset the unit is on corrects itself (lib/rig takePreset); this is for the
 * rows around it.
 *
 * TWO PLACES, ONE CLOCK:
 *
 *   'list'  the preset list (screens/Presets), open in front or beside Play:
 *           the rows on show the unit has not named itself in the last
 *           NAME_OLD_MS are asked about again, one at a time, after the rows
 *           with no name yet (lib/presetNames reads those, as ever).
 *   'play'  the names Play itself shows: the list down its side, its preset
 *           tiles, and what Previous and Next will load. Those with no name
 *           too, which only said "…" there. Never while anything is going on:
 *           the wire sends one only on a line that has been left alone for
 *           three seconds (bleWire nameWaits), and only an FM3, FM9 or Axe-Fx
 *           III over Bluetooth or the cable, where a name is one small
 *           question (lib/device namesCheckable).
 *
 * NEVER THE PRESET THE UNIT IS ON: what it is called comes with every "which
 * preset are you on?", and a name changed here and not saved yet would be
 * answered with the old one, which is the one stored.
 *
 * A slot that gives no answer is left as it was and not asked again for
 * NAME_OLD_MS, and nothing is asked at all for a while after one
 * (NAME_REST_MS): a unit that is busy or gone is not one to go on asking.
 *
 * Imports nothing, so test/name-check.mjs runs all of it; the phone's side is
 * lib/nameCheckHere.js.
 */

/** How long the unit's own word for a slot stands before a row on show is asked about again. */
export const NAME_OLD_MS = 10 * 60 * 1000
/** After a name, before the next. */
export const NAME_NEXT_MS = 150
/** After the line was in use. */
export const NAME_BUSY_MS = 1000
/** With nothing to ask about, before looking at what is on show again. */
export const NAME_IDLE_MS = 2000
/** After a slot that gave no answer. */
export const NAME_REST_MS = 30 * 1000

/** The next slot to ask about, or null. `rows` in the order they matter; `unread` where a slot with no name yet is this clock's too. */
export function nextToCheck({ rows, playing, nameOf, saidWhen, triedAt, unread, now }) {
  for (const n of rows) {
    if (!Number.isInteger(n) || n < 0 || n === playing) continue
    if (nameOf(n) === undefined && !unread) continue
    if (now - saidWhen(n) < NAME_OLD_MS || now - (triedAt.get(n) ?? -Infinity) < NAME_OLD_MS) continue
    return n
  }
  return null
}

/** Rows nearest the preset playing first; as they came where it is not known. */
export function nearestFirst(rows, playing) {
  const own = [...new Set((rows || []).filter((n) => Number.isInteger(n) && n >= 0))]
  if (!Number.isInteger(playing) || playing < 0) return own
  return own.map((n, i) => [Math.abs(n - playing), i, n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2])
}

/**
 * One clock. `ends`:
 *   what()          { rows, playing, unread, owner } now, or null where nothing may be asked
 *   nameOf(n), saidWhen(n)
 *   waiting()       whether a name is being read for the first time: those go first
 *   ask(n)          the unit's word: { name, empty }, or null for none; throws, `skipped` where nothing was sent
 *   take(owner, n, said)   the word, taken: true where another name was kept
 *   changed(n)      told of each that did
 *   now(), setTimeout(fn, ms), clearTimeout(id)
 */
export function createNameCheck(ends) {
  const triedAt = new Map()
  let triedFor = null
  let timer = null
  let on = false
  let run = 0

  const later = (ms, mine) => {
    if (!on || mine !== run) return
    ends.clearTimeout(timer)
    timer = ends.setTimeout(() => {
      timer = null
      look(mine)
    }, ms)
  }

  async function look(mine) {
    if (!on || mine !== run) return
    const w = ends.what()
    if (!w) return later(NAME_IDLE_MS, mine)
    if (triedFor !== w.owner) {
      triedFor = w.owner
      triedAt.clear()
    }
    if (ends.waiting()) return later(NAME_BUSY_MS, mine)
    const n = nextToCheck({ ...w, nameOf: ends.nameOf, saidWhen: ends.saidWhen, triedAt, now: ends.now() })
    if (n === null) return later(NAME_IDLE_MS, mine)
    let said = null
    try {
      said = await ends.ask(n)
    } catch (err) {
      if (err?.skipped === true) return later(NAME_BUSY_MS, mine)
      said = null
    }
    if (!said) {
      triedAt.set(n, ends.now())
      return later(NAME_REST_MS, mine)
    }
    /* The preset the unit went to while it was asked: its own word is the one that comes with it. */
    if (ends.what()?.playing !== n && ends.take(w.owner, n, said)) ends.changed(n)
    /* Not taken (another unit by now): not asked again and again. */
    if (ends.saidWhen(n) === -Infinity) triedAt.set(n, ends.now())
    later(NAME_NEXT_MS, mine)
  }

  return {
    start() {
      if (on) return
      on = true
      run += 1
      later(NAME_NEXT_MS, run)
    },
    stop() {
      on = false
      run += 1
      ends.clearTimeout(timer)
      timer = null
    }
  }
}
