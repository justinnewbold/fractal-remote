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
 *   - THE UNIT ITSELF IS ASKED which preset it is on before the first write
 *     (`unitOn`, the rig's unitOnPreset: 'same', 'moved' or 'unknown'), as
 *     Quick build asks: over Bluetooth a unit says nothing of its own
 *     footswitch, so the number on the screen can be seconds old. Another
 *     preset, or a unit that will not say, and nothing is sent.
 *   - Every write of the copy asks `where()` again first, so a preset that
 *     changes part-way stops it there: the rest is not sent into the next
 *     preset.
 *
 * What comes back: `{ started: false, why }` with why 'gone', 'moved'
 * (the screen's preset changed), 'other' (the unit is on another) or 'quiet'
 * (it did not say); or the copy's own `{ ok, changed, error }` with
 * `started: true`, and `moved: true` where it was stopped by a preset
 * change part-way.
 *
 * The wire is handed in, so the tests run this file as it is.
 */
import { copyScene } from './copy-tools.js'

export async function heldSceneCopy({ from, to, at, where, alive = () => true, unitOn, wire, movedSays = 'the preset changed' } = {}) {
  const still = () => where() === at
  const not = (why) => ({ ok: false, started: false, why, changed: 0 })
  if (!alive()) return not('gone')
  if (!still()) return not('moved')
  let on = 'unknown'
  try {
    on = await unitOn()
  } catch {
    on = 'unknown'
  }
  if (!alive()) return not('gone')
  if (!still() || on === 'moved') return not(still() ? 'other' : 'moved')
  if (on !== 'same') return not('quiet')

  let moved = false
  const held =
    (write) =>
    async (...args) => {
      if (!still()) {
        moved = true
        throw new Error(movedSays)
      }
      return write(...args)
    }
  const res = await copyScene({
    from,
    to,
    wire: { setScene: held(wire.setScene), sceneState: wire.sceneState, setBypass: held(wire.setBypass), setChannel: held(wire.setChannel) }
  })
  return { ...res, started: true, moved }
}
