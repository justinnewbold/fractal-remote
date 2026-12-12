/*
 * A SCENE COPY CONFIRMED FROM A HELD SCENE'S MENU: the copy Edit runs
 * (lib/copy-tools), held to the preset it was asked on.
 *
 * WHY IT IS NOT JUST THE COPY. The copy is asked for in a menu and confirmed
 * in the phone's own alert, and the alert outlives the menu: a footswitch
 * (or the FC, or the watch) steps the unit to the next song, Play closes the
 * menu, and "Copy it" is still on the screen. Tapped then, the plain copy
 * ran on the NEW preset, switching its scenes and rewriting one of them,
 * with nothing left on screen to say so (an independent read, 12 December
 * 2026, before it went out). So:
 *
 *   - `at` is the edit buffer the copy was asked on (lib/playHolds holdKey)
 *     and `where()` the one loaded now. Different, or the menu that asked
 *     gone (`alive`), and nothing is sent.
 *   - THE UNIT ITSELF IS ASKED which preset it is on (`unitOn`, the rig's
 *     unitOnPreset: 'same', 'moved' or 'unknown') BEFORE EVERY WRITE, as
 *     Quick build asks before every step: over Bluetooth a unit says nothing
 *     of its own footswitch, and the clock that would ask is held off while
 *     the line is busy, so for the second or two a copy takes the number on
 *     the screen proves nothing. Another preset, or a unit that will not
 *     say, and nothing more is sent. (A first cut asked once, before the
 *     first write; a second read found a footswitch during the copy still
 *     took the rest of it into the next preset.)
 *
 * What comes back: `{ started: false, why }` with why 'gone', 'moved'
 * (the screen's preset changed), 'other' (the unit is on another) or 'quiet'
 * (it did not say); or the copy's own `{ ok, changed, error }` with
 * `started: true` and, where it was stopped part-way by one of those,
 * `stopped`: 'moved' (the screen's preset or the unit's), 'quiet' or 'gone'.
 * `says` is the reason each gives, for the copy's own "stopped" sentence.
 *
 * The wire is handed in, so the tests run this file as it is.
 */
import { copyScene } from './copy-tools.js'

const SAYS = Object.freeze({ moved: 'the preset changed', quiet: 'the unit did not say which preset it is on', gone: 'the menu was closed' })

export async function heldSceneCopy({ from, to, at, where, alive = () => true, unitOn, wire, says = SAYS } = {}) {
  const still = () => where() === at
  /* 'same', 'moved', or 'unknown' for anything else the unit (or a failed question) gives. */
  const asks = async () => {
    try {
      const on = await unitOn()
      return on === 'same' || on === 'moved' ? on : 'unknown'
    } catch {
      return 'unknown'
    }
  }
  /* Why nothing (more) may be sent now, or null. `fresh` is an answer the unit has only just given, which is not asked for twice. */
  const why = async (fresh = null) => {
    if (!alive()) return 'gone'
    if (!still()) return 'moved'
    const on = fresh ?? (await asks())
    if (!alive()) return 'gone'
    if (!still() || on === 'moved') return 'moved'
    return on === 'same' ? null : 'quiet'
  }

  if (!alive()) return { ok: false, started: false, why: 'gone', changed: 0 }
  if (!still()) return { ok: false, started: false, why: 'moved', changed: 0 }
  const first = await asks()
  const before = await why(first)
  if (before) return { ok: false, started: false, why: before === 'moved' && still() && alive() ? 'other' : before, changed: 0 }

  let stopped = null
  /* The answer just given stands for the first write; every write after it asks again. */
  let fresh = first
  const held =
    (write) =>
    async (...args) => {
      const no = await why(fresh)
      fresh = null
      if (no) {
        stopped = no
        throw new Error(says[no] || SAYS[no])
      }
      return write(...args)
    }
  const res = await copyScene({
    from,
    to,
    wire: { setScene: held(wire.setScene), sceneState: wire.sceneState, setBypass: held(wire.setBypass), setChannel: held(wire.setChannel) }
  })
  return { ...res, started: true, stopped, moved: stopped === 'moved' }
}
