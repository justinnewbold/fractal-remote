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
import { renameOnPlay } from './playHolds'

export const renameOnPlayHere = ({ opens = false, caps = null, elsewhere = false } = {}) =>
  renameOnPlay({ opens, vp4: vp4Here() || (isDemo() && demoUnit() === 'vp4'), viaBle: overBluetooth(caps), caps, elsewhere })
