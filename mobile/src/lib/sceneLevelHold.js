/*
 * ONE SCENE'S LEVEL, READ ONCE AND STEPPED ONE PRESS AT A TIME: the Level
 * row of a held scene's menu on Play (lib/playHolds, components/SceneHold).
 *
 * On an FM3, FM9 and Axe-Fx III a scene's own volume is a setting of the
 * Output block, "Scene N Level" (lib/sceneLevel). One read of that block
 * names all eight, so the held scene's is found BY NAME in it, whichever
 * scene is playing, and a press of − or + is written exactly as Edit's
 * Output block writes a scene's level: one checked write (lib/device
 * setParamConfirmed), which reads back what the unit holds.
 *
 * SIMPLER THAN THE VOLUME POP-UP'S ROW, ON PURPOSE. That row sends every
 * press at once and checks once the presses stop, which took a writer per
 * setting, a settle clock and four reviews to get right. Here a press is
 * not taken while the one before it is still out (`busy`), so there is
 * never more than one write and one check, and nothing to coalesce.
 *
 * THE RULES are the level's own (lib/sceneLevel sceneNudged): a whole dB a
 * press, never under the floor or over the top, and never from a level that
 * is not known. And one more, the volume pop-up's: the level is the
 * PRESET'S. `where()` says which preset's edit buffer is loaded (the unit,
 * the preset number and the count of reloads), taken when the level is
 * read; a press made after that has changed sends nothing and reads again,
 * and a check still out when it changes is not judged (`still`).
 *
 * Everything that reaches a unit is handed in (`read`, `write`), so the
 * tests run this file as it is. `tell(state)` is called at every change:
 *
 *   { status: 'idle' | 'reading' | 'ready' | 'none' | 'failed',
 *     index, eid, param, value, busy, said }
 *
 * 'none' is a read that names no level for this scene (an older computer
 * app, a unit with no such setting): the row is not drawn. `said` is
 * `{ kind, ... }` for the words lib/playHolds SCENE_HOLD has: 'moved',
 * 'unsent', 'missed' (with `asked`, and `holds` where the unit said what it
 * holds), 'unverified', or 'error' with the unit's or the link's own `text`.
 * After a miss the unit did not explain, and after a send that failed, the
 * level is READ AGAIN with those words kept over the read: the number on the
 * row is only ever one the unit gave, or one it was just asked for.
 */
import { sceneLevelParam, sceneNudged } from './sceneLevel.js'

const IDLE = Object.freeze({ status: 'idle', index: null, eid: null, param: null, value: null, busy: false, said: null })

export function sceneLevelHold({ read, write, where, edited = () => {}, tell = () => {}, log = () => {} } = {}) {
  let s = IDLE
  /* Counted up at every open and close: an answer that comes back to an older turn is dropped. */
  let turn = 0
  let key = null
  const set = (patch) => {
    s = { ...s, ...patch }
    tell(s)
  }

  /** Read the Output block (`eid`) and find scene `index`'s level in it. `said` is kept over the read, for a read made because a press could not be sent. */
  async function open(index, eid, said = null) {
    const mine = ++turn
    key = where()
    s = { ...IDLE, status: 'reading', index, eid, said }
    tell(s)
    let res
    try {
      res = await read(eid)
    } catch (err) {
      if (turn !== mine) return
      log(`scene ${index + 1}’s level`, `not read: ${err?.message || err}`)
      set({ status: 'failed' })
      return
    }
    if (turn !== mine) return
    /* Another preset was loaded while the block was being read: the answer may be either one's, so it is nobody's. */
    if (where() !== key) {
      log(`scene ${index + 1}’s level`, 'the preset changed while it was read: not used')
      set({ status: 'failed' })
      return
    }
    const p = sceneLevelParam(res?.named, index)
    if (!p || typeof p.value !== 'number' || !Number.isFinite(p.value)) {
      set({ status: 'none' })
      return
    }
    set({ status: 'ready', param: { ...p, index }, value: p.value })
  }

  /** One press of − (-1) or + (1). Answers whether anything was sent. */
  async function press(direction) {
    if (s.status !== 'ready' || s.busy) return false
    const mine = turn
    const { index, eid, param } = s
    /* The edit buffer is another one now (a preset change the menu has not closed for yet, or the same preset loaded again): the level on screen is not this one's. Nothing is sent; it is read again. */
    if (where() !== key) {
      log(`scene ${index + 1}’s level`, 'not sent: the preset changed since it was read')
      open(index, eid, { kind: 'moved' })
      return false
    }
    const next = sceneNudged(s.value, param, direction)
    if (next === null) return false
    const was = s.value
    const at = key
    set({ value: next, busy: true, said: null })
    /*
     * Save hears of it AS IT GOES, while the edit buffer is still the one the
     * level was read from (checked two lines up), as the volume pop-up tells
     * it. Told after the answer, a footswitch during the write had the NEXT
     * preset marked unsaved for a change it never had; and a write still out
     * when the menu closes is one the unit holds all the same. (A write the
     * wire answers as never sent leaves Save lit over nothing: a save of the
     * preset as it is, and no gen-3 level is written that way.)
     */
    edited()
    let res
    try {
      res = await write(eid, param.id, next, param, { still: () => turn === mine && where() === at })
    } catch (err) {
      if (turn !== mine) return true
      /* It may have gone before the link failed, so the old number is not put back as if it had not: the unit is asked, and says. */
      log(`scene ${index + 1}’s level`, `failed: ${err?.message || err}`)
      open(index, eid, { kind: 'error', text: err?.message || String(err) })
      return true
    }
    if (turn !== mine) return res?.unsent !== true
    /* Nothing went (the wire's own answer for a way it never sends): the level is as it was. */
    if (res?.unsent === true) {
      set({ busy: false, value: was, said: { kind: 'unsent' } })
      return false
    }
    if (res?.ok === true) {
      set({ busy: false })
      return true
    }
    /* The check found the preset gone from under it: not judged, and the level is read again. */
    if (res?.superseded === true) {
      open(index, eid, { kind: 'moved' })
      return true
    }
    if (res?.unverified === true) {
      set({ busy: false, said: { kind: 'unverified' } })
      return true
    }
    const holds = typeof res?.actual === 'number' && Number.isFinite(res.actual) ? res.actual : null
    /* The unit said what it holds: that is the level. It did not say: the asked number is not shown as if it had taken, the unit is asked again. */
    if (holds === null) {
      open(index, eid, { kind: 'missed', asked: next, holds: null })
      return true
    }
    set({ busy: false, value: holds, said: { kind: 'missed', asked: next, holds } })
    return true
  }

  /** The menu is away: whatever is still out is nobody's. */
  function close() {
    turn += 1
    key = null
    if (s !== IDLE) {
      s = IDLE
      tell(s)
    }
  }

  return { open, press, close, state: () => s }
}
