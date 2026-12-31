import { Text, View } from 'react-native'

import { SHARE_ROW, SHARE_ROW_ALL, shareRowAllLine, shareRowLine } from '../lib/gear-share-rules'
import { setSharing, useSharing, useUseOffered } from '../lib/gearShare'
import { color, font, space, TAP } from '../lib/theme'
import Press from './Press'

/**
 * SHARE WHAT GEAR WORKS, ON AND OFF, in Settings → Troubleshooting: the same
 * answer the one-time card asks for (components/GearShareNotice), changed
 * any time. A lit button for on, as the metronome's is (MetronomeSwitch),
 * and a line under it saying what that means right now.
 */
export default function GearShareSwitch() {
  const on = useSharing()
  /* The words that cover how the app gets used, for an account they are shown to. */
  const all = useUseOffered()
  return (
    <View style={{ gap: space.sm }}>
      <Press label={`${all ? SHARE_ROW_ALL : SHARE_ROW}: ${on ? 'On' : 'Off'}`} tone="live" on={on} height={TAP} onPress={() => setSharing(!on)} />
      <Text style={{ color: color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>{all ? shareRowAllLine(on) : shareRowLine(on)}</Text>
    </View>
  )
}
