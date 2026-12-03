/*
 * THE AMP'S OWN ON AND OFF, AS A BUTTON IN THE HOLD POP-UP AND THE KNOBS
 * PANEL, where the amp's pedal on Play is its boost (lib/ampOnOff says why
 * and where). Sent by writeBlockBypass, Edit's own On/Off: the block itself,
 * in the scene the unit is on, and the preset is marked changed so Save
 * comes up beside the pop-up's title. Lit while the amp is on.
 */
import { useBluetoothAdmin } from '../lib/bluetooth'
import { idOf } from '../lib/device'
import { AMP_ON_OFF_FOR_EVERYONE } from '../lib/features'
import { pedalUnit } from '../lib/am4-boost'
import { ampOnOffFor, ampOnOffWords } from '../lib/ampOnOff'
import { useRig, writeBlockBypass } from '../lib/rig'
import Press from './Press'

const ofSlug = (s) => s.deviceSlug
const ofLastUnit = (s) => s.lastUnit

/** Whether the held block gets the button here: every account while AMP_ON_OFF_FOR_EVERYONE is on (since 2.6.8), his alone where it is off, and an amp whose pedal is its boost. */
export function useAmpOnOff(block) {
  const his = useBluetoothAdmin()
  const slug = useRig(ofSlug)
  const lastUnit = useRig(ofLastUnit)
  return ampOnOffFor({ open: AMP_ON_OFF_FOR_EVERYONE || his, slug: pedalUnit(slug, lastUnit), block })
}

export default function AmpOnOff({ block, height = undefined, onTouch = null }) {
  const on = block?.bypassed === false
  const words = ampOnOffWords(block)
  return (
    <Press
      label={words.label}
      tone="signal"
      on={on}
      height={height}
      accessibilityLabel={words.a11y}
      onPress={() => {
        onTouch?.()
        writeBlockBypass(idOf(block), on)
      }}
    />
  )
}
