/**
 * Whether Rename is offered from Play, asked of this device (the rule is
 * lib/playHolds `renameOnPlay`, which a test reads as it is).
 *
 * Asked with what Edit asks its own Rename with (screens/Edit `renameHere`),
 * so a held scene's menu and the held preset's Rename row are there exactly
 * where Edit's Rename preset and scenes would be: the same VP4 (the demo's
 * too, Edit's `vp4Bench`), the same connection and the same capabilities.
 */
import { overBluetooth } from './bleSwitch'
import { demoUnit, isDemo } from './demo'
import { vp4Here } from './device'
import { holdKey, renameOnPlay } from './playHolds'
import { getState } from './rig'

export const renameOnPlayHere = ({ opens = false, caps = null, elsewhere = false } = {}) =>
  renameOnPlay({ opens, vp4: vp4Here() || (isDemo() && demoUnit() === 'vp4'), viaBle: overBluetooth(caps), caps, elsewhere })

/**
 * WHICH EDIT BUFFER IS LOADED NOW (lib/playHolds `holdKey`), read from the
 * rig's store at the moment it is asked. Never from a draw: a menu's own
 * copy of the preset is a frame behind the store, and the guards that ask
 * this (a name's answer, a level's check, every write of a copy) exist for
 * exactly the moment a preset has just changed.
 */
export const holdKeyHere = () => {
  const s = getState()
  return holdKey({ slug: s.deviceSlug, number: s.preset?.number, reloads: s.bufferRev })
}

/** Whether the preset counts as changed now, which is when Save is beside a held menu's title. */
export const unsavedHere = () => {
  const s = getState()
  return !!s.unsaved && Number.isInteger(s.preset?.number) && s.unsaved.number === s.preset.number
}
