/**
 * Whether Play's CHAIN heading is a button here, asked of this device (the
 * rule and its ask are lib/chainTap, which a test reads as it is).
 *
 * Asked with what Edit asks its own Edit chain row with, so the heading is a
 * button exactly where the editor will be there to open: the same VP4 (the
 * demo's too, screens/Edit `vp4Bench`), the same connection, the same
 * capabilities and the same "this chain is another preset's".
 */
import { overBluetooth } from './bleSwitch'
import { chainTapHere } from './chainTap'
import { demoUnit, isDemo } from './demo'
import { vp4Here } from './device'

export const chainTapOnPlay = ({ opens = false, chain = null, caps = null, elsewhere = false } = {}) =>
  chainTapHere({ opens, chain, vp4: vp4Here() || (isDemo() && demoUnit() === 'vp4'), viaBle: overBluetooth(caps), caps, elsewhere })
